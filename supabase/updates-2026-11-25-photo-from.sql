-- PRA Admin: where a student's photo came from (25 November 2026, Bowen).
-- Run once in Supabase > SQL Editor. Safe to run again. The app can be deployed before or
-- after it: until it has run, the photo framing and "Use as student photo" work as usual and
-- only the automatic fill from the website form waits.
--
-- A family's website enrollment form usually comes with a photo of the child. When the
-- student has no photo yet, The Current now takes that photo by itself (in an office
-- account's browser, lib/studentPhoto.js), cut to a square a little above the middle, and
-- the student window asks the office to click the face if it is not in the middle.
--
-- adm_students.photo_from says where the photo came from:
--   auto:<file>  taken by itself from the form's photo (<file> is its path in adm-enrollment)
--   form:<file>  a form's photo, framed by the office
--   file         a picture chosen from the computer, or a photo framed again
--   removed      the office took the photo off
-- Blank for photos from before 25 November 2026. Any value means the photo has been dealt
-- with, so the automatic fill never puts a form photo back on a student.

alter table adm_students add column if not exists photo_from text;
comment on column adm_students.photo_from is
  'Where the photo came from: auto:<file> (the website form''s photo, taken by itself), form:<file> (framed by the office), file, removed. Blank before 25 Nov 2026.';

notify pgrst, 'reload schema';

-- Check: one row, photo_from | text
select column_name, data_type from information_schema.columns
where table_name = 'adm_students' and column_name = 'photo_from';
