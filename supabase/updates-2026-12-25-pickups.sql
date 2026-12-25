-- PRA Admin: authorized pickups (25 December 2026). Run once in Supabase > SQL Editor,
-- after the earlier update files. Safe to run again. Run it before the app that has the
-- Authorized pickups page is deployed: the page and the class lists read these tables.
--
-- Who may collect each student, and who must not. The parents and guardians on the
-- family record may always collect (the pick-up policy), unless a row here says no.
-- The people named on a website enrollment form show on the page by themselves; a row
-- here adds to them, corrects them or takes one off.

-- 1. One row per person and student. Nobody is deleted: a person taken off the list
--    keeps their row with rule 'removed', so it stays known who could collect, and when.
create table if not exists adm_pickups (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references adm_students(id) on delete cascade,
  name text not null,
  relation text,
  phone text,
  rule text not null default 'allowed',    -- 'allowed', 'not_allowed' or 'removed'
  until date,                              -- the last day it holds; empty = until it is changed
  source text not null default 'office',   -- 'form', 'email' or 'office' (told in person, by phone, on Zalo)
  source_date date,                        -- when the family said so
  source_url text,                         -- the form on Drive, or the email
  note text,
  form_name text,                          -- the name on the website form this row stands in for
  created_by text,
  updated_by text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table adm_pickups drop constraint if exists adm_pickups_rule_check;
alter table adm_pickups add constraint adm_pickups_rule_check check (rule in ('allowed', 'not_allowed', 'removed'));
alter table adm_pickups drop constraint if exists adm_pickups_source_check;
alter table adm_pickups add constraint adm_pickups_source_check check (source in ('form', 'email', 'office'));
alter table adm_pickups drop constraint if exists adm_pickups_name_check;
alter table adm_pickups add constraint adm_pickups_name_check check (trim(name) <> '');
create index if not exists adm_pickups_student on adm_pickups (student_id);

-- 2. The day the family last confirmed the whole list, one row per student.
create table if not exists adm_pickup_checks (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null unique references adm_students(id) on delete cascade,
  confirmed_on date not null,
  created_by text,
  updated_by text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 3. Who added and last changed a row is set here, from the signed-in account.
create or replace function adm_pickups_stamp() returns trigger
language plpgsql as $$
begin
  new.updated_by := coalesce(nullif(adm_email(), ''), new.updated_by);
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.created_by := coalesce(nullif(adm_email(), ''), new.created_by);
    new.created_at := coalesce(new.created_at, now());
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;
  return new;
end $$;

drop trigger if exists adm_pickups_stamp on adm_pickups;
create trigger adm_pickups_stamp before insert or update on adm_pickups
  for each row execute function adm_pickups_stamp();
drop trigger if exists adm_pickup_checks_stamp on adm_pickup_checks;
create trigger adm_pickup_checks_stamp before insert or update on adm_pickup_checks
  for each row execute function adm_pickups_stamp();

-- 4. Office accounts and the head teacher only, like the emergency contacts. No rule
--    lets anyone delete a row; deleting a student takes their rows with it.
alter table adm_pickups enable row level security;
alter table adm_pickup_checks enable row level security;
revoke all on adm_pickups, adm_pickup_checks from anon, authenticated;
grant select, insert, update on adm_pickups, adm_pickup_checks to authenticated;

drop policy if exists pickups_read on adm_pickups;
create policy pickups_read on adm_pickups for select to authenticated using (adm_is_staff() or adm_is_head());
drop policy if exists pickups_add on adm_pickups;
create policy pickups_add on adm_pickups for insert to authenticated with check (adm_is_staff() or adm_is_head());
drop policy if exists pickups_change on adm_pickups;
create policy pickups_change on adm_pickups for update to authenticated using (adm_is_staff() or adm_is_head()) with check (adm_is_staff() or adm_is_head());

drop policy if exists pickup_checks_read on adm_pickup_checks;
create policy pickup_checks_read on adm_pickup_checks for select to authenticated using (adm_is_staff() or adm_is_head());
drop policy if exists pickup_checks_add on adm_pickup_checks;
create policy pickup_checks_add on adm_pickup_checks for insert to authenticated with check (adm_is_staff() or adm_is_head());
drop policy if exists pickup_checks_change on adm_pickup_checks;
create policy pickup_checks_change on adm_pickup_checks for update to authenticated using (adm_is_staff() or adm_is_head()) with check (adm_is_staff() or adm_is_head());

notify pgrst, 'reload schema';

-- Check: two rows, adm_pickup_checks | 3 and adm_pickups | 3
select tablename, count(*) as rules from pg_policies
where tablename in ('adm_pickups', 'adm_pickup_checks') group by tablename order by tablename;
