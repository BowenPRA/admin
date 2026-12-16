-- PRA Admin: room bookings on a date (16 December 2026). Run once in Supabase >
-- SQL Editor, after the earlier update files. Safe to run again.
-- Run by Bowen on 16 December 2026 (checked in that day's 16:02 backup: table,
-- trigger and the four policies are there).
--
-- Schedule > Rooms shows each room's week from the class timetables. A booking
-- here is a one-off change on one date: a room taken for a meeting, a club or
-- a test, or a class moved to another room for a lesson ("Year 5 in Room 3.1
-- on Thursday 13:15-14:05"). When `classes` names classes, their lessons in
-- that time show in the booked room that day, and their usual room shows as
-- free. The weekly bookings (every Thursday, every Friday) stay in the saved
-- schedule in adm_settings and are not here.

-- 1. One row per booking.
create table if not exists adm_room_bookings (
  id uuid primary key default gen_random_uuid(),
  room text not null,                      -- as on the schedule's room list, e.g. 'Room 3.1'
  on_date date not null,
  start_time time not null,
  end_time time not null,
  what text,                               -- what it is for
  who text,                                -- who is using the room, as typed
  classes text[] not null default '{}',    -- schedule class keys moving into the room, e.g. {year5}
  created_by text,
  updated_by text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table adm_room_bookings drop constraint if exists adm_room_bookings_times_check;
alter table adm_room_bookings add constraint adm_room_bookings_times_check check (end_time > start_time);
create index if not exists adm_room_bookings_date on adm_room_bookings (on_date);

-- 2. Who made and last changed a booking is set here, from the signed-in account.
create or replace function adm_room_bookings_stamp() returns trigger
language plpgsql as $$
begin
  new.room := trim(new.room);
  new.what := nullif(trim(coalesce(new.what, '')), '');
  new.who := nullif(trim(coalesce(new.who, '')), '');
  new.classes := coalesce(new.classes, '{}');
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

drop trigger if exists adm_room_bookings_stamp on adm_room_bookings;
create trigger adm_room_bookings_stamp before insert or update on adm_room_bookings
  for each row execute function adm_room_bookings_stamp();

-- 3. Every staff login (teachers and office) can see bookings and book a
--    room. A booking can be changed or cancelled by the person who made it,
--    and by the office and the head.
alter table adm_room_bookings enable row level security;
revoke all on adm_room_bookings from anon;
grant select, insert, update, delete on adm_room_bookings to authenticated;

drop policy if exists room_bookings_read on adm_room_bookings;
create policy room_bookings_read on adm_room_bookings for select to authenticated
  using (adm_is_report_staff());

drop policy if exists room_bookings_add on adm_room_bookings;
create policy room_bookings_add on adm_room_bookings for insert to authenticated
  with check (adm_is_report_staff());

drop policy if exists room_bookings_change on adm_room_bookings;
create policy room_bookings_change on adm_room_bookings for update to authenticated
  using (adm_is_staff() or adm_is_head() or created_by = adm_email())
  with check (adm_is_report_staff());

drop policy if exists room_bookings_remove on adm_room_bookings;
create policy room_bookings_remove on adm_room_bookings for delete to authenticated
  using (adm_is_staff() or adm_is_head() or created_by = adm_email());

notify pgrst, 'reload schema';

select 'Room booking is set up: ' || (select count(*) from adm_room_bookings) || ' bookings so far.' as result;
