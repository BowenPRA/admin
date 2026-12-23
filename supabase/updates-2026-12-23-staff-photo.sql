-- PRA Admin: a photo for each person on the staff log (23 December 2026, Bowen).
-- Run once in Supabase > SQL Editor, after updates-2026-12-16-staff-log.sql. Safe to run again.
-- The app can be deployed before or after it: until it has run, the staff log shows initials
-- and has no place to add a photo.
--
-- The photo is a small square (360 px JPEG) kept on the row, as on adm_students. Read and
-- changed like the rest of adm_staff: office accounts and the head teacher only.

alter table adm_staff add column if not exists photo text;
comment on column adm_staff.photo is 'A 360 px square JPEG data URL, framed on the face on the staff log''s People page.';

notify pgrst, 'reload schema';

-- Check: one row, photo | text
select column_name, data_type from information_schema.columns
where table_name = 'adm_staff' and column_name = 'photo';
