-- PRA Admin: Claude checks and translates a newsletter (3 December 2026).
-- Run once in Supabase > SQL Editor, after updates-2026-10-16-newsletter.sql and
-- updates-2026-10-22-mail.sql. Safe to run again.
-- Run on 3 December 2026 from the browser pane, on Bowen's word ("Success. No rows
-- returned"; the four functions and two policies checked afterwards). The same evening
-- 'ring' and the 15-minute rule on 'ask' were added (one press, at most one run): run the
-- file again for those. Later that night the Early Years draft was added (Bowen: "build
-- it"): 'draft' on ask, the teachers' answers readable, empty English boxes fillable and
-- new sections addable in a draft. Run the file again for that too. Needs
-- updates-2026-10-22-ey-questions.sql (the answers table) to have been run. Run again by
-- Bowen on 4 December 2026; the new function, the answers rule and adm_newsletter_claude_add
-- were checked afterwards with the newsletter login.
-- 11 December 2026 (Bowen: "build it"): "Fix the formatting", a third tick beside checking
-- the English and writing the Vietnamese: 'format' on ask, adm_newsletter_words(), and the
-- rule in adm_newsletter_claude_edit that lets Claude rewrite an English text box only when
-- 'format' was ticked and its words stay exactly the same. Run the file again for that.
-- Run again by Bowen on 11 December 2026 ("Success. No rows returned"); adm_newsletter_words
-- was checked afterwards with the newsletter login.
-- 23 December 2026 (Bowen: "yes, build it"): "Suggest photos", a tick in the same window:
-- 'photos' on ask and done, section 7 (which photos may be suggested, their small copies for the
-- newsletter login, the check on every photo Claude suggests, and the guard that refuses an album
-- photo that is not checked or was delisted, whoever adds it). Needs
-- updates-2026-09-28-event-photos.sql. Run the file again for that.
-- Run again on 23 December 2026 from the browser pane, on Bowen's word ("Success. No rows returned");
-- checked afterwards with the newsletter login: checked photos only, small copies only.
--
-- Suggest photos: Claude looks at the small copies of the photos in that week's albums that are
-- checked against the no-photo list and listed, and suggests a cover, photos for the sections and
-- sets of photos. They wait in settings.photo_ideas with "Use these" and "Keep mine": Claude never
-- puts a photo in the issue, and the database refuses any other photo.
--
-- Fix the formatting: Claude changes the formatting of the English text boxes itself
-- (bullets for a typed list, the deadline in bold, a list of dates written the same way,
-- long paragraphs split), and the same in the Vietnamese. The database compares the words
-- before and after (adm_newsletter_words) and refuses the change if one word differs. Each
-- part it changes keeps what was there in data.claude.format, for Undo in The Current.
--
-- Early Years draft: when staff tick "Draft from the teachers' answers" (Early Years issues
-- only), the routine also reads that week's answers (adm_ey_answers) and writes the opening,
-- the class sections, Cooking and Family Reminders into the issue: only into English boxes
-- that are empty, and as new sections. It never writes over English someone wrote.
--
-- Office staff press "Ask Claude to check" in the newsletter editor, or choose Claude
-- under "English is done". That marks the issue as asked (settings.claude.status =
-- 'requested'). A Claude Code cloud routine (repository BowenPRA/newsletter, the same way
-- the inbox triage and the photo routine run) signs in as newsletter@pra.edu.vn, made by
-- scripts/create-newsletter-account.mjs with app_metadata.role = 'newsletter'. It:
--   - takes the issue ('working');
--   - writes the Vietnamese of the parts that have none, or whose English changed;
--   - leaves its English suggestions beside each part, for staff to use or skip;
--   - says it has finished ('done'), with a short report, and emails whoever asked.
--
-- What the newsletter login may do, and nothing else:
--   adm_newsletters, adm_newsletter_parts   read
--   adm_newsletter_claude()                 take an issue that was asked for; say it is done or failed
--   adm_newsletter_claude_edit()            in the issue it has taken: the Vietnamese, the
--                                           "made from" note (vi_from) and its own box (claude);
--                                           in a draft also English boxes that are empty;
--                                           with "Fix the formatting" ticked, the formatting
--                                           of an English text (en.body), never its words
--   adm_newsletter_claude_add()             in a draft: add a section (no photos)
--   adm_ey_answers                          read (the teachers' weekly answers)
--   adm_newsletter_photo_pool()             the photos it may suggest for an issue; and, in the
--                                           private photo bucket, read their small copies only
-- It cannot change the words of English someone wrote, the photos, the order or the subject,
-- publish, schedule or delete anything, and it cannot touch an issue that is published or
-- scheduled.
--
-- Where the state lives:
--   adm_newsletters.settings.claude  { status: requested | working | done | failed | cancelled,
--     asked_by, asked_on, note, check_en, write_vi, draft, format, photos, via, runs, started_on,
--     done_on, summary { en, vi }, to_confirm [{ part, en, vi }], subject,
--     counts { vi, suggest, drafted, format, photos }, error, cancelled_by, cancelled_on, learned_on }
--   adm_newsletters.settings.photo_ideas  { on, ideas: [{ id, kind: cover | section | set, part,
--     after, icon, heading { en, vi }, photos: [{ photo, at, focus, alt { en, vi } }], why { en, vi },
--     outcome }] } (photo = adm_event_photos.id; outcome is written by staff's click)
--   adm_newsletter_parts.data.claude { vi: { on, text, items, words, photos, read },
--     suggest: { <id>: { path, was, value, vi_path, vi_value, why { en, vi }, outcome } },
--     format: { on, fields: [{ path, was, now }], read, undone } }

-- ================================================================
-- 1. The newsletter login reads every issue and part
-- ================================================================
drop policy if exists nl_claude_read on adm_newsletters;
create policy nl_claude_read on adm_newsletters for select to authenticated using (adm_role() = 'newsletter');
drop policy if exists nlp_claude_read on adm_newsletter_parts;
create policy nlp_claude_read on adm_newsletter_parts for select to authenticated using (adm_role() = 'newsletter');
-- The Early Years teachers' weekly answers, for a draft.
drop policy if exists ey_claude_read on adm_ey_answers;
create policy ey_claude_read on adm_ey_answers for select to authenticated using (adm_role() = 'newsletter');

-- Whether a text box is empty (no words once the HTML is taken out).
create or replace function adm_newsletter_blank(t text) returns boolean
language sql immutable as $$
  select regexp_replace(regexp_replace(coalesce(t, ''), '<[^>]*>', '', 'g'), '&nbsp;|[[:space:]]', '', 'g') = ''
$$;

-- The words of a text box, to tell a formatting change from a change of words: the HTML
-- taken out (paragraphs, bullets and line breaks become new lines, bold, italics and links
-- go), a "-", "•", "*" or "–" typed at the start of a line dropped (it becomes a bullet),
-- the usual entities read, and every run of spaces and new lines made one space. Two texts
-- with the same words give the same result whatever their formatting. The routine's
-- tools/newsletter.mjs (wordsKey) does the same before it writes anything.
create or replace function adm_newsletter_words(t text) returns text
language sql immutable as $$
  select btrim(regexp_replace(
    replace(replace(replace(replace(replace(replace(replace(
      regexp_replace(
        regexp_replace(
          regexp_replace(coalesce(t, ''), '<[[:space:]]*/?[[:space:]]*(br|p|li|ul|ol|div)([[:space:]][^>]*)?/?>', E'\n', 'gi'),
          '<[^>]*>', '', 'g'),
        E'(^|\n)[[:space:]]*[-•*–][[:space:]]+', E'\\1', 'g'),
      '&nbsp;', ' '), '&lt;', '<'), '&gt;', '>'), '&quot;', '"'), '&#39;', ''''), '&amp;', '&'), chr(160), ' '),
    '[[:space:]]+', ' ', 'g'))
$$;

-- ================================================================
-- 2. Whether an issue is scheduled to be emailed and has not gone yet
-- ================================================================
create or replace function adm_newsletter_scheduled(p_issue uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return exists (select 1 from adm_mail_queue
                  where ref_id = p_issue and kind = 'newsletter' and status in ('waiting', 'ready', 'sending'));
exception when undefined_table then
  return false;
end $$;

-- ================================================================
-- 3. The email to whoever asked, when Claude has finished (or could not)
-- ================================================================
-- In English, then Vietnamese. Only to a PRA address. Any error is caught by the caller.
create or replace function adm_newsletter_claude_mail(r adm_newsletters, c jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  to_addr text := lower(btrim(coalesce(c ->> 'asked_by', '')));
  ok boolean := c ->> 'status' = 'done';
  name_en text := case r.edition when 'ey' then 'the Early Years newsletter' else 'The Palm River Post' end;
  name_vi text := case r.edition when 'ey' then 'bản tin Early Years' else 'bản tin The Palm River Post' end;
  week_en text := case when r.quarter is not null and r.week is not null then ' (Quarter ' || r.quarter || ' · Week ' || r.week || ')' else '' end;
  week_vi text := case when r.quarter is not null and r.week is not null then ' (Quý ' || r.quarter || ' · Tuần ' || r.week || ')' else '' end;
  link text := 'https://current.pra.edu.vn/#/newsletter/' || r.id;
  n_vi int := coalesce((c -> 'counts' ->> 'vi')::int, 0);
  n_sug int := coalesce((c -> 'counts' ->> 'suggest')::int, 0);
  n_draft int := coalesce((c -> 'counts' ->> 'drafted')::int, 0);
  n_fmt int := coalesce((c -> 'counts' ->> 'format')::int, 0);
  n_pho int := coalesce((c -> 'counts' ->> 'photos')::int, 0);
  n_conf int := case when jsonb_typeof(c -> 'to_confirm') = 'array' then jsonb_array_length(c -> 'to_confirm') else 0 end;
  sum_en text := btrim(coalesce(c -> 'summary' ->> 'en', ''));
  sum_vi text := btrim(coalesce(c -> 'summary' ->> 'vi', ''));
  subject text;
  t1 text;
  t2 text;
begin
  if to_addr !~ '^[^@[:space:]]+@pra\.edu\.vn$' then return; end if;
  if ok then
    subject := 'Claude has checked ' || name_en || ' for ' || adm_mail_day(r.issue_date, 'en');
    t1 := concat_ws(E'\n\n',
      'Hello,',
      'Claude has checked ' || name_en || ' for ' || adm_mail_day(r.issue_date, 'en') || week_en || '.',
      nullif(sum_en, ''),
      concat_ws(E'\n',
        case when n_draft > 0 then n_draft || ' part' || case when n_draft > 1 then 's' else '' end || ' drafted from the teachers'' answers. Read them and add the photos.' end,
        case when n_fmt > 0 then 'Formatting fixed in ' || n_fmt || ' part' || case when n_fmt > 1 then 's' else '' end || ', the words unchanged. Each is marked "Formatting by Claude", with Undo.' end,
        case when n_vi > 0 then 'Vietnamese written for ' || n_vi || ' part' || case when n_vi > 1 then 's' else '' end || '. Each is marked "Vietnamese by Claude" until someone has read it.' end,
        case when n_sug > 0 then n_sug || ' suggestion' || case when n_sug > 1 then 's' else '' end || ' for the English, beside the parts: use each one or keep yours.' end,
        case when n_pho > 0 then n_pho || ' photo' || case when n_pho > 1 then 's' else '' end || ' suggested, with where each one goes. Nothing is in the issue until someone presses "Use these".' end,
        case when n_conf > 0 then n_conf || ' thing' || case when n_conf > 1 then 's' else '' end || ' to confirm, at the top of the issue.' end),
      E'Open it in The Current:\n' || link,
      'The Current');
    t2 := concat_ws(E'\n\n',
      'Xin chào,',
      'Claude đã kiểm tra ' || name_vi || ' số ra ' || adm_mail_day(r.issue_date, 'vi') || week_vi || '.',
      nullif(sum_vi, ''),
      concat_ws(E'\n',
        case when n_draft > 0 then 'Đã viết nháp ' || n_draft || ' phần từ câu trả lời của giáo viên. Vui lòng đọc lại và thêm ảnh.' end,
        case when n_fmt > 0 then 'Đã sửa định dạng ở ' || n_fmt || ' phần, giữ nguyên chữ. Mỗi phần có nhãn "Định dạng do Claude sửa", có nút Hoàn tác.' end,
        case when n_vi > 0 then 'Đã viết tiếng Việt cho ' || n_vi || ' phần. Mỗi phần có nhãn "Tiếng Việt do Claude viết" cho đến khi có người đọc lại.' end,
        case when n_sug > 0 then n_sug || ' gợi ý sửa tiếng Anh, nằm cạnh từng phần: dùng gợi ý hoặc giữ bản của mình.' end,
        case when n_pho > 0 then 'Gợi ý ' || n_pho || ' ảnh và chỗ đặt từng ảnh. Ảnh chỉ vào bản tin khi có người bấm "Dùng các ảnh này".' end,
        case when n_conf > 0 then n_conf || ' điều cần xác nhận, ở đầu số này.' end),
      E'Mở trên The Current:\n' || link,
      'The Current');
  else
    subject := 'Claude could not check ' || name_en || ' for ' || adm_mail_day(r.issue_date, 'en');
    t1 := concat_ws(E'\n\n',
      'Hello,',
      'Claude could not finish checking ' || name_en || ' for ' || adm_mail_day(r.issue_date, 'en') || week_en || ':',
      coalesce(nullif(btrim(c ->> 'error'), ''), 'no reason was given.'),
      'Nothing more happens until someone presses "Ask Claude to check" again. What it wrote before it stopped is kept.',
      E'Open it in The Current:\n' || link,
      'The Current');
    t2 := concat_ws(E'\n\n',
      'Xin chào,',
      'Claude chưa kiểm tra xong ' || name_vi || ' số ra ' || adm_mail_day(r.issue_date, 'vi') || week_vi || '.',
      'Sẽ không có gì xảy ra cho đến khi có người bấm "Nhờ Claude kiểm tra" lần nữa. Phần Claude đã viết trước khi dừng vẫn được giữ.',
      E'Mở trên The Current:\n' || link,
      'The Current');
  end if;
  insert into adm_mail_queue (kind, ref_id, to_addr, subject, body, html, lang, extra, requested_by)
  values ('notice', r.id, to_addr, left(subject, 200), t1 || E'\n\n------\n\n' || t2,
          adm_mail_page(array[adm_mail_paras(t1), adm_mail_paras(t2)], array['en', 'vi']), 'en',
          jsonb_build_object('event', 'claude_' || (c ->> 'status')), 'newsletter@pra.edu.vn');
end $$;

-- ================================================================
-- 4. Asking, cancelling, taking, finishing
-- ================================================================
-- p_action:
--   ask      office: { check_en, write_vi, draft, format, photos, note, via }. Not when published or scheduled,
--            and not again within 15 minutes of an ask Claude has not started on.
--   ring     office (the newsletter-claude Edge Function, as the person who asked):
--            allowed once per ask, so one press starts at most one run.
--   cancel   office: only while Claude has not started.
--   claim    the newsletter login: 'requested' -> 'working' (or a 'working' left by a
--            run that died 90 minutes ago). An issue published or scheduled meanwhile
--            becomes 'failed' and is left alone.
--   done     the newsletter login: { summary { en, vi }, to_confirm, subject, counts, photos }.
--   fail     the newsletter login: { error }.
--   learned  the newsletter login: notes that it has read what staff changed afterwards.
-- Returns the issue's Claude state as saved.
create or replace function adm_newsletter_claude(p_issue uuid, p_action text, p_value jsonb default '{}'::jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  r adm_newsletters;
  c jsonb;
  st text;
  v jsonb := coalesce(p_value, '{}'::jsonb);
  is_claude boolean := adm_role() = 'newsletter';
  office boolean := adm_newsletter_office();
  stamp text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  stale boolean;
  ideas jsonb;
begin
  select * into r from adm_newsletters where id = p_issue for update;
  if r.id is null then raise exception 'This issue no longer exists.'; end if;
  c := coalesce(r.settings -> 'claude', '{}'::jsonb);
  st := coalesce(c ->> 'status', '');
  stale := st = 'working' and coalesce((c ->> 'started_on')::timestamptz, now()) < now() - interval '90 minutes';

  if p_action = 'ask' then
    if not office then raise exception 'Only office accounts can ask Claude to check a newsletter.'; end if;
    if r.status = 'published' then raise exception 'This issue is on the website already. Claude checks an issue before it is published.'; end if;
    if adm_newsletter_scheduled(p_issue) then raise exception 'This issue is scheduled to be emailed. Cancel the schedule first, then ask Claude.'; end if;
    if st = 'working' and not stale then raise exception 'Claude is checking this issue now. Wait for it to finish.'; end if;
    if st = 'requested' and coalesce((c ->> 'asked_on')::timestamptz, now() - interval '1 day') > now() - interval '15 minutes' then
      raise exception 'Claude has already been asked about this issue and usually starts within a few minutes.';
    end if;
    if not coalesce((v ->> 'check_en')::boolean, true) and not coalesce((v ->> 'write_vi')::boolean, true)
       and not coalesce((v ->> 'format')::boolean, false)
       and not coalesce((v ->> 'photos')::boolean, false)
       and not (r.edition = 'ey' and coalesce((v ->> 'draft')::boolean, false)) then
      raise exception 'Tick at least one: check the English, fix the formatting, suggest photos, or write the Vietnamese.';
    end if;
    if coalesce((v ->> 'photos')::boolean, false) and not exists (select 1 from adm_newsletter_pool(r.issue_date)) then
      raise exception 'There are no checked photos for this week yet. Add them in the Photos tab and check them against the no-photo list, then ask Claude.';
    end if;
    c := jsonb_build_object(
      'status', 'requested',
      'asked_by', adm_email(),
      'asked_on', stamp,
      'note', left(btrim(coalesce(v ->> 'note', '')), 1000),
      'check_en', coalesce((v ->> 'check_en')::boolean, true),
      'write_vi', coalesce((v ->> 'write_vi')::boolean, true),
      -- Drafting from the teachers' answers is for the Early Years newsletter only.
      'draft', r.edition = 'ey' and coalesce((v ->> 'draft')::boolean, false),
      -- Fix the formatting (11 Dec 2026): off unless ticked, so an older screen never asks for it.
      'format', coalesce((v ->> 'format')::boolean, false),
      -- Suggest photos (23 Dec 2026): the same.
      'photos', coalesce((v ->> 'photos')::boolean, false),
      'via', case when v ->> 'via' = 'english_done' then 'english_done' else 'button' end,
      'runs', coalesce((c ->> 'runs')::int, 0));

  elsif p_action = 'ring' then
    if not office then raise exception 'Only office accounts can start Claude.'; end if;
    if st <> 'requested' then raise exception 'This issue is not waiting for Claude.'; end if;
    if c ? 'rung_on' then raise exception 'Claude has already been started for this request.'; end if;
    c := c || jsonb_build_object('rung_on', stamp);

  elsif p_action = 'cancel' then
    if not office then raise exception 'Only office accounts can do this.'; end if;
    if st = 'working' and not stale then raise exception 'Claude has already started on this issue.'; end if;
    if st not in ('requested', 'working') then raise exception 'This issue is not waiting for Claude.'; end if;
    c := c || jsonb_build_object('status', 'cancelled', 'cancelled_by', adm_email(), 'cancelled_on', stamp);

  elsif p_action = 'claim' then
    if not is_claude then raise exception 'Only the newsletter login can take an issue.'; end if;
    if st <> 'requested' and not stale then
      raise exception 'This issue is not waiting for Claude (%).', coalesce(nullif(st, ''), 'never asked');
    end if;
    if r.status = 'published' or adm_newsletter_scheduled(p_issue) then
      c := c || jsonb_build_object('status', 'failed', 'done_on', stamp,
        'error', 'The issue was published or scheduled before Claude started, so nothing was changed.');
    else
      c := (c - 'error') || jsonb_build_object('status', 'working', 'started_on', stamp, 'runs', coalesce((c ->> 'runs')::int, 0) + 1);
    end if;

  elsif p_action = 'done' then
    if not is_claude then raise exception 'Only the newsletter login can do this.'; end if;
    if st <> 'working' then raise exception 'Claude has not taken this issue (%).', coalesce(nullif(st, ''), 'never asked'); end if;
    if coalesce((c ->> 'photos')::boolean, false) and jsonb_typeof(v -> 'photos') = 'array' and jsonb_array_length(v -> 'photos') > 0 then
      perform adm_newsletter_check_ideas(p_issue, r.issue_date, v -> 'photos');
      ideas := jsonb_build_object('on', stamp, 'ideas', v -> 'photos');
    end if;
    c := (c - 'error') || jsonb_build_object(
      'status', 'done',
      'done_on', stamp,
      'summary', case when jsonb_typeof(v -> 'summary') = 'object' then v -> 'summary' else '{}'::jsonb end,
      'to_confirm', case when jsonb_typeof(v -> 'to_confirm') = 'array' then v -> 'to_confirm' else '[]'::jsonb end,
      'subject', nullif(btrim(coalesce(v ->> 'subject', '')), ''),
      'counts', case when jsonb_typeof(v -> 'counts') = 'object' then v -> 'counts' else '{}'::jsonb end);

  elsif p_action = 'fail' then
    if not is_claude then raise exception 'Only the newsletter login can do this.'; end if;
    if st not in ('requested', 'working') then raise exception 'This issue is not waiting for Claude.'; end if;
    c := c || jsonb_build_object('status', 'failed', 'done_on', stamp,
      'error', left(coalesce(nullif(btrim(v ->> 'error'), ''), 'Claude could not finish this issue.'), 500));

  elsif p_action = 'learned' then
    if not is_claude then raise exception 'Only the newsletter login can do this.'; end if;
    c := c || jsonb_build_object('learned_on', stamp);

  else
    raise exception 'Unknown action: %', p_action;
  end if;

  update adm_newsletters set settings = jsonb_set(coalesce(settings, '{}'::jsonb), '{claude}', c, true)
      || case when ideas is null then '{}'::jsonb else jsonb_build_object('photo_ideas', ideas) end
   where id = p_issue;

  if p_action in ('done', 'fail') or (p_action = 'claim' and c ->> 'status' = 'failed') then
    begin
      perform adm_newsletter_claude_mail(r, c);
    exception when others then
      null; -- an email problem never undoes the work
    end;
  end if;
  return c;
end $$;
grant execute on function adm_newsletter_claude(uuid, text, jsonb) to authenticated;

-- ================================================================
-- 5. Claude's changes to one part
-- ================================================================
-- p_edits: [{ path: ['vi', 'body'], value: '<p>…</p>' }, { path: ['claude', 'vi'], value: {…} },
--           { path: [...], delete: true }, …], applied together.
-- Allowed paths, and nothing else:
--   vi.<field>, vi_from, items.<id>.vi, items.<id>.vi_from, words.<id>.vi,
--   photos.@<id>.vi, and anything under claude;
--   in a draft (Early Years), also en.<field> when that box is empty now;
--   with "Fix the formatting" ticked, also en.body when it has words, if the words stay
--   the same (adm_newsletter_words).
-- Only while the issue is the one Claude has taken, and not published or scheduled.
create or replace function adm_newsletter_claude_edit(p_part uuid, p_edits jsonb) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare
  r adm_newsletter_parts;
  n adm_newsletters;
  e jsonb;
  p text[];
  d jsonb;
  del boolean;
  t timestamptz;
begin
  if adm_role() <> 'newsletter' then raise exception 'Only the newsletter login can use this.'; end if;
  select * into r from adm_newsletter_parts where id = p_part for update;
  if r.id is null then raise exception 'This part of the newsletter no longer exists.'; end if;
  select * into n from adm_newsletters where id = r.newsletter_id;
  if coalesce(n.settings -> 'claude' ->> 'status', '') <> 'working' then
    raise exception 'Claude has not taken this issue, so it cannot change it.';
  end if;
  if n.status = 'published' or adm_newsletter_scheduled(n.id) then
    raise exception 'This issue was published or scheduled meanwhile: Claude changes nothing more in it.';
  end if;
  if jsonb_typeof(p_edits) is distinct from 'array' then raise exception 'The changes must be a list.'; end if;

  d := coalesce(r.data, '{}'::jsonb);
  for e in select x from jsonb_array_elements(p_edits) x loop
    p := array(select jsonb_array_elements_text(e -> 'path'));
    del := coalesce((e ->> 'delete')::boolean, false);
    if array_length(p, 1) is null then raise exception 'A change has no path.'; end if;
    -- Fix the formatting: an English text with words in it may take new formatting, never new words.
    if p = array['en', 'body'] and not del
       and coalesce((n.settings -> 'claude' ->> 'format')::boolean, false)
       and not adm_newsletter_blank(d #>> p)
       and adm_newsletter_words(d #>> p) is distinct from adm_newsletter_words(e ->> 'value') then
      raise exception 'Fixing the formatting may not change the words of the English text.';
    end if;
    if not (
         (p[1] = 'vi' and array_length(p, 1) = 2)
      or (p[1] = 'vi_from' and array_length(p, 1) = 1)
      or (p[1] = 'items' and array_length(p, 1) = 3 and p[3] in ('vi', 'vi_from'))
      or (p[1] = 'words' and array_length(p, 1) = 3 and p[3] = 'vi')
      or (p[1] = 'photos' and array_length(p, 1) = 3 and left(p[2], 1) = '@' and p[2] <> '@order' and p[3] = 'vi')
      or (p[1] = 'claude')
      -- A draft fills English boxes nobody has written in (judged on the part as it was).
      or (p[1] = 'en' and array_length(p, 1) = 2 and not del
          and coalesce((n.settings -> 'claude' ->> 'draft')::boolean, false)
          and adm_newsletter_blank(r.data #>> p))
      -- Fix the formatting: the same words in a new formatting (checked just above).
      or (p = array['en', 'body'] and not del
          and coalesce((n.settings -> 'claude' ->> 'format')::boolean, false)
          and not adm_newsletter_blank(d #>> p))
    ) then
      raise exception 'The newsletter login may write only the Vietnamese, its own notes and, in a draft, empty English boxes (with "Fix the formatting", also the formatting of an English text); not %.', array_to_string(p, '.');
    end if;
    -- A date, reminder or word someone removed a moment ago stays removed.
    if p[1] in ('items', 'words') and (d #> p[1:2]) is null then continue; end if;
    if p[1] = 'photos' then
      d := adm_newsletter_photo_edit(d, p, e -> 'value', del, true, r.newsletter_id);
    elsif del then
      d := d #- p;
    else
      d := adm_jsonb_set_deep(d, p, e -> 'value');
    end if;
  end loop;

  update adm_newsletter_parts set data = d where id = p_part returning updated_at into t;
  return t;
end $$;
grant execute on function adm_newsletter_claude_edit(uuid, jsonb) to authenticated;

-- ================================================================
-- 6. In a draft: a new section
-- ================================================================
-- A 'story' part at p_position, with only these keys of p_data: icon, en, vi, vi_from,
-- claude (its photos start empty: staff add them). Only in an Early Years draft Claude has
-- taken, and not once the issue is published or scheduled. Returns the new part's id.
create or replace function adm_newsletter_claude_add(p_issue uuid, p_position double precision, p_data jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  n adm_newsletters;
  d jsonb := coalesce(p_data, '{}'::jsonb);
  pid uuid;
begin
  if adm_role() <> 'newsletter' then raise exception 'Only the newsletter login can use this.'; end if;
  select * into n from adm_newsletters where id = p_issue;
  if n.id is null then raise exception 'This issue no longer exists.'; end if;
  if coalesce(n.settings -> 'claude' ->> 'status', '') <> 'working' or not coalesce((n.settings -> 'claude' ->> 'draft')::boolean, false) then
    raise exception 'Claude may add a section only to an Early Years issue it is drafting.';
  end if;
  if n.status = 'published' or adm_newsletter_scheduled(n.id) then
    raise exception 'This issue was published or scheduled meanwhile: Claude changes nothing more in it.';
  end if;
  if p_position is null then raise exception 'Where should the section go?'; end if;
  if jsonb_typeof(d -> 'en') is distinct from 'object' or adm_newsletter_blank(d -> 'en' ->> 'heading') then
    raise exception 'A new section needs an English heading.';
  end if;
  insert into adm_newsletter_parts (newsletter_id, position, type, public, data)
  values (p_issue, p_position, 'story', true, jsonb_strip_nulls(jsonb_build_object(
    'icon', d -> 'icon', 'en', d -> 'en', 'vi', coalesce(d -> 'vi', '{}'::jsonb), 'vi_from', d -> 'vi_from',
    'claude', d -> 'claude')) || jsonb_build_object('photos', '[]'::jsonb))
  returning id into pid;
  return pid;
end $$;
grant execute on function adm_newsletter_claude_add(uuid, double precision, jsonb) to authenticated;

-- ================================================================
-- 7. Suggest photos (23 December 2026)
-- ================================================================
-- The photos an issue may use: checked against the no-photo list, still listed, in an album of the
-- two weeks before its Friday. Only for the functions below: nobody may call it directly.
create or replace function adm_newsletter_pool(d date) returns setof adm_event_photos
language sql stable security definer set search_path = public as $$
  select p.* from adm_event_photos p join adm_photo_events e on e.id = p.event_id
   where coalesce(p.cleared, false) and coalesce(p.listed, true)
     and e.event_date between d - 13 and d
$$;
revoke all on function adm_newsletter_pool(date) from public, anon, authenticated;

-- The same photos as the newsletter login and the office see them: what each shows, its shape, its
-- small copy, and the issue it has already been in (other than this one).
create or replace function adm_newsletter_photo_pool(p_issue uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  d date;
begin
  if adm_role() <> 'newsletter' and not adm_newsletter_office() then
    raise exception 'Only office accounts can see the photos for a newsletter.';
  end if;
  select issue_date into d from adm_newsletters where id = p_issue;
  if not found then raise exception 'This issue no longer exists.'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
        'id', p.id, 'album', e.name, 'date', e.event_date, 'code', p.code, 'title', p.title, 'caption', p.caption,
        'score', p.score, 'hero', coalesce(p.hero, false), 'class', p.tags -> 'class', 'flags', p.privacy_flags,
        'w', p.width, 'h', p.height, 'focus', p.focus, 'taken', p.taken_at,
        'thumb', coalesce(p.files ->> (p.look || '_thumb'), p.files ->> 'original_thumb'), 'web', p.files ->> 'web', 'sizes', p.files -> 'sizes',
        'used', u.used) order by e.event_date desc, p.score desc nulls last, p.seq)
      from adm_newsletter_pool(d) p
      join adm_photo_events e on e.id = p.event_id
      left join lateral (
        select string_agg(distinct n.edition || ' ' || n.issue_date, ', ') as used from adm_newsletters n
         where n.id <> p_issue and (n.settings -> 'cover' ->> 'album_photo' = p.id::text
           or exists (select 1 from adm_newsletter_parts q, jsonb_array_elements(case when jsonb_typeof(q.data -> 'photos') = 'array' then q.data -> 'photos' else '[]'::jsonb end) x
                       where q.newsletter_id = n.id and x ->> 'album_photo' = p.id::text))
      ) u on true), '[]'::jsonb);
end $$;
revoke all on function adm_newsletter_photo_pool(uuid) from public, anon;
grant execute on function adm_newsletter_photo_pool(uuid) to authenticated;

-- The newsletter login may open the small copies of checked, listed photos, and no other file.
create or replace function adm_newsletter_thumb_ok(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select adm_role() = 'newsletter' and exists (
    select 1 from adm_event_photos p
     where coalesce(p.cleared, false) and coalesce(p.listed, true)
       and p_name = coalesce(p.files ->> (p.look || '_thumb'), p.files ->> 'original_thumb'))
$$;
revoke all on function adm_newsletter_thumb_ok(text) from public, anon;
grant execute on function adm_newsletter_thumb_ok(text) to authenticated;
drop policy if exists adm_event_photos_newsletter_read on storage.objects;
create policy adm_event_photos_newsletter_read on storage.objects for select to authenticated
  using (bucket_id = 'adm-event-photos' and adm_newsletter_thumb_ok(name));

-- Every photo Claude suggests is one of those, and is suggested once; every section it names is in
-- the issue. Anything else is refused, and nothing of the run is marked as finished.
create or replace function adm_newsletter_check_ideas(p_issue uuid, d date, ideas jsonb) returns void
language plpgsql stable security definer set search_path = public as $$
declare
  x jsonb;
  ids text[];
  bad text;
begin
  if octet_length(ideas::text) > 60000 then raise exception 'Too many photo suggestions.'; end if;
  for x in select v from jsonb_array_elements(ideas) v loop
    if coalesce(x ->> 'kind', '') not in ('cover', 'section', 'set') or jsonb_typeof(x -> 'photos') is distinct from 'array'
       or jsonb_array_length(x -> 'photos') not between 1 and 8 then
      raise exception 'A photo suggestion is for the cover, a section or a set, with 1 to 8 photos.';
    end if;
    if x ->> 'kind' = 'section' and not exists (select 1 from adm_newsletter_parts q where q.newsletter_id = p_issue and q.id::text = x ->> 'part' and q.type = 'story') then
      raise exception 'A photo suggestion is for a section that is not in this issue.';
    end if;
  end loop;
  select array_agg(ph ->> 'photo') into ids from jsonb_array_elements(ideas) i, jsonb_array_elements(i -> 'photos') ph;
  if (select count(distinct i) from unnest(ids) i) <> cardinality(ids) then raise exception 'A photo is suggested twice.'; end if;
  select i into bad from unnest(ids) i where not exists (select 1 from adm_newsletter_pool(d) p where p.id::text = i) limit 1;
  if found then raise exception 'Claude may suggest only photos of this week that are checked against the no-photo list and listed in the Photos tab.'; end if;
end $$;
revoke all on function adm_newsletter_check_ideas(uuid, date, jsonb) from public, anon, authenticated;

-- An album photo goes into an issue only while it is checked and listed, whoever adds it (by hand or
-- from a suggestion). Photos already in the part are left alone, so nothing there stops saving.
create or replace function adm_newsletter_album_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  now_ids text[];
  old_ids text[] := '{}';
begin
  if tg_table_name = 'adm_newsletters' then
    now_ids := array[new.settings -> 'cover' ->> 'album_photo'];
    if tg_op = 'UPDATE' then old_ids := array[old.settings -> 'cover' ->> 'album_photo']; end if;
  else
    now_ids := array(select x ->> 'album_photo' from jsonb_array_elements(case when jsonb_typeof(new.data -> 'photos') = 'array' then new.data -> 'photos' else '[]'::jsonb end) x);
    if tg_op = 'UPDATE' then
      old_ids := array(select x ->> 'album_photo' from jsonb_array_elements(case when jsonb_typeof(old.data -> 'photos') = 'array' then old.data -> 'photos' else '[]'::jsonb end) x);
    end if;
  end if;
  if exists (select 1 from unnest(now_ids) i
              where i is not null and not (i = any (array_remove(old_ids, null)))
                and not exists (select 1 from adm_event_photos p where p.id::text = i and coalesce(p.cleared, false) and coalesce(p.listed, true))) then
    raise exception 'That photo is not checked against the no-photo list, or was taken out of its album. Look at it in the Photos tab first.';
  end if;
  return new;
end $$;
drop trigger if exists adm_newsletter_album_guard on adm_newsletter_parts;
create trigger adm_newsletter_album_guard before insert or update of data on adm_newsletter_parts
  for each row execute function adm_newsletter_album_guard();
drop trigger if exists adm_newsletter_cover_guard on adm_newsletters;
create trigger adm_newsletter_cover_guard before insert or update of settings on adm_newsletters
  for each row execute function adm_newsletter_album_guard();

notify pgrst, 'reload schema';
