-- PRA Admin: the weekly lunch menu, read by Claude and sent by the office (24 December 2026).
-- Run once in Supabase > SQL Editor, after updates-2026-12-03-newsletter-claude.sql,
-- updates-2026-12-23-decisions.sql and updates-2026-12-23-ey-reminder.sql. Safe to run again.
--
-- Outreach > Weekly menu in The Current. The office attaches the kitchen's menu (a PDF or a
-- picture) and presses "Ask Claude to read it". The newsletter routine (repository
-- BowenPRA/newsletter, login newsletter@pra.edu.vn) reads the file, fills in the week in English
-- and Vietnamese, and lists what does not match between the two. The office corrects the boxes,
-- sends a test and schedules the email. The mailer in admin@ sends it.
--
-- Who may do what:
--   office accounts and head teachers   everything on the page. No approval step (Bowen, 24 Dec 2026).
--   the newsletter login (Claude)       reads the menus and their attached files; takes a menu it was
--                                       asked to read; fills it in once; says it is done or failed.
--                                       It cannot schedule, send a test, or change a menu again.
--   everyone else                       nothing.
-- The email always goes to parents_menu@ and allstaff@: the addresses are in here, not on the page.
-- Once a menu is scheduled or sent, its boxes and its file cannot be changed.
--
-- adm_menus.claude { status: requested | working | done | failed | cancelled, asked_by, asked_on, note,
--   rung_on, runs, started_on, done_on, summary { en, vi }, error, cancelled_by, cancelled_on,
--   to_confirm [{ day 0-4, meal, en, vi, settled { by, on } }], fixes [{ day, meal, lang, was, now }] }

-- ---------------- 1. The menus ----------------
-- One language's week: three meals, five days each, a list of dishes a day.
create or replace function adm_menu_grid_ok(g jsonb) returns boolean
language plpgsql immutable as $$
declare
  meal text;
  d jsonb;
  dish jsonb;
begin
  if jsonb_typeof(g) is distinct from 'object' then return false; end if;
  if (select count(*) from jsonb_object_keys(g)) <> 3 then return false; end if;
  foreach meal in array array['morning', 'lunch', 'afternoon'] loop
    if jsonb_typeof(g -> meal) is distinct from 'array' or jsonb_array_length(g -> meal) <> 5 then return false; end if;
    for d in select x from jsonb_array_elements(g -> meal) x loop
      if jsonb_typeof(d) <> 'array' or jsonb_array_length(d) > 12 then return false; end if;
      for dish in select x from jsonb_array_elements(d) x loop
        if jsonb_typeof(dish) <> 'string' or btrim(dish #>> '{}') = '' or length(dish #>> '{}') > 250 then return false; end if;
      end loop;
    end loop;
  end loop;
  return true;
end $$;

create table if not exists adm_menus (
  id uuid primary key default gen_random_uuid(),
  monday date not null unique check (extract(isodow from monday) = 1),
  school_year text not null,
  quarter int not null,
  week int not null,
  en jsonb not null check (adm_menu_grid_ok(en)),
  vi jsonb not null check (adm_menu_grid_ok(vi)),
  file jsonb,
  claude jsonb not null default '{}'::jsonb,
  created_by text not null default '',
  created_at timestamptz not null default now(),
  updated_by text not null default '',
  updated_at timestamptz not null default now()
);
alter table adm_menus enable row level security;
-- Read by the office and by Claude; written only through the functions below.
revoke all on adm_menus from anon, authenticated;
grant select on adm_menus to authenticated;
grant all on adm_menus to service_role;
drop policy if exists adm_menus_office on adm_menus;
create policy adm_menus_office on adm_menus for select to authenticated using (adm_newsletter_office());
drop policy if exists adm_menus_claude on adm_menus;
create policy adm_menus_claude on adm_menus for select to authenticated using (adm_role() = 'newsletter');

-- ---------------- 2. The kitchen's file ----------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('adm-menu', 'adm-menu', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists adm_menu_files_office on storage.objects;
create policy adm_menu_files_office on storage.objects for all to authenticated
  using (bucket_id = 'adm-menu' and adm_newsletter_office())
  with check (bucket_id = 'adm-menu' and adm_newsletter_office());

-- Claude opens only a file that is attached to a menu.
create or replace function adm_menu_file_ok(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select adm_role() = 'newsletter' and exists (select 1 from adm_menus m where m.file ->> 'path' = p_name)
$$;
revoke all on function adm_menu_file_ok(text) from public, anon;
grant execute on function adm_menu_file_ok(text) to authenticated;
drop policy if exists adm_menu_files_claude on storage.objects;
create policy adm_menu_files_claude on storage.objects for select to authenticated
  using (bucket_id = 'adm-menu' and adm_menu_file_ok(name));

-- ---------------- 3. Room in the outbox ----------------
alter table adm_mail_queue drop constraint if exists adm_mail_queue_kind_check;
alter table adm_mail_queue add constraint adm_mail_queue_kind_check
  check (kind in ('enroll_family', 'enroll_office', 'web_family', 'web_office', 'newsletter', 'notice', 'test',
                  'lesson_teacher', 'lesson_office', 'trial_family', 'trial_test', 'ey_reminder', 'menu', 'menu_test'));

-- The families who eat at PRA, and all staff.
create or replace function adm_menu_groups() returns text
language sql immutable as $$ select 'parents_menu@palmriveracademy.edu.vn, allstaff@pra.edu.vn' $$;

-- ---------------- 4. Filling it in ----------------
-- Why a menu cannot be changed now, or null when it can.
create or replace function adm_menu_closed(m adm_menus) returns text
language plpgsql stable security definer set search_path = public as $$
declare
  st text;
begin
  select status into st from adm_mail_queue
   where kind = 'menu' and ref_id = m.id and status in ('ready', 'sending', 'sent') order by created_at desc limit 1;
  if st = 'sent' then return 'This menu has been sent to families, so it cannot be changed here.'; end if;
  if st = 'sending' then return 'This menu is being sent right now.'; end if;
  if st = 'ready' then return 'This menu is scheduled. Cancel the schedule to change it.'; end if;
  st := m.claude ->> 'status';
  if st = 'requested' then return 'Claude has been asked to read this menu. Wait for it, or cancel first.'; end if;
  if st = 'working' and (m.claude ->> 'started_on')::timestamptz > now() - interval '90 minutes' then
    return 'Claude is reading this menu now. Wait for it to finish.';
  end if;
  return null;
end $$;
revoke all on function adm_menu_closed(adm_menus) from public, anon, authenticated;

-- Opens a week: makes its menu when there is none yet, and returns it. The Current works out the
-- quarter and week and writes the calendar's days off in the lunch row.
create or replace function adm_menu_start(p_monday date, p_school_year text, p_quarter int, p_week int, p_en jsonb, p_vi jsonb)
returns adm_menus
language plpgsql security definer set search_path = public as $$
declare
  m adm_menus;
begin
  if not adm_newsletter_office() then raise exception 'Only the office can write the menu.' using errcode = '42501'; end if;
  insert into adm_menus (monday, school_year, quarter, week, en, vi, created_by, updated_by)
  values (p_monday, p_school_year, p_quarter, p_week, p_en, p_vi, adm_email(), adm_email())
  on conflict (monday) do nothing;
  select * into m from adm_menus where monday = p_monday;
  return m;
end $$;

-- Saves boxes: p_edits [{ lang: en | vi, meal, day: 0-4, dishes: ['…'] }, …]. Only the boxes named
-- change, so two people can fill in different days at the same time.
create or replace function adm_menu_edit(p_menu uuid, p_edits jsonb) returns adm_menus
language plpgsql security definer set search_path = public as $$
declare
  m adm_menus;
  e jsonb;
  why text;
begin
  if not adm_newsletter_office() then raise exception 'Only the office can write the menu.' using errcode = '42501'; end if;
  select * into m from adm_menus where id = p_menu for update;
  if not found then raise exception 'This menu no longer exists.'; end if;
  why := adm_menu_closed(m);
  if why is not null then raise exception '%', why; end if;
  if jsonb_typeof(p_edits) is distinct from 'array' then raise exception 'The changes must be a list.'; end if;
  for e in select x from jsonb_array_elements(p_edits) x loop
    if coalesce(e ->> 'lang', '') not in ('en', 'vi') or coalesce(e ->> 'meal', '') not in ('morning', 'lunch', 'afternoon')
       or coalesce(e ->> 'day', '') !~ '^[0-4]$' or jsonb_typeof(e -> 'dishes') is distinct from 'array' then
      raise exception 'A change names no box of the menu.';
    end if;
    if e ->> 'lang' = 'en' then m.en := jsonb_set(m.en, array[e ->> 'meal', e ->> 'day'], e -> 'dishes');
    else m.vi := jsonb_set(m.vi, array[e ->> 'meal', e ->> 'day'], e -> 'dishes'); end if;
  end loop;
  if not adm_menu_grid_ok(m.en) or not adm_menu_grid_ok(m.vi) then
    raise exception 'A box holds up to 12 dishes of up to 250 characters each.';
  end if;
  update adm_menus set en = m.en, vi = m.vi, updated_by = adm_email(), updated_at = now() where id = p_menu returning * into m;
  return m;
end $$;

-- Attaches the kitchen's file ({ name, path, type, size }), or takes it off (null).
create or replace function adm_menu_file(p_menu uuid, p_file jsonb) returns adm_menus
language plpgsql security definer set search_path = public as $$
declare
  m adm_menus;
  why text;
begin
  if not adm_newsletter_office() then raise exception 'Only the office can write the menu.' using errcode = '42501'; end if;
  select * into m from adm_menus where id = p_menu for update;
  if not found then raise exception 'This menu no longer exists.'; end if;
  why := adm_menu_closed(m);
  if why is not null then raise exception '%', why; end if;
  if p_file is not null and coalesce(p_file ->> 'path', '') !~ ('^' || p_menu || '/[A-Za-z0-9._-]+$') then
    raise exception 'The file is not in this menu''s folder.';
  end if;
  update adm_menus set updated_by = adm_email(), updated_at = now(),
         file = case when p_file is null then null else jsonb_build_object(
           'name', left(coalesce(p_file ->> 'name', 'menu'), 200), 'path', p_file ->> 'path', 'type', p_file ->> 'type',
           'size', p_file -> 'size', 'added_by', adm_email(), 'added_at', now()) end
   where id = p_menu returning * into m;
  return m;
end $$;

-- ---------------- 5. Claude ----------------
-- The email to whoever asked, when Claude has finished or could not. Any fault is caught by the caller.
create or replace function adm_menu_claude_mail(m adm_menus) returns void
language plpgsql security definer set search_path = public as $$
declare
  c jsonb := m.claude;
  to_addr text := lower(btrim(coalesce(c ->> 'asked_by', '')));
  ok boolean := c ->> 'status' = 'done';
  n int := case when jsonb_typeof(c -> 'to_confirm') = 'array' then jsonb_array_length(c -> 'to_confirm') else 0 end;
  week_en text := 'the week of ' || adm_mail_day(m.monday, 'en');
  week_vi text := 'tuần từ ' || adm_mail_day(m.monday, 'vi');
  link text := 'https://current.pra.edu.vn/#/menu?week=' || m.monday;
  subject text;
  t1 text;
  t2 text;
begin
  if to_addr !~ '^[^@[:space:]]+@(pra|palmriveracademy)\.edu\.vn$' then return; end if;
  if ok then
    subject := 'Claude has read the menu for ' || week_en || case when n > 0 then ': ' || n || ' to confirm' else '' end;
    t1 := concat_ws(E'\n\n', 'Hello,', 'Claude has filled in the menu for ' || week_en || '.',
      case when n > 0 then n || ' thing' || case when n > 1 then 's' else '' end || ' to confirm with the kitchen, listed at the top of the page.' else 'The English and the Vietnamese match.' end,
      'It has not been sent. Read it, correct it if needed, then schedule it.', E'Open it in The Current:\n' || link, 'The Current');
    t2 := concat_ws(E'\n\n', 'Xin chào,', 'Claude đã điền thực đơn ' || week_vi || '.',
      case when n > 0 then 'Có ' || n || ' điều cần hỏi lại nhà bếp, ở đầu trang.' else 'Tiếng Anh và tiếng Việt khớp nhau.' end,
      'Thực đơn chưa được gửi. Vui lòng đọc lại, sửa nếu cần, rồi hẹn giờ gửi.', E'Mở trên The Current:\n' || link, 'The Current');
  else
    subject := 'Claude could not read the menu for ' || week_en;
    t1 := concat_ws(E'\n\n', 'Hello,', 'Claude could not read the menu for ' || week_en || ':', coalesce(nullif(btrim(c ->> 'error'), ''), 'no reason was given.'),
      'The boxes are as they were. Ask again, or type the menu in.', E'Open it in The Current:\n' || link, 'The Current');
    t2 := concat_ws(E'\n\n', 'Xin chào,', 'Claude chưa đọc được thực đơn ' || week_vi || '.',
      'Các ô vẫn như trước. Bạn có thể nhờ lại hoặc tự nhập thực đơn.', E'Mở trên The Current:\n' || link, 'The Current');
  end if;
  insert into adm_mail_queue (kind, ref_id, to_addr, subject, body, html, lang, extra, requested_by)
  values ('notice', m.id, to_addr, left(subject, 200), t1 || E'\n\n------\n\n' || t2,
          adm_mail_page(array[adm_mail_paras(t1), adm_mail_paras(t2)], array['en', 'vi']), 'en',
          jsonb_build_object('event', 'menu_' || (c ->> 'status'), 'menu', m.monday), 'newsletter@pra.edu.vn');
end $$;
revoke all on function adm_menu_claude_mail(adm_menus) from public, anon, authenticated;

-- p_action:
--   ask      office: { note }. Needs the kitchen's file. Not when scheduled or sent.
--   ring     office (the newsletter-claude Edge Function, as the person who asked): once per ask.
--   cancel   office: only while Claude has not started (or a run died 90 minutes ago).
--   settle   office: { index, settled }: a line of "to confirm" ticked off, or put back.
--   claim    Claude: 'requested' -> 'working'.
--   done     Claude: { en, vi, to_confirm, fixes, summary }. Fills in the whole week.
--   fail     Claude: { error }.
create or replace function adm_menu_claude(p_menu uuid, p_action text, p_value jsonb default '{}'::jsonb) returns adm_menus
language plpgsql security definer set search_path = public as $$
declare
  m adm_menus;
  c jsonb;
  st text;
  v jsonb := coalesce(p_value, '{}'::jsonb);
  is_claude boolean := adm_role() = 'newsletter';
  office boolean := adm_newsletter_office();
  stamp text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  stale boolean;
  why text;
  x jsonb;
  i int;
  confirm jsonb := '[]'::jsonb;
  fixes jsonb := '[]'::jsonb;
begin
  if p_action in ('claim', 'done', 'fail') then
    if not is_claude then raise exception 'Only the newsletter login can do this.' using errcode = '42501'; end if;
  elsif not office then
    raise exception 'Only the office can do this.' using errcode = '42501';
  end if;
  select * into m from adm_menus where id = p_menu for update;
  if not found then raise exception 'This menu no longer exists.'; end if;
  c := m.claude;
  st := coalesce(c ->> 'status', '');
  stale := st = 'working' and coalesce((c ->> 'started_on')::timestamptz, now()) < now() - interval '90 minutes';

  if p_action = 'ask' then
    why := adm_menu_closed(m);
    if why is not null then raise exception '%', why; end if;
    if m.file is null then raise exception 'Attach the kitchen''s menu first.'; end if;
    c := jsonb_build_object('status', 'requested', 'asked_by', adm_email(), 'asked_on', stamp,
                            'note', left(btrim(coalesce(v ->> 'note', '')), 500), 'runs', coalesce((c ->> 'runs')::int, 0));

  elsif p_action = 'ring' then
    if st <> 'requested' then raise exception 'This menu is not waiting for Claude.'; end if;
    if c ? 'rung_on' then raise exception 'Claude has already been started for this request.'; end if;
    c := c || jsonb_build_object('rung_on', stamp);

  elsif p_action = 'cancel' then
    if st = 'working' and not stale then raise exception 'Claude has already started on this menu.'; end if;
    if st not in ('requested', 'working') then raise exception 'This menu is not waiting for Claude.'; end if;
    c := c || jsonb_build_object('status', 'cancelled', 'cancelled_by', adm_email(), 'cancelled_on', stamp);

  elsif p_action = 'settle' then
    if coalesce(v ->> 'index', '') !~ '^[0-9]{1,2}$' or (c -> 'to_confirm' -> (v ->> 'index')::int) is null then
      raise exception 'That line is not on the list any more. Reload the page.';
    end if;
    i := (v ->> 'index')::int;
    if coalesce((v ->> 'settled')::boolean, true) then
      c := jsonb_set(c, array['to_confirm', i::text, 'settled'], jsonb_build_object('by', adm_email(), 'on', stamp));
    else
      c := c #- array['to_confirm', i::text, 'settled'];
    end if;

  elsif p_action = 'claim' then
    if st <> 'requested' and not stale then
      raise exception 'This menu is not waiting for Claude (%).', coalesce(nullif(st, ''), 'never asked');
    end if;
    c := (c - 'error') || jsonb_build_object('status', 'working', 'started_on', stamp, 'runs', coalesce((c ->> 'runs')::int, 0) + 1);

  elsif p_action = 'done' then
    if st <> 'working' then raise exception 'Claude has not taken this menu (%).', coalesce(nullif(st, ''), 'never asked'); end if;
    if not adm_menu_grid_ok(v -> 'en') or not adm_menu_grid_ok(v -> 'vi') then
      raise exception 'The menu must have three meals of five days in both languages, up to 12 dishes a box.';
    end if;
    for x in select e from jsonb_array_elements(case when jsonb_typeof(v -> 'to_confirm') = 'array' then v -> 'to_confirm' else '[]'::jsonb end) e limit 40 loop
      if coalesce(x ->> 'day', '') !~ '^[0-4]$' or coalesce(x ->> 'meal', 'lunch') not in ('morning', 'lunch', 'afternoon')
         or btrim(coalesce(x ->> 'en', '')) = '' or btrim(coalesce(x ->> 'vi', '')) = '' then
        raise exception 'A line to confirm needs its day, and its words in both languages.';
      end if;
      confirm := confirm || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
        'day', (x ->> 'day')::int, 'meal', x -> 'meal', 'en', left(x ->> 'en', 400), 'vi', left(x ->> 'vi', 400))));
    end loop;
    for x in select e from jsonb_array_elements(case when jsonb_typeof(v -> 'fixes') = 'array' then v -> 'fixes' else '[]'::jsonb end) e limit 40 loop
      if coalesce(x ->> 'day', '') !~ '^[0-4]$' or coalesce(x ->> 'meal', '') not in ('morning', 'lunch', 'afternoon') or coalesce(x ->> 'lang', '') not in ('en', 'vi') then
        raise exception 'A fix names no box of the menu.';
      end if;
      fixes := fixes || jsonb_build_array(jsonb_build_object('day', (x ->> 'day')::int, 'meal', x ->> 'meal', 'lang', x ->> 'lang',
        'was', left(coalesce(x ->> 'was', ''), 250), 'now', left(coalesce(x ->> 'now', ''), 250)));
    end loop;
    c := (c - 'error') || jsonb_build_object('status', 'done', 'done_on', stamp, 'to_confirm', confirm, 'fixes', fixes,
      'summary', jsonb_build_object('en', left(coalesce(v -> 'summary' ->> 'en', ''), 600), 'vi', left(coalesce(v -> 'summary' ->> 'vi', ''), 600)));
    update adm_menus set en = v -> 'en', vi = v -> 'vi', updated_by = adm_email(), updated_at = now() where id = p_menu;

  elsif p_action = 'fail' then
    if st not in ('requested', 'working') then raise exception 'This menu is not waiting for Claude.'; end if;
    c := c || jsonb_build_object('status', 'failed', 'done_on', stamp,
      'error', left(coalesce(nullif(btrim(v ->> 'error'), ''), 'Claude could not read this menu.'), 500));

  else
    raise exception 'Unknown action: %', p_action;
  end if;

  update adm_menus set claude = c where id = p_menu returning * into m;
  if p_action in ('done', 'fail') then
    begin
      perform adm_menu_claude_mail(m);
    exception when others then
      null; -- an email problem never undoes the work
    end;
  end if;
  return m;
end $$;

-- ---------------- 6. Sending it ----------------
-- Schedules the menu: p_mail { subject, html, text }, made by The Current from the boxes as they are
-- now. Any office account; no approval (Bowen, 24 December 2026). Replaces an earlier schedule.
create or replace function adm_menu_schedule(p_menu uuid, p_send_at timestamptz, p_mail jsonb) returns adm_mail_queue
language plpgsql security definer set search_path = public as $$
declare
  m adm_menus;
  q adm_mail_queue;
  go_at timestamptz := greatest(coalesce(p_send_at, now()), now());
  st text;
  i int;
begin
  if not adm_newsletter_office() then raise exception 'Only the office can schedule the menu.' using errcode = '42501'; end if;
  select * into m from adm_menus where id = p_menu for update;
  if not found then raise exception 'This menu no longer exists.'; end if;
  st := m.claude ->> 'status';
  if st = 'requested' or (st = 'working' and (m.claude ->> 'started_on')::timestamptz > now() - interval '90 minutes') then
    raise exception 'Claude is still reading this menu. Wait for it, or cancel first.';
  end if;
  if exists (select 1 from adm_mail_queue where ref_id = p_menu and kind = 'menu' and status = 'sending') then raise exception 'This menu is being sent right now.'; end if;
  if exists (select 1 from adm_mail_queue where ref_id = p_menu and kind = 'menu' and status = 'sent') then raise exception 'This menu has already been sent to families.'; end if;
  if btrim(coalesce(p_mail ->> 'subject', '')) = '' or coalesce(p_mail ->> 'html', '') = '' then raise exception 'The email is empty.'; end if;
  if length(p_mail ->> 'html') > 200000 or length(coalesce(p_mail ->> 'text', '')) > 100000 then raise exception 'The email is too long.'; end if;
  for i in 0..4 loop
    if jsonb_array_length(m.en -> 'lunch' -> i) = 0 or jsonb_array_length(m.vi -> 'lunch' -> i) = 0 then
      raise exception 'Every day needs its lunch in English and Vietnamese. On a day PRA is closed, say so in the lunch box.';
    end if;
  end loop;
  -- The week in Hội An: after its Friday the menu is of no use to anyone.
  if go_at >= ((m.monday + 5)::timestamp at time zone 'Asia/Ho_Chi_Minh') then raise exception 'That time is after the week of this menu.'; end if;

  update adm_mail_queue set status = 'cancelled', cancelled_by = adm_email(), cancelled_at = now(), error = 'Replaced by a new schedule.'
   where ref_id = p_menu and kind = 'menu' and status in ('ready', 'failed', 'skipped');
  -- To admin@ itself, families in Bcc, as the newsletters go.
  insert into adm_mail_queue (kind, ref_id, to_addr, bcc_addr, subject, body, html, lang, send_at, status, extra, requested_by)
  values ('menu', p_menu, 'admin@palmriveracademy.edu.vn', adm_menu_groups(), left(btrim(p_mail ->> 'subject'), 300), coalesce(p_mail ->> 'text', ''), p_mail ->> 'html', 'en', go_at, 'ready',
          jsonb_build_object('menu', m.monday, 'label', 'Quarter ' || m.quarter || ' · Week ' || m.week), adm_email())
  returning * into q;
  return q;
end $$;

create or replace function adm_menu_unschedule(p_job uuid) returns adm_mail_queue
language plpgsql security definer set search_path = public as $$
declare
  q adm_mail_queue;
begin
  if not adm_newsletter_office() then raise exception 'Only the office can cancel a schedule.' using errcode = '42501'; end if;
  update adm_mail_queue set status = 'cancelled', cancelled_by = adm_email(), cancelled_at = now()
   where id = p_job and kind = 'menu' and status in ('ready', 'failed', 'skipped')
  returning * into q;
  if not found then raise exception 'This schedule cannot be cancelled now (it is being sent, or has gone). Reload the page.'; end if;
  return q;
end $$;

-- A test to staff only: "[Test]" in front, and a yellow box on top saying families have not had it.
create or replace function adm_menu_test(p_menu uuid, p_mail jsonb, p_to text default null) returns adm_mail_queue
language plpgsql security definer set search_path = public as $$
declare
  me text := adm_email();
  q adm_mail_queue;
  rcpt text[];
  a text;
  html text := coalesce(p_mail ->> 'html', '');
  box text;
  k int;
begin
  if not adm_newsletter_office() then raise exception 'Only the office can send a test.' using errcode = '42501'; end if;
  if not exists (select 1 from adm_menus where id = p_menu) then raise exception 'This menu no longer exists.'; end if;
  if btrim(coalesce(p_mail ->> 'subject', '')) = '' or html = '' then raise exception 'The test email is empty.'; end if;
  if length(html) > 200000 then raise exception 'The email is too long.'; end if;
  rcpt := adm_mail_addrs(coalesce(nullif(btrim(coalesce(p_to, '')), ''), me));
  if coalesce(array_length(rcpt, 1), 0) = 0 then raise exception 'Give at least one address to send the test to.'; end if;
  if array_length(rcpt, 1) > 6 then raise exception 'A test goes to six addresses at most.'; end if;
  foreach a in array rcpt loop
    if a !~ '@(pra\.edu\.vn|palmriveracademy\.edu\.vn)$' or a ~ '^(parents_|allstaff@)' then
      raise exception 'Tests go to staff addresses only (@pra.edu.vn): % is not one.', a;
    end if;
  end loop;
  if (select count(*) from adm_mail_queue where kind = 'menu_test' and requested_by = me and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'You have sent ten tests in the last hour. Look in your inbox, or wait a little.';
  end if;
  box := '<div style="max-width:760px;margin:12px auto;padding:12px 16px;background-color:#FFF6DE;border:1px solid #FFE4A0;border-radius:8px;'
    || 'font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#7A5000"><b>Test</b> from ' || adm_mail_esc(adm_mail_who(me)) || '. Families have not received this.</div>';
  k := position('<body' in lower(html));
  if k > 0 then
    k := k + position('>' in substr(html, k)) - 1;
    html := substr(html, 1, k) || box || substr(html, k + 1);
  else
    html := box || html;
  end if;
  insert into adm_mail_queue (kind, ref_id, to_addr, subject, body, html, lang, requested_by, extra)
  values ('menu_test', p_menu, array_to_string(rcpt, ', '), left('[Test] ' || (p_mail ->> 'subject'), 300),
          'TEST from ' || adm_mail_who(me) || E'. Families have not received this.\n\n------\n\n' || coalesce(p_mail ->> 'text', ''), html, 'en', me, '{}'::jsonb)
  returning * into q;
  return q;
end $$;

-- A menu more than twelve hours late waits for a person, as a newsletter does (adm_mailer_due lets
-- other emails go up to two days late). Whoever scheduled it is told. This hangs on the mailer's
-- five-minute check, like the Early Years reminder, so adm_mailer_due itself is not changed.
create or replace function adm_menu_on_mailer() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  q adm_mail_queue;
  t text;
begin
  for q in update adm_mail_queue set status = 'failed',
                  error = 'Not sent: the admin@ script did not run at the time. Send it again, or send it from Gmail.'
            where kind = 'menu' and status = 'ready' and send_at < now() - interval '12 hours'
           returning * loop
    if q.requested_by ~ '^[^@[:space:]]+@(pra|palmriveracademy)\.edu\.vn$' then
      t := concat_ws(E'\n\n', q.error, E'Open it in The Current:\nhttps://current.pra.edu.vn/#/menu?week=' || (q.extra ->> 'menu'));
      insert into adm_mail_queue (kind, ref_id, to_addr, subject, body, html, lang)
      values ('notice', q.ref_id, q.requested_by, 'Menu not sent: ' || (q.extra ->> 'label'), t, adm_mail_office_page(t), 'en');
    end if;
  end loop;
  return new;
exception when others then
  return new; -- a fault in here never stops the outbox
end $$;
revoke all on function adm_menu_on_mailer() from public, anon, authenticated;
drop trigger if exists adm_menu_on_mailer on adm_mailer_key;
create trigger adm_menu_on_mailer after update of last_seen on adm_mailer_key
  for each row execute function adm_menu_on_mailer();

-- ---------------- 7. Who may call what ----------------
revoke all on function adm_menu_start(date, text, int, int, jsonb, jsonb), adm_menu_edit(uuid, jsonb), adm_menu_file(uuid, jsonb),
  adm_menu_claude(uuid, text, jsonb), adm_menu_schedule(uuid, timestamptz, jsonb), adm_menu_unschedule(uuid), adm_menu_test(uuid, jsonb, text) from public, anon;
grant execute on function adm_menu_start(date, text, int, int, jsonb, jsonb), adm_menu_edit(uuid, jsonb), adm_menu_file(uuid, jsonb),
  adm_menu_claude(uuid, text, jsonb), adm_menu_schedule(uuid, timestamptz, jsonb), adm_menu_unschedule(uuid), adm_menu_test(uuid, jsonb, text) to authenticated;

notify pgrst, 'reload schema';
