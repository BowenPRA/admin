-- PRA Admin: the database part of Bowen's decisions of 23 December 2026. RUN on 23 December 2026, on
-- Bowen's word ("The decisions of 23 December are in place").
-- Run once in Supabase > SQL Editor, after updates-2026-12-22-review.sql. Safe to run again.
-- The app can be deployed before or after it: no table, column or row changes, and no page needs it.
--
-- What it does:
--   1. The thank-you for the website's contact form carries nothing the sender typed (decision 2).
--      Anyone can send that form with a stranger's address, so a name box was 120 characters of
--      their own text in an email from admin@. The email now greets "parents" / "ba mẹ", also where
--      the wording saved on Office > Emails has a {name} spot. The office's alert still shows
--      everything that was typed, and the saved wording is not changed.
--      A family who picks a time and no day no longer reads "a campus tour on in the morning".
--   2. A newsletter that stops at "Sending did not finish" emails Seth and Bowen, once each time it
--      happens (decision 4). The other two failures already did.
--
-- Both change a function of updates-2026-10-22-mail.sql, copied whole with only that part changed; who
-- may call them stays as it was. Do not run that older file again after this one. One new function,
-- for the database's own use only.
-- PRA Learn: no change. No new table, so no new grants.

-- ================================================================
-- 1. The contact form's thank-you: nothing the sender typed
-- ================================================================
create or replace function adm_mail_web_message(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  w adm_web_messages;
  tpl jsonb := adm_mail_template('web_family');
  office jsonb := adm_mail_template('office');
  m record;
  lang text;
  day_en text;
  day_vi text;
  when_en text;
  when_vi text;
  on_en text;
  req_en text;
  req_vi text;
  want_en text;
  family_line text;
  send_to text;
begin
  select * into w from adm_web_messages where id = p_id;
  if not found then return; end if;
  if coalesce(w.created_at, now()) < (select created_at from adm_mailer_key where id = 1) then return; end if;
  if exists (select 1 from adm_mail_queue where ref_id = p_id and kind in ('web_family', 'web_office')) then return; end if;
  lang := case when w.lang = 'vi' then 'vi' else 'en' end;
  send_to := adm_mail_minus(w.email, adm_mail_recent(w.email));

  -- 'Tuesday 27 October, in the morning' / 'thứ Ba, 27/10/2026, buổi sáng'
  day_en := regexp_replace(adm_mail_day(w.visit_date, 'en'), ' [0-9]{4}$', '');
  day_vi := adm_mail_day(w.visit_date, 'vi');
  when_en := nullif(concat_ws(', ', nullif(day_en, ''), case w.visit_time when 'morning' then 'in the morning' when 'afternoon' then 'in the afternoon' end), '');
  when_vi := nullif(concat_ws(', ', nullif(day_vi, ''), case w.visit_time when 'morning' then 'buổi sáng' when 'afternoon' then 'buổi chiều' end), '');
  -- A time with no day: 'a campus tour in the morning', not 'on in the morning'.
  on_en := case when coalesce(day_en, '') = '' then ' ' else ' on ' end;
  req_en := case w.want
    when 'tour' then case when when_en is null then 'You asked for a campus tour. We will contact you to agree a day and time.'
                     else 'You asked for a campus tour' || on_en || when_en || '. We will confirm the day and time with you.' end
    when 'call' then case when when_en is null then 'You asked for a video call. We will contact you to agree a day and time.'
                     else 'You asked for a video call' || on_en || when_en || '. We will confirm the day and time with you.' end
    when 'global' then 'You asked about the Global Program.'
    else '' end;
  req_vi := case w.want
    when 'tour' then case when when_vi is null then 'Ba mẹ muốn đặt lịch tham quan. PRA sẽ liên hệ để hẹn ngày giờ với ba mẹ.'
                     else 'Ba mẹ đã đặt lịch tham quan vào ' || when_vi || '. PRA sẽ xác nhận lại ngày giờ với ba mẹ.' end
    when 'call' then case when when_vi is null then 'Ba mẹ muốn trò chuyện qua video. PRA sẽ liên hệ để hẹn ngày giờ với ba mẹ.'
                     else 'Ba mẹ đã hẹn trò chuyện qua video vào ' || when_vi || '. PRA sẽ xác nhận lại ngày giờ với ba mẹ.' end
    when 'global' then 'Ba mẹ muốn tìm hiểu về Global Program.'
    else '' end;
  want_en := case w.want when 'tour' then 'campus tour request' when 'call' then 'video call request'
    when 'global' then 'Global Program question' else 'message' end;

  if coalesce((tpl ->> 'on')::boolean, false) is false then
    insert into adm_mail_queue (kind, ref_id, to_addr, lang, status, error)
    values ('web_family', p_id, coalesce(w.email, ''), lang, 'skipped', 'Thank-you emails were switched off.');
    family_line := 'not sent (thank-you emails are switched off)';
  elsif coalesce(w.email, '') !~ '@' then
    insert into adm_mail_queue (kind, ref_id, lang, status, error)
    values ('web_family', p_id, lang, 'skipped', 'No email address in the message.');
    family_line := 'not sent (no email address)';
  elsif send_to = '' then
    insert into adm_mail_queue (kind, ref_id, to_addr, lang, status, error)
    values ('web_family', p_id, w.email, lang, 'skipped', 'A thank-you already went to this address in the last 24 hours.');
    family_line := 'not sent (a thank-you already went to this address in the last 24 hours)';
  else
    -- Nothing the sender typed goes in: anyone can put a stranger's address on this form. A {name}
    -- in the wording saved on Office > Emails is filled with these words, never with the name typed.
    select * into m from adm_mail_family(tpl, lang,
      jsonb_build_object('name', 'parents', 'request', req_en, 'when', coalesce(when_en, '')),
      jsonb_build_object('name', 'ba mẹ', 'request', req_vi, 'when', coalesce(when_vi, '')));
    insert into adm_mail_queue (kind, ref_id, to_addr, subject, body, html, lang)
    values ('web_family', p_id, send_to, m.subject, m.body, m.html, lang);
    family_line := 'going to ' || send_to;
  end if;

  if coalesce((office ->> 'on')::boolean, false) and coalesce(office ->> 'to', '') ~ '@' then
    insert into adm_mail_queue (kind, ref_id, to_addr, subject, body, html, lang)
    select 'web_office', p_id, office ->> 'to', x.subject, x.body, adm_mail_office_page(x.body), 'en'
      from (select
        'Website: ' || want_en || ' from ' || coalesce(nullif(trim(w.name), ''), w.email) as subject,
        concat_ws(E'\n',
          'A family has written through the form on pra.edu.vn.',
          '',
          'Name: ' || coalesce(nullif(trim(w.name), ''), '(not given)'),
          'Email: ' || coalesce(nullif(w.email, ''), '(none)'),
          'Phone: ' || coalesce(nullif(w.phone, ''), '(none)'),
          case when when_en is not null then 'Day asked for: ' || when_en end,
          case when nullif(w.child_age, '') is not null then 'Child''s age: ' || w.child_age end,
          'Written: ' || case when lang = 'vi' then 'in Vietnamese' else 'in English' end,
          case when nullif(trim(w.message), '') is not null then E'\nTheir message:\n' || trim(w.message) end,
          '',
          'Thank-you email to the family: ' || family_line,
          '',
          'It is waiting on the Leads page of The Current:',
          'https://current.pra.edu.vn/#/leads') as body) x;
  end if;
end $$;

-- ================================================================
-- 2. A newsletter whose sending did not finish: tell Seth and Bowen
-- ================================================================
-- The email itself. For adm_mailer_due only. (Being a new name, it is also how
-- scripts/check-live-sql.mjs can tell that this file has run.)
create or replace function adm_newsletter_unfinished(q adm_mail_queue) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform adm_mail_notice(q.ref_id, 'Newsletter may not have been sent: ' || concat_ws(', ', q.extra ->> 'name', q.extra ->> 'label'),
    concat_ws(E'\n', 'Sending did not finish, so The Current does not know whether families got it.',
      case when q.extra ? 'published_at' then 'Its page is on the website already.' end,
      '', 'Look in Sent in admin@ first. Only if it is not there, send it again from The Current:',
      'https://current.pra.edu.vn/#/newsletter/' || q.ref_id));
end $$;
revoke all on function adm_newsletter_unfinished(adm_mail_queue) from public, anon, authenticated;

create or replace function adm_mailer_due(p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  q adm_mail_queue;
  built boolean := false;
  jobs jsonb;
begin
  if not adm_mailer_ok(p_key) then raise exception 'Not allowed.' using errcode = '42501'; end if;
  update adm_mailer_key set last_seen = now() where id = 1;  -- Supabase refuses an update with no WHERE through the API

  -- Taken by a run that never said how it went: Gmail may have sent it, so it is never sent again by itself.
  -- For a newsletter Seth and Bowen are told, once: from here on it is failed, not sending.
  for q in update adm_mail_queue set status = 'failed',
                  error = 'Sending did not finish. Look in admin@ Sent before sending it again.'
            where status = 'sending' and claimed_at < now() - interval '20 minutes'
           returning * loop
    if q.kind = 'newsletter' then perform adm_newsletter_unfinished(q); end if;
  end loop;
  -- Thank-yous and alerts more than two days late are not worth sending.
  update adm_mail_queue set status = 'skipped',
         error = 'Not sent: more than two days late (the admin@ script was not running).'
   where status = 'ready' and kind <> 'newsletter' and send_at < now() - interval '2 days';
  -- A newsletter more than twelve hours late waits for someone to decide.
  for q in update adm_mail_queue set status = 'failed',
                  error = 'Not sent: the admin@ script did not run at the time. Send it again, or send it from Gmail.'
            where status = 'ready' and kind = 'newsletter' and send_at < now() - interval '12 hours'
           returning * loop
    perform adm_mail_notice(q.ref_id, 'Newsletter not sent: ' || (q.extra ->> 'name') || ', ' || (q.extra ->> 'label'),
      concat_ws(E'\n', q.error, '', 'https://current.pra.edu.vn/#/newsletter/' || q.ref_id));
  end loop;

  -- Put approved newsletters on the website ten minutes before they go (unless
  -- someone has published the issue by hand since it was scheduled).
  for q in select * from adm_mail_queue
            where kind = 'newsletter' and status = 'ready' and send_at <= now() + interval '10 minutes'
              and extra ? 'pending' and not extra ? 'published_at'
            for update skip locked loop
    update adm_newsletters
       set status = 'published', published = q.extra -> 'pending',
           publish_count = coalesce((q.extra ->> 'round')::int, publish_count + 1),
           settings = settings || jsonb_strip_nulls(jsonb_build_object('published_print', q.extra ->> 'print')),
           published_by = coalesce(q.approved_by, q.requested_by)
     where id = q.ref_id and publish_count < coalesce((q.extra ->> 'round')::int, 2147483647);
    if found then built := true; end if;
    update adm_mail_queue set extra = extra || jsonb_build_object('published_at', now()) where id = q.id;
  end loop;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', id, 'kind', kind, 'to', to_addr, 'cc', cc_addr, 'bcc', bcc_addr,
           'subject', subject, 'html', html, 'text', body, 'attachments', attachments,
           'send_at', send_at, 'page', case when kind = 'newsletter' then extra ->> 'page' end,
           'build_ok', coalesce((extra -> 'build' ->> 'ok')::boolean, false)) order by send_at), '[]'::jsonb)
    into jobs
    from (select * from adm_mail_queue
           where status = 'ready' and send_at <= now() and coalesce(next_try_at, send_at) <= now()
           order by send_at limit 20) x;
  return jsonb_build_object('build', built, 'jobs', jobs);
end $$;

notify pgrst, 'reload schema';

-- ================================================================
-- 3. The test (everything it adds or changes is undone when the block ends)
-- ================================================================
do $$
declare
  v_key text := (select key from adm_mailer_key where id = 1);
  v_msg uuid;
  v_issue uuid;
  v_job uuid;
  fam adm_mail_queue;
  n int;
begin
  -- Made-up wording for the length of the test, with a {name} in every place the office could put one.
  update adm_mail_templates set data = '{"on": true, "subject": {"en": "Hello {name}", "vi": "Chào {name}"},
    "body": {"en": "Dear {name},\n\nThank you. {request}", "vi": "Kính gửi {name},\n\nCảm ơn. {request}"}}'::jsonb where key = 'web_family';
  update adm_mail_templates set data = '{"on": true, "to": "office@pra-selftest.invalid", "approvers": "heads@pra-selftest.invalid"}'::jsonb where key = 'office';

  insert into adm_web_messages (want, name, email, phone, child_age, message, visit_date, visit_time, lang)
  values ('tour', 'Zztyped name', 'selftest-decisions@pra-selftest.invalid', 'Zztyped phone', 'Zztyped age', 'Zztyped message', '2030-01-15', 'morning', 'en')
  returning id into v_msg;
  perform adm_mail_web_message(v_msg);
  select * into fam from adm_mail_queue where ref_id = v_msg and kind = 'web_family';
  if fam.status is distinct from 'ready' then raise exception 'the thank-you was not written (%)', coalesce(fam.error, 'no row'); end if;
  if concat(fam.subject, fam.body, fam.html) ~* 'zztyped' then raise exception 'the thank-you still carries what the sender typed'; end if;
  if fam.subject <> 'Hello parents' or fam.body not like 'Dear parents,%You asked for a campus tour on Tuesday 15 January, in the morning.%Kính gửi ba mẹ,%' then
    raise exception 'the thank-you is not written as it should be: %', fam.body;
  end if;
  select count(*) into n from adm_mail_queue where ref_id = v_msg and kind = 'web_office'
     and subject like '%Zztyped name%' and body like '%Zztyped name%Zztyped phone%Zztyped age%Zztyped message%';
  if n <> 1 then raise exception 'the office alert no longer shows what was typed'; end if;

  if has_function_privilege('anon', 'adm_newsletter_unfinished(adm_mail_queue)', 'execute')
     or has_function_privilege('authenticated', 'adm_newsletter_unfinished(adm_mail_queue)', 'execute') then
    raise exception 'the function that writes to Seth and Bowen can be called from outside';
  end if;
  -- A newsletter the script took half an hour ago and never reported on.
  insert into adm_newsletters (edition, issue_date, school_year, slug) values ('post', '2030-01-18', '2029-2030', 'zz-selftest-decisions') returning id into v_issue;
  insert into adm_mail_queue (kind, ref_id, bcc_addr, subject, html, status, claimed_at, tries, extra)
  values ('newsletter', v_issue, 'nobody@pra-selftest.invalid', 'Zz', 'Zz', 'sending', now() - interval '30 minutes', 1, '{"name": "Zz Post", "label": "Week 1"}')
  returning id into v_job;
  perform adm_mailer_due(v_key);
  perform adm_mailer_due(v_key);
  if (select status from adm_mail_queue where id = v_job) <> 'failed' then raise exception 'a newsletter that did not finish is not marked as failed'; end if;
  select count(*) into n from adm_mail_queue where ref_id = v_issue and kind = 'notice' and status = 'ready'
     and to_addr = 'heads@pra-selftest.invalid' and subject = 'Newsletter may not have been sent: Zz Post, Week 1';
  if n <> 1 then raise exception 'Seth and Bowen get % emails about a newsletter that did not finish, instead of 1', n; end if;

  raise exception 'PRA_DECISIONS_TEST_OK';
exception when others then
  if sqlerrm <> 'PRA_DECISIONS_TEST_OK' then
    raise exception 'The decisions of 23 December are not in place, and nothing was changed: %', sqlerrm;
  end if;
end $$;

select 'The decisions of 23 December are in place. The test records were taken back out: nothing was added.' as result;
