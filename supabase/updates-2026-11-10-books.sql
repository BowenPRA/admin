-- ================================================================
-- Page pictures for the Lessons book picker (10 November 2026)
-- ================================================================
-- Run once in the Supabase SQL editor, after updates-2026-11-05-lessons.sql.
-- Safe to run again.
--
-- A private bucket, adm-books, holding one small picture per page of each book in the
-- catalogue (adm_sources): <book id>/<PDF page, 4 digits>.jpg, e.g. wb-y7-science/0042.jpg.
-- The request form on the Lessons tab shows them so a teacher can see and tick the pages
-- a lesson is built from. The pictures are made from the scans in the shared drive's
-- ACADEMIC/CURRICULUM/Workbooks folder by C:\Users\sbowe\pra-triage\lessons\books_sync.py.
--
-- The books are copyrighted: nothing here has a public link. Staff who can see the
-- catalogue can look (through short-lived signed links); only the triage login and the
-- head teachers can add, replace or remove pictures. Students and parents see nothing.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('adm-books', 'adm-books', false, 1048576, array['image/jpeg'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists adm_books_read on storage.objects;
create policy adm_books_read on storage.objects for select to authenticated
  using (bucket_id = 'adm-books' and (adm_is_report_staff() or adm_role() = 'triage'));

drop policy if exists adm_books_add on storage.objects;
create policy adm_books_add on storage.objects for insert to authenticated
  with check (bucket_id = 'adm-books' and (adm_role() = 'triage' or adm_is_head()));

drop policy if exists adm_books_change on storage.objects;
create policy adm_books_change on storage.objects for update to authenticated
  using (bucket_id = 'adm-books' and (adm_role() = 'triage' or adm_is_head()))
  with check (bucket_id = 'adm-books' and (adm_role() = 'triage' or adm_is_head()));

drop policy if exists adm_books_remove on storage.objects;
create policy adm_books_remove on storage.objects for delete to authenticated
  using (bucket_id = 'adm-books' and (adm_role() = 'triage' or adm_is_head()));

select 'adm-books is ready: private = ' || (not public)::text || ', '
    || (select count(*) from storage.objects where bucket_id = 'adm-books') || ' pictures, '
    || (select count(*) from adm_sources where kind in ('workbook', 'learners_book')) || ' books in the catalogue.' as result
from storage.buckets where id = 'adm-books';
