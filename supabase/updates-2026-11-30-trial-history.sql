-- PRA Admin: a history of each student's trial days (30 November 2026, Bowen). RUN: live since about 1 December 2026.
-- Run once in Supabase > SQL Editor, after updates-2026-11-18-trial-email.sql. Safe to run
-- again. The app can be deployed before or after it: until it has run, trial days work as
-- before and the student window simply has no "Earlier bookings" line.
--
-- Why. A student keeps one trial: trial_from and trial_to (and trial_note). Since 30 November
-- 2026 the app keeps those days on the student for good, whatever the status, for records and
-- invoices. But moving a trial still writes over the old days, and cancelling a trial before it
-- starts still blanks them. On 25 November a trial booked for that day was moved to 30 November,
-- and on 30 November it was taken off: both bookings were lost, and only the daily backups
-- showed what had been there.
--
-- What it adds.
--   adm_students.trial_history: a list, oldest first, of the trial days a student had before
--   they were moved or removed: [{ from, to, note, status, change, at, by }], where change is
--   'moved' or 'removed', status is the student's status at that moment, at is when, and by is
--   the account that did it (blank when it was done in the SQL Editor).
--   A trigger that adds to the list whenever trial_from or trial_to change on a student who
--   had trial days. Only the trigger writes the list: a save from the app that sends the
--   column (a whole-row save from an old copy of the list) cannot change or empty it. To edit
--   it by hand, run  set local adm.trial_history_edit = '1';  first, in the same transaction.
--
-- PRA Learn: no change. It reads only the student's status (anything but Past may sign in),
-- never trial days, and it never writes adm_students.
--
-- No new table, so no new grants or rules: the table's own (office accounts change students,
-- teachers read them) apply. The grant line restates the one the table already has.

alter table adm_students add column if not exists trial_history jsonb not null default '[]'::jsonb;

comment on column adm_students.trial_history is
  'Earlier trial days, oldest first: [{from, to, note, status, change (moved|removed), at, by}]. Written only by the trigger adm_students_trial_history (30 Nov 2026).';

create or replace function adm_students_trial_history() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_setting('adm.trial_history_edit', true) = '1' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.trial_history := '[]'::jsonb;
    return new;
  end if;
  new.trial_history := coalesce(old.trial_history, '[]'::jsonb);
  if old.trial_from is not null
     and (new.trial_from is distinct from old.trial_from or new.trial_to is distinct from old.trial_to) then
    new.trial_history := new.trial_history || jsonb_build_array(jsonb_build_object(
      'from', old.trial_from,
      'to', coalesce(old.trial_to, old.trial_from),
      'note', old.trial_note,
      'status', old.status,
      'change', case when new.trial_from is null then 'removed' else 'moved' end,
      'at', now(),
      'by', nullif(adm_email(), '')));
  end if;
  return new;
end $$;

drop trigger if exists adm_students_trial_history on adm_students;
create trigger adm_students_trial_history before insert or update on adm_students
  for each row execute function adm_students_trial_history();

grant select, insert, update, delete on adm_students to authenticated;

notify pgrst, 'reload schema';

-- Self-test: a made-up student with a trial is moved, has its history overwritten (ignored),
-- and is taken off; the history must hold both earlier bookings. Everything is then rolled
-- back, so no student is left behind.
do $$
declare
  v_id uuid;
  v_hist jsonb;
begin
  begin
    insert into adm_students (full_name, level, status, active, trial_from, trial_to)
    values ('Trial history self-test', 'Year 1', 'pending', false, '2030-01-07', '2030-01-07')
    returning id into v_id;
    update adm_students set trial_from = '2030-01-08', trial_to = '2030-01-09' where id = v_id;
    update adm_students set trial_history = '[]'::jsonb where id = v_id;
    update adm_students set trial_from = null, trial_to = null where id = v_id;
    select trial_history into v_hist from adm_students where id = v_id;
    if jsonb_array_length(v_hist) <> 2
       or v_hist->0->>'from' <> '2030-01-07' or v_hist->0->>'change' <> 'moved'
       or v_hist->1->>'from' <> '2030-01-08' or v_hist->1->>'to' <> '2030-01-09' or v_hist->1->>'change' <> 'removed' then
      raise exception 'Trial history self-test FAILED: %', v_hist;
    end if;
    raise exception 'rollback-ok';
  exception when raise_exception then
    if sqlerrm <> 'rollback-ok' then raise; end if;
  end;
end $$;

select 'Trial history is set up; the self-test passed and left nothing behind.' as result;
