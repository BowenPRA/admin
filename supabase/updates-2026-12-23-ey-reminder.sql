-- PRA Admin: a reminder to whoever has not answered the Early Years questions (23 December 2026).
-- Run once in Supabase > SQL Editor, after updates-2026-10-22-ey-questions.sql,
-- updates-2026-10-22-mail.sql and updates-2026-11-18-trial-email.sql. Safe to run again.
-- Run on 23 December 2026. The same day Quarter 4's first day was corrected to 25 March, and the
-- week is now that of its Friday, as the newsletter's: run the file again for those.
--
-- Bowen, 23 December 2026: "having like an end of day check. They'll email the people who
-- haven't added their parts for the early years newsletter".
--
-- What it does, each week with classes:
--   the day before the week's last class day, 15:00 (Thursday in a normal week, Wednesday when
--     Friday has no classes): one email to each person with a section that has no answer,
--     naming those sections, with a link to the page;
--   the last class day, 08:00: one email to Seth if something is still missing;
--   nothing else that week, and nothing in a break or once that week's issue is published.
-- If the mailer is not running at the time, the email is written when it is back, but not
-- after 17:00 (11:00 for Seth's): a reminder that late helps nobody.
--
-- No Claude in it: an empty box is something the database can see. The switch, and who gets
-- the second email, are in The Current > Emails > Office alerts (adm_mail_templates 'office',
-- data.ey_reminder = { on, to }; on unless switched off).
--
-- When it runs: the mailer script in admin@ asks for work every five minutes, and
-- adm_mailer_due then writes adm_mailer_key.last_seen. The trigger in part 5 hangs on that, so
-- adm_mailer_due itself is not changed. Any fault in here is caught there: the outbox goes on.

-- ---------------- 1. Room in the outbox ----------------
alter table adm_mail_queue drop constraint if exists adm_mail_queue_kind_check;
alter table adm_mail_queue add constraint adm_mail_queue_kind_check
  check (kind in ('enroll_family', 'enroll_office', 'web_family', 'web_office', 'newsletter', 'notice', 'test',
                  'lesson_teacher', 'lesson_office', 'trial_family', 'trial_test', 'ey_reminder', 'menu', 'menu_test'));  -- the menu's two are used by updates-2026-12-24-menu.sql

-- ---------------- 2. Class days ----------------
-- The calendar saved in Settings; while none has been saved, the one The Current comes with
-- (DEFAULT_CALENDAR in src/lib/fees.js: tests/database-rules.test.js compares the two).
create or replace function adm_calendar() returns jsonb
language sql stable security definer set search_path = public as $$
  select '{
    "schoolYear": "2026-2027",
    "quarters": [
      { "id": "q1", "start": "2026-08-04", "end": "2026-10-08" },
      { "id": "q2", "start": "2026-10-15", "end": "2026-12-17" },
      { "id": "q3", "start": "2027-01-05", "end": "2027-03-24" },
      { "id": "q4", "start": "2027-03-25", "end": "2027-06-04" }],
    "closed": [["2026-08-31", "2026-09-02"], ["2026-10-09", "2026-10-14"], ["2026-11-24"], ["2026-12-18", "2027-01-04"],
      ["2027-02-03", "2027-02-15"], ["2027-03-26"], ["2027-04-16"], ["2027-04-26", "2027-04-30"]],
    "makeup": ["2027-01-29", "2027-02-01", "2027-02-02"]
  }'::jsonb || coalesce((select jsonb_strip_nulls(value) from adm_settings
                          where key = 'calendar' and jsonb_typeof(value -> 'quarters') = 'array'), '{}'::jsonb)
$$;

create or replace function adm_class_day(d date) returns boolean
language sql stable security definer set search_path = public as $$
  with c as materialized (select adm_calendar() as v)
  select extract(isodow from d) < 6
    and exists (select 1 from c, jsonb_array_elements(v -> 'quarters') q
                 where d between (q ->> 'start')::date and (q ->> 'end')::date)
    and not exists (select 1 from c, jsonb_array_elements(v -> 'closed') x
                     where d between (case when jsonb_typeof(x) = 'array' then x ->> 0 else x #>> '{}' end)::date
                                 and (case when jsonb_typeof(x) = 'array' then coalesce(x ->> 1, x ->> 0) else x #>> '{}' end)::date)
    and not exists (select 1 from c, jsonb_array_elements_text(v -> 'makeup') m where m::date = d)
$$;

-- ---------------- 3. The questions, and who has not answered ----------------
-- The sections of the two forms (EY_FORMS in src/lib/newsletter/eyQuestions.js: the same test
-- compares them). `area`: the subject on the Teachers page whose teacher answers it; null = the
-- homeroom teacher. `shared`: one answer for both classes (Cooking), listed once here.
create or replace function adm_ey_sections()
returns table (n int, class_key text, year_group text, section text, en text, vi text, area text, shared boolean)
language sql immutable as $$
  select * from (values
    (1,  'nursery', 'Nursery', 'focus', 'Weekly Learning Focus', 'Trọng tâm học tập trong tuần', null, false),
    (2,  'nursery', 'Nursery', 'communication', 'Communication & Language', 'Giao tiếp & Ngôn ngữ', 'communication', false),
    (3,  'nursery', 'Nursery', 'math', 'Numbers & Reasoning', 'Toán', 'math', false),
    (4,  'nursery', 'Nursery', 'understanding_world', 'Theme-Based Discovery', 'Khám phá theo chủ đề', 'understanding_world', false),
    (5,  'nursery', 'Nursery', 'applied_english', 'Applied English', 'Tiếng Anh ứng dụng', 'applied_english', false),
    (6,  'nursery', 'Nursery', 'cooking', 'Cooking', 'Nấu ăn', 'cooking', true),
    (7,  'nursery', 'Nursery', 'physical', 'Physical Development', 'Phát triển thể chất', 'physical', false),
    (8,  'nursery', 'Nursery', 'expressive_arts', 'Make & Create', 'Sáng tạo', 'expressive_arts', false),
    (9,  'nursery', 'Nursery', 'growing', 'Growing Together', 'Cùng nhau trưởng thành', null, false),
    (10, 'nursery', 'Nursery', 'ahead', 'Looking Ahead', 'Tuần tới', null, false),
    (11, 'nursery', 'Nursery', 'reminders', 'Reminders', 'Ghi nhớ', null, false),
    (12, 'kindergarten', 'Kindergarten', 'focus', 'Weekly Learning Focus', 'Trọng tâm học tập trong tuần', null, false),
    (13, 'kindergarten', 'Kindergarten', 'communication', 'Phonics & Early Reading', 'Ngữ âm và đọc sớm', 'communication', false),
    (14, 'kindergarten', 'Kindergarten', 'math', 'Numbers & Reasoning', 'Toán', 'math', false),
    (15, 'kindergarten', 'Kindergarten', 'understanding_world', 'Understanding the World', 'Khám phá thế giới xung quanh', 'understanding_world', false),
    (16, 'kindergarten', 'Kindergarten', 'science', 'Investigate & Describe', 'Khoa học và khám phá', 'understanding_world', false),
    (17, 'kindergarten', 'Kindergarten', 'applied_english', 'Applied English', 'Tiếng Anh ứng dụng', 'applied_english', false),
    (18, 'kindergarten', 'Kindergarten', 'physical', 'Physical Development', 'Phát triển thể chất', 'physical', false),
    (19, 'kindergarten', 'Kindergarten', 'expressive_arts', 'Creative & Play Experiences', 'Sáng tạo và vui chơi', 'expressive_arts', false),
    (20, 'kindergarten', 'Kindergarten', 'growing', 'Growing Together', 'Cùng nhau trưởng thành', null, false),
    (21, 'kindergarten', 'Kindergarten', 'ahead', 'Looking Ahead', 'Tuần tới', null, false),
    (22, 'kindergarten', 'Kindergarten', 'reminders', 'Reminders', 'Ghi nhớ', null, false)
  ) as s (n, class_key, year_group, section, en, vi, area, shared)
$$;

-- The sections of a week with no answer (no box of theirs has three letters or more, as on the
-- page), and who answers each: the area's teachers on the Teachers page, or the homeroom
-- teachers when nobody is ticked for it. A section nobody is down for has no email.
create or replace function adm_ey_missing(p_year text, p_quarter int, p_week int)
returns table (n int, class_key text, year_group text, section text, en text, vi text, shared boolean, email text, name text)
language sql stable security definer set search_path = public as $$
  with open_sections as (
    select s.* from adm_ey_sections() s
     where not exists (select 1 from adm_ey_answers a
                        where a.school_year = p_year and a.quarter = p_quarter and a.week = p_week
                          and split_part(a.question, '.', 1) = s.section and (s.shared or a.class_key = s.class_key)
                          and length(btrim(a.answer, E' \t\r\n')) >= 3)
  ), staff as (
    select lower(btrim(t.email)) as email, btrim(concat_ws(' ', nullif(t.title, ''), t.name)) as name, t.subjects, t.homeroom_groups
      from adm_teachers t where coalesce(t.active, true)
  ), area_writers as (
    select o.n, st.email, st.name from open_sections o join staff st on o.area || ':' || o.year_group = any(st.subjects)
  )
  select o.n, o.class_key, o.year_group, o.section, o.en, o.vi, o.shared, w.email, w.name
    from open_sections o
    left join lateral (
      select aw.email, aw.name from area_writers aw where aw.n = o.n
      union
      select st.email, st.name from staff st
       where o.year_group = any(st.homeroom_groups) and not exists (select 1 from area_writers aw where aw.n = o.n)
    ) w on true
$$;

-- 'Nursery: Weekly Learning Focus, Reminders': a line for each class for one person, or (no
-- p_email) for each class and whoever answers it.
create or replace function adm_ey_lines(p_year text, p_quarter int, p_week int, p_email text, p_lang text) returns text
language sql stable security definer set search_path = public as $$
  select string_agg(line, E'\n' order by first_n) from (
    select min(m.n) as first_n,
           m.year_group || case when p_email is null then ' (' || coalesce(m.who, 'nobody is down for it') || ')' else '' end
             || ': ' || string_agg(case when p_lang = 'vi' then m.vi else m.en end
                  || case when m.shared then case when p_lang = 'vi' then ' (cả hai lớp)' else ' (both classes)' end else '' end, ', ' order by m.n) as line
      from (select x.n, x.year_group, x.en, x.vi, x.shared, case when p_email is null then string_agg(distinct x.name, ', ') end as who
              from adm_ey_missing(p_year, p_quarter, p_week) x
             where p_email is null or x.email = p_email
             group by x.n, x.year_group, x.en, x.vi, x.shared) m
     group by m.year_group, m.who) z
$$;

-- ---------------- 4. The check ----------------
-- Writes the emails due at p_now, if any, and returns how many. p_now is only ever another
-- time in a test.
create or replace function adm_ey_remind(p_now timestamptz default now()) returns int
language plpgsql security definer set search_path = public as $$
declare
  local_now timestamp := p_now at time zone 'Asia/Ho_Chi_Minh';
  today date := local_now::date;
  monday date := date_trunc('week', local_now)::date;
  opts jsonb := coalesce(adm_mail_template('office') -> 'ey_reminder', '{}'::jsonb);
  cal jsonb;
  last_day date;    -- the week's last class day: the newsletter goes that day
  ask_day date;     -- the class day before it
  step text;
  q jsonb;
  v_year text;
  v_quarter int;
  v_week int;
  v_key text;
  link text;
  r record;
  t_en text;
  t_vi text;
  subj text;
  many boolean;
  sent int := 0;
begin
  if coalesce((opts ->> 'on')::boolean, true) = false then return 0; end if;
  if not ((local_now::time >= '15:00' and local_now::time < '17:00') or (local_now::time >= '08:00' and local_now::time < '11:00')) then return 0; end if;

  select max(d) into last_day from (select monday + i as d from generate_series(0, 4) i) w where adm_class_day(d);
  select max(d) into ask_day from (select monday + i as d from generate_series(0, 4) i) w where d < last_day and adm_class_day(d);
  step := case when today = ask_day and local_now::time >= '15:00' then 'ask'
               when today = last_day and local_now::time < '11:00' then 'missing' end;
  if step is null then return 0; end if;

  -- The quarter and week, counted as the newsletter counts them: from the week's Friday (answerWeek in eyAnswers.js).
  cal := adm_calendar();
  select x into q from jsonb_array_elements(cal -> 'quarters') x where (x ->> 'start')::date <= monday + 4 order by x ->> 'start' desc limit 1;
  v_year := cal ->> 'schoolYear';
  v_quarter := regexp_replace(q ->> 'id', '\D', '', 'g')::int;
  v_week := (monday - date_trunc('week', (q ->> 'start')::timestamp)::date) / 7 + 1;
  v_key := v_year || ' q' || v_quarter || ' w' || v_week || ' ' || step;

  -- Once a week for each step, and never for an issue families already have.
  if exists (select 1 from adm_mail_queue where kind = 'ey_reminder' and extra ->> 'key' = v_key) then return 0; end if;
  if exists (select 1 from adm_newsletters where edition = 'ey' and status = 'published'
                and school_year = v_year and quarter = v_quarter and week = v_week) then return 0; end if;

  link := 'https://current.pra.edu.vn/#/newsletter/questions?q=' || v_quarter || '&w=' || v_week;

  if step = 'ask' then
    for r in select m.email, count(distinct m.n) as how_many, (array_agg(m.class_key order by m.n))[1] as class_key
               from adm_ey_missing(v_year, v_quarter, v_week) m
              where m.email ~ '^[^@[:space:]]+@pra\.edu\.vn$' group by m.email order by m.email loop
      many := r.how_many > 1;
      subj := 'Early Years newsletter: ' || r.how_many || ' section' || case when many then 's' else '' end || ' still to answer today';
      t_en := concat_ws(E'\n\n', 'Hello,',
        case when many then 'These sections of this week''s Early Years questions have no answer yet:' else 'This section of this week''s Early Years questions has no answer yet:' end,
        adm_ey_lines(v_year, v_quarter, v_week, r.email, 'en'),
        'Please answer by the end of today. One or two sentences are enough.',
        E'Open the questions:\n' || link || '&c=' || r.class_key,
        'The Current');
      t_vi := concat_ws(E'\n\n', 'Xin chào,',
        'Trong bộ câu hỏi Early Years tuần này, ' || case when many then 'các mục sau' else 'mục sau' end || ' chưa có câu trả lời:',
        adm_ey_lines(v_year, v_quarter, v_week, r.email, 'vi'),
        'Vui lòng trả lời trong hôm nay. Mỗi mục chỉ cần một hai câu, viết bằng tiếng Anh.',
        E'Mở trang câu hỏi:\n' || link || '&c=' || r.class_key,
        'The Current');
      insert into adm_mail_queue (kind, to_addr, subject, body, html, lang, extra)
      values ('ey_reminder', r.email, subj, t_en || E'\n\n------\n\n' || t_vi,
              adm_mail_page(array[adm_mail_paras(t_en), adm_mail_paras(t_vi)], array['en', 'vi']), 'en',
              jsonb_build_object('key', v_key, 'step', step, 'quarter', v_quarter, 'week', v_week));
      sent := sent + 1;
    end loop;
  else
    t_en := adm_ey_lines(v_year, v_quarter, v_week, null, 'en');
    if t_en is null then return 0; end if;
    t_en := concat_ws(E'\n\n', 'Hello,',
      'The Early Years newsletter goes out today. These sections still have no answer:',
      t_en,
      E'Open the questions:\n' || link,
      'The Current');
    insert into adm_mail_queue (kind, to_addr, subject, body, html, lang, extra)
    values ('ey_reminder', coalesce(nullif(btrim(opts ->> 'to'), ''), 'seth@pra.edu.vn'),
            'Early Years newsletter: answers still missing this morning', t_en, adm_mail_office_page(t_en), 'en',
            jsonb_build_object('key', v_key, 'step', step, 'quarter', v_quarter, 'week', v_week));
    sent := 1;
  end if;
  return sent;
end $$;

-- ---------------- 5. When the mailer checks in ----------------
create or replace function adm_ey_remind_on_mailer() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin
    perform adm_ey_remind();
  exception when others then
    raise warning 'Early Years reminder: %', sqlerrm; -- never in the way of the emails that are waiting
  end;
  return null;
end $$;
drop trigger if exists adm_ey_remind_on_mailer on adm_mailer_key;
create trigger adm_ey_remind_on_mailer after update of last_seen on adm_mailer_key
  for each row execute function adm_ey_remind_on_mailer();

-- Nobody calls these from outside.
revoke all on function adm_calendar(), adm_class_day(date), adm_ey_sections(), adm_ey_missing(text, int, int),
  adm_ey_lines(text, int, int, text, text), adm_ey_remind(timestamptz), adm_ey_remind_on_mailer() from public, anon, authenticated;

notify pgrst, 'reload schema';

-- ---------------- 6. The test (everything it writes is undone when the block ends) ----------------
do $$
declare
  n int;
begin
  if not adm_class_day('2027-01-07') or adm_class_day('2026-12-24') or adm_class_day('2027-01-09') then raise exception 'the class days are wrong'; end if;
  if has_function_privilege('authenticated', 'adm_ey_remind(timestamptz)', 'execute') then raise exception 'the check can be called from outside'; end if;
  update adm_mail_templates set data = data || '{"ey_reminder": {"on": true}}'::jsonb where key = 'office';
  delete from adm_ey_answers where school_year = '2026-2027' and quarter = 3 and week = 1;
  delete from adm_mail_queue where kind = 'ey_reminder';
  insert into adm_teachers (email, name, title, role, homeroom_groups, active) values ('zz-selftest-ey@pra.edu.vn', 'Zz', 'Ms.', 'teacher', array['Nursery'], true);
  if adm_ey_remind('2027-01-07 14:55+07') <> 0 then raise exception 'it wrote before 15:00'; end if;
  if adm_ey_remind('2026-12-24 15:05+07') <> 0 then raise exception 'it wrote in the winter break'; end if;
  n := adm_ey_remind('2027-01-07 15:05+07');
  if not exists (select 1 from adm_mail_queue where kind = 'ey_reminder' and to_addr = 'zz-selftest-ey@pra.edu.vn'
                    and body like '%Nursery: Weekly Learning Focus,%Ghi nhớ%' and body not like '%Kindergarten%') then
    raise exception 'a homeroom teacher with nothing answered is not reminded (% written)', n;
  end if;
  if adm_ey_remind('2027-01-07 15:10+07') <> 0 then raise exception 'it wrote twice'; end if;
  raise exception 'PRA_EY_REMINDER_TEST_OK %', n;
exception when others then
  if sqlerrm not like 'PRA_EY_REMINDER_TEST_OK%' then
    raise exception 'The Early Years reminder is not in place, and nothing was changed: %', sqlerrm;
  end if;
end $$;

select 'The Early Years reminder is in place. The first one can go on ' || adm_mail_day(d.day, 'en') || ' at 15:00, to whoever has sections with no answer.' as result
  from (select min(x.day) as day from (
          select g::date as day from generate_series(now() at time zone 'Asia/Ho_Chi_Minh', now() at time zone 'Asia/Ho_Chi_Minh' + interval '60 days', interval '1 day') g) x
         where adm_class_day(x.day)
           and (select count(*) from generate_series(1, 5 - extract(isodow from x.day)::int) i where adm_class_day(x.day + i)) = 1) d;
