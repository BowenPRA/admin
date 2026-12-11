-- PRA Admin: the trial-day email (18 November 2026, Yvonne).
-- Run once in Supabase > SQL Editor, after updates-2026-10-22-mail.sql,
-- updates-2026-10-26-trial-students.sql and updates-2026-11-05-lessons-mail.sql.
-- Safe to run again. The app can be deployed before or after it: until it has run,
-- the trial email window says which file to run, and everything else works as before.
--
-- Each family with a trial booked gets one email before the trial day: when and where,
-- what to bring, the trial-day fee, the enrollment form if it has not come in yet, and
-- the Family Guidebook (the PDF on pra.edu.vn) attached. The office writes the wording
-- under Office > Emails > Trial day. The Current flags each trial family that has not
-- had it; the office opens the email filled in for that family, changes what it likes,
-- and presses Send. It goes from admin@ through the outbox, like the website thank-yous.
--
-- 1. adm_students.trial_note: the trial's time or a note ("8:30 to 9:00, with a parent"),
--    shown to the teachers and put in the email.
-- 2. Two kinds of email in the outbox: trial_family (to the family) and trial_test (a
--    test to the sender), and the wording row 'trial_family'.
-- 3. adm_trial_mail_send: office accounts only. Puts the email in the outbox and notes
--    on each child's new-student checklist that it went (onboarding.steps.trial_mail:
--    { at, by, job, for: the first trial day, to }). A test notes nothing.

-- ================================================================
-- 1. The trial's time or note
-- ================================================================
alter table adm_students add column if not exists trial_note text;
comment on column adm_students.trial_note is
  'The trial''s time or a note for the teachers and the trial email, e.g. "8:30 to 9:00, with a parent". Blank for everyone else.';

-- ================================================================
-- 2. Room in the outbox, and the wording
-- ================================================================
alter table adm_mail_queue drop constraint if exists adm_mail_queue_kind_check;
alter table adm_mail_queue add constraint adm_mail_queue_kind_check
  check (kind in ('enroll_family', 'enroll_office', 'web_family', 'web_office', 'newsletter', 'notice', 'test',
                  'lesson_teacher', 'lesson_office', 'trial_family', 'trial_test'));

alter table adm_mail_templates drop constraint if exists adm_mail_templates_key_check;
alter table adm_mail_templates add constraint adm_mail_templates_key_check
  check (key in ('enroll_family', 'web_family', 'office', 'lessons', 'trial_family'));

-- { flag_days: how many days before the first trial day the flag turns urgent,
--   guidebook: { on, url, name }, subject: { en, vi }, body: { en, vi } }.
--   English only for now (vi blank). Keep in step with DEFAULT_TEMPLATES.trial_family
--   in src/lib/mail.js.
insert into adm_mail_templates (key, data) values
('trial_family', jsonb_build_object(
  'flag_days', 7,
  'guidebook', jsonb_build_object(
    'on', true,
    'url', 'https://pra.edu.vn/assets/docs/family-guidebook-2026.pdf',
    'name', 'Palm River Academy Family Guidebook 2026.pdf'),
  'subject', jsonb_build_object(
    'en', 'Trial day at Palm River Academy: {first_day}',
    'vi', ''),
  'body', jsonb_build_object(
    'en', E'Dear {parent},\n\nWe look forward to welcoming {children} to Palm River Academy.\n\n{schedule}\n\nDoors open at 8:00 and classes start at 8:30, so please arrive between 8:00 and 8:30. Nursery, Kindergarten and Primary finish at 15:15, Lower and Upper Secondary at 15:20.\n\nWhat to bring: a backpack, a water bottle and, if you have them, pens and pencils. There are no books to buy and no uniform: children come in their own clothes, with closed-toe shoes for PE. Early Years children also need spare clothes, and nappies and wipes if they use them.\n\n[Lunch: say here whether lunch is included on the trial day, or whether to pack one.]\n\nThe trial day fee is 1,600,000 VND per child per day. Please pay it in cash at the beginning of the day. If you then enroll, what you paid for up to three trial days is taken off the tuition.\n\n{form}\n\nComing by Grab? Enter "The Center Hoi An" as the destination, because Palm River Academy does not come up in the app. Our location: https://maps.app.goo.gl/p4RjaNjZ6VimPsAQA\n\nOur Family Guidebook is attached: drop-off and pick-up, sick days, phones, and everything else families need to know.\n\nIf you have a question, reply to this email or call us on 0968 49 42 45.\n\nThe Admissions Team\nPalm River Academy English Center',
    'vi', '')))
on conflict (key) do nothing;

-- ================================================================
-- 3. Sending it
-- ================================================================
-- p_students: the children the email is about (one family). p_mail = { to, subject, text,
-- html, attachments: [{ url, name }] }, made by The Current from the wording and changed
-- by the office. Attachments are files on pra.edu.vn only. p_test sends it to the sender
-- with "[Test]" in front and a box on top, and notes nothing on the children.
create or replace function adm_trial_mail_send(p_students uuid[], p_mail jsonb, p_test boolean default false)
returns adm_mail_queue
language plpgsql security definer set search_path = public as $$
declare
  me text := adm_email();
  q adm_mail_queue;
  rcpt text[];
  a text;
  f jsonb;
  files jsonb := coalesce(p_mail -> 'attachments', '[]'::jsonb);
  subj text := btrim(coalesce(p_mail ->> 'subject', ''));
  html text := coalesce(p_mail ->> 'html', '');
  body text := coalesce(p_mail ->> 'text', '');
  n int;
  box text;
begin
  if not adm_is_staff() then
    raise exception 'Only office accounts can send the trial email.' using errcode = '42501';
  end if;
  if me !~ '@' then raise exception 'This login has no email address.'; end if;

  n := coalesce(array_length(p_students, 1), 0);
  if n = 0 then raise exception 'Choose at least one child.'; end if;
  if n > 10 then raise exception 'One trial email is for one family: ten children at most.'; end if;
  if (select count(*) from adm_students where id = any(p_students)) <> n then
    raise exception 'One of the children is no longer in The Current. Reload the page.';
  end if;
  if not p_test and exists (select 1 from adm_students where id = any(p_students) and (status <> 'pending' or trial_from is null)) then
    raise exception 'One of the children has no trial booked any more. Reload the page.';
  end if;

  if subj = '' or html = '' then raise exception 'The email is empty.'; end if;
  if length(subj) > 300 then raise exception 'The subject is too long.'; end if;
  if length(html) > 200000 or length(body) > 100000 then raise exception 'The email is too long.'; end if;

  if jsonb_typeof(files) <> 'array' then raise exception 'The attachments are not readable.'; end if;
  if jsonb_array_length(files) > 3 then raise exception 'Three attachments at most.'; end if;
  for f in select * from jsonb_array_elements(files) loop
    if coalesce(f ->> 'url', '') !~ '^https://pra\.edu\.vn/[^[:space:]]+$' or btrim(coalesce(f ->> 'name', '')) = '' then
      raise exception 'Attachments come from pra.edu.vn only: % is not one.', coalesce(f ->> 'url', '(no address)');
    end if;
  end loop;

  if p_test then
    rcpt := array[me];
    if (select count(*) from adm_mail_queue where kind = 'trial_test' and requested_by = me and created_at > now() - interval '1 hour') >= 10 then
      raise exception 'You have sent ten tests in the last hour. Look in your inbox, or wait a little.';
    end if;
    box := '<div style="max-width:560px;margin:12px auto;padding:12px 16px;background:#FFF6DE;border:1px solid #FFE4A0;border-radius:8px;'
      || 'font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#7A5000"><b>Test</b> from '
      || adm_mail_esc(adm_mail_who(me)) || '. The family has not received this. It would go to '
      || adm_mail_esc(coalesce(nullif(btrim(coalesce(p_mail ->> 'to', '')), ''), '(no address yet)')) || '.</div>';
    html := box || html;
    body := 'TEST from ' || adm_mail_who(me) || '. The family has not received this. It would go to '
      || coalesce(nullif(btrim(coalesce(p_mail ->> 'to', '')), ''), '(no address yet)') || E'.\n\n------\n\n' || body;
    subj := '[Test] ' || subj;
  else
    rcpt := adm_mail_addrs(p_mail ->> 'to');
    if coalesce(array_length(rcpt, 1), 0) = 0 then raise exception 'Give the family''s email address.'; end if;
    if array_length(rcpt, 1) > 6 then raise exception 'One trial email goes to six addresses at most.'; end if;
    foreach a in array rcpt loop
      if a !~ '^[^@[:space:],;<>"]+@[^@[:space:],;<>"]+\.[a-z]{2,}$' then
        raise exception '% does not look like an email address.', a;
      end if;
    end loop;
    if (select count(*) from adm_mail_queue where kind = 'trial_family' and requested_by = me and created_at > now() - interval '1 hour') >= 30 then
      raise exception 'You have sent thirty trial emails in the last hour. Wait a little.';
    end if;
  end if;

  insert into adm_mail_queue (kind, ref_id, to_addr, subject, body, html, attachments, lang, requested_by, extra)
  values (case when p_test then 'trial_test' else 'trial_family' end, p_students[1], array_to_string(rcpt, ', '),
          subj, body, html, files, 'en', me, jsonb_build_object('students', to_jsonb(p_students)))
  returning * into q;

  -- Noted on each child's checklist (the step a person would otherwise tick).
  if not p_test then
    update adm_students s
       set onboarding = coalesce(s.onboarding, jsonb_build_object('started_at', now(), 'started_by', me))
         || jsonb_build_object('steps', coalesce(s.onboarding -> 'steps', '{}'::jsonb) || jsonb_build_object('trial_mail',
              jsonb_build_object('at', now(), 'by', me, 'job', q.id, 'for', s.trial_from, 'to', q.to_addr)))
     where s.id = any(p_students);
  end if;
  return q;
end $$;

revoke all on function adm_trial_mail_send(uuid[], jsonb, boolean) from public, anon;
grant execute on function adm_trial_mail_send(uuid[], jsonb, boolean) to authenticated;
grant select, insert, update, delete on adm_students to authenticated;

notify pgrst, 'reload schema';

-- The test. A made-up family with two trial children; a test email, then the real
-- one, as an office account would send them. Everything is taken back out when the
-- block ends, whether it worked or not, so nothing reaches the outbox. If anything is
-- wrong, this file stops here with the reason in red.
do $$
declare
  v_family uuid;
  v_a uuid;
  v_b uuid;
  q adm_mail_queue;
  ob jsonb;
  mail jsonb := jsonb_build_object('to', 'selftest-trial@trial-selftest.invalid', 'subject', 'Trial day at Palm River Academy: Wednesday 25 November',
    'text', 'Dear parents', 'html', '<div>Dear parents</div>',
    'attachments', jsonb_build_array(jsonb_build_object('url', 'https://pra.edu.vn/assets/docs/family-guidebook-2026.pdf', 'name', 'Guidebook.pdf')));
begin
  insert into adm_families (name, email) values ('Zztrial family', 'selftest-trial@trial-selftest.invalid') returning id into v_family;
  insert into adm_students (family_id, full_name, level, status, active, trial_from, trial_to, trial_note, student_code)
  values (v_family, 'Zztrial One', 'Year 3', 'pending', false, current_date + 7, current_date + 7, '8:30 to 9:00', 'ZZTRIAL1') returning id into v_a;
  insert into adm_students (family_id, full_name, level, status, active, trial_from, trial_to, student_code)
  values (v_family, 'Zztrial Two', 'Year 5', 'pending', false, current_date + 7, current_date + 9, 'ZZTRIAL2') returning id into v_b;

  -- A teacher may not send it.
  perform set_config('request.jwt.claims', '{"email": "selftest-teacher@pra.edu.vn", "app_metadata": {"role": "teacher"}}', true);
  begin
    perform adm_trial_mail_send(array[v_a, v_b], mail, false);
    raise exception 'a teacher could send the trial email';
  exception when insufficient_privilege then null;
  end;

  perform set_config('request.jwt.claims', '{"email": "selftest-office@pra.edu.vn", "app_metadata": {"role": "admin"}}', true);
  -- A file from anywhere else is refused.
  begin
    perform adm_trial_mail_send(array[v_a], mail || jsonb_build_object('attachments', jsonb_build_array(jsonb_build_object('url', 'https://example.com/x.pdf', 'name', 'x.pdf'))), false);
    raise exception 'an attachment from outside pra.edu.vn was accepted';
  exception when others then
    if sqlerrm not like 'Attachments come from pra.edu.vn only%' then raise; end if;
  end;

  -- The test goes to the sender and notes nothing.
  q := adm_trial_mail_send(array[v_a, v_b], mail, true);
  if q.kind <> 'trial_test' or q.to_addr <> 'selftest-office@pra.edu.vn' or q.subject not like '[Test] %' or q.status <> 'ready' then
    raise exception 'the test email was not written as it should be (%, %, %)', q.kind, q.to_addr, q.subject;
  end if;
  if exists (select 1 from adm_students where id in (v_a, v_b) and onboarding -> 'steps' ? 'trial_mail') then
    raise exception 'the test email was noted on a child';
  end if;

  -- The real one goes to the family and is noted on both children, with each one's first trial day.
  q := adm_trial_mail_send(array[v_a, v_b], mail, false);
  if q.kind <> 'trial_family' or q.to_addr <> 'selftest-trial@trial-selftest.invalid' or q.ref_id <> v_a or jsonb_array_length(q.attachments) <> 1 then
    raise exception 'the trial email was not written as it should be (%, %)', q.kind, q.to_addr;
  end if;
  select onboarding into ob from adm_students where id = v_b;
  if ob -> 'steps' -> 'trial_mail' ->> 'job' is distinct from q.id::text
     or ob -> 'steps' -> 'trial_mail' ->> 'for' is distinct from (current_date + 7)::text
     or ob ->> 'started_at' is null then
    raise exception 'the trial email was not noted on the child: %', ob;
  end if;

  -- A child who is no longer on trial cannot be sent one.
  update adm_students set status = 'active', active = true where id = v_b;
  begin
    perform adm_trial_mail_send(array[v_a, v_b], mail, false);
    raise exception 'a child with no trial was sent the trial email';
  exception when others then
    if sqlerrm not like 'One of the children has no trial booked%' then raise; end if;
  end;

  raise exception 'PRA_TRIAL_MAIL_TEST_OK';
exception when others then
  if sqlerrm <> 'PRA_TRIAL_MAIL_TEST_OK' then
    raise exception 'The trial email is not working: %', sqlerrm;
  end if;
end $$;

select 'The trial email is set up: the wording is under Office > Emails > Trial day. '
    || 'The test family and its emails were taken back out: nothing was added or sent.' as result;
