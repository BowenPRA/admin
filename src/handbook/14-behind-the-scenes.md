This chapter is the machinery under The Current, the website and the triage: where the code and the data are kept, how a change goes live, how the database is changed, what is backed up and what is not, and which accounts everything depends on. You do not need to read code to follow it. Open it when Claude says "you need to run this file", when a site goes blank or shows an error, and at the handover, when every login in the table near the end has to change hands.

## Five words first

| Word | What it means here |
|---|---|
| **Code** | The files that make a site work: pages, buttons, rules. Each system's code is one folder on the admin laptop. |
| **Git** | A record of every change ever made to a folder of code, kept inside the folder. Any earlier state can be got back. |
| **Commit** | One saved step in that record, with a short message saying what changed. Until it is committed, a change exists only as edited files on the laptop. |
| **GitHub** | The website (github.com) that keeps a copy of each folder's record online. Sending your commits there is a **push**. |
| **Deploy** | Putting the finished site on the internet, where staff and families see it. |

For the website, a push is the deploy: GitHub builds and publishes the site by itself. For the triage, the cloud runs read the pushed rules at their next run. For The Current, deploying is a separate step from committing and pushing, so a change can be live before it is committed.

## The code folders

| Folder on the admin laptop | On GitHub | What it is | Who can see the code | How it goes live |
|---|---|---|---|---|
| `C:\Users\sbowe\admin` | BowenPRA/admin | The Current: every page, the database files in `supabase`, the scripts, this handbook | Anyone (the repository is public) | `npm run deploy`, run in this folder |
| `C:\Users\sbowe\pra-website` | BowenPRA/website | The website, pra.edu.vn, in English and Vietnamese | Anyone | A push to `main`; GitHub builds and publishes it in a few minutes |
| `C:\Users\sbowe\pra-triage` | BowenPRA/triage | The triage: its rules, skills, the scripts that write to The Current, the Triage Log | PRA only (private, because the log names families and staff) | A push; the cloud runs use it from their next run |
| `C:\Users\sbowe\pra-redirect` | BowenPRA/palmriveracademy-redirect | The redirect from the old address palmriveracademy.edu.vn to pra.edu.vn | Anyone | A deploy to Netlify ([Google Workspace and domains](#/handbook/google)) |

- The GitHub account is BowenPRA, with a mirror account, sbowen209. Bowen holds both.
- `C:\Users\sbowe\pra-redirect-www` is an unused copy of the redirect. It can be deleted when Bowen agrees.
- Other folders on the laptop that matter but are not code projects: `C:\Users\sbowe\Desktop\Admin Email` (where Claude sessions are opened, with Claude's memory notes, its helper agents and the sources of this handbook), `C:\Users\sbowe\PRA Photos` (the photo library, see [Photos and Facebook](#/handbook/photos)), and `C:\GAM7` and `C:\GAMConfig` (the Google Workspace tool, see [Google Workspace and domains](#/handbook/google)).

### What is never in the code

- **The `private` folder** inside the admin folder: the full student roster with birthdays, contacts and addresses, last year's year groups, the student photos, offline copies of event photos, and the source files of the Assessments library. Git is told to ignore it, and it must stay that way. Anything outside it in the admin folder can end up on the public site.
- **The `.env` file** (below).
- **Every password and key.** They are typed in by a person when a script asks.

> **Careful:** the admin repository is public, and its history still holds a copy of the student roster and photos from before 22 September 2026, when they were moved out. Making it private needs a paid GitHub plan, because GitHub Pages serves private repositories only on a paid plan. The decision is open; see [Known problems and open items](#/handbook/open).

## Hosting

- Both sites are hosted free on **GitHub Pages**. The Current is at https://current.pra.edu.vn, the website at https://pra.edu.vn.
- The domain pra.edu.vn is registered at P.A Vietnam, which also holds its address records: the website's addresses at GitHub, `current` pointing at GitHub for The Current, and Google's mail records. Never touch the mail records. [Google Workspace and domains](#/handbook/google) has the detail.
- The old address https://bowenpra.github.io/admin/ sends visitors on to current.pra.edu.vn.

### The two lines that keep The Current on its address

- `public/CNAME` in the admin folder holds the one line `current.pra.edu.vn`. If it goes, the next deploy drops the address.
- `vite.config.js` has `base: '/'`. If that changes while the site is on its own address, the site loads as a blank page.

> **Rule:** keep `public/CNAME` and `base: '/'` together. Only if The Current ever moves back to bowenpra.github.io/admin/ should the base become `/admin/` and the CNAME file be removed.

The website has the same kind of file, `src/CNAME` with `pra.edu.vn`. Leave it alone too.

## Deploying The Current

`npm run deploy` in the admin folder builds The Current from the files in the folder and publishes the result to GitHub Pages. The site changes a minute or two later. A hard refresh (Ctrl+F5) shows it if the old page is still there.

- It publishes **everything in the folder, committed or not**. If another Claude session is halfway through a change in the same folder, that half-change goes live too.
- It does not commit or push the code. That is a separate step.
- The `.env` values are built into the site, so it must run on a laptop that has the `.env` file. Without it the live site would switch to offline mode, which happened on 19 October 2026 on the new laptop (fixed the same morning). Since then the build stops with "No VITE_SUPABASE_URL" instead of going live.
- Anyone who had The Current open while a broken version was live keeps it until they reload the page. After fixing a bad deploy, ask staff to reload.
- It prints nothing for up to three minutes on a slow connection, then "Published".

> **Rule:** two chats must not edit the same folder at once without knowing it. Before any change or deploy, Claude checks `git status` (the list of changed files) and asks about any file it did not change.

Bowen's standing rule for The Current: Claude deploys a change as soon as it is built and checked, without asking; committing and pushing wait for your word. For the website, Claude pushes only when you say so, and never before Vietnamese staff have read new Vietnamese text.

> **Ask Claude:** "Check git status in the admin folder and tell me whether anything is changed that this session did not do."

> **Ask Claude:** "Deploy The Current and tell me when the live site shows the change."

> **Ask Claude:** "Commit and push the changes in the admin folder with a message saying what changed."

For the day Claude is not at hand, these work in PowerShell from any folder. Type one line at a time; PowerShell on this laptop does not accept `&&` between commands.

```
git -C C:\Users\sbowe\admin status
npm --prefix C:\Users\sbowe\admin run deploy
node C:\Users\sbowe\admin\scripts\check-handbook.mjs
```

The last line runs the handbook checker, which looks for banned words, broken links and anything that looks like a key in these chapters (see [Keeping this handbook up to date](#/handbook/updating)).

> **Ask Claude:** "Run the handbook checker and fix every problem it reports, then deploy The Current."

## The database

The Current keeps its data at **Supabase**, a database service on the internet. The project belongs to the account admin@palmriveracademy.edu.vn, and Bowen holds that login. The website has no database of its own; its forms write into this one.

- Every table's name starts with `adm_`. The prefix dates from when The Current shared a database with PRA's other app, the Dashboard. Bowen's notes say The Current has had its own project since 14 September 2026; comments in the code still describe it as shared (not checked since 15 October 2026).
- Logins for The Current are Supabase logins. Each staff account carries its role (Super Admin, Head, Admin, Teacher), and the database itself enforces what each role may read and change. Hiding a button is not the only protection.

### The tables

| Table | What it holds |
|---|---|
| adm_students | Each student: names, legal first name, year group, program, status, dates, meals, flags, checklist ticks |
| adm_families | Each family: name, contacts, preferred invoice language, notes |
| adm_invoices | Each invoice: number, status, dates, totals, the builder's choices and the printed document |
| adm_payments | Each payment: amount, date, method, receipt number and text, proof files |
| adm_settings | The fee schedule, the calendar, the report settings and the edited timetable |
| adm_teachers | Each teacher: email, name, title, the learning areas and homerooms they may write |
| adm_reports | One progress report per student and quarter |
| adm_report_sections | One row per learning area on a report: level, comment, scores |
| adm_course_notes | One course description per year group, quarter and learning area |
| adm_attendance | One register mark per student per day |
| adm_travel | Students' trips, shown as A(T) on the register |
| adm_photo_events, adm_event_photos, adm_event_posts | The Photos tab: events, their photos, draft Facebook posts |
| adm_leads | Families who have asked about joining |
| adm_web_messages | Messages from the website's contact form |
| adm_enrollments | Enrollment forms sent from the website |
| adm_enrollment_private | The private part of each form: ID numbers, documents, signature |
| adm_todos | The To-Do tab's tasks |
| adm_newsletters, adm_newsletter_parts, adm_newsletter_views | The Newsletter tab, live since 16 October 2026: issues, their parts, page-open counts |
| adm_mail_queue | The outbox: every email The Current sends (form thank-yous and alerts, scheduled newsletters, the Early Years reminder, notes to Seth and Bowen), with how it went |
| adm_mail_templates | The thank-you wording and who gets the alerts, edited under **Office** → **Emails** |
| adm_mailer_key | One row: the mailer's key. Nobody can read it except in the SQL Editor |
| adm_signatures | One signature per member of staff (**Setup** → **Signatures**, since 23 October 2026), as a PNG inside the row; office accounts and head teachers read all, a teacher only their own |

### The storage buckets

Files are kept in "buckets". The app opens a private file through a link that lasts one hour.

| Bucket | What it holds | Private? |
|---|---|---|
| adm-receipts | Proof of payment: screenshots and PDFs of transfers | Yes |
| adm-photos | Student portraits for reports and lists | Yes |
| adm-event-photos | Event photos still under review on the Photos tab | Yes |
| adm-enrollment | Documents uploaded with enrollment forms | Yes |
| adm-todo | Files attached to tasks | Yes |
| adm-newsletter | Photos for a newsletter still being written (since 16 October 2026) | Yes |
| adm-menu | The kitchen's weekly menu, as attached (since 24 December 2026) | Yes |
| newsletter | What a published newsletter shows: photos and PDFs (since 16 October 2026) | No: public, read by the website |

### Who may do what in the database

- **Office accounts** (Super Admin, Head, Admin) may read and change the office tables.
- **Teachers** may read students, and write only their own report parts and the registers of their year groups.
- **The triage account** may read, add and change leads and tasks, and read website messages. It may never delete anything.
- **The website** reads no table. It may only call the two database functions that save a contact message and an enrollment form, and read published newsletters.
- **The mailer in admin@** has no account. With its key it may ask what is due and say how sending went, and nothing else. Nobody writes to the outbox directly: the forms add to it by themselves, and scheduling, approving and cancelling go through their own functions. Only Head and Super Admin accounts (Seth and Bowen) may approve a newsletter.
- A delete the database refuses is reported by the app, never silently ignored.

### The keys

| Key | What it can do | Where it is |
|---|---|---|
| The **publishable** key | Lets the app talk to the database at all. Everything it can reach is limited by the rules above. | In the `.env` file and built into the public site. This is by design. |
| The **secret** key | Bypasses every rule. Used by the scripts that make staff logins, upload photos and renew the triage account. | Supabase → **Project Settings** → **API Keys**. Never saved on the laptop, never in the code. |
| The **backup** key | A second secret key, named `laptop_backup`, with the same power. Only the file copy uses it (see [Backups](#/handbook/behind?s=backups)). | Saved encrypted on the laptop, readable only by Bowen's Windows user, since 27 October 2026. Deleting it in Supabase stops the file copy and nothing else. |

> **Rule:** the secret key and the backup key are typed only by the admin, into the script that asks for them. Claude never types them, never sees them, and never asks for them in a chat. If a script needs one, Claude gives you the command and you run it.

The **database password** is another secret with the same power. The database copy uses it, and the file copy uses it to read the list of files (see [Backups](#/handbook/behind?s=backups)). The same rule applies.

## Changing the database

Nothing in the database changes until a person runs a file. This is the routine for every new column, table or rule.

1. Claude writes the change as a new file in `C:\Users\sbowe\admin\supabase\`, named `updates-` plus the date plus a short name, for example `updates-2026-10-16-newsletter.sql`. Its first lines say what it does and which file must run before it. Every file is safe to run twice in a row, but never run an older file after later ones: it puts its old rules back (the list is in `supabase/README.md`).
2. Claude tells you the file's full path and that it needs running.
3. You open https://supabase.com/dashboard, sign in with the admin@ account, open the project, then **SQL Editor** → **New query**.
4. Open the file in any text editor, copy all of it, paste it into the query box and press **Run**.
5. Read the result. "Success" means it is done. An error message: copy it to Claude.
6. Tell Claude "ran the sql". Claude deploys The Current if it has not already, and commits on your word.

- The app can usually be deployed before a file has run. It then saves without the new column and shows which file is missing, in the form "Run supabase/updates-… in Supabase, then save again". Until the file runs, that feature is off or shows that message.
- A new database runs the files in the order listed in `supabase/README.md`: `schema.sql`, `reports.sql`, then the update files in date order. To see which files have run on the live database: `node scripts/check-live-sql.mjs`.
- The code does not record which files have run on the live database. Files not confirmed as run are listed in [Known problems and open items](#/handbook/open).

> **Rule:** from 30 October 2026 Supabase no longer opens a new table to the app by itself. Every file that creates a table must grant it in the same file. The lines to copy are in `supabase/README.md`. Without them the app shows "permission denied for table" and the table's name.

> **Ask Claude:** "Write this database change as a new file in the admin folder's supabase folder, give me its full path, and wait until I say I have run it before you deploy."

> **Ask Claude:** "I ran the SQL. Deploy The Current, check the live site, and commit."

The files so far, in the order a new database runs them (each date's files in the order shown):

```
schema.sql            the first five tables and the staff-only rules
reports.sql           the report tables and extra student columns
updates-2026-09-14    full-price Quarter 4; sent details on invoices
updates-2026-09-15    roles, teacher links, S numbers, family contacts, attendance;
                      then -legal-names, then -report-tiers
updates-2026-09-16    -pending: the Enrolled / Pending / Past status
updates-2026-09-17    teachers may clear a mark; only the head publishes
updates-2026-09-21    -early-years, -receipt-proof
updates-2026-09-22    -no-excused, -partial-day, -private-photos
updates-2026-09-28    -event-photos, then -event-photos-website
updates-2026-09-29    -facebook
updates-2026-09-30    -leads first, then -website-forms and -enrollments
updates-2026-10-01    -enrollment-fix, then -enrollment-schools-documents;
                      -receipt-numbers; -todos, then -todo-delete; -travel
updates-2026-10-02    -master-minds-movement, -student-dates-onboarding
updates-2026-10-05    -enrollment-documents-office
updates-2026-10-15    -parent-groups
updates-2026-10-16    -newsletter
```

## The .env file

`.env` is a small text file in the admin folder, on Bowen's laptop. It holds four values, by these names:

| Name | What it is |
|---|---|
| VITE_SUPABASE_URL | The database's address |
| VITE_SUPABASE_PUBLISHABLE_KEY | The publishable key (above) |
| VITE_GOOGLE_CLIENT_ID | The Google sign-in client that lets The Current save Gmail drafts |
| VITE_GMAIL_SENDER | The address the drafts are saved in: admin@palmriveracademy.edu.vn |

- An optional fifth, VITE_WEBSITE_URL, defaults to https://pra.edu.vn.
- Bowen holds the values. They are never in the code: git ignores the file. `.env.example` lists the names with no values; `.env.offline` has empty database values for offline mode.
- The values are built into the site at each deploy. A deploy from a laptop without `.env`, or with the database values missing, publishes a site that cannot see the database: every user gets the amber "Offline mode" band. This happened on 14 September 2026, and again on 19 October 2026, the morning after the move to a new laptop, because `.env` had not been copied over. The fix is to put the file back and deploy again.
- Since 19 October 2026, `vite.config.js` checks for the database values before it builds. Without them the build stops with "No VITE_SUPABASE_URL" and nothing is published. Keep that check.
- Without the Google client ID, **Gmail draft…** saves the PDF and opens a Gmail compose window instead; you attach the file by hand.

### On a new laptop

The `.env` file never travels with the code, so it is the step most likely to be missed when the code moves. Before the first deploy from a new laptop:

1. Copy `.env` from the old laptop into `C:\Users\sbowe\admin`, by USB stick or a password manager, never by email or chat.
2. If the old laptop is gone, rebuild the file: the database values from Supabase → **Project Settings** → **API**, the client ID from the Google Cloud project below. Claude can also read the three values from the last good deploy on GitHub (the `gh-pages` branch of BowenPRA/admin). They are meant to be public: every browser that opens The Current receives them.
3. Ask Claude to run `npm run build` in the admin folder. If the file is missing or incomplete, the build stops with "No VITE_SUPABASE_URL" and nothing goes live.

> **Ask Claude:** "I am on a new laptop. Check that the admin folder has a complete .env file, rebuild it from the last good deploy if it does not, and run a build to prove it before anything is deployed."

The triage runs in the cloud, but a laptop move has broken it once: after the move of 18 October 2026 the link between Claude and GitHub came undone and no triage ran for two days. On the new laptop, also:

1. Copy the triage login file `.the-current-triage.json` into `C:/Users/sbowe/pra-triage` and the Admin Email folder. Never make a new password for it instead (the cloud runs use the same one).
2. Sign in to github.com as BowenPRA, open https://claude.ai/code and, if it offers **Connect GitHub**, click it and choose BowenPRA.
3. **Run now** on the "PRA triage environment check" routine and see that it finishes.

The accounts behind the triage are listed in [The inbox and the triage](#/handbook/inbox?s=what-the-runs-depend-on).

## Backups

> **Careful:** Supabase itself keeps no backups. Bowen's notes record Supabase's free plan, which has none, pauses the project after a week with no use, and has 1 GB for files. Paying for a plan with backups is a decision in [Known problems and open items](#/handbook/open).

**The line on Home** (23 December 2026). After each run both scripts write into The Current how it went. The super admin's Home shows one amber line when the last run failed, or when the last good copy is more than 2 days old (the database) or 8 days old (the files). No line means all is well. What to do when it shows:

1. Is the laptop on, online and signed in to Windows? A copy that is only old usually means it was off at noon.
2. Run the command below by hand (the database copy or the file copy) and read its last line. The line on Home goes when a run ends well.
3. If it fails again, open `backup-log.txt` in that copy's folder: the last FAILED line says why. A line starting NOTE is only about Home: The Current could not be told how the run went. The line above it says whether the copy was made.

> **Ask Claude:** "Home says a backup failed. Read both backup-log.txt files and tell me why."

### The database copy

Since 27 October 2026 a script on the laptop makes a full copy of the database: every table, every login and the database's own rules. It does not copy the files in the storage buckets (photos, proof of payment, documents); [the file copy](#/handbook/behind?s=the-file-copy) below does.

To make an extra copy by hand, for example before a big change, run this in PowerShell:

```
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\sbowe\admin\scripts\backup-database.ps1"
```

- Each copy is one file, `the-current-<date>-<time>.dump`, in `C:\Users\sbowe\PRA Backups\Database`. The first, on 27 October 2026, was 2.2 MB and took under a minute. The script reads the whole copy back, checks that the students table is in it, and writes one line per run in `backup-log.txt` in the same folder.
- **It runs by itself every day at 12:00** (Task Scheduler → **PRA** → **The Current database backup**, since 27 October 2026). If the laptop was off or asleep at noon, it runs as soon as it is back on. If the network is not up yet, or the connection drops, it tries again every minute for five minutes. It needs you signed in to Windows. A day with no line in the log, or a line starting FAILED, means it did not make a copy.
- Every copy is kept (Bowen, 27 October 2026), about 800 MB a year at today's size. To keep only the newest ones, add ` -Keep 30` to the task's arguments; deleting old copies is a decision to make later.
- The folder is on the laptop only and is not synced (Bowen's choice, 27 October 2026). Copy the newest file to an external disk now and then, or the copies are lost along with the laptop.
- A copy holds every child's details, the parents' contacts, every invoice and the staff logins (with passwords scrambled). Treat it like the roster: never email it, never put it in a shared folder or a repository.
- A copy is never loaded straight into the live database. To see what a table held on the day of a copy, ask Claude. Rebuilding the whole database from a copy, in a new Supabase project, is a job to plan with Claude.

> **Ask Claude:** "Take the adm_invoices table out of the newest database backup as readable text and tell me how it differs from the live one."

**Setting it up on a laptop** (once):

1. Install PostgreSQL's command-line tools, without a database server: `winget install --id PostgreSQL.PostgreSQL.18 --exact --override "--mode unattended --unattendedmodeui none --disable-components server,pgAdmin,stackbuilder"`. Windows asks to allow it once.
2. In Supabase, open the project and click **Connect** at the top. Choose **Direct** ("Connection string"), then **Session pooler**, and copy the string.
3. Run the command above with ` -SetUp` added at the end. Paste the string as it is, with `[YOUR-PASSWORD]` still in it, then type the database password when asked. The script tries the password against the database and says "Password accepted" or "Wrong password", with three tries.
4. Run the command without ` -SetUp` and check that it ends with "Done".

Supabase never shows the database password; it can only be reset, on the database settings page (`https://supabase.com/dashboard/project/gpfycuxltrjeeyxnnktu/database/settings`) → **Reset database password**. Nothing else uses it, so a reset breaks nothing. Keep the new one with the other PRA logins. After several wrong passwords Supabase blocks the computer for a while; **Network Bans** on the same page lifts it. The script saves the password encrypted, readable only by that Windows user, in `%APPDATA%\PRA\the-current-database.json`.

### The file copy

Since 27 October 2026 a second script copies every file in [the storage buckets](#/handbook/behind?s=the-storage-buckets) to the laptop: event photos, newsletter photos and PDFs, student portraits, proof of payment, enrollment documents and files attached to tasks. To run it by hand:

```
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\sbowe\admin\scripts\backup-files.ps1"
```

- The files go to `C:\Users\sbowe\PRA Backups\Files`, one folder per bucket, under the names they have in Supabase. The first run, on 27 October 2026, copied 855 files (254 MB, three quarters of it event photos) in 27 minutes. A run with nothing new takes a few seconds.
- Later runs fetch only what is new or changed. Nothing on the laptop is ever deleted: a file deleted in The Current stays in the copy, and when a file is replaced (a new student portrait, for example), the older one stays beside it as `<name>.before-<date>.<ext>`. The folder only grows.
- The script takes its list of files from the database, through the database copy's saved connection, and checks every file on the list against the folder. It writes one line per bucket in `backup-log.txt` in the same folder, for example `OK      adm-receipts      16 of 16 files`. A line starting FAILED means files are missing; the lines after it name them.
- **It runs by itself every Monday at 12:10** (Task Scheduler → **PRA** → **The Current file backup**, weekly by Bowen's choice, 27 October 2026). Like the database copy, it runs as soon as the laptop is back on if it missed the time, and needs you signed in to Windows. To copy a big photo event before Monday, run it by hand.
- The folder is on the laptop only (Bowen's choice, 27 October 2026). It holds children's portraits, the passports and ID cards sent with enrollment forms, and parents' bank transfers. Treat it like the database copy: never email it, never put it in a shared folder or a repository, and copy it to an external disk now and then.
- A file is never copied straight back into Supabase. To put one back, upload it again where it belongs in The Current, or ask Claude.

> **Ask Claude:** "Read the file copy's backup-log.txt and tell me whether the last run copied every bucket."

**Setting it up on a laptop** (once, after the database copy is set up):

1. In Supabase open the project, then **Project Settings** → **API Keys**. Under **Secret keys** click **New secret key**, name it `laptop_backup` (letters and underscores only, no hyphens), create it and copy it.
2. Run the command above with ` -SetUp` added at the end and paste the key when asked. Nothing shows as you type. The script tries the key against Supabase and says "Key accepted" or "That key was not accepted", with three tries, then saves it encrypted, readable only by that Windows user, in `%APPDATA%\PRA\the-current-files.json`.
3. Run the command without ` -SetUp` and check that it ends with "Done".

If the log says "Supabase refused the saved key", the `laptop_backup` key was deleted: make a new one and run step 2 again. If the laptop is lost, delete that key in Supabase; nothing else uses it.

### The copies you make in The Current

| What | How | What it covers |
|---|---|---|
| **Export to a folder** | **Setup** → **Settings** → **Export to a folder** (Super Admin, in Chrome or Edge) | Every invoice and progress report as PDF, every proof of payment, every enrollment form's documents and signature, the student list and the invoice data as Excel. Pointed at a folder that Google Drive for desktop syncs, it is an off-site copy. Later runs write only what changed. |
| **Excel export of invoices** | **Invoices** → **Export**, or **Setup** → **Settings** → **Data export** → **Export** | Invoices, line items, payments, students |
| **Student list** | **Students** → **More** → **Export student list** | Students with photos, class lists, allergies, birthdays |
| **Leads** | **Leads** → **More** → **Download as Excel** | Active and archived families |

- Bowen's export folder was `C:\Users\bowen\Desktop\PRA Admin` (2 October 2026), synced by Google Drive for desktop.
- None of these copies the registers, the tasks, the report settings, the photo tab or the newsletter. The database copy above has all of those, but no files.
- Only the file copy above has the files in adm-event-photos, adm-newsletter, newsletter and adm-todo.
- Run the folder export at least at the end of every quarter, after reports are published and invoices sent. The database copy runs by itself.
- The code is backed up on GitHub only once it is pushed. Uncommitted work exists only on the laptop.
- The `private` folder, the `.env` file, the photo library and Claude's memory notes exist only on the laptop. Copy them to the shared drive or an external disk regularly.

## Trying a change safely

Claude checks changes to The Current on a copy that runs on the laptop, before anything is deployed.

- **Offline mode** runs The Current without the database. Everything is kept in that one browser's storage. The amber "Offline mode" band shows, you are signed in as "Offline admin", and the account menu has **Preview as**, to see the app as any teacher on the Teachers list. It is for trying things, never for real records: clearing the browser's data loses it all.
- Claude starts it from the Admin Email folder with the launch setting `admin-offline` (port 5178; there are spare copies on other ports for when one is busy). The admin folder has its own setting, `admin-dev`, on port 5180.
- `npm run dev` with the `.env` file present runs a local copy against the **live** database, as whoever signs in. Changes made there are real.
- `npm test` runs the automated tests (since 22 December 2026): the rules for money, dates, attendance, reports, students, photos, posts and the newsletter, with made-up data and no connection to the real database. `npm run lint` checks the code for mistakes, and `npm run build` checks that it builds. The screens themselves are still tried by hand in offline mode.

> **Ask Claude:** "Show me the change in the offline copy of The Current before you deploy it."

## The other moving parts

### The Google Cloud project "PRA Admin"

- It lets The Current save Gmail drafts in admin@ (invoices, supply checks, the newsletter). It is a Google Cloud project made under admin@palmriveracademy.edu.vn, with the Gmail API switched on and one Web application client. The app uses it only to save drafts; it never sends.
- The client lists the addresses allowed to use it: https://current.pra.edu.vn and the laptop's offline address. When The Current moved to current.pra.edu.vn on 22 September 2026, drafts stopped the next day until the new address was added. Any new address needs adding the same way.
- The first draft in each browser session opens Google's sign-in for admin@.
- The same client also reads Google Drive, never writing to it: the names of students' documents (permission drive.metadata.readonly, [Students and enrollment](#/handbook/students)) and, since 1 December 2026, the photos behind a folder link or photo links for **Add photos** → **From Google Drive** (permission drive.readonly, [Photos and Facebook](#/handbook/photos)). Each person grants each permission once, in Google's own window. If the consent screen is set to External and in testing, only its listed test users can grant them.

### The photo routine

- **Ask Claude to choose and write** in the Photos tab is done by a Claude Code cloud routine, set up like the inbox triage. It needs no laptop and never uses the Claude API: it runs on the Claude plan.
- The same routine makes the looks A, B and C for photos added with **Add photos** (8 December 2026). Adding photos writes `notes.looks.asked_on` on the album; `list` reports such an album as `"looks_only": true`, the routine runs `looks` on it and nothing else, and `looks` writes `notes.looks.done_on`. Pushed to BowenPRA/photos on 8 December 2026 (9529507). `python the_current_photos.py looks <album id>` from the laptop does the same by hand.
- **The repository:** BowenPRA/photos, private, kept on the laptop at `C:/Users/sbowe/pra-photos`. It holds:
  - the routine's steps (`routine/event-album.md`)
  - the house rules and taste log (`house/`)
  - the script that reads and writes the Photos tab (`the_current_photos.py`)
  - the looks (`tools/looks.py`)

  Its README has the setup and the hand-over steps.
- **The login:** photos@pra.edu.vn, role `photos`, made by `node scripts/create-photos-account.mjs` with the secret key.
  - It may read and write the photo tables and the private photo bucket, and read the newsletters.
  - It cannot sign a photo off, choose one for the website, change a posted post or delete anything. The database enforces this through `supabase/updates-2026-12-01-photos-routine.sql`. <!-- allow -->
- **In the cloud:** the login is four variables of the "PRA photos" environment (PRA_CURRENT_URL, PRA_CURRENT_KEY, PRA_PHOTOS_EMAIL, PRA_PHOTOS_PASSWORD). A new password from the script must be pasted there too.
- **On the laptop:** the login is `.the-current-photos.json` in the repository folder; git ignores it.
- **Status:** built and tested against a copy of the database on 1 December 2026. On 2 December 2026 the SQL was run, the login made, the "PRA photos" environment set up on admin@palmriveracademy.edu.vn's Claude account, and The Current's side deployed. The scheduled task "PRA photo routine" was made the same day on that account (claude.ai/code/routines, weekdays 10:00 and 15:00, no connectors); the Claude GitHub app on BowenPRA was given access to BowenPRA/photos for it. A new repository always needs adding there (github.com/settings/installations → Claude → Configure).

### The newsletter routine

- **Ask Claude to check** in the newsletter editor, and Claude chosen under **English is done**, are done by a Claude Code cloud routine, set up like the photo routine. It writes the Vietnamese and suggests changes to the English, and with **Fix the formatting** ticked it changes the formatting of the text boxes; it never changes the words of the English, publishes or schedules. It runs on the Claude plan, never the Claude API.
- **The repository:** BowenPRA/newsletter, private, kept on the laptop at `C:/Users/sbowe/pra-newsletter`. It holds:
  - the routine's steps and the format of its work (`routine/check-issue.md`)
  - the house rules for the English, the Vietnamese and choosing photos (`house/photos.md`), and what it has learned from staff (`house/`)
  - the script that reads the newsletter and writes Claude's work back (`tools/newsletter.mjs`), with exact copies of The Current's newsletter helpers in `tools/lib/`; since 10 December 2026 these include `shape.js` (which since 23 December 2026 also holds the rules for rows of photos and for a photo beside a small heading; the website's `lib/nl-page.js` has the same rules, so change both), so the script tells Claude how the page and the PDF will show each section (checklist, calendar leaves, class cards or story) and Claude can suggest formatting (`house/english.md`, "Formatting")
  - tests of the database rules and the script on a local Postgres (`tests/`)

  Its README has the setup steps and the routine's settings.
- **How it starts:** the button marks the issue as asked, then calls the Edge Function `newsletter-claude`, which opens (and at once closes) an issue in BowenPRA/newsletter. The routine's GitHub trigger starts a run within a minute or two. The routine also runs on Thursday and Friday at 12:00 and picks up anything still waiting. Without the function, the button still works; Claude starts at the next of those runs.
- **The login:** newsletter@pra.edu.vn, role `newsletter`, made by `node scripts/create-newsletter-account.mjs` with the secret key.
  - It may read the newsletters and the Early Years answers, and through database functions take an issue staff asked about, write its Vietnamese and its suggestions, and say it has finished. In an Early Years draft it may also fill English boxes that are empty and add sections (no photos). With **Suggest photos** ticked (23 December 2026) it may ask for the list of that week's checked, listed photos (`adm_newsletter_photo_pool()`), open their small copies in the private photo bucket (no other file, and not the photo tables), and leave suggestions in the issue's `photo_ideas`; the database checks every photo in them. With **Fix the formatting** ticked it may rewrite a part's English text when the words stay exactly the same: `adm_newsletter_words()` compares them (the routine's `wordsKey` does the same first, and a test checks the two agree), and what was there is kept in the part for **Undo**.
  - It cannot change the words of the English, the photos or the order, publish, schedule or delete anything, and it cannot touch an issue that is published or scheduled. The database enforces this through `supabase/updates-2026-12-03-newsletter-claude.sql`, which also sends the email to whoever asked. <!-- allow -->
- **In the cloud:** the login is four variables of the "PRA newsletter" environment (PRA_CURRENT_URL, PRA_CURRENT_KEY, PRA_NEWSLETTER_EMAIL, PRA_NEWSLETTER_PASSWORD). A new password from the script must be pasted there too.
- **On the laptop:** the login is `.the-current-newsletter.json` in the repository folder; git ignores it.
- **The weekly menu** (24 December 2026) uses the same routine, login, function and key. **Ask Claude to read it** on the Weekly menu page marks the menu as asked and calls `newsletter-claude` with the menu's id, which opens an issue called "Read menu …". The routine looks for menus first (`tools/menu.mjs`), downloads the kitchen's file, and follows `routine/read-menu.md`: the dishes as the kitchen wrote them, small spelling fixes listed, and every difference between the languages listed and never settled.
  - The rules are in `supabase/updates-2026-12-24-menu.sql`. The login may read the menus and the files attached to them, take a menu it was asked to read, and fill it in once. It cannot schedule, send, or touch a menu again. The office writes boxes through `adm_menu_edit()`; a menu that is scheduled, sent or being read refuses every change.
  - The email is made in the browser (`src/lib/menu/email.js`, the layout families have had since 30 October 2026) and waits in the outbox as kind `menu`. The addresses are in the database (`adm_menu_groups()`), not on the page. A menu more than twelve hours late is stopped by a trigger on the mailer's check-in, so `adm_mailer_due` was not changed.
  - The routine's own timetable (Thursday and Friday at 12:00) is too early for a menu that arrives on Friday afternoon, so if the start button fails, ask again or type it in.
- **The start button's key:** a fine-grained GitHub token (BowenPRA, Issues read and write on BowenPRA/newsletter only), saved as the `NL_GH_TOKEN` secret of the function. Setup: `supabase/functions/newsletter-claude/README.md`.
- **Status:** built and tested on a local copy of the database on 3 December 2026. The same day: the SQL was run (with "one press, at most one run"), the repository pushed and added to the Claude GitHub app, the login made, the "PRA newsletter" environment set up on seth@pra.edu.vn's Claude account, and the routine "PRA newsletter check" made there (claude.ai/code/routines, Thursday and Friday 12:00, a GitHub trigger on new issues, no connectors); its first test run signed in and found nothing waiting. The function `newsletter-claude` is deployed with Verify JWT on, with its GitHub key "The Current: newsletter routine" (expires 3 December 2027) saved as `NL_GH_TOKEN`; a test issue opened by hand started a run at once. The Current's side (the button, the panel and the suggestions) went live on 3 December 2026.

### The Facebook function

- `supabase/functions/facebook-post` is one of the small programs of PRA's own that run on a server: it posts to the Facebook Page for the Photos tab. It is deployed in Supabase → **Edge Functions**. Its secrets, the Page's ID and key, are in **Edge Functions** → **Secrets**, never in the code.
- Bowen set it up; there is no other written owner. The setup steps are in `supabase/functions/facebook-post/README.md`. See [Photos and Facebook](#/handbook/photos).
- A second function, `newsletter-build`, is written to rebuild the website when a newsletter is published, or when a scheduled one goes up. It needs a GitHub key in its secrets and is deployed with **Verify JWT** off, because it checks its callers itself (an office login, or the mailer's key). Set up on 22 October 2026: the key is the fine-grained GitHub token "The Current: rebuild website" (BowenPRA account, Actions read and write on BowenPRA/website only), saved as the `GH_TOKEN` secret. When it expires, GitHub emails Bowen; make a new one the same way (`supabase/functions/newsletter-build/README.md`) and replace the secret. Until then, published and scheduled issues wait for the nightly build at 02:30.
- A third function, `web-stats`, reads the website's visitor numbers from Cloudflare for the **Website** page (see [The website](#/handbook/website?s=visitor-numbers)). Its secret `CF_API_TOKEN` is a Cloudflare key named "The Current: website numbers", made on 24 October 2026 under admin@palmriveracademy.edu.vn's Cloudflare account, that can only read analytics and does not expire. It is deployed with **Verify JWT** off and checks itself that the caller is an office account. Setup: `supabase/functions/web-stats/README.md`.
- Another, `staff-login`, makes teachers' logins for **Create login** on the Teachers page (23 December 2026). It checks itself that the caller is an office account or a head teacher, makes a login only for an active teacher on that page, and never gives a role above Teacher. No secrets of its own; **Verify JWT** off. It is the only way to a teacher's login: Supabase's own sign-up is closed (**Allow new users to sign up** is off, 23 December 2026). Deploying it again after a change: `supabase/functions/staff-login/README.md`.

### The mailer in admin@

- A Google Apps Script named **The Current mailer**, in the admin@palmriveracademy.edu.vn account at https://script.google.com. Every five minutes it asks the database what is due, sends it with Gmail from admin@, and reports back. It uses no Claude, no laptop and no GitHub. Built on 22 October 2026; the database file is `supabase/updates-2026-10-22-mail.sql`.
- The code is `scripts/mailer/the-current-mailer.gs`; the copy that runs is the one pasted into Apps Script. Installing, pausing (`PAUSED`), sending as admin@pra.edu.vn (`FROM`) and making a new key are in `scripts/mailer/README.md`.
- Changed on 3 November 2026: archiving a sent newsletter in admin@ is now in its own step, so an error there can no longer mark a sent email as failed and send it again. The new copy needs pasting into Apps Script (open the project, select everything in `Code.gs`, paste the whole file, Ctrl+S); until then the old copy runs.
- Its three settings are **Script Properties** in the project: the database address, the public key, and the mailer's own key (`MAILER_KEY`, printed by the SQL file). The mailer's key is private.
- **Is it running?** **Office** → **Emails** → **Outbox** says when it last checked in. Office accounts also see a line on Home when emails are waiting and it has not checked in for 20 minutes.
- Nothing is ever sent twice by itself. If a run took an email and never reported, the email shows "Sending did not finish": look in admin@'s Sent before **Send again**, which asks you whether you have. When that email is a newsletter, Seth and Bowen get an email about it, as for the other ways a newsletter can fail (since 23 December 2026).
- **The Early Years reminder** (23 December 2026, `supabase/updates-2026-12-23-ey-reminder.sql`) has no timetable of its own: each time the mailer checks in, the database looks whether a reminder is due and writes it to the outbox. It uses no Claude. It takes the class days from the calendar saved in **Settings**, and until one is saved from a copy of this year's calendar inside that file, so save the new year's calendar in Settings each summer. Its list of questions is a copy of the one in `src/lib/newsletter/eyQuestions.js`; `tests/database-rules.test.js` fails when either copy is out of step.
- The Google Cloud project above is a separate thing: The Current uses it only to save drafts. Sending is the mailer's.

### The triage's login

The triage signs in to The Current as triage@pra.edu.vn. Its login is four values in the cloud routines' environment, and a login file on the laptop that is never shown. If that account's password changes, both must be updated the same day, or every run reports "not saved". [The inbox and the triage](#/handbook/inbox) has the detail.

## The accounts everything depends on

No credential is written here. Each login is handed over in person or through a password manager.

| Service | Used for | Login held by |
|---|---|---|
| GitHub: BowenPRA (mirror sbowen209) | The four code repositories; GitHub Pages hosting for both sites | Bowen |
| Supabase | The Current's database, logins, file storage, the Facebook function, the SQL Editor | Bowen, through the admin@palmriveracademy.edu.vn account |
| Google Workspace (admin@palmriveracademy.edu.vn is super admin) | Every staff, student and parent account; the admin@ inbox; Google Groups; the shared drives | Bowen holds the super admin; the office uses the admin@ mailbox |
| Google Cloud project "PRA Admin" | Gmail drafts from The Current | Bowen, under admin@ |
| GAM on the laptop | Making Google accounts and syncing the parent groups | The laptop, signed in as admin@ |
| Google Drive for desktop | The shared drive as a drive letter; the folder export's off-site copy | Bowen's pra.edu.vn account |
| Google Search Console | pra.edu.vn in Google search | Bowen |
| P.A Vietnam | The pra.edu.vn domain and its address records | A PRA account; who logs in is not recorded |
| Wix | The old website, the palmriveracademy.edu.vn address records (the office mail depends on them), the palmriveracademy.com domain | A PRA account; renewals paid by Hien |
| Netlify | The redirect from palmriveracademy.edu.vn | Bowen |
| Cloudflare | Visitor numbers for pra.edu.vn (Web Analytics only; the domain is not on Cloudflare) | admin@palmriveracademy.edu.vn |
| Facebook Page and the Meta app "The Current" | Posts, and posting from the Photos tab | Page: the staff member who manages it (Bowen's notes name Mr. David). App: Bowen |
| Claude (Pro plan) | Sessions on the laptop, the five triage routines in the cloud, artifacts | Bowen's own Claude account. Never paid API billing |
| Canva ("Marketing PRA") | Yearbook, guidebook, flyers | Marketing and communications |
| Cambridge GO | The Cambridge assessment papers | Not recorded (Bowen or Seth) |

## When something breaks

| What you see | Most likely | What to do |
|---|---|---|
| The Current is a blank white page | A deploy is still landing, or the browser has the old copy, or `CNAME` or `base` changed | Wait two minutes and press Ctrl+F5. If it stays blank, ask Claude to check `public/CNAME` and the base, and deploy again |
| The amber "Offline mode" band on the live site | The last deploy was made without the `.env` values | Deploy again from the laptop that has `.env` |
| "Run supabase/updates-… in Supabase, then save again" | A database file has not been run | Run that file (Changing the database, above) |
| "permission denied for table …" | A new table without its grant, or a rule file not run | Copy the message to Claude; it writes the missing grant as a file for you to run |
| **Gmail draft…** opens a compose window instead of saving a draft | The Google client ID is missing from the build, or Google's sign-in was closed or blocked | Allow the pop-up and try again; if it persists, ask Claude to check the client ID and the allowed addresses in "PRA Admin" |
| Gmail drafts fail after a change of address | The new address is not on the Google client's list | Add it in Google Cloud → the "PRA Admin" client → allowed JavaScript origins |
| Nobody can sign in, and Supabase says the project is paused | The free plan pauses a project after a week with no use, which can happen in the summer holiday | Sign in to Supabase as admin@ and restore the project |
| The website did not change after a push | GitHub's build failed or is still running | On GitHub, the website repository → **Actions**: a red cross means it failed; ask Claude to read the error |
| The triage reports "not saved" for leads or tasks | Its login to The Current failed | See [The inbox and the triage](#/handbook/inbox) |

> **Ask Claude:** "The Current shows [what you see]. Find out why, tell me in plain words, and fix it if it is safe to."

## How Claude ends a session

At the end of a working session Claude says what changed and what is still on you. Expect a short list every time, in this order:

1. **Still on you: run this SQL.** The file's full path, and what it does. Nothing that depends on it works until it has run.
2. **Then I deploy.** Claude deploys The Current once the file has run (or has already, if the change works without it), and checks that the live site serves the new version.
3. **Commit on your word.** The change is not in the code's history until you say "commit". Say "commit and push" to send it to GitHub too.
4. **Anything else for a person:** a click on a live page, a Vietnamese text for staff to read before a website push, a login to type.

Typical replies, in Bowen's words: "ran the sql, commit and push"; "i ran the sql. deploy it and commit". Keep the list until every item is done. Items left over at the end of a session belong on the To-Do tab ([The To-Do tab](#/handbook/todo)) or in [Known problems and open items](#/handbook/open).
