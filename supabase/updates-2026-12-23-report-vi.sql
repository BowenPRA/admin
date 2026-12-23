-- PRA Admin: the English each report's Vietnamese was made from (23 December 2026, Bowen).
-- Run once in Supabase > SQL Editor. Safe to run again. No report text is changed.
-- The app can be deployed before or after it: until it has run, reports save as before and
-- nothing is marked "English changed since".
--
-- Beside each Vietnamese box, the English as it was when the Vietnamese was written or filled in.
-- When the English is edited later, the report editor says so and Reports > Translate offers the
-- part again. Vietnamese written before this has no such note and is never marked.
-- Read and changed like the rest of the row: the rules on these tables already cover new columns.

alter table adm_reports add column if not exists homeroom_note_vi_from text;
alter table adm_report_sections add column if not exists comment_vi_from text;
alter table adm_report_sections add column if not exists next_focus_vi_from text;
alter table adm_course_notes add column if not exists description_vi_from text;

comment on column adm_reports.homeroom_note_vi_from is 'homeroom_note as it was when homeroom_note_vi was written.';
comment on column adm_report_sections.comment_vi_from is 'comment as it was when comment_vi was written.';
comment on column adm_report_sections.next_focus_vi_from is 'next_focus as it was when next_focus_vi was written.';
comment on column adm_course_notes.description_vi_from is 'description as it was when description_vi was written.';

notify pgrst, 'reload schema';

-- Check: four rows
select table_name, column_name, data_type from information_schema.columns
where table_schema = 'public' and column_name like '%\_vi\_from' and table_name in ('adm_reports', 'adm_report_sections', 'adm_course_notes')
order by 1, 2;
