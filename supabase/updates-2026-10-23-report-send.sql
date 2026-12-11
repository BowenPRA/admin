-- PRA Admin: the language each report is sent to the family in (23 October 2026).
-- Run once in Supabase > SQL Editor, after the earlier update files. Safe to run again.
--
-- Reports > the "Send in" column on each year group's list: English, Tiếng Việt or
-- Both, one choice per report. It tells the email to the family which PDF to attach
-- (the English page, the Vietnamese page, or both) and which language the email is
-- written in. A report with no row here has not been chosen yet.
--
-- Everyone who can see the reports can see the choice. The Super Admin, the head
-- teacher (Seth) and the office accounts (Admin) can set it. Teachers cannot.

-- 1. One choice per report. Deleting a report deletes its choice.
create table if not exists adm_report_send (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null unique references adm_reports(id) on delete cascade,
  lang text not null,                      -- 'en' English, 'vi' Tiếng Việt, 'bi' both
  set_by text,                             -- the account that chose it
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table adm_report_send drop constraint if exists adm_report_send_lang_check;
alter table adm_report_send add constraint adm_report_send_lang_check check (lang in ('en', 'vi', 'bi'));

-- 2. Who chose it, and when, comes from the signed-in account.
create or replace function adm_report_send_stamp() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  new.set_by := coalesce(nullif(adm_email(), ''), new.set_by);
  if tg_op = 'UPDATE' then new.created_at := old.created_at; end if;
  return new;
end $$;

drop trigger if exists adm_report_send_stamp on adm_report_send;
create trigger adm_report_send_stamp before insert or update on adm_report_send
  for each row execute function adm_report_send_stamp();

-- 3. Read: anyone who can read reports. Write: the Super Admin, Head Teacher and Admin accounts.
alter table adm_report_send enable row level security;
revoke all on adm_report_send from anon;
grant select, insert, update, delete on adm_report_send to authenticated;

create or replace function adm_can_send_lang() returns boolean
language sql stable as $$ select adm_role() in ('super_admin', 'head', 'admin') $$;

drop policy if exists report_send_read on adm_report_send;
create policy report_send_read on adm_report_send for select to authenticated using (adm_is_report_staff());
drop policy if exists report_send_add on adm_report_send;
create policy report_send_add on adm_report_send for insert to authenticated with check (adm_can_send_lang());
drop policy if exists report_send_change on adm_report_send;
create policy report_send_change on adm_report_send for update to authenticated
  using (adm_can_send_lang()) with check (adm_can_send_lang());
drop policy if exists report_send_remove on adm_report_send;
create policy report_send_remove on adm_report_send for delete to authenticated using (adm_can_send_lang());

notify pgrst, 'reload schema';

select 'Send in is set up: ' || (select count(*) from adm_report_send) || ' reports chosen so far.' as result;
