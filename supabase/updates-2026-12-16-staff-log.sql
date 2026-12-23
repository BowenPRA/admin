-- PRA Admin: the staff log and cover for an absent teacher (16 December 2026).
-- Run once in Supabase > SQL Editor, after the earlier update files. Safe to run again.
-- RUN by Bowen on 16 December 2026 ("set up").
--
-- Staff log (/staff, office): Ms. Hien's monthly timesheet (Bảng chấm công) in
-- The Current. Her own list of people, teachers or not (assistants, the
-- office, the kitchen, cleaning, security), and one mark per person per day:
-- in, half day, leave, sick, unpaid leave, absent or day off, with the times
-- and a note.
--
-- Cover (/cover): when a teacher is away, each of their lessons, homerooms and
-- duties that day (from the Schedule) gets someone to cover it. Every staff
-- login sees the covers; the office and the head make and change them.

-- 1. The people on the staff log.
create table if not exists adm_staff (
  id uuid primary key default gen_random_uuid(),
  name text not null,                          -- 'David', 'Vi'
  title text,                                  -- 'Mr.', 'Ms.', 'Mrs.' or none
  job text,                                    -- as typed: Teacher, Teaching assistant, Office, Kitchen…
  email text,                                  -- their login, when they have one
  usual_in time,                               -- usual hours, e.g. 07:45 to 16:30
  usual_out time,
  work_days int[] not null default '{1,2,3,4,5}', -- 1 Monday … 7 Sunday
  note text,
  active boolean not null default true,        -- false: no longer working here (their days are kept)
  created_by text,
  updated_by text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. One mark per person per day.
create table if not exists adm_staff_days (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references adm_staff(id) on delete cascade,
  on_date date not null,
  status text not null default 'in',
  time_in time,
  time_out time,
  note text,
  created_by text,
  updated_by text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (staff_id, on_date)
);
alter table adm_staff_days drop constraint if exists adm_staff_days_status_check;
alter table adm_staff_days add constraint adm_staff_days_status_check
  check (status in ('in', 'half', 'leave', 'sick', 'unpaid', 'absent', 'off'));
create index if not exists adm_staff_days_date on adm_staff_days (on_date);

-- 3. Cover for one absent person on one date. `slots` is the list of what
--    they had that day and who covers it:
--    [{ id, time, what, kind (lesson | homeroom | duty), classes, room,
--       usual (who normally has it), cover (who covers it), none, note, knock }]
--    `knock` marks a lesson of the person covering, handed on to someone else
--    ("Ms. Vi covers Mr. Seth's Teens").
create table if not exists adm_covers (
  id uuid primary key default gen_random_uuid(),
  on_date date not null,
  absent text not null,                        -- as on the Schedule: 'Mr. David'
  from_time time,                              -- part of the day only; empty is the whole day
  to_time time,
  note text,                                   -- for the people covering (everyone on staff sees it)
  slots jsonb not null default '[]',
  created_by text,
  updated_by text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists adm_covers_date on adm_covers (on_date);

-- 4. Who made and last changed a row is set here, from the signed-in account.
create or replace function adm_staff_stamp() returns trigger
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

drop trigger if exists adm_staff_stamp on adm_staff;
create trigger adm_staff_stamp before insert or update on adm_staff
  for each row execute function adm_staff_stamp();
drop trigger if exists adm_staff_days_stamp on adm_staff_days;
create trigger adm_staff_days_stamp before insert or update on adm_staff_days
  for each row execute function adm_staff_stamp();
drop trigger if exists adm_covers_stamp on adm_covers;
create trigger adm_covers_stamp before insert or update on adm_covers
  for each row execute function adm_staff_stamp();

-- 5. The staff log is for the office and the head only. Covers: every staff
--    login reads them; the office and the head make, change and remove them.
alter table adm_staff enable row level security;
alter table adm_staff_days enable row level security;
alter table adm_covers enable row level security;
revoke all on adm_staff, adm_staff_days, adm_covers from anon;
grant select, insert, update, delete on adm_staff, adm_staff_days, adm_covers to authenticated;

drop policy if exists staff_office on adm_staff;
create policy staff_office on adm_staff for all to authenticated
  using (adm_is_staff() or adm_is_head()) with check (adm_is_staff() or adm_is_head());

drop policy if exists staff_days_office on adm_staff_days;
create policy staff_days_office on adm_staff_days for all to authenticated
  using (adm_is_staff() or adm_is_head()) with check (adm_is_staff() or adm_is_head());

drop policy if exists covers_read on adm_covers;
create policy covers_read on adm_covers for select to authenticated
  using (adm_is_report_staff());

drop policy if exists covers_add on adm_covers;
create policy covers_add on adm_covers for insert to authenticated
  with check (adm_is_staff() or adm_is_head());

drop policy if exists covers_change on adm_covers;
create policy covers_change on adm_covers for update to authenticated
  using (adm_is_staff() or adm_is_head()) with check (adm_is_staff() or adm_is_head());

drop policy if exists covers_remove on adm_covers;
create policy covers_remove on adm_covers for delete to authenticated
  using (adm_is_staff() or adm_is_head());

notify pgrst, 'reload schema';

select 'Staff log and cover are set up: ' || (select count(*) from adm_staff) || ' people, '
  || (select count(*) from adm_covers) || ' covers so far.' as result;
