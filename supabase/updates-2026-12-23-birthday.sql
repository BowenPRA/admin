-- PRA Admin: a birthday for each person on the staff log (23 December 2026, Bowen).
-- Run once in Supabase > SQL Editor, after updates-2026-12-16-staff-log.sql. Safe to run again.
-- The app can be deployed before or after it: until it has run, the Birthday box on the staff
-- log's People page does not show, and the Birthdays page has the students only.
--
-- Read and changed like the rest of adm_staff: office accounts and the head teacher only.

alter table adm_staff add column if not exists birthday date;
comment on column adm_staff.birthday is 'Shown on the Birthdays page to office accounts, without an age.';

notify pgrst, 'reload schema';

-- Check: one row, birthday | date
select column_name, data_type from information_schema.columns
where table_name = 'adm_staff' and column_name = 'birthday';
