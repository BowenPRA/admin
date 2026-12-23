-- PRA Admin: database fixes from the review of 22 December 2026. RUN on 23 December 2026, on
-- Bowen's word ("The review fixes are in place").
-- Run once in Supabase > SQL Editor, after updates-2026-12-16-staff-log.sql. Safe to run
-- again. The app can be deployed before or after it: no page needs it, and no table, column
-- or row changes. Written against the live database's own structure (the backup of
-- 22 December 2026, 12:01), which has every file up to 16 December except
-- updates-2026-11-03-incidents.sql, updates-2026-11-10-books.sql and
-- updates-2026-11-25-photo-from.sql. This file does not need those three, and they can be
-- run before or after it.
--
-- What it does:
--   1. The newsletter functions of 3 December: the one that writes the email to whoever asked
--      Claude is for the database's own use only, and the others need a login.
--   2. Only a head teacher can make a report that is already Published or Sent. (Changing one
--      was locked on 26 October; adding a new one was not.)
--   3. An ECA's list and register can be changed by its teacher only while they are active
--      staff: not by a teacher who has left, and not by an outside address typed on the ECA.
--   4. Student codes: two students added at the same moment take turns instead of the second
--      one failing, and a code of more than four digits no longer stops every later student
--      from being added.
--   5. To-Do numbers: two tasks added at the same moment take turns too.
--   6. The thank-you emails to families leave out a web address typed into a name box. What was
--      typed still shows in The Current and in the office's alert.
--   7. Three rules the live database already has, from PRA Learn's own file
--      (C:\Users\sbowe\learn\supabase\current-hardening.sql), written here word for word: a
--      student login never counts as staff, and the Teachers list is for staff only. Nothing
--      changes on the live database; without them a database built again from this folder
--      would show the Teachers list to every login.
--   8. Speed. The rules on the staff-only lists asked "is this person staff?" once for every
--      row. They now ask once for the whole list. Who can see what does not change. Payments
--      also get an index by invoice.
--
-- PRA Learn: no change. Part 7 is its own text, and the other staff checks are not touched.
-- No new table, so no new grants.

-- ================================================================
-- 1. Newsletter functions: not for callers without a login
-- ================================================================
-- Supabase lets everyone run a new function unless the file says otherwise.
revoke all on function adm_newsletter_claude_mail(adm_newsletters, jsonb) from public, anon, authenticated;

revoke all on function adm_newsletter_claude(uuid, text, jsonb), adm_newsletter_claude_edit(uuid, jsonb),
  adm_newsletter_claude_add(uuid, double precision, jsonb), adm_newsletter_scheduled(uuid),
  adm_newsletter_edit(uuid, text[], jsonb, boolean) from public, anon;
grant execute on function adm_newsletter_claude(uuid, text, jsonb), adm_newsletter_claude_edit(uuid, jsonb),
  adm_newsletter_claude_add(uuid, double precision, jsonb), adm_newsletter_scheduled(uuid),
  adm_newsletter_edit(uuid, text[], jsonb, boolean) to authenticated;

-- ================================================================
-- 2. A new report cannot start as Published or Sent, except for a head
-- ================================================================
drop policy if exists hr_insert on adm_reports;
create policy hr_insert on adm_reports for insert to authenticated
  with check (adm_can_homeroom(year_group) and (adm_is_head() or coalesce(status, '') not in ('published', 'sent')));

-- ================================================================
-- 3. An ECA's teacher must be on staff
-- ================================================================
-- Before: anyone signed in with the address on the activity.
create or replace function adm_can_eca(p_activity uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select adm_is_staff() or adm_is_head()
      or (adm_email() <> '' and adm_is_report_staff()
          and exists (select 1 from adm_eca_activities a
                      where a.id = p_activity and lower(coalesce(a.teacher_email, '')) = adm_email()))
$$;

-- ================================================================
-- 4. Student codes
-- ================================================================
-- lpad(…, 4) also cuts a longer number down to four digits: after a code such as S20260001 the
-- next student got S2026, and the one after that S2026 again, which was refused.
create or replace function adm_next_student_code() returns text
language sql volatile as $$
  select 'S' || lpad(n::text, greatest(4, length(n::text)), '0')
    from (select coalesce(max(substring(student_code from '^S(\d+)$')::bigint), 0) + 1 as n
            from adm_students where student_code ~ '^S\d{1,15}$') x
$$;

create or replace function adm_students_assign_code() returns trigger
language plpgsql as $$
begin
  if new.student_code is null or trim(new.student_code) = '' then
    -- Held until this student is saved, so the next one counts it.
    perform pg_advisory_xact_lock(hashtext('adm_students.student_code'));
    new.student_code := adm_next_student_code();
  end if;
  return new;
end $$;

-- ================================================================
-- 5. To-Do numbers
-- ================================================================
-- The same function as updates-2026-10-01-todos.sql, with the lock before the count.
create or replace function adm_todos_stamp() returns trigger
language plpgsql as $$
begin
  new.assignee := nullif(lower(trim(coalesce(new.assignee, ''))), '');
  new.files := coalesce(new.files, '[]'::jsonb);
  new.updates := coalesce(new.updates, '[]'::jsonb);
  new.updated_by := coalesce(nullif(adm_email(), ''), new.updated_by);
  new.updated_at := now();
  if tg_op = 'INSERT' then
    if new.number is null then
      perform pg_advisory_xact_lock(hashtext('adm_todos.number'));
      select coalesce(max(number), 0) + 1 into new.number from adm_todos;
    end if;
    new.created_by := coalesce(nullif(adm_email(), ''), new.created_by);
    new.created_at := coalesce(new.created_at, now());
    if new.status = 'done' then new.done_at := coalesce(new.done_at, now()); else new.done_at := null; end if;
  else
    new.number := old.number;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    if new.status = 'done' then new.done_at := coalesce(old.done_at, now()); else new.done_at := null; end if;
  end if;
  return new;
end $$;

-- ================================================================
-- 6. No web address in a family's name in the thank-you emails
-- ================================================================
-- The same function as updates-2026-10-22-mail.sql; only the thank-you emails use it
-- (adm_mail_family). The office's own wording may hold links as before: only what fills a
-- {spot} is cleaned.
create or replace function adm_mail_fill(t text, vars jsonb) returns text
language plpgsql immutable as $$
declare
  k text;
  v text;
  out text := coalesce(t, '');
begin
  for k, v in select key, value from jsonb_each_text(coalesce(vars, '{}'::jsonb)) loop
    v := coalesce(v, '');
    if v ~* '(https?://|www\.)' then
      v := btrim(regexp_replace(v, '(https?://|www\.)[^[:space:]]*', '', 'gi'));
    end if;
    out := replace(out, '{' || k || '}', v);
  end loop;
  return out;
end $$;

-- ================================================================
-- 7. From PRA Learn's current-hardening.sql, unchanged
-- ================================================================
create or replace function adm_email() returns text
language sql stable as $$
  select case
    when coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'student' then ''
    when lower(coalesce(auth.jwt() ->> 'email', '')) like '%@learn.pra.edu.vn' then ''
    else lower(coalesce(auth.jwt() ->> 'email', ''))
  end
$$;

alter table adm_teachers drop constraint if exists adm_teachers_email_not_learner;
alter table adm_teachers add constraint adm_teachers_email_not_learner
  check (trim(email) <> '' and lower(email) not like '%@learn.pra.edu.vn') not valid;

drop policy if exists staff_read on adm_teachers;
create policy staff_read on adm_teachers for select to authenticated
  using (adm_is_report_staff() or adm_role() = 'triage');

-- ================================================================
-- 8. Ask once for the whole list, not once for every row
-- ================================================================
-- Only rules that say nothing about the row itself, on The Current's own tables. "(select f())"
-- is worked out once; the answer, and so who sees what, is the same.
do $$
declare
  p record;
begin
  for p in
    select tablename, policyname, qual from pg_policies
     where schemaname = 'public' and tablename like 'adm\_%' and cmd in ('SELECT', 'ALL')
       and replace(qual, 'public.', '') in ('adm_is_report_staff()', 'adm_is_staff()', 'adm_newsletter_office()',
         '(adm_is_staff() OR adm_is_head())', '(adm_is_staff() OR adm_newsletter_office())',
         '(adm_is_report_staff() OR (adm_role() = ''triage''::text))')
  loop
    execute format('alter policy %I on public.%I using ((select %s))', p.policyname, p.tablename, p.qual);
  end loop;
end $$;

-- An invoice page asks for the payments of one invoice, and deleting an invoice looks for them.
create index if not exists adm_payments_invoice on adm_payments (invoice_id);

notify pgrst, 'reload schema';

-- ================================================================
-- 9. The test (everything it adds is undone when the block ends)
-- ================================================================
do $$
declare
  v_term uuid;
  v_act uuid;
  v_student uuid;
  v_code text;
  n int;
  refused boolean;
begin
  if has_function_privilege('anon', 'adm_newsletter_claude_mail(adm_newsletters, jsonb)', 'execute')
     or has_function_privilege('authenticated', 'adm_newsletter_claude_mail(adm_newsletters, jsonb)', 'execute') then
    raise exception 'the email function can still be called from outside';
  end if;
  if not has_function_privilege('authenticated', 'adm_newsletter_edit(uuid, text[], jsonb, boolean)', 'execute')
     or not has_function_privilege('authenticated', 'adm_newsletter_claude(uuid, text, jsonb)', 'execute') then
    raise exception 'staff can no longer save a newsletter';
  end if;

  insert into adm_teachers (email, name, title, role, homeroom_groups, active) values
    ('selftest-homeroom@pra-selftest.invalid', 'Selftest', 'Ms.', 'teacher', array['Year 5'], true),
    ('selftest-left@pra-selftest.invalid', 'Selftest', 'Ms.', 'teacher', array['Year 5'], false);
  insert into adm_students (full_name, level, status, active) values ('Zzreview Selftest', 'Year 5', 'pending', false)
    returning id, student_code into v_student, v_code;
  if v_code is null or v_code !~ '^S\d{4,}$' then raise exception 'a new student did not get a code (%)', v_code; end if;
  insert into adm_eca_terms (name, from_date, to_date) values ('Zz', '2030-01-01', '2030-02-01') returning id into v_term;
  insert into adm_eca_activities (term_id, name, weekday, teacher_email) values (v_term, 'Zz', 1, 'selftest-left@pra-selftest.invalid')
    returning id into v_act;

  if adm_mail_fill('Dear {name},', '{"name": "Mai see https://example.invalid/x now"}') <> 'Dear Mai see  now,'
     or adm_mail_fill('Dear {name}, https://pra.edu.vn', '{"name": "Nguyễn Minh Anh"}') <> 'Dear Nguyễn Minh Anh, https://pra.edu.vn' then
    raise exception 'the names in the thank-you emails are not filled in as they should be';
  end if;

  -- A homeroom teacher sees the students, adds a draft report, and cannot add a published one.
  perform set_config('request.jwt.claims', '{"role": "authenticated", "email": "selftest-homeroom@pra-selftest.invalid", "app_metadata": {"role": "teacher"}}', true);
  execute 'set local role authenticated';
  select count(*) into n from adm_students where id = v_student;
  if n <> 1 then raise exception 'a teacher can no longer read the students'; end if;
  insert into adm_reports (student_id, school_year, period_label, year_group, status) values (v_student, '2030-2031', 'Quarter 1', 'Year 5', 'draft');
  refused := false;
  begin
    insert into adm_reports (student_id, school_year, period_label, year_group, status) values (v_student, '2030-2031', 'Quarter 2', 'Year 5', 'published');
  exception when insufficient_privilege then refused := true;
  end;
  if not refused then raise exception 'a teacher can still add a published report'; end if;

  -- A teacher who has left cannot change the ECA they ran, and a stranger reads nothing.
  perform set_config('request.jwt.claims', '{"role": "authenticated", "email": "selftest-left@pra-selftest.invalid", "app_metadata": {"role": "teacher"}}', true);
  if adm_can_eca(v_act) then raise exception 'a teacher who has left can still change an ECA'; end if;
  select count(*) into n from adm_students;
  if n <> 0 then raise exception 'someone who is not staff can read the students'; end if;

  -- The office still reads and runs everything.
  perform set_config('request.jwt.claims', '{"role": "authenticated", "email": "selftest-office@pra-selftest.invalid", "app_metadata": {"role": "admin"}}', true);
  select count(*) into n from adm_students where id = v_student;
  if n <> 1 or not adm_can_eca(v_act) then raise exception 'an office account lost its rights'; end if;
  insert into adm_todos (title) values ('Zz selftest');
  execute 'reset role';

  raise exception 'PRA_REVIEW_TEST_OK';
exception when others then
  if sqlerrm <> 'PRA_REVIEW_TEST_OK' then
    raise exception 'The review fixes are not in place, and nothing was changed: %', sqlerrm;
  end if;
end $$;

select 'The review fixes are in place. The test records were taken back out: nothing was added.' as result;
