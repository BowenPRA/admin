-- PRA Admin: Reports > Upper Secondary (27 October 2026).
-- Run once in Supabase > SQL Editor, after the earlier update files. Safe to run again.
--
-- Upper Secondary students follow their own online courses (Acellus), so they get no
-- progress report from The Current. What their families get each quarter is kept here
-- instead, one row per student per quarter:
--   - the homeroom comment (Mr. David, the Upper Secondary homeroom teacher),
--   - the academic comment (Mr. Bowen, on how the student's courses are going),
--   - the student's Acellus transcript, a PDF in the private bucket adm-transcripts.
--
-- Everyone who can see the reports can see this. Who can change what:
--   homeroom comment  head teachers, the Super Admin, the Upper Secondary homeroom teacher
--   academic comment  head teachers and the Super Admin
--   transcript        all of the above and the office (Admin) accounts
-- The trigger below keeps a comment as it was when someone without the right saves the row.

-- 1. One row per student per quarter.
create table if not exists adm_upper_secondary (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references adm_students(id) on delete cascade,
  school_year text not null,               -- '2026-2027'
  period_label text not null,              -- 'Quarter 1', as on the Reports page
  homeroom_comment text,
  academic_comment text,
  transcript jsonb,                        -- { path, name, size, added_at }; the PDF is in Storage
  updated_by text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (student_id, school_year, period_label)
);

-- 2. Who changed it and when come from the signed-in account; each part keeps its
--    old text when the account may not change it. (The SQL Editor has no signed-in
--    account, so a file run there can fill in every part.)
create or replace function adm_upper_secondary_stamp() returns trigger
language plpgsql as $$
begin
  if auth.uid() is not null and not adm_can_homeroom('Upper Secondary') then
    new.homeroom_comment := case when tg_op = 'UPDATE' then old.homeroom_comment end;
  end if;
  if auth.uid() is not null and not adm_is_head() then
    new.academic_comment := case when tg_op = 'UPDATE' then old.academic_comment end;
  end if;
  new.updated_at := now();
  new.updated_by := coalesce(nullif(adm_email(), ''), new.updated_by);
  if tg_op = 'UPDATE' then new.created_at := old.created_at; end if;
  return new;
end $$;

drop trigger if exists adm_upper_secondary_stamp on adm_upper_secondary;
create trigger adm_upper_secondary_stamp before insert or update on adm_upper_secondary
  for each row execute function adm_upper_secondary_stamp();

-- 3. Read: anyone who can read reports. Write: head teachers, the Super Admin, the office
--    and the Upper Secondary homeroom teacher.
alter table adm_upper_secondary enable row level security;
revoke all on adm_upper_secondary from anon;
grant select, insert, update, delete on adm_upper_secondary to authenticated;

create or replace function adm_can_upper_secondary() returns boolean
language sql stable as $$ select adm_is_head() or adm_is_staff() or adm_can_homeroom('Upper Secondary') $$;

drop policy if exists upper_secondary_read on adm_upper_secondary;
create policy upper_secondary_read on adm_upper_secondary for select to authenticated using (adm_is_report_staff());
drop policy if exists upper_secondary_add on adm_upper_secondary;
create policy upper_secondary_add on adm_upper_secondary for insert to authenticated with check (adm_can_upper_secondary());
drop policy if exists upper_secondary_change on adm_upper_secondary;
create policy upper_secondary_change on adm_upper_secondary for update to authenticated
  using (adm_can_upper_secondary()) with check (adm_can_upper_secondary());
drop policy if exists upper_secondary_remove on adm_upper_secondary;
create policy upper_secondary_remove on adm_upper_secondary for delete to authenticated using (adm_is_head());

-- 4. The transcripts: a private bucket, PDFs only, up to 10 MB each. Nothing in it has a
--    public link; the app asks for a link that lasts an hour to open one.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('adm-transcripts', 'adm-transcripts', false, 10485760, array['application/pdf'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists adm_transcripts_read on storage.objects;
create policy adm_transcripts_read on storage.objects for select to authenticated
  using (bucket_id = 'adm-transcripts' and adm_is_report_staff());

drop policy if exists adm_transcripts_add on storage.objects;
create policy adm_transcripts_add on storage.objects for insert to authenticated
  with check (bucket_id = 'adm-transcripts' and adm_can_upper_secondary());

drop policy if exists adm_transcripts_change on storage.objects;
create policy adm_transcripts_change on storage.objects for update to authenticated
  using (bucket_id = 'adm-transcripts' and adm_can_upper_secondary())
  with check (bucket_id = 'adm-transcripts' and adm_can_upper_secondary());

drop policy if exists adm_transcripts_remove on storage.objects;
create policy adm_transcripts_remove on storage.objects for delete to authenticated
  using (bucket_id = 'adm-transcripts' and adm_can_upper_secondary());

notify pgrst, 'reload schema';

select 'Upper Secondary is set up: ' || (select count(*) from adm_upper_secondary) || ' rows so far.' as result;
