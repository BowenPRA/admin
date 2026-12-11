-- PRA Admin: the report emails to families (23 October 2026). Run once in Supabase >
-- SQL Editor, after updates-2026-10-23-report-send.sql. Safe to run again.
--
-- Reports > Family emails (Super Admin) saves one Gmail draft per family in admin@'s
-- Drafts: each child's report attached in the language chosen under Send in, Mr. Seth
-- in copy. Nothing is sent: the office reads each draft and sends it from Gmail.
--
-- This file lets The Current remember each family's draft on the children's Send in
-- rows, so the window shows "Drafted" and making it again replaces that draft instead
-- of adding a second one.

alter table adm_report_send add column if not exists draft_id text;          -- the Gmail draft
alter table adm_report_send add column if not exists draft_message_id text;  -- its message, for the link
alter table adm_report_send add column if not exists drafted_at timestamptz;
alter table adm_report_send add column if not exists drafted_by text;

-- set_by stays the person who chose the language; drafted_by is who made the draft.
create or replace function adm_report_send_stamp() returns trigger
language plpgsql as $$
declare
  me text := nullif(adm_email(), '');
begin
  if tg_op = 'INSERT' then
    new.updated_at := now();
    new.set_by := coalesce(me, new.set_by);
    new.drafted_at := case when new.draft_id is null then null else now() end;
    new.drafted_by := case when new.draft_id is null then null else coalesce(me, new.drafted_by) end;
    return new;
  end if;
  new.created_at := old.created_at;
  if new.lang is distinct from old.lang then
    new.updated_at := now();
    new.set_by := coalesce(me, new.set_by);
  else
    new.updated_at := old.updated_at;
    new.set_by := old.set_by;
  end if;
  if new.draft_id is distinct from old.draft_id or new.draft_message_id is distinct from old.draft_message_id then
    new.drafted_at := case when new.draft_id is null then null else now() end;
    new.drafted_by := case when new.draft_id is null then null else coalesce(me, new.drafted_by) end;
  else
    new.drafted_at := old.drafted_at;
    new.drafted_by := old.drafted_by;
  end if;
  return new;
end $$;

notify pgrst, 'reload schema';

select 'Report emails are set up: ' || (select count(*) from adm_report_send where draft_id is not null) || ' reports in a draft so far.' as result;
