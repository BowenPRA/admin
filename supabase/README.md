# Database files

Each `.sql` file here is a change to The Current's database. Bowen runs them by hand
in Supabase > SQL Editor: paste the whole file, press Run. Each file is safe to run twice in a row, and its first lines
say what it does and what it must run after.

**Never run an older file again after later ones: it puts its old rules back.** Tested on
22 December 2026 against the live structure:

| Run again today | What it would undo |
|---|---|
| `schema.sql` | teachers could read invoices; Seth and Bowen would be shut out |
| `reports.sql` | every office account would count as head; the Teachers list would open to every login; sent reports would unlock |
| `updates-2026-09-15.sql`, `updates-2026-09-17.sql` | the lock on sent reports |
| `updates-2026-09-30-enrollments.sql`, `updates-2026-10-02-student-dates-onboarding.sql` | the enrollment guard: website forms would change real records again |
| `updates-2026-11-05-enrollment-guard.sql` | Add pending student would move the lead to Enrolled again |
| `updates-2026-10-23-report-send.sql` | the draft notes on report emails (run `-report-drafts` after it) |

## Which files have run

`node scripts/check-live-sql.mjs` answers this from the newest database backup on the laptop: it looks for
the tables, columns, functions and rules each file creates. `--open` lists only the files that have not run.
Do not rely on a "NOT RUN" line in a file's header or in a note: on 22 December 2026 two documents still said
the trial-history file had not run, three weeks after it had. (Four files only change data or an existing rule,
so there is nothing to look for: the script says "cannot tell" for them.)

## Order

A new database runs `schema.sql`, then `reports.sql`, then the `updates-…` files in date order (the date is in
the name). On the live database a new file is run once, after the ones before it. Within one day:

- 15 Sep: `updates-2026-09-15.sql`, then `-legal-names`, `-report-tiers`
- 28 Sep: `-event-photos`, then `-event-photos-website`
- 30 Sep: `-leads`, then `-website-forms` and `-enrollments`
- 1 Oct: `-enrollment-fix`, then `-enrollment-schools-documents`; `-todos`, then `-todo-delete`
- 23 Oct: `-report-send`, then `-report-drafts`
- 5 Nov: `-lessons`, then `-lessons-mail`; `-enrollment-guard`

When one file needs another first, its header says so ("after updates-2026-09-30-leads.sql").

## New tables need explicit grants (from 30 October 2026)

Supabase wrote on 24 September 2026: from **30 October 2026** a table created in the
`public` schema is no longer reachable by the app until it is granted to the app's
roles. Tables made before that date keep their grants; nothing changes for them.

So **every file that creates a table grants it in the same file**, right after the
`create table`. Copy these lines and put the table's name in:

```sql
grant select, insert, update, delete on public.your_table to authenticated;
grant select, insert, update, delete on public.your_table to service_role;
```

`authenticated` is everyone signed in to The Current; `service_role` is the secret key
that scripts use. Supabase's own example also has `grant select on public.your_table to anon;`.
At PRA, `anon` is the public website, and it reads no table directly: the website's
forms go through a database function (`adm_web_submit`, `adm_enroll_submit`). So leave
the `anon` line out unless the website really must read that table, and then write
why next to it.

The grant only opens the door. Who sees which rows is still the table's row level
security, which every table here has:

```sql
alter table your_table enable row level security;
-- then its rules, in the pattern of the neighbouring files, e.g. office accounts only:
create policy staff_all on your_table for all to authenticated
  using (adm_is_staff()) with check (adm_is_staff());
```

Three more things from Supabase's notice:

- A new **function** the app calls needs its own grant; table grants do not cover it.
  The files here already do this: `revoke all on function f(…) from public, anon;`
  then `grant execute on function f(…) to authenticated;`.
- A table whose key is a `serial` number also needs `grant usage on sequence your_table_id_seq to authenticated;`.
  Tables here use `uuid` keys (`default gen_random_uuid()`), which need nothing more.
- A **view** counts as a table: grant it the same way, and create it `with (security_invoker = on)`
  so it does not get round the row rules of the tables under it.

If a grant is missing, the app shows "permission denied for table …", and Supabase
names the grant to run. Sources: Supabase's email "New tables in public need explicit
grants from October 30" (admin@ inbox, 24 September 2026) and
https://github.com/orgs/supabase/discussions/45329.
