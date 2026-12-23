-- PRA Admin: incident reports (3 November 2026). Run once in Supabase > SQL Editor,
-- after the earlier update files. Safe to run again.
--
-- The Incidents page takes over from the Word reports in the shared drive
-- (HEALTH & SAFETY > NURSE'S ROOM > INJURY REPORT): one row per incident, with the
-- same parts as the old form (date, time, who, class, where, what happened, what
-- was done, the teachers, the parents told, pictures, follow-up).
--
-- Two kinds:
--   student  any member of staff can write one. Office accounts and head teachers
--            see them all; a teacher sees the ones they wrote and the ones about
--            students in the classes whose attendance they take, and can change those.
--   staff    about a member of staff (hurt at work, conduct, a complaint). Office
--            accounts only: nobody else can see, add or change them.
-- Only office accounts can delete an incident.

-- 1. One row per incident.
create table if not exists adm_incidents (
  id uuid primary key default gen_random_uuid(),
  number int unique,                       -- the short number people say: "Incident 12"
  kind text not null default 'student',    -- 'student' or 'staff'
  type text not null default 'injury',     -- 'injury', 'behaviour', 'illness' or 'other'
  severity text,                           -- 'minor', 'moderate', 'serious', or null
  happened_on date not null,
  happened_at time,                        -- left empty when nobody knows the time
  student_ids uuid[] not null default '{}',-- student incidents: one or more students
  class_label text,                        -- their year group(s) on the day, as printed ("Year 1")
  staff_name text,                         -- staff incidents: who it is about ("Ms. Kiu")
  staff_email text,                        -- their sign-in, when they have one
  location text,                           -- where it happened
  description text,                        -- what happened
  witnesses text,
  teacher_on_duty text,
  main_teacher text,                       -- the homeroom teacher
  action_taken text,                       -- first aid and what was done straight away
  parent_contact text,                     -- who told the parents, when and how
  follow_up text,
  status text not null default 'open',     -- 'open' (still being followed up) or 'closed'
  files jsonb not null default '[]'::jsonb,-- [{ path, name, type, size, added_at }]; the files are in Storage
  created_by text,
  updated_by text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table adm_incidents drop constraint if exists adm_incidents_kind_check;
alter table adm_incidents add constraint adm_incidents_kind_check check (kind in ('student', 'staff'));
alter table adm_incidents drop constraint if exists adm_incidents_type_check;
alter table adm_incidents add constraint adm_incidents_type_check check (type in ('injury', 'behaviour', 'illness', 'other'));
alter table adm_incidents drop constraint if exists adm_incidents_severity_check;
alter table adm_incidents add constraint adm_incidents_severity_check check (severity is null or severity in ('minor', 'moderate', 'serious'));
alter table adm_incidents drop constraint if exists adm_incidents_status_check;
alter table adm_incidents add constraint adm_incidents_status_check check (status in ('open', 'closed'));
create index if not exists adm_incidents_day on adm_incidents (happened_on);
create index if not exists adm_incidents_students on adm_incidents using gin (student_ids);

-- 2. The number, and who added and last changed each row, are set here so that no
--    page can get them wrong. A row cannot change from one kind to the other.
--
-- The next number is counted over every incident, including the office-only ones a
-- teacher cannot see; counting only the rows the caller can see would hand out a
-- number that is taken. Two incidents saved at the same moment take turns at the lock
-- (held until each is saved), so both get their own. Only staff may ask (the SQL
-- Editor and the service role, which carry no login, may too).
create or replace function adm_incident_next_number() returns integer
language plpgsql volatile security definer set search_path = public as $$
declare
  n integer;
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') and not adm_is_report_staff() then
    raise exception 'Only staff can add an incident.';
  end if;
  perform pg_advisory_xact_lock(hashtext('adm_incidents.number'));
  select coalesce(max(number), 0) + 1 into n from adm_incidents;
  return n;
end $$;

revoke all on function adm_incident_next_number() from public, anon;
grant execute on function adm_incident_next_number() to authenticated;

create or replace function adm_incidents_stamp() returns trigger
language plpgsql as $$
begin
  new.severity := nullif(trim(coalesce(new.severity, '')), '');
  new.staff_email := nullif(lower(trim(coalesce(new.staff_email, ''))), '');
  new.student_ids := coalesce(new.student_ids, '{}');
  new.files := coalesce(new.files, '[]'::jsonb);
  new.updated_by := coalesce(nullif(adm_email(), ''), new.updated_by);
  new.updated_at := now();
  if tg_op = 'INSERT' then
    -- An office account (or the SQL Editor) may bring a number with it; anyone else never.
    if new.number is null or (coalesce(auth.role(), '') in ('anon', 'authenticated') and not adm_is_staff()) then
      new.number := adm_incident_next_number();
    end if;
    new.created_by := coalesce(nullif(adm_email(), ''), new.created_by);
    new.created_at := coalesce(new.created_at, now());
  else
    new.number := old.number;
    new.kind := old.kind;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;
  return new;
end $$;

drop trigger if exists adm_incidents_stamp on adm_incidents;
create trigger adm_incidents_stamp before insert or update on adm_incidents
  for each row execute function adm_incidents_stamp();

-- 3. Who may see and change an incident (see the top of this file).
create or replace function adm_can_incident(p_kind text, p_by text, p_students uuid[]) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when p_kind = 'staff' then adm_is_staff()
    else adm_is_staff() or adm_is_head()
      or (adm_is_report_staff() and (
           lower(coalesce(p_by, '')) = adm_email()
           or exists (select 1 from adm_students s where s.id = any(coalesce(p_students, '{}')) and adm_can_attendance(s.level))))
  end
$$;

-- The same, by the incident's id as text (the first folder of a file's path in Storage).
-- A folder with no incident yet belongs to a report still being written: anyone on staff
-- may put files in it.
create or replace function adm_can_incident_folder(p_folder text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select adm_can_incident(i.kind, i.created_by, i.student_ids) from adm_incidents i where i.id::text = p_folder),
    adm_is_report_staff())
$$;

alter table adm_incidents enable row level security;
revoke all on adm_incidents from anon;
grant select, insert, update, delete on adm_incidents to authenticated;
grant execute on function adm_can_incident(text, text, uuid[]) to authenticated;
grant execute on function adm_can_incident_folder(text) to authenticated;

drop policy if exists incidents_read on adm_incidents;
create policy incidents_read on adm_incidents for select to authenticated
  using (adm_can_incident(kind, created_by, student_ids));

drop policy if exists incidents_add on adm_incidents;
create policy incidents_add on adm_incidents for insert to authenticated
  with check (adm_can_incident(kind, created_by, student_ids));

drop policy if exists incidents_change on adm_incidents;
create policy incidents_change on adm_incidents for update to authenticated
  using (adm_can_incident(kind, created_by, student_ids))
  with check (adm_can_incident(kind, created_by, student_ids));

drop policy if exists incidents_remove on adm_incidents;
create policy incidents_remove on adm_incidents for delete to authenticated
  using (adm_is_staff());

-- 4. Pictures and documents on an incident go in a private bucket: nothing in it has a
--    public link; the app asks for a short-lived signed link to open one. A file is at
--    <incident id>/<file>, and whoever can see the incident can see its files.
--    Any kind of file, up to 10 MB each (camera clips stay on the shared drive).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('adm-incidents', 'adm-incidents', false, 10485760, null)
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists adm_incidents_files_read on storage.objects;
create policy adm_incidents_files_read on storage.objects for select to authenticated
  using (bucket_id = 'adm-incidents' and adm_can_incident_folder((storage.foldername(name))[1])
         -- Until the incident is saved its folder is nobody's: only the uploader and the office see it.
         and (adm_is_staff() or adm_is_head() or owner = auth.uid()
              or exists (select 1 from adm_incidents i where i.id::text = (storage.foldername(name))[1])));

drop policy if exists adm_incidents_files_add on storage.objects;
create policy adm_incidents_files_add on storage.objects for insert to authenticated
  with check (bucket_id = 'adm-incidents' and adm_can_incident_folder((storage.foldername(name))[1]));

drop policy if exists adm_incidents_files_remove on storage.objects;
create policy adm_incidents_files_remove on storage.objects for delete to authenticated
  using (bucket_id = 'adm-incidents' and adm_can_incident_folder((storage.foldername(name))[1])
         -- Until the incident is saved its folder is nobody's: only the uploader and the office see it.
         and (adm_is_staff() or adm_is_head() or owner = auth.uid()
              or exists (select 1 from adm_incidents i where i.id::text = (storage.foldername(name))[1])));

notify pgrst, 'reload schema';

select 'Incidents are set up: ' || (select count(*) from adm_incidents) || ' so far.' as result;
