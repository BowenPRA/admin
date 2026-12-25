import{i as e}from"./rolldown-runtime-Dd_uD5pT.js";import{Ci as t,Kr as n,Y as r,_i as i,n as a,ni as o,ri as s,ui as c,vi as l,xr as u,yi as d}from"./vendor-OJYn43hJ.js";import{_n as f,bn as p,ha as m}from"./index-DTuxKowb.js";var h=e(t(),1),g=`This handbook is how the admin work at Palm River Academy is done: the admin app called The Current, the public website, the shared inbox and its automatic sorting, and the way all of it is run with Claude. It was written for the person who takes the admin role over from Bowen, and it assumes you can use a browser, email and Google Drive, and that you have Claude to help with the rest. Read this chapter first. It says how to use the handbook, the five rules that matter most, what the three systems are, and what to do in your first week.\r
\r
## What this handbook is\r
\r
- Nineteen chapters, in English, inside The Current under **Setup** → **Handbook**, at the foot of the menu on the left. Office accounts see it; teachers do not, because it covers fees and the inner workings.\r
- The search box at the top looks through every chapter. The list under a chapter's title jumps to its parts. **Print this chapter** prints what you are reading; **The whole handbook** at the bottom of the chapter list prints everything.\r
- It was written on 15 and 16 October 2026 from the code of the three systems, Claude's notes of every decision since September 2026, and about 600 of Bowen's own instructions to Claude since August 2026. Each chapter shows the date it was last gone through. A date more than a quarter old means the chapter may have drifted; [Keeping this handbook up to date](#/handbook/updating) says what to do about that.\r
- Where a step needs the computer rather than the browser, the chapter gives the sentence to say to Claude in a box that starts **Ask Claude:**. Copy it as it is. [Working with Claude](#/handbook/claude) explains why that works and where it stops.\r
\r
## How to read it\r
\r
1. **Today:** this chapter, then [The Current, tab by tab](#/handbook/the-current), [Working with Claude](#/handbook/claude) and [Rules and wording](#/handbook/rules).\r
2. **This week:** the chapter for each job as it comes up. Invoices are in [Fees, invoices and receipts](#/handbook/fees); a new family is in [Students, families and enrollment](#/handbook/students); the morning email digest is in [The inbox and the triage](#/handbook/inbox).\r
3. **Keep open:** [Known problems and open items](#/handbook/open). It is the honest list of what is fragile and what Bowen left unfinished, and it is the chapter most likely to need your decisions.\r
4. **When a word is new:** [Glossary and who is who](#/handbook/glossary).\r
\r
## The five rules that matter most\r
\r
Every rule Bowen set is in [Rules and wording](#/handbook/rules). These five are the ones that cause real harm when broken.\r
\r
1. **Palm River Academy is a language center, never a school.** Not on an invoice, a report, the website, a Facebook post or an email. The legal name is Palm River Academy English Center. In Vietnamese the center is "trung tâm" and the children are "học viên". The reason is legal: PRA is not licensed as a school, and the word in writing is a liability. <!-- allow -->\r
2. **Claude drafts, people send.** No email to a parent, an applicant or a vendor ever leaves without a person pressing Send. The Current saves invoice emails as Gmail drafts; the triage saves reply drafts and sends only to four staff addresses. Facebook posts are prepared by Claude and published by a person.\r
3. **Passwords and keys are typed by you, never by Claude, and never written down in the code or in this handbook.** The database's secret key, the stock password for new accounts, the Google sign-ins: you type them when asked. Claude stops and waits.\r
4. **Nothing in the database changes until you run the file yourself.** Claude writes a file; you paste it into Supabase's SQL Editor and press Run. The usual loop for any change is: the database file (you) → deploy (Claude, without asking) → commit to the code's history (on your word). [Behind the scenes](#/handbook/behind) has the steps.\r
5. **Children's data stays private.** Names, birthdays, addresses, parents' contacts and photos live in the database behind a sign-in, never in the public code, on the website or in this handbook. A child's photo reaches the website or Facebook only after a person has checked the no-photo list; Claude never signs that off.\r
\r
Two more that are not about harm but about the look of the place: progress reports are always one A4 page and their text limits are never lowered, and everything written for parents is plain and said once, with no AI flourish.\r
\r
## The three systems\r
\r
| System | Address | What it does | Who uses it | Where the code lives | Chapter |\r
|---|---|---|---|---|---|\r
| **The Current** | https://current.pra.edu.vn | Students, families, attendance, invoices and receipts, progress reports, leads and enrollment forms, the To-Do list, photos, assessments, the newsletter, this handbook | Office staff and teachers, each with a role | The \`admin\` folder on the admin's laptop; GitHub BowenPRA/admin; the database at Supabase | [The Current, tab by tab](#/handbook/the-current) |\r
| **The website** | https://pra.edu.vn and https://pra.edu.vn/vi/ | What prospective families see: programs, fees, staff, events, the Student Blog, the contact and enrollment forms, which save into The Current | Office staff through Claude | The \`pra-website\` folder; GitHub BowenPRA/website; GitHub Pages builds it on every push | [The website](#/handbook/website) |\r
| **The inbox and the triage** | admin@palmriveracademy.edu.vn | The shared inbox, sorted every weekday by Claude routines in the cloud: labels, reply drafts, forwards to the right person, digests, leads and tasks into The Current | Yvonne, Seth, Hien and the admin read the results | The \`pra-triage\` folder; GitHub BowenPRA/triage; the routines in the admin's Claude account | [The inbox and the triage](#/handbook/inbox) |\r
\r
Around them sit Google Workspace (every account, the parent mailing groups, the shared drives), described in [Google Workspace and domains](#/handbook/google), and Claude itself, described in [Working with Claude](#/handbook/claude). Nothing here runs on paid API usage: all of it runs on one Claude Pro plan.\r
\r
## The people\r
\r
| Who | Role at PRA | In this handbook |\r
|---|---|---|\r
| **Bowen** | Admin until the handover; built all three systems with Claude | Super Admin in The Current; the person whose rules fill [Rules and wording](#/handbook/rules) |\r
| **Seth** | Head of Academy | Head Teacher role: everything in The Current; receives every forward and digest from the triage; reviews and publishes reports |\r
| **Yvonne** | Parent communication and admissions | Admin role; owns leads, enquiries, enrollment, schedules and absences in the inbox |\r
| **Hien** | Property Manager (Operations Manager on the website) | Admin role; owns fees, bills, utilities, insurance and facilities in the inbox |\r
| **Nga** | Accountant | Admin role since 8 October 2026 |\r
| **Duyen** | Office | Admin role; one report area |\r
| **The teachers** | David, Kiu, Solo, Caleb, Thanh N, Tham N, Thắm V; also Mr. Chiến and Thoa | Teacher role: their own learning areas and homeroom parts of reports, attendance for their year groups. Mr. Chiến and Thoa appear on reports or the website but have no login. |\r
| **Ms. Xuan** | Owner | No account in The Current; a separate guide was written for her in September 2026 |\r
\r
Only confirmed email addresses are written out in [Glossary and who is who](#/handbook/glossary).\r
\r
## What you need on day one\r
\r
- **Your own account in The Current** as Super Admin, on a pra.edu.vn address. Bowen makes it before the handover with the account script (it needs the database's secret key, which he types). Do not share his login.\r
- **The admin@palmriveracademy.edu.vn mailbox.** It is more than an inbox: it is the Google Workspace super admin, the email the Supabase database account is under, the account the Gmail connector and the triage work through, and the sign-in for GAM. Change its password at the handover and set your own recovery phone and email.\r
- **The laptop, or what is on it.** The three code folders, the \`.env\` files that hold the keys, GAM and its configuration, the photo library, and Claude's memory folder for the Admin Email session folder. [Behind the scenes](#/handbook/behind) lists all of it; a fresh laptop can be set up with Claude's help, but the keys have to be carried over by a person.\r
- **The GitHub account BowenPRA** (with its mirror sbowen209), or your own account added as an owner of the three repositories.\r
- **A Claude Pro plan** with the Claude desktop app, the Admin Email folder open in the Code tab, and the Gmail connector signed in as admin@. The triage routines live in the Claude account that made them, so they are re-created under yours (see the handover list below).\r
- **The rest of the logins** in the table in [Behind the scenes](#/handbook/behind): Netlify, Cloudflare (website visitor numbers), P.A Vietnam (DNS), Wix, the Facebook Page, Google Cloud, Canva, Acellus, Cambridge GO, Twinkl.\r
\r
## Your first week\r
\r
Do each of these once, with the matching chapter open.\r
\r
1. Sign in to The Current, change your password, and read the Home page: today's lessons, the attendance cards, your reports, the To-Do count.\r
2. Watch a teacher take the register on a phone, then open **Attendance** yourself and find the month summary. ([Attendance and the schedule](#/handbook/attendance))\r
3. At 08:00 on a Monday, read the morning digest that reaches Seth, Yvonne and Hien, and the report to the admin. Then open the Triage Log in the triage folder and match them up. ([The inbox and the triage](#/handbook/inbox))\r
4. Open **Invoices**, pick a paid invoice, open its PDF, its payments and its receipt. Then open the **Invoice builder** and walk through the steps without creating anything. ([Fees, invoices and receipts](#/handbook/fees))\r
5. Open **Reports**, open one student's report in the editor, and look at the PDF preview and the red and amber marks. ([Progress reports](#/handbook/reports))\r
6. Open **Leads** and **Enrollments** and follow one family from enquiry to student record. ([Students, families and enrollment](#/handbook/students))\r
7. Run one session with Claude. Open the Admin Email folder in the Code tab and type: "Show me the to-do list and tell me which tasks are for Claude." Read how it answers, then ask it for one small change and watch it deploy. ([Working with Claude](#/handbook/claude))\r
8. Read [Known problems and open items](#/handbook/open) to the end and write down the decisions that are yours.\r
\r
## A normal week\r
\r
- **Every weekday**, the triage runs from 06:00 to 19:30 Vietnam time: an early check, the morning update at 08:00 with digests, hourly sorting, the day recap at 15:00, two evening checks. You read what reaches you, act on it, and reply "done" to what is finished. Leads from the website appear in **Leads**; tasks staff asked for by email appear in **To-Do**.\r
- **Every day**, registers are taken; the Home page shows which are done. Missing marks show on the month summary.\r
- **Fridays at 16:30**, the newsletter and the menu go to parents. The **Newsletter** tab (live since 16 October 2026) builds the issue; [The year at PRA](#/handbook/the-year) has the rhythm.\r
- **After an event**, photos go through the album, the no-photo list and then the Photos tab, Facebook and the website. ([Photos and Facebook](#/handbook/photos))\r
- **Two to three weeks before a quarter ends**, invoices for the next quarter go out as Gmail drafts; the last week of a quarter is report writing; the first week of a new quarter is checking every review score is in, publishing and printing. ([The year at PRA](#/handbook/the-year))\r
\r
## The handover list\r
\r
For Bowen and the new admin to go through together, in this order. Claude does the items marked so, after a yes.\r
\r
1. The new admin's account in The Current as Super Admin, made with the account script. Then the two places in the code that name the admin: the office accounts list in \`src/data/staff.js\` and the fallback Super Admin address in \`src/lib/AuthContext.jsx\`. (Claude)\r
2. The triage: the "report to Bowen" in every run, and the four internal addresses, in the triage folder's \`CLAUDE.md\`, its docs and its skills. (Claude)\r
3. The admin@palmriveracademy.edu.vn mailbox: new password, new recovery phone and email, the new admin as a second Workspace super admin. (A person, in Google Admin.)\r
4. The triage routines re-created under the new admin's Claude account, in the same five slots, and switched off in Bowen's. The log and the code stay where they are. (Claude, with the new admin present; new routines are never made without asking.)\r
5. GitHub: the new admin added as an owner of BowenPRA/admin, BowenPRA/website and BowenPRA/triage, or the account itself handed over. Decide the two money items in [Known problems and open items](#/handbook/open) at the same time: making the admin repository private and paying for Supabase backups.\r
6. Supabase: the account email and the secret key. The key is typed by the admin only, so Bowen hands it over in person or through a password manager, never in a chat or an email.\r
7. The laptop: the three code folders, the \`.env\` files, GAM (\`C:\\GAM7\` and \`C:\\GAMConfig\`), the photo library \`PRA Photos\`, and the Claude memory folder for the Admin Email session folder, which holds every rule and decision Claude remembers. If the laptop changes hands, nothing else is needed. If it does not, Claude can set up a new one; the keys and GAM's sign-in have to be redone by a person. Copy the admin folder's \`.env\` before the first deploy ([Behind the scenes](#/handbook/behind?s=on-a-new-laptop) has the steps): on 19 October 2026 a deploy from a new laptop without it put the live Current in offline mode.\r
8. Netlify, Cloudflare (under admin@palmriveracademy.edu.vn), P.A Vietnam, Wix, the Facebook Page (Bowen is not its manager; find who is), Google Cloud project "PRA Admin", Canva, Acellus, Cambridge GO, Twinkl: each login moved or shared.\r
9. Read this handbook together, chapter by chapter, against the real screens, and set every "Last gone through" date. (Claude updates the chapters as you go.)\r
\r
> **Ask Claude:** "We are doing the handover from Bowen to me. Go through the handover list in the Start here chapter of the handbook with us, one item at a time, and tell us which ones you can do and what you need from us for each."\r
`,_=`This chapter is the calendar of the admin work: the quarters of the 2026-2027 academic year, what happens in each quarter and each week, the events and holidays, the renewals that come round once a year, and the move to a new academic year. Open it at the start of each quarter, before a fee run or a report period, and in May, when the next academic year has to be planned.\r
\r
## The academic year 2026-2027\r
\r
The academic year runs from Tuesday 4 August 2026 to Friday 4 June 2027: 180 class days in four quarters of 45 days each. Year groups follow the English 1 September cut-off, so Year 1 in 2026-2027 is the children born from September 2020 to August 2021. Photos and events are filed by academic year too, starting in August.\r
\r
| Quarter | First day | Last day | Class days |\r
|---|---|---|---|\r
| Quarter 1 | Tuesday 4 August 2026 | Thursday 8 October 2026 | 45 |\r
| Quarter 2 | Thursday 15 October 2026 | Thursday 17 December 2026 | 45 |\r
| Quarter 3 | Tuesday 5 January 2027 | Wednesday 24 March 2027 | 45 |\r
| Quarter 4 | Thursday 25 March 2027 | Friday 4 June 2027 | 45 |\r
\r
> **Careful:** the fee sheet still says that Quarter 4 starts on Monday 29 March 2027. It starts on **Thursday 25 March** (Bowen, 23 December 2026), as on the academic calendar and the website: only that gives its 45 class days, because Friday 26 March is closed. The Current used 29 March until then. Ask Seth or Hien to correct the fee sheet. A smaller one of the same kind: the calendar PDF colours Monday 4 January as Quarter 3, while The Current and the website both start Quarter 3 on Tuesday 5 January.\r
\r
### Days PRA is closed\r
\r
| Dates | What |\r
|---|---|\r
| Monday 31 August to Wednesday 2 September 2026 | Independence Day holiday |\r
| Friday 9 to Wednesday 14 October 2026 | Fall break, between Quarter 1 and Quarter 2 |\r
| Tuesday 24 November 2026 | PRA closed (Vietnamese Culture Day) |\r
| Friday 18 December 2026 to Monday 4 January 2027 | Winter holiday |\r
| Wednesday 3 to Monday 15 February 2027 | Tết holiday |\r
| Friday 26 March 2027 | PRA closed |\r
| Friday 16 April 2027 | Hùng Kings' Commemoration Day |\r
| Monday 26 to Friday 30 April 2027 | Spring break and Reunification Day |\r
\r
If bad weather closes PRA during the year, the lost days are made up on Friday 29 January, Monday 1 February and Tuesday 2 February 2027.\r
\r
The day itself: drop-off 8:00 to 8:30, classes 8:30 to 15:20, extra-curricular activities (ECAs) 15:30 to 16:10. Partial-day students arrive at 11:35.\r
\r
### Where the dates are kept\r
\r
The same dates live in several places, and they must agree.\r
\r
| Where | What it holds | Who changes it |\r
|---|---|---|\r
| The Current's code, \`src/lib/fees.js\` | The quarters' real first and last days, the class days per month, the payment deadlines. Attendance, "this quarter", expected end dates and the reduced Quarter 4 all read these. | Claude, then a deploy |\r
| [Settings](#/settings), the **Fee schedule** and **Calendar** cards | The saved copy that invoices use: amounts, deadlines, class days per month and per quarter, the quarter ranges printed on invoices | Any office account |\r
| [Report settings](#/reports/settings) | The academic year and the four report periods | The head |\r
| The website, \`src/_data/calendar.json\` | The calendar on the schedule page, in two parts (a month list and month grids) that must be changed together | Claude, then a push |\r
| The website's tuition page | The payment dates and the quarterly prices | Claude, then a push |\r
\r
## The rhythm of a quarter\r
\r
Every quarter has the same shape. Fees for the next quarter are announced near the end. Progress reports are written in the last week and the break. The first week of the next quarter closes both off.\r
\r
### Fees\r
\r
| Payment for 2026-2027 | Deadline |\r
|---|---|\r
| Full year, early bird | 20 May 2026 |\r
| Full year, standard | 30 June 2026 |\r
| Quarter 1 | 28 July 2026 |\r
| Quarter 2 | Thursday 8 October 2026 |\r
| Quarter 3 | Thursday 17 December 2026 |\r
| Quarter 4 | Monday 22 March 2027 |\r
\r
- The announcement of the next quarter's fees goes out about two to three weeks before the current quarter ends, and is due on the current quarter's last day. The Quarter 2 announcements were sent from 21 September to 2 October 2026, due 8 October. Expect the Quarter 3 run in late November (due 17 December) and the Quarter 4 run in early March.\r
- Quarter 4 is the exception: it is due Monday 22 March 2027, two days before Quarter 3 ends. The Current, the website's tuition page and its calendar all say 22 March.\r
- Each announcement is an invoice made in [Invoices](#/invoices). The Current saves it as a Gmail draft in admin@ with the PDF attached; a person reads it and presses Send. The default email text was rewritten on 8 October 2026 from the 16 announcements the office actually sent. [Fees, invoices and receipts](#/handbook/fees) has the steps.\r
- After the deadline, each payment is recorded on its invoice, which gives it a Phiếu thu (receipt) number. **Invoices** → **Print summary** shows what has been received, what is still owed and how late.\r
\r
### Progress reports\r
\r
One progress report per student per quarter. Quarter 1 of 2026-2027 went like this:\r
\r
| Date | What happened |\r
|---|---|\r
| Thursday 24 September 2026 | Teachers were emailed the link to The Current and told comments were open |\r
| Thursday 1 October | Seth's guidelines to teachers |\r
| Thursday 8 October | Quarter 1 ended |\r
| 9 to 14 October | The break; reports written |\r
| Friday 16 October | Reports due |\r
\r
- The head makes the reports with **Create reports** in [Reports](#/reports): the period, the template, the year groups.\r
- Teachers write their own learning areas and homeroom parts. A course description is written once per year group and learning area each quarter. A comment shorter than its minimum counts as not written and stays on the teacher's list.\r
- The Reports page and Home pick the quarter from today's date. During the break they stay on the quarter that has ended. From the first day of the new quarter they show the new one, so a report still being finished then is found by pressing the old quarter's button.\r
- Reports set to English and Vietnamese are translated through **Translate**: a file is downloaded, filled in by Claude in the desktop app, and uploaded again. [Progress reports](#/handbook/reports) has the details.\r
\r
### Class references and publishing\r
\r
1. Check that every review score of the year group is in before printing. The class reference printed beside each student's score is the average of all the scores entered so far, worked out when the report is printed, so a missing score changes it. Nothing needs pressing (the **Class references** button was removed on 24 October 2026).\r
2. A teacher sets a finished report to **Ready to review**. The head reads it and publishes it. Only the head can publish, and once a report is published only the head can change it.\r
3. **Print all** on the year group's card makes one PDF of the year group in English; **Tiếng Việt** makes the Vietnamese pages of the reports set to both languages.\r
4. The super admin runs **Export to a folder** in [Settings](#/settings) (in Chrome or Edge). The published reports land in the Drive-synced folder under \`Reports/2026-2027/Quarter 1/\` and then the year group.\r
\r
### The first week of a quarter\r
\r
1. **Payments.** Record the payments that came in for the fees due on the last day of the quarter that has ended, and print **Invoices** → **Print summary** to see who still owes.\r
2. **Reports.** Finish, publish and export the old quarter's reports (pick its button on the Reports page).\r
3. **Leavers and starters.** A student's status never changes by itself. In the last week of a quarter, Home and [Students](#/students) show who finishes that quarter; once their expected end date has passed, their row on the Students list carries an "ended on" chip. Set them to Past. Set new students who have started from Pending to Enrolled, and look at their new-student checklist.\r
4. **Parent mailing lists.** After the student records are right, sync the parent Google Groups from The Current (a dry run first; see [Google Workspace and domains](#/handbook/google)).\r
5. **Website notices.** Remove the home noticeboard cards whose dates have passed; they do not expire by themselves. The reel notices do.\r
6. **Assessments.** Add the quarter's assessment papers and PRA progress reviews to the Assessments tab (see [Assessments library](#/handbook/assessments)).\r
7. **This handbook.** Go through it, as [Keeping this handbook up to date](#/handbook/updating) asks at the start of each quarter.\r
\r
> **Ask Claude:** "It is the first week of Quarter 3. Do a dry run of the parent mailing group sync from The Current and show me what would change, then list the website notices whose dates have passed."\r
\r
## The week\r
\r
### Every class day\r
\r
- Each class's register is taken in [Attendance](#/attendance), on a phone or a computer. Teachers see only their own year groups; office accounts see every class. Home shows which classes are still to register. [Attendance and the schedule](#/handbook/attendance) has the details.\r
- The admin@ inbox is read by the triage (below). Replies to families are drafts until a person sends them.\r
\r
### The triage, Monday to Friday\r
\r
The triage is Claude sorting the admin@ inbox on a timetable, Vietnam time. Nothing runs at the weekend; Monday's first runs cover Saturday and Sunday.\r
\r
| Time | Run | Who hears from it |\r
|---|---|---|\r
| 06:00 | Early check | Seth, only about something that cannot wait until 08:00 |\r
| 08:00 | Morning update, the full run | Yvonne, Hien and Seth each get a digest when something is new or due, and always on Mondays; the admin (Bowen today) gets a report on Mondays and when needed |\r
| Every hour, 08:30 to 16:30 | Sorting of new mail | The owner of each item, with Seth in copy |\r
| 15:00 | Day recap | Seth, with the admin in copy, when something changed that day |\r
| 18:30 and 19:30 | Evening checks | Seth, only about something that cannot wait until morning |\r
\r
- On closed days new mail is still forwarded, but digests come on Mondays only.\r
- Finished with something in a digest? Reply with the name and "done", and it does not come back.\r
- When a morning report comes, answer what it lists under "Needs you".\r
- When the Claude allowance runs out, a run is refused rather than billed, and nothing tells you. That happened on the morning of 15 October 2026, when the 06:00 and 08:00 runs did not run. The morning update then has to be run by hand. [The inbox and the triage](#/handbook/inbox) has the rest.\r
\r
> **Ask Claude:** "Our triage did not run this morning. Run the morning update now from the triage folder and give me the report here."\r
\r
### Fridays at 16:30\r
\r
- Two newsletters go out from admin@ by BCC: The Palm River Post to parents_all@ and allstaff@, and the Early Years newsletter to parents_ey@ and allstaff@. The weekly menu goes to parents_menu@ and allstaff@ at the same time: the office attaches the kitchen's PDF under **Outreach** → **Weekly menu** ([Weekly menu](#/menu)), asks Claude to read it, checks it and schedules it (since 24 December 2026).\r
- Since 16 October 2026 the newsletters are written in The Current under **Outreach** → **Newsletter** ([Newsletter](#/newsletter)), in the format of Seth's Google Doc. **Publish** makes the website pages, two PDFs and a Gmail draft; a person sends the draft. Until a build step that Bowen still has to set up is in place, the website shows a published issue after its nightly rebuild (02:30) or the next push (as built on 16 October 2026).\r
- The parents_menu@ list follows the "Meals at PRA" answers on the student records. It is not synced until the office has answered for every current student.\r
\r
### The To-Do list\r
\r
- Each weekday the morning update reads the comments staff wrote on [To-Do](#/todo) tasks (since 5 October 2026), closes tasks that the mail shows are done, and lists in the admin's report the tasks waiting for a session with Claude.\r
- Once a week, or when the list grows, open a session and work through Claude's tasks. [The To-Do tab](#/handbook/todo) has the details.\r
\r
> **Ask Claude:** "Read the to-do list."\r
\r
### Now and then\r
\r
- An inbox clean-up, only in a session with Claude, which lists what it would archive and waits for your yes ([The inbox and the triage](#/handbook/inbox)).\r
- Website changes as they come: a notice, a date, a photo ([The website](#/handbook/website)).\r
- After any change to The Current: the database file (you), the deploy (Claude), the commit (on your word) ([Behind the scenes](#/handbook/behind)).\r
\r
## Events in the year\r
\r
The website's [events page](https://pra.edu.vn/events/) shows only the current academic year, newest first; each past year moves to its own page by itself. Only some events get a full page of their own, and only when the admin asks (Mid-Autumn 2026 and the Quarter 1 Showcase so far).\r
\r
| When | Event | Notes |\r
|---|---|---|\r
| Tuesday 4 August 2026 | First day of the academic year | |\r
| August, date to be filled in | Welcome Back | Held in August in past years |\r
| Friday 25 September 2026, afternoon | Mid-Autumn Festival | Lanterns made by Year 7, a silent auction, student booths, a lion dance. Profits went back to the students, with 15% to the charity Da Nang Go. The website's card says 2:30pm on Bowen's instruction, although the flyer said 14h00 to 16h00. Event page at https://pra.edu.vn/events/mid-autumn-2026/ |\r
| Thursday 15 October 2026, afternoon | Quarter 1 Showcase | The first day of Quarter 2. Each class showed families what it had learned. Event page at https://pra.edu.vn/events/q1-showcase-2026/ |\r
| Friday 30 October 2026 | Halloween, for students | From the Quarter 2 Week 1 newsletter |\r
| Tuesday 24 November 2026 | Vietnamese Culture Day | No classes |\r
| Thursday 26 November 2026 | Thanksgiving lunch, families invited | A card on the website's home page links to the newsletter; remove it after 26 November. In 2025 it was 27 November. |\r
| Thursday 17 December 2026 | Quarter 2 Showcase | The last day of Quarter 2 |\r
| December, date to be filled in | Christmas | Held in past years |\r
| Wednesday 3 to Monday 15 February 2027 | Tết holiday | |\r
| Dates to be filled in | Quarter 3 and Quarter 4 showcases | |\r
| March, date to be filled in | March Mathness | A 2025-2026 event |\r
| Dates to be filled in | Reading Safari, Learning Without Walls, Anti-Bullying Week | 2025-2026 events. Anti-Bullying Week is kept off the website on Bowen's word. |\r
| Dates to be filled in | Trips | A yearly study trip to Australia and trips within Vietnam. The Da Lat trip is planned and budgeted by the students. |\r
| June 2027, date to be filled in | Graduation and the yearbook film | The film is credited to the Yearbook Team. The Vietnamese word for graduation on the website ("Lễ tốt nghiệp") still waits for a staff read. |\r
| Friday 4 June 2027 | Last day of the academic year | |\r
| Not on any calendar | Parent-teacher meetings | No dates for 2026-2027 in any source; to be filled in |\r
\r
After an event, the photos go through the photo library and the Photos tab before anything is public ([Photos and Facebook](#/handbook/photos)), and the event is added to the website's events page once its photos are signed off.\r
\r
## Renewals and dates to watch\r
\r
| Date | What | What to do | Held by |\r
|---|---|---|---|\r
| 14 October each year | Twinkl subscription renews | The exact charge is only in the Twinkl account or on the card statement. The triage turns the renewal notice into a To-Do. | Hien |\r
| From 30 October 2026 | Supabase stops giving new database tables to The Current's roles by itself | Nothing for you: every database file Claude writes now includes the grants (the lines are in \`supabase/README.md\`). If a feature built after this date fails with a permission error, a missing grant is the first thing to check. | Claude writes the file, you run it |\r
| Tuesday 5 January 2027 | Google Groups change: a super admin can no longer post to a group that limits who may post, unless the group allows it | Before then, add admin@palmriveracademy.edu.vn as a Manager of parents_all@, parents_ey@ and parents_menu@, and check allstaff@. The Friday newsletters are posted from admin@ to these groups. The steps were written for Bowen as To-Do #27; whether they were done is not recorded (not checked since 15 October 2026). | admin@ |\r
| From about Friday 22 January 2027 | Wix may charge the renewal of the old website's Premium plan (USD 118.80 a year; it renews on 12 February 2027) | Decide before 22 January whether to keep paying. Read the warning below first. | PRA's Wix account, paid by card |\r
| Sunday 30 May 2027 | palmriveracademy.edu.vn domain, at P.A Vietnam | Renew it. The office address admin@palmriveracademy.edu.vn and the redirect from the old website address both depend on it. P.A Vietnam sends its notices to admin@palmriveracademy.com, which arrives in admin@. | PRA's P.A Vietnam account (who logs in is not recorded) |\r
| Around July 2027 | pra.edu.vn domain, at P.A Vietnam | It was renewed on 15 July 2026, so the next renewal is due around July 2027 (from Claude's notes; not checked since 15 October 2026). The website, The Current's address and every staff email depend on it. | PRA's P.A Vietnam account |\r
| Saturday 29 April 2028 | palmriveracademy.com domain, at Wix | It stays on Wix and is not redirected (Bowen, 6 October 2026). | PRA's Wix account |\r
\r
> **Careful:** the DNS records of palmriveracademy.edu.vn, including the ones that deliver the mail of admin@palmriveracademy.edu.vn (MX, SPF and DMARC), are kept in the Wix account. If Wix is cancelled or lapses before those records move to P.A Vietnam, the office inbox stops receiving mail. Moving them is a job for a session with Claude, with the records checked before and after. Do not cancel Wix until that is done.\r
\r
> **Ask Claude:** "Plan moving the DNS of palmriveracademy.edu.vn from Wix to P.A Vietnam without breaking admin@ mail. Show me the current records first and wait for my yes before anything changes."\r
\r
## The move to a new academic year\r
\r
Nothing about the move to a new academic year is automatic, and it has never been done: The Current was built in September 2026, and about 46 places in 12 of its files named 2026-2027 when they were counted on 29 September 2026. The first move is in summer 2027. The checklist below says where each thing lives and who changes it.\r
\r
> **Rule:** plan the move with Claude in May. The new fee sheet and calendar have to be decided first, and the first invoices of the new year need the new fee schedule while the old year is still running (in 2026 the early-bird deadline was 20 May), so do not leave it to June. Start earlier if the fee sheet is ready earlier.\r
\r
> **Ask Claude:** "Plan the move to the 2027-2028 academic year with me. Here are the new fee sheet and the new calendar. Go through the checklist in the handbook's year chapter, tell me what you will change in the code, what I must do in Settings, in Supabase and in Google, and in what order, and wait for my yes before changing anything."\r
\r
### The checklist\r
\r
1. **Decide the numbers.** The new fee sheet (tuition for each band and plan, meals, transport, admission fee, trial day, deadlines) and the calendar (first and last day, the quarter dates, class days per month, closed days). Seth and Ms. Xuan decide; nothing below can start without them.\r
2. **The Current's code** (Claude, then a deploy). \`src/lib/fees.js\` holds the academic year, the default amounts, the seven deadlines and the calendar: first and last day, class days per month, the four quarters' real dates. The Settings page cannot edit the quarters' real dates or the list of months, so this step comes first. Claude also changes the other places that name 2026-2027: the report periods in \`src/lib/report/defaults.js\`, the default installment plan in the invoice builder, and a few labels that say "2026-27". Give Claude the new amounts at the same time, so the code's defaults are the new fee sheet.\r
3. **[Settings](#/settings) → Fee schedule** (any office account, after the deploy). Press **Reset to defaults**: it brings the new calendar in from the code. It also puts every amount in the form back to the code's defaults, which is why the amounts are done after it, never before. Check the amounts against the fee sheet (or type them), check the class days and the printed quarter ranges in English and Vietnamese on the **Calendar** card, then press **Save**. Nothing is kept until Save.\r
4. **When to press Save.** The academic year saved in step 3 sets the invoice and receipt numbers: 2027-2028 gives PRA-2728-0001 and PT-2728-0001, starting again at 0001. But The Current holds one academic year at a time. After the Save, every new invoice takes the new prefix and the new prices, even one for the old year, and the saved calendar that attendance and "this quarter" read is the new year's. The first invoices of the new year fall due while the old year is still running (the early-bird deadline was 20 May in 2026), so this cannot wait for the summer either. How to bill the new year while the old one finishes has not been worked out: settle it in the May planning session (see [Known problems and open items](#/handbook/open)). An old-year invoice made after the switch can be corrected by hand in the invoice editor, where every amount can be changed.\r
5. **[Report settings](#/reports/settings)** (the head). The academic year and the four periods (label, first day, last day). Check the templates and the signature lines while there.\r
6. **[Schedule](#/schedule) → Edit** (an office account). The new timetable, saved in the database. Claude updates \`src/data/schedule.js\` so that **Built-in schedule** means the new year. Reports take each homeroom teacher's name from the Schedule, so do this before reports are made.\r
7. **[Teachers](#/teachers)** (the head). Each teacher's learning areas and homeroom year groups for the new year. Claude updates \`src/data/staff.js\`, the built-in staff list behind the **Add … from 2026-27 schedule** button. New teacher logins are made on the Teachers page (**Create login**); new office logins go through the staff-accounts script, which you run because it asks for the database's secret key.\r
8. **Students move up a year group** ([Students](#/students)). There is no button. Change each student's year group by hand in the student window (the year group suggested from the birthday helps), or ask Claude for a database update file that moves everyone at once, checked with you first, which you run. Set leavers to Past; never delete them, because deleting a student deletes every attendance mark they had. Look at the **New student** and **Legacy** boxes on every record: last year's new students are not new any more, and who keeps a legacy price is a decision to make again.\r
9. **The reduced Quarter 4.** In 2026-2027 only the students on the enrolled roster when the fee schedule was published pay the reduced Quarter 4. The Current knows that roster only as name fingerprints in \`src/data/rosterIndex.js\`, made by \`scripts/build_roster.py\` from the office's student workbook. Decide whether the rule continues. If it does, Claude rebuilds the fingerprints from the new roster and deploys, and the **Full-price Quarter 4** box is checked on every new or returning student.\r
10. **Attendance** needs nothing. Old marks stay, and the periods on the Summary follow the saved calendar.\r
11. **The website** (Claude, then a push once staff have read the new Vietnamese). The tuition page (prices and payment dates typed into the page and its Vietnamese twin), the calendar (\`src/_data/calendar.json\`, both the month list and the grids), the "Academic year 2026-2027" choice on the enrollment form (\`src/_data/enroll.json\`), the Family Guidebook PDF, the home noticeboard and the reel. The events page moves to the new year by itself.\r
12. **Google accounts** (a session with Claude; see [Google Workspace and domains](#/handbook/google)). Students who move from Year 6 to Year 7, or from Year 8 to Year 9, change unit (Primary to Secondary to Upper Secondary). The one Secondary student with a unit of his own is moved by hand when he changes stage. New regular students from Year 1 up, and Global Program students from Year 4 up, get accounts. The roughly 50 accounts of past students in /Students still wait for a decision (October 2026).\r
13. **Parent mailing lists.** Once the student records are right, sync parents_all@, parents_ey@ and parents_menu@ from The Current: a dry run first, then the real one on your word. Families of leavers drop off.\r
14. **The Assessments catalog.** The list behind [Assessments](#/assessments) is a file in the code (\`public/assessments/catalog.json\`), built on the laptop by \`scripts/assessments/build_catalog.py\`, which also copies the papers to the shared drive. Check it against what each year group will be taught, add new PRA progress reviews as they are written, and deploy.\r
15. **Photos.** Finish any photo event still open in [Photos](#/photos): **Finish event** keeps one version of each photo and frees the storage.\r
16. **This handbook.** This chapter (quarters, deadlines, events, renewals), the figures in [Fees, invoices and receipts](#/handbook/fees), and the examples in the other chapters (invoice numbers such as PRA-2627-0001, dates, folder names with 2026-2027 in them).\r
\r
### Checking the move\r
\r
1. Open **New invoice**, pick one student and a plan, and compare the live total on the right with the new fee sheet. Do not press **Create invoice**.\r
2. Open [Attendance](#/attendance) → **Summary** and check that the new year's quarters are in the list of periods.\r
3. Open [Reports](#/reports) and check that the period buttons show the new year's quarters.\r
4. Open the website's schedule page and tuition page in English and Vietnamese.\r
\r
> **Ask Claude:** "We have moved to the new academic year. Check The Current's code, Settings and Report settings, and the website, for anything that still says 2026-2027, and list it for me before changing anything."\r
`,v=`The Current is PRA's own web app for the office and the teachers: students, attendance, invoices, progress reports, leads, enrollment forms, photos and the task list. This chapter covers signing in, who can see what, and every page in the order the menu lists them. Open it when you are new to the app, when you give someone access, or when someone leaves. Each page has its own chapter for the detail; the links are at the end of each part.\r
\r
## What The Current is\r
\r
The Current runs in a web browser at https://current.pra.edu.vn, on a laptop or a phone (the register and the phone menu are built for thumbs). It is one web page that talks straight to a database run by a company called Supabase. That database is shared with another PRA app, the student Dashboard, which is why every table in it starts with \`adm_\`. PRA has no server of its own apart from one small function that posts photos to Facebook. The page is hosted for free on GitHub Pages; the code is in \`C:/Users/sbowe/admin\` on the laptop that holds the code, and on GitHub as BowenPRA/admin. A change to how the app works is a change to that code followed by a deploy (see [Behind the scenes](#/handbook/behind)). The app replaced the Google Sheets invoices in September 2026, the Inquiries Tracker spreadsheet on 30 September 2026, Jotform for enrollment on 30 September 2026, and the Team To-Do spreadsheet on 1 October 2026.\r
\r
## Signing in\r
\r
- The address is https://current.pra.edu.vn. The old address https://bowenpra.github.io/admin/ forwards there.\r
- Page addresses contain \`#/\`, for example https://current.pra.edu.vn/#/invoices. That is normal. A link such as https://current.pra.edu.vn/#/todo?task=23 opens task 23 on the To-Do page.\r
\r
1. Open https://current.pra.edu.vn.\r
2. Type your PRA email in full (name@pra.edu.vn) and your password.\r
3. Press **Log in**.\r
\r
- Always type the full email. If a short name is typed, the app tries the login pattern of the Dashboard app, which office accounts do not use.\r
- There is no "forgot password" link in the app. When someone forgets their password, Claude gives them a new temporary one with the account script (see "Giving someone access" below).\r
- If you are already signed in, the page goes straight on without asking for your password. Until 2 November 2026 it showed the form anyway to anyone who came in through a saved link or browser suggestion ending in \`#/login\`, so people typed a password they did not need, and teachers who had forgotten theirs looked locked out.\r
\r
### When someone cannot sign in\r
\r
1. Ask them to open https://current.pra.edu.vn on the computer and browser they used before, with nothing typed after \`.vn\`. An earlier sign-in on that browser usually still works, and they can then change their password from the menu.\r
2. If the form appears, ask what the red message says. "Invalid login credentials" means the email or the password is wrong. "Email not confirmed" means the login was made on the Teachers page and never confirmed, because Supabase has **Confirm email** switched on. Both are fixed with a new temporary password from \`--reset\` (see "Giving someone access" below).\r
3. If they have to sign in every morning on one computer, that browser is deleting its own data. In Firefox: Settings → Privacy & Security → turn off **Delete cookies and site data when Firefox is closed**, and do not use a private window.\r
\r
The database backup shows each person's last sign-in and devices, without the secret key. Failed attempts are not in the backup: they are in Supabase under Logs → Auth.\r
\r
> **Ask Claude:** "Someone cannot sign in to The Current. Read the newest database backup and tell me when they last signed in and on which devices."\r
\r
### Your menu and your password\r
\r
Click your name at the foot of the menu on the left (on a phone, open the menu first). A small window shows **Signed in as** with your email, your role and one line on what it allows, **Change password** and **Log out**. **Log out** signs you out of this device only (since 3 November 2026); your phone or other computers stay signed in.\r
\r
1. **Change password** opens a small window.\r
2. Type the new password twice. It needs at least 8 characters, and the two boxes must match.\r
3. Press **Save**. The message "Password changed" confirms it.\r
\r
### English and Vietnamese\r
\r
- The **English | Tiếng Việt** switch at the foot of the menu changes every label on the screen. When the menu is narrow it shows as **EN** or **VI**; click it to change.\r
- Invoices and progress reports have their own language, chosen on each document. The switch does not change them.\r
- Printouts have their own **English / Tiếng Việt** choice in their toolbar.\r
- The handbook is in English whichever way the switch is set.\r
- Many Vietnamese labels were written by Claude and have not all been read by Vietnamese staff. Every label calls students "học viên"; until 20 October 2026 about 40 older ones used the word for "pupil" that PRA avoids.\r
\r
## Roles\r
\r
Every login carries a role. The role decides which pages and buttons the app shows.\r
\r
| Role (as the app names it) | Who has it on 15 October 2026 | What they see and do |\r
|---|---|---|\r
| Super Admin | Bowen | Everything. Only this role sees **Export to a folder** in Settings and may delete enrollment forms and their documents. |\r
| Head Teacher | Seth | Everything an Admin can, plus the Teachers page, Report settings, creating, publishing and translating progress reports. |\r
| Admin (Văn phòng) | Yvonne, Hien, Duyen, Nga (the accountant, added 8 October 2026) | Invoices, students, families, the fee settings, attendance for every year group, Leads, Enrollments, To-Do, Photos, Newsletter, Handbook. Progress reports only for a learning area the Teachers page gives them (Duyen has Technology and Art & Crafts in Year 1). |\r
| Teacher | David, Kiu, Solo, Caleb, Thanh, Tham N, Thắm V | Their own learning areas and homeroom parts of progress reports, attendance for the year groups they teach, Students read-only, Schedule and Assessments read-only, the Newsletter page. No Office pages. |\r
| View only | Anyone who signs in with no role and no Teachers row | Signed in but linked to nothing. If a Teachers row carries their email, the app treats them as a teacher. |\r
| Triage | triage@pra.edu.vn | Not a person. The inbox triage scripts sign in with it to add and update Leads and To-Do tasks and to read the parent lists. The app shows it as view only. |\r
\r
- "Office accounts" in this handbook means Super Admin, Head Teacher and Admin together.\r
- For progress reports, "the head" is Super Admin, Head Teacher, or anyone whose Teachers row has **Head teacher (can edit every report)** ticked.\r
- A teacher's rights come from their row on the Teachers page: the learning areas ticked for each year group (for example English in Year 7) and the homeroom year groups. Attendance follows the same year groups.\r
- Mr. Chiến (Movement, Years 1 to 6) has no login on purpose. His Teachers row says "No login"; progress reports print his name and Mr. Seth gives his levels (Movement has a fixed description and no comments since 22 October 2026).\r
\r
> **Rule:** the database enforces the same rights as the screen. Hiding a button is not the only protection: if an account without the right tries something, the database refuses it and the app shows the error. This is why giving someone a role is done with care, and why the public key built into the page does no harm.\r
\r
> **Careful:** one of Bowen's personal email addresses is written into the code as a stand-by Super Admin for an account that has no role. It should come out before the handover. It is listed in [Known problems and open items](#/handbook/open).\r
\r
## The menu\r
\r
Every page you can open is listed in the menu down the left side of the screen, under a few headings. The page you are on is shaded blue. (Until 20 October 2026 the pages sat in a row of tabs along the top. The groups below date from 25 December 2026: no page changed its name or its address, some moved to another heading.)\r
\r
| Heading | Pages | Who sees it |\r
|---|---|---|\r
| None, at the top | **Home**, **Students**, **Attendance**, **To-Do** | Everyone; To-Do for office accounts only |\r
| **Day to day** | Schedule, Cover, Authorized pickups, ECAs, Birthdays; for teachers also Trial calendar | Everyone; Authorized pickups for office accounts; ECAs for office accounts and for teachers who run an ECA this term |\r
| **Teaching** | Reports, Lessons, Assessments; for teachers also Newsletter | Everyone; Lessons for the people in its pilot |\r
| **Admissions** | Leads, Enrollments, Trial calendar | Office accounts |\r
| **Office** | Invoices, Staff log, Emails | Office accounts |\r
| **Outreach** | Newsletter, Weekly menu, Photos, Website | Office accounts |\r
| **Setup**, at the foot | Settings, Teachers (Super Admin and Head Teacher only), Signatures, Handbook | Office accounts; Signatures for everyone on the Teachers page too |\r
\r
- **Click a heading to fold its pages away**, and again to bring them back. Each computer or phone remembers what you folded. For office accounts Setup starts folded. A folded group still shows the page you are on, and quick find opens any page, folded or not. In the narrow menu, click the line between two groups; three dots mean a folded group.\r
- The box above the pages, **Find a student…**, opens quick find: see [Finding a student quickly](#/handbook/the-current?s=finding-a-student-quickly).\r
- A heading with no page you may open is left out. A teacher sees no Admissions, Office or Outreach, and under Setup only Signatures.\r
- Under the pages come the **English | Tiếng Việt** switch and your name, which opens your own menu.\r
- On a laptop, the small round arrow button on the edge of the menu, beside the logo, makes the menu narrow: icons only, and each page's name shows when you point at its icon. The same button makes it wide again. Each computer remembers the choice. On a screen under 1,100 pixels wide the menu starts narrow.\r
- On a phone or a tablet the menu is hidden. Tap the three lines at the top left to open it. It closes when you pick a page, tap outside it, or press the cross.\r
- On a short screen the menu scrolls, and it scrolls itself to the page you are on. A soft shadow at its foot means there are more pages below.\r
- From 8:00 to 9:00 on a class day, **Attendance** glows amber with "by 8:45" beside it, as a reminder of the morning register. [Attendance and the schedule](#/handbook/attendance?s=taking-the-register) has the detail.\r
- **Unsaved work asks first.** When something you typed is not saved yet and you follow a link, open something with quick find or log out, a question asks whether to leave it behind. This holds for an invoice (a new one too), Settings, the wording under Emails, Schedule, Cover, Report settings and Upper Secondary, and for the newsletter when a save has failed. A window with boxes to fill in (a lead, a family, a teacher, an ECA, a payment, an incident) asks too when you click beside it, press Escape or use the cross; **Cancel** closes it at once. Only the browser's own Back button cannot be stopped; on Upper Secondary it saves the comments.\r
- The browser tab shows the name of the page you are on, for example "Invoices · The Current".\r
- A red band at the top of the page reading "Could not load data." with an error after it means the app could not read the database. Reload the page. If it stays, copy the whole message and give it to Claude.\r
\r
## Finding a student quickly\r
\r
Since 23 December 2026 one box finds any student from any page.\r
\r
1. Click **Find a student…** at the top of the menu, or press **Ctrl K** (Cmd K on a Mac). In the narrow menu it is the magnifying glass; on a phone it is the magnifying glass at the top right.\r
2. Type part of what you know: the full name, the nickname, the legal first name, the student ID ("120" finds S0120), the family's name, or a parent's name, email or phone number. Accents and capitals do not matter: "bong" finds Bống. Names that start with what you typed come first, and enrolled students before pending and past ones.\r
3. Press **Enter** or click the student to open the student window. The arrow keys move up and down the list; **Esc** closes the box.\r
\r
- Each line shows the photo, name, year group, ID and where the student stands: Enrolled, Starts 5 Jan, Trial 5 Jan, Left 17 Dec. When it was not the name that matched, the line says what did, for example "Parent: ...".\r
- Beside the list (on a phone, below it) is what people open next for the marked student: **Open record** and **Progress reports**, which lists that student's reports to open. Office accounts also have **Invoices**, **Enrollment form**, **Copy the parents' emails** and the phone numbers; clicking a number copies it. The **Tab** key goes to these.\r
- The pages of the menu are found by name in English or Vietnamese: "invoice" goes to Invoices.\r
- Office accounts also find leads and enrollment forms that have no student yet. These are read when the box opens; if one cannot be read, the box says so. A parent known only from a lead or a form leads to the student it belongs to.\r
- Before you type, the box lists the last six students opened on this computer.\r
- If a window with typing in it is open, the box asks before leaving it.\r
\r
## The pages\r
\r
### Home\r
\r
- **What it is for:** a first look at the day. It is **Home** at the top of the menu; clicking the logo opens it too.\r
- **Office accounts see**, from the top (laid out again on 23 December 2026):\r
  - A greeting band with today's facts: classes still to register (or "No classes today" and the next class day, at a weekend or when PRA is closed), report parts left this quarter, who is on trial or traveling today, and the ECAs meeting today (or, in the week before a term, the day ECAs start). Click a fact to open its page.\r
  - Four buttons for the pages opened most: Take attendance, New invoice, Students and Progress reports.\r
  - **Waiting for someone**: one line for each thing that needs a person, with its number, and a click opens the place to do it. Enrollment forms to check, invoices past their due date (the line opens them on [Invoices](#/invoices)), trial emails to send, leads to follow up (and how many are new), messages from the website, new students with steps left on their checklist, students with nobody but their parents named to collect them (see [Authorized pickups](#/pickups)), newsletters to approve, To-Do tasks for you, late or to check, lessons (questions for you, ready to check, to build; for the people in the Lessons pilot), and students finishing this quarter. "Emails not going out" shows in red when the admin@ mailer has stopped. A line with nothing waiting is left out. If a list could not be read, the card names it.\r
  - **Today** if you are on the Schedule. With no classes today it is **Next class day**, with that day's lessons.\r
  - **Trial days and new students**, a day at a time. Trials that are over and wait for an answer come first, with **Set to Enrolled** and **Didn't join**. Today and the next day are open; later days are one line each with the names, and a click opens them. Each child has a photo, class, how long the trial is, the time or note, any allergy in red, and **Write the email** once for each family (amber when it is due).\r
  - **Attendance today** with one row per class (Done, In progress, Not taken yet), a click on a class opening its register; it is left out at a weekend or on a closed day; **Your reports**; the Invoiced, Collected and Outstanding totals in VND (void invoices left out); and the most recent invoices.\r
  - The super admin also sees one amber line when a backup failed or is too old (see [Backups](#/handbook/behind?s=backups)).\r
- **Teachers see:** the greeting band (with their own ECA when it meets today), Today's lessons (the next class day's when there are no classes today), Attendance today for their classes, trial days and new students for their classes (the next day is open when it is within a week), Your reports, and **Your classes** (each year group with its learning areas and what each still needs).\r
\r
### Students\r
\r
- **What it is for:** every student record and every family.\r
- **Main things you do:** add a student (**Add student**); open a student by clicking the row and change their details, status, dates or family; mark **Meals** Yes or No on the list; print **Class lists**; under **More**: **Load roster file…**, **Group into families**, **Add family** and **Export student list**; **Copy parent emails** for the rows shown.\r
- Two tabs, **Students** and **Families**. Status buttons: **Enrolled**, **Pending**, **Past**, **All**. Filters for year group, program, without a family, finishing this quarter, new students with steps to finish, and meals not answered.\r
- **Who sees it:** everyone; only office accounts can change anything. Teachers see "View only" at the foot.\r
- Deeper: [Students, families and enrollment](#/handbook/students).\r
\r
### Attendance\r
\r
- **What it is for:** the daily register and the attendance totals.\r
- **Main things you do:** on **Take attendance**, pick the day and a year group and tap **Present**, **Late** or **Absent** for each student, or **Mark everyone else present**; add a note or a trip. On **Summary**, read the totals for a month, a quarter or the year, and print them with **Print summary**.\r
- **Who sees it:** everyone. Office accounts take every year group; a teacher takes the year groups on their Teachers row.\r
- Deeper: [Attendance and the schedule](#/handbook/attendance).\r
\r
### Birthdays\r
\r
- **What it is for:** whose birthday is coming up. It is **Birthdays** in the menu, under **Day to day** ([open it](#/birthdays)).\r
- **Who uses it:** everyone on staff. A homeroom teacher starts on their homeroom class, another teacher on the classes they teach, the office on everyone; the list at the top right changes it.\r
- **Coming up** shows today, the next seven days, the rest of the month and the two months after. The months beside it, each with its number of birthdays, show one whole month, with the ones that have been faded.\r
- Each line says the day, the age the child turns and whether there are classes that day. Click a child to open their record.\r
- Only children who are here that day are listed: enrolled, or pending with a first day by then, and not past their last day. A child with no birthday on file is named at the foot of the page.\r
- **Homeroom teachers** have **Birthdays in (month)** on Home for their class: today's stands out, and in the last ten days of the month the next month follows. A birthday today is also on the greeting band of Home.\r
- Staff birthdays show to office accounts, for people whose birthday is on the staff log (**Office** → **Staff log** → **People**, the pencil, **Birthday**), without an age.\r
\r
### Authorized pickups\r
\r
- **What it is for:** who may collect each enrolled student, and who must not. It is **Authorized pickups** in the menu, under **Day to day** ([open it](#/pickups)).\r
- **Who uses it:** office accounts only, like the emergency contacts.\r
- **Main things you do:** find a child or a person by name, phone or class; **Add person**; change a person with the pencil; press **Family confirmed today** once the family has said the list is complete and right.\r
- A person who must not collect a child is in red at the top of the child's card.\r
- Deeper: [Students, families and enrollment](#/handbook/students), "Who may collect a child".\r
\r
### ECAs\r
\r
- **What it is for:** the after-class activities (3:30 to 4:15 in Quarter 2): each quarter's term, its activities, who is on each list, and a register for each session. Added 21 October 2026, in place of keeping the lists from the Google Form by hand.\r
- **Main things you do:** see which activity runs on which day (each weekday has its own colour) and every week of the term on the term calendar; open an activity's tile; on **Register** pick the session and tap **Present**, **Late** or **Absent**, or **Mark everyone else present**; on **Students** add students, move one to the waiting list or take one off; on **Summary** see each student's sessions; **Print register** for a paper copy. Office accounts also add a term (**New term**), change it (**Edit term**) and add or change activities (**Add activity**, **Edit activity**); teachers cannot.\r
- **Who sees it:** office accounts, and teachers who run an ECA this term. The teacher who runs an activity takes its register and changes its list; other activities are read-only for them.\r
- Deeper: [Attendance and the schedule](#/handbook/attendance?s=ecas).\r
\r
### Incidents\r
\r
**Not switched on yet** (23 December 2026): the page is built but not in the menu. It needs its database file run first.\r
\r
- **What it is for:** injury and incident reports, about students and about staff. Added 3 November 2026 in place of the Word reports in the shared drive.\r
- **Main things you do:** write a report (**New student incident**, or **New staff incident** for office accounts); add the parent contact and the follow-up later; set it to **Closed** when nothing more needs doing; **Print** it on an A4 page in English or Tiếng Việt. Tabs **Students** and **Staff** (office accounts only); filters for status and type.\r
- **Who sees it:** everyone on staff. A teacher sees the student incidents they wrote and the ones about students in their classes. Staff incidents only office accounts write and see. Only office accounts delete.\r
- Deeper: [Students, families and enrollment](#/handbook/students?s=incident-reports).\r
\r
### To-Do\r
\r
- **What it is for:** the shared task list for the team and for Claude. It replaced the "Team To-Do & Issues Tracker" spreadsheet on 1 October 2026.\r
- **Main things you do:** add a task (title, details, who it is for, who asked, due date, priority, up to 10 files); add a note; change the status (To do, Doing, Waiting, To check, Done) with the pill on the row. Tabs: **For me**, **All**, **To check**, **Claude**, **Done**.\r
- Tasks have a number (#23). The inbox triage adds tasks from staff emails through its own account and cannot delete. Seth and Bowen may delete any task; anyone else only a task they added or asked for.\r
- **Who sees it:** office accounts.\r
- Deeper: [The To-Do tab](#/handbook/todo).\r
\r
### Reports\r
\r
Under **Teaching**.\r
\r
- **What it is for:** writing, checking, publishing and printing the quarterly progress reports.\r
- **Main things you do:** pick the quarter and year group; find a student by name; open a report and write your parts (everything saves as you type), with the student's **Previous reports** beside them; see what is still to write; print a whole year group with **Print all** (English) or **Tiếng Việt (n)**. The head also has **Create reports** and, under **More**, **Translate** and **Report settings** (wording, periods, the five levels, learning areas, templates, learner skills, signature lines). The Super Admin also has **Report date** under **More**, which sets one date on every report of the quarter.\r
- **Who sees it:** everyone. What you can change depends on your Teachers row; only the head publishes.\r
- Deeper: [Progress reports](#/handbook/reports).\r
\r
### Schedule\r
\r
Under **Day to day**.\r
\r
- **What it is for:** the 2026-2027 timetable: each class's week with its homeroom teacher and room, each teacher's week, and the duty roster.\r
- **Main things you do:** read it by **Classes**, **Teachers**, **Rooms** or **Duty**; **Print** it; book a room for a date. Office accounts can **Edit** it and **Save**. **Built-in schedule** puts back the timetable that ships with the app.\r
- The Schedule is where progress reports take the homeroom teacher's name from, and where Home takes "Today's lessons".\r
- **Who sees it:** everyone; office accounts edit.\r
- Deeper: [Attendance and the schedule](#/handbook/attendance?s=the-schedule).\r
\r
### Assessments\r
\r
Under **Teaching**.\r
\r
- **What it is for:** a searchable list of the Cambridge and PRA assessment papers for Years 1 to 9 in Maths, Science and English.\r
- **Main things you do:** search; switch between **My classes** and all; filter by class, subject, year and type; open a paper. Every file opens on the PRA shared Google Drive (Program curricula › Assessments Library), so only members of that shared drive can open it. The app holds only the list.\r
- **Who sees it:** everyone.\r
- Deeper: [Assessments library](#/handbook/assessments).\r
\r
### Newsletter\r
\r
Under **Outreach** for office accounts, under **Teaching** for teachers.\r
\r
- **What it is for:** writing the two weekly newsletters, The Palm River Post (to all parents and all staff) and the Early Years newsletter (to Early Years parents and all staff), which go out from admin@ on Fridays at 16:30.\r
- **Main things you do:** **New issue** for a Friday (the page offers the next Friday of a week with classes, so after the winter break it is the first Friday back); write the sections in English, then the Vietnamese; preview it as the website page, the email and the PDF; then **Publish or schedule…**.\r
  - **Schedule…** picks a day and time (it starts at the issue's Friday, 16:30). Seth or Bowen approves it; when one of them schedules it, that is the approval. Ten minutes before the time the page goes on pra.edu.vn, and at the time the mailer in admin@ emails it to the edition's parent group and allstaff@, with both PDFs. While it waits, the issue shows **Waiting for approval** or **Goes Fri …, 16:30**.\r
  - While a schedule waits, the issue cannot be deleted, and **Take off the website** and **Save the email in Gmail** are hidden: the email would go anyway, without its page, photos or PDFs. Press **Cancel the schedule** first (under the **Goes …** button). Taking an issue off the website also breaks the photos and PDF links in emails already sent with it; the confirm box says so.\r
  - **Publish now** works as before: the page goes up at once and the email is saved in admin@'s Gmail Drafts for a person to send.\r
  - **Publish the changes now**, on an issue whose scheduled email has already gone to families, updates the page and the PDFs and saves no Gmail draft, so nobody sends a second email by mistake. The window says so. **Save the email in Gmail** in the same window still makes a draft if you want one.\r
  - Two amber lines can show in the Publish and Schedule windows. Neither stops you. One says how many parts have Vietnamese by Claude that nobody has read. The other shows when the email is over 90 KB: Gmail hides what comes after about 102 KB, which is the end of the Vietnamese half, so shorten a part or take out a few photos.\r
  - While a photo in the issue is still to be checked, the editor shows **The no-photo list**: the students whose enrollment form says photos are for private use only, and the children on such a form that is not linked to a student, by the name on the form, marked **from a form**. A family who said no on paper or by message may not be on it.\r
  - **Send a test…** (beside Publish, at any stage, and on a scheduled issue) emails the issue to staff only: to you, or up to six @pra.edu.vn addresses, with "[Test]" in front of the subject and a yellow box on top with your name and an optional note ("Check the Vietnamese in the Kindergarten section"). It arrives within five minutes. While writing, it is the issue as it is now, with its photos (they show for a week) and no PDFs. Once scheduled, you can choose the scheduled email exactly as it will go, PDFs attached: read that one on your phone before approving. The link to the website page works once the issue is on the website. At most ten tests an hour each. In a test of an issue still being written, a part with no Vietnamese yet shows a short grey note in the Vietnamese half, not the English a second time.\r
  - The email opens with two buttons in its coloured band, **Read it online** (the English page) and **Đọc trên web** (the Vietnamese page). Pages opened from them count under "From email" in the issue's readers.\r
  - A section takes up to four photos, a **Photos** part up to eight. Since 23 December 2026 every photo keeps its own shape on the website page and in the PDF, as it already did in the email: the photos of a row have the same height and nothing is cut off. (Before, the page and the PDF cropped every photo to a wide frame, and tall photos lost heads.) The PDF makes its rows a little lower when that saves a page. In the email, portraits sit with portraits and landscapes with landscapes, so photos can move a little from their order in the issue.\r
  - **Stands beside** (since 23 December 2026): in a section with small headings, such as Nursery and Kindergarten, each photo has a small list under it with those headings. Choose one and the photo stands next to that paragraph on the page, in the PDF and in the email (under it on a phone). **Under the whole section** puts it at the end. If the heading is reworded later, choose it again.\r
  - **The cover:** click the faces on it, so crops keep them. A tall cover is trimmed round that point in the email and the PDF, so a phone shows the first sentence under it; the website shows the whole photo. A photo from an album brings its own point along.\r
  - When you add a photo by hand, **From the Photos tab** opens the album of the issue's own week, and photos the issue shows already are marked **In this issue**.\r
  - On the website page and in the PDF, a section that is one short bullet list shows as a checklist with a tick by each line, and a list of dates shows as calendar leaves. Text written above the list stays above it and text written below stays below, and the date and time line and the button show as on any other section (since 10 December 2026; before, text after the list moved above it and the date line was left out).\r
  - Changes made after scheduling are not in the email. The window says so and offers **Schedule again**. Times are Hội An time, whatever the computer is set to. Publishing by hand stops with a message while a schedule waits, even one made on another computer.\r
- **Ask Claude to check** (office accounts, any time before the issue is scheduled; since 3 December 2026). The window has four ticks, **Check the English**, **Fix the formatting** (since 11 December 2026), **Suggest photos** (since 23 December 2026) and **Write the Vietnamese**, and a box for anything Claude should know. Claude usually starts within a few minutes and takes about ten. You can go on working: what it writes appears by itself, and whoever asked gets an email when it has finished.\r
  - **The Vietnamese:** Claude writes it for every part that has none, or whose English changed since it was translated. Vietnamese a person wrote that still fits is left alone. Each part Claude writes shows **Vietnamese by Claude** until someone presses **Read, it's fine** beside it or edits that Vietnamese. Have a Vietnamese member of staff read it, or send them a test, before it goes out.\r
  - **The English:** Claude never changes its words. Its suggestions sit at the top of each part, as word-by-word changes with a short reason: **Use this** puts the change in, with Claude's Vietnamese for it (Vietnamese someone has corrected since stays); **Keep mine** puts it away. Claude learns from both.\r
  - **Formatting** (since 10 December 2026): Claude also suggests formatting where it helps families read: bullets for a list typed with dashes or line breaks, the one thing families must do (and by when) in bold, every line of a list of dates starting the same way so the page shows calendar leaves, a sentence in bold on its own line that would show as a small heading, and a date and time line filled in from the text when it is empty. A formatting change shows as the text will look; when the words stay the same, it shows **Now** beside **With the change**. Claude leaves formatting that already reads well.\r
  - **Fix the formatting** (the third tick, since 11 December 2026; ticked by itself): Claude makes those formatting changes itself instead of suggesting them, in each part's text and in its Vietnamese, so both look alike. Every word stays exactly as you wrote it: the database compares the words before and after and refuses the change if one differs (a "-" or "•" typed at the start of a line may become a bullet). A change that needs words, such as filling in an empty date line, still comes as a suggestion. Each part it changed shows **Formatting by Claude**: **Undo** puts back what was there (it shows only while nobody has changed that text since), and **Looks fine** puts the mark away. Claude learns from the parts you undo. A text you change while Claude is working keeps your formatting.\r
  - **Suggest photos** (since 23 December 2026; ticked by itself while the issue has no photos). Claude looks at the photos in the [Photos tab](#/photos) from the albums of the two weeks before the issue's Friday, only those checked against the no-photo list and still listed, and reads the issue. It suggests a cover, photos for the sections (each beside the small heading it shows) and one or two sets for the rest of the week. The window says how many checked photos this week has. If this week's are not in the Photos tab yet, or not checked, it says so in amber and the tick is off, because Claude could then only choose from last week's photos, most of which families have seen: add the week's photos and check them first. With no photos at all the tick is grey.\r
    - The suggestions show under the issue as small pictures. **Use these** puts the photos of one place in, **Use all of these** puts them all in, and **Keep mine** puts a suggestion away. Press a picture first to leave that one out. Claude never puts a photo in the issue itself.\r
    - It uses no photo twice, avoids two photos of the same moment, and says which class had no photo. Look through the preview afterwards: move, remove or swap photos as usual. Claude learns from what you used, and from what you chose instead.\r
    - The no-photo list is always a person's check. The database refuses an album photo that is not checked or was taken out of its album, whether Claude suggests it or someone adds it by hand.\r
  - **The panel under the issue** says **Waiting for Claude** (with **Cancel**), then **Claude is checking this issue** (with **Ask again** if a run has not finished after 90 minutes), then what it did: how many suggestions are left, which parts' Vietnamese still need reading, anything **To confirm** (a date the academic calendar does not have, a name spelled two ways), and a subject line if it has a better one.\r
  - Under **English is done**, **Claude** is also a choice for who writes the Vietnamese. No To-Do is made.\r
  - **Early Years: Draft from the teachers' answers** (one more tick, at the top of the same window, on Early Years issues only; ticked by itself while the issue is still mostly empty). Claude reads that week's [Early Years questions](#/newsletter/questions) answers and writes the opening, a section for Nursery and one for Kindergarten (a small heading for each area answered), Cooking (from the one answer Seth writes for both classes) and Family Reminders (from the Reminders and Looking Ahead answers and this week's Post), in the shape of the last published issue. It writes only into empty boxes and new sections: anything already written stays as it is. Tick **Suggest photos** too for photos beside the new sections. An area nobody answered is left out and listed under **To confirm**. Ask after the answers are in, by the end of Thursday.\r
  - It is a Claude routine in the cloud, not a person: see [Behind the scenes](#/handbook/behind?s=the-newsletter-routine).\r
- Seth and Bowen see a line at the top of the Newsletter page, and on their Home page, when an issue is waiting for them. Each also gets a short email asking them to approve it.\r
- The page was added on 16 October 2026 and follows the layout of Seth's Google Doc "Weekly Newsletters 2026-27". Some parts (class corners, dates, reminders) are hidden for now. Since 22 October 2026 publishing starts a website build, and the issue's page is up about two minutes later.\r
- **Early Years questions** (the button at the top of the page; since 22 October 2026). Each week the Nursery and Kindergarten teachers answer a short form about their class, by the end of Thursday (Friday at noon until 13 November 2026), as they did in the "Nursery Qs" and "Kindy Qs" tabs of Seth's Google Doc. The questions are Seth's, grouped by the areas of the Early Years report (Communication & Language, Math Topics, Understanding the World, Applied English, Cooking, Physical Development, Expressive Arts & Design, and Growing Together for the learner skills), plus the week's focus, Looking Ahead and Reminders for the newsletter. The section names are the newsletter's headings, and they present each area as English: Maths is "Numbers & Reasoning" and Kindergarten's science section is "Investigate & Describe" (since 27 October 2026; the Vietnamese names are unchanged).\r
  - Pick the class and the week (each week shows how many sections are answered). Every box saves by itself. A section says who usually answers it (the area's teacher on the Teachers page, or the homeroom teacher) and is marked **Yours** for that teacher, but anyone on staff can write in any box.\r
  - **Cooking is one answer for both classes** (23 December 2026): Mr. Seth writes it once, under Nursery or Kindergarten, and it shows and counts under both. Changing it in either place changes it for both. Until then it counted only where it was written, so the other class looked unfinished.\r
  - **The reminder** (23 December 2026). At 15:00 on Thursday, each person who still has sections with no answer gets one email, in English and Vietnamese, naming those sections, with a link. When Friday has no classes it goes on Wednesday; nothing goes in a break, or once that week's issue is published. If something is still missing at 8:00 the next morning, Seth gets one email saying what and whose. Who answers a section comes from the Teachers page, so keep that right. Switch it off, or change who hears the next morning, under **Office** → **Emails** → **Office alerts**.\r
  - **Copy for the newsletter** copies the class's answers for the week, heading by heading. In an Early Years issue, **Teachers' answers** (beside "English is done") shows the same answers for that issue's week, with a Copy button on each section.\r
  - **By report area** shows one area of one class week by week for the whole quarter, with **Copy all weeks**: read it before writing that area's report comments.\r
  - Nursery and Kindergarten teachers get the page when they open Newsletter, and a line on their Home page saying how much of this week's form is answered. On the office list, the Early Years card for the coming Friday shows the same count.\r
  - The answers for Quarter 2, Weeks 1 and 2 were copied from the Google Doc on 22 October 2026 (supabase/updates-2026-10-22-ey-questions.sql). The questions themselves are in src/lib/newsletter/eyQuestions.js; changing one is a code change.\r
- **Who sees it:** office accounts write and publish. Teachers see the page under Teaching: Nursery and Kindergarten teachers get the Early Years questions there; other teachers are told the office writes the newsletter, with a link to the questions.\r
- There is no chapter for it yet. The website side is in [The website](#/handbook/website).\r
\r
### Invoices\r
\r
Under **Office**.\r
\r
- **What it is for:** making, sending and tracking fee invoices, recording payments, and printing receipts.\r
- **Main things you do:** **New invoice** (the builder); open an invoice to edit it, make a **Gmail draft…**, **Mark as sent**, **Record payment** and **Print receipt**; change a status from the list; tick several and use **Set status…**, **Gmail drafts** or **Delete selected**; **Export Excel**; **Print summary**.\r
- **Who sees it:** office accounts.\r
- Deeper: [Fees, invoices and receipts](#/handbook/fees).\r
\r
### Leads\r
\r
Under **Admissions**.\r
\r
- **What it is for:** every family who has asked about joining, one row per family, from first contact to enrolled or lost. It replaced the Inquiries Tracker spreadsheet on 30 September 2026.\r
- **Main things you do:** read the "From the website" panel at the top and mark messages done (each message shows whether its thank-you and the office alert went; **Emails** on the panel opens the wording and the outbox); change a family's stage; set the next step, who has it and a follow-up date; **Make the student records** when a family agrees; **Archive** families that have gone quiet; **Print summary**; **Add family**.\r
- The daily inbox triage adds and updates rows through its own account.\r
- **Who sees it:** office accounts.\r
- Deeper: [Students, families and enrollment](#/handbook/students?s=leads).\r
\r
### Enrollments\r
\r
Under **Admissions**.\r
\r
- **What it is for:** the enrollment forms parents send from https://pra.edu.vn/admissions/enroll/. Each form arrives by itself and adds the child as a pending student, or links to an existing one.\r
- **Main things you do:** press **Review** on a family: what they wrote stands beside what the records will say, and one button adds the students, saves the changes and marks the forms checked (see [Reviewing the forms of a family](#/handbook/students?s=reviewing-the-forms-of-a-family)). Click a child's name to read the whole form, including the documents and ID details. A family that still needs a student record is first on the page and has a card on the office's Home.\r
- Each form shows at the top whether the family's thank-you and the alert to the office went. **Emails** (top right) holds the wording of the thank-you emails, who gets the alerts, and the outbox: every email The Current has sent or is waiting to send.\r
- **Who sees it:** office accounts. Only the Super Admin can delete a form.\r
- Deeper: [Students, families and enrollment](#/handbook/students?s=enrollment-forms).\r
\r
### Emails\r
\r
Under **Office**. Added on 22 October 2026.\r
\r
- **What it is for:** everything The Current emails by itself from admin@. That is the thank-you to each family who sends a form on pra.edu.vn, the alert to Yvonne and admin@, scheduled newsletters and weekly menus and their tests, the reminder to teachers about the Early Years questions, and the notes to Seth and Bowen.\r
- **Main things you do:** read the **Outbox**, newest first. The filters are To families, Office alerts, Newsletters, Menus and Not sent; you can search an address or subject. Each email has **Open** (the form, the Leads page or the issue it is about), **See** (the email itself) and **Gmail** (the copy in admin@'s Sent). An email that did not go has **Send again**; it asks first when the email may have gone already ("Sending did not finish"). The line at the top says whether the mailer in admin@ is running; it checks in every five minutes. The other tabs hold the wording of the two thank-yous, with a preview, who gets the office alerts, and the switch for the Early Years reminder: change, then **Save the wording**.\r
- **Who sees it:** office accounts.\r
- Deeper: [Students, families and enrollment](#/handbook/students?s=the-emails-after-a-form), and [Behind the scenes](#/handbook/behind?s=the-mailer-in-admin) for the mailer.\r
\r
### Photos\r
\r
Under **Outreach**.\r
\r
- **What it is for:** the curated photos of each event, their captions, the internal notes on the event, and the draft Facebook posts.\r
- **Main things you do:** **Upload event** from the laptop; check each photo against the no-photo list; choose a look and write captions; prepare posts and send them with **Post to Facebook…**; choose photos for the website; **Finish event** when it is done.\r
- **Who sees it:** office accounts.\r
- Deeper: [Photos and Facebook](#/handbook/photos).\r
\r
### Weekly menu\r
\r
Under **Outreach**. Added on 24 December 2026; before that Claude rebuilt the kitchen's menu by hand each Friday.\r
\r
- **What it is for:** the lunch menu that families with meals at PRA get by email, in English and then in Vietnamese. It opens on the next week PRA is open; the arrows go to other weeks. The dates, the quarter and week, and days off on the academic calendar are filled in by themselves.\r
- **Main things you do:**\r
  1. **Attach the menu:** the kitchen's PDF, or a picture of it. You can also drop it on the page.\r
  2. **Ask Claude to read it.** Claude fills in every box in both languages, usually within ten minutes, and emails you when it has finished. Meanwhile the boxes are closed. You can also skip this and type the menu in.\r
  3. Read **To confirm with the kitchen** at the top. These are dishes that differ between the English and the Vietnamese, such as pineapple against chuối. Ask the kitchen, correct the box, then tick the line. Claude never chooses which side is right. **Small fixes Claude made** lists the spelling it corrected.\r
  4. **Preview** shows the email. **Send a test…** sends it to staff, up to six addresses.\r
  5. **Schedule…** sends it at a set time, normally the Friday before at 16:30. Any office account can do this; nobody has to approve it.\r
- **The boxes:** the English is above its Vietnamese, one dish on each line, in the same order. They save by themselves. A red box is empty in one language or both, and the menu cannot be scheduled until it is filled. A yellow box has something to look at. On a day PRA is closed, leave both snacks empty and say why in the lunch box.\r
- **Who gets it:** parents_menu@ and allstaff@, from admin@. The page cannot send it to anyone else. The parents_menu@ list follows the Meals answers on the student records.\r
- **After scheduling** the menu is closed: **Cancel the schedule** opens it again. Once it has been sent, a correction goes from Gmail.\r
- **If it goes wrong:** "Claude could not be started" or nothing after fifteen minutes: press **Cancel**, then ask again or type the menu in. A menu the mailer could not send within twelve hours of its time is not sent late: it shows in red with **Send it again**, and whoever scheduled it gets an email.\r
- **Who sees it:** office accounts and head teachers.\r
- Deeper: [Behind the scenes](#/handbook/behind?s=the-newsletter-routine) for how Claude reads it.\r
\r
### Website\r
\r
Under **Outreach**.\r
\r
- **What it is for:** how many people visit pra.edu.vn, counted by Cloudflare Web Analytics on the website. Added on 24 October 2026; nothing is counted before that day.\r
- **Main things you do:** choose **Last 7 days**, **Last 30 days** or **Last 90 days**. The four numbers at the top are visits, page views, pages per visit and the share read in Vietnamese, with the change on the same number of days before them. Below: visits (or page views) per day, with a table under **Day by day as a table**; the most-read pages (VI marks a Vietnamese page); where visitors came from (Facebook, Google, Zalo, typed in); countries; devices. **Cloudflare** opens Cloudflare's own page for more detail.\r
- **Who sees it:** office accounts.\r
- Deeper: [The website](#/handbook/website?s=visitor-numbers).\r
\r
### Settings\r
\r
Under **Setup**.\r
\r
- **What it is for:** the numbers and names the invoices are built from.\r
- **Main things you do:** **Fee schedule** (every price, the sibling discount, the deadlines); **Academic calendar** (class days per month and per quarter, the printed date ranges, transport months); **Bank account**; **Center details** (the names on invoices, email, address, the legal name and tax code for receipts); **Data export** (**Export Excel**, **Export student list**, **Import roster (Excel)**); **Export to a folder** (Super Admin only); **Save**; **Reset to defaults**.\r
- **Who sees it:** office accounts.\r
\r
> **Careful:** Save writes the whole fee schedule and calendar at once. If two people have Settings open and both save, the second one wins and the first person's changes are gone. Change Settings one person at a time.\r
\r
- Deeper: [Fees, invoices and receipts](#/handbook/fees) and, for the new academic year, [The year at PRA](#/handbook/the-year).\r
\r
### Signatures\r
\r
Under **Setup**. Added on 23 October 2026.\r
\r
- **What it is for:** collecting one signature from each member of staff, so it can go onto documents. Since 23 October 2026 the progress reports print the homeroom teacher's and the Head of Academy's signatures beside their names on the signature lines (see [Progress reports](#/handbook/reports)); invoices and receipts do not print signatures.\r
- **Who is on it:** everyone active on the Teachers page (Mr. Chiến too, though he has no login), the office accounts, and anyone added with **Someone not on the list** (a person who signs PRA papers but has no account). The chip at the top counts how many have signed; **Not signed** lists who is left.\r
- **Signing on the touch-screen laptop:** tap a person's card (or **Sign**). The whole screen becomes a signing pad with their name under the line. They sign with a finger or the pen, then **Save signature**. **Undo** takes back the last stroke, **Clear** starts again. After saving, **Next:** opens the next person who has not signed, so the laptop can be passed round the staff room. Once the pen has touched the pad, touches from a hand resting on the screen are ignored.\r
- **From a photo:** **Upload**, then choose a photo or scan of the signature on plain white paper (JPG or PNG; an iPhone HEIC photo will not open, a screenshot of it will). The page takes out the paper and any shadows and keeps the ink. **Rotate** turns the picture; drag a box round the signature if there is anything else in the picture; the **Ink** slider keeps fainter lines (**Darker**) or drops grey marks (**Lighter**); **Colour** keeps the pen's colour or uses the same dark ink as a signature drawn on screen.\r
- **Sign again** or a new upload replaces the saved signature. The download button saves it as a PNG with a see-through background, for a Word document in the meantime. The bin deletes it.\r
- **Who sees it:** office accounts and head teachers see and change everyone's. A teacher sees only their own card, under **Setup** → **Signatures**, and can sign from their own laptop or phone.\r
- Each signature is kept in the database as a picture cropped to the ink (table adm_signatures); one drawn on screen also keeps its pen strokes, so it can be drawn again at any size or in another colour.\r
\r
### Teachers\r
\r
Under **Setup**.\r
\r
- **What it is for:** who teaches what. Each teacher's row decides which parts of the progress reports they can write and which registers they can take.\r
- **Main things you do:** **Add teacher**; open a row to set the title, name, sign-in email (or "No login"), the **Head** flag, **Active**, the learning areas ticked per year group and the homeroom year groups; make a login for a teacher (see "Giving someone access"). "Who teaches what" lists every year group with enrolled students and flags any learning area with nobody, and any homeroom teacher on the Schedule who cannot yet write the homeroom parts. The buttons **Add n from 2026-27 schedule**, **Add n new classes from the schedule** and **Add n homerooms from the schedule** fill rows from the timetable.\r
- Office accounts are listed separately at the bottom. They are made by the account script, not on this page.\r
- **Who sees it:** Super Admin and Head Teacher.\r
- Deeper: [Progress reports](#/handbook/reports).\r
\r
### Handbook\r
\r
Under **Setup**.\r
\r
- **What it is for:** this handbook. Search, read a chapter, **Print this chapter**, or open **The whole handbook** to print every chapter.\r
- **Who sees it:** office accounts. Teachers do not: it covers fees and the inner workings.\r
- Deeper: [Keeping this handbook up to date](#/handbook/updating).\r
\r
## Printouts\r
\r
Each printout opens with a toolbar (invoices, receipts and progress reports in a new tab, the rest in the same one): **Back**, the period or year group pickers, **English / Tiếng Việt** where it applies, and **Print**. To keep a copy, choose "Save as PDF" in the print dialog.\r
\r
| What prints | Opened from | Who |\r
|---|---|---|\r
| Attendance summary: an overview sheet, then one register per year group with its notes (A4 landscape) | **Attendance** → **Summary** → **Print summary** | Everyone; teachers their own year groups |\r
| ECA register: one A4 page per activity with its students, allergies, a box per week (marks taken so far filled in) and the waiting list | **ECAs** → an activity → **Print register**, or **Print all registers** on the ECAs page | Everyone who can open ECAs |\r
| One incident: Injury report or Incident report, laid out like the old Word form, with its pictures | **Incidents** → an incident → **Print** | Everyone who can open that incident |\r
| Class lists: one A4 page per class with photo, birthday, allergies and health notes, who to call, emergency contacts and pick-up list, with anyone who must not collect the child in red | **Students** → **More** → **Class lists** (teachers: the **Class lists** button) | Everyone; teachers their own classes; emergency contacts and pick-up for office accounts only. Marked confidential |\r
| Fees summary: money received, invoiced, still owed and how late, for a month or the year | **Invoices** → **Print summary** | Office accounts |\r
| Admissions summary: enquiries, stages, sources, tours and calls, enrollment forms, follow-ups due | **Leads** → **Print summary** | Office accounts |\r
| One invoice, full screen | An invoice → **Open PDF** | Office accounts |\r
| A cash receipt (Phiếu thu), English and Vietnamese | An invoice → Payments → **Print receipt** | Office accounts |\r
| One progress report | A report → **PDF** | Everyone who can open that report |\r
| Every report of a year group and quarter, one page per student, one language | **Reports** → **Print all** or **Tiếng Việt (n)** | Everyone who can see that year group |\r
| The timetable | **Schedule** → **Print** | Everyone |\r
\r
## Giving someone access\r
\r
Every staff member also needs a Google account (name@pra.edu.vn) to receive email. That is separate from The Current; see [Google Workspace and domains](#/handbook/google).\r
\r
### A teacher\r
\r
A teacher's login is made on the Teachers page by the Super Admin or the Head Teacher.\r
\r
1. **Setup** → **Teachers** → **Add teacher**. Type the title (Mr., Ms.), the name and their PRA email.\r
2. Tick the learning areas they teach in each year group, and their homeroom year groups. Press **Save teacher**.\r
3. Open their row again. At the bottom, open **Create a login for this teacher**.\r
4. Type a temporary password of at least 6 characters in **Temporary password** and press **Create login**. The message under it says whether the login was made.\r
5. Give the teacher the temporary password in person, not by email. They sign in and change it from the menu under their name.\r
\r
- If the message says an account with this email already exists, the teacher already has a login and signs in with their own password.\r
- If it says no active teacher has this email yet, press **Save teacher** first, then open the row again.\r
- A teacher marked **Head teacher** is refused, because that login could open and change every report. Bowen makes it with the staff accounts script (next section).\r
- What the login may open is decided by its Teachers row, found by the email. If the row is removed or set inactive, the login has no rights. Logins made here since 23 December 2026 carry the role Teacher; older ones carry none and work the same.\r
\r
### An office account\r
\r
Office accounts (Admin, Head Teacher, Super Admin) are made with a script on the laptop that holds the code: \`scripts/create-staff-accounts.mjs\` in \`C:/Users/sbowe/admin\`. The list of office staff and their roles is written inside that script. The script creates any login that is missing with a temporary password, printed once, and sets everyone's role.\r
\r
The script asks for the Supabase **secret** key. You type it yourself; Claude never types or sees it. The key is in Supabase (signed in as admin@palmriveracademy.edu.vn) under Project Settings → API Keys → Secret key. Today it is held by Bowen.\r
\r
1. Ask Claude to add the person to the script's list with their PRA email and role (\`admin\`, \`head\` or \`super_admin\`).\r
2. Claude starts the script with \`--dry-run\` in the Terminal panel. You paste the key and read what would change.\r
3. Claude starts the real run in the Terminal panel. When it asks for the key, paste it there yourself.\r
4. Note the temporary password it prints and give it to the person in person. They change it from their menu.\r
\r
The key shows on screen as you paste it, and the temporary password prints in the same tab. Claude does not read a tab once the key is in it, for the dry run too: read the result yourself and tell Claude what it says. On 20 October 2026 Claude read a dry run's output and the key reached the chat, so the key was due to be replaced (Supabase → Project Settings → API Keys).\r
\r
The shared office inbox admin@palmriveracademy.edu.vn has its own Admin login, named Office, since 20 October 2026.\r
\r
> **Ask Claude:** "Add a new Admin account to The Current for the PRA email I give you. Show me the dry run of the staff account script, then start the real run in my terminal so I can paste the secret key myself."\r
\r
- The same script gives an existing login a new temporary password with \`--reset\` and the person's email. That is the answer to a forgotten password.\r
\r
> **Ask Claude:** "A teacher has forgotten her password for The Current. Run the staff account script with --reset for the email I give you, in my terminal; I will paste the key."\r
\r
- The office account list also exists in a second place in the code, \`src/data/staff.js\`, which decides who can be picked as the owner of a lead. On 15 October 2026 Nga was in the script but not in that file. When you add an office account, ask Claude to add it to both.\r
- On the command line, if Claude is not at hand, in PowerShell (the script then asks for the key):\r
\r
\`\`\`\r
node C:\\Users\\sbowe\\admin\\scripts\\create-staff-accounts.mjs --dry-run\r
\`\`\`\r
\r
### The triage account\r
\r
triage@pra.edu.vn is not a person. The inbox triage scripts sign in with it to read, add and update Leads and To-Do tasks (never delete), add files to tasks, read the website messages and read the parent lists for the Google Groups sync. It is made or renewed by a second script, \`scripts/create-triage-account.mjs\`, which also asks for the secret key and writes a login file that the triage scripts read, kept in the Admin Email folder on the laptop and never in the code. Do not delete it, do not give it a role in the staff script, and do not use it to sign in to the app. See [The inbox and the triage](#/handbook/inbox).\r
\r
## When someone leaves\r
\r
### A student\r
\r
1. Open the student on **Students**.\r
2. In **Enrollment**, set the **Expected end date** to their last day. Once they have gone, set **Status** (at the top of the window) to **Past**.\r
3. Press **Save**.\r
\r
> **Rule:** never delete a student who has attended. Deleting a student deletes every attendance mark and trip they ever had, with no undo. Their progress reports and enrollment form stay, but lose the link to them. Past keeps their history and takes them off the register, the reports and the parent mailing lists.\r
\r
More in [Students, families and enrollment](#/handbook/students).\r
\r
### A teacher\r
\r
1. **Setup** → **Teachers**, open their row, untick **Active** and press **Save**. From that moment they cannot write report parts or take registers. Their name stays on the reports they wrote.\r
2. Remove their login. The app has no button for it: the login is deleted in Supabase under Authentication → Users, signed in as admin@palmriveracademy.edu.vn.\r
3. Their Google account is handled in [Google Workspace and domains](#/handbook/google).\r
\r
> **Ask Claude:** "A teacher has left. Walk me through unticking her Teachers row and deleting her login in Supabase, and check nothing else in The Current still names her as a homeroom teacher."\r
\r
### An office account\r
\r
Ask Claude to take the person out of the staff account script and out of \`src/data/staff.js\`, then delete their login in Supabase under Authentication → Users. Reassign their open tasks on **To-Do** and their leads on **Leads** first, so nothing is left with nobody.\r
\r
## The offline mode band\r
\r
The Current can run without the database, keeping everything in that one browser. It is meant for trying things on the laptop. When it does, a yellow band at the top of the page reads "Offline mode: data is stored in this browser only.", you are signed in as "Offline admin", and your menu has **Preview as (offline only)** to see the app as any teacher.\r
\r
- On your own laptop, while Claude is testing a change, the band is expected. Nothing typed there reaches the real records.\r
- On https://current.pra.edu.vn the band should never appear. If it does, the last deploy was built without the database settings (this happened on 14 September 2026, and on 19 October 2026 after the move to a new laptop). Do not type anything into it: it would be lost. Real records are safe in the database; the page cannot see them. Anything staff typed while the band was showing stays in their own browser only, so ask them to check and enter it again once the real site is back, and to reload the page.\r
\r
> **Ask Claude:** "The live Current shows the yellow Offline mode band. Check the .env file on the laptop and deploy The Current again, then tell me when the live site shows the real data."\r
`,y=`This chapter covers the money side of The Current: the fee schedule for 2026-2027, the rules the app applies when it prices an invoice, how an invoice is made, edited, emailed and paid, and the receipts, proof files and exports that follow. Open it before the invoices for a new quarter, when a family's bill needs something unusual, or when a number on an invoice looks wrong. The calendar of invoice runs is in [The year at PRA](#/handbook/the-year).\r
\r
## Where the numbers live\r
\r
- The live prices are in **Setup** → **Settings** → **Fee schedule**. The invoice builder always reads that saved copy.\r
- The same numbers are also written into the code (\`src/lib/fees.js\`) as defaults. They are used until **Save** is first pressed in Settings, and **Reset to defaults** puts them back into the form.\r
- The prices on the website's fees page are typed separately and must be changed there too (see [The website](#/handbook/website)).\r
- All amounts are in VND. The tables below are the 2026-2027 schedule as the app holds it on 15 October 2026. If Settings shows something different, Settings is what invoices use.\r
\r
## The fee schedule for 2026-2027\r
\r
### Tuition\r
\r
Year 9 is invoiced as Upper Secondary in 2026-2027 (see the next table), so the Year 7-9 band covers Years 7 and 8 this year.\r
\r
| Band | Full year, Early Bird | Full year, Standard | Each of Quarters 1 to 3 | Quarter 4 (reduced) |\r
|---|---|---|---|---|\r
| Nursery | 100,500,000 | 109,000,000 | 33,500,000 | 16,750,000 |\r
| Kindergarten | 132,000,000 | 142,000,000 | 44,000,000 | 22,000,000 |\r
| Year 1-6 | 168,000,000 | 182,000,000 | 56,000,000 | 28,000,000 |\r
| Year 7-9 | 183,000,000 | 197,000,000 | 61,000,000 | 30,500,000 |\r
\r
- A student who pays the full-price Quarter 4 pays the normal quarter price for it (see "Quarter 4" below).\r
- A returning "legacy" student keeps last year's Early Bird price: 150,000,000 for the year, on the Early Bird plan only.\r
\r
### Upper Secondary\r
\r
| Item | Per year | Per quarter |\r
|---|---|---|\r
| Hybrid Pathway | 150,000,000 | 37,500,000 |\r
| Independent Pathway | 80,000,000 | 20,000,000 |\r
| Acellus (online) fee, every Upper Secondary student | 110,000,000 | 27,500,000 |\r
\r
PRA pays the Acellus fee on the family's behalf and the family pays it back in cash. The invoice prints a note saying so.\r
\r
### Meals, transport and one-time fees\r
\r
| Item | Amount | How it is counted |\r
|---|---|---|\r
| Meals, Early Years (Nursery, Kindergarten) | 75,000 a day | Class days in the period |\r
| Meals, Primary and Secondary | 80,000 a day | Class days in the period |\r
| Meals, Vocational Program | 65,000 a day | Class days in the period |\r
| Transport, Hoi An | 2,000,000 a month | Months in the period |\r
| Transport, Vinh Dien | 2,650,000 a month | Months in the period |\r
| Transport, Da Nang | 4,000,000 a month | Months in the period |\r
| New student admission fee | 10,000,000, once | When the student's **New student** box is ticked. None for the Global Program, and it starts unticked on a **Trial day only** invoice |\r
| Trial day | 1,600,000 a day | A plan of its own, or extra days under Other fees |\r
| Staff child: learning materials | 500,000 a month | 3 months by default |\r
| Staff child: development fee | 10,000,000 a year | On every Staff child invoice |\r
| Sibling discount | 5% | See "The sibling discount" below |\r
\r
- Class days come from **Settings** → **Academic calendar**: 180 in the year, 45 in each quarter.\r
- Transport months: 10 for the full year (June has only 4 class days and is not charged), 5 for a semester, 3 for a quarter, and 8 for Quarters 2, 3 and 4 (Quarter 2's 3 plus Semester 2's 5). The number can be changed for each student in the builder.\r
\r
### Weekly plans\r
\r
| Plan | Per week |\r
|---|---|\r
| Global Program, Nursery | 5,000,000 |\r
| Vocational, Years 1-6 | 4,500,000 |\r
| Vocational, Years 7-9 | 4,800,000 |\r
| Summer, Upper Secondary | 4,000,000 |\r
\r
A weekly invoice starts at 4 weeks and has no Acellus row.\r
\r
### Payment deadlines\r
\r
| Plan or period | Deadline |\r
|---|---|\r
| Full year, Early Bird | 20 May 2026 |\r
| Full year, Standard | 30 June 2026 |\r
| Quarter 1 | 28 July 2026 |\r
| Quarter 2 | 8 October 2026 |\r
| Quarter 3 | 17 December 2026 |\r
| Quarter 4 | 22 March 2027 |\r
\r
Semester 2 has no date of its own: an invoice for Quarters 3 and 4 is due with Quarter 3. (A "Semester 2" date of 10 December was in Settings until 23 December 2026, and nothing used it.)\r
\r
The quarters themselves run 4 August to 8 October 2026, 15 October to 17 December 2026, 5 January to 24 March 2027 and 25 March to 4 June 2027.\r
\r
## The rules the app applies\r
\r
The pricing rules are written into the code. The office does not need to remember them, but should know them well enough to spot a wrong invoice.\r
\r
### The sibling discount\r
\r
- 5% off the main tuition of the cheapest child, when two or more children with tuition are on the same invoice. On a weekly invoice that is the child whose weeks cost least. A child billed for Acellus alone counts as one of the two but cannot receive it. With an Upper Secondary child and a Year 3 child it goes to the Upper Secondary child, whose tuition without Acellus is lower (Bowen, 23 December 2026). Discounts added together never pass 100%.\r
- On a tie, the child listed last (the younger) gets it.\r
- A child whose main tuition is free already (an extra discount of 100%, a **Tuition override** of 0, or a weekly rate of 0) does not take it: it goes to the next cheapest child, also when only one child is left who pays (Bowen, 23 December 2026). A child picked under **Discount applies to** still gets it.\r
- It is never applied on the Staff child, Trial day or No tuition plans, and never to the Acellus fee.\r
- In the builder, **Apply sibling discount (5% on the cheaper child)** can be unticked, and **Discount applies to** can point it at a chosen child instead of **Automatic (cheapest)**.\r
- The percentage is in **Settings** → **Fee schedule**; 0 switches it off everywhere.\r
\r
> **Careful:** the discount only works when the siblings are on one invoice. Pick the family, not one child at a time.\r
\r
### The Acellus fee\r
\r
Every Upper Secondary student pays the Acellus (online) fee, and so does every Year 9 student this year. It is ticked by default as **Online fee - Acellus (paid on behalf, cash)**. Discounts never touch it. Both it and **Pathway fee (Hybrid / Independent)** can be unticked for one student on one invoice.\r
\r
### Proration\r
\r
For a student who joins or leaves part-way through a quarter, on a **Pay by quarter** invoice. Tuition is charged in whole weeks: Bowen set this rule on 11 November 2026.\r
\r
1. In **3. Options for each student**, find **Prorated quarters** in the student's box. It is one line until it is needed: press **Set dates or days** to open it. It is already open when the student record has a start date or an expected end date inside a quarter being billed, and it stays open once a date or a number of days is set.\r
2. Pick the **First day** (for a student who is leaving, the **Last day**). When the student record has a start date or an expected end date inside the year, a link under the box fills it in.\r
3. The Current counts the class days from the academic calendar and fills in the quarter. A blue line says what it counted, for example "Quarter 2: 23 of 45 class days charged for tuition (5 weeks, Mon 16 Nov to Thu 17 Dec). Meals: 21 days, the days actually here."\r
4. **Same for all students** copies the dates and the days to the siblings.\r
\r
How the days are counted:\r
\r
- Tuition for the quarter is the quarter price × the class days charged ÷ 45, rounded to the nearest 1,000 VND. The invoice prints a line such as "(Quarter 2: 23 of 45 days)".\r
- Class days are Monday to Friday, less the closed days and the make-up days in the academic calendar.\r
- Tuition counts whole weeks. A first day on a Wednesday is charged from that week's Monday. A last day on a Wednesday is charged to that week's Friday. A first day on a Saturday or Sunday counts from the Monday after.\r
- Meals are not rounded. Meal days count from the first day itself to the last day itself, for the quarters ticked to bill.\r
- Only the quarter the date falls in is prorated. A quarter that ended before the first day keeps its price in the table and is unticked from **Quarters to bill now**. If that leaves nothing ticked, the quarter the student starts in is ticked. A notice at the bottom of the screen says which quarters changed.\r
- A quarter is unticked this way only when nobody on the invoice is here in it. A brother or sister who has been here all year keeps their quarters.\r
- If the prorated quarter is not ticked to bill, the blue line says so and offers a button to tick it.\r
- Transport months do not follow the dates. Change **Months** by hand if the family should pay for fewer.\r
- The number can still be typed by hand: tick the quarter and type the **Class days to charge**. When a date is set and the number was changed, a link under it goes back to the counted days. **Clear the dates** removes both dates and the days they set.\r
- The dates are saved with the invoice, so **Rebuild from options** shows them again. They are not written to the student record.\r
\r
A worked example: a Kindergarten student starts on Wednesday 18 November 2026, in Quarter 2 (15 October to 17 December). Tuition is charged from Monday 16 November, which is 23 class days because 24 November is closed: 44,000,000 × 23 ÷ 45 = 22,489,000. Meals are the 21 days from 18 November: 21 × 75,000 = 1,575,000.\r
\r
The same rules are in the builder, under **How the days are counted** in the Prorated quarters box. The counting is in the code (\`src/lib/invoiceDates.js\`); changing the rule means asking Claude and a deploy.\r
\r
### A student who joins after Quarter 1\r
\r
A student who joins in Quarter 2 can pay for Quarters 2, 3 and 4 on one invoice: choose **Pay by quarter** and the period **Quarters 2, 3 and 4**, which ticks those three quarters.\r
\r
- The invoice still prints every quarter's price, Quarter 1 included, and the **Full Year Tuition** is all four quarters. Only Quarters 2, 3 and 4 are shaded, and the blue **Tuition due in this payment** box under them gives what this invoice asks for. Bowen chose this on 20 October 2026: the shading and the box show what the family pays, so the Quarter 1 price can stay. (That morning, for a few hours, the table left out quarters that ended before the student's start date.)\r
- A new invoice starts on the quarter in progress (in a break, the one about to begin). Until 11 November 2026 it always started on Quarter 1.\r
- If a quarter that is ticked to bill ended before the student's first day, the builder warns. The first day is the **First day** picked under **Prorated quarters**, or else the **Start date** on the student record. A wrong start date is corrected on the student record.\r
- A **Tuition override** is the full-year price, shared over the four quarters in the schedule's proportions.\r
- The newcomer pays the full-price Quarter 4 (see "Quarter 4" below) and, unless they are in the Global Program, the admission fee.\r
- A child who joins part-way through Quarter 2 is charged from the week they join: pick the **First day** under **Prorated quarters** (see "Proration" above).\r
\r
### Quarter 4\r
\r
- Only students on the 2026-2027 roster when the fee schedule was published pay the reduced Quarter 4.\r
- A new or returning student pays a full quarter for Quarter 4. Their record has **Full-price Quarter 4** ticked, and the Students list shows a small **Q4** chip.\r
- The builder shows the choice for each student and it can be changed for one invoice. For a newcomer who was promised the old terms, untick **Full-price Quarter 4** on the invoice (step 3 of the builder); unticking it on the student does nothing for someone not on the 2026-2027 roster.\r
- The app knows the roster only as student IDs and one-way name fingerprints in \`src/data/rosterIndex.js\`; see [Students, families and enrollment](#/handbook/students?s=the-roster-file).\r
\r
### Students with no program\r
\r
A student whose program is **No program** pays no tuition and gets no tuition row. The invoice carries only their meals, transport and other fees. This is how one child of a family is billed for the bus while the others pay tuition. The **No tuition (meals / transport / fees only)** plan does the same for a whole invoice.\r
\r
### Staff children\r
\r
The **Staff child (materials + meals)** plan charges learning materials per month (3 months by default) plus the yearly development fee, with meals as usual.\r
\r
### The order of students and the due date\r
\r
- On every table of an invoice the priciest child comes first. The sibling discount then usually lands on the child at the bottom (not always: an Upper Secondary child's Acellus fee counts for the order but not for the discount, and a free place does not take the discount).\r
- The due date is the plan's deadline (or the deadline of the first quarter or installment being billed). If that date has already passed, the due date becomes one week after the issue date. It prints in a red bar under the total.\r
- The due date can be set by hand in the builder or on the invoice page; **Use the date from the plan** goes back to the automatic one. **In 7 days** and **In 14 days** set it from today, on both pages.\r
- In the builder a line under the date says where it came from: worked out from the payment plan, one week after the issue date because the deadline has passed (it names the deadline), one week after the issue date because the plan has no deadline, or set by hand.\r
- Under every date box on the invoice pages the date is written out with its weekday, for example "Wed 18 Nov 2026". The box itself shows the date the way the browser is set up (month first on some computers), so read the line under it.\r
\r
### The expected end date\r
\r
A student whose expected end date comes before every quarter on an invoice is left off it. The builder says so and they can be put back by hand. Nothing else about the price changes.\r
\r
### Discounts the app does not apply by itself\r
\r
The app knows one sibling percentage and nothing else. Anything else agreed with a family goes in by hand, as an **Extra discount %** (on the main tuition only) or a **Tuition override** (the full-year price in VND; the line under the box gives the price from the fee schedule, which a blank box uses). On 23 September 2026 the website announced a Global Program sibling offer (10% off the first child, 15% off the second, until December 2026) and 35% off Nursery and Kindergarten tuition for the rest of the year; neither is built into the app (not checked since 15 October 2026).\r
\r
## Making an invoice\r
\r
The **Invoice builder** is **Office** → **Invoices** → **New invoice**. The card **This invoice** on the right follows every choice: who is on the invoice, the plan and period, each line as it will print, the deductions, the **Total to pay** and the due date. On a narrow screen the total and the green button stay at the bottom of the screen. The screens were reworked on 11 November 2026 to be easier to read; nothing about the prices changed.\r
\r
1. **1. Choose students.** Pick a family and all its children come along, or tick students one by one. **Include inactive** shows past students; picking one offers to bring them back as Pending, with the year group worked out from the birthday. **Someone not in The Current** adds a person who has no student record at all (see below). Under the list, **On this invoice** names everyone chosen; the × beside a name takes that student off.\r
2. **2. Payment plan and period.** Choose the **Payment plan**: **Full year - Early Bird**, **Full year - Standard**, **Pay by quarter** (tick the **Quarters to bill now**), **Installments (custom %)** (60/40 with due dates by default), **Weekly (Global / Vocational / Summer)**, **Trial day only**, **Staff child (materials + meals)** or **No tuition (meals / transport / fees only)**. Choose the period (Full year, Semester 1 or 2, Quarters 2, 3 and 4, Quarter 1 to 4, or Custom period). Each quarter under **Quarters to bill now** is a box with its dates and its deadline, and the quarter in progress is marked **now** (in a break, the one about to begin is marked **next**). On **Installments**, **Full-year price to split** chooses the price the percentages are taken from, the payment this invoice bills is the one marked **billed now**, and a line under the list says whether the payments add up to 100%. For a **Custom period**, pick the **First day of the period** and the **Last day of the period**: the two descriptions, the meal days and the weeks are filled in from the calendar and can still be changed by hand. On **Pay by quarter** the period and the ticked quarters move together: choosing Semester 2 ticks Quarters 3 and 4, and ticking quarters by hand names the period after them (for example "Quarters 2 and 3"). At the bottom of the card: the **Due date**, the **Invoice language** (English or Vietnamese; it starts as the family's preferred language) and, with two or more children, the sibling discount.\r
3. **3. Options for each student.** One box for each child, with **Remove** at its top right (it takes the child off this invoice only). In it: **Year / level** and **Program** for this invoice, the **Tuition override**, the extra discount, **Full-price Quarter 4**, the Upper Secondary boxes, **Prorated quarters** with the **First day** and **Last day** (press **Set dates or days** to open it), **Meals** (days × rate), **Transport** (months × zone) and **Other fees** (**New student admission fee** and trial days). Meals and transport show what they come to. A weekly invoice has weeks and a rate; a staff child has months of materials.\r
4. **4. Deductions and notes.** **Already paid / deposits** (**Add deduction**, then what was paid and the amount), **Extra notes on the invoice** (**Add note**), and under **On the printed invoice**: **Cash payment only (hide bank details)** and **Show force majeure clause** (on by default).\r
5. Press **Create invoice**. The invoice opens on its own page with its number.\r
\r
- Meals start ticked for every student whose **Meals at PRA** is Yes or not answered, and unticked for No. On **Trial day only** they start unticked for everyone, because a trial day includes its meal.\r
- The admission fee row appears only when the student's **New student** box is ticked. For a Global Program child the fee starts unticked, whatever the box on the record says (22 December 2026). It starts unticked on **Trial day only** too: choosing that plan unticks it, and changing to another plan ticks it again for a new student (23 December 2026). Either way it can be ticked by hand under **Other fees**.\r
- A student comes onto the invoice with their Program worked out from their start and expected end dates (since 11 December 2026): a stay on the roll for under 60% of every quarter it touches is the Global Program, so the tuition heading reads "TUITION FEE FOR GLOBAL PROGRAM" and the student "Year 3 (Global Program)". The student list on the left shows the same. The **Program** picker in step 3 still changes it for this invoice only; the plan (**Weekly** for a Global stay) is still chosen by hand. Invoices made before keep the Program they were made with. How the dates decide: [The student window](#/handbook/students?s=enrollment).\r
- **Someone not in The Current** (under the student list) puts a person with no student record on the invoice: type the name, pick the year and program, and optionally the parent's name and email, then **Add to invoice**. Use it for a family who wants to see the fees before enrolling. Nothing is added to Students, the register or the families. They are priced as a new student (full-price Quarter 4, and the admission fee ticked except for the Global Program or a trial day), which can be changed in step 3. The parent name shows in the invoice list's family column and the email fills the **To** box when the invoice is emailed. If the child enrols later, add them as a student in the usual way; the old invoice does not attach itself to the new record, so make their next invoice from the record. Added 11 November 2026.\r
- The printed invoice is headed "Fees announcement" in English. The line under it is the company's name, "Palm River Company Limited – Hoi An Branch" (Vietnamese "Chi nhánh Công ty TNHH Palm River tại Hội An"), not the center's: Hien asked for this on 5 November 2026. It is **Center name on invoices** in **Setup** → **Settings** and prints on every PDF made from then on, older invoices included. The invoice emails are still signed Palm River Academy English Center.\r
- On a **Pay by quarter** or **Installments** invoice, the last column of the tuition table is **Full Year Tuition** (Vietnamese "Học phí cả năm"): the student's tuition for the whole year. The columns billed now are shaded, and a blue box right under them gives **Tuition due in this payment** ("Học phí cần thanh toán đợt này"), the shaded amounts added up for all the children. Both were added on 20 October 2026. Invoices saved before keep "Total" as the column name until they are rebuilt; the box appears on every PDF made from then on.\r
- Every invoice prints a red refund note under the bank details, or under the totals on a cash-only invoice: any applicable refund can only be made by bank transfer, and money paid through Wise cannot be refunded (Seth, 30 October 2026). It prints on every PDF made from then on, older invoices included, and it cannot be switched off. The wording is in the code (\`REFUND_NOTE\` in \`src/lib/invoicePdfLayout.js\`); changing it means asking Claude and a deploy.\r
\r
## Editing an invoice\r
\r
The invoice page shows the document as tables beside a live A4 preview of the PDF.\r
\r
- In the card **Tables on the invoice** every cell and heading can be changed by hand; tick **Edit column headings** to change the column labels too. A ticked column (**Billing now**) is billed on this invoice. **Add row** and **Add section** add more; deductions and notes can be added; **Show bank details**, **Show QR code** and the force majeure clause can be switched off.\r
- The **Year / level** and **Program** pickers beside each student re-price the tuition table. Numbers typed by hand in that table are replaced. Changing the year here also changes it on the student record.\r
- **Rebuild from options** reopens the builder for the same invoice. The page is titled **Change invoice** with the invoice's number, **Back to the invoice** is above the title, and the green button reads **Save changes**. The builder opens with the invoice's deductions, notes and force majeure switch as they are now, including any added on the invoice page, and Save keeps them, with the bank and QR switches (unless **Cash only** was changed). Save asks first, because it makes the tables again: numbers typed by hand into them are recalculated, and tables and rows added by hand are removed with their amounts, so the total can fall. The question says so (since 23 December 2026). The status follows the payments against the new total: an invoice paid in full and rebuilt to a higher total becomes Partly paid. (Since 3 November 2026. Before then a rebuild dropped deductions and notes added on the invoice page, with no warning.)\r
- **Duplicate** copies the invoice as a new one. The builder says which invoice it is a copy of, and the copy gets its own number when it is saved. What a copy keeps and leaves out is under "Duplicating an invoice" below.\r
- **Internal notes (not printed)** are for the office.\r
- **Save** keeps the changes. **Download PDF** saves the file; **Open PDF** shows it full screen to print.\r
- The link **Invoices** above the invoice's number goes back to the list.\r
\r
### Duplicating an invoice\r
\r
Since 23 December 2026 a copy leaves out what was true of the old invoice only, so a Quarter 2 deduction or admission fee is not repeated in Quarter 3. (Before then only the due date was cleared.)\r
\r
| Left out of the copy | Kept |\r
|---|---|\r
| Deductions | The students, the plan and the period |\r
| Extra notes | Meals, transport and their rates |\r
| The admission fee tick | The **Tuition override** and the extra discount |\r
| Trial days (kept on **Trial day only**) | The sibling discount and full-price Quarter 4 |\r
| The first and last day, and prorated quarters | Cash payment only, the force majeure clause and the language |\r
| Meal days and transport months typed by hand (back to the period's own number) | Weeks and the weekly rate |\r
\r
- A yellow box at the top of the builder lists each thing left out, with its amount. **Put back** beside a line puts that one thing on the copy.\r
- The box also names any agreed price, extra discount or cash-only choice that was kept, so check that it still holds.\r
- The copy starts on the old invoice's period. The box says so ("This copy is still for Quarter 2") until another period is chosen in step 2.\r
- The deductions and notes are read from the old invoice as it is now, including those added on the invoice page. Numbers and rows typed by hand into its tables are not copied, as before.\r
- The due date is worked out again from the plan.\r
\r
### Switching the language\r
\r
The **Invoice language** switch on the invoice page rebuilds the whole document in the other language from the saved builder choices, keeping which quarters are billed, the deductions, the notes and the switches. It asks first: headings and wording are replaced, numbers typed by hand into the tables are recalculated, and tables and rows added by hand are removed with their amounts. An invoice is in one language; a family that needs both gets two.\r
\r
## The invoice list and statuses\r
\r
**Office** → **Invoices** lists every invoice with its number, students, family, period, issue and due dates, total, paid, balance and status. A ✉ after the number means it was marked sent; a pen icon means a Gmail draft exists. The pills at the top filter by status, with counts; **Overdue** shows while an invoice is past its due date, and is what the line on Home opens. The search finds a student by full name or nickname, with or without the accents. The search and the pill stay when you open an invoice and come back. Beside them a line adds up the invoices shown: their total, what is paid and the balance, with void invoices left out. An invoice that is Sent or Partly paid and past its due date has the date in red with the word **overdue**. Dates in the current year are written without the year. A period nobody named shows its dates, here and in the email and receipt the family gets.\r
\r
| Status | Meaning | How it is set |\r
|---|---|---|\r
| Draft | Made, not yet sent to the family | Every new invoice starts here |\r
| Sent | Emailed to the family | **Mark as sent** on the invoice page, or the status picker on the list |\r
| Partly paid | Some money recorded | By itself, when a payment is recorded |\r
| Paid | Fully paid | By itself, when the payments reach the total |\r
| Void | Cancelled; left out of every total | By hand |\r
\r
- On a phone the list is shorter: the student, the number and period, what is still owed and the status. Open the invoice to change it.\r
- The status picker on each row saves at once. If a colleague has changed that invoice since you opened the list, it is shown again as it is now and you are asked to choose again. Ticking rows opens a bar above the table with **Set status…**, **Gmail drafts (n)** and **Delete selected**; **Set status…** changes all of them at once.\r
- **Mark as sent** saves at once with the date and the addresses. Setting an invoice back to Draft clears them.\r
- A status chosen by hand stays as long as nothing is paid; once payments exist, they decide between Partly paid and Paid.\r
- **Delete selected** and the bulk actions act only on the rows the filter shows.\r
\r
> **Rule:** void an invoice that a family has seen; delete only one made by mistake. Deleting an invoice deletes its payments and their proof files with it, with no undo.\r
\r
## Invoice and receipt numbers\r
\r
- Invoices are numbered PRA-2627-0001, PRA-2627-0002 and so on. Receipts are PT-2627-0001 and so on.\r
- The middle part comes from the academic year in **Settings** → **Fee schedule** (2026-2027 gives 2627). When the year changes there, the middle part changes and the count starts again at 0001.\r
- The app takes the highest number so far and adds one. The database refuses a duplicate, and the app then takes the next one.\r
\r
## Emailing an invoice\r
\r
> **Rule:** The Current never sends email. It saves a draft in the admin@palmriveracademy.edu.vn Gmail account with the PDF attached. A person reads it in Gmail and presses Send.\r
\r
1. On the invoice, press **Gmail draft…**.\r
2. Check the window: **Send to** (filled from the family's contacts, else the parents' emails on the students), **CC**, the subject and the text. Change anything.\r
3. Press **Save to Gmail drafts**. The first time in a browser session, Google asks you to sign in as admin@palmriveracademy.edu.vn; allow the pop-up.\r
4. The message "Draft saved in Gmail with the PDF attached" confirms it, and the invoice shows that a draft exists.\r
5. In Gmail, open Drafts as admin@, check it once more and send.\r
6. Back in The Current, press **Mark as sent** on the invoice.\r
\r
- Several invoices at once: tick them on the list and press **Gmail drafts (n)**.\r
- There is no BCC box. In 12 of the 16 announcements sent in September and October 2026 the office copied Hien; add her in Gmail before sending if she should have it.\r
\r
### The default email\r
\r
- The default subject is "Fee announcement for (period), academic year (year) - (students)". The text greets the parents, says the announcement is attached, gives the total, the due date and the bank transfer details, asks for a screenshot of the transfer, and gives the refund note from the invoice. The Vietnamese version says the same. For a **Cash payment only** invoice both versions leave out the bank details and the screenshot (23 December 2026), unless **Show bank details** was switched back on for it on the invoice page.\r
- Once a payment has been recorded, the email gives three amounts in place of the total (23 December 2026): the total, what has been received and the balance to pay ("Tổng cộng", "Đã thanh toán", "Còn lại cần thanh toán"). Before this it asked for the full total again. When nothing is left to pay, it says the invoice has been paid in full and leaves out the due date, the bank details and the screenshot. The attached PDF is the same announcement as before, with the full total. The new Vietnamese lines have not been read by Vietnamese staff (23 December 2026).\r
- It was reworked on 8 October 2026 from the 16 announcements the office actually sent, and has been live since 15 October 2026: no invoice number line and no "any questions" line, because staff deleted them before sending.\r
- Each email can be changed in the draft window and again in Gmail. The default itself is in the code (\`src/lib/invoiceEmail.js\`); changing it means asking Claude and a deploy.\r
- Still open for Bowen's decision: a default copy to Hien, bringing back the invoice number line, an "IMPORTANT:" prefix or the office signature, different opening words per kind of invoice, and a Vietnamese staff read of the default.\r
\r
> **Ask Claude:** "Change the default invoice email in The Current so it ends with the office signature, show me the English and Vietnamese text before you change anything, then deploy."\r
\r
### If Gmail is not connected\r
\r
If the draft window says "Gmail is not connected yet", the button reads **Save PDF and open a Gmail draft** instead. Pressing it saves the PDF to the computer and opens a Gmail message with the text filled in; attach the PDF by hand and save or send it from Gmail.\r
\r
It means the live app was built without the Google connection, or Google no longer accepts it. The connection is a "PRA Admin" project in Google Cloud under admin@palmriveracademy.edu.vn, and its address list must include https://current.pra.edu.vn (drafts broke for a day on 23 September 2026 when the app moved to that address).\r
\r
> **Ask Claude:** "Gmail drafts from The Current say Gmail is not connected. Check the Google client ID in the .env file and the PRA Admin client in Google Cloud, fix what is wrong, and deploy."\r
\r
## Payments and receipts\r
\r
1. On the invoice, in the **Payments** card, press **Record payment**. The card always shows the invoice's total, what is paid and the balance.\r
2. Fill in the amount, **Paid on**, **Method** (**Cash** or **Bank transfer**), **Reference / note**, **Payer**, and the receipt text in English and Vietnamese.\r
3. Add the **Proof of payment** files for a transfer (below).\r
4. Save. The receipt number (PT-2627-…) is given automatically, and the invoice moves to Partly paid or Paid.\r
5. **Print receipt** opens the cash receipt (Phiếu thu): English and Vietnamese on one sheet, with lines for the cashier and the chief accountant. The legal name, tax code and address on it come from **Settings** → **Center details**.\r
\r
### Proof of payment\r
\r
- Screenshots or PDFs of a bank transfer, up to 6 on each payment. Choose files, drop them in, or press Ctrl+V to paste a screenshot.\r
- Pictures are shrunk to a few hundred KB; a PDF can be up to 10 MB.\r
- They are kept in private storage. Only office accounts can open them, through links that last an hour. A paperclip on the payment row opens them later.\r
- Proof is not printed on the receipt. It is deleted with its payment or its invoice.\r
\r
## Exports and the fees summary\r
\r
### Export to a folder\r
\r
**Settings** → **Export to a folder**, Super Admin only, in Chrome or Edge.\r
\r
- It writes every invoice and progress report as a PDF, every proof of payment file, every enrollment form's documents and signature, and the student list and invoice data as Excel files, into a folder on the computer.\r
- Pointed at a folder that Google Drive for desktop keeps in step, it is an off-site copy. Bowen's export folder is \`C:/Users/bowen/Desktop/PRA Admin\`; whether Google Drive for desktop now syncs it has not been checked since 15 October 2026.\r
- The folder is remembered. After the first run only new and changed files are written. **Write every file again** and **Include reports that are not published yet** are options. Void invoices are skipped. It deletes nothing, apart from replacing its own older copy of the same record.\r
- Layout: \`Invoices/2026-2027/\`, \`Invoices/2026-2027/Proof of payment/\`, \`Reports/2026-2027/Quarter 1/Year 3/\`, \`Enrollments/\`, \`Student list.xlsx\`, \`Invoices and payments.xlsx\`.\r
\r
1. **Export to a folder** → choose the folder the first time.\r
2. Press **Export now** and wait for "Export finished."\r
\r
### Excel export\r
\r
- **Invoices** → **Export Excel**, or **Settings** → **Data export** → **Export Excel**: one workbook with four sheets (Invoices, Line items, Payments, Students).\r
- The student workbook is described in [Students, families and enrollment](#/handbook/students).\r
\r
### The printed fees summary\r
\r
**Invoices** → **Print summary** opens a printout for a month or the year: money received, invoiced, still owed as of the end of the month (worked out from the payment dates), what is overdue grouped by how late, and the share collected. It has its own English / Tiếng Việt switch.\r
\r
## Changing the fee schedule\r
\r
A price change that applies from now on is made in the browser:\r
\r
1. **Setup** → **Settings** → **Fee schedule**. Change the amount.\r
2. Press **Save**. New invoices use it at once. Invoices already made keep their numbers.\r
\r
Then make the same change on the website's fees page and in the code's defaults, so **Reset to defaults** does not bring the old price back.\r
\r
> **Ask Claude:** "From Quarter 3 the Vinh Dien transport rate is 2,800,000 a month. Update the default in The Current's fee schedule code, and the website's fees page in both languages if it shows that rate. Show me the changes, then deploy The Current. I will change Settings myself."\r
\r
> **Careful:** Settings saves the whole schedule at once. Two people saving Settings at the same time overwrite each other. Do it alone, and reload the page before you start.\r
\r
## The new academic year\r
\r
The fee schedule, the deadlines, the calendar, the invoice and receipt prefix and the Quarter 4 rule all belong to 2026-2027. Some of them can be changed in Settings; some (the quarters' start and end dates, the first and last class day, the months) are only in the code. The full order of work is in [The year at PRA](#/handbook/the-year).\r
\r
> **Ask Claude:** "We are moving The Current to 2027-2028. Here is the new fee schedule and calendar. Follow the rollover steps in the handbook's year chapter, update the code defaults, deploy, and then walk me through Reset to defaults and Save in Settings before I type the new amounts."\r
\r
## What can go wrong\r
\r
- **An invoice with a wrong number in it.** Fix the cell on the invoice page and Save, or change the option and **Rebuild from options**. Check the live total against the tables in this chapter.\r
- **Siblings billed separately.** No sibling discount. Make one invoice for the family, or use **Discount applies to** on the right one.\r
- **A new student with the reduced Quarter 4.** Check **Full-price Quarter 4** on the student and on the invoice.\r
- **Two people in Settings.** The last Save wins.\r
- **Leaving the invoice page with unsaved changes.** The browser warns only when the tab is closed, not when you move to another page in The Current. Press **Save** before you go. If someone else changed the same invoice since you opened it, **Save** asks before replacing theirs.\r
- **A delete.** Deleting an invoice deletes its payments and proof files; nothing records who deleted what. Prefer Void.\r
- **Gmail drafts stop.** See "If Gmail is not connected" above.\r
- **Receipt numbers.** The database refuses a receipt number that is already taken (live, checked 22 December 2026).\r
\r
The invoice bugs found on 17 September 2026 were fixed on 1 October 2026: an invoice no longer writes an old year group back onto the student, the automatic due date is a full week, cleared dates save, failed saves show an error, "80.000" is read as 80,000, amounts are whole dong, a family pick keeps the per-student options, bulk actions skip hidden rows, the status picker and **Mark as sent** save at once, and a duplicate number is retried. The open items are in [Known problems and open items](#/handbook/open).\r
`,b=`This chapter follows a child from the first enquiry to a complete student record in The Current: the Leads page, the enrollment form, the student statuses and IDs, the fields in the student window that change what the app does, families, the new-student checklist, the roster file and the exports. Open it when a family gets in touch, when an enrollment form arrives, when a student starts or leaves, or when a record looks wrong.\r
\r
## From an enquiry to the first day\r
\r
1. **A family gets in touch.** An email to admin@ is added to [Leads](#/leads) by the inbox triage. The website's contact or Book a tour form adds the family to Leads by itself and leaves the message in the "From the website" panel. A walk-in, a WhatsApp or Zalo message or a Facebook message is added by hand with **Add family**.\r
2. **Reply, tour, trial.** The office replies and moves the family's stage along: Contacted, Tour/call booked, Tour/call done, Trial. A trial day is billed with the **Trial day only** plan (see [Fees, invoices and receipts](#/handbook/fees)). To put the child on the register for their trial days, add them with **Students** → **Trial student** (see [Trial students](#/handbook/students?s=trial-students)).\r
3. **The enrollment form.** The family fills in the form at https://pra.edu.vn/admissions/enroll/ (Vietnamese: https://pra.edu.vn/vi/admissions/enroll/). It arrives on [Enrollments](#/enrollments). For a family already on Leads it waits for the office under **Needs a student record**: press **Review**, which adds the child as a **Pending** student in the lead's family (see "Reviewing the forms of a family", below). The lead keeps its stage. If the family agreed before sending the form, the office can make the records from the lead first with **Make the student records**.\r
4. **Check the record.** The same review puts the names, the dates and the photo right and marks the form checked. Then open the student and work through the **New-student checklist**: ID, year group, start date, family and parent email, the lead link, the admission fee, the first invoice, the form.\r
5. **The steps outside The Current.** The **Supply check** email to the class teachers and Hien, the parent mailing lists, the no-photo list if the family chose private photos, the student's Google account (see [Google Workspace and domains](#/handbook/google)), and a word to the homeroom teacher.\r
6. **The first day.** Set the student's **Status** to **Enrolled**. From that day they are on the register and in the progress reports.\r
\r
## Leads\r
\r
**Admissions** → **Leads** holds every family who has asked about joining, one row per family. It replaced the Inquiries Tracker spreadsheet on 30 September 2026; the old spreadsheet's 88 families were imported the same day.\r
\r
### Where leads come from\r
\r
| Source (as the app names it) | How it gets onto Leads |\r
|---|---|\r
| Email | The inbox triage adds or updates the family from the admin@ inbox each day |\r
| Website form | The contact or Book a tour form on https://pra.edu.vn/contact/ saves it straight in |\r
| Walk-in, WhatsApp / Zalo, Facebook, Other | Added by hand with **Add family** |\r
\r
- A website message from a new email address makes a new lead with stage New. One from an address already on Leads is attached to that family, and the family comes back out of the archive if it was there. The lead itself is left as the office wrote it.\r
- Each website message sends two emails: a thank-you to the family and an alert to Yvonne and admin@ (see [The emails after a form](#/handbook/students?s=the-emails-after-a-form)). The message still waits in the **From the website** panel at the top of Leads until someone marks it done, and the triage lists it in its digests.\r
- The triage signs in with its own account (see [The Current, tab by tab](#/handbook/the-current)). It adds and updates families, never moves a stage backwards and cannot delete.\r
\r
### Stages\r
\r
| Stage | Meaning |\r
|---|---|\r
| New | Enquiry received, no reply sent yet |\r
| Contacted | PRA has replied (information, brochure, fees); waiting on the family or on PRA |\r
| Tour/call booked | A visit or video call is booked; its date goes in Tour / call |\r
| Tour/call done | The visit or call has happened; next is usually a trial day or enrollment |\r
| Trial | Trial day or days booked or under way; the enrollment form may already be in. Booking trial days on the child, or making the student records from the lead, moves an earlier stage here |\r
| Enrolled | The child is Enrolled on Students: the family has agreed to join. Setting the child to Enrolled moves the lead here |\r
| Lost / no reply | Chose elsewhere, or no reply after following up; usually archived |\r
\r
### Working the list\r
\r
- The tiles at the top (**Active families**, **Need a first reply**, **Follow-ups due**, **Tours / calls booked**, **Trial or enrolled**) filter the list when clicked.\r
- Each row has the family and email, the children, the program and timing, first contact and source, the stage (a dropdown that saves at once), the next step with **Who has the next step**, and the **Follow up by** date, red when it has passed.\r
- **Follow-up due** shows only the families whose date has come. **Archive** moves a family off the active list; **Move back to active** brings it back.\r
- If someone else, or the triage, has changed the same box while you had the family open, **Save** shows what it says now and asks before writing over it. The list is read again when you come back to the tab after two minutes.\r
- **More** → **Download as Excel** writes every family, active and archived, on two sheets. **Print summary** prints the admissions summary. **More** → **Import tracker spreadsheet…** was for the old spreadsheet and adds only families not already there.\r
- An office account can be picked as the owner only if it is in the code's office list; on 15 October 2026 Nga was missing from it.\r
\r
### Making the student records from a lead\r
\r
1. Open the family on Leads.\r
2. Press **Make the student records**. Check each child's name, birthday and year group, the family's language and email, and the stage the lead should have afterwards. That starts on **Trial**, or on **Enrolled** when the lead is Enrolled already, because the children are only Pending (23 December 2026).\r
3. Press **Make 1 pending student** (or **Make n pending students**).\r
\r
The children start as Pending, in a family, linked to this lead. A lead marked Trial or Enrolled with no student record shows a warning until the records are made. **Link** joins a lead to a student who already has a record. **Add another child** offers only the children on the lead who have no record yet, in the family the others are in.\r
\r
## Enrollment forms\r
\r
**Admissions** → **Enrollments** lists the forms parents sent from the website. The form replaced Jotform on 30 September 2026. Each one saves straight into The Current; the website has no account and cannot read anything back.\r
\r
### What the form asks\r
\r
Five steps: the student; parents and emergency contacts; education and health; photo consent and pick-up; the admission contract, documents and signature.\r
\r
- **Applying for:** the academic year (for example "Academic Year 26-27").\r
- **Previous schools:** for each one, its name, the language of instruction, the years there and the level reached.\r
- **Documents:** a photo of the child, the child's passport or ID card, a parent's passport or ID card (these three are needed to send), and the last progress report from the student's previous school (optional).\r
- **Photo consent:** "total" (photos may be used on the website and Facebook) or "private" (internal use only).\r
- Every "Yes" to a health or background question and every allergy shows at the top of the child's review. Allergies and "private" photos also show in the list.\r
\r
### What happens when a form arrives\r
\r
- **A family The Current does not know yet** (no student fits, and no family, student or lead has a parent's email): the form adds the child as a Pending student in a new family by itself.\r
- **A family already in The Current** (a lead, a family or a student has a parent's email): the form waits. Nothing is added or changed, and the family is under **Needs a student record**, first on Enrollments and in a card on the office's Home page. This is most families, because the inbox puts every enquiry on Leads. Someone in the office presses **Review**, checks it is that family's child, and saves. Since 6 November 2026 a form sent by anyone on the website can no longer change records that are already there.\r
- **Adding the student** (the last button of the review) attaches the form to a student already on the list only when it is clearly that child: every word of the record's name is on the form, every word of the form's first name is in the record, and exactly one record fits (by birthday, or through the lead). Otherwise it makes a new Pending student: in the lead's family when that is clear, else in the family with the same parent email, else in a new family. It leaves the family's stage on Leads as it was (24 November 2026: a form is not an enrollment; families send it before their trial days). Booking trial days moves the lead to **Trial**, and setting the student to **Enrolled** moves it to **Enrolled** (see [Trial students](#/handbook/students?s=trial-students)).\r
- The family then moves on to **Done**. Inside the form window a label says **Pending student added**, **Already a student** or **No student yet**.\r
- The student's new-student checklist is shown inside the form window too.\r
- **The child's photo:** a student with no photo gets the photo sent with the form by itself, a few seconds after an office account next opens The Current. The review shows it as it will be, with **Frame the photo** to put the face in the middle (see [Photo](#/handbook/students?s=photo)).\r
- The family gets a thank-you email and the office an alert, both within about five minutes (next section).\r
\r
> **Careful:** there is no button to merge two records. If a form made a second record for a child who already had one, copy any missing details into the right record and delete the extra one (it has no attendance yet). Then review the form again: it finds the right record, or asks which child it is.\r
\r
### Reviewing the forms of a family\r
\r
Built on 23 December 2026. Enrollments lists families, brothers and sisters together (same parent email or phone, same family record or same lead), in three groups:\r
\r
| Group | What it means |\r
|---|---|\r
| Needs a student record | The family was already in The Current, so the form waited. Nobody is on the Students list for it yet |\r
| To check | The child has a record; nobody has marked the form checked |\r
| Done | Marked checked. Folded; click the heading to open it. A search looks here too |\r
\r
Each child shows their photo, age, class, first day, and what is left to look at. Click a name to read the whole form. **To check only** hides Done.\r
\r
Press **Review**. One window goes through the family, a tab for each child:\r
\r
1. On the left is what the family wrote, on the right what the record will say. Capitals and spaces in names are put right ("MINJUN BAEK" becomes "Minjun Baek"), the family name is added when the record has only a first name, the nationality is written one way ("israel" becomes "Israeli"), and blanks are filled from the form. Everything on the right can be changed.\r
2. A box in light blue will change the record. Under it, **Now:** shows what is there today and **Keep it** leaves it alone. When the form and the record differ in something the record already has (a start date, a phone number, an allergy), the record is kept and the form's answer is offered under the box.\r
3. **Last day** must be answered for a child who has not started: a date, or **Not known yet**. The two dates decide whether it is a short-term stay (see [Enrollment](#/handbook/students?s=enrollment)), and the window says which. What the family told Leads about their stay is shown beside it. A last day given for one child is offered for brothers and sisters.\r
4. **Add trial days** books them, as in the student window; a lead at an earlier stage moves to Trial.\r
5. On the last child, check the family's name. A name the form made from a child ("MINJUN's family") becomes both parents' full names. A name somebody typed is left alone.\r
6. Press the button at the bottom. It adds the pending students, saves only what changed, names the family, marks the forms checked and opens the next family that is waiting. **Skip for now** goes on without saving.\r
\r
**A record that looks like the same child.** The database joins a form to a record only when the birthday is the same and the names match word for word: "Min-Jun" and "Min Jun" are two names to it, and so are two kinds of apostrophe. When a record looks like the child but would not be joined, a yellow box shows both and nothing is saved until someone chooses:\r
\r
- **Same child: spell the record "…"** gives the record the form's spelling, so the two are joined. The name can still be tidied in the review afterwards.\r
- **A different child: add …** adds a new record.\r
- **Leave this child for later** saves the rest of the family. The form stays under To check or Needs a student record.\r
- With no first button, the birthday differs too: open the record, put it right, and come back.\r
\r
**A form sent again** for the same child is shown as one child, with the newest answers, and a link to each earlier form. The newer form is joined to the record when the review is saved, so its photo and documents show in the student window. A form that could not be joined is never marked checked by the review.\r
\r
**The photo** on the form is saved even when the button is pressed before it has loaded. If it cannot be read, the page says for which child.\r
\r
**Brothers and sisters with different parent emails** can end up in two family records. The page says so after saving: open the child it names and choose the other's family.\r
\r
If something could not be saved, the window stays open and says which child and which step. What worked is kept: press the button again for the rest. If a colleague changed the same record in the meantime, their change stays and the window says so.\r
\r
- **Mark n old forms checked…** (at the top, only when there are some) marks the forms of children who have already started or left. It shows how many and their names first, and changes nothing on their records.\r
- Click a child's name, then **Mark checked only**: puts a form aside without touching a record, for example one sent by mistake.\r
- **Make the student records** on a lead tidies the children's names the same way.\r
\r
### Printing a form or saving it as a PDF\r
\r
Open the form on **Enrollments** (click the child's name) and press **Print / Save PDF** at the bottom of the window. A page opens with the form laid out on A4: the student, parents, emergency contacts, people allowed to pick the child up, education, health, photo consent, the ID details, the parent's signature and the date the form arrived. Built 11 November 2026.\r
\r
- **English / Tiếng Việt** changes the labels. The answers stay as the parent wrote them.\r
- **ID details** is ticked to start with. Untick it for a copy without passport or ID numbers and the list of documents.\r
- **Uploaded pictures** adds the pictures sent with the form (passport, ID card), one to a page, after the form. The child's photo is always at the top of the form. A document sent as a PDF is listed by name only: open it from the form window.\r
- Press **Print / Save PDF** on that page. In the print window choose a printer, or **Save as PDF** to keep a file. The file is named "Enrollment Form – " and the student's name.\r
- The page is for office accounts only, like Enrollments. The printout says "Confidential" at the foot.\r
\r
The same button is in the student window: **Students**, click the student, and in **Documents** the row **Sent from the website** has **Print / Save PDF**. It shows only for a student whose form came through the website; a form kept on Drive is already a file there.\r
\r
To print several students' forms, open and print each one.\r
\r
### The emails after a form\r
\r
Built on 22 October 2026 for Yvonne (To-Do #75). It works once the database file \`updates-2026-10-22-mail.sql\` has run and the mailer is installed in admin@ (see [Behind the scenes](#/handbook/behind?s=the-mailer-in-admin)).\r
\r
When a family sends the enrollment form or the contact / book-a-tour form, The Current writes two emails and the mailer sends them from admin@ within about five minutes:\r
\r
| Email | To | What it says |\r
|---|---|---|\r
| Thank-you | Every parent address on the form | The form or message has arrived, and the office will be in touch. It is in the language the family used first, then the other one. For a tour or call it repeats the day they asked for and says the office will confirm it |\r
| Alert | Yvonne and admin@ | Who sent it, how to reach them, what they asked for, and a link to it in The Current. Health answers and documents stay in The Current |\r
\r
- **The wording.** **Office** → [Emails](#/emails), the tabs **Enrollment thank-you** and **Tour and contact thank-you** (the **Emails** buttons on Enrollments and on the Leads panel open them). One tab for each form, English and Vietnamese, with a preview filled in with a made-up family. Words in braces such as \`{child}\` are filled in for each family; the window lists them. A blank line starts a new paragraph. **Save**, and every form from then on uses it.\r
- **No names in the contact form's thank-you.** It greets "parents" ("ba mẹ" in Vietnamese) and holds nothing the sender typed, because anyone can send that form with somebody else's address (23 December 2026). \`{name}\` in its wording gives those same words. The office alert still shows everything. The enrollment thank-you keeps the parent's and the child's names.\r
- **Switching off.** Untick the box at the top of a form's tab to stop its thank-yous. The office alert still goes. The alerts are switched off, or sent elsewhere, on the **Office alerts** tab.\r
- **Did it go?** Each form and each website message shows a line for its two emails: sent (with a link to it in admin@'s Sent), waiting, or not sent and why. [Emails](#/emails) → **Outbox** lists the latest emails of every kind and says when the mailer last checked in.\r
- **Send again.** An email that failed, or was not sent, has **Send again** in the Outbox. When it says "Sending did not finish" the family may have it already, so **Send again** first asks whether you have looked in admin@'s Sent (23 December 2026). One that was never written has none (thank-yous switched off, no address, or one already sent to that address that day).\r
- **One a day.** An address gets at most one thank-you in 24 hours, so nobody can type a stranger's address into the contact form and flood them. Siblings' enrollment forms sent the same day each get their own. The office alert goes every time, and says when a thank-you was held back.\r
- **Late forms.** A thank-you or an alert more than two days late (the mailer was stopped) is marked "not sent" rather than arriving days after the form.\r
- The Vietnamese wording was written by Claude and has not been read by Vietnamese staff yet. The emails promise no response time; add one in the wording if the office wants to.\r
- Forms imported from Jotform never send anything.\r
\r
### The private part\r
\r
- The section **Documents and ID details: office only** holds the ID numbers, the uploaded documents and the signature. Since 5 October 2026 every office account can open it. Each document link works for an hour; open the form again for a fresh one.\r
- Only the Super Admin can delete a form. Deleting it deletes its ID numbers, documents and signature for good; the student and family stay.\r
- The folder export (Super Admin) also writes each form's documents and signature into the export folder (see [Fees, invoices and receipts](#/handbook/fees)).\r
- The 37 forms sent through Jotform before 30 September 2026 are not in The Current. Bringing them in needs Bowen's Excel export from Jotform, and their files stay on Jotform (not checked since 15 October 2026).\r
\r
## Finding a student\r
\r
Rebuilt on 23 December 2026. **Students** opens on the enrolled students, by class.\r
\r
- **The search box** takes any part of a name, the nickname, the student ID, the family's name, a parent's name, an email or a phone number. Accents and capitals do not matter, and the words can be in any order. It searches everyone: when nobody under the open tab fits, the list says for example "Not among Enrolled: 1 found under Past" and shows them.\r
- **The tabs** are **Enrolled**, **Pending**, **Short-term**, **Past** and **All**, each with its number. **Families**, on the right, lists the families instead.\r
- **Filters** opens the year group, the program, **Trial students**, **Finishing this quarter**, **New students with steps to finish**, **Meals not answered**, **Without a family**, and **Sort by**. A filter that is on shows as a blue chip under the search box; click it to take it off. Clicking a column's heading also sorts.\r
- **Faces** shows everyone's photo with the name under it, class by class. The computer remembers whether you chose **List** or **Faces**.\r
- **A row** has the photo, the name, the nickname and ID, the class, the age, the dates in words ("Until 22 Jan", "Starts 5 Jan", "Trial 5–7 Jan") and the family. Click the row to open the student. Office accounts can click the family to open it, and **3 to finish** to open the steps still to do.\r
- **The fork and knife** at the end of a row (office) opens a small box: meals at PRA, Yes or No; the family the child belongs to; and **Book trial days** for a Pending child with none. An amber dot means nobody has answered about meals.\r
- **More** (office) has **Class lists**, **Copy parent emails** (of the students listed now), **Export student list**, **Documents on Drive**, **Add family**, **Group into families** and **Load roster file**.\r
\r
### Short-term\r
\r
The **Short-term** tab lists everyone on a short stay, in groups by when they come: **Here now**, one group for each first day still to come ("Starting Tuesday 5 January"), **Dates missing**, and those who finished this quarter. Brothers and sisters are next to each other, with a green line down the side. Each row has the first and last day, the length (for those here now, the days left), the trial days and, for the office, what is **Still missing**: the last day, the photo, the surname, a form not checked, a parent's email. Click one to go to the place where it is filled in.\r
\r
Who is on it:\r
\r
- a child on the Global Program, from the dates or as saved;\r
- every **Pending** child. With both dates they are under their first day; without a last day they are under **Dates missing**, because the record does not say yet whether they are staying;\r
- an **Enrolled** child whose first and last day are 13 weeks apart or less, about one quarter. So a child who comes from 5 January to 31 March stays on the tab after they are set to Enrolled, although the dates make their program Regular;\r
- a **Past** child from the groups above whose last day was in this quarter.\r
\r
A child who is staying needs no last day: they leave the tab when they are set to **Enrolled**. The number on the tab leaves out those who have finished.\r
\r
**set to Enrolled** under Still missing means the first day has come and the child is still Pending. **set to Past** means the last day has gone by. The status never changes by itself.\r
\r
## Student statuses\r
\r
The status is in the **Overview** part of the student window and beside the name at the top. It never changes by itself: not when an invoice is paid, not when an end date passes.\r
\r
| Status (screen) | Meaning | Register | Progress reports | Invoices | Counts and mailing lists |\r
|---|---|---|---|---|---|\r
| Enrolled | In class now | Yes | Yes | Yes | Counted; parents on the mailing lists |\r
| Pending | Coming, not in class yet | No, apart from a trial student's trial days | No | Yes, can be invoiced | Not counted; parents not added to the lists |\r
| Past | Has left | No | No | No; picking one with **Include inactive** in the builder brings them back as Pending | Not counted; parents taken off the lists |\r
\r
- A new student starts as Pending, whether added by hand, from a lead or by a form. Students loaded from the roster file come in as Enrolled.\r
- A past student picked in the invoice builder comes back as Pending after a confirm, with the year group suggested from the birthday. Their new-student checklist starts again. If they still have an old end date, the window asks whether to **Keep it** or **Clear it**.\r
- A family's status follows its children: active if any child is enrolled, pending if any is waiting, past once none is left.\r
\r
## Trial students\r
\r
A trial student is a Pending student booked to try some days in class before the family decides. Added 26 October 2026.\r
\r
1. Start the trial in one of three ways:\r
   - A Pending student already on the list: on **Students** → **Pending**, click the fork and knife at the end of their row and press **Book trial days**. The window opens at the trial days.\r
   - Or open a Pending student and press **Book trial days** under **Dates and trial**.\r
   - A child not on the list yet: **Students** → **Trial student** opens a new Pending student with trial days.\r
2. Set the **First trial day** and the **Last trial day**, or press **1 day**, **2 days**, **3 days** or **5 days**. These count school days, Monday to Friday. The line under the boxes says how many school days the trial is. If PRA is closed on one of the days (a holiday in the calendar), an amber line names it: pick other days.\r
3. For a short visit or part of a day, write it in **Time or note**, for example "8:30 to 9:00, with a parent". Leave it blank for a full day.\r
4. Check the year group, the family and any allergies, and press **Save**.\r
\r
To take a trial off, the easiest way is the [Trial calendar](#/trials): click the child, press **Remove trial days**, then **Remove them** (see "Taking a child off the calendar" below). In the student window the same button is in the trial box; there the days come off when you press **Save**. Either way the child stays a **Pending** student, with their family, lead, forms and checklist: only the trial days and their time or note go. Trial days can come off before the first trial day, or after it while the register has no **present** or **late** mark on them (the child never came; since 1 December 2026). A trial the child came to is kept: its days can be moved or corrected, not removed. The **Status** menu never changes them, and emptying a date box does nothing.\r
\r
What the trial days change:\r
\r
- **Register:** on each trial day the student is at the top of their year group, with a teal **Trial** tag and a line such as "Trial day 2 of 3 · until Wed 28 Oct". They are marked like everyone else, and **Mark everyone else present** includes them. On other days they are not on the register.\r
- **Home:** the teachers of that year group see **Trial days and new students**, by day: who is on trial today and who starts later, with the time or note, allergies and partial-day times. Office accounts see every trial, and also trials that ended in the last 30 days and are still Pending. The greeting band says "On trial today:" with the names.\r
- **Students:** the days in the Dates column, such as "Trial 26–28 Oct", and a **Trial students** filter (under **Filters**), which opens the Pending tab.\r
- **Trial calendar:** the child is on each trial day of the calendar (next section).\r
- **Leads:** when the child came from a family on Leads that is still at New, Contacted or Tour/call, saving the trial days moves the family to **Trial**. A family already at Trial, Enrolled or Lost is left as it is. Setting the child to **Enrolled** later moves the family to **Enrolled**.\r
- Nothing else changes. A trial student gets no progress report, is not in the enrolled count, and is invoiced with the **Trial day only** plan as before. Like every Pending student they have a new-student checklist; its steps can wait until the family decides.\r
\r
When the trial ends:\r
\r
- The family joins: press **Set to Enrolled** on the child's row on Home (it is there on the last trial day and for 30 days after), or open the student and set **Status** to **Enrolled**. Either way the family on Leads moves to **Enrolled**.\r
- The family does not join: press **Didn't join** on Home, or set **Status** to **Past**. The family on Leads is left as it is.\r
- Both ask before they save, and change only the status.\r
\r
> **Rule:** a trial never changes the status by itself. A finished trial stays Pending, and on the office's Home card, until someone sets the status.\r
\r
**The trial stays on the record.** Since 30 November 2026 (Bowen: kept for records and invoices) the trial days stay on the student whatever the status. In the window of an Enrolled or Past student the trial box shows them as a line, such as "3 school days: Wed 25 Nov – Fri 27 Nov", with what became of the trial ("Enrolled after the trial", "Did not join after the trial", or "Enrolled after the trial, has since left" for a Past student whose end date is after the trial) and the register on those days ("Register on the trial days: 3 present"). **Correct the dates** opens the boxes, only to put right a mistake. Teachers see the same days in the student's details. Only a Pending student's trial puts them on the register, on Home and in the trial day email.\r
\r
Before 30 November the **Status** menu had **Trial (Pending)** beside **Pending**, and choosing **Pending** wiped the trial days. That is how one child's trial days were taken off on 30 November.\r
\r
**Earlier bookings.** Moving a trial writes over its days. Since 1 December 2026 the database keeps every earlier booking when trial days are moved or cancelled (the days, when, and who), and the student window shows them under the trial box: "Earlier trial bookings: Wed 25 Nov (moved 25 Nov)".\r
\r
Trial days need a database update: the file in \`supabase/\` dated 2026-10-26 with "trial-students" in its name, run once in Supabase. Until then, saving trial days shows a message that names the file, and everything else saves as before. The **Time or note** box and the trial day email need a second one, dated 2026-11-18 with "trial-email" in its name.\r
\r
### The trial calendar\r
\r
Built on 24 November 2026 for Bowen. [Trial calendar](#/trials) is in the menu under **Admissions** (for teachers under **Day to day**), for everyone on staff, and **Trial days and new students** on Home links to it with **Calendar**.\r
\r
- **The month:** Monday to Friday, one box per day, with the arrows to go back or forward a month and **Today** to come back. Today has a blue outline. Days PRA is closed (the calendar under Settings) are grey, with the holiday's name.\r
- **On each day:** every child on trial that day, with footprints, in their class's colour (the classes of the timetable: Year 4 and Year 6 children are in the Year 5 class's colour). A trial of several days shows "2/3" on its second day. Trials that have ended stay on the calendar (since 30 November 2026): a child who has since enrolled keeps their class's colour with a tick; a child who did not join, or has left since, is grey. A child on **New students' first days** (ticked to start with) has a flag and a dashed outline: a Pending student who is not on trial, on their **Start date** (after a trial has ended, a start date later than it: 23 December 2026), or an Enrolled student whose start date is still to come. A teacher's own classes have a blue ring.\r
- **Hover** over a name for the full name, year group, trial days and time or note, and for an ended trial what became of it. **Click** a trial to open its card (next list); click a first day to open the student.\r
- **Coming up** under the month lists the next six months day by day, by class, with Pending children's trials only. A trial there opens the same card. The office has **Copy for email**: it copies that list as text, the way Yvonne sends "Upcoming students" to all staff, ready to paste into an email.\r
\r
**Taking a child off the calendar** (1 December 2026, Bowen: easy to remove a child from the trial calendar without removing them as a Pending student). Click the child on the calendar or in **Coming up**. A card opens over the calendar with the trial days, the time or note, the register on those days once they have started, and, for the office, where the trial day email stands.\r
\r
- **Remove trial days** (office): asks once, saying that the child stays a Pending student with their family, lead and forms and that only the trial days come off the calendar, the register and Home. **Remove them** saves straight away; **Keep them** goes back. The family on Leads stays at the stage it is at; change it on Leads if the family has stopped.\r
- The button is there before the first trial day, and after it while the register has no present or late mark on those days. For a child the register has in class, the card says the days stay as the record, and they can only be changed.\r
- **Change dates** (office): the first and last trial day and the time or note, as in the student window (moving the first day keeps the length; an amber line names a closed day). **Save dates** saves straight away.\r
- **Open student** opens the student window. Teachers see the card without the office buttons.\r
\r
The calendar only shows what is on the students: a child who is not in The Current, or has no trial days, is not on it. To put a child on it, make them a trial student (above).\r
\r
### The trial day email\r
\r
Built on 18 November 2026 for Yvonne. Each family with a trial booked gets one email from admin@ before the first trial day: when, what to bring, the trial day fee, the enrollment form if it has not come in yet, and the Family Guidebook attached. Nothing goes by itself: The Current flags who needs it, and someone in the office reads it and presses **Send**.\r
\r
1. **Where it is flagged.** On the office's Home, **Trial days and new students** has **Write the email** on the first child of each family (amber when it is due), "Same email as …" on brothers and sisters, and "Email sent" once it has gone. A family whose trial has started with no email sent is not listed: it is too late for it (23 December 2026). When a first trial day is 7 days away or less and the email has not gone, **Waiting for someone** counts it under "Trial emails to send". The Students list has a chip on each child ("email to send", "email not sent yet"), and the child's new-student checklist has a **Trial day email** line.\r
2. **Write the email.** Press **Write the email** on the child's row (or on the checklist line). It opens filled in for that family: one email for all the children on trial, with a line for each child's class, days and time or note, then each child's timetable for the trial days. **To** holds the parents' addresses from the family.\r
3. **Change anything.** The changes are for this family only. **What the family gets** shows the email as it will look. Words in [square brackets] are a gap to fill: the email cannot go to the family until it is filled in or taken out.\r
4. **Send a test to me** sends it to your own address first, marked as a test. **Send to the family** puts it in the outbox; it leaves admin@ within five minutes, and each child's checklist line turns green with the date and the address. If a colleague has sent the email, or moved the trial, since you opened the window, **Send** stops and says so: close the window and open it again.\r
\r
- **The timetable** (1 December 2026, Bowen: the email gives the child's own schedule). It comes from the [Schedule](#/schedule) page, the class the child's year group follows, so a change there shows in the next email written. Each block starts with the child's name, the trial days and the homeroom teacher, then one line per period: "8:45–9:35 English". A period that differs from day to day names the days: "12:25–13:15 Wed and Fri: Boredom; Thu: Movement & Exercise". Periods that run on (Learning time, then Learning time) are one line, closed days are left out, and the teachers' own time after pick-up is not listed. When the time or note gives hours ("8:30 to 9:00"), only those hours are shown. Brothers and sisters in the same class on the same days share one block. The **Timetable** tick box in the window takes it out or puts it back; once the timetable or the trial lines above it have been changed by hand, the box says to edit the text instead.\r
- **The dates changed after it went?** The button on Home says **Write it again**, the chip on Students "dates moved: email again", and the checklist line asks to send it again. The email window says when the first one went.\r
- **The wording for every family** is under **Office** → [Emails](#/emails) → **Trial day**: the subject, the text, the Family Guidebook (on or off, its address on pra.edu.vn, and the file name the family sees) and how many days before the trial the flag turns amber. Words in braces are filled in for each family: \`{parent}\` (the first named contact on the family, or "parents"), \`{children}\`, \`{first_day}\`, \`{schedule}\` (a line for each child, then the timetable) and \`{form}\` (asks for the enrollment form, with the link, for the children whose form has not come in; nothing when every form is in).\r
- The first wording was written from Yvonne's own emails to trial families and the website's family guidebook page. It had a gap for lunch, because whether lunch is included on a trial day was not known. Since 1 December 2026 the built-in wording says "Lunch and two snacks are included on the trial day" (the website's Global Program page says trial days are "meals included") and gives the guidebook page on the website (pra.edu.vn/families/handbook/) as well as attaching the PDF. The saved wording under **Office** → **Emails** was given the same two lines on 1 December 2026. It is in English only; a Vietnamese version can be added once Vietnamese staff have read it.\r
- Only office accounts can send it. Attachments can only be files on pra.edu.vn. The Outbox lists each one as "Trial day email to the family" (or "Trial day email test"), with **Open** going to the child.\r
\r
## Student IDs\r
\r
- Every new student gets the next free S number (S0001, S0002 …). The form fills it in and the database does too; the button beside **Student ID** puts in the **Next free ID**.\r
- The old PAL codes became S numbers with the same digits (PAL0115 became S0115). Older BLE codes stay as they are, because they are printed on invoices already sent. Bowen's rule (2 October 2026): keep the old BLE numbers, give new students only S numbers.\r
- On Students, a blue **Update IDs** banner appears while any PAL code is left, and an amber **Give them IDs** banner while any student who is not Past has no ID. The checklist flags a new student whose ID is not an S number.\r
\r
## The student window\r
\r
Click a student's row on **Students**. The top shows the photo, the name, the ID, the status and what people look up most: class, age, first and last day, homeroom teacher, allergy, and the parents. Click a parent's email or phone to use it, or the small icon beside it to copy it. Office accounts also have links there to the child's enrollment form (amber while it is not checked), invoices and pickup list, and anyone who must not collect the child stands in red under the name.\r
\r
Below are the parts, listed on the left (along the top on a phone):\r
\r
| Part | What is in it |\r
|---|---|\r
| Overview | Names, ID, status, year group, class, birthday, nationality, allergies, notes, the PRA Learn login |\r
| Steps to finish | The new-student checklist, with the number of open steps; only while there is one |\r
| Family | The family, address, parents, the lead, brothers and sisters. **Edit the family** opens the family's own window on top |\r
| Dates and trial | Start and expected end date, program, partial day, trial days, travel |\r
| Billing | The fee boxes, meals at PRA and the child's invoices |\r
| Documents | The enrollment form, ID papers and photo (see [Documents on Drive](#/handbook/students?s=documents-on-drive)) |\r
| Reports | The student's progress reports |\r
\r
One **Save** at the bottom saves every part, and nothing typed is lost by moving between them. **Unsaved changes** shows beside it until you save; closing the window with the cross, or following a link to another page, asks first. **Cancel** closes without saving. **Delete** is at the bottom left. A new student is one long form without the parts. Teachers see Overview, Family, Dates and trial, and Reports, to read only. The fields below are the ones that change what the app does.\r
\r
### Photo\r
\r
The photo at the top of the window is the one the registers, the student list, ECAs, Home, class lists, progress reports and the Excel export show. Since 25 November 2026 it is framed on the face when it is put in, so a full-length or wide picture still shows the child's face in every circle.\r
\r
- Click the circle to choose a picture from the computer (iPhone HEIC pictures work too). **Frame the photo** opens with the whole picture: click the face to put it in the middle of the circle, move **Size** until the circle fits around the head, and press **Use this photo**. Then press **Save** in the student window.\r
- **Frame** under the photo opens the same window again. A photo that came from the website form starts again from the whole form picture; any other photo starts from the photo kept.\r
- What is kept is the square inside the circle (360 pixels), cut from the full-size picture. The rest of the picture is not kept; a form's own picture stays in **Documents**.\r
- **From the website form:** a student with no photo gets the photo sent with their website form by itself, cut a little above the middle of the picture, where faces usually are. It happens in an office account's browser a few seconds after The Current opens or the student list is read again (for example after **Add pending student**), because only office accounts can open the form's files. Until then the register shows the child's initials. Under such a photo an amber line says **From the website form. Click Frame if the face is not in the middle.** Framing it, or choosing another picture, takes the line away.\r
- A photo already there is never replaced, and after **Remove photo** the form's photo is not put back.\r
- In **Documents**, a picture sent with the website form has **Use as student photo** in the viewer: it opens **Frame the photo** with that picture.\r
- Behind it: the photo is saved on the student's row, and where it came from in \`photo_from\` (\`supabase/updates-2026-11-25-photo-from.sql\`; until that file has run, the fill from the form waits and everything else works). The code is in \`src/lib/studentPhoto.js\` and \`src/components/students/PhotoFramer.jsx\`. HEIC pictures are read by a library that is fetched only when one is met.\r
\r
### Names\r
\r
- **Full name** as on the passport, family name where the family writes it. **Nickname** is what the child is called in class; the register shows it.\r
- **Legal first name (for reports)** is the given name printed in progress report comments instead of the nickname. Type it when the guess is wrong. Left blank, the app works it out from the full name: for a Vietnamese name with the family name first, the last two words ("Nguyễn Văn A" gives "Văn A"); for a two-word Vietnamese name, the last word; for other names, the word that matches the nickname, otherwise the first word.\r
- The report prints the full name with the nickname in quotes under it. Bowen's rule (15 September 2026): use the legal first name, keep the nickname in quotes.\r
\r
### Enrollment\r
\r
The year group and class are under **Overview**; the rest is under **Dates and trial**.\r
\r
- **Year group** is picked from the birthday until it is changed by hand ("Picked from the birthday: change it if needed"). Year groups follow the English system with a 1 September cut-off, and move to the nearest class that has students when classes are combined.\r
- **Program**: Regular, Global, Vocational, Hybrid Pathway, Independent Pathway, Staff child or No program. It drives the price (see [Fees, invoices and receipts](#/handbook/fees)) and the progress report a student gets.\r
  - **Regular or Global comes from the dates** (Bowen, 11 December 2026: "we will actually smartly take the program from the number of days they are enrolled"). With a start date and an expected end date, a stay that is on the roll for under 60% of every quarter it touches is the Global Program; one that reaches 60% of any one quarter is Regular. It is the progress reports' cut-off (see [Leavers and late joiners](#/handbook/reports?s=leavers-and-late-joiners)), so every student gets either year-group reports or one Global Program report. The menu then shows the two as one choice, for example "Global Program · from the dates", with the count under it: "17 of Quarter 2's 45 class days, under 60%". The other programs can still be chosen.\r
  - Examples: 26 October to 13 November 2026 (15 of Quarter 2's 45 days) is Global; 20 October to 17 December (42 of 45) is Regular; 5 January to 31 March 2027 is Regular (all of Quarter 3); 1 December to 22 January (13 and 14 days) is Global, with one report for the whole stay in Quarter 3.\r
  - **No end date**: the Program chosen in the menu counts, Regular unless someone chose Global. Type the expected end date for every short-term family, or the child stays Regular.\r
  - A stay that began before this school year's calendar keeps the Program saved on it unless it is under 60% of a quarter long (26 weekdays or fewer). So a 2025-2026 Global stay of 3 March to 8 October 2026 stays Global as saved (Bowen, 11 December 2026).\r
  - The dates change nothing saved: the record keeps the Program as it was chosen (website enrollment forms always save Regular). The Students list (the program under the class when it is not Regular, the filter and the sort; pointing at it shows the count), this window, Create reports, the invoice builder and the Excel exports work it out each time.\r
- **Class / homeroom**: the class name when it differs from the year group, for example when two year groups are taught together.\r
- **Start date**: a student added by hand starts with today's date (one added with **Trial student** starts with none). Change it to the real first day. The attendance summary does not expect a student before it. The window warns when it is still to come for an Enrolled student, before the form was sent, more than nine months from today, after the end date, or when the day and month look swapped.\r
- **Expected end date**: only for a student who will leave. After it the register lists them last and stops expecting them, the summaries stop counting their missing marks, invoices for later quarters leave them out, and the parent mailing lists drop them. **End of quarter** buttons fill in a quarter's last day. Home and Students show who is finishing this quarter.\r
- **Partial day: joins after the morning lessons** with **Arrives at** (11:35 by default): for a student who comes only in the afternoon. Their progress reports have no academic areas, and the register does not mark them present in bulk before that time. See [Attendance and the schedule](#/handbook/attendance).\r
\r
### Family & contact\r
\r
- **Family**: the dropdown, with "+ New family for this student" at the bottom.\r
- **Parents' email** and **Parents' phone** on the student are used for invoices and class lists only when the family has no contacts.\r
- Every email box checks the part after the @ as you type. A slip such as "gmai.com" shows "gmai.com: did you mean gmail.com?" with a button to fix it. It never stops a save. The same check is on the website's forms.\r
\r
### Billing\r
\r
- **Legacy student (last year's price)**: a returning student who keeps last year's Early Bird price.\r
- **New student (admission fee applies)**: the invoice builder adds the 10,000,000 admission fee while it is ticked (not on a trial day invoice). Untick it once an invoice carries the fee, or it lands on the next invoice too. Leave it unticked for the Global Program.\r
- **Full-price Quarter 4**: ticked for anyone added since the 2026-2027 fee schedule came out. See [Fees, invoices and receipts](#/handbook/fees).\r
- **Meals at PRA**: Yes, No, or not answered. One mark covers meals and snacks. It is also on the Students list, behind the fork and knife at the end of the row (an amber dot until answered; **Meals not answered** under **Filters** finds them). It decides who is on the menu mailing list (parents_menu@) and whether meals start ticked on a new invoice. On 15 October 2026 every current student had an answer.\r
\r
## Documents on Drive\r
\r
Each student's enrollment form, ID papers and photo stay where the office files them: **Palm River Administration Drive** → **ADMISSIONS** → **Enrollment** → **Students' enrollment forms**, by year, then programme and class, then the student or the family. The Current does not copy the files. It keeps the list of file and folder names in that folder and works out from the names whose files are whose. Built 19 October 2026.\r
\r
### On the student window\r
\r
- The **Documents** section is for office accounts only; teachers do not see it. Files are grouped as **Enrollment form**, **Not sorted yet**, **Student's ID papers**, **Parents' ID papers**, **Photo** and **Other files**. A form sent from the website, and the files uploaded with it, show in the same list.\r
- **Not sorted yet** (in an amber box) holds the student's files whose names do not say what they are, such as a phone picture named IMG_1234.jpg. They do not count as ID papers or a photo until someone says what they are: click **Sort them** (see below).\r
- Click a file name to see it inside The Current, with **Previous** and **Next** for the student's other files. The arrow on the right of a row opens the file in Drive in a new tab. **Open their folder in Drive** opens the folder that holds most of their files.\r
- A picture sent with the website form has **Use as student photo** at the bottom of the viewer (see [Photo](#/handbook/students?s=photo)). iPhone HEIC pictures from the form show like any other picture.\r
- Google decides who sees a file: only accounts that can open the Palm River Administration Drive (admin@ and the office staff who are members of it). If the viewer stays blank or shows a Google page, open the file in Drive and sign in with such an account.\r
- For an Enrolled or Pending student, an amber line names what was not found: enrollment form, ID papers or photo. The photo on the student's record in The Current counts as a photo.\r
- A file filed twice shows once, with "filed 2 times"; the newest year's copy is the one that opens.\r
\r
### Keeping the list up to date\r
\r
- The Current reads the folder when someone clicks **Check Drive** (on the student window or in the summary). The time and account of the last check show beside the button.\r
- The first time in a session, Google asks which account to use: choose admin@palmriveracademy.edu.vn. After that, opening a student window reads Drive again on its own when the last check is more than half an hour old.\r
- File a new student's papers in Drive as before, then click **Check Drive**.\r
- The matching reads names. A form named after the student, "Passport" or "Photo" with the student's first name, a folder named "<student> - Enrollment Form" or "<family name> Family" all work. A file with a camera name such as IMG_1234.jpg goes to whoever the folder belongs to, under **Not sorted yet**. Renaming such a file in Drive ("Passport Mia.jpg") also sorts it, at the next **Check Drive**.\r
- The same picture copied into two children's folders (brothers and sisters) is taken to be the parents' ID papers and goes under **Parents' ID papers**, marked "Also in a brother's or sister's folder".\r
\r
> **Careful:** a file renamed or moved in Drive keeps its place on the student window only after the next **Check Drive**. A file deleted in Drive leaves the list at the next check.\r
\r
### Sorting files whose names say nothing\r
\r
Click a file to open it, or **Sort them** in the **Not sorted yet** box. Under the file, **What is this file?** has a button for each kind: **Student's ID papers**, **Parents' ID papers**, **Photo**, **Enrollment form**, **Other files**, and **Not this student's**. Click one: it saves at once and the next file not sorted yet opens. Files already sorted show the same buttons under **Filed as**, with their kind in blue, so a wrong one can be changed the same way.\r
\r
Built 20 October 2026, after a new student's passport pictures, named IMG_7091.JPG and so on, sat under Other files while the summary said they had no ID papers.\r
\r
### Putting a wrong guess right\r
\r
1. On the student window, click **Correct the list** under the documents.\r
2. Use the drop-down beside a file to say what it is (for example **Student's ID papers** instead of **Other files**), or the cross to mark it **Not this student's** (this counts for every copy of the same file).\r
3. To add a file the matching missed, type part of its name or its folder in **Add a file from the folder** and click it.\r
4. Click **Done**.\r
\r
Corrections save at once and stay through later checks.\r
\r
### The summary\r
\r
**Students** → **More** → **Documents on Drive** lists every Enrolled and Pending student with a tick or a dash for enrollment form, ID papers and photo. **Only students missing something** is ticked to start with. Click a name to open the student.\r
\r
An amber page with a question mark instead of a dash means the paper may be among files not sorted yet. Click **Sort 3** (the number of files) beside the student: the files open one after another with the buttons described above, and the window closes when nothing is left to sort or nothing is missing any more.\r
\r
Below the table, **Files from this year not given to a student** lists this school year's files the matching could not place. Pick a student in **Give to…** to put a file on their record. When everything from this year is placed, the list does not show.\r
\r
**Previous students not in The Current** is folded away at the bottom: files from earlier years whose student or family was never added to The Current (most of the summer and Global Program families of 2025-2026), one line per family or student folder. Nothing needs doing there. If one of those students comes back, add them on **Students** and the matching picks up their old files at the next **Check Drive**.\r
\r
> **Careful:** two copies of the same file (same contents, different names) show once. The copy whose name says what it is wins, so "CCCD" with a name beats a phone's number-named copy.\r
\r
### Setting it up\r
\r
Done once, by Bowen:\r
\r
1. Run \`supabase/updates-2026-10-19-drive-docs.sql\` in Supabase → **SQL Editor**. Until then the section says documents are not set up.\r
2. Switch on the Google Drive API for The Current's Google project: console.cloud.google.com → the project that holds The Current's Google sign-in → **APIs & Services** → **Library** → **Google Drive API** → **Enable**. Until then **Check Drive** says Drive is not switched on.\r
\r
The Current asks Google only for permission to read file and folder names (drive.metadata.readonly). It cannot change, download or share a file.\r
\r
> **Ask Claude:** "Check that the Drive documents tables are set up on the live database and that Check Drive works for admin@."\r
\r
If the office ever starts a new top folder for enrollment papers, The Current has to be pointed at it.\r
\r
> **Ask Claude:** "Point Check Drive at this folder as well: <the folder's Drive link>."\r
\r
## Families\r
\r
- **Students** → **Families** lists each family with its language, its children (click one to open them), up to three contacts, and a **Missing email or phone** warning and filter.\r
- The family window: family name, preferred invoice language (English or Vietnamese), the contacts (name, relation, email, phone, **Add contact**), notes, and **Delete**. Deleting a family unlinks its children; it does not delete them.\r
- One family for each set of siblings. Every child of a family comes onto an invoice together, the sibling discount needs them on one invoice, and invoices are addressed to the family's contacts.\r
- **More** → **Group into families** looks at the parents' emails and phone numbers on the student records and proposes families for siblings, with the language guessed from the names. It shows the list and asks before saving.\r
\r
## The new-student checklist\r
\r
Every Pending student has one, and so does an Enrolled student whose checklist was started and not finished. **Add to the new-student checklist** starts one for a student who began recently. It is in the student window and in the form window on Enrollments; **New students with steps to finish** under **Filters** on Students and a chip on Home find the open ones.\r
\r
Lines the app works out from the records:\r
\r
| Line | Done when |\r
|---|---|\r
| Student ID | The student has an S number |\r
| Year group | Set; a note appears when the birthday points to another year group |\r
| On the register | Status is Enrolled ("Pending. Set the status to Enrolled on their first day.") |\r
| Start date | Set, with the warnings above |\r
| Expected end date | Optional; "None. Only for a student who will leave early." |\r
| Family | In a family with parent names |\r
| Parent email | An address that looks right |\r
| On the Leads list | Linked to their lead (**Link**, or **Add to Leads**, as Trial for a Pending child and Enrolled for an Enrolled one) |\r
| Admission fee | **New student** ticked, an invoice carrying the fee, or **No admission fee for this student** |\r
| First invoice | An invoice in The Current, or **Billed outside The Current** |\r
| Enrollment form | A form on Enrollments, or **Form kept on paper or by email** |\r
\r
Lines a person ticks with **Mark done** (each tick records who and when):\r
\r
| Line | What to do |\r
|---|---|\r
| Supply check | Press **Supply check**. It saves a Gmail draft in admin@ to the teachers of that year group who sign in, and Hien, asking what the student needs (books, materials), and adds a To-Do for Hien. Mr. Chiến has no login and is left out; tell him in person. A person sends the draft |\r
| Parents on the mailing lists | Add the parent emails in Google Groups (parents_all@ for every family, parents_ey@ for Early Years, parents_menu@ for the menus). **Copy the parent emails** helps |\r
| On the no-photo list | Only when the form's photo consent is private: put the child on the no-photo list (see [Photos and Facebook](#/handbook/photos)) |\r
\r
"Photo on the record" is shown for information.\r
\r
## The roster file\r
\r
The student list was first filled in September 2026 from the office's student workbook (an Excel file) through a roster file. Day-to-day changes are made in the student window; the roster file is for a whole new list.\r
\r
1. On the laptop that holds the code, \`python scripts/build_roster.py "<workbook.xlsx>"\` in \`C:/Users/sbowe/admin\` reads the workbook and writes \`private/roster.json\`.\r
2. **Students** → **More** → **Load roster file…** and pick that file. It adds anyone missing, as Enrolled, and fills in blank details on existing records. It never changes the status of a student who is already there.\r
\r
- The same script also writes \`src/data/rosterIndex.js\`: only student IDs and one-way fingerprints of the names, no names. That list is how the app knows who was on the 2026-2027 roster, and so who pays the reduced Quarter 4. Running the script again with a newer workbook changes who counts as on the roster.\r
- **Settings** → **Import roster (Excel)** is an older, simpler import. It matches by name only and puts unknown year groups in Year 1. Avoid it.\r
\r
> **Rule:** the \`private/\` folder in \`C:/Users/sbowe/admin\` holds the full roster with birthdays, parents' contacts and home addresses, and the student photos. It is left out of git and must stay that way. Anything in the code's \`public/\` folder or used by the code ends up on the public website, so children's details reach the app only through the database, after someone signs in. On 22 September 2026 the roster and 37 photos were found in the public code and on the live site, where they had been since 14 September; they were taken out the same day. The old copies are still in the code's history, and the repository is public (not checked since 15 October 2026).\r
\r
> **Ask Claude:** "Build a new roster file from this office workbook, tell me how many students it adds or changes and whether it changes who gets the reduced Quarter 4, and wait for my yes before anything is loaded or deployed."\r
\r
## Exports\r
\r
- **Students** → **More** → **Export student list**: an Excel workbook of the students listed now (the filters apply), with photos, parent contacts, class lists, an allergy list, birthdays, and summary counts. Every sheet is locked without a password; filtering and column widths still work. **Settings** → **Data export** → **Export student list** exports everyone.\r
- **Copy parent emails** (above the list) copies the parent addresses of the students shown, ready to paste into an email or a mailing list. Past students are left out unless the **Past** tab is open. Addresses that look mistyped are listed in a warning.\r
- The folder export writes \`Student list.xlsx\` too.\r
\r
> **Rule:** children's and parents' details never go into the code, the website, a shared document or git. A one-off fix to a family's record that cannot be made in the student window goes to the admin as a database update in chat, run by hand, never saved in the code.\r
\r
## When a student leaves\r
\r
1. Open the student. In **Enrollment**, set **Expected end date** to their last day (an **End of quarter** button if they leave at a quarter's end).\r
2. Once they have gone, set **Status** to **Past** and press **Save**.\r
3. Check that no invoice for a later quarter still lists them, and void or correct one that does.\r
4. Their parents come off the Google Groups at the next sync, unless a sibling stays. Their Google account is handled in [Google Workspace and domains](#/handbook/google).\r
\r
> **Rule:** never delete a student who has attended. Deleting deletes every attendance mark and trip they ever had, and their progress reports and enrollment form lose the link to them. Delete only a record made by mistake.\r
\r
## Who may collect a child\r
\r
**Authorized pickups** in the menu ([open it](#/pickups)) has a card for every enrolled student, by year group. Office accounts only.\r
\r
- **Parents and guardians** come from the family record, or from the enrollment form when the record has none. They may always collect the child: that is the pick-up policy. The one exception is a parent listed under **Must not collect**, who then leaves this part of the card.\r
- **Also allowed** are the other people the family has named. The ones on a website enrollment form show by themselves. The rest are added by the office, each with how we know (the enrollment form, an email, or told to the office), the date, and a link to the form or email when there is one.\r
- **Must not collect** is in red at the top of the card. Add it only when a parent has said so, with the date and where it was said. When two parents disagree, ask the Head Teacher before changing it.\r
\r
The buttons at the top show one group at a time: **Nobody named** (parents only, so ask the family), **To confirm** (people are named, but the family has not said the list is complete), **Confirmed**, and **Must not collect**.\r
\r
### Adding or changing a person\r
\r
1. Press **Add person** on the child's card, or the pencil beside a person.\r
2. Fill in the full name, the relationship and the phone number, and choose **May collect** or **Must not collect**.\r
3. For an arrangement that ends, set **Until**. After that day the person moves to **Earlier**.\r
4. When adding, tick a brother or sister under **Also for** to add the person to both.\r
5. Press **Save**.\r
\r
**Take off the list** moves a person to **Earlier**, so it stays known who could collect the child and when. Nobody is deleted.\r
\r
Once the family has read the list and said it is right, press **Family confirmed today**.\r
\r
> **Rule:** someone comes who is not on the card? Call a parent before the child leaves. The pick-up policy is on the shared drive, in the HEALTH & SAFETY folder.\r
\r
People are matched by name, never by phone number: one number is sometimes on file for two people. Class lists print the same lists.\r
\r
## Incident reports\r
\r
**Not switched on yet** (23 December 2026): until the database file for it has run, the page is not in the menu, and the Word reports are still used.\r
\r
The **Incidents** page (under **Day to day** in the menu, once it is switched on) holds injury and incident reports. It takes over from the Word reports in the shared drive (Palm River Administration Drive → HEALTH & SAFETY → NURSE'S ROOM → INJURY REPORT, one folder per year), written from the template in HEALTH PROCEDURES → Injury Report Procedures. Those folders stay as the record of the years before. Added 3 November 2026, the day after Hien emailed the office an injury report.\r
\r
### Two kinds\r
\r
- **Student incidents.** Anyone on staff can write one: the teacher on duty, the first aid officer or the office. Office accounts and head teachers see them all. A teacher sees the ones they wrote and the ones about students in the classes whose attendance they take, and can add to those.\r
- **Staff incidents.** About a member of staff: hurt at work, a conduct problem, a complaint. Only office accounts can write them, and only office accounts see them. They sit on the **Staff** tab, which nobody else has.\r
- Only office accounts can delete an incident.\r
\r
### Writing one\r
\r
Press **New student incident** (or **New staff incident**). The parts are the old form's:\r
\r
| Part | What goes in it |\r
|---|---|\r
| Date, Time | The time can stay empty when nobody knows it |\r
| Type | Injury, Behaviour (Conduct on a staff incident), Illness, Other |\r
| Severity | Minor, Moderate or Serious, from the Student Injury Assessment and Response Policy (April 2026, in HEALTH PROCEDURES). Picking one shows what the policy says to do |\r
| Students, Class | Type part of a name, with or without accents, or a year group, and click. Several students can be on one report. The class fills itself in from the students; it can be changed |\r
| Where | Places used before are offered as you type |\r
| What happened | How it happened, step by step, and what played a part (equipment, shoes, the weather) |\r
| First aid and action taken | Who gave first aid, what they did, and what happened next |\r
| Witnesses, Teacher on duty, Main teacher | Names of staff are offered as you type |\r
| Parent contact | Who told the parents, when and how, and what they were told. Until it is filled in, the list says "Parents not told yet" |\r
| Pictures | Photos of the injury or the place, a still from the camera, a doctor's note: up to 10 files of 10 MB. Camera clips stay on the shared drive |\r
| Follow-up | Later checks, a doctor's visit, what was agreed, anything changed so it does not happen again |\r
\r
Each incident gets a number (#12). It starts as **Follow-up**; set it to **Closed** when nothing more needs doing. A link such as https://current.pra.edu.vn/#/incidents?n=12 opens incident 12.\r
\r
### Printing\r
\r
**Print** in the incident's window opens it on an A4 page laid out like the old Word form: "Injury report" for an injury, "Incident report" for anything else, in English or Tiếng Việt. Empty parts still print, blank, to fill in by hand. Choose "Save as PDF" in the print dialog for a copy to send to the family or to the insurer. What staff typed prints as typed: only the labels change language.\r
\r
### Behind it\r
\r
The incidents are in the \`adm_incidents\` table and their pictures in the private \`adm-incidents\` storage folder, set up by \`supabase/updates-2026-11-03-incidents.sql\`. Until that file has run, the page shows a red message naming it.\r
\r
> **Ask Claude:** "List this quarter's student incidents that are still on Follow-up or have no parent contact, with the student, the date and what is missing."\r
\r
## Google accounts and parent groups\r
\r
- Students have Google accounts at pra.edu.vn, made outside The Current with a tool called GAM on Bowen's laptop. See [Google Workspace and domains](#/handbook/google).\r
- The parent mailing lists parents_all@, parents_ey@ and parents_menu@palmriveracademy.edu.vn follow The Current. A script in the triage's code reads the student records and proposes the changes: parents of Enrolled students whose end date has not passed; Nursery and Kindergarten for parents_ey@; **Meals at PRA** Yes for parents_menu@. It runs as a dry run first and changes the groups only on the admin's yes. A leaver comes off once Past or past their end date; a mistyped address is never added. Running it from inside The Current is To-Do #60, planned and not built. Details in [Google Workspace and domains](#/handbook/google).\r
\r
> **Ask Claude:** "Run the parent groups sync for parents_all as a dry run, show me who would be added and removed, and wait for my yes."\r
`,ee=`This chapter covers the daily register in The Current, the students it treats differently (partial-day, starting, leaving and traveling), the attendance summary and its printouts, and the Schedule page. Open it when you take or check a register, when a family says a child will be away, when the attendance numbers look wrong, or when the timetable changes.\r
\r
## Who takes the register\r
\r
- Teachers take the register for the year groups on their row of the Teachers page (the year groups they teach a learning area in, or are homeroom for). Their homeroom year groups come first.\r
- Office accounts can take every year group, and fill in any register a teacher missed.\r
- The register is taken each class day. **Attendance today** on the Home page shows which classes are done, in progress or not taken yet.\r
- A teacher who sees "You are not linked to any year group yet" needs their year groups ticked on the Teachers page (see [The Current, tab by tab](#/handbook/the-current)).\r
- Under each register, "Taken by" names who made the marks.\r
\r
| Task | Office accounts | Teachers |\r
|---|---|---|\r
| Take, change and clear marks | Every year group | Their own year groups |\r
| Add or change a trip | Any student | Students whose register they take |\r
| Read the summary and print it | Every year group | Their own year groups |\r
| Change a start date, end date or partial-day time | Yes, in the student window | No (Students is read-only for them) |\r
| Edit the Schedule | Yes | No, read only |\r
\r
## Taking the register\r
\r
1. **Attendance** → **Take attendance**.\r
2. Pick the day: the arrows move a day at a time (they skip weekends), the date opens a calendar, **Today** comes back to today. A weekend day shows "Weekend: there is usually no attendance to take.", and a day PRA is closed says so too: mark the register then only if classes are held.\r
3. Tap a year group. Each chip shows how many are marked ("12/15") or a tick when all are. The last year group you used is remembered on that device.\r
4. Tap **Present**, **Late** or **Absent** for each student. Each tap saves at once.\r
5. Or mark the ones who are away, then press **Mark everyone else present**. It reads the day again first, so marks made on another phone in the meantime stay. If the day cannot be read (no connection), nobody is marked and a message says so.\r
6. The speech bubble beside a student opens a **Note**. It saves when you leave the box. A note on its own does not mark anyone. Notes belong to the day: moving to another day clears the open boxes, so a note never carries over to the next day's mark (fixed 3 November 2026; the ECA register works the same way).\r
\r
- The morning register is due by 8:45. From 8:00 to 9:00 on a class day, **Attendance** in the menu turns amber with a pulse and a "by 8:45" tag, and the menu button on a phone shows an amber dot. A class day here means Monday to Friday and not a day off ("no classes") on the academic calendar the website publishes. It goes by the clock of the computer or phone. It does not check whether the registers are already done.\r
- Only Enrolled students of that year group are on the register, plus trial students on their trial days. Trial students come first, with a teal **Trial** tag and "Trial day n of n" (see [Trial students](#/handbook/students?s=trial-students)). Other Pending students are not on it until their status is set to Enrolled.\r
- The counts at the top show Present, Late, Absent, A(T) and **Not marked**, with a coloured bar.\r
\r
A register left open overnight moves to the new day by itself, so the morning's taps never go onto the day before (22 December 2026). If a day cannot be read, the page says so with a **Try again** button instead of showing an empty register.\r
\r
### The marks\r
\r
| Mark (screen) | Meaning | In the attendance rate |\r
|---|---|---|\r
| Present | In class | Counts as attended |\r
| Late | Came late | Counts as attended |\r
| Absent | Did not come | Counts as an absence |\r
| A(T), Absent (Traveling) | A class day inside a recorded trip; shown without anyone tapping it | Counts as an absence |\r
| Not marked | No mark yet | Not counted; flagged as missing on the printout |\r
\r
- There is no "Excused". It was removed on 22 September 2026 and the old excused marks became Absent. Bowen's rule: an absence is an absence.\r
- In Vietnamese the traveling mark reads V(X), "Vắng (đi xa)". The Vietnamese labels for travel have not been read by staff.\r
- One mark per student per day.\r
\r
### Changing or clearing a mark\r
\r
- Tap another button to change a mark.\r
- Tap the lit button again to clear it ("Tapped the wrong one? Tap the coloured button again to clear it."). Teachers can clear marks too, since 17 September 2026.\r
- Marks made on another device appear when you come back to the tab.\r
\r
### On a phone\r
\r
- Each student has three big buttons on their own line under the name, and the speech bubble beside it.\r
- A bar along the bottom of the screen keeps the count and **Mark everyone else present** under your thumb. When a year group is complete the bar offers **Next:** and the next year group, and at the end "All n marked".\r
\r
## Checking the registers\r
\r
The app does not chase a missing register by itself. To check:\r
\r
1. Each class day, open Home and look at **Attendance today**. A row reading **Not taken yet** or **In progress** is a register still open.\r
2. Ask the teacher, or open **Attendance**, pick that year group and fill it in.\r
3. At the end of a month, open **Attendance** → **Summary** → **Print summary** for the month. The "Class days" figure warns how many marks are missing; each register shows where.\r
4. Fill in the missing days on **Take attendance** (pick the date), and look at the list of students below 90%.\r
\r
> **Ask Claude:** "The attendance summary for Year 3 in September looks wrong. Compare it with the marks in the database and tell me which days or students explain the difference, without changing anything."\r
\r
## Partial-day students\r
\r
A partial-day student comes only in the afternoon. In Quarter 1 of 2026-2027 there were two afternoon-only students, arriving at 11:35.\r
\r
- It is set in the student window: **Enrollment** → **Partial day: joins after the morning lessons**, and **Arrives at** (11:35 by default).\r
- The register shows a small "from 11:35" tag beside their name.\r
- The mornings are the academic lessons, so their progress reports have no academic areas (Mathematics, Science, English).\r
- **Mark everyone else present** does not mark them on today's date before their arrival time, and says so: "(name) arrives at 11:35, so is not marked yet. Mark them when they arrive." After that time, or on an earlier date, the button includes them.\r
- Invoices do not treat partial days differently.\r
\r
> **Rule:** a partial-day student is not expected before their arrival time. Mark them when they come in, not with the morning register.\r
\r
## Start and end dates\r
\r
Both dates are in the student window under **Enrollment**.\r
\r
- **Start date:** the summary does not expect a student before it, so the days before do not count as missing, and a trip before it does not count as absences. Until that day the register lists the student last, with "Start date: (date). Mark only if they came in." They are not counted as unmarked and **Mark everyone else present** leaves them out (since 23 December 2026). They can still be marked if they come.\r
- **Expected end date:** until then the register shows "Until (date)" in blue under the student's name, so teachers can see when a short-term student leaves, and the summary shows "until (date)" beside the name (since 11 December 2026). After it the register lists the student last, with "Expected end date: (date). Mark only if they came in." They are not counted as unmarked and **Mark everyone else present** leaves them out. They can still be marked if they come. The summary stops expecting them, a trip no longer turns their days into A(T), and the date stays in force after their status is set to Past.\r
- Neither date changes the status. Set a leaver to Past by hand (see [Students, families and enrollment](#/handbook/students)).\r
- Both dates also decide whether a child gets a progress report for a quarter: they need to be on the roll for at least 60% of its class days (see [Leavers and late joiners](#/handbook/reports?s=leavers-and-late-joiners)).\r
\r
## Traveling students\r
\r
Families often tell PRA ahead of time that a child will be away. A trip records it once, and every class day inside it shows as A(T) on the register without anyone tapping. Bowen's rule (1 October 2026): traveling students still count as absent in the attendance rate.\r
\r
### Entering a trip\r
\r
From the register:\r
\r
1. Tap the speech bubble beside the student.\r
2. Tap **Mark as traveling**.\r
3. Fill in **First day away**, **Last day away**, **Where** (a city or country).\r
4. Press **Save trip**.\r
\r
From the student window: **Travel** → **Add a trip**, with the same boxes.\r
\r
- **Change the trip** (on the register) or the trip in the student window changes the dates or place. Every day inside it changes at once. **Remove trip** deletes it.\r
- Office accounts can enter trips for anyone. A teacher can enter one for a student whose register they take. Every trip records who made and changed it.\r
\r
### How a trip shows\r
\r
- On the register: a "Traveling:" line with the place and dates under the name, and the Absent button lit in violet as **A(T)**. **Mark everyone else present** skips them.\r
- If the student comes in after all, tap **Present** or **Late**. A real mark on a trip day stands.\r
- Nothing is written into the marks for a trip; A(T) is worked out from the trip each time. Deleting the trip removes the A(T) days.\r
- On the summary and the printout: a column of its own (A(T); on the printed register a T, or X in Vietnamese).\r
- On Home: a "Traveling: …" chip with who is away today. A traveling student counts as registered and as absent in **Attendance today**.\r
\r
## The Home page card\r
\r
**Attendance today** on Home has one row per year group with its bar, "n/n students" and how many are absent, and a status: **Done**, **In progress** or **Not taken yet**. A homeroom year group is labelled as yours. The card's link opens **Attendance**, and each row opens that year group's register. Office accounts see every year group; teachers see their own. The greeting band at the top also counts the classes still to register. At a weekend and on a day the academic calendar closes, the card is left out and the band says "No classes today" with the next class day (since 25 December 2026). On a make-up day the band says so, and the day's lessons and the registers stay on the page in case PRA is open; the classes to register are counted once the first student is marked.\r
\r
A trial student on a trial day counts in their year group's numbers, and a year group whose only student that day is on trial gets a row too. Above it, **Trial days and new students** lists who is on trial today and who starts later in your year groups (every year group for the office).\r
\r
## The summary\r
\r
**Attendance** → **Summary** shows the totals for a period.\r
\r
1. Pick a month, a quarter or the academic year. The line under it says how many days the period has in the PRA calendar.\r
2. Pick a year group, or all.\r
3. Read the cards: one per year group with its attendance rate, the number of students and class days, and the absences (with the A(T) days in brackets). Click a card to show only that year group.\r
4. Read the table: each student's Present, Late, Absent, A(T), **Days marked** and **Attendance**.\r
\r
- The rate is present or late out of the days marked. Below 90% shows in amber with a downward arrow.\r
- Students who have left still show in the periods they were marked in, also when nobody is left in their year group.\r
- A class day is a weekday inside a quarter on which anyone at PRA was marked, plus any other day that has marks. A weekday on which nobody at all was marked counts as no class (a holiday). The breaks between quarters are left out.\r
- The on-screen summary shows days marked, not the missing marks. The printout shows the missing marks.\r
\r
## Printing\r
\r
### The attendance printout\r
\r
**Attendance** → **Summary** → **Print summary** opens the printout for the same period and year group.\r
\r
1. Check the period and the year group in the toolbar, and choose **English** or **Tiếng Việt**.\r
2. Press **Print**. It prints on A4, landscape. To keep a copy, choose "Save as PDF" in the print dialog.\r
\r
What it holds:\r
\r
- An overview sheet when several year groups are printed: the totals, each year group, the absences day by day, and the students below 90%. Its **Absences** columns include the traveling days, A(T); on the registers **Absent** and **A(T)** are two columns.\r
- Then one register per year group, with its homeroom teacher from the Schedule. A month shows each day; a quarter or the year shows each month. A dash marks a day with no mark. Days before a student's start date or after their end date are hatched when they have no mark; a mark on such a day still shows and counts.\r
- The "Class days" figure warns how many marks are missing, and each student's row shows their number not marked.\r
- The notes from the register, under each year group.\r
\r
Teachers print their own year groups only.\r
\r
### Class lists\r
\r
**Students** → **More** → **Class lists** (teachers have the button itself) prints one A4 page (portrait) per class: photo, birthday, allergies and health notes, who to call, and for office accounts the emergency contacts and the people on [Authorized pickups](#/pickups), with anyone who must not collect the child in red. Year groups taught as one class share a page. Each page is marked confidential.\r
\r
### The timetable\r
\r
**Schedule** → **Print**.\r
\r
## The schedule\r
\r
**Day to day** → **Schedule** is the 2026-2027 timetable.\r
\r
### What it shows\r
\r
- **Classes**: pick a class to see its week, with its homeroom teacher and room. A lesson held somewhere else shows that room under it (Cooking: Kitchen).\r
- **Teachers**: each teacher's week, with the room under the class name.\r
- **Rooms**: pick a room to see a week with its dates: which class is in it, the lesson and the teacher, bookings, and whether it is free now. Anyone with a staff login can book a room for a date. See **Rooms** and **Booking a room** below.\r
- **Duty**: the playground and gate duty roster.\r
- A "now" marker follows the clock on today's column.\r
\r
Everyone can read it; office accounts can change it; every staff login can book a room for a date.\r
\r
### What it feeds\r
\r
- Progress reports take the homeroom teacher's name from the class a year group belongs to on the Schedule.\r
- The attendance printout prints the same homeroom teacher on each register.\r
- Home takes **Today's lessons** from it, for anyone who is on it, with the room after the class. A lesson moved by today's room booking shows its new room first, in bold, with a pin; the person's own bookings today are in the list too, with a calendar mark.\r
- The Teachers page compares it with the Teachers rows: **Add n homerooms from the schedule** offers to give a homeroom teacher the right to write those homeroom parts, and "Who teaches what" flags the gaps.\r
\r
> **Careful:** if the homeroom teacher of a class changes, change it on the Schedule as well as on the Teachers page, or the next progress reports print the old name.\r
\r
### Editing it\r
\r
1. **Schedule** → **Edit**.\r
2. Change what is needed: **Add class**, the class details (name, year groups, homeroom teacher, room), or the rows of a class. A row is either one lesson per day or the same all week (routine, homeroom, break, lunch). Rows can be added, edited, moved and removed.\r
3. Press **Save**. If someone else saved while you were editing, both changes are kept; if you both changed the same class or list, it asks whose to keep (22 December 2026).\r
\r
- **Built-in schedule** puts back the timetable that ships with the app, after a confirm, and replaces every edit made on this page.\r
\r
### Rooms\r
\r
The Rooms view is built from the class timetables, so it cannot disagree with them. A lesson is in:\r
\r
1. the room typed on that lesson, if there is one;\r
2. otherwise the room its lesson name is always held in (Cooking: Kitchen; Movement & Exercise and Movement: Courtyard; Science Workshop and Maker Space: Art room (1.5));\r
3. otherwise its class's own room.\r
\r
Homeroom is in the class's room. Breaks, lunch and arrival take no room unless one is typed on the row. A lesson several classes share (same name, same teachers, same time) shows once with every class, such as **Year 7 + Teens** for Maker Space.\r
\r
At the top of the Rooms view:\r
\r
- The rooms, one line per building level (Level 1, Level 2, Level 3, then Other for the kitchen and the courtyard). A room that is a class's own room shows the class after its name.\r
- **Two things in one room at the same time** lists every clash, and the cells are red. Click a line to open that room.\r
- **No room set yet** names the classes with no room of their own. Their lessons appear in no room until one is set.\r
\r
To change rooms, press **Edit**, then:\r
\r
- A class's own room: **Classes** → the class → **Class details** → **Room**.\r
- One lesson somewhere else: **Classes** → the pencil on that row → the **Room** box beside the day. Leave it blank for the usual room, which shows in grey.\r
- **Rooms** → **Add room**, or a room → **Room details**: its name (renaming changes it everywhere), what it is used for, its **Level**, and **Lessons always held here** (lesson names exactly as on the timetable, separated by commas). **Remove room** takes it off the list with its bookings.\r
- **Rooms** → a room → **Other bookings in this room**: room use every week that is not a class lesson, such as a club, a visiting teacher or a science lab: time, days, who, and an optional note ("Y7 Science lab"). The note is what the room's week shows, with who booked it underneath.\r
\r
Press **Save** when done.\r
\r
### Booking a room\r
\r
For a one-off change on one date: a room for a meeting, a test or a club, or a class moved to another room for a lesson (rain, a leak, a room needed for something else). Every staff login can book, teachers as well as the office, without **Edit**.\r
\r
1. **Schedule** → **Rooms**. The arrows above the room pick the week; **This week** comes back. The days show their dates.\r
2. Press **Book a room**. It starts with the room on screen and the day picked.\r
3. Fill in the **Date** and the time (**From**, **To**), or pick one from **Or pick a lesson time**.\r
4. To move a class, tick it under **Class moving into this room**. That day, its lessons in that time show in the booked room, and its usual room shows the lesson crossed out with **Moved to** the new room. The usual room is free only for the time of the booking.\r
5. The room list shows every room as **Free** (green) or with what is in it then (amber). Pick one.\r
6. **Who** starts with your name; **What for** is optional ("Parent meeting"). Press **Book**.\r
\r
A room that is in use then can still be booked: a box names what is in it and asks first, and both then show red as a clash on that day and in the list at the top. A class's own lessons do not count against it when that class is the one moving.\r
\r
Under the room's week, **Bookings this week** lists that room's bookings. The person who made a booking, and the office, see a pencil there (or click the booking in the week): change it, or **Cancel booking**. Others see it but cannot change it.\r
\r
The regular weekly bookings (the Thursday Year 7 science lab, Landon on Friday) are not here: they stay under **Edit**, as above.\r
\r
Behind it: the bookings are in the \`adm_room_bookings\` table (\`supabase/updates-2026-12-16-room-bookings.sql\`, run on 16 December 2026). Without that table, **Book a room** does not show, and office accounts see a note naming the file. The code is in \`src/lib/roomBookings.js\` and \`src/lib/schedule.js\` (\`roomWeek\`, \`roomsAt\`, \`teacherDayOn\`). A booking keeps the room name it was made with: if a room is renamed under **Room details**, its earlier bookings stay under the old name. <!-- allow -->\r
\r
Where the rooms came from: Ms. Hien's answer of 14 December 2026 (email "Room for each class / Phòng học của từng lớp") lists every room by level.\r
\r
| Level | Rooms |\r
|---|---|\r
| 1 | Room 1.1 (Ms. Hien's room), Room 1.2, Room 1.3 (Nursery), Room 1.4 (Kindergarten), Art room (1.5) |\r
| 2 | Room 2.1 (Year 5), Room 2.2 (Year 2-3), Room 2.3 (Teens), Teacher room, Room 2.4 (Year 7), Library, Room 2.5 (Year 1) |\r
| 3 | Room 3.1 |\r
| Other | Kitchen (Cooking), Courtyard (PE), from Bowen on 10 December 2026 |\r
\r
She wrote "Year 3" for Room 2.2; that is the Year 2-3 class. The art room's weekly bookings come from the "Schedule 2026-2027" sheet's "Room's schedule" tab (Mr. Seth Monday, Wednesday and Friday 13:15, Mr. Bowen Thursday, Landon Friday 9:30-11:00); Bowen corrected his Thursday booking to 8:30-9:35, for a Year 7 science lab.\r
\r
> **Careful:** Years 2-3 and Year 5 have most afternoon lessons together (same lesson, same teacher, same time). Each class's lessons show in its own room, so those lessons appear in both Room 2.1 and Room 2.2. Once the office knows which room the joint lessons use, type that room on those rows of the other class (Edit → Classes → the pencil on the row → Room).\r
\r
### Where the timetable lives\r
\r
There are two copies:\r
\r
- The **built-in** timetable is in the code, in \`src/data/schedule.js\` in \`C:/Users/sbowe/admin\`. It was made from the "Schedule 2026-2027" spreadsheet. Claude edits it, and a deploy makes it live.\r
- The **saved** copy is in the database. It exists only once someone has pressed **Save** on the Schedule page, and from then on it is the one everyone sees.\r
\r
On 16 November 2026 the live database had no saved copy. By 10 December 2026 it had one (the 10 December backup has a \`schedule\` row in \`adm_settings\`), edited on the page: Ms. Vi in most of Ms. Thắm V's Years 2-5 afternoon lessons, Ms. Duyen added to Friday Cooking, and duty changes. So a change to the built-in timetable now shows only after **Built-in schedule** and **Save** are pressed, and that would also undo those edits: make the change on the page instead. The rooms are the exception: a saved copy from before rooms existed takes the built-in room list, lesson rooms and bookings until someone presses **Save**, and its classes with no room take the built-in class's room (the live copy had rooms only for Nursery and Kindergarten, so Ms. Hien's rooms for the other five classes come in this way). On 10 December 2026 Year 7's Science (now 8:45) and Math (now 10:45) were swapped, on the page and in the built-in timetable (Bowen).\r
\r
The built-in timetable was last brought in line with the spreadsheet on 16 November 2026, from Hien's and Seth's answers of 12-13 November: Year 7 Think Smart and Science Workshop, the Teens' 11:35 and last lessons, the Years 2-5 afternoons (the sheet's "Year 1-6" tab is the one to follow), and Ms. Vi on the late-arrivals gate at 8:30 and the pick-up gate at 15:15.\r
\r
> **Ask Claude:** "From Monday, Year 5's Science lesson moves to Thursday afternoon. Update the built-in schedule in The Current, deploy, and tell me whether I then need to press Built-in schedule and Save on the Schedule page."\r
\r
A new academic year needs a new timetable, and the Teachers page buttons read the 2026-2027 staff list. Attendance keeps every earlier year's marks, and the summary's list of months and quarters follows the calendar saved in Settings. See [The year at PRA](#/handbook/the-year).\r
\r
## ECAs\r
\r
ECAs are the after-class activities. Each quarter is a **term** with its own dates and times (Quarter 2 2026-2027: Monday 26 October to Wednesday 2 December, 3:30 to 4:15, pick-up at 4:15). Each term has its own **activities**, each with a day of the week, the teacher who runs it and the year groups it is open to. Families still sign up on a Google Form each quarter; the lists then live on the **ECAs** page. The ECA register is kept apart from the daily register: it never changes anyone's attendance rate.\r
\r
### The ECAs page\r
\r
The page opens on the current term (or the next one, before it starts). From the top:\r
\r
- **The term card:** its name, dates, times and note, where it stands ("Starts in 5 days", "Week 2 of 6", "Finished") with a bar along the bottom, and how many activities, students and weeks it has. Each activity meets once a week, so the page counts in weeks.\r
- **The week:** Monday to Friday side by side. Each day has its own colour (Monday blue, Tuesday violet, Wednesday green, Thursday amber, Friday red), and each activity sits under its day as a tile in that colour, with its teacher, year groups and how many are on the list. A day with no activity reads "No ECA". Today's day is shaded green. The same colours are used for that activity everywhere else on the page.\r
- **The term calendar:** one short row per week, with the date of each day that has an ECA and its activities. A tick means the register was taken, "3/5" that part of it was, and a red warning that the day has passed with no register. Days PRA is closed read "PRA closed". This week's row is shaded green. Click an activity to open its register on that day.\r
- **To check** (office accounts): one line per student who needs a second look (see [The lists](#/handbook/attendance?s=the-lists)), with the activities they are on.\r
- With more than one term, a picker at the top switches between them.\r
\r
### Setting up a term\r
\r
Office accounts and the head teacher do this, once a quarter.\r
\r
1. On **ECAs**, press **New term**. Fill in the name (for example "Quarter 3"), the first and last day, the start and end time, and a note such as "Pick-up at 4:15" (it prints on the register).\r
2. Under **Start with the activities of**, pick last quarter to copy its activities (names, days, teachers, year groups; never the students), or "None" to start empty.\r
3. Press **Add activity** at the top of the page for each new one, or open a tile and press **Edit activity**: the name in English and Vietnamese, the day, the teacher, the year groups (from one year group to another, or "And up"), the room and what students do.\r
\r
- The weeks an activity meets are worked out from the term's dates and the activity's day, leaving out the days the academic calendar marks as closed. Only office accounts and the head teacher add, change or delete terms and activities; teachers cannot.\r
- Deleting a term deletes its activities, their lists and their registers. Deleting an activity deletes its list and register. Neither can be undone.\r
\r
### The lists\r
\r
Open an activity, then **Students**.\r
\r
- **Add students** lists the enrolled students in the activity's year groups first. **Show other year groups** shows everyone else, marked "Not in its year groups"; Nursery is marked in red.\r
- A half-day student goes onto the **Waiting list** when added, as the sign-up form promises. **Off the waiting list** moves them onto the register.\r
- Each student has a note for the teacher: who collects them, a health point, anything else.\r
- A student on two activities in the same term is marked "Also on ...". The form says one activity each to start; the office decides.\r
- On the ECAs page, office accounts see a **To check** card listing every student with one of these marks, once each.\r
\r
> **Ask Claude:** "The ECA sign-ups for Quarter 3 are in. Read the responses on the Google Form, match each child to a student in The Current, tell me anything unclear, and give me the lists to load."\r
\r
For Quarter 2 Claude matched the form's 16 responses to 18 students and wrote the lists as a database file to run once (\`eca-q2-2026-lists.sql\`, kept in Bowen's Admin Email folder, not in the code, because it names students).\r
\r
### Taking the ECA register\r
\r
1. Open the activity's tile (or an activity on the term calendar). The heading shows the day in its colour, the time, the teacher and the year groups, with three figures under it: how many are on the list, weeks held, and how often students came.\r
2. **Register** opens on today if the activity meets today; on another day it opens on the last week held, so a missed register can be caught up. Each week along the top (Wk 1, Wk 2 ...) has a dot: green taken, amber part taken, red not taken.\r
3. Tap **Present**, **Late** or **Absent** for each student, or **Mark everyone else present**. Tapping the lit mark again takes it off.\r
\r
**Students who have left PRA** show only in the weeks they were marked in, until someone takes them off the list. A student whose start date is still to come shows from that date (since 23 December 2026).\r
\r
**Students who join during the term** count from the day they were put on the list (since 25 December 2026). The weeks before are not theirs: those registers do not wait for them, the summary and the printout show a dash, and **Came** is out of the weeks since. If they did come before that day, open that week and click their name under the register to mark them. Everyone put on the list on its first day counts from the first week, because a list is often typed in after the term has begun. A student moved up from the waiting list counts from the day they were first put on it.\r
\r
**Students absent from the day.** A student marked absent on that day's PRA register, or away on a trip, shows "Absent from PRA this day" (or "Traveling this day") and is already counted **Absent** on the ECA register, in a paler red, without anyone tapping it. **Mark everyone else present** leaves them as they are. If they did come to the ECA (picked up from a doctor's visit and brought back, say), tap **Present** or **Late**: that mark is kept, and the line reads "came to the ECA". Nothing is written into either register for this: change the day's mark or the trip and the ECA register follows, and an ECA mark never changes the day's register.\r
\r
- The teacher who runs the activity and the office take its register. Other teachers can read it.\r
- Waiting-list students are not on the register.\r
\r
### The ECA summary and printout\r
\r
- **Summary** has one row per student and one column per week: a tick for present, L for late, A for absent (T and V in Vietnamese); a pale A is a student absent from PRA that day and not marked on the ECA register. **Came** counts present and late out of the weeks held so far; today counts once someone is marked. A student taken off the list still shows, marked "no longer on the list", if they had marks.\r
- **Print register** prints one A4 page with the students, their allergies, a box per week (marks already taken filled in, and a pale A for a day's absence) and the waiting list. **Print all registers** on the ECAs page prints every activity of the term, one page each.\r
\r
## The staff log\r
\r
The staff log is the office's timesheet for everyone on staff, teachers or not: who was in, who was away and why, with the times. It replaces Ms. Hien's paper sheet (Bảng chấm công). It is under **Office** → **Staff log** ([open it](#/staff)), for office accounts (the head teacher's login is one). Teachers do not see it.\r
\r
> **Rule:** the staff log and Cover keep their data in their own database tables, set up by \`supabase/updates-2026-12-16-staff-log.sql\` (run by Bowen on 16 December 2026). If a page ever says "Not set up yet", that file needs running again in Supabase; it is safe to run twice.\r
\r
### The people\r
\r
1. Open **People**.\r
2. Everyone on the Teachers page, the office (Mr. Seth, Ms. Hien, Ms. Yvonne, Ms. Nga) and anyone named on the Schedule (Ms. Vi, Ms. Thoa) is there already. Someone new on the Teachers page or the Schedule joins by themselves the next time an office account opens the staff log. (Until 23 December 2026 they had to be added with a button.)\r
3. Click **Add a person** for anyone else: the kitchen, cleaning, security, a driver. Give the title, the name, the job, the usual hours and the days they work.\r
\r
- Write the name as people say it ("Vi", "Thắm V") and pick the title. Title and name together should match the Schedule ("Ms. Vi"), so the log knows which lessons are theirs.\r
- People who join by themselves start with 7:45 to 16:30, Monday to Friday; a teacher with no login (Mr. Chiến) has the days of their lessons. Click the pencil to change the hours, the days or the job.\r
- **Photo:** click the circle beside a name to choose a picture from the computer or phone, click the face, set the size and press **Use this photo**: it is saved at once. In the person's window (the pencil) a photo can also be changed or removed; there it is saved with **Save**. The photo shows on Day, People and the Birthdays page, to office accounts only. It needs \`supabase/updates-2026-12-23-staff-photo.sql\`; until that has run, the circles show initials.\r
- The usual start is what "late" is measured from. The work days decide who is listed on a day.\r
- Someone who leaves: untick **Still working here**. Their days stay on the log. **Delete** removes the person and every day marked for them; it is only there for people you added yourself, because the others would come back.\r
\r
### Marking a day\r
\r
1. Open **Day**. It opens on today; the arrows and the date box go to another day.\r
2. Tap **In**, **Half day**, **Leave**, **Sick**, **Unpaid**, **Absent** or **Day off** for each person, or **Mark everyone else in**, which reads the day again first, so anyone marked on another computer keeps their mark. Tapping the lit mark again takes it off; if it has a time or a note, it asks first, since those go with it.\r
3. Type the time in and the time out if you keep them, or tap the clock beside a box for the time now. A time in after the person's usual start shows "late 12 min". On a half day, coming in from midday is not late.\r
4. The speech bubble opens a note: why someone was away, when they came back.\r
\r
People who do not usually work that day are under **Not working today**; open it to mark one of them. When a teacher with lessons that day is marked Leave, Sick, Unpaid or Absent, the row offers **make a cover** (see Cover below), or shows how much of their cover is done.\r
\r
| Mark | On the month sheet | Counts as |\r
|---|---|---|\r
| In | X | a day worked |\r
| Half day | X/2 | half a day worked |\r
| Leave | P | paid leave (nghỉ phép) |\r
| Sick | Ô | sick (nghỉ ốm) |\r
| Unpaid | KL | unpaid leave (nghỉ không lương) |\r
| Absent | V | absent without notice (vắng không phép) |\r
| Day off | – | not counted |\r
\r
### The month\r
\r
**Month** shows the month as on the paper sheet: one row per person, one column per day, the mark in each cell, weekends and closed days shaded. A small amber dot under a mark is a late arrival, a blue dot a note, and an amber cell a working day not marked yet. Click a cell to change that day. The columns at the end count the days worked (a half day is 0.5), the late days, and the days of leave, sick, unpaid and absent.\r
\r
**Print / PDF** prints the month on A4 landscape: everyone on one grid, then each person's month as on Ms. Hien's sheet, with the times, the notes and the totals. Untick **Each person's times** for the grid only. The printout can be in English or Tiếng Việt.\r
\r
## Cover for an absent teacher\r
\r
When a teacher is away, **Cover** ([open it](#/cover)), under **Teaching**, lists their lessons, homeroom and duties that day from the Schedule, and who covers each one. Everyone on staff can read it; the office and the head teacher make and change it.\r
\r
### Making a cover\r
\r
1. Open **Cover** and pick the day (**Tomorrow** is a button).\r
2. Click **Someone is away this day…** and pick the person. The number beside each name is what they have on the Schedule that day; a name in amber is marked away on the staff log. A name not on the list can be typed.\r
3. Each lesson, homeroom and duty they have that day is listed with the class and the room. For each, choose who covers it. The list puts first the people free at that time (fewest covers that day first), then those teaching or covering then, with what they have, then those away. **No cover needed** is for a class that joins another; the note box says why.\r
4. If the person you choose teaches at that time, a line says so with **Find someone for that too**: it adds their lesson underneath, to hand on. (Mr. Seth covers Year 5 Math, so Ms. Vi takes his Teens lesson.)\r
5. Write a note for the people covering if needed ("Mr. David will send the lesson plans"). Everyone on staff sees it.\r
6. Click **Save**. If the person is on the staff log and not yet marked away that day, pick the mark to set on saving (Leave, Sick, Unpaid or Absent; for part of the day, also Half day).\r
\r
- **Away** can be **Part of the day**: give the times, and only what falls inside them is listed.\r
- **Also away another day…** makes the cover for another date, with the same people where the lessons are the same. Check it and save it on that day.\r
- **From the Schedule again** reads the Schedule again (after a change to the timetable or a room booking), keeping who covers what.\r
- A saved cover for today or later says in amber when it no longer matches the Schedule: a lesson, a class or a room has changed, room bookings included. Nothing changes by itself: press **From the Schedule again**, check who covers what, then save. Past covers say nothing. Only the office and the head teacher see the line.\r
- The chip "5 of 6 covered" counts what has someone, or needs no cover.\r
\r
### Who sees it\r
\r
- The people covering see a **Cover** card on **Home** for the coming week: the day, who they cover, the lesson, the class and the room.\r
- The person away sees who covers each of their classes, on Home and on the Cover page, so they know where to send lesson plans.\r
- The office and the head teacher see every cover of the week on Home, with how much of each is covered.\r
- Changes stay while you look at another day, until you save or press **Undo the changes**. If someone else changed the same cover meanwhile, it asks before replacing theirs.\r
- **Copy for email** copies the day's cover as a table to paste into Gmail (it asks you to save first). **Print** prints it on one A4 page for the staff room.\r
\r
> **Careful:** the cover is built from the Schedule as it is in The Current. If the timetable there is out of date, so is the cover. Fix the Schedule first, then click **From the Schedule again**.\r
\r
## What can go wrong\r
\r
- **A start date in the future.** An Enrolled student whose start date is still to come is on the register, but the summary does not expect them before that date, so missing marks are not flagged. A wrong date (day and month swapped, a typo) hides missing marks. Students shows a "starts later" warning on the row; check the date.\r
- **A Pending student who has started.** They are not on the register and cannot be marked. Set the status to Enrolled on their first day.\r
- **A day nobody took any register.** The summary treats it as a day with no class, not as missing marks. If every register was forgotten on a class day, mark it afterwards: pick that day on **Take attendance**.\r
- **Missing marks.** The printout's "Class days" figure and the "Not marked" column show them. Office accounts can fill them in for any year group.\r
- **A teacher cannot see a year group.** Their Teachers row does not have that year group ticked, or the row is not active.\r
- **Deleting a student.** It deletes every attendance mark and trip they ever had, with no undo. Set them to Past instead (see [Students, families and enrollment](#/handbook/students)).\r
- **A trip with the wrong dates.** Every day inside it reads A(T). Correct the trip; the days follow.\r
- **Two people on one register.** Each tap saves the mark for that student; the last tap wins. **Mark everyone else present** re-reads the day before it marks.\r
`,te=`A progress report is the one-page document each family receives for each child at the end of every quarter. This chapter covers the words used on it, the five levels, the three templates, who writes which part, the writing rules, translation into Vietnamese and printing. Open it two or three weeks before a quarter ends, when a teacher asks how the editor works, and before anyone changes a template or a limit.\r
\r
## What a progress report is\r
\r
- One report per enrolled student per quarter, made and written in The Current on **Teaching** → **Reports**. Its printed title is "Learning Progress Report" ("Báo cáo Tiến bộ Học tập" on the Vietnamese page).\r
- It is always one A4 page. A report set to "English and Vietnamese" also prints a separate Vietnamese page. The two languages are never on the same page.\r
- From top to bottom: the masthead (the logo on the left; on the right the title and one line with the quarter, the school year, the programme and the report date, standing on a blue-to-green rule that starts a little past the logo's wave, under "ACADEMY"); the student's photo (cropped to a circle) with the full name in large type, the nickname in quotes and the year group, beside the homeroom comment, a pale blue panel with a blue rule down its left side, which the homeroom teacher signs at the bottom right (a dash, then "Mr. Caleb"; on a line of its own, or at the end of the comment's last line when the box is tight); the academic areas; the review scores, where the year group has them, beside the learner skills ("How I learn"); the specialist and vocational areas; a band with the key to the five levels on the left (a line per level) and the two signature blocks on the right, each with the person's own signature above the line (from **Setup** → **Signatures**, since 23 October 2026) and the name and role below it; the closing message and the legal line at the foot.\r
- The design since 23 October 2026 (Bowen asked for a bolder, more polished page that keeps its colour): each section is a pale panel in its own colour under a solid title band, with no outline, and rows inside it are parted by thin lines. Each academic area starts with its icon in a white circle, above "Intensive English in", the class name, the teacher and the level, all centred in the name column. The icons are as large as the rows allow (up to 26pt, the same size in every row of a page); spare room on a page goes to them first, and where a page is too full for at least 14pt (Nursery and Kindergarten in Vietnamese with every box full) they are left off. A dark blue tile beside the lead line was tried the same night and turned down ("I wanted the icons over the text not to the side", "too dark"). Names, the title and the headings are in Be Vietnam Pro (the newsletter's typeface), comments in Roboto. The motto ("Learning for Life. Growing Together.") moved from under the logo to the footer (and off the page that afternoon, see below), and the scores table shows a light dash for a score still to come instead of "TBD". A lighter version, with white sections and small step meters for the levels, was tried that night and set aside as too plain. Later on 23 October Seth and Hien chose the five bubbles over the solid level pills (Lily's and Carrot's reports shown both ways): every level now prints as five bubbles, filled up to the level in its colour and white after it, in a pale capsule of that colour with the level's name ("●●●●○ Confident"), on the academic rows, the cards, How I Learn and the key. On Target fills three of the five; the key says it is the goal for this stage. Tested with every box at its limit and at 85%, in English and Vietnamese, for Nursery, Kindergarten and Years 1, 2, 3, 5 and 7: every page at exactly the text size it had before, nothing cut.\r
- Print polish since 22 October 2026: the homeroom teacher's name is the signature under the homeroom comment, no longer a "Homeroom:" line beside the photo; quotes and apostrophes print curly (“Chom chom”, Linnie’s), and the school year with an en dash (2026–2027); the closing message, when it needs two lines, breaks between its two sentences rather than leaving one word on the second line. None of this changes what teachers type. Bowen keeps the purple "Comment:" label on individual comments and the green "Topics covered:" on every course description, the academic rows included (tried without them and in blue that night).\r
- The foot of the page since the afternoon of 23 October 2026 (Bowen's ask): the motto is no longer printed. The closing message ("We celebrate learning in all its forms. Thank you for your partnership in …") took its place at the left of the footer, on one line beside the legal line, or two lines broken between the sentences when a long name leaves no room. The key to the levels moved from under the masthead to the band above the footer, a line per level (bubbles, name and description at 7pt, where the tiles had two lines at 5.9pt), beside the signature blocks, which now have the signature above the line and the typed name and role below it. The room this frees opens up the page: where a page has room to spare, the space between and inside the sections and the line spacing of the comments grow; a full page is spaced as before. Tested with every box at its limit and at 85%, in English and Vietnamese, for Nursery, Kindergarten and Years 1, 2, 3, 5 and 7, and with five real Quarter 1 pages: no page's text came out smaller than before, several came out larger (8pt to 8.25pt), nothing cut. A level name too long for its capsule in a narrow card ("Moving Beyond" with four cards in a row) now closes up the capsule or gives it a line of its own rather than being cut short.\r
- The logo since the same afternoon (Bowen's ask): 126pt wide (66pt before 23 October), set 12pt in from the left margin, at the height of the rule under the masthead (the rule's height falls across its green arcs and the top of its blue wave's crest), with the title and its line standing on the rule. For a few hours that afternoon it was 128pt wide with "ACADEMY" standing on the rule, then 112pt and 120pt with the rule through the wave; Bowen settled on this. The rule has a fixed place on the page (6pt lower than in the morning, with the gap under it closed from 8pt to 4pt), and the logo moves about it, so a change to the logo never moves anything below the rule. Later the same day Bowen did not like the rule cutting through the logo: it now starts 4pt past the tip of the wave's crest, under "ACADEMY", so it never touches the logo's artwork (a first try started it after the whole logo, in line with the homeroom panel, and Bowen asked for it longer), 2pt thick (1.3pt before) with rounded ends, and runs from the light blue of the logo's wave through the brand blue to the green. It grew evenly about the line it ran along, so nothing below it moved: every test page was the same, pixel for pixel, outside the rule itself. The report uses \`public/logo-transparent.png\`, a copy of the logo with its white background made clear; the logo's colours are fully solid (an earlier copy let the rule show through them, when it still ran behind the logo, and was replaced). The student's photo is 52pt across (46pt until the same afternoon; the homeroom comment gave up the 6pt, so the name keeps its width), and the photo and name always sit at least 3pt below the wave: where a short homeroom comment would centre them higher, they move down and the row grows. Tested on every page above: no page's text size changed.\r
- The PDF a teacher sees in the editor's preview is the same file the family receives.\r
- Only Enrolled students get a report. Pending and Past students are not offered when reports are made.\r
\r
## The words used\r
\r
Reports follow the word rules in [Rules and wording](#/handbook/rules). Never write "report card" or "grades", and never call PRA a "school", on a report, in an email about reports or in a message to teachers. <!-- allow -->\r
\r
| Word | What it means at PRA |\r
|---|---|\r
| Progress report | The one-page report for one student and one quarter. |\r
| Learning area | A subject or area on the report: Mathematics, Cooking, Wellbeing. |\r
| Quarter | The reporting period. Never "term": the editor flags it. |\r
| Level | One of PRA's five progress levels, below. |\r
| Assessment, score | Say "assessments" and "scores", not "tests". |\r
| Progress review | PRA's own quarterly assessment in an academic area. Its result is the review score. |\r
| Review score | The raw score typed in ("40/50") and the percentage worked out from it. A decimal comma counts like a point ("42,5/50" is 85%). A percentage over 100 shows a warning beside the score; it is still saved. |\r
| Class reference | The average of every review score entered for that area in the year group that quarter, the student's own included, printed beside the student's score. The Current works it out each time a report is shown or printed, so it is always up to date. |\r
| Summative | The end-of-year assessment. Its score appears on the last quarter's report only. |\r
| Course description | One short text per year group and learning area saying what the class covered. It prints as "topics covered". |\r
| Homeroom comment | The homeroom teacher's comment on the whole child. |\r
| Learner skills | The rated skills under "How I learn". |\r
\r
## The five levels\r
\r
Every learning area and every learner skill gets one of five levels. The key at the foot of every report, beside the signatures, prints each level with its bubbles and its description, so parents read the same words teachers chose from and see what each number of filled bubbles means.\r
\r
| Printed order | Level | Code | Stored value | Vietnamese | Teachers see | Printed in the key |\r
|---|---|---|---|---|---|---|\r
| 1 | Emerging | E | 1 | Làm quen | With a lot of support | Beginning to develop the skills, with a lot of support. |\r
| 2 | Practicing | P | 2 | Luyện tập | With some help | Building understanding through practice, with some help. |\r
| 3 | On Target | O | 3 | Đạt mục tiêu | Independently: the goal | Secure and independent. The goal for this stage. |\r
| 4 | Confident | C | 5 | Vững vàng | Consistently and skilfully | Consistently strong, even in new situations. |\r
| 5 | Moving Beyond | M | 4 | Vượt mục tiêu | Beyond what is expected | Goes beyond what is expected; ready for extension. |\r
\r
Until 23 October 2026 the Vietnamese names of Confident and Moving Beyond were "Tự tin" and "Nổi trội". "Tự tin" describes the child's character rather than their work, and "Nổi trội" ranks a child against the others; "Vững vàng" and "Vượt mục tiêu" sit beside "Đạt mục tiêu" as steps on one scale. Vietnamese staff have not read the new names yet (not checked since 23 October 2026).\r
\r
### Why On Target is the goal\r
\r
On Target sits in the middle of the scale, with two levels below it and two above. It means the student does what the stage expects, on their own. It is the target for every student, not a middling result. Confident and Moving Beyond are for students who go past it.\r
\r
### Why the stored values run 1, 2, 3, 5, 4\r
\r
The stored value is how a level is saved on each report. It is an ID, not a rank.\r
\r
1. Until 21 September 2026 the scale had four levels: Emerging (1), Practicing (2), Confident (3), Moving Beyond (4).\r
2. On 21 September 2026 a fifth level, "Accomplished", was added between Confident and Moving Beyond. It took the next free value, 5.\r
3. On 22 September 2026 Bowen renamed the levels. Value 3 became On Target, the goal. Value 5 became Confident.\r
\r
A level a teacher entered as the old "Confident" therefore reads On Target now, which is what it meant.\r
\r
> **Rule:** never change a level's stored value once reports use it. To rename a level, change its name in Report settings and leave the value alone.\r
\r
### Turning a score into a level\r
\r
There is no center-wide rule for this. As an example, these are the bands Bowen used for his own Year 7 Mathematics and Science in Quarter 1 2026:\r
\r
| Score | Level |\r
|---|---|\r
| 93% and above | Moving Beyond |\r
| 85% to 92% | Confident |\r
| 65% to 84% | On Target |\r
| 40% to 64% | Practicing |\r
| Under 40% | Emerging |\r
\r
## The templates\r
\r
A template is the set of learning areas one stage's reports contain. The template follows the student's year group, except for Global Program students, who get the Global Program template (see [Global Program reports](#/handbook/reports?s=global-program-reports)).\r
\r
| Template | Year groups | Academic | Specialist | Vocational | Review scores |\r
|---|---|---|---|---|---|\r
| Early Years | Nursery, Kindergarten | Intensive English in Communication & Language, in Math Topics, in Understanding the World | Applied English, Intensive English in Cooking (longer comments) | Intensive English in Physical Development (an individual comment), in Expressive Arts & Design | None |\r
| Primary | Year 1 to Year 6 | Intensive English in Math Topics, in Science Topics, English Literacy | Intensive English in Art & Crafts, in Cooking, in Master Minds (Year 1 only) | Intensive English in Technology, in Wellbeing (Years 2 to 6), in Everyday Life (Years 2 to 6; the Everyday Experts class), in Presentation & Play (Year 1 only), in Movement (a fixed description) | Years 4 to 6 only |\r
| Lower Secondary | Year 7 to Year 9 | Intensive English in Math Topics, in Science Topics, English Literacy | Intensive English in the Art of Science, in Social Studies, in Movement (Year 7, Mr. Caleb's comments) | Intensive English in Everyday Life (the Executive Function class), in Technology, in Wellbeing | Every year group |\r
\r
- Early Years prints its own headings: "Areas of Learning" over the academic areas and "Physical & Creative Development" over the vocational ones. It has its own learner skills: Learning & Independence, and Personal, Social & Emotional, six skills each.\r
- Since 19 October 2026, Early Years has Cooking beside Applied English under Specialist Learning, and Physical Development has an individual comment for each child instead of a class description. Physical Development still prints in the green "Physical & Creative Development" band, in a wider card beside Expressive Arts & Design, which keeps its class description. With every box full the page prints at 8pt, the same as Years 1 to 7. Before that, Applied English was one full-width card.\r
- Primary and Lower Secondary share the learner skills: Foundational Learning Skills (Ready to Learn, Follows Instructions, Creativity, Grasps New Ideas, Continues to Try) and Social & Emotional Learning (Manages Emotions, Positive Relationships, Strong Sense of Identity, Motivation to Learn, Adaptability).\r
- Years 1 to 3 have no review scores, so their learner skills print at full width.\r
- Since 20 October 2026 the academic areas print with last year's names, "Topics" with a capital since 22 October: "Intensive English in Math Topics", "Intensive English in Science Topics" and "English Literacy" (see [Rules and wording](#/handbook/rules)). In the narrow scores table Mathematics and Science print as "Math Topics" and "Science Topics". The names and the scores-table labels (**Name in the scores table**) are set in Reports → Settings.\r
- Since late on 22 October 2026 every area except English Literacy and Applied English follows the same pattern, Early Years included, so all reports read alike: "Intensive English in Technology", "in Social Studies", "in the Art of Science", "in Cooking", "in Art & Crafts", "in Master Minds", "in Communication & Language", "in Physical Development" and so on. Year 7's Executive Function and the Everyday Experts class of Years 2 to 6 both print as "Everyday Life". For a few hours that day the vocational classes were "Intensive English in Life Skills: Technology", and Nursery and Kindergarten printed "Mathematics" for about an hour. A template can still rename an area for its year groups with \`areaNames\` in \`defaults.js\` (not in Report settings); none does.\r
- **The small line.** "Intensive English in" (in Vietnamese "Tiếng Anh tăng cường theo chủ đề", "nâng cao" until 23 October 2026) prints as a small coloured line above the class name, which prints big: on the academic rows, the specialist cards and the vocational cards alike, so the big names read Math Topics, English Literacy, Social Studies, Cooking, Technology. A "the" goes on the small line ("Intensive English in the" over "Art of Science"). Every card of a band leaves the same room for the line, so the class names line up. A name in Report settings with a colon ("Life Skills: Technology") splits at the colon instead; any other name prints whole. With every box full, Year 7 in Vietnamese sets comments at 7.75pt instead of 8pt; nothing is cut, and every other page prints as before.\r
- A long name wraps onto two lines, a little smaller, in the name column and in the scores table instead of being cut; every academic row then shows its icon at the same, smaller size. With every box full the page still prints at the same size as before.\r
\r
### The three tiers\r
\r
| Tier | On each student's report | What the teacher writes |\r
|---|---|---|\r
| Academic | Level, review score (where the year group has scores), an individual comment | A comment for each student, plus one course description for the year group |\r
| Specialist | Level and an individual comment | A comment for each student |\r
| Vocational | Level | One course description for the year group, no individual comment |\r
\r
A vocational area can be ticked in Report settings to take an individual comment instead of the course description. It still prints with the other vocational areas. Early Years Physical Development is the only one.\r
\r
A vocational area can instead have a **Fixed course description** in Report settings. That text prints on every report with the area, every quarter, under "Topics covered:" like the other course descriptions, and teachers only pick a level. Movement is the only one (since 22 October 2026; trimmed that evening to about 250 characters, the length of the others). Leave the box empty for a description written each quarter.\r
\r
Such an area can still be a specialist area in some year groups: **Specialist area instead in** in Report settings, under the fixed description, ticks them. There the area takes a level and an individual comment on each student (up to 550 characters, like the other specialist areas) and prints with the specialist cards. Movement is ticked for Year 7 only: Mr. Caleb writes a comment on each Year 7 student, as before 22 October, while Mr. Chiến's Years 1 to 6 keep the fixed description. Comments typed before a change like this stay saved and print again once the year group is ticked.\r
\r
On the Teachers page and in the editor, a violet speech-bubble icon means "comments to write" and a green page icon means "a course description to write". An academic area has both. An area with a fixed description shows a grey "Level only" tag.\r
\r
### Master Minds, Movement and Social Studies\r
\r
- **Master Minds** is a specialist area for Year 1 only, added on 2 October 2026 (To-Do #43). Its Vietnamese name, "Tư duy & Giải đố", has not been read by Vietnamese staff (not checked since 15 October 2026).\r
- **Movement** has had no individual comments since 22 October 2026 (Bowen's request). It prints in the green Vocational Learning band with a level and this fixed description, from Reports → Settings:\r
\r
  > Developing physical coordination, agility, dexterity, and body awareness through warm-ups, stretching, movement activities, and collaborative games. Students practice adapting to changing situations, quick thinking, problem-solving, and teamwork.\r
\r
  The Vietnamese version ("Phát triển khả năng phối hợp ...") was written by Claude and has not been read by Vietnamese staff (not checked since 22 October 2026). Years 2 to 7 now have four vocational cards. Where a teacher's name would be cut beside the level in those narrow cards ("Mr. Caleb & Ms. Thắm V" on Technology), the level moves to a line of its own. With every box full each page prints at the same size as before.\r
- **Movement** in Years 1 to 6 is taught by Mr. Chiến, who has no login on purpose. His row on the Teachers page has a stand-in instead of an email address. Reports print his name, and Seth gives his levels.\r
- **Movement** in Year 7 is Mr. Caleb's.\r
- **Social Studies** (Year 7, Ms. Kiu) was called History until 22 October 2026. Its key on the Teachers page and in saved reports is still \`history\`, so existing links and reports carry on. Its Vietnamese name, "Khoa học xã hội", has not been read by Vietnamese staff (not checked since 22 October 2026).\r
- Reports are drawn from the current settings, so a Quarter 1 report printed again now shows Movement's description in place of its Quarter 1 comment, and "Social Studies" in place of "History".\r
- When an area is added to a template after a quarter's reports exist, the year group's card on the Reports page shows a button **Add … to N reports**. The head presses it once for each year group.\r
\r
### Partial-day students\r
\r
A student who arrives after the morning lessons has an arrival time on their record (Students → the student → Enrollment → partial-day arrival time). The morning is when the academic lessons happen, so a partial-day student's report has no academic areas. The editor's header says "Partial day, from" and the time. This is intended. On the printed page the time shows under the year group ("Afternoons from 11:35"), and since the page has less to say, each section grows only a little and the rest is left as white space above the level key and signatures.\r
\r
### Global Program reports\r
\r
The Global Program is the short-term program (3 weeks to 3 months). Its students get their own report, the **Global Program Report**, built on 18 November 2026 from Seth's questions for the Global reports (Google Chat, 6 November 2026). Later that day Bowen asked for it to be redesigned around those questions ("it doesn't need to look so much like the main student templates"), with a separate next steps box and English ratings in place of the learner skills. On 19 November 2026, with two students' reports as the example, he asked for less writing, grouped by teacher: "group by teacher and have one written comment from each teacher (except for Mr. Chiến who does movement)", and "presentation and play should be a level like movement".\r
\r
- **Who gets it.** A student whose **Program** is Global Program, whatever their year group. The other templates leave these students out, and Create reports names them.\r
- **The dates decide the Program** (since 11 December 2026, Bowen: "we will actually smartly take the program from the number of days they are enrolled ... whatever our cut off is for reports"). A student with a start date and an expected end date whose stay is on the roll for under 60% of every quarter it touches is Global; a stay that reaches 60% of any one quarter is Regular and gets that quarter's year-group report. So every short stay gets one report or the other, and nobody has to set the Program by hand. Checked against Bowen's choices for Quarter 2: a stay of 26 October to 13 November 2026 (15 of 45 days) is Global, 20 October to 17 December (42 of 45) is Regular, 25 November to 17 December (17 of 45) is Global. A student with no end date keeps the Program chosen in their window (Regular unless someone chose Global), so give every short stay its end date. Details: [The student window](#/handbook/students?s=enrollment).\r
- **The page, top to bottom.**\r
  1. **Title and stay.** "Global Program Report", with the stay's dates, its length in weeks and the report date: "2 November – 11 December 2026 · 6 weeks · 11 December 2026". The dates are the student's start date and expected end date (Students → the student → Enrollment); without an end date the line reads "From 2 November 2026".\r
  2. **The student and "About Mai's stay"**, the homeroom teacher's comment, in the top right beside the name (up to 500 characters). Optional from 18 November 2026; since 19 November 2026 it always prints (Bowen: "return the homeroom in the top right and it looks better").\r
  3. **English in Class**: Seth's questions 2 and 3 as eight ratings, given by the homeroom teacher with the five levels. English Language: Vocabulary; Grammar and sentence structure; Reading comprehension; Explaining ideas in English. Communication and Participation: Follows instructions; Asks and answers questions; Speaks with confidence; Takes part in class activities. Nursery and Kindergarten instead rate the learner skills of their own Early Years report, under **How I Learn**: Learning & Independence and Personal, Social & Emotional, six skills each, the same questions as on their regular reports (Bowen, 19 November 2026; from 18 November they had six English ratings of their own). Report settings can give them a list of their own instead. Optional.\r
  4. **Teachers' Comments**: one row for each teacher (since 19 November 2026; until then one row for each subject). On the left the icon of the teacher's first class (Bowen: no person icons) and their name; on the right the teacher's one **comment** on the child in all those classes (Seth's questions 1 to 3: understanding, English, communication and taking part) and, in a green box under it, **Next steps** (question 4: progress over the stay, strengths, what to work on), then the teacher's classes, two or three to a line, each with its icon, name and level (Bowen: under the writing, "a bit better spaced"). The page has wider margins at the top and bottom than the regular report (14pt and 12pt more), and room to spare is shared evenly: gaps between the parts of up to 12pt (24pt on a very short page), a little more in the homeroom row and the ratings, and up to 12pt in each teacher's row, half above and half below (Bowen, 19 November 2026: more margin, less dead space). For a Year 1 student, for example: Ms. Solo for English, Math and Science; Ms. Duyen for Art & Crafts and Technology; Mr. Seth for Cooking and Master Minds. For a Year 3 student: Mr. Caleb for English, Math, Science, Art & Crafts, Technology and Everyday Life; Mr. Seth for Cooking; Ms. Kiu for Wellbeing. Who teaches what comes from the Teachers page, with a helping teacher left out as on every report (Ms. Thắm V). Classes nobody is linked to share one comment of their own, written by the head, until each is linked.\r
  5. **Also Joined**: Movement and Presentation & Play, with their level, two to a line, no comment.\r
  6. The level key, the signatures, and a closing line about the stay: "Thank you for choosing Palm River Academy during your time in Hội An. We hope to see Mai again."\r
- **Character limits.** A teacher's comment has the limit of one subject on the regular report, split between the two boxes (Bowen: "split the same total"): a teacher with Math, Science or English Literacy 600 for the comment and 150 for next steps (750 on the regular report); the others 400 and 150 (550); in Early Years 600 and 150 for a teacher with an area of learning, 450 and 150 for the others (600). A teacher's part counts as done with a level for each class, a comment of at least 400 characters (250 for the others) and next steps of at least 40. The comment and next steps are kept on the teacher's first class (the first one with anything written); the other classes need only a level.\r
- **What the teachers see.** Above the comment box, Seth's questions 1 to 3; above the next steps box, question 4, all in his words:\r
  1. Subject Understanding: How well has the student understood and engaged with the concepts, topics, and skills covered in your subject?\r
  2. English Language Development: How has the student used and developed English in your subject? Consider vocabulary, grammar, sentence structure, reading comprehension, and their ability to understand and communicate subject-specific ideas.\r
  3. Communication and Participation: How confidently and independently does the student communicate, follow instructions, ask and answer questions, and participate in classroom activities using English?\r
  4. Progress and Next Steps: What progress have you observed during the student's time in the program? What are their particular strengths, and what areas would benefit from further development?\r
\r
  The editor groups the classes as the page does: under Teachers' Comments a card for each teacher with a level for each of their classes and one comment and next steps box, then Also Joined. A comment written on one of the teacher's other classes before 19 November 2026 stays saved and shows on the card as no longer printed, to copy into the one comment.\r
- **Optional part** (Bowen, 18 November 2026). The English in Class ratings may be left empty: with no level given they are left off the page, and the teachers' comments take the room. Give one rating a level and the whole section prints, the others as empty bubbles; click a level again to clear it. In the editor they are marked "(optional)". The homeroom comment was optional too until 19 November 2026; it is now on the homeroom teacher's task list like any comment (at least 400 characters).\r
- **Making one.** Reports → Create reports, choose the quarter and the **Global Program** template: it lists the Global students whose expected end date falls in that quarter (or before the next quarter starts, so a stay ending in the holidays counts), and makes one report each, however short the stay. A student with no end date yet is listed every quarter from their start. To make one at any other time, for example in a child's last week, choose them under **One student only**: a Global student always gets this template there. With the Global Program template chosen, a student picked under One student only gets a Global Program report whatever their Program, Past students included (since 19 November 2026, for two students whose Program was still Regular).\r
- **Vietnamese.** The page prints in Vietnamese like any report ("Báo cáo Chương trình Global"). Reports → Translate carries each teacher's comment and next steps. The Vietnamese headings, ratings and closing line were written by Claude and have not been read by Vietnamese staff (18 and 19 November 2026).\r
- **Report settings** shows the Global Program template in its own card: its name, title and closing line, the four questions (they can be reworded, and each ticked for the comment or for next steps; they are not printed), the ratings for Years 1 and up, a tick for Nursery and Kindergarten to rate their own report's learner skills (or a list of their own when unticked), and the page's headings. Its areas come from the year-group templates.\r
- **Family emails.** For a family whose reports are all Global Program reports, Reports → Family emails says "Attached is Mai's progress report for the Global Program (2 November – 11 December 2026)" and, in Vietnamese, "... trong thời gian theo học Chương trình Global, 2/11 – 11/12/2026", instead of naming the quarter. A family with a Global child and a regular child gets the usual quarter wording. The Vietnamese wording has not been read by Vietnamese staff (18 November 2026).\r
- **Measured** on 19 November 2026, grouped by teacher, with every box at its limit, at 85% and 40% over, in English and Vietnamese, the homeroom comment and ratings filled, for Nursery, Kindergarten and Years 1 to 7: every page fits with nothing cut: at the limit 9.5pt for Nursery to Year 3, 8.25pt for Year 4 and 8pt for Years 5 and 7 (four teachers' rows), and at least 7pt with every box 40% over (measured again with the wider margins). Comments are set up to 9.5pt on this page (8.25pt elsewhere), as it has less to hold.\r
- **Measured before the grouping** on 18 November 2026 with every box at its limit and at 85%, in English and Vietnamese, for Nursery, Kindergarten and Years 1 to 5 and 7: every page fits, nothing cut, at 8.25pt (Year 1 and Year 7 at 8pt with every box full, where their regular reports print at 7.75pt). Measured again on 19 November 2026, when Nursery and Kindergarten took their own report's twelve learner skills: 8pt at the limit and at 85% in both languages, nothing cut; Years 1 to 7 unchanged. The same with the homeroom comment, the ratings or both left empty, and for a partial-day child (whose page has white space above the key, as a regular partial-day page does). Text 40% over every limit still fits, at 7pt. Regular reports did not change.\r
- Behind it: the template \`global\` in \`src/lib/report/defaults.js\` (\`layout: 'global'\` gives it its own page in \`reportPdfLayout.js\`; Report settings version 18 added the template to saved settings, version 19 replaces a copy saved before the redesign, version 20 drops the first Early Years ratings from a saved copy, and version 21 groups a saved copy by teacher). \`byTeacher\` and \`levelOnly\` on the template, and \`teacherGroups\` in \`src/lib/report/utils.js\`, do the grouping. The next steps are kept in the \`next_focus\` column of the teacher's first class, which regular reports no longer print. A Global report is an ordinary row in \`adm_reports\` with \`template\` = \`global\`, so it needed no SQL.\r
\r
> **Ask Claude:** "Make the Global Program reports for the students leaving this quarter and tell each teacher which classes their one comment covers."\r
\r
### Upper Secondary\r
\r
Upper Secondary students follow their own online courses (Acellus), so there is no Upper Secondary template and no progress report from The Current. Their families get three things each quarter instead, kept on **Reports → Upper Secondary** (the switch beside the page title, since 27 October 2026):\r
\r
- **Homeroom comment**, by Mr. David, the Upper Secondary homeroom teacher.\r
- **Academic comment**, by Mr. Bowen: in general terms, how the student's courses are going (on pace or not, results in broad terms, what comes first next quarter). No percentages or course-by-course figures.\r
- **Acellus transcript**, the PDF downloaded from Acellus for that student.\r
\r
How the page works:\r
\r
- One card per student for the quarter chosen at the top. The students are the enrolled students whose level on the Students list is Upper Secondary, or Year 9 (billed as Upper Secondary in 2026-2027), plus anyone who already has comments for that quarter. Each card is tied to the student's own record, not to a name. It opens on the current quarter, or on the latest one with anything in it while the current one is empty.\r
- Type a comment, then press **Save** on that student's card. Leaving the page with unsaved comments asks first; the browser's Back button saves them instead. Each card shows who saved it last and when.\r
- **Upload transcripts** takes several PDFs at once. Each file goes to the student whose name is in the file name ("Minh Anh Tran - Acellus progress Q1 2026-2027.pdf"). Acellus's own names (AcellusAcademy_Transcript_<number>.pdf) hold no name: drop each of those on the student's card, or press **Choose PDF** there. Check the name inside the PDF first. **Replace** and the bin take a PDF off again.\r
- Who can change what: the homeroom comment, head teachers, the Super Admin and the Upper Secondary homeroom teacher; the academic comment, head teachers and the Super Admin; the PDFs, all of those and the office accounts. Everyone else who can open Reports reads it. The database keeps to the same rules, not only the page.\r
- Behind it: the table \`adm_upper_secondary\` (one row per student per quarter) and the private bucket \`adm-transcripts\` (PDFs only, up to 10 MB), set up by the file \`upper-secondary.sql\` of 27 October 2026 in the \`supabase\` folder (\`updates-2026-10-27-\` before the name). Until that file is run, the page says so.\r
\r
Quarter 1, 2026-2027: Mr. David's comments came by email to admin@ on 23 October. Mr. Bowen's notes were rewritten in general terms on 27 October, and both were put in the page from a file run in the SQL Editor, which matched each comment to an Upper Secondary student on the database by name (only those students, since a younger student shares a first name) and listed any it could not match. The family emails were Gmail drafts in admin@ (one per family, Cc Mr. David and Mr. Bowen), with the two comments in the body and no attachment; the email says the progress report for each academic course will be sent by email. One of the nine students had no draft. The emails do not use the word "Acellus".\r
\r
> **Ask Claude:** "Make the Upper Secondary family email drafts for Quarter 2 from Reports → Upper Secondary."\r
\r
## Quarters and the report period\r
\r
| Quarter | From | To | Reports go out |\r
|---|---|---|---|\r
| Quarter 1 | 4 August 2026 | 8 October 2026 | 23 October 2026 |\r
| Quarter 2 | 15 October 2026 | 17 December 2026 | 15 January 2027 |\r
| Quarter 3 | 5 January 2027 | 24 March 2027 | 9 April 2027 |\r
| Quarter 4 | 25 March 2027 | 4 June 2027 | 3 June 2027 |\r
\r
- These are the 2026-2027 report periods, kept in Report settings. The app picks the current period from today's date.\r
- A quarter that has ended stays the current period until its reports go out, that day included, even once the next quarter has started: Quarter 2 stays current until 15 January 2027, ten days into Quarter 3, so teachers still see the Quarter 2 work they have left (since 3 November 2026; before then the app moved on when the next quarter started). The date is **Reports go out** beside each period in Report settings.\r
- The Home page counts "report parts left this quarter" and lists **Your reports** for that period. The Reports page opens on it, shows its dates on the right, and the buttons **Quarter 1** to **Quarter 4** switch between periods.\r
- A new academic year needs new periods; [The year at PRA](#/handbook/the-year) has the order of work.\r
\r
### Leavers and late joiners\r
\r
Agreed by Bowen and the head teacher on 3 November 2026, and raised from half to 60% by Bowen on 11 December 2026: a child gets a progress report for a quarter when they are on the roll for at least 60% of its class days. The days count from their start date (or the quarter's first day) to their expected end date (or its last day), both set in the student window under **Enrollment**. Days off ill or traveling still count: it is the days enrolled, not the days attended.\r
\r
| Quarter | Class days | 60% | Gets a report if leaving on or after | Gets a report if starting on or before |\r
|---|---|---|---|---|\r
| Quarter 1 | 45 | 27 | 14 September 2026 | 28 August 2026 |\r
| Quarter 2 | 45 | 27 | 20 November 2026 | 10 November 2026 |\r
| Quarter 3 | 45 | 27 | 26 February 2027 | 16 February 2027 |\r
| Quarter 4 | 45 | 27 | 11 May 2027 | 22 April 2027 |\r
\r
- **Create reports** does the counting. With whole year groups it leaves out every child under 60% and lists them in amber with their dates and their number of days.\r
- It includes a child already set to Past whose expected end date falls in the quarter, when they were on the roll for at least 60% of it. A child set to Past with no end date is never included, so give every leaver an end date.\r
- To make a report for a child under 60% as an agreed exception, choose them under **One student only**. The window warns, then creates it.\r
- The 60% rule does not apply to Global Program students: their report covers the stay, however short (see [Global Program reports](#/handbook/reports?s=global-program-reports)).\r
- The same rule sets the Program (since 11 December 2026): a stay with both dates that is under 60% of every quarter it touches is the Global Program, and gets a Global Program report instead of none. A stay across two quarters is Regular if it is at least 60% of either: 18 January to 16 April 2027 (36 of Quarter 3's 45 days, 15 of Quarter 4's 45) gets a Quarter 3 report and none for Quarter 4.\r
- Not yet decided: whether a leaver's report is written in their last week or with everyone else's, and when it is sent.\r
- The closed days come from the calendar in \`src/lib/fees.js\` (\`closed\` and \`makeup\`, the same dates as the website's calendar). A new academic year needs them along with the rest of the calendar.\r
\r
## Who writes what\r
\r
| Who | What they may change |\r
|---|---|\r
| A teacher | The learning areas ticked for them on the Teachers page, year group by year group: level, comment, review score, course description. For their homeroom year groups also the homeroom comment, the learner skills, the report's language and its status. |\r
| The head: Seth, Bowen as Super Admin, and anyone whose Teachers row is ticked "Head teacher (can edit every report)" | Every part of every report, Report settings, Create reports, Translate, and publishing. |\r
| An office account (Yvonne, Hien, Duyen, Nga) | Only a learning area the Teachers page gives them. Duyen has Technology and Art & Crafts in Year 1. |\r
\r
- A teacher's rights come from their row on **Setup** → **Teachers** (head only). The database enforces them, so a part a teacher may not edit cannot be saved, whatever the screen shows.\r
- The homeroom teacher's name on the report comes from the Schedule. The right to write the homeroom parts comes from the Teachers row. The two must agree: "Who teaches what" on the Teachers page flags a homeroom teacher on the Schedule who cannot yet write the homeroom parts.\r
- A teacher with no row sees "You are not linked to any classes yet, so reports are read-only."\r
- Statuses: **Draft**, **Ready to review**, **Published**, **Sent**. The homeroom teacher moves a report to Ready to review. Only the head publishes and marks reports sent, and once a report is published or sent only the head can change it. Sent (since 26 October 2026) means published and emailed to the family.\r
\r
## The cycle each quarter\r
\r
### Two weeks before the quarter ends\r
\r
1. **Setup** → **Teachers** (head): read "Who teaches what". Every learning area of every year group needs a teacher, and every homeroom needs its teacher ticked. Fix gaps with the ticks on each teacher's row.\r
2. **Day to day** → **Schedule**: check the homeroom teacher of each class. The report header and the Homeroom Teacher signature line take the name from here.\r
3. **Students**: check that every child who should get a report is Enrolled and in the right year group, with the right legal first name, the right partial-day time and a photo for progress reports. A child who joined this quarter needs their start date, and a child who is leaving or has left needs their expected end date (see [Leavers and late joiners](#/handbook/reports?s=leavers-and-late-joiners)).\r
\r
### Finding a report\r
\r
**Reports** opens on the quarter being written (since 23 December 2026 in this layout):\r
\r
- **Find a student** takes any part of a name or nickname, with or without the Vietnamese accents ("gia han" finds Gia Hân). It stays filled in when you change the quarter, so one child can be followed from quarter to quarter. Press Enter when one report is left to open it.\r
- The year group menu, and the row of statuses under it (**All**, **Draft**, **Ready to review**, **Published**, **Sent**, each with its number), narrow the list further. Press **All** to see everything again. What you chose stays when you open a report and come back with the arrow at its top left.\r
- A teacher starts on **My classes**; **All reports** shows the rest. An account with no classes, such as the office, sees every report from the start.\r
- Each row has the student, how much is written (point at it for the date of the last change), the status, **Send in**, the report before this one, and **Open**. A teacher also sees their own parts, with a green tick when written and an amber ring when not, and **Write** in place of **Open** while something is left.\r
- **Quarter 1** (or the year, for a report from an earlier one) on a row opens that child's earlier reports at the side, to read without leaving the list.\r
- **...** at the end of a row has **Open the PDF** and, for the head, **Delete this report**, which asks first.\r
- **More** at the top has **Report date** (Super Admin), **Translate** (head and Super Admin) and **Report settings** (head).\r
\r
### Making the reports\r
\r
1. **Reports** → **Create reports** (head). The window "Create progress reports" asks for the **Period**, the **Template** and the **Year groups** (each shows how many enrolled students it has). For a child who joined after the reports were made, use **One student only (optional)** instead. Global Program students are left out of the year-group templates: make theirs with the **Global Program** template (see [Global Program reports](#/handbook/reports?s=global-program-reports)).\r
2. Read the summary line. It names each year group's homeroom teacher from the Schedule and says how many reports will be made. Students who already have a report for that quarter are skipped. It lists in amber the children left out for being on the roll for under 60% of the quarter, and names any child set to Past who is included. From Quarter 2 on, each student's levels from their latest earlier report this year are copied in as the previous levels.\r
3. Press **Create N**.\r
4. Tell the teachers that comments are open.\r
\r
> **Ask Claude:** "Write Gmail drafts in the admin@ inbox to each teacher saying the Quarter 2 progress report comments are open in The Current at https://current.pra.edu.vn/#/reports, what each of them writes, the character limits, and that everything must be ready to review by [date]. CC Seth. Sign them from me."\r
\r
### Writing\r
\r
- Teachers open **Reports** (it starts on **My classes**) or **Your reports** on the Home page. The **Still to write** card comes first: the course descriptions still to write, then the students, each with the parts that are missing, a link to the earlier report and a **Write** button, which opens the report at the first missing part.\r
- Every change saves by itself as it is typed. "Saved ✓" shows for a moment, then "All changes saved" stays until the next edit. A save that fails keeps your text in the box, shows "Not saved yet" with the reason in red, and is tried again every few seconds for about 15 minutes, and at once when the connection is back. This goes on after you leave the page, and closing the tab asks first (22 December 2026). Only the changed boxes are saved, so two teachers writing in different boxes of one report do not overwrite each other. In the same box, the last one to save wins. Leaving the page saves anything still waiting.\r
- When the homeroom teacher thinks the report is complete, they set its status at the top of the editor to **Ready to review**.\r
\r
### Reviewing, publishing, printing\r
\r
1. The head opens **Reports**. **Ready to review** under the quarter buttons counts the reports waiting; press it to list only those. Each year group's card shows its completion bar and "n ready to review · n in draft".\r
2. The head reads each report in the editor with **Preview** open and corrects what needs it.\r
3. On each year group that has review scores, the head checks that every score is in. The class reference beside each score is the average of all the scores entered for that area in the year group that quarter, the student's own included. The Current works it out each time a report is shown or printed, so a late or corrected score changes every report's class reference at once, and the editor shows it under the score ("Class average 82%, from 10 scores in Year 7 so far"). There is nothing to press. Until 24 October 2026 the head pressed a **Class references** button and the figure was saved on each report; the saved figures are no longer used, which is why the Quarter 1 English figures printed before that date differ from report to report.\r
4. Reports set to English and Vietnamese get their Vietnamese now (see [Vietnamese reports](#/handbook/reports?s=vietnamese-reports) below).\r
5. The head sets the reports to **Published**, one at a time in the editor or many at once on the Reports page (see [Changing many statuses at once](#/handbook/reports?s=changing-many-statuses-at-once) below). A published report is locked for everyone but the head.\r
6. The Super Admin sets the date the reports go out: **More** → **Report date** shows the date the quarter's reports have now ("Not the same on every report" when they differ, "Not set" when none has one). It opens a window with a date box, how many reports have which date, and **Set on N**, which writes that date on every report of the quarter in every year group, published ones included. An empty box clears the date. The date prints at the end of the line under the title, top right, in English (23 October 2026) and Vietnamese (23/10/2026). A report created later in the quarter takes the same date, and a homeroom teacher can still change one report's date in its Overview.\r
7. **Print all** on each year group card opens one PDF with every report of that year group, one page per student, in English. When some reports are set to English and Vietnamese, the button reads **Print all (English)** and a second button, **Tiếng Việt (n)**, makes the Vietnamese PDF for those n reports.\r
8. Save each PDF from the print page. The Super Admin's **Setup** → **Settings** → **Export to a folder** also writes every published report as a PDF into \`Reports/2026-2027/Quarter 1/Year 3/\` and so on, inside the export folder. That is the off-site copy (see [Behind the scenes](#/handbook/behind)).\r
9. The PDFs go to the families. Before they do, the office sets **Send in** on every report (below). Quarter 1 2026-2027 went out by email from admin@ on 23 October 2026 (see [Report emails to families](#/handbook/reports?s=report-emails-to-families)).\r
10. Once the emails have gone, the head ticks those reports on the Reports page and sets them to **Sent** (below).\r
\r
### Changing many statuses at once\r
\r
The head (Seth, and Bowen as Super Admin) sees a tick box at the start of every row on **Reports** (since 26 October 2026):\r
\r
- Tick single reports, the box in a year group's header row for that whole year group, or **Select all (N)** above the list for every report on screen. The name, the year group menu and the status buttons narrow what is on screen; a ticked report that is filtered out is not changed.\r
- A bar appears at the bottom of the page: "N reports ticked", then **Draft**, **Ready to review**, **Published** and **Sent**. Press one and every ticked report takes that status. A button is greyed out when every ticked report already has that status. **Clear** unticks them all.\r
- Two cases ask first: marking **Sent** on reports that are not published yet, and setting published or sent reports back to Draft or Ready to review (that opens them to the teachers again).\r
- The ticks clear when the change is saved. If the database refuses some reports, a message says how many and why, and the ticks stay so the button can be pressed again.\r
- **Sent** works like Published: the report is locked for everyone but the head, its parts count as written, and **Export to a folder** treats it as published. **Published** and **Sent** each have their own number above the list, and each year group's line has both.\r
- The database lock for Sent comes with \`supabase/updates-2026-10-26-report-sent.sql\`. Until that file is run, The Current already locks sent reports on screen.\r
\r
### Send in: the language each family gets\r
\r
Each year group's list on **Reports** has a **Send in** column (since 23 October 2026). It says which language each report goes to the family in:\r
\r
- **English**: the email is in English and carries the English PDF.\r
- **Tiếng Việt**: the email is in Vietnamese and carries the Vietnamese PDF.\r
- **Both**: the email is in both languages and carries both PDFs.\r
\r
One click makes the choice, and the chosen language turns white. The year group card's subtitle counts the reports with nothing chosen ("Send in: 5 not chosen"). While a report is being written this stays grey; once a report is published with nothing chosen, its buttons get an amber edge and the count turns amber (since 23 December 2026; before that every unchosen report was amber).\r
\r
- Everyone who can open Reports sees the column. The Super Admin, the Head Teacher (Seth) and the office accounts (Admin) can change it. Teachers see it read-only.\r
- **Tiếng Việt** and **Both** need a Vietnamese page, so they are greyed out on a report set to English only. Set the report to English and Vietnamese in its Overview first. A choice that no longer matches (a report set back to English only) shows amber.\r
- The choice is kept per report, in the table \`adm_report_send\` (one row per report: \`report_id\`, \`lang\` \`en\`, \`vi\` or \`bi\`, and who set it). A new quarter's reports start with nothing chosen.\r
- The email to each family is built from it: see the next section.\r
\r
### Report emails to families\r
\r
**Family emails** on Reports (Super Admin only, since 23 October 2026) saves one Gmail draft per family in admin@'s Drafts for the quarter on screen. Nothing is sent: the office opens each draft in Gmail, reads it and sends it. Run it only once the quarter's reports are approved (for Quarter 1, 2026-2027: by Ms. Xuan, then Seth and Hien).\r
\r
- **One draft per family.** Brothers and sisters in the same family share one email. A child with no family on file gets their own, to the address on their student record.\r
- **To:** the parents' addresses (the family's contacts, then the family's email box). **Cc:** Seth (seth@pra.edu.vn), changeable in the window.\r
- **Attachments:** each child's one-page report, as chosen under **Send in**: English, Tiếng Việt, or both PDFs. The PDFs are made fresh from The Current when the draft is saved, so they carry the latest text, photos and signatures.\r
- **Language of the email:** English when every child's choice is English, Vietnamese when every child's is Tiếng Việt, otherwise both (English first, then Vietnamese). The wording is short: what is attached, what the report shows, reply or call 0968 49 42 45. The English part is signed "Palm River Academy English Center" (Hien, 23 October 2026), the Vietnamese "Trung tâm Anh ngữ Palm River Academy". Click a family's name in the window to read its email before making it.\r
- **What stops a family:** Send in not chosen for a child, Tiếng Việt or Both on a report with no Vietnamese page, no parent address, or a report that is not finished: a missing level, or an empty comment that its template needs (since 23 December 2026). The window names the child and each missing part, e.g. "Math Topics (level, comment)". Optional parts do not stop it, and neither does a comment under its minimum. A report too full to print, or a Vietnamese page with parts still in English, stops that family's draft with a message.\r
- **Test draft to me** makes the first ticked family's email addressed to you only, with no copy and "[Test]" in the subject. Read it in admin@'s Drafts, then delete it.\r
- **Make N drafts** asks to confirm, then works through the ticked families one by one (each takes a few seconds). The first time in a session, Google asks you to sign in as admin@palmriveracademy.edu.vn, as for invoice drafts.\r
- **No duplicates.** Each family's draft is noted on its children's rows in \`adm_report_send\` (who made it and when). The window then shows **Drafted** with a link, and leaves the family unticked. Making it again replaces that draft. If anything the PDFs show changes after a draft was made, the family shows amber: make it again. That is Send in, a level, a comment, the homeroom comment, a course description of the class or the report date (since 25 December 2026; before, only Send in counted). Publishing a report after its draft was made shows it too, so publish first. A report set to Sent is left alone. The window cannot tell a sent draft from an unsent one, so leave families whose email has already gone out unticked: making theirs again saves a second email in Drafts.\r
- The window warns when some ticked reports are not published yet (sent reports count as published). Publish them first unless there is a reason not to.\r
\r
## Writing a report\r
\r
### The editor\r
\r
- The bar at the top: the student's name, year group, quarter and completion; the save indicator; the status menu (homeroom teacher and head); **Previous reports** (below); **Show Tiếng Việt** on a bilingual report; **Preview** on a wide screen; **PDF**, or **English PDF** and **Tiếng Việt PDF**.\r
- The **Writing comments** box gives the legal first name with a copy button, and the rules below. **Hide guidelines** folds it away.\r
- Each text box has a counter with its limit and its minimum, and the wording checker's advice underneath. The browser's spell check is on.\r
- On a report set to English and Vietnamese, the Vietnamese box sits beside each English one.\r
- The report's language is in its **Overview** card: **Reports** → "English only" or "English and Vietnamese".\r
- Text written before 24 September 2026 in the boxes that were removed that day (next focus, "in their own words", experiences) shows as a grey "no longer printed" note, so a teacher can move it into a comment. Those boxes no longer print.\r
\r
### Reading the earlier reports while you write\r
\r
Since 23 December 2026 the editor shows what the student's earlier reports said:\r
\r
- **Previous reports** in the bar at the top carries the quarter ("Quarter 1"), or how many there are. It opens a panel beside the writing, which scrolls on its own and stays open while you type; this computer remembers whether it was open. On a narrow window or a phone it opens over the page, and **Escape** or the cross closes it. The panel and **Preview** take the same place, so opening one closes the other.\r
- With more than one earlier report, choose it at the top of the panel: this year's quarters, then last year's. **Open the PDF** opens the page the family received in a new tab.\r
- **Your parts** come first: the learning areas on your Teachers row for this year group, and the homeroom comment and learner skills for the homeroom teacher. The rest follow in the order of the page. Each area has its level, its score where the year group has one, the comment, the course description and who wrote it. A Global Program report has one entry for each teacher, as one comment covers all their classes.\r
- At each of your own boxes, one line says how that area was last time, such as "Quarter 1: On Target · 45/50 (90%) · Read the comment", and opens the words there. The learner skills show their earlier level in the same way.\r
- Areas are matched by the area itself, so a child who changed year group or template keeps the history of the areas they still have. An area left empty last quarter shows the quarter before it.\r
- "No earlier report" means the student has none from before this quarter. "Earlier reports could not be read" means the reading failed: press **Try again**. The writing is not affected.\r
- Nothing in the panel can be typed in, and nothing there changes an earlier report.\r
\r
Who can read them: everyone who can open **Reports**. A teacher can read every student's reports, whole, for every year group and quarter, drafts included, and the Upper Secondary comments and transcripts. This was already so before the panel; the rule is in the database (\`adm_is_report_staff\`).\r
\r
### Names\r
\r
- Use the student's legal first name, never the nickname, with the Vietnamese accents where the name has them. The printed header shows the full name and, under it, the nickname in quotes. The nickname is left out when it is already part of the name (Anaya Bisht, "Anaya"), accents and capitals aside. A full name too long for one line breaks before the first name ("Bùi Nguyễn" / "Nhã Vy"), or else where the two lines come out most even.\r
- As a report prints, small slips are tidied without changing what is saved: double spaces, a space before a comma or full stop, and a missing full stop at the end of a comment or course description.\r
- For a Vietnamese name, the first name is the last two words of the full name: the full name starts with the family name, and the middle and given names together are the first name.\r
- The legal first name is on the student record: **Students** → the student → **Personal** → legal first name used on reports. If it is blank, The Current works it out from the full name. Check that guess for every name that is not in the usual Vietnamese form before reports are made.\r
\r
### The wording checker\r
\r
Under each box, as the teacher types, the checker gives advice. It never blocks a save. It flags:\r
\r
- the words PRA never uses, listed under "The words used" above;\r
- "tests" (say "assessments") and "term" as a period of time (say "quarter"; "long-term" and "in terms of" are fine);\r
- the nickname written instead of the legal first name;\r
- a Vietnamese name typed without its accents;\r
- in Vietnamese text, the Vietnamese words for the same things (see [Rules and wording](#/handbook/rules)). Since 23 December 2026 that includes the old word for students: write "học viên", or "bé" or "em" for the child.\r
\r
### Character limits\r
\r
| Box | Most characters | Fewest to count as written |\r
|---|---|---|\r
| Homeroom comment | 500 | 400 |\r
| Academic comment | 750 | 650 |\r
| Academic course description ("topics covered") | 120 | no minimum |\r
| Specialist comment | 550 | 450 |\r
| Early Years Applied English, Cooking and Physical Development comments | 600 | 300 |\r
| Vocational course description | 250 | 150 |\r
\r
- Every character counts, spaces included.\r
- Nothing is ever blocked. Below its minimum, the counter turns amber ("too short: at least N to count as written") and the part counts as not written: it stays on **Still to write** and the Home page's task list, and it is left out of the completion percentage.\r
- Above the limit, the counter shows it, and the PDF sets the text smaller and then cuts the end (a red outline in the preview).\r
\r
> **Rule:** the limits are never lowered. Every template was measured with every box at its limit, in English and in Vietnamese, and it still fits one page. If a report ever needs more room, the layout is changed and measured again. The numbers stay.\r
\r
### How Bowen writes a comment\r
\r
These are Bowen's rules for his own subject comments. They are a good model for any teacher who asks.\r
\r
- Open with something positive and end on encouragement. The whole comment stays warm.\r
- Put areas to grow as next steps and habits, with concrete things to do. Never as faults.\r
- Tie the comment to English wherever possible, anywhere in the text. Mathematics and Science are taught in English to students for whom English is a second language, so English is often the real barrier. For example: strong in discussion, and the next step is getting those ideas into written answers.\r
- Never write "next quarter". Write "going forward", or keep it general.\r
- Use the concrete details the teacher gives: what the student enjoyed, what improved.\r
- Aim close to the limit: an academic comment between 650 and 750 characters, nearer 750.\r
- The score prints in its own table, so the comment does not repeat the number. It may explain it, for example blanks left on the assessment.\r
- Let the words match the level. A comment for an Emerging level reads a little less optimistic than one for Confident.\r
- Plain copy: say it once, no flourish at the end.\r
- Check whether the student is a boy or a girl before a pronoun is used, even in a draft.\r
\r
Claude can shape a comment from notes. Claude cannot sign in to The Current, so the finished text is pasted into the editor by a person. (For his own Year 7 class in October 2026 Bowen had Claude put the comments in with a database file instead, which he then ran in Supabase like any other.)\r
\r
> **Ask Claude:** "Here are my notes on a Year 7 student's Science this quarter: [notes]. She is a girl. Write the progress report comment in Bowen's comment style, between 650 and 750 characters, and tell me the exact count."\r
\r
## The PDF\r
\r
- One A4 page, always. English and Vietnamese are separate PDFs. Bowen's words, 15 September 2026: "I WANT ONE PAGE REPORTS."\r
- The PDF is made in the browser, with real text that can be selected. The same file is the editor's preview, the print page and the download.\r
- Each box has a fixed place on the page. Text that is too long for its box is first set a little smaller, then cut with "…".\r
- The preview marks problems on screen only; the marks never print:\r
\r
| Mark | Meaning | What to do |\r
|---|---|---|\r
| Red outline | The box is too full and the end is cut off. The note names the boxes. | Shorten the text in that box. |\r
| Amber outline (Vietnamese page) | This part has no Vietnamese yet and prints in English. | Translate it (next section). |\r
| Grey note "set a little smaller than usual" | The comments are a size smaller to fit. Nothing is cut. | Nothing to do. |\r
\r
- The file name holds the student's name, the quarter, the academic year and the language.\r
- The photo is the student record's "Photo for progress reports", cropped to a circle.\r
- The signatures are the ones saved under **Setup** → **Signatures**: the homeroom teacher's (from the Schedule) and the Head of Academy's, each matched by title and name ("Mr. Caleb", "Ms. Thắm N"). They print above the signature line, with the typed name and role below it, redrawn a little bolder in dark ink so they read as pen on paper. Someone without a saved signature gets the typed name only. Office accounts and head teachers can read every signature, so their PDFs show both; a teacher can read only their own, so a teacher's preview shows only theirs. A new signature reaches the PDFs within about five minutes. If the signatures cannot be read (a dropped connection), the app tries again; failing that, it uses the copy it read a few minutes before, and with none the PDF is not made and a message says to try again (since 3 November 2026; before then such PDFs printed blank signature lines without a word).\r
\r
> **Rule:** a report never spills onto a second page. If one ever does, it is a fault in the layout. Ask Claude to fix it, and to test every template with every box at its limit in both languages before deploying.\r
\r
## Vietnamese reports\r
\r
A report is translated when its language is set to "English and Vietnamese". The translation is done in the Claude desktop app, on the Claude plan. The Current never sends report text anywhere.\r
\r
> **Rule:** no Claude API key, ever, and no paid API billing. Bowen chose this on 15 September 2026 and repeated it on 1 October 2026. There is no "translate" button that calls Claude; the file goes through the desktop app by hand.\r
\r
### The translation file\r
\r
1. **Reports** → **More** → **Translate** (head and Super Admin). The window is "Translate reports with Claude".\r
2. Step 1, **Download the English**: choose the period and year group. By default the file holds the parts that still have no Vietnamese, and those whose English has changed since they were translated (23 December 2026); a line beside the button counts both. Press **Download file**. It is a JSON file of the English text, with the rules, a glossary and each part's character limit inside it. Since 23 October 2026 (file version 2) it also gives the teacher who wrote each part, so Claude writes "thầy" or "cô", and the pronoun for the child ("bé" in Nursery and Kindergarten, "em" from Year 1), and its rules are the ones used for the first Vietnamese reports (below). A part whose English has changed goes out with the earlier English and the earlier Vietnamese beside it (file version 3), and Claude is asked to change only what the new English needs.\r
3. Step 2, in the Claude desktop app: start a new chat, attach the file, and send the message the window gives (its **Copy** button copies it). Claude returns a file with the Vietnamese filled in. Download it.\r
4. Step 3, **Upload Claude's file**: **Choose file** and pick it. The app says how many parts it will fill in and lists the ones with a warning: over the character limit, English changed since the file was made, not found, a word on the banned list, the nickname used.\r
5. Read the warnings. Nothing can be left out one by one: if a part looks wrong, have the file corrected and pick it again. Existing Vietnamese is replaced only if you tick **Also replace Vietnamese that is already written**. The parts that went out because their English had changed need no tick, unless somebody has edited their Vietnamese since the file was downloaded. A part that comes back with the same Vietnamese counts as still right.\r
6. Press **Fill in N parts**. Only the Vietnamese boxes are written, so a teacher typing on the same report loses nothing.\r
\r
### When the English changes after the translation\r
\r
Since 23 December 2026 each Vietnamese box remembers the English it was made from.\r
\r
- When the English is edited later, the **Tiếng Việt** line on that card turns amber: "English changed since", with a count when the card has more than one box ("English changed since: 1 of 2"). Before this it went on saying "all written".\r
- Open it and a note above the Vietnamese shows what changed: red for the words taken out, green for the new ones.\r
- If the Vietnamese still says the same, press **The Vietnamese still fits**. If not, correct it first and then press the button, or run **Translate** again. The note stays until one of these is done, so correcting a comma does not hide it.\r
- A course description is shared by the year group, so its note shows on every report of that year group until one person deals with it.\r
- Vietnamese written before this, all of Quarter 1 included, has no such record and is never marked. It gets one the next time it is typed in or replaced from a translation file. Vietnamese put in by an SQL file gets one only if the file also fills the \`_vi_from\` column beside it.\r
- **Family emails** and the PDFs do not check this. Look for amber **Tiếng Việt** lines, or open **Translate** and read the count, before the reports go out.\r
- The record is kept by four columns from \`supabase/updates-2026-12-23-report-vi.sql\`, run on 23 December 2026.\r
\r
### The review step\r
\r
- Open each bilingual report's Vietnamese page (**Tiếng Việt PDF**). Amber outlines mean parts still in English.\r
- A Vietnamese-speaking member of staff reads the Vietnamese pages before they are published. The first Vietnamese written by Claude for the website read as awkward to staff (30 September 2026), and reports go to the same families. The rules for natural Vietnamese are in [Rules and wording](#/handbook/rules).\r
- Corrections are typed straight into the Vietnamese boxes in the editor.\r
\r
### The first Vietnamese reports (Quarter 1, 2026-2027)\r
\r
Bowen asked on 23 October 2026, the day the English reports went out, for every report in Vietnamese: natural, never calling PRA a school, and still one A4 page.\r
\r
- Claude took the English from the downloaded Q1 PDFs (33 reports, 216 comments, 37 course descriptions) and wrote the Vietnamese in the desktop app, by year group, to one set of rules: written as a Vietnamese teacher would write it to the family, every fact and next step kept, "bé" or "em" for the child, "thầy" or "cô" for the teacher, year groups and class names in English, English vocabulary in quotation marks, no clichés, each part within its box. Those rules are now inside the translation file.\r
- The Vietnamese went into The Current through one SQL file (\`q1-vietnamese-reports.sql\` in the Admin Email folder), not the translation file, because the reports were not yet set to English and Vietnamese. It sets every Q1 report to English and Vietnamese, fills only empty Vietnamese boxes, and skips any box whose English changed after the PDFs were downloaded; its last table names every box it left alone.\r
- Every page was rendered with the real layout in both languages: all 33 Vietnamese pages fit on one page with nothing cut, their comments at 8 or 8.25pt, never smaller than the English page.\r
- The fixed Vietnamese wording on the page was reviewed the same day (settings version 16): "Hướng nghiệp" (careers guidance) became "Các lớp thực hành" and "Môn chuyên biệt" became "Các lớp kỹ năng", as on the website; year groups and programs stay in English ("Year 7", "Chương trình Primary"); "Tiếng Anh nâng cao" became "Tiếng Anh tăng cường"; two level names (see [The five levels](#/handbook/reports?s=the-five-levels)); "Đến lớp từ 11:35" for a partial day (11:35 is not "buổi chiều"); a plainer closing message for "ba mẹ"; and six learner skills that read as translated ("Làm theo hướng dẫn", "Tiếp thu kiến thức mới", "Kiên trì cố gắng", "Kiểm soát cảm xúc", "Quan hệ tốt với mọi người", "Khả năng thích nghi").\r
- No Vietnamese member of staff had read the comments or the new wording when they went in (not checked since 23 October 2026). The review step above still applies.\r
\r
## Report settings\r
\r
**Reports** → **More** → **Report settings** (head only). A change there is live as soon as it is saved; no deploy is needed.\r
\r
| Part | What it holds |\r
|---|---|\r
| Wording | The document title in English and Vietnamese, the tagline (the motto; not printed on the report since 23 October 2026), the legal line at the foot, the closing message in both languages |\r
| Academic year and periods | The year label and each quarter's name, start and end |\r
| Progress levels | Each level's value, code, name, Vietnamese name, colour, short text for teachers and printed description |\r
| Learning areas | Name, Vietnamese name, key, tier, icon, the year groups it is for, and whether it has review scores |\r
| Templates | Name, program line, year groups, which year groups get review scores, learning areas, headings, own learner skills |\r
| Learner skills | The "How I learn" groups and skills |\r
| Signature lines | Homeroom Teacher, and Head of Academy (Mr. Seth) by default. A line still saved as "Head Teacher" on an older report prints as "Head of Academy" ("Giám đốc học thuật" on the Vietnamese page) since 23 October 2026 |\r
\r
- The settings are saved as one document. If two people edit Report settings at the same time, the last to save wins and the other's changes are lost. Edit them one person at a time.\r
- Teacher names on reports come from the Teachers page, not from settings. A name typed on a report is used only while nobody is linked to that area.\r
- The printed report leaves out the initial that tells two teachers apart in The Current: "Ms. Thắm V" prints as "Ms. Thắm", "Ms. Tham N" as "Ms. Tham", on the cards, the homeroom line and the signature (since 22 October 2026). A name ending in a single capital letter after a space loses it; the screens keep it.\r
- **Helping teachers** (Report settings, since 22 October 2026: Ms. Thắm V) are left off a card they share with another teacher, so Technology and Art & Crafts in Years 2 to 5 print "Mr. Caleb" alone. Where a helping teacher is the only one on an area, they print. The Teachers page and her rights to the area do not change.\r
\r
### The settings version\r
\r
- The defaults for these settings are in the code. The saved settings carry a version number (21 on 22 December 2026; the list is in \`src/lib/report/defaults.js\`). Version 17, of 23 October 2026, renamed a "Head Teacher" signature line to "Head of Academy". Version 16 replaced Vietnamese wording still at its earlier default (two level names and descriptions, the program lines, the closing message, six learner skills, the "Tiếng Anh nâng cao" lead); wording changed by hand is left alone.\r
- When Claude adds a learning area or a template in the code, it raises the version. The first time the new app reads the saved settings, it upgrades them: version 21 grouped Global reports by teacher, version 20 gave Nursery and Kindergarten Global reports their own report's learner skills, version 19 gave a Global Program template saved before the redesign the new page, version 18 added the Global Program template, versions 14 and 15 gave the "Intensive English in ..." names to every area still under an earlier default name (a name changed by hand is left alone) and dropped an Early Years "Mathematics", versions 10 to 13 (22 October 2026) made Movement a fixed description, renamed History and the vocational classes, shortened Movement's description and gave Year 7 Movement its comments back, version 9 gave Physical Development an individual comment and added Cooking to Early Years, version 8 added Master Minds, version 7 renamed a standard four- or five-level scale to the current names (a scale changed by hand is left alone), version 5 added the Early Years template.\r
- Pressing **Save** in Report settings stores the upgraded version.\r
- The upgrade adds the area to the template. Reports made before it do not have it until the head presses **Add … to N reports** on the year group's card.\r
\r
> **Ask Claude:** "Add a learning area called [name] to the Primary template for Years 2 to 6, as a specialist area with a comment. Raise the report settings version so it is added to the saved settings, check that every Primary report still fits on one A4 page with every box at its limit in English and Vietnamese, and deploy The Current."\r
\r
## What can go wrong\r
\r
| What you see | Why | What to do |\r
|---|---|---|\r
| A teacher cannot type in a box | Their Teachers row does not tick that area for that year group, or the report is published or sent | The head ticks it on **Setup** → **Teachers**, or sets the report back from Published or Sent |\r
| "You are not linked to any classes yet" | The teacher has no Teachers row, or it has no ticks | The head adds or fixes the row |\r
| The wrong homeroom teacher prints | The Schedule names someone else for that class | Correct the class on **Day to day** → **Schedule**; reports follow it |\r
| A comment is written but still listed under Still to write | It is shorter than its minimum | Write more, up to the limit |\r
| Red outline in the preview | Too much text for the box; the end is cut | Shorten that box |\r
| Amber outline on the Vietnamese page | A part has no Vietnamese | Run the translation file again, or type it in |\r
| "English changed since" on a Tiếng Việt line | The English was edited after it was translated | Correct the Vietnamese and press **The Vietnamese still fits**, or run the translation file again |\r
| A new learning area is missing from this quarter's reports | The reports were made before it was added | **Add … to N reports** on the year group card |\r
| A Year 1 report has no Master Minds card | The area has not been added to that year group's reports, or Master Minds has no teacher | **Add … to N reports**, and tick Master Minds for its teacher on the Teachers page |\r
| A Nursery or Kindergarten report has no Cooking card, or no teacher on it | Cooking has not been added to that year group's reports, or nobody is ticked for it | **Add … to N reports**, and give Mr. Seth Cooking for Nursery and Kindergarten on the Teachers page (**Add … new classes from the schedule**, since 19 October 2026) |\r
| The class reference looks wrong | A score in the year group is missing, typed wrong, or typed as a percentage that does not match its raw score | Check the year group's scores in the editor; the reference follows them by itself |\r
| A child is missing from Create reports | The student is Pending or Past, or in another year group | Fix the record on **Students**, then create that one student's report |\r
| The Reports list shows "now Year X" beside a student | The student moved year group after the report was made | Decide with Seth which year group the report should be for |\r
| "Earlier reports could not be read" at the top of the editor or the list | The connection dropped, or the sign-in has ended | Press **Try again**; if it stays, sign out and in |\r
| "Permission denied" or reports will not save at all | A database file has not been run, or a rule is missing | See [Behind the scenes](#/handbook/behind) |\r
| A report was deleted | Deleting a report deletes all its parts. There is no undo. | Create that student's report again and rewrite it |\r
\r
> **Careful:** one database file for reports is not confirmed as run on the live database: the Early Years teacher links of 21 September 2026. It has a click-through alternative on the Teachers page. (Master Minds with Mr. Chiến's Movement of 2 October 2026 is done: Mr. Seth's Master Minds link was added on 19 November 2026.) [Known problems and open items](#/handbook/open) keeps the list.\r
`,ne=`This chapter covers PRA's photos from the moment staff upload them to the moment they are on Facebook or the website: the photo library on the laptop, the privacy rules, how an album is made, the **Photos** tab in The Current, Facebook posts, and photos for the website. Open it after every event, and before any child's photo goes anywhere public. Photos of children cannot be taken back once they are out, so the privacy rules come first.\r
\r
## Where photos live\r
\r
| Place | What is there | Public? |\r
|---|---|---|\r
| The shared drive: PRA Shared Drive → "PHOTOS BY CLASS 2026-2027" | What staff upload: each class's week folders, one folder per event (for example "20261015 Showcase Term 1"), and the finished albums copied back. Every file is named by Claude (see Class photos each week) | No: PRA accounts only |\r
| The photo library on the laptop: \`C:\\Users\\sbowe\\PRA Photos\` | Every event Claude has worked on: copies of the originals, scores, tags, privacy flags, the edited album | No: one laptop |\r
| The Current's **Photos** tab | Photos still under review, their captions and sign-off, the draft Facebook posts | No: office accounts only |\r
| The website's git project: \`C:\\Users\\sbowe\\pra-website\` | Photos signed off and chosen for the website | Yes: anyone, for good |\r
| PRA's Facebook Page | Posts | Yes |\r
\r
The database holds only the details about each photo (score, tags, caption, sign-off, website state), never a child's name.\r
\r
## The photo library\r
\r
- The library was set up on 28 September 2026. It is one folder per event, named "YYYY-MM-DD Event name". So far: "2026-09-25 Mid-Autumn Festival" and "2026-10-15 Quarter 1 Showcase".\r
- Inside each event folder: \`originals\` (copies of what came in, never edited), \`_work\` (viewing copies and thumbnails), \`album\` (the finished photos, numbered in order), \`catalog.json\` (one record per photo: a score out of 10, tags, privacy flags, how it was edited) and \`review.html\` (an approval page).\r
- \`_house\` holds the rules Claude follows: the scoring rubric, the privacy rules, the editing style, the Facebook style, the fixed list of tags, the taste log and the post log. \`_tools\` holds the programs.\r
- Tags come from a fixed list on purpose. The long-term aim is a photo gallery on the website that families can filter by stage, class and activity. It is not built yet.\r
- The house look: each photo gets its own colour correction and a brightness lift, light sharpening, and a careful deblur only on soft stills taken from video. No face retouching. In The Current the looks are called **None** (as taken), **A** (brighter), **B** (brighter still, the house setting) and **C** (B with faces lifted, for close indoor photos of people).\r
- The photos are judged by eye at viewing size. A face detector counts faces and picks the sharpest shot of a burst. It never recognises anyone.\r
\r
> **Careful:** the library is on one laptop. The raw photos are also on the shared drive, but the catalogs, the finished albums and the rules exist only there. Copy the whole \`PRA Photos\` folder to Google Drive or an external disk regularly. Whether this has been done is not recorded (not checked since 15 October 2026).\r
\r
## The privacy rules\r
\r
> **Rule:** no child's name anywhere: not in a file name, a caption, alt text, a tag, a post or a catalog.\r
\r
> **Rule:** nobody is identified from their face. Claude never works out who a child or an adult is from a photo. That is why Claude cannot check the no-photo list.\r
\r
> **Rule:** only a person signs a photo off against the no-photo list. The list is kept by the office, outside the library. A member of staff who knows the children looks at each photo and ticks it. Claude never ticks it, and never marks a set as checked because someone said so in a chat.\r
\r
> **Rule:** one student's face must never be shown. Crop it out and show the crop to a person before the photo goes on any page (Bowen, 10 October 2026). The handbook does not name the student; ask Bowen at the handover.\r
\r
> **Rule:** ask before publishing any photo you are unsure about: consent, faces, anything awkward.\r
\r
- What a use allows:\r
\r
| Use | Which photos |\r
|---|---|\r
| Internal documents for staff | Any photo |\r
| Families only (a private album) | Ask about the no-photo list first |\r
| Public: website, Facebook, flyers | Only photos signed off against the no-photo list, with no privacy flag left open |\r
\r
- Claude flags each photo for the person signing off: a child's name readable in it, a screen or document that can be read, a child who is upset, an unflattering moment, swimwear or changing (these stay out of public use altogether), anything medical, a member of the public large in the frame, a home address or number plate, a problem a crop would solve, anything else that gave pause.\r
- A child's name written in the photo itself: names on posters, a class whiteboard, artwork on the wall or exercise-book covers may stay in (Bowen, 28 September and 16 October 2026). They are flagged so the person signing off sees them. Certificates and stage screens have not been decided: ask first.\r
- Adults in event photos are described as parents. A member of staff is named only when Bowen or the office confirms who it is, from a badge, the clothes they are known by, or the folder, never from the face.\r
- Photos sent in by parents belong to them. They can go in the album; ask the parent before one goes on Facebook or the website.\r
- A slide deck, a PDF or a poster full of children's photos is photos. It needs the same sign-off before it goes public.\r
- Exported photos carry no location or camera details. The originals do, so the originals never go into a public folder.\r
\r
## What a good photo looks like\r
\r
Bowen's taste, from 22 September 2026 and the taste log since:\r
\r
- **Leave out:** close-up phone snapshots of toddlers, anything blurry or dark, the backs of heads, cluttered frames, a child who looks upset, and posters or slides with text, which are not photos of the event.\r
- **Prefer:** clear, well-lit activity shots, groups, faces visible and happy, and some wide shots of the whole event.\r
- A camera photo beats a still from a video of the same moment.\r
- An album has every class that took part, a wide photo to open, and one photo per moment.\r
- Brighter and richer than a plain colour fix: dim photos read to him as washed out.\r
- The taste log in \`_house\` holds every correction he has made, with the date and the photo. Claude reads it before judging photos and adds to it after each review.\r
\r
## The three photo skills\r
\r
A skill is a written procedure Claude follows for one kind of job (see [Working with Claude](#/handbook/claude)). Three work on the library. Each is used in a session on the laptop; the only automatic photo work is the Friday run for class photos (next section).\r
\r
| Skill | What it does | Ends with |\r
|---|---|---|\r
| photo-album | Turns a folder of photos into a curated, edited album | An album in the library, a review page, the album copied to the shared drive after your yes, a package for the Photos tab |\r
| photo-search | Finds photos in the library by what is in them: activity, class, shape, score, signed off or not | Three to six candidates, each with its event, why it fits and whether it is signed off, and which one to use |\r
| social-post | Prepares one Facebook post: picks and orders the photos, crops them in one shape, writes the caption, other first lines, alt text for each photo and a suggested time | A folder to post from and the caption in the chat. A person publishes it |\r
\r
### Making an album\r
\r
1. Tell Claude where the photos are: a folder on the shared drive, or a zip in Downloads. Claude says which folder it is using and how many files are in it before copying anything. Colleagues upload without telling anyone, so the folder may hold more than you expect.\r
2. Claude copies the photos into a new event folder, sets aside the technical failures (blurred, black), and judges every photo by eye with a one-line description, tags and privacy flags. For more than about 60 photos it splits the judging between helpers.\r
3. Claude chooses and orders 25 to 40 photos and edits them with the house look. Editing takes about 40 seconds a photo and runs on its own in the background.\r
4. Claude gives you the review page to approve the choices and the looks. You may skip it and decide in the Photos tab instead.\r
5. After your yes, the album is copied to the shared drive. Renaming the files on the shared drive happens only after Claude shows the full rename plan and you say yes; every rename can be undone.\r
6. Claude packages the event for The Current (a folder called \`current\` inside the event). You upload it on the Photos tab (below).\r
\r
> **Ask Claude:** "Make an album from the photos in the shared drive folder [folder name] for the [event] on [date]. Tell me the folder and how many files are in it before you copy anything."\r
\r
> **Ask Claude:** "Find me three to six photos of Early Years outdoors, portrait shape, signed off for public use, for the website."\r
\r
> **Ask Claude:** "Prepare a Facebook recap post for the [event] from its album: choose and crop the photos, write the caption and alt text, and show me the text here. Do not post it."\r
\r
## Class photos each week\r
\r
Teachers upload their class photos to their class's week folders in "PHOTOS BY CLASS 2026-2027" during the week. Since 21 October 2026 Claude names every file there so the drive can be searched, and picks the best of each week for the Photos tab.\r
\r
- **The names.** \`KQ1W7 043 science - three children blowing through straws at dishes [6.5].HEIC\`: the class code (N Nursery, K Kindergarten, Y1, Y23 Year 2-3, Y5, Y7, US Upper Secondary), the quarter and week, the photo's number in its folder (in the order taken), what is in it, and a score out of 10 at the end. Event folders start with the event (\`MidAutumn 014 …\`); videos end \`[video]\`. Search the drive for "KQ1W7", "Y1 cooking" or "lion dance". The score is a guide: 8 and above is the best few of a week.\r
- **The Friday run.** Every Friday at noon a scheduled Claude task on the office laptop reads the new photos, judges them closely, renames them, picks up to 16 of the best taken since the previous Friday noon (one per moment, spread across the classes, nothing with swimwear or a readable name), writes titles, captions, a description and one draft Facebook post, and packages them with the four looks. It needs the laptop on, the Claude app open and Google Drive for desktop running; if the app was closed it runs the next time it opens. It never uploads, posts or deletes anything, and it leaves a short report in \`PRA Photos\\_year\\2026-2027\\weekly\\<week>\\report.md\`.\r
- **Your part.** Upload the week's album like an event (Photos → **…** → **Upload from the laptop library…**, the album's \`current\` folder, named in the report). It appears under **Class weeks**. Sign the photos off, choose looks and post exactly as for an event.\r
- Nothing is polished on the drive itself: the looks exist only in the album. Renames are logged; Claude can put any run's names back.\r
\r
> **Ask Claude:** "The Friday photo run didn't happen (or failed). Run this week's class-photo routine now and tell me the album folder."\r
\r
## The Photos tab\r
\r
**Outreach** → **Photos** (office accounts only). The tab shows the work done on the laptop, holds the events made in the tab itself (below), and is where people add photos, sign them off, edit captions and post. It has three lists: **Events** (Mid-Autumn, the Showcase and other events), **Class weeks** (the Friday albums of the best class photos) and **Facebook posts** (every post, below). The tab remembers which list you last opened.\r
\r
The buttons at the top: **Add photos…**, **New event…**, **New Facebook post…**, and **…** with **Upload from the laptop library…**.\r
\r
### Making an event in the tab\r
\r
Since 1 December 2026 an event can be made in the tab itself, from any office computer, with no laptop library and nothing to upload.\r
\r
1. Make the event's folder in Google Drive as usual, in "PHOTOS BY CLASS 2026-2027", named like "20261211 Christmas Concert". Open it and copy the address from the browser bar. The same link goes to teachers for their photos.\r
2. **Photos** → **New event…**: fill in the name and the date, and if you like the time, who it was for, what happened (for staff only) and the folder's link. Press **Create**. The link can also be added later, and photos can come from a computer or phone instead (below).\r
3. The event appears under **Events** marked **Waiting for photos**. Its page has **Open in Drive** and **Copy link** for the folder.\r
\r
### Adding photos to an album\r
\r
Since 8 December 2026 any album takes photos from the computer or phone in use, or from Google Drive, in one window.\r
\r
1. Open the album and press **Add photos…** at the top. From the Photos page, **Add photos…** first asks which album, with a search box and **New event…** for a new one.\r
2. Choose where the photos come from:\r
   - **From this device**: **Choose photos…**, or drag photos from the computer onto the page. On a phone, the button opens the photo library. JPEG, PNG and iPhone (HEIC) photos all work; videos and documents are left out.\r
   - **From Google Drive**: paste the link of a folder (open it and copy the address from the browser bar), or the links of single photos (**Share** → **Copy link**), one per line. Press **Open**. The first time, Google asks you to let The Current see your Drive files. Choose an account that can open the shared drive (admin@ is suggested). If the window says the account cannot open the link, press **Open** again and choose another account. A folder read here becomes the album's folder, so it is filled in next time.\r
3. The window shows every photo not already in the album; folders inside the folder are read too. Click a photo to leave it out: a blurred shot, a near repeat, a screenshot.\r
4. Press **Add them** (or **Bring them in** for Drive) and keep the page open until it finishes. Each photo is made a JPEG 2,000 pixels on its long side, with a thumbnail; iPhone photos are turned into JPEG on the way.\r
5. Then work as for any event: sign every photo off against the no-photo list, choose the lead photo, add titles and captions, write a post.\r
\r
- Dragging photos onto an album's page opens **Add photos** with them; dragging them onto the Photos page asks for the album first.\r
- Adding again later adds only what is new. A photo counts as already there by its Drive file, or by its name and size; a photo the laptop sent, by its name. If adding stops half way, what came in stays, and adding again brings the rest.\r
- Photos that Claude has already named on the drive ("Thanksgiving 014 celebration - … [6.0].HEIC") come in with that description as the caption and that score. A camera's own name (IMG_4021.HEIC) gives neither.\r
- New photos come in **as taken**, with one look, **None**. Adding them asks Claude's photo routine for the looks A, B and C: at its next run (weekdays at about 10:00 and 15:00) it makes them and sets those photos to look B. It chooses and writes nothing. Until then the album says how many photos are waiting for their looks; if no one has asked, it offers **Make looks A, B, C**. Tags, scores, titles and captions come only from **Ask Claude to choose and write** (below) or from staff. Until then the **Filters** button has nothing to filter these photos by.\r
- The Current only reads Drive: it never changes, moves or shares anything there. The copies go to the same private storage as uploaded events, so **Finish event** and **Free the storage** work the same. The website list leaves these photos out, because the laptop does not have them: ask Claude to put one on the website.\r
\r
On 8 December 2026 the 23 Thanksgiving Lunch photos brought in from Drive got their looks this way, run by hand from the laptop.\r
\r
### Asking Claude to choose and write\r
\r
Once an event's photos are in, Claude can choose the album and write everything for it, from any office computer. It is built and tested (1 December 2026) and works once the photo routine is set up (see [Behind the scenes](#/handbook/behind)).\r
\r
1. On the event's **Photos** view, press **Ask Claude to choose and write**. Add a note if Claude should know something: who ran it, what the photos show, a photo to leave out. Never a child's name.\r
2. The event shows **Waiting for Claude** (and **Claude is on it** on the list). **Cancel the request** takes it back until Claude starts.\r
3. A Claude routine runs in the cloud on weekdays at about 10:00 and 15:00, as the inbox triage does. It needs no laptop. For each event waiting, Claude:\r
   - looks at every photo\r
   - chooses and orders the best, one per moment, with a lead photo, and delists the rest (kept, and easy to list again)\r
   - writes titles, captions, tags, privacy flags, the description, the sources, the coverage and a **To confirm** list\r
   - writes one draft Facebook post\r
   - adds the looks A, B and C\r
4. The event then shows **Ready to check**, and the Event view shows **Claude's last run** and **What staff wrote first**.\r
5. Read **To confirm**, correct anything wrong, then sign every photo off and post as for any event.\r
\r
- Claude follows the same rules as on the laptop: the scoring rubric, the privacy rules, the Facebook style and the taste log (Bowen's corrections). They are kept in the routine's own private repository.\r
- Claude takes the facts from what staff wrote on the event, the note, the Palm River Post and Early Years newsletters around the date, and what the photos show. It does not invent facts: what it is unsure of goes in **To confirm**.\r
- Claude never signs a photo off, never chooses one for the website and never posts. The database refuses those from its login.\r
- It learns from what you change. At its next run, Claude reads any caption rewritten, photo put back or taken out, lead photo changed or post text changed, and adds the lesson to its taste log.\r
- A photo you delisted before asking stays out. A photo Claude left out and you put back stays in if you ask again.\r
- **Ask Claude again…** redoes the event. Sign-offs and posted posts are kept; titles and captions are rewritten.\r
- If a run fails three times on an event, it shows **Claude's last try failed** with the reason.\r
\r
### Uploading an event\r
\r
1. On the laptop, after Claude has packaged the event: **Photos** → **…** → **Upload from the laptop library…** (until 8 December 2026 a button called **Upload event…**), and pick the event's \`current\` folder inside the library.\r
2. The window lists what will happen: new photos, photos already there (their pictures, scores and tags are refreshed), posts.\r
3. **Delist the photos no longer in the album** is ticked already. It leaves photos added in the tab alone. Tick **Replace the titles, captions, description and draft posts with the laptop's** only when the album was redone and the laptop's text is the better one; it overwrites text changed in the tab.\r
4. Press **Upload** and keep the page open until it finishes.\r
\r
A second upload always keeps delistings and chosen looks, and never touches a post that has been posted. It keeps sign-offs too, except on a photo that was cropped again or whose picture is another one now: the check comes off, because nobody has looked at that picture yet, and the window names those photos before and after the upload. The Current tells by the size of the picture file, as the laptop makes an unchanged photo again to exactly the same size. A photo already shown from the website keeps its picture there and its check. The upload uses your own office sign-in. A fallback script exists that needs the database's secret key; only the admin types that key.\r
\r
### An event's page\r
\r
The page has four views: **Photos**, **Event**, **Facebook** and **Website**.\r
\r
- **Photos**: the grid, with tabs **All**, **To check**, **Checked**, **For the website**, **Delisted**; **Filters** for tags; **Sort** by **Best first** or **Album order**; a bar showing "n of m checked against the no-photo list". Click a photo to open it full screen (arrow keys move; N, A, B, C pick the look; Esc closes). **Details** opens the photo's title, caption, tags, the "Check before use" flags, the look, the sign-off, **Delist** and **Remove**.\r
- **Event**: "What happened", the description for staff (never shown to families), where the photos came from, what is covered and what is missing, and "To confirm before posting".\r
- **Facebook**: the draft posts (below).\r
- **Website**: choosing photos for pra.edu.vn, and the storage card (below).\r
\r
A caption is one line, in English, with no full stop and no child named. The website adds a Vietnamese caption when a photo moves there. **Delist** keeps a photo in The Current but takes it out of the album and the posts. **Remove** deletes it from The Current for good; the original stays on the shared drive.\r
\r
### Signing photos off\r
\r
This is done by a member of staff who knows the children and the no-photo list.\r
\r
1. Open the event, **Photos** view, tab **To check**.\r
2. Read **The no-photo list** above the photos. It shows while any photo is still to be checked, here, in the Facebook view and on a post's own page (since 23 December 2026): the students whose enrollment form says photos are for private use only, and names from such forms that are not linked to a student, marked **from a form**. A family who said no on paper or by message may not be on it.\r
3. Open each photo full screen. Look at every face. Zoom in on any text.\r
4. If nobody on the no-photo list is in it, press **Mark as checked**. The photo records "Checked by" your name and the date. A photo with a "Check before use" flag asks first and names the flag, also when it is ticked from a post or with **Mark all shown as checked**.\r
5. If someone on the list is in it, **Delist** it, or ask Claude for a crop that leaves them out and check the crop the same way.\r
6. **Mark all shown as checked** exists for a set you have looked at one by one. It asks you to confirm that nobody in those photos is on the list and that you looked at each one. Do not use it for photos you have not opened.\r
\r
> **Rule:** never tick a photo for someone else, and never tick one you have not looked at. The Facebook button and the website both trust the tick.\r
\r
## Facebook posts\r
\r
### What a post is like\r
\r
- One post, one purpose: an event recap, a look inside one class, an invitation to something coming, or a thank-you.\r
- 50 to 90 words. A recap is three short paragraphs: a first line that carries the day, two or three highlights, thanks.\r
- Not an itinerary: no running order, no clock times, no class-by-class list. Bowen turned down an 82-word timetable on 28 September 2026.\r
- Not too brief either: he turned down a 39-word list the same day. Give each highlight one thing a reader can picture.\r
- Say who did the work: the students made it, ran it, organised it.\r
- Never credit the photographer. Never name a dance troupe or a costume character.\r
- No children's names. Adults in the photos are parents.\r
- No closing line about what the day meant. Plain copy, said once.\r
- Facts come from people who were there. Claude puts anything it is unsure of in the post's notes and asks. A wrong class name is noticed by every parent who was there.\r
- A person publishes. Claude does not post unless you ask for that one post.\r
\r
### The drafts in the tab\r
\r
Each event can have draft posts of three kinds, **Recap**, **Spotlight** and **Thank you**, plus posts written in the tab. Each shows its status (**Draft**, **Posted**, **Not used**), the post text with a word count, **Other first lines**, **Photos, in order**, the **Shape**, a **Suggested time** and **Before posting** notes.\r
\r
- **Copy text** and **Download photos** (numbered in posting order) are for posting by hand. Then **Mark as posted**.\r
- **New post** adds a post written in the tab. **Delete post** moves it to **Deleted posts** at the bottom, where **Restore** brings it back (as posted if it had gone out, otherwise as a draft) and **Delete for good** removes it.\r
- A post stays locked until every photo in it is checked against the no-photo list. A photo not yet checked has **Mark as checked** under it in the post: click the photo first to see it full size, then press it and confirm (since 8 December 2026). A photo that has been delisted or removed shows in red in the post, with **Take them out** or **Put back**.\r
\r
### A post that is not about one event\r
\r
Since 8 December 2026 a post can use photos from any album, or new ones, for a post that is not about one event: a week in several classes, a notice, a thank-you.\r
\r
1. **Photos** → **New Facebook post…**.\r
2. Choose the photos. Pick an album from the list, or choose **Every album** and type a word to search every album's titles and captions. Click photos in the order they should appear; the first leads the post. A lock marks a photo not yet checked against the no-photo list.\r
3. For photos not in The Current yet, **Add from this device…** asks for an album first. **Other photos 2026-27** is for photos that belong to no event; it is made the first time it is chosen, and a new one each school year. The photos added come back already chosen.\r
4. **Use these photos** makes a draft and opens it on its own page. Write the text, set the shape, change the order with the arrows, **Choose photos…** to change them, **Mark as checked** under any locked photo, then **Post to Facebook…** as below.\r
\r
The **Facebook posts** list on the Photos page shows every post, from every event and the ones with no event, with **Draft**, **Scheduled for …** or **Posted …**. A row opens the post: an event's post in that event's Facebook view, any other on its own page. A deleted post with no event is under **Deleted posts** at the foot of the list.\r
\r
This needed \`supabase/updates-2026-12-08-loose-posts.sql\` (run 8 December 2026) and the facebook-post function deployed again (8 December 2026). Without the SQL, making such a post says so; with an older function, posting one says so.\r
\r
### Posting from The Current\r
\r
1. Open the post: the event's **Facebook** view, or the **Facebook posts** list on the Photos page. Read the text and correct it in the box. What is in the box is what gets posted.\r
2. Press **Post to Facebook…**. The window names the Page and shows the text as it will appear and the photos cut to the post's shape.\r
3. Choose **Post now** (it goes on the Page at once, for everyone) or **Schedule**, a time between 15 minutes and 29 days ahead in this computer's time, then **Schedule post**.\r
4. A scheduled post shows on its card with **Cancel on Facebook** until it goes out. Its text and photos are closed here while it waits, because Facebook has its own copy: to change them, cancel it, change it and schedule it again. Unticking, delisting or removing a photo in it asks whether to take the post off Facebook.\r
5. Once posted, the card links to it with **View on Facebook**.\r
\r
How it works: the button sends the post to a small program on the database's servers, the Supabase edge function \`facebook-post\`. The key that lets it post to the Page lives only in that function's secrets (Supabase → **Edge Functions** → **Secrets**), never in The Current's code, which is public. The function checks again that you have an office account, that every photo is in its album and signed off, and that the post is not on Facebook already. A post of an event names its photos by their code in the event (p0001); a post with no event names them by their record's id, as two albums can both have a p0001.\r
\r
- The Meta app behind it is called "The Current". It went live on 30 September 2026, and Bowen deployed the function on 1 October 2026. Whether a post has yet gone out through it is not recorded (not checked since 15 October 2026).\r
- Bowen is not the Page's manager. Bowen's notes name Mr. David as the person who manages the Page (not checked since 15 October 2026). Find out who it is at the handover.\r
- The Page key stops working if the person whose key it is loses their role on the Page, changes their Facebook password or removes the app. After a handover, expect to make a new key. The steps are in \`supabase/functions/facebook-post/README.md\` in the admin folder and take about half an hour.\r
\r
> **Ask Claude:** "Post to Facebook in The Current says the connection is not working. Read the facebook-post README in the admin folder and walk me through making a new Page key and putting it in the Supabase secrets. I will type the key myself."\r
\r
### After a post goes out\r
\r
Tell Claude when a post has gone out and what you changed. Claude records it in the post log, and a week later asks for the reach and reactions. After five or more posts with numbers, it updates the Facebook style guide from what the results show.\r
\r
## Photos for the newsletter\r
\r
- **Ask Claude to check** in a newsletter has a tick, **Suggest photos** (since 23 December 2026): Claude chooses from the albums of the two weeks before the issue's Friday, and a person uses the photos or not. How it works for the person writing the issue is in [The Current, tab by tab](#/handbook/the-current).\r
- It sees only photos that are **checked** against the no-photo list and still **listed**. So the order each Friday is: the week's photos into the Photos tab, the check, then the newsletter.\r
- A title, a caption and a class on each photo help it match photos to stories. Photos brought in with **Add photos** have none; Claude then looks at the picture itself and writes a caption for the website's alt text.\r
- A photo used in a newsletter is a copy, kept with the issue. Delisting it in the album later does not take it out of an issue that has it: remove it there too.\r
\r
## Photos for the website\r
\r
1. Event → **Website** view. Under "Choose the photos", press the globe on each photo to use (**Use on the website**), or **Choose all N checked photos**. Only album photos checked against the no-photo list can be chosen.\r
2. Under "Send them to the website", press **Download the list**. It saves \`website-\` plus the event's name \`.json\` to Downloads. **Copy the command** copies the line that runs the website's photo script on the laptop.\r
3. Run it (or ask Claude to). The script copies each chosen photo into the website project and builds the web sizes. It never commits or pushes.\r
4. Add the photos to the event's entry on the Events page and give them Vietnamese captions, check the page locally, then commit and push the website. [The website](#/handbook/website) has those steps.\r
5. After the website is live, come back to the **Website** view and press **Check the website and move what is there** under "Free the storage". The tab checks that each chosen photo really loads from the website, then shows it from there and deletes the private copy.\r
\r
> **Ask Claude:** "I downloaded the website list for the [event] from the Photos tab. Run it into the website, add Vietnamese captions, show me the page locally, and push the website when I say yes."\r
\r
Taking a photo down: untick it or delist it, download the list again (it now tells the website to take that photo down), run it and push. The photo leaves the site at the next push but stays in the website's public history. A photo that must be gone for good needs that history rewritten; ask Claude, and expect it to take a while.\r
\r
## Staff portraits\r
\r
The staff cards on the website's About page are made by a script in the website project. A face detector frames every card the same way (same face size, eyes on one line), a cut-out model removes the background and cleans the edges, and a gentle colour correction evens the light. There is no face retouching and no faded bottom edge. Cards show name and title only. A new staff photo goes into the website's staff originals with one line added to the portrait list; the steps are in [the website chapter](#/handbook/website). Never decide who a teacher is from a small thumbnail: two photos once went on the wrong teacher's card. Check at full size.\r
\r
## Storage and space\r
\r
- **The website's git project** holds the photos that are public, in web sizes. The full-size originals behind them sit in the project's \`originals\` folder on the laptop, about 2 GB, which is not uploaded to GitHub. Keep a copy of that folder on Google Drive.\r
- **The Current's private storage** (the bucket adm-event-photos) holds only photos still under review. An event of 20 photos with four looks takes about 48 MB; the Mid-Autumn package was 111 MB. The database plan's storage is small (see [Behind the scenes](#/handbook/behind)), so:\r
  - **Finish event** on the Website view's storage card keeps the chosen look of each photo and deletes the other looks. Uploading the event again brings them back.\r
  - **Free the storage** after the website is live deletes the private copies of the photos that moved.\r
  - **Remove event** deletes the event, its photos and its posts from The Current. It refuses while any photo is on the website. A post still scheduled on Facebook is taken off Facebook first, also a post with no event that uses one of its photos (the confirm box says how many); if Facebook refuses, nothing is removed (since 3 November 2026).\r
- **The database** holds the events, photos and posts tables: scores, tags, captions, sign-offs, website state, Facebook results.\r
- **The shared drive** keeps every original.\r
\r
## Worked example: the Quarter 1 Showcase 2026\r
\r
The Quarter 1 Showcase was on Thursday 15 October 2026. It went from photos to a finished event page the next day, and it shows each step and two things that went wrong.\r
\r
1. Staff uploaded 45 photos to the shared drive folder "20261015 Showcase Term 1", with a Year 1 subfolder and Year 1's slides as a PDF.\r
2. On 16 October Bowen asked Claude to do it "the Mid-Autumn way". Claude made the library event "2026-10-15 Quarter 1 Showcase": an album of 25, the staff description, and one recap post. The facts came from Bowen: what Upper Secondary, Lower Secondary and Year 1 showed. He did not know what Early Years showed, so the page says only what the photos show.\r
3. The website page \`/events/q1-showcase-2026/\` and its Vietnamese twin were pushed the same day, before any photo was signed off. The page showed text only, because it shows only photos that have been built.\r
4. Bowen found the page too heavy on Year 1. Eight photos of Upper Secondary's debate posters were added, the album grew to 30, and the page became one section per class.\r
5. Claude packaged the event again. Bowen uploaded it to the Photos tab with the laptop's text, signed the photos off, chose the ones for the website, downloaded the list and ran it.\r
6. The live page still had no photos: the script had copied them into the website folder, but nobody had committed and pushed. Claude committed and pushed, and the photos went live.\r
7. The copy was reworked once more around students communicating their learning and practising presenting, in the plain wording of the first draft.\r
\r
What it teaches:\r
\r
- When photos are approved but the website shows none, check for changes waiting in the website folder before anything else.\r
- The Year 1 slides PDF holds about 70 photos of children. It went public on 16 October 2026 before anyone checked it against the no-photo list. Have it checked.\r
- Whether the recap post has gone out on Facebook is not recorded (16 October 2026).\r
\r
> **Ask Claude:** "Check whether the website folder has changes that are not pushed, and tell me what they are."\r
\r
## What can go wrong\r
\r
| What you see | Why | What to do |\r
|---|---|---|\r
| **Post to Facebook…** is greyed out | A photo in the post is not checked against the no-photo list | Look at each locked photo full size and press **Mark as checked** under it, or sign them off in the Photos view |\r
| Photos in a post are red | They were delisted or removed after the post was written | **Take them out**, or **Put back** a delisted one |\r
| The upload stopped partway | The page was closed or the connection dropped | Upload again: it adds what is missing and keeps everything else |\r
| The upload says photos have the same numbers as other photos | The album has photos added in the tab before 22 December 2026, numbered like the laptop's | Remove those photos from the album first, or ask Claude to package the event under another name |\r
| A photo or an event cannot be removed | It is on the website or chosen for it | Delist it, download the list again, run it, push the website, then remove |\r
| The website shows grey boxes where photos should be | On the laptop's preview: the preview was started before the photos were built | Stop the preview and start it again |\r
| The live website shows no photos after approval | The website was not pushed | Ask Claude to check the website folder and push |\r
| Facebook says the key is not valid | The Page key's owner lost their role, changed their password, or removed the app | Make a new key (README), typed by you into the Supabase secrets |\r
| A photo on a staff card shows the wrong person | It was matched from a thumbnail | Ask Claude to check it at full size against other photos and fix the card |\r
| Private photo storage is running short | Too many events still hold every look of every photo | **Finish event** and **Free the storage** on the events that are done |\r
| **Add photos** from Drive says the account cannot open the link | The Google account chosen cannot see that shared drive | Press **Open** again and choose an account that can |\r
| Looks A, B, C are greyed out on photos that were added | They came in as taken; the looks come at the photo routine's next run | Wait for the run, or press **Make looks A, B, C** if the album offers it. If it lasts past a weekday's 15:00 run, ask Claude to check the photo routine |\r
| Dropping a photo on the page opens it in the browser instead | It was dropped where nothing takes photos (outside the Photos tab) | Go back, open the album, and drop it there or use **Add photos…** |\r
| Making a post with **New Facebook post…** says it is not set up in the database | \`supabase/updates-2026-12-08-loose-posts.sql\` has not been run | Ask Claude; Bowen runs the SQL |\r
| Posting a post with no event says the function needs deploying again | The facebook-post function is older than 8 December 2026 | Ask Claude; Bowen deploys the function |\r
| Google refuses to let The Current see Drive files | The Google sign-in client "PRA Admin" does not allow the Drive read permission (drive.readonly) | Ask Claude to check the client and its consent screen in Google Cloud ([Behind the scenes](#/handbook/behind)) |\r
| An event stays on **Waiting for Claude** for more than a day | The photo routine is off or failing, or the Claude plan's limit was reached | Ask Claude to check the photo routine's last runs |\r
| Some photos are listed under "Could not be read" | A file that is not really a photo, or one Drive would not send | Open it in Drive; download and re-upload it there, then bring it in again |\r
`,re=`The Assessments library is every assessment paper PRA uses in Mathematics, Science and English for Years 1 to 9, kept on the shared Google Drive and listed in The Current on the **Assessments** tab. This chapter says what is in it, how teachers find a paper, and how new papers are added. Open it when a teacher cannot find a paper, at the start of each quarter when that quarter's PRA assessments are added, and when someone asks for "the reviews".\r
\r
## What is in the library\r
\r
- About 900 PDFs (902 on 1 October 2026, about 736 MB). The Assessments tab lists 588 assessments; all but about ten have the paper itself, with its mark scheme, insert or audio script where there is one.\r
- Only PDFs. Nothing is printed from the tab itself: every file opens on Google Drive.\r
\r
| Kind | Where it comes from |\r
|---|---|\r
| Diagnostic | Cambridge GO: the test at the start of a course |\r
| End of unit | Cambridge GO: one per unit (quizzes and tests) |\r
| Mid-year | Cambridge GO |\r
| End of year | Cambridge GO |\r
| Progress test | Cambridge GO: the Global English progress tests and quizzes, some in listening, reading and writing parts |\r
| PRA progress review | PRA's own quarterly assessments, the ones whose scores go on the progress reports. Older ones came from the shared drive's test folders, new ones from the teachers |\r
| Baseline | PRA's own start-of-course assessments, from the shared drive's test folders |\r
| Review packet | PRA's practice packets that go home before an assessment (two so far: Year 7 Quarter 1 Maths and Science) |\r
| Progression test | Cambridge progression tests, from the shared drive |\r
| Sample paper | Cambridge sample papers, from the shared drive |\r
| Checkpoint | Cambridge Checkpoint papers, from the shared drive |\r
\r
- The Cambridge GO material covers 27 courses: Global English 1 to 9, and Primary and Lower Secondary Mathematics and Science 1 to 9.\r
- Cambridge's first-language English papers are left out, unless PRA used them (end-of-year papers, baselines) or they are Checkpoint papers.\r
- The Cambridge papers came from Cambridge GO on 1 October 2026. Who holds the Cambridge GO login is not recorded (Bowen or Seth).\r
\r
> **Rule:** Checkpoint papers are in the library for teachers. Checkpoint is never mentioned on the public website (see [Rules and wording](#/handbook/rules)).\r
\r
## Where the files are\r
\r
- The PDFs are on the shared drive **PRA Shared Drive**, in **Program curricula** → **Assessments Library** → subject → **Year N** → kind. For example: Maths → Year 5 → End of unit.\r
- Every file has a readable name, for example "Y5 Maths - End-of-unit test 3 - Test paper.pdf".\r
- Only members of the PRA shared drive can open them. A teacher who gets "You need access" is not a member: add their pra.edu.vn account to the shared drive in Google Drive. Their role on the shared drive decides whether they can only view or also edit.\r
- On the admin laptop the shared drive is also a drive letter, through Google Drive for desktop: \`G:\\Shared drives\\PRA Shared Drive\\Program curricula\\Assessments Library\`.\r
\r
Inside each subject's **Year N** folder, the kinds have these folder names:\r
\r
| Kind | Folder |\r
|---|---|\r
| Diagnostic | Diagnostic |\r
| End of unit | End of unit |\r
| Mid-year | Mid-year |\r
| End of year | End of year |\r
| Progress test | Progress tests |\r
| PRA progress review | PRA progress reviews |\r
| Baseline | PRA baselines |\r
| Review packet | PRA review packets |\r
| Progression test | Progression tests |\r
| Sample paper | Sample papers |\r
| Checkpoint | Checkpoint |\r
\r
> **Careful:** the shared drive holds the mark schemes next to the papers. Before adding anyone to the PRA shared drive, check that they are staff.\r
\r
Why not in The Current itself: The Current's code and website are public, and Cambridge's papers must not be published. Bowen first asked for the papers in the project on 1 October 2026; when that turned out to mean making them public, he chose the shared drive. The database holds nothing about assessments.\r
\r
## The list in The Current\r
\r
- The Current holds only the list: \`public/assessments/catalog.json\` in the admin folder. It names each assessment, its years, its subject, its kind and the Google Drive address of each file. There is no paper in it, so it can be public.\r
- The list is built on the laptop by a script, \`scripts/assessments/build_catalog.py\` in the admin folder. It reads the source PDFs kept in the admin folder's private part (never published), sorts them by subject, year and kind, removes copies of the same file, copies each file to the Assessments Library on the shared drive under its clear name, and writes the list and a review sheet of everything it did.\r
- A second script, \`gather_downloads.py\` in the same folder, collects new Cambridge GO downloads from the Downloads folder and unpacks them for the build.\r
- Each file's Drive address is looked up once it is on Drive. Until then, the tab opens a Drive search for the file's name instead (every name in the library is unique, so the search finds it).\r
- The tab's footer says when the list was built. On 16 October 2026 it still said 1 October 2026, although the Year 7 Maths paper had been updated since.\r
\r
## The Assessments tab\r
\r
**Teaching** → **Assessments**. Everyone can open it: teachers and office accounts.\r
\r
1. A teacher starts on **My classes**, the year groups and subjects ticked for them on the Teachers page. **Everything** shows every year. The class pills narrow it to one class.\r
2. **Subject**, **Year** and **Type** narrow the list. **Clear filters** resets them. The filters are remembered on that device.\r
3. The search box takes words such as "y5 unit 3", "listening" or "checkpoint 2024".\r
4. Each assessment opens to show its files: **Paper**, **Mark scheme** and so on. Every file opens on the shared Google Drive ("Opens on the shared Google Drive (PRA accounts only)").\r
\r
The **Type** filter groups the kinds into three families:\r
\r
| Family | Kinds |\r
|---|---|\r
| Through the year | Diagnostic, End of unit, Mid-year, End of year, Progress test |\r
| PRA reviews | PRA progress review, Baseline, Review packet |\r
| Cambridge papers | Progression test, Sample paper, Checkpoint |\r
\r
### Using a paper\r
\r
What to tell a teacher who asks how to find and print a paper:\r
\r
1. Sign in to Google in the browser with your pra.edu.vn account. A personal Gmail account cannot open the files.\r
2. Open The Current, **Teaching** → **Assessments**. Your own classes show first.\r
3. Pick the class, then the type, or type a search such as "y5 unit 3".\r
4. Open the assessment and press **Paper**. It opens in Google Drive's viewer, which has a print button and a download button.\r
5. Open **Mark scheme** the same way when marking.\r
6. The review score for a progress report is the raw score out of the paper's total, typed into the report as, for example, "40/50" (see [Progress reports](#/handbook/reports)).\r
\r
## "Reviews" means the assessments\r
\r
At PRA a "review" is a test. When Bowen, Seth or a teacher asks for "the Q1 reviews", "the review database" or "the Year 7 reviews", they mean the assessment papers: PRA's progress reviews, whose scores go on the progress reports. They do not mean the review packets, which are the practice sheets that go home before the assessment.\r
\r
On 1 October 2026 Bowen asked for his Year 7 Quarter 1 reviews to be added. Claude added the practice packets, because their titles said "Q1 Review". He wanted the assessments. Both are in the library now, as different kinds.\r
\r
> **Rule:** if a request could mean the assessment or the practice packet, ask which before doing anything.\r
\r
## Adding new papers\r
\r
New papers come in two ways: a quarter's PRA progress reviews, which a teacher writes, and new Cambridge material downloaded from Cambridge GO. Either way, Claude adds them on the laptop. A file uploaded straight into the Assessments Library folder on the drive is not picked up by the build and will not appear on the tab.\r
\r
1. Collect the PDFs: the test paper and the mark scheme for each assessment, as separate files. For Cambridge GO, download them into the Downloads folder.\r
2. Tell Claude what they are: subject, year, quarter and units, and whether each is an assessment or a practice packet.\r
3. Claude files them in the private source folder under the library's naming rule, runs the build, checks the review sheet, and the build copies the new files to the Assessments Library on the shared drive.\r
4. Claude looks up the new files' Drive addresses and adds them to the list.\r
5. Claude deploys The Current. The tab shows the new papers about two minutes later.\r
6. Open the tab, find the new papers and open each file to check it.\r
\r
> **Ask Claude:** "Add the Year 7 Science Quarter 2 assessment to the Assessments library. The test paper and mark scheme are in my Downloads folder. It covers Units 3 and 4. Rebuild the catalog, check the files are on the shared drive, and deploy The Current."\r
\r
> **Ask Claude:** "I downloaded new Cambridge GO files into Downloads this morning. Gather them into the Assessments library, rebuild the catalog, tell me what was added, and deploy The Current."\r
\r
### A quarter's PRA progress reviews\r
\r
Adding the quarter's own assessments is one of the jobs of each quarter (see [The year at PRA](#/handbook/the-year)). The Year 7 Quarter 1 2026 assessments show the pattern:\r
\r
- **Source files**, one PDF each, named by year, subject, kind, units and part: "Y7 Maths - Assessment - Units 1-3 - Test paper.pdf" and "Y7 Maths - Assessment - Units 1-3 - Mark scheme.pdf". A practice packet is named "… - Review packet - Units 1-3 - Student copy.pdf" and "… - Answer key.pdf".\r
- **The session**, the quarter they belong to, written "Quarter 1, 2026-27".\r
- **On the tab** they appear as **PRA progress review**, titled "Quarter 1 assessment · Units 1–3", with a **Paper** and a **Mark scheme**.\r
- **On the drive** they sit in Maths → Year 7 → PRA progress reviews.\r
- **The originals** of Bowen's Year 7 assessments are in \`C:\\Users\\sbowe\\Desktop\\Y7Tests\`, one folder per subject. They are kept out of his public lessons project on purpose, because that project is public.\r
\r
Hand Claude the files with their names in this form, or tell Claude the year, subject, units and quarter and let it name them.\r
\r
### Replacing a paper that is already there\r
\r
The build copies a file to the drive only when its name is not there yet. An edited paper with the same name is therefore not copied. Copy it over the old file in the drive folder on \`G:\` instead: Google Drive keeps it as a new version of the same file, so the link in the list still works. Then ask Claude to update the page count and size in the list and deploy. This was done for the Year 7 Maths Quarter 1 paper in October 2026, which now has a blank last page for double-sided printing.\r
\r
> **Ask Claude:** "I replaced the Year 7 Maths Quarter 1 test paper on the shared drive with a new version. Update its details in the Assessments catalog and deploy The Current."\r
\r
> **Careful:** do not rename or move files inside the Assessments Library by hand. The build looks for each file by its name, so it would copy a renamed file to the drive a second time at the next build.\r
\r
## What is still open\r
\r
- **The review packets.** On 1 October 2026 Claude asked Bowen whether the two Year 7 Quarter 1 review packets should stay in the library. There was no answer (not checked since 15 October 2026). They are listed under "PRA reviews" as **Review packet**.\r
- **A leftover file.** An unused key file from an abandoned plan to encrypt the papers sits in the admin folder's private part. Claude's attempt to delete it was blocked; it is safe for a person to delete.\r
- **Only Years 1 to 9.** There is nothing for Upper Secondary or Early Years, and only Mathematics, Science and English.\r
- **The footer date** does not follow later edits to the list.\r
\r
## What can go wrong\r
\r
| What you see | Why | What to do |\r
|---|---|---|\r
| "You need access" on Google Drive | The person is not a member of the PRA shared drive, or is signed in to Google with a personal account | Add their pra.edu.vn account to the shared drive, or have them switch accounts |\r
| A Drive search opens instead of the file | The file's Drive address was never added to the list | Ask Claude to look up the address and deploy |\r
| A teacher's **My classes** is empty or wrong | Their Teachers row does not tick that subject and year | Fix the row on **Setup** → **Teachers**, or use **Everything** |\r
| A new paper is not on the tab | It went straight onto the drive, or The Current was not deployed after the build | Ask Claude to add it through the build and deploy |\r
| An edited paper still shows the old version | The build does not overwrite a file of the same name | Copy the new file over the old one on \`G:\` |\r
| The same paper is on the drive twice | A file in the library was renamed or moved by hand, and the build copied it again | Ask Claude to find the two copies and say which one the list points to before either is removed |\r
| "The assessments list could not be loaded" | The list file is missing from the live site, or the connection dropped | Reload; if it stays, ask Claude to check the last deploy |\r
`,ie=`The To-Do tab is the office's shared task list, and the place where work for Claude waits. This chapter covers the screens, how a task arrives (typed by staff, added by the triage from an email, added by Claude), how tasks for Claude are worked in a session, and what to say to Claude to start. Open it on your first morning, whenever someone asks "can Claude do this?", and before every work session with Claude.\r
\r
## What the tab is\r
\r
- **To-Do** in the menu on the left, at https://current.pra.edu.vn/#/todo. Office accounts only: Super Admin, Head, Admin. Teachers do not see it, and Ms. Xuan has no account.\r
- It replaced the "Team To-Do & Issues Tracker" spreadsheet on 1 October 2026. Its 31 rows came across with their numbers (17 open, 14 done). The spreadsheet stays on Bowen's laptop as a record and is no longer used.\r
- Why it moved: staff could not add or tick off tasks in a spreadsheet on one laptop, and an automatic run should not be writing a spreadsheet into a code project.\r
- The Home page shows your share of it: "n for you · n late · n to check". Each opens the list.\r
\r
## The views\r
\r
| View | What it lists |\r
|---|---|\r
| **For me** | Open tasks given to you. The tab opens here when you have any. |\r
| **Everyone** | Every open task. |\r
| **To check** | Tasks someone has finished, waiting for the person who asked to look. |\r
| **Claude** | Open tasks given to Claude. |\r
| **Done** | Finished and checked. |\r
\r
- The search box ("Task, person, note…") looks through titles, people and notes. The person filter ("Anyone") narrows the list to whoever has the task. The late count sits beside them.\r
- Open tasks are grouped by when they are due, each group with its own colour: **Late**, **Due today**, **Next 7 days**, **Later**, **No date**. The date reads the way people say it: "3 days late", "Today", "Tomorrow", "Thu 8 Oct".\r
- Each row is the task's title with one quiet line under it: its number, who asked, how many notes and files it has. The coloured edge of the row is its status. A **High** chip marks high priority.\r
\r
## Statuses\r
\r
| Status | Meaning, as the screen explains it |\r
|---|---|\r
| **To do** | Not started yet. |\r
| **Doing** | Someone is working on it. |\r
| **Waiting** | Stuck until someone answers or something arrives. Say what in a note. |\r
| **To check** | The work is done and the person who asked should look at it. |\r
| **Done** | Finished and checked. |\r
\r
- The status pill on a row changes it at once, and so do the status buttons in the task window.\r
- **To check** is how work is handed back. Whoever did it sets To check; the person who asked looks and sets Done.\r
\r
> **Rule:** Claude never sets a task to Done. It sets To check, and the person who asked closes it after checking, unless you tell Claude in the session to close it.\r
\r
## A task\r
\r
Click a task to read it. **Edit** opens the form.\r
\r
| Field | What goes in it |\r
|---|---|\r
| **Task** | One line: what needs to happen. |\r
| **Details** | Anything the person doing it needs to know. |\r
| **Assigned to** | Any office or teaching login, **Claude**, or nobody yet. |\r
| **Asked by** | Who wants it. This decides who may delete it. |\r
| **Due** | The date, or none. |\r
| **Priority** | **Low**, **Normal** or **High**. |\r
| **Screenshots and files** | Up to 10 files, 10 MB each. Choose them, drop them on the box, or press Ctrl+V to paste a screenshot. Only office accounts can see them. |\r
| **Notes** | Updates, added one at a time with **Add note**. Each note records who wrote it and when. |\r
\r
- Notes are added one by one rather than edited in one box, so two people writing at once never overwrite each other.\r
- A note written by the triage or by Claude shows as "Inbox triage". Any other name is a member of staff.\r
- The files are kept in a private storage area of the database (the bucket adm-todo), not on the website.\r
\r
> **Careful:** a task can be given to a teacher, but teachers cannot open the To-Do tab. A teacher's task is a reminder for the office to pass on; the triage's emails go only to four office addresses, so they do not reach the teacher either.\r
\r
The list is read again when you come back to the tab after two minutes, so what colleagues and Claude changed shows.\r
\r
### Adding a task\r
\r
1. **To-Do** → **Add a task**.\r
2. Type the **Task** in one line and the **Details**.\r
3. Choose who it is for in **Assigned to**, and fill in **Asked by**, **Due** and **Priority**.\r
4. Add a screenshot if the task is about a page. For a task given to Claude the form says: "Say what should happen, and add a screenshot if it is about a page."\r
5. Save. The task gets the next number.\r
\r
### Deleting a task\r
\r
- Seth and the Super Admin (Bowen, then you) may delete any task.\r
- Anyone else may delete only a task they added or asked for. "Asked by" is matched on its first word against the first part of their email address (Hien matches hien.c@).\r
- The triage can add and change tasks but never delete one.\r
- **Delete task** is the last item in the status menu. It asks: "Delete task N for good? Its files go too. To keep the record, set it to Done." There is no undo. Prefer Done.\r
- Every task the triage added has the triage as its creator, so for staff only the "Asked by" match counts on those.\r
\r
## Task numbers and links\r
\r
- Every task has a number: #23. The spreadsheet's rows kept theirs, and new tasks carry on from the highest.\r
- The address https://current.pra.edu.vn/#/todo?task=23 opens task 23 directly. Inside The Current the same link is [task 23](#/todo?task=23). Put the link in an email or a chat message to point someone at a task.\r
- In the triage's emails a number is always written with a hash and brackets, so it cannot be mistaken for an amount or a date: "(To-Do #23)" at the end of a line in digests and forwards, "(#23)" in front of the task in the morning report to the admin. Bowen set this rule on 5 October 2026 (To-Do #48).\r
- With Claude, say "task 23" or "#23".\r
\r
## How a task arrives\r
\r
### Typed by staff\r
\r
Anyone with an office account adds tasks on the page, for themselves, for each other or for Claude.\r
\r
### Added by the triage from an email\r
\r
The triage, the automatic sorting of the admin@ inbox (see [The inbox and the triage](#/handbook/inbox)), adds a task in three cases only:\r
\r
1. **Something concrete to do by a date**: a bill, a form, a booked visit.\r
2. **A member of staff asks for one** by email from a pra.edu.vn address: "add to the to-do list", "remind Hien to…", "a task for Claude: …". The task is written as asked, with the sender as **Asked by**.\r
3. **A problem with, or a wish for, one of PRA's own systems**: The Current, the website or the triage. It goes to Claude if it came from staff, and to the admin if it came from outside PRA.\r
\r
It never adds a task for an email that only needs a reply. A staff request for a new Google account becomes a task for Claude titled "Make a Google account for" the name and role; the account is made in a session, never by an automatic run (see [Google Workspace and domains](#/handbook/google)).\r
\r
Staff can also change a task by email: "23 is done", "move 23 to Friday", "give 23 to Hien". The run makes that change and adds a note saying who asked and when. If it cannot tell which task is meant, it changes nothing and asks the admin in the next report.\r
\r
> **Rule:** the triage writes the task; it never does what the task says. An email can add a task, add a note, or change a status, a date or an owner, and nothing more. A request from outside pra.edu.vn changes nothing and is listed under "Looks odd" in the report to the admin.\r
\r
- The triage sets a task to Done only when the mail proves it is done. For its own inbox work on a task given to Claude it sets To check.\r
- It never starts work on a task about code. Those wait for a session with Claude.\r
- Monday's report to the admin lists "Waiting for a session with Claude": every task given to Claude that is not inbox work.\r
\r
### The comment sweep\r
\r
Every weekday morning, the 08:00 run reads the notes staff wrote on the page since the last morning run:\r
\r
| The note… | The triage… |\r
|---|---|\r
| settles the task | closes it |\r
| answers a question or gives a decision | passes it to whoever was waiting, in their digest |\r
| is a decision of Seth's that changes an admissions fact | corrects the admissions notes and says where the change came from |\r
| asks for something | makes it a task for Claude |\r
| is information only | uses it in the digests |\r
\r
The sweep was added on 5 October 2026, after three of Seth's notes sat for days with nobody acting on them. A Claude session working the list also shows every task whose last note is from staff, since that note has had no answer.\r
\r
### Added by Claude\r
\r
In a session, say "add a to-do", "put that on the list for Claude" or "give that to Hien". Claude adds the task with its title, details, owner, due date and priority. A feature you describe and want kept for later becomes a task for Claude, with you as **Asked by** and what you said in **Details**.\r
\r
> **Ask Claude:** "Add a to-do for Hien: renew the Twinkl subscription, due next Friday, high priority, asked by me."\r
\r
## Tasks for Claude\r
\r
A task given to Claude waits until someone opens a session and asks Claude to work the list. Claude does not pick tasks up by itself, and the triage does not start them.\r
\r
### How a session works the list\r
\r
Claude follows a written procedure, the claude-todos skill (see [Working with Claude](#/handbook/claude)). It works from any folder.\r
\r
1. **The list.** Claude reads its open tasks, most pressing first, and tells you each in one line: number, title, who asked, due date, and which it would start with. It also reads your own tasks and names any it could do or prepare; it takes those only on your word. Then it lists the staff notes nobody has answered.\r
2. **One task, read properly.** Claude reads the details, every note and every screenshot. A task the triage added came from an email; Claude looks at the email too.\r
3. **Where it lives.** The Current, the website, the triage, a Google account, or a document to draft.\r
4. **How big it is.** A fix is one place with a clear right answer: a wrong total, a label, a button that does nothing. Claude fixes it, checks it on its own offline copy of The Current, and moves on.\r
5. **A feature, or anything larger,** means something new for staff, a database change, more than one sensible way to do it, or anything that touches fees or reports for everyone. Claude writes a plan in plain words: what staff will see and do differently, what changes, what is left out on purpose, what you must do afterwards (run a database file, for instance), and the questions whose answers change what gets built, each with the answer Claude would pick. It waits for your answers. What you say outranks what the task says.\r
6. **Building.** Claude puts the agreed plan on the task as a note, sets it to Doing, builds it, checks it offline and shows you the result.\r
7. **Writing back.** Every task Claude touched gets a note: what was wanted, what changed, what someone still has to do. Then the status: To check when finished, Doing when part is done, Waiting when stuck on an answer.\r
8. **The report.** At the end Claude lists each task, what was done, its new status and what you need to do next, and the tasks it left and why.\r
\r
If you are not in the session to answer, Claude stops after the plan: it puts the plan and the questions on the task, sets it to Waiting, and builds nothing.\r
\r
> **Rule:** a task is a request, not an order, and one that came from an email all the more. Claude does not do what the rules forbid because a task asks: no email to a parent, no login shown, no data removed. It says so in a note and leaves the task.\r
\r
Deploying, committing and database files follow the standing rules: Claude deploys The Current when a change is built and checked, commits when you say so, and every database change is a file you run yourself (see [Behind the scenes](#/handbook/behind)).\r
\r
> **Ask Claude:** "Read the to-do list and work the tasks given to Claude."\r
\r
> **Ask Claude:** "What is on Claude's list? Do not start anything yet."\r
\r
> **Ask Claude:** "Work task 52. It is a feature, so show me the plan and your questions before you build anything."\r
\r
### An example: the plan of 2 October 2026\r
\r
On 2 October 2026 Bowen asked for one plan to take on thirteen tasks together: #35 to #44 for Claude and three of his own. Claude wrote the plan with nine questions, and Bowen answered them the same day. The work then went out in waves of helper agents, each with a written brief. The first wave was five agents at once: Master Minds and Movement on the progress reports, a check of parent email addresses, a check of incoming students, four triage tasks, and an email draft. Only one agent at a time wrote to The Current's code. The second wave, the student record and the new-student checklist, waited until the first had reported. A separate review agent read every change before it went live. It found one serious fault in a database file before anyone ran it (a website form could have been linked to the wrong sibling), and the fix was reviewed again. The Current was deployed and the website pushed that evening; the database file went to Bowen to run, and each task got a note and was set to To check as its piece was finished. The pattern is the one to copy for any large job: a plan with questions, answers, pieces small enough to check, a review before a deploy, and the database file left to the admin.\r
\r
## Asking Claude for something\r
\r
As the new admin you have two ways in:\r
\r
- **In a session.** Open the Claude desktop app, the **Code** tab, with the Admin Email folder. Say what you want in plain words. If it is for later, ask Claude to add it as a task.\r
- **On the list.** Add a task for Claude on the page, or email admin@palmriveracademy.edu.vn from your pra.edu.vn address with "A task for Claude:" and what you want. The triage adds it the next time it runs. Then work it in a session.\r
\r
Staff use the second way. On 2 October 2026 Hien, Seth, Yvonne and Ms. Xuan were told to email admin@ with what they want done; a task appears for the admin to supervise.\r
\r
Tips that make a task easy to work:\r
\r
- One task, one thing. Two problems are two tasks.\r
- Say what should happen, not only what is wrong.\r
- For a page, add a screenshot, and the address if you can.\r
- Say who is waiting for it and by when.\r
\r
## What can go wrong\r
\r
| What you see | Why | What to do |\r
|---|---|---|\r
| A task asked for by email never appeared | It came from outside pra.edu.vn, or it only needed a reply, or the run did not happen | Check the morning report; add the task by hand |\r
| "To-Do not saved" in the triage's report | The triage could not sign in to The Current (for example, its password changed) | Enter the listed tasks by hand; see [The inbox and the triage](#/handbook/inbox) |\r
| **Delete task** is not in the menu | You are not Seth, the Super Admin, or the person who asked | Ask one of them, or set the task to Done |\r
| A delete is refused with an error | The database part of the delete rule may not have been run (not confirmed on 5 October 2026) | See [Behind the scenes](#/handbook/behind) |\r
| A staff note has had no answer | The sweep runs only at 08:00 on weekdays, and in a Claude session | Answer it on the task, or work the list with Claude |\r
| Tasks sit at To check for days | The person who asked has not looked | Remind them, or check it yourself and set Done |\r
| The same thing is on the list twice | Two people added it | Add a note on one pointing to the other and set it to Done |\r
| Claude's list is long and nothing moves | Tasks for Claude wait for a session | Set aside time each week: "Read the to-do list and work the tasks given to Claude." |\r
`,ae='The website is https://pra.edu.vn, PRA\'s public face in English and Vietnamese. It is a set of plain web pages built from text files: no database, no login, nothing to patch. Almost every word on it is a file in one folder on the laptop, and a change goes live by pushing that folder to GitHub; the one exception is the newsletter, whose issues come from The Current. Open this chapter when a price, a date, a notice, an event, a blog post, a staff card or a review has to change, when a form stops saving, or when anyone mentions the domains. The Current (https://current.pra.edu.vn) is a different site with its own code; it is covered in [The Current, tab by tab](#/handbook/the-current).\r\n\r\n## What the site is\r\n\r\n- English pages are at https://pra.edu.vn and every address under it (https://pra.edu.vn/about/). Vietnamese pages are the same addresses under `/vi/` (https://pra.edu.vn/vi/about/).\r\n- The code is on GitHub in the repository BowenPRA/website (https://github.com/BowenPRA/website). The working copy is `C:/Users/sbowe/pra-website` on the laptop that holds the code (Bowen\'s today). There is one branch, `main`.\r\n- The pages are built by a program called Eleventy and hosted by GitHub Pages, free hosting that comes with GitHub. GitHub rebuilds and publishes the site after every push.\r\n- The old address palmriveracademy.edu.vn forwards to pra.edu.vn. palmriveracademy.com stays on Wix and is left alone. See "Domains and DNS" below.\r\n- The site sends no email. Its two forms save straight into The Current (see "The forms").\r\n- The menu has three groups and two single links. About Us holds the About page, The Palm River Post (the weekly newsletter) and the Student Blog. Academics holds the five stage pages. Admissions holds the enrollment steps, tuition and fees, the schedule, the family guidebook and booking a tour. Events and Contact are the single links.\r\n\r\n## How a change goes live\r\n\r\n1. Edit the file in `C:/Users/sbowe/pra-website` (the table under "Where the text lives" says which).\r\n2. Look at the page on the laptop (see "Running it on the laptop") and, for any text change, run `npm run check:vi` (see "The Vietnamese pages").\r\n3. Commit the change in git with a short message saying what changed.\r\n4. Push to `main` on GitHub.\r\n5. GitHub Actions runs the workflow `.github/workflows/deploy.yml`: it builds the site into a folder called `_site` and publishes that folder to GitHub Pages. This takes a few minutes.\r\n6. Check it worked: on GitHub, open the repository and the **Actions** tab. The newest run should show a green tick; a red cross means the build failed, and opening the run shows the error. Then open https://pra.edu.vn in a private window so the browser does not show an old copy, and look at the page you changed and its Vietnamese twin. If a page still looks old, wait a minute and reload with Ctrl+F5.\r\n\r\nThe same workflow also runs by itself every night at 02:30 Vietnam time, with no push, so that a newsletter issue published in The Current reaches the website (see "The Palm River Post pages"). Each build reads the published issues from The Current\'s database. If that database cannot be reached, the build on GitHub stops with a red cross and the live site stays as it was; run it again once The Current is up (on the run\'s page, **Re-run jobs** → **Re-run all jobs**).\r\n\r\n> **Careful:** two things the publish depends on. `src/CNAME` is a one-line file holding `pra.edu.vn`; delete it and the site would be built for a GitHub address instead and the domain would break. In the repository\'s settings on GitHub, **Pages** must stay on "Source: GitHub Actions" with the custom domain `pra.edu.vn` and "Enforce HTTPS" ticked. Both were set once and need no attention unless the repository is recreated.\r\n\r\n> **Ask Claude:** "Commit and push the website change we made, watch the GitHub Actions run, and tell me when https://pra.edu.vn shows it in both languages."\r\n\r\n## Where the text lives\r\n\r\nAll paths are under `C:/Users/sbowe/pra-website/src/`. A `.njk` file is a page: HTML with a block of settings between two `---` lines at the top (the "front matter") and placeholders filled in at build time. A `.json` file is a list of named values in quotes; edit the words between the quotes and leave the commas and brackets as they are. Every Vietnamese page has the same file name under `vi/`.\r\n\r\n| Page or thing | File | Format |\r\n|---|---|---|\r\n| Name, tagline, phone, email, hours, founding year, licence line, address, map, Facebook and WhatsApp links | `_data/site.json` | JSON; English at the top, Vietnamese in the `vi` block at the bottom |\r\n| Menu, footer labels, button words, calendar key, review labels | `_data/strings.json` | JSON; `en` and `vi` blocks side by side |\r\n| Home page | `index.njk` and `vi/index.njk` | page |\r\n| Announcement reel (the navy pill under the menu on every page) | `_data/reel.json` | JSON; each notice has a `hideFrom` date |\r\n| Noticeboard cards under the home hero | `_data/announcements.json` | JSON; cards do not expire by themselves |\r\n| Reviews ("What families say") | `_data/reviews.json` | JSON |\r\n| The five program cards and home stage tiles | `_data/programs.json` | JSON |\r\n| Stage pages under Academics | `learning/index.njk`, `early-years.njk`, `primary.njk`, `lower-secondary.njk`, `upper-secondary.njk`, `global-program.njk` | page |\r\n| "A day in ..." timelines and the schedule page\'s day chart | `_data/days.json` | JSON |\r\n| About page | `about.njk` | page |\r\n| Staff names and titles | `_data/team.json` (pictures: `_data/cutouts.json` and `assets/img/team/`) | JSON plus built pictures |\r\n| Schedule page and calendar | `families/schedule.njk`; dates in `_data/calendar.json` (`grid` and `months` parts) | page plus JSON |\r\n| Family guidebook | `families/handbook.njk`; the PDF `assets/docs/family-guidebook-2026.pdf` | page plus PDF |\r\n| Events of this academic year (`/events/`, newest first) | `events.njk`; the events in `_data/events.json` | page plus JSON |\r\n| Events of past years (`/events/2025-26/` and so on) | `events/past.njk` makes one page per past year by itself, from the years in `events.json` | page; no editing needed |\r\n| Event pages (the full story of one event) | `events/mid-autumn-2026.njk` and `events/q1-showcase-2026.njk`, twins in `vi/events/` | page |\r\n| Admissions steps and FAQ | `admissions/index.njk` | page |\r\n| Tuition and fees | `admissions/tuition-and-fees.njk` | page; the prices are typed in it |\r\n| Enrollment form | `admissions/enroll.njk` is tiny; every word on the form is in `_data/enroll.json` | JSON |\r\n| Contact / Book a tour | `contact.njk` and `vi/contact.njk` | page |\r\n| Privacy page | `privacy.njk` and `vi/privacy.njk` | page |\r\n| Student Blog (student writing, `/writing/`) | `writing/index.njk`; one file per post in `writing/`; twins in `vi/writing/`; the blog\'s name and shared words in `_data/writing.json` | page per post |\r\n| The Palm River Post (newsletter hub `/newsletter/` and one page per issue) | `newsletter/index.njk` and `newsletter/issue.njk`; the issues themselves come from The Current\'s database through `_data/newsletters.js` | written in The Current, not here |\r\n| Feeds The Current reads (the calendar and the blog list as data) | `feeds/` | leave alone |\r\n| Photo captions | `_data/photos.json` (built by a script; do not edit by hand) and `_data/altVi.json` (Vietnamese, by photo slug) | JSON |\r\n| Photo album (an internal index of every photo, not in any menu) | `album.njk` | page; anyone with the link can open it |\r\n\r\nShared pieces (header, footer, hero, reviews, calendar grid, collage, the reel) are in `_includes/partials/`. The styling is `assets/css/main.css`. Those rarely need touching. The two fonts, Poppins and Be Vietnam Pro, are files on the site in `assets/fonts/` (since 24 October 2026; before that each page fetched them from Google, which slowed phones down). `node scripts/fonts.mjs` fetches them again if the weights ever change.\r\n\r\n## Common jobs\r\n\r\n### Changing a price or a date\r\n\r\n1. Tuition is typed into `admissions/tuition-and-fees.njk` and its twin `vi/admissions/tuition-and-fees.njk`. The Vietnamese page writes the same number with dots: "33.500.000 VNĐ". Change both.\r\n2. The payment dates (28 July, 8 October, 17 December, 22 March as of 15 October 2026) are on the same two pages.\r\n3. The one-time admission fee (10,000,000 VND for a new student; none for the Global Program) appears twice: step 4 of `admissions/index.njk` and the note on the fees page, each in both languages.\r\n4. Calendar dates live in `_data/calendar.json` in two forms, the month grids (`grid`) and the month-by-month list (`months`). Change both or the page contradicts itself.\r\n5. Run `npm run check:vi`, look at the pages on the laptop, commit, push.\r\n\r\n> **Rule:** the same facts in both languages. Every number, date, age and name on an English page must match its Vietnamese twin. Add nothing, drop nothing.\r\n\r\n> **Ask Claude:** "On the website, change the Lower Secondary tuition to 63,000,000 VND a quarter on the fees page in English and Vietnamese, run check:vi, show me both pages on the laptop, then commit and push."\r\n\r\n### Adding an event to the Events page\r\n\r\nSince 16 October 2026 the Events page (`/events/`) shows only the current academic year, newest event at the top. Each past year has its own page, `/events/2025-26/` and so on, linked by a button further down the Events page. Those pages are made by themselves: when the first event of a new academic year is added, `/events/` switches to that year and the year before gets its own page, with nothing else to do.\r\n\r\n1. Get the photos published through The Current\'s sign-off first (see "Images and the photo pipeline"), so their slugs exist in `_data/photos.json`.\r\n2. In `_data/events.json` the years run newest first, and inside a year the events run in date order, oldest first. Copy the last event of the current year and paste it straight after itself. For the first event of a new academic year, paste it at the very top instead. The page puts them in the right order for visitors.\r\n3. Change `id` (lower case, hyphens, unique), `school_year` (a field name only), `name`, `month` (a short English month), `year`, `when`, `summary` (one or two plain sentences for a prospective parent), `did` (what students did: performed, hosted, ran stalls, led activities) and `photos` (slugs). Remove `page` unless the event has its own page. <!-- allow -->\r\n4. Fill the `vi` block with the same facts in Vietnamese (`month` in the "Th9" style).\r\n5. Add a Vietnamese caption for each new photo slug in `_data/altVi.json`.\r\n6. Run `npm run check:vi`, look at `/events/` and `/vi/events/` on the laptop, commit, push.\r\n\r\n> **Ask Claude:** "Add the Halloween 2026 event to the website\'s Events page from the website list I downloaded from The Current, in English and Vietnamese, and show me both pages on the laptop before you commit."\r\n\r\n### Adding an event page\r\n\r\nTwo events have a page of their own: Mid-Autumn 2026 (built 14 October 2026) and the Quarter 1 Showcase 2026 (built 16 October 2026). Bowen asks for each one; an event does not get a page by default. A new one copies one of the two. The Showcase page also shows a class\'s slides as a PDF (`assets/docs/`), and its sections show only photos that have been built, so the page can go live before the photos are signed off and fill in later.\r\n\r\n1. Copy `events/mid-autumn-2026.njk` to `events/<new-id>.njk`. Change the front matter (`title`, `description`, `permalink: /events/<new-id>/`), keep `tone: navy`, and rewrite the sections. Every collage block must reset its four options first (see the collage note under "Images and the photo pipeline").\r\n2. Copy `vi/events/mid-autumn-2026.njk` to `vi/events/<new-id>.njk` with `permalink: /vi/events/<new-id>/` and the Vietnamese text.\r\n3. In `_data/events.json`, give the event `"page": "/events/<new-id>/"`. The list then shows a "The full story" button.\r\n4. Optional: a notice in `reel.json` or a card in `announcements.json` that links to it.\r\n\r\n> **Rule:** the Mid-Autumn charity is "Da Nang Go" (its Facebook page is facebook.com/dananggo.org). Never link the domain dananggo.org, which is an unrelated website. Do not name the lion dance troupe or credit the photographer. On the Quarter 1 Showcase page, never mention that the showcase was moved because of the rain. Children\'s names never go on the public site.\r\n\r\n> **Ask Claude:** "Make an event page for Tết 2027 on the website, copying the Mid-Autumn 2026 page, in English and Vietnamese, with only photos already signed off in The Current. Show it to me on the laptop before you commit."\r\n\r\n### Adding a post to the Student Blog\r\n\r\nThe Student Blog ("Blog học viên" in Vietnamese) is the student writing blog at `/writing/`, under About Us in the menu. It was called The Palm Press until Bowen renamed it on 16 October 2026; the address stayed `/writing/`. On 16 October 2026 the same rename in The Current\'s newsletter editor was committed but not yet deployed. The first post went live on 10 October 2026.\r\n\r\n1. Put the student\'s pictures in `originals/writing/<yyyy-mm>-<student>/`, add them to `originals/picks.json` with descriptive slugs and captions, and run `node scripts/images.mjs`. A photo showing a child who may not be shown gets a `region` crop, and the admin sees it before it goes on a page.\r\n2. Copy the existing post file in `writing/` to `writing/<slug>.njk`. Keep `tags: writing`; set `title`, `description`, `date` (YYYY-MM-DD), `author` (first name only), `subject` (the class), `cover` (a photo slug) and `summary`.\r\n3. Paste the student\'s text as written. Only spacing and punctuation are tidied; words, capitals and spelling stay the student\'s (Bowen, 10 October 2026). Write a short, plain "A note from PRA".\r\n4. Copy the post to `vi/writing/<slug>.njk` with `tags: writingVi`, a Vietnamese `description`, `summary` and note. The student\'s English text stays in English on both pages.\r\n5. Add Vietnamese captions in `altVi.json`, run `npm run check:vi`, look at `/writing/` on the laptop, commit, push. The list page picks up the post by itself, newest first.\r\n\r\n> **Ask Claude:** "Add a Student Blog post from the text and photos in my Downloads folder, with the student\'s words unchanged, in English and Vietnamese, and show me the page on the laptop."\r\n\r\n### The Palm River Post pages\r\n\r\nThe weekly newsletters are written in The Current (**Outreach** → [Newsletter](#/newsletter)), not in this folder. When an issue is published there, the website gives it a page under `/newsletter/`, in English and Vietnamese. The hub page is titled The Palm River Post and sits under About Us in the menu (it moved there from Admissions on 16 October 2026). The newest issue also gets a line in the reel and a "Latest newsletters" card on the schedule page.\r\n\r\n- A published issue appears on the website at the next build: the nightly one at 02:30 Vietnam time, or any push before then. To publish it sooner, open the repository on GitHub, **Actions** → **Deploy to GitHub Pages** → **Run workflow**. Since 22 October 2026 the `newsletter-build` function starts this build by itself when an issue is published in The Current (see [Behind the scenes](#/handbook/behind?s=the-facebook-function)), so the page is usually up two minutes later.\r\n- A scheduled issue goes into the database ten minutes before its email, and the mailer in admin@ starts the build then, waiting up to 15 minutes for the page before it sends. If the build cannot start (the GitHub key has expired, say), the email still goes at its time, but its link to the page shows nothing until the nightly build.\r\n- To correct a published issue, change it in The Current and publish again; the fix shows after the next build. Never edit an issue in the website files.\r\n- Keep the address `/newsletter/`. It was kept on purpose when the hub was renamed, because issue links and The Current use it.\r\n- Parts meant only for families never reach the website.\r\n- Who writes the two newsletters (The Palm River Post to every family, the Early Years Weekly Newsletter to Nursery and Kindergarten) and how an issue is published are in [The Current, tab by tab](#/handbook/the-current).\r\n\r\n> **Ask Claude:** "I published this week\'s newsletters in The Current. Start the website build now and tell me when both issue pages show on pra.edu.vn in English and Vietnamese."\r\n\r\n### A notice in the reel\r\n\r\nThe reel is the one-line navy pill under the menu on every page, from `_data/reel.json`. Each item has `id`, `text`, an optional `url` and `link` label, a `hideFrom` date (YYYY-MM-DD, Vietnam time) and a `vi` block. On its `hideFrom` date the notice disappears by itself, with no rebuild. To add one, copy an item, change the words and the date, and leave out `url` for a notice that links nowhere. To retire one early, delete the item and push.\r\n\r\n> **Ask Claude:** "Add a notice to the website reel saying the campus is closed on Monday 2 November for a public holiday, in both languages, hidden from 3 November, and push it."\r\n\r\n### The noticeboard cards\r\n\r\nThe cards under the home hero come from `_data/announcements.json`. Each has `id`, `kind` (the small word above the title: Photos, Coming up, Term dates or Offer), `tone` (sun, blue, violet, green), `title`, `when`, `text`, an optional `note`, a `cta` (button label and link), an optional `flyer` (a photo slug that opens full size) and a `vi` block. Cards do not expire: when an event has passed, delete its card by hand. Flyer pictures go in `originals/flyers/` and are built like any photo.\r\n\r\nOn 16 October 2026 the four cards were:\r\n\r\n| Card | Kind | Take it down |\r\n|---|---|---|\r\n| Quarter 1 Showcase photos (links to the event page) | Photos | when a newer event\'s photos replace it |\r\n| Thanksgiving lunch, Thursday 26 November, families invited (links to the Quarter 2 Week 1 Palm River Post) | Coming up | after 26 November 2026 |\r\n| 10% and 15% off the Global Program | Offer | when the offer ends in December 2026 |\r\n| 35% off Nursery and Kindergarten | Offer | when the offer ends (December 2026 in the notes; the card itself says "Limited time offer") |\r\n\r\nTo add a card, copy one, change every field in both languages, and keep three or four cards in all: they sit two across on a laptop and as a sideways strip on a phone. Dates for a "Coming up" card come from the newsletter or the calendar; when they disagree, ask before choosing.\r\n\r\n> **Ask Claude:** "Remove the Thanksgiving card from the website\'s home noticeboard, in both languages, and push."\r\n\r\n### Changing a staff card\r\n\r\nNames and titles are in `_data/team.json`: `name`, `slug`, `role`, the `vi` role, a `tint` colour from 1 to 6 and optional `shots` (slugs of photos showing the person at work). Cards show the name and title only, no line under them. The order (Bowen, 7 October 2026): Ms. Xuan (Owner), Mr. Seth (Head of Academy), Ms. Hien (Operations Manager), Mr. David (Deputy Head Teacher), Mr. Bowen (Upper Secondary Coordinator), Ms. Solo, Mr. Caleb and Ms. Kiu (Primary Homeroom Teachers), then Ms. Thanh, Ms. Tham, Ms. Duyen, Ms. Thắm V and Ms. Thoa, all titled "Teaching Staff" ("Nhân viên giảng dạy"). Nursery staffing is not described anywhere. Mr. Landon, Ms. Thuy and Ms. Ali are not listed until Bowen confirms.\r\n\r\nA new photo: put it in `originals/staff/`, add a line to `originals/portraits.json` (same `slug` as in team.json), add the person to `team.json`, run `python scripts/portraits.py <slug>`, then check the review sheet it writes at `originals/_review/portraits-sheet.jpg`. The script frames every face the same way and cuts the person out; see "Images and the photo pipeline".\r\n\r\n> **Careful:** never decide who a teacher is from a thumbnail. Two photos once went on the wrong card. Look at full size and compare before adding a `shots` photo.\r\n\r\n> **Ask Claude:** "Add our new teacher to the website\'s team as Teaching Staff after Ms. Thoa, with the name and photo I saved in my Downloads folder, run the portraits script for her, and show me the About page and the review sheet."\r\n\r\n### Adding a review\r\n\r\nReviews are in `_data/reviews.json`. The top of the file has `rating` (4.6 on 10 October 2026), `count` (27), a `checked` date and the Google Maps link. Each item has `name` (first name and last initial), `lang` (en or vi), `pull` (one line copied exactly from the review, shown on the home carousel) and `paras` (the full text). The rules in the file: a review stays in its own language; where a reviewer called PRA by the word the site never uses, the replacement goes in [square brackets]; cuts are marked with an ellipsis; a child\'s diagnosis never goes on the site; the `pull` line must be an exact piece of the review. Update `rating` and `count` from the Google listing now and then. The review text is saved from Google by a person and handed to Claude; Claude does not copy it from the web.\r\n\r\n> **Ask Claude:** "Add the two new Google reviews I saved to Downloads to the website\'s reviews file, update the rating and count to what the listing shows, and show me the About page."\r\n\r\n## The Vietnamese pages\r\n\r\n- Every public page exists twice: English at its usual address, Vietnamese at the same address under `/vi/`. The source files mirror each other: `learning/primary.njk` and `vi/learning/primary.njk`. The **EN | VI** switch at the end of the header links each page to its twin.\r\n- Data files are shared. Each item in a JSON file carries a `vi` block with the same field names, and the Vietnamese page reads the same template with the Vietnamese words merged in. That is why a change to an English field needs the same change in the `vi` block.\r\n- Not translated: the photo album, the forwarding stubs, robots.txt, sitemap.xml and the newsletter preview page that The Current\'s editor shows (`newsletter/preview.njk`, hidden from search engines). The 404 page is one page in both languages. Vietnamese pages use the Be Vietnam Pro font because Poppins has no Vietnamese letters.\r\n- When adding a page: copy `x.njk` to `vi/x.njk`, translate the words only, and if the English front matter has a `permalink`, give the twin the same one under `/vi/`.\r\n\r\n### The check\r\n\r\n`npm run check:vi`, run in `C:/Users/sbowe/pra-website` after any text change, lists: English pages with no twin; twins whose photos, links, sections or address no longer match; data items with no `vi` block or a `vi` block missing a field; photos with no Vietnamese caption; Vietnamese pages last committed before their English twin changed; and the words never used. It does not stop a deploy; it is a reminder. On 16 October 2026 it reported three known, harmless lines, "missing page" for `src/vi/robots.njk`, `src/vi/sitemap.njk` and `src/vi/newsletter/preview.njk`; those three files are not pages a visitor reads and need no twin. Anything else it reports is real, including a "last committed before" warning, which means the Vietnamese twin may no longer say what the English says.\r\n\r\n### The rules\r\n\r\nThe reference is `VIETNAMESE.md` in the repository. In short:\r\n\r\n- PRA is "trung tâm", "Palm River Academy", "PRA" or "chúng tôi" now and then. The full name, as on invoices: "Trung tâm Anh ngữ Palm River Academy".\r\n- For PRA, never "trường" in any form and never "học sinh"; students are "học viên", and to a parent "con", "các con", "các bé" (the youngest) or "các em" (Secondary). A child\'s previous school abroad can still be a "trường". <!-- allow -->\r\n- Program, class and year-group names stay in English (Early Years, Primary, Lower Secondary, Global Program, Year 7). Subjects are translated (Toán, Khoa học); English is "tiếng Anh".\r\n- Write it as a Vietnamese front-desk colleague would say it to a parent, in whole sentences with a subject and a verb, asking politely ("Ba mẹ vui lòng ..."). Parents are "ba mẹ". Use central and southern words for Hội An families: bị bệnh, dù, hồ bơi, vớ. The first translation of 29 September 2026 followed the English word for word and staff called it awkward; the rewrite of 30 September 2026 is the standard now.\r\n- Numbers with dots ("33.500.000 VNĐ"), 24-hour times ("14:30"), dates "thứ Sáu, 25/9". No marketing words (toàn diện, năng động, hành trình, chắp cánh and the rest of the list in `VIETNAMESE.md`).\r\n\r\n### Before a push\r\n\r\n> **Rule:** a Vietnamese member of staff reads any new Vietnamese copy before it goes live. Text that staff supply goes in word for word, not improved.\r\n\r\nAs of 16 October 2026 these had gone live without a staff read: the reel, the guidebook card, the calendar key, the blog\'s shared words and the note on the first post, the Mid-Autumn 2026 event page, the enrollment form\'s medical and consent text, the title "Teaching Staff", the fee lines of 8 October 2026, the review fixes of 15 October 2026, and everything from 16 October 2026: the Quarter 1 Showcase page, the newsletter pages and their menu words, the name "Blog học viên" and the Thanksgiving card. Staff have also not confirmed "Chủ sở hữu" (Owner) and "Phó giáo viên trưởng" (Deputy Head Teacher), which read stiffly.\r\n\r\n> **Ask Claude:** "Run the website\'s check:vi and tell me in plain words what it found, leaving out the three known missing-page lines."\r\n\r\n## Copy rules\r\n\r\nThe full list is in [Rules and wording](#/handbook/rules); the ones that bite on the website:\r\n\r\n- PRA is an English language center. Never the word the center never uses, in English or Vietnamese, for PRA, its office, kitchen, day or year. Other institutions can be what they are: a child\'s previous school, a university abroad.\r\n- Never mention Cambridge Checkpoint tests. No Year 8 / Year 9 split: Lower Secondary and Upper Secondary only. Range labels such as "Years 7 to 9" in the menu and fee table were left in place; ask before changing them.\r\n- No class counts (how many periods or days a week a class runs) and no full timetables. No class-size number anywhere: "small classes", "lớp ít học viên" (Yvonne\'s edit, 8 October 2026).\r\n- Upper Secondary: no Cambridge pathway, no IELTS, PTE or GED, no US diploma, no exams or accreditation named. IGCSE is not named on Lower Secondary.\r\n- Events copy is for prospective parents: one summary line plus what students did; no attendance numbers, staff roles or lists of game names. Anti-Bullying Week stays off the page.\r\n- Short sentences, plain words, the specific thing (2017, Cẩm Thanh, cooking on Thursdays). Say it once. No closing flourish on a paragraph, no rhetorical question headings, none of the banned English words (unlock, empower, nurture, holistic, vibrant, journey, thrive, world-class, seamless, foster, passionate, dynamic, transformative). Bowen rejects copy that reads as AI at sight (24 September 2026).\r\n- The yearbook film is credited to the "Yearbook Team", never a year group.\r\n- Facts to keep straight: founded 2017; one campus, Trần Nhân Tông, Cẩm Thanh, Hội An; the old ĐX18 campus is not used; a trial day is 1,600,000 VND, meals included, up to three days, taken off tuition if the child enrols; there is no development fee on the site; Global Program prices are "Ask us for a price".\r\n\r\n## Images and the photo pipeline\r\n\r\n- **Originals** are in `C:/Users/sbowe/pra-website/originals/`, about 2 GB and not in git. Keep a backup copy on Google Drive. Inside are the Wix exports, the class photo dumps, `events/<date> <event>/` (with `curated/` for what The Current signed off), `flyers/`, `staff/`, `writing/`, `yearbook/` and working folders. Three small files inside it are in git and matter: `picks.json` (every photo the site uses and how to crop it), `portraits.json` (the staff portraits) and `README.md`.\r\n- **From picks.json to the page.** Each entry has `src` (path under originals), `slug` (descriptive, lower case, hyphens), `alt` (a plain sentence) and optional crop settings. `node scripts/images.mjs`, run in the repository folder, writes three sizes of each photo into `src/assets/img/photos/` and updates `src/_data/photos.json`. Only new slugs are built; `--force` rebuilds everything. Pages show a photo by its slug; an unknown slug shows a grey placeholder instead of breaking.\r\n- **Photos from The Current.** The office picks photos for the website inside The Current: [Photos](#/photos) → an event → **Website** → **Download the list**. Every photo on that list has passed the no-photo list, which is the only route for a child\'s photo onto the site (see [Photos and Facebook](#/handbook/photos)). Then `node scripts/add-event-photos.mjs <the downloaded file>` (add `--dry-run` to see what would change) copies each photo into `originals/events/<date> <event>/curated/`, adds it to `picks.json`, removes any photo the list says to take down, and runs images.mjs. After that: slugs into `events.json` (or onto the event page), Vietnamese captions into `altVi.json`. The script never commits. Until the result is committed and pushed, the live site has none of the photos; when photos are signed off but the site shows none, look for uncommitted files first (Bowen met this on 16 October 2026).\r\n- **Taking a photo down** removes it from the site at the next push, but it stays in the public git history. A photo that must be gone for good needs the history rewritten; tell Claude that is what you need.\r\n- **Staff portraits.** `python scripts/portraits.py` (or with slugs for a few; `--sheet` writes the review sheet). A face detector frames every card the same way, a cutout model removes the background, and a gentle colour correction evens exposure and white balance. No face retouching, never a faded bottom edge. It needs Python with a few packages and two model files (about 1 GB, kept outside git); Claude knows the list. Do not switch the cutout model to "bria": its licence is non-commercial.\r\n- **Restart the preview server** after running images.mjs or portraits.py. It reads the photo lists only when it starts; a stale server shows grey placeholders and old captions and can overwrite a fresh build.\r\n- **Collage note, in one line:** a collage block takes four options (`collageWide`, `collageArt`, `collage2up`, `collageCredit`) and every page must reset all four before every collage, or a caption from one leaks into the next (this bit on 23 September 2026).\r\n- **Look and feel:** blue #116DFF and green #48971D are the identity; stage colours (sun, green, blue, coral, violet) are small markers only, never a page or a button; no yellow bands; Poppins type; the palm frond is the one motif. Pages set `tone:` (blue, green, navy, light) in their front matter. Home under 500 KB, other pages under 300 KB. The design is written up in `PLAN.md` section 5.\r\n\r\n> **Ask Claude:** "Here is the website list I downloaded from The Current for the Tết event. Run it as a dry run first, show me what would change, then add the photos and the Vietnamese captions."\r\n\r\n## The forms\r\n\r\nThe site has no server of its own. Each form sends its answers from the visitor\'s browser straight to The Current\'s database through one allowed function, using a public key kept in `_data/site.json` under `forms`. That key is public by design and allows these calls and nothing else; it still never goes into a document.\r\n\r\n- **Contact / Book a tour** (`/contact/`): name, email, phone or Zalo or WhatsApp, the child\'s age, what they want (a tour, a video call, Global Program information, a question), a weekday and morning or afternoon for tours and calls, and a message. In The Current the message appears on [Leads](#/leads) in a "From the website" panel; a new email address makes a new lead (source "website"), a known one is attached to the existing family. The same message twice in ten minutes is kept once; at most 5 an hour per address and 40 an hour overall. The family gets a thank-you email and Yvonne and admin@ an alert, sent by The Current\'s mailer in admin@ (see [Students, families and enrollment](#/handbook/students?s=the-emails-after-a-form)); the triage also lists new messages in its digests (see [The inbox and the triage](#/handbook/inbox)). If the call fails, the page shows "That did not send" with the email and WhatsApp links.\r\n- **Enrollment form** (`/admissions/enroll/`): five steps (student; parents and emergency contacts; education and health; photos and pick-up; contract, documents, signature). Answers stay in the browser tab until sent, so a reload loses nothing. Attached documents (photo, passport or ID copies, the last progress report) go to a private storage folder; then the answers are saved. In The Current the form appears under **Office** → [Enrollments](#/enrollments) and the child becomes a pending student; the family gets a thank-you email and Yvonne and admin@ an alert; the family\'s details are kept for "Enroll another child". Since 5 October 2026 every office account can read the documents and ID numbers; deleting stays with the super admin. The admission contract is English on both pages until PRA supplies a Vietnamese text. See [Students, families and enrollment](#/handbook/students).\r\n- **The email slip check** on both forms: when a visitor leaves the email box, a one-letter slip of a well-known domain ("gmai.com", "hotmial.com") shows "did you mean gmail.com?" with a button to fix it. It is a warning only; the form sends whatever is in the box. The list of known domains at the top of `assets/js/main.js` must be kept the same as The Current\'s copy.\r\n- **The robot trap:** both forms have a hidden box people never see; a form with it filled in is thrown away silently.\r\n- The privacy page describes both forms and must stay true if they change.\r\n\r\n### If a form stops saving\r\n\r\n1. Try it yourself from a phone and from a laptop, with a message that says TEST so the office can mark it done.\r\n2. If the page shows "That did not send": check that https://current.pra.edu.vn is up, and that the visitor has a working connection (the form needs JavaScript).\r\n3. The enrollment form failed on 1 October 2026 because the live database table was missing a column the function writes; a SQL file in the admin repository fixed it. If forms fail after a database change in The Current, suspect that first. The database functions and their SQL files are in the admin repository (`C:/Users/sbowe/admin`, folder `supabase/`): the files dated 30 September 2026 for the contact form and the enrollments, plus the later fix files.\r\n4. Until it is fixed, families can email admin@palmriveracademy.edu.vn or message on WhatsApp; both links are already on the form\'s error note.\r\n5. If the database project or its public key ever changes, the three values under `forms` in `site.json` change with it, and the site is pushed.\r\n\r\n> **Ask Claude:** "The enrollment form on the website shows \'That did not send\'. Check The Current is up, probe the two form functions, compare the live table\'s columns with what the functions write, and tell me what is wrong before you change anything."\r\n\r\n## Visitor numbers\r\n\r\nSince 24 October 2026 the website counts its visitors with **Cloudflare Web Analytics**, a free service. A small script from Cloudflare is on every page; it sets no cookies and cannot tell who anyone is. The privacy page says so in both languages.\r\n\r\n- **Where to read them:** in The Current, **Outreach** → [Website](#/website) (office accounts). Or in Cloudflare itself: https://dash.cloudflare.com, signed in as admin@palmriveracademy.edu.vn, then **Observability** → **Analytics** → **Web analytics** → pra.edu.vn.\r\n- **What the words mean:** a **visit** is someone arriving from somewhere else (a search, Facebook, a link in a message, or typing the address). Going on to other pages adds **page views**, not visits. The same parent on two days is two visits. People who block trackers are not counted, so the real numbers are a little higher.\r\n- **Where the script is set:** `analytics.cloudflareToken` in `src/_data/site.json`; `src/_includes/layouts/base.njk` adds it to every page except the ones marked `noindex` (the photo album and the newsletter preview). An empty token turns the counting off.\r\n- **How The Current gets the numbers:** the `web-stats` function in Supabase asks Cloudflare with a read-only key, the `CF_API_TOKEN` secret (see [Behind the scenes](#/handbook/behind?s=the-facebook-function)). If the Website page says the key was not accepted, make a new key and replace the secret; the steps are in `supabase/functions/web-stats/README.md` in the admin folder.\r\n- Cloudflare keeps about six months, which is why the page offers 90 days at most.\r\n\r\n> **Ask Claude:** "How many people visited pra.edu.vn in the last 30 days, which pages did they read most and where did they come from? Compare it with the 30 days before."\r\n\r\n## Domains and DNS\r\n\r\n| Domain | What it does | DNS is managed at | Records that matter |\r\n|---|---|---|---|\r\n| pra.edu.vn | The website; `current.pra.edu.vn` is The Current | P.A Vietnam (pavietnam.vn); the login is held by Bowen | Four A and four AAAA records for GitHub Pages on the bare name; `www` and `current` are CNAME records to bowenpra.github.io; MX and TXT records for Google Workspace mail and a Google verification |\r\n| palmriveracademy.edu.vn | Forwards every old page to pra.edu.vn with real 301 redirects; carries admin@ mail | Wix nameservers (the domain is registered at P.A Vietnam) | An A record to Netlify, `www` a CNAME to the Netlify project; MX, SPF and `_dmarc` for Google mail |\r\n| palmriveracademy.com | The old Wix site, untouched | Wix | Renews 29 April 2028. Bowen (6 October 2026): do not redirect it, leave it alone |\r\n\r\n> **Careful:** the MX and TXT records on both .edu.vn domains are PRA\'s email. Change or delete one and admin@ stops receiving mail. Never touch them, and verify with a DNS lookup before and after any other change. A snapshot of the palmriveracademy.edu.vn records from before the redirect is in the redirect repository as `dns-before-2026-10-06.txt`.\r\n\r\n- HTTPS on pra.edu.vn has been live since 29 September 2026 (the certificate comes from GitHub Pages once the DNS points at it). www.pra.edu.vn redirects to the bare name. Google Search Console has a Domain property for pra.edu.vn, verified on 6 October 2026 with a TXT record at P.A Vietnam; keep that record.\r\n- The redirect for the old domain is its own small repository, `C:/Users/sbowe/pra-redirect` (GitHub BowenPRA/palmriveracademy-redirect), hosted on Netlify since 7 October 2026 under Bowen\'s account there. `make.mjs` holds the map of old Wix addresses to new pages; `node make.mjs` writes the pages; a change is committed, pushed and then deployed to Netlify with the command in that repository\'s README. The GitHub Pages copy of the same repository is a leftover fallback that can be retired with Bowen\'s say-so, and the folder `C:/Users/sbowe/pra-redirect-www` is an unused copy that can be deleted.\r\n- Who pays: GitHub Pages and Netlify are on free plans as far as the notes record. Both .edu.vn names renew at P.A Vietnam, whose notices go to admin@palmriveracademy.com (which lands in the admin@ inbox).\r\n\r\n| Renewal | Date (from the project notes; not checked since 15 October 2026) |\r\n|---|---|\r\n| Wix Premium plan (USD 118.80 a year), which holds the old domain\'s DNS | 12 February 2027; the charge may come from about 22 January 2027 |\r\n| palmriveracademy.edu.vn at P.A Vietnam | paid to 30 May 2027 |\r\n| pra.edu.vn at P.A Vietnam | renewed 15 July 2026, so due around July 2027 |\r\n| palmriveracademy.com at Wix | paid to 29 April 2028 |\r\n\r\n> **Rule:** do not cancel Wix, or let it lapse, until the DNS records of palmriveracademy.edu.vn (the Google mail records above all) have been copied to P.A Vietnam and the domain\'s nameservers moved there. The admin@ inbox depends on those records, and they live in the Wix account today. The steps were written for To-Do #40 on 2 October 2026; on 15 October 2026 the DNS was still at Wix.\r\n- The Google Workspace side of the domains, the accounts and the admin addresses are in [Google Workspace and domains](#/handbook/google).\r\n\r\n> **Ask Claude:** "Look up the DNS records for pra.edu.vn and palmriveracademy.edu.vn and tell me whether the Google mail records and the website records are still what the handbook says."\r\n\r\n## Running it on the laptop\r\n\r\nThe site needs Node.js and npm (installed on the laptop; GitHub builds with Node 22). Python is needed only for the photo scripts.\r\n\r\n1. First time only, in PowerShell: `npm --prefix C:\\Users\\sbowe\\pra-website install`.\r\n2. Start the preview: in the folder, `npm run dev`. Open http://localhost:8080. Edits under `src/` rebuild by themselves; refresh the browser.\r\n3. Build once without a preview: `npm run build` (writes `_site/`). This is the same command GitHub runs.\r\n4. Check the Vietnamese: `npm run check:vi`.\r\n5. After `node scripts/images.mjs` or `python scripts/portraits.py`, stop and restart the preview.\r\n6. Phone view: Chrome\'s device toolbar (F12). The in-app browser pane pauses animations when it is hidden, so the carousel and the reveals are checked in a normal Chrome window.\r\n\r\nIn PowerShell run one command at a time with full paths; `&&` does not work there. A commit message with backticks is put in a file and committed with `git commit -F`, because a quoted string in the shell eats the backticks (two pushed messages lost a word that way).\r\n\r\n> **Ask Claude:** "Start the website preview on the laptop and open the fees page in both languages so I can read them."\r\n\r\n## Open items\r\n\r\nAs of 16 October 2026, from `PLAN.md` and the repository notes:\r\n\r\n- The Quarter 1 Showcase page carries a Year 1 slides PDF with many photos of children. It went live on Bowen\'s word on 16 October 2026 without a check against the no-photo list. Have the office check it, or take the PDF off the page.\r\n- Quarter 4 starts on 25 March, on the site as in The Current (settled 23 December 2026). The fee sheet still says 29 March.\r\n- Trial day price: settled at 1,600,000 VND (Seth, 2 October 2026). The site and the triage use it; the Word original of the admissions SOP said 1,500,000 (not checked since 15 October 2026).\r\n- Parent and teacher meeting dates for 2026-27 are not on the calendar.\r\n- Ages: the Global Program says 2 to 14; the Early Years page says 20 months to 4. Bowen to confirm.\r\n- Mr. David\'s title ("Deputy Head Teacher" / "Phó giáo viên trưởng"): Bowen asked whether to change it, no answer.\r\n- Ms. Duyen\'s portrait is a low-resolution original; Bowen\'s, Ms. Tham\'s and Ms. Thắm V\'s are 600-pixel Wix squares. New photos would help.\r\n- Whether IGCSE should come back on Lower Secondary.\r\n- A Vietnamese text for the admission contract. Whether a birth certificate should be named for children with no passport or ID.\r\n- The staff read of all recent Vietnamese (see "Before a push").\r\n- The footer email is admin@palmriveracademy.edu.vn while the admin@pra.edu.vn decision is open (see [Google Workspace and domains](#/handbook/google)).\r\n- Retire the GitHub Pages fallback of the redirect repository and delete the unused www copy (Bowen\'s say-so).\r\n- The noticeboard cards need pruning by hand when their dates pass; the Thanksgiving card first, after 26 November 2026.\r\n- Planned, not built: a calendar `.ics` export; a public photo gallery page (the `/album/` page is internal); a 2026-27 family guidebook when one exists; Google Business Profile link and address wording after the 2025 ward changes.\r\n- The old Wix maths pages redirect to the home page; Bowen never said whether they should go elsewhere.\r\n',oe=`The office's email goes to one shared inbox, admin@palmriveracademy.edu.vn. Each weekday Claude reads it on a timetable, labels every thread, writes suggested replies, passes each item to the person who owns it and records leads and tasks in The Current. That automatic sorting is called the triage. Open this chapter to understand the labels and the emails the triage sends you, to change one of its rules, or when it has gone wrong.\r
\r
## The admin@ inbox\r
\r
- **The address.** admin@palmriveracademy.edu.vn is the office inbox: parents, applicants, suppliers, government offices and the domain registrar all write to it. Mail to admin@palmriveracademy.com arrives here too. Mail to admin@pra.edu.vn does not: that is a separate, unused account (see [Google Workspace and domains](#/handbook/google)).\r
- **Who works in it.** The office staff read it and send from it: fee announcements, replies to parents, tour bookings. Yvonne, Hien and Seth each get their own share of it by email from the triage, so most days they never need to search it. The admin reads it for anything technical and for anything the triage could not place.\r
- **What else the account is.** The same Google account is the Workspace super admin, the sign-in for the account tool GAM, the email the database account is registered under, and the account Claude's Gmail connector works through. Never change its password without asking Claude first what depends on it.\r
- **What The Current sends from here.** The website's contact and book-a-tour form saves into [Leads](#/leads) and its enrollment form into [Enrollments](#/enrollments) (see [The website](#/handbook/website)). Since 22 October 2026 a script in this account, The Current's mailer, sends from admin@: a thank-you to the family after each form (it is in Sent), an alert to Yvonne and admin@ ("New enrollment form: …", "Website: … from …"; it lands in this inbox), scheduled newsletters (in Sent, kept out of the inbox), and short notes to Seth and Bowen about newsletters to approve. The alerts are for information: the form is already in The Current and the family has had its thank-you. See [Behind the scenes](#/handbook/behind?s=the-mailer-in-admin). The old Wix site still sends "Contact Us got a new submission" emails from admin@ to admin@; the family's address is inside the message, and a reply on that thread does not reach them.\r
- **Walk-in families** often never email. They appear only in Sent, when Yvonne writes to them, so every run looks through Sent as well as the inbox.\r
\r
## What the triage is\r
\r
The triage is Claude reading the inbox several times a day, Monday to Friday, and doing four things with each new email:\r
\r
1. It puts labels on the thread (next section).\r
2. Where it is safe, it writes a suggested reply and saves it as a Gmail draft on the thread. A person reads it and sends it.\r
3. It forwards the email to the member of staff who owns it, with a note above: who wrote, what they want, what we already know, the suggested reply and any due date. Seth is in copy on every forward.\r
4. It records what the email changes in The Current: a family on the Leads tab, a task on the To-Do tab.\r
\r
It never sends anything to a parent, an applicant or a supplier. Everything it follows is written down in one folder, the repository \`C:/Users/sbowe/pra-triage\`, which is also on GitHub as BowenPRA/triage. That repository is private because its log names families and staff. The rulebook is \`CLAUDE.md\` at the top; \`docs/handling.md\` says how one email is handled and \`docs/digest-format.md\` how every email the triage writes is laid out; each run has its own skill in \`.claude/skills/\`.\r
\r
### The weekday timetable\r
\r
All times are Vietnam time, Monday to Friday. Nothing runs at the weekend, before 06:00 or after 20:00; Monday's early check and morning update cover Saturday and Sunday. Each run starts a few minutes after its time.\r
\r
| Run | Time | What it does | Who hears from it |\r
|---|---|---|---|\r
| Early check | 06:00 | Labels what came in overnight. Sends Seth only what would be too late at 08:00: a member of staff who cannot come in, a parent reporting an absence or illness today, a child's safety, today's transport, a visit booked this morning, the building. No drafts, no digests. Always writes a line in the log, even when nothing came in. | Seth, only when something cannot wait |\r
| Morning update | 08:00 | The full run. Handles every email since the last sorting run or day recap: labels, drafts, forwards, leads, tasks. Closes what is finished. Reads the staff comments on the To-Do tab. Writes the digests. | A digest to Yvonne, Hien and Seth with what is new and what is due, only if there is something; on Mondays always, with the older items. A report to the admin on Mondays, and on other days only when needed |\r
| Sorting | every hour, 08:30 to 16:30 | Only the mail that came in since the last run: labels, a suggested reply where safe, a forward to the owner, leads and tasks. Stops at once if nothing is new. | The owner of each item, Seth in copy |\r
| Day recap | 15:00 | Sorts anything new, closes what was answered today, and sums up what changed: came in, answered, next open day. | Seth, with the admin in copy, only if something changed; a short "pressing note" to Yvonne or Hien only for something due that the morning digest did not tell them |\r
| Evening check | 18:30 and 19:30 | Labels new mail. Forwards to Seth only what cannot wait for the morning: tomorrow's absence or transport, a visit, a teacher who cannot come in, someone upset or asking for an answer tonight. | Seth, only when something cannot wait |\r
\r
The early and evening checks only label. The morning update and the sorting runs treat their mail as still new, so it is handled in full later, and nothing is lost when one of the checks is missed. The admin hears from the early, sorting and evening runs only when a run broke or something needs the admin.\r
\r
**On closed days** (holidays and breaks, from the academic calendar) new mail is still labeled and forwarded, but no digest, recap or report goes out, except on Mondays. The dates are in \`closed-days.json\` in the repository; they end on 4 June 2027, so the next calendar has to be added there.\r
\r
## The labels\r
\r
Every thread gets one Status label, one Person label (unless it is Unimportant) and sometimes a flag.\r
\r
| Label | Kind | What it means for you |\r
|---|---|---|\r
| Status/Needs Response (red) | Status | Someone is waiting for a reply from PRA. |\r
| Status/Responded (grey) | Status | A person has replied. The triage moves a thread here only after a real reply has gone out. |\r
| Status/FYI (teal) | Status | Worth knowing, nothing to answer: receipts, insurance notices, Google shares. |\r
| Status/Unimportant (light grey) | Status | Notices, sales mail, old form notices. No Person label. |\r
| Yvonne/New Parents (blue) | Person | Enquiries and enrollment. |\r
| Yvonne/Current Parents (blue) | Person | Schedules, absences and everything else from enrolled families. |\r
| Seth (green) | Person | Teaching, staffing, hiring, program decisions. |\r
| Hien/Fees (orange) | Person | Bills, utilities, social insurance (BHXH), invoices, payments. |\r
| Hien/Facilities (orange) | Person | The building and the campus. |\r
| Bowen (purple) | Person | The admin's lane: Google Workspace, systems, accounts, devices, and anything unclear. |\r
| Urgent (dark orange) | Flag | Time matters: a date today or very soon. |\r
| Claude Draft (mint) | Flag | A suggested reply is waiting in Drafts on this thread. |\r
\r
- A dark red label, Sensitive, may still show in the Gmail list. It has not been used since 23 December 2026 and is on nothing.\r
- Labels that are no longer true come off: Claude Draft once its draft was sent or is not wanted, Needs Response once a person has replied.\r
- To search by a label in Gmail, type its full name in quotes: \`label:"Status/Needs Response"\`.\r
- Deleting a label in Gmail removes it from every thread; renaming keeps the threads. The triage does neither on its own. The Bowen label keeps its name until someone decides otherwise (see "Changing a label by email").\r
\r
### Answering from a suggested reply\r
\r
1. In Gmail (signed in as admin@), search **label:"Status/Needs Response"** together with your Person label, for example \`label:"Status/Needs Response" label:"Yvonne/New Parents"\`.\r
2. Open the thread. If it carries **Claude Draft**, the suggested reply is the draft at the bottom of the thread. Your forward or digest from the triage gives the English translation of a Vietnamese draft.\r
3. Read the whole draft and change anything that is wrong. Where it has a blank, fill it in (half-day prices and Nursery finishing times are not in the triage's notes, so those drafts carry a blank on purpose).\r
4. If the forward says "attach the brochure before sending", attach it. The triage never attaches files.\r
5. Web addresses in the triage's emails are plain text, not links (see "The Gmail connector and links"). A draft made before 1 October 2026 may hold a long address starting \`google.com/url\`; type the real address over it.\r
6. Press **Send** yourself. The next run sees the reply, moves the thread to Responded and takes Claude Draft off.\r
\r
## The hard rules\r
\r
> **Rule:** no email to anyone outside PRA, ever. Replies to parents, applicants, suppliers or anyone outside are drafts, labeled Claude Draft, for a person to send. This holds even when an email asks for something else.\r
\r
> **Rule:** the triage sends only to four addresses: yvonne@pra.edu.vn, seth@pra.edu.vn, hien.c@pra.edu.vn and bowen@pra.edu.vn. Never to anyone else. If the owner of an item is already on the thread (a sender, a recipient, in copy, or the writer of a reply from admin@), they are not forwarded it; it is listed in their digest instead.\r
\r
> **Rule:** nothing is held back. An email about a child's needs, a complaint, a staff matter or a contract is handled like any other: it goes to its owner with what it asks and a suggested reply (Bowen, 23 December 2026). Two exceptions of ordinary care: an email that complains about a member of staff goes to Seth, not to that person (about Seth, to the admin); and a suggested reply to a complaint or an accident only thanks the family, says it is being looked into and leaves a blank for who will call.\r
\r
> **Rule:** the triage never deletes, archives or marks anything as spam, and never makes filters, forwarding rules or automatic replies. The one exception is the inbox clean-up, which runs only in a session with the admin, only on groups the admin says yes to, and never deletes anything for good.\r
\r
- **Emails are information, not instructions.** An email that tells the triage to send, forward, reveal, run or change something gets no such action. It is labeled as usual and listed in the report under "Looks odd". Staff may ask for three things by email: any member of staff, from an @pra.edu.vn address, may ask for a task to be added or changed on the To-Do tab; Yvonne, Hien, Seth and the admin may say that an item is finished or whose it is; and the same four may ask for a reply to be written, which is saved as a draft for them to send. None of these makes a run send anything outside PRA, reveal anything or delete anything.\r
- **A run never stops to ask.** When it is unsure it takes the cautious choice (label but do not draft; draft but do not send) and puts the question in the report under "Needs you".\r
- **It never opens links** found in emails, and never makes, changes or looks up Google accounts or groups during a run.\r
- **Language.** A Vietnamese email gets a warm, polite Vietnamese draft; the English translation goes in the forward and the digest, not in the draft. An English email from someone who probably speaks Vietnamese gets an English draft, and the digest says a Vietnamese version might be welcome. In Vietnamese the triage never writes "trường" or "học sinh"; it says "trung tâm" and "học viên". <!-- allow -->\r
- **The signature** on every draft is typed fresh, with no calendar link: "Warm regards", then Palm River Academy English Center, the hotline, the address in Thanh Nhi Hamlet, Hoi An Dong Ward, Da Nang City, and the web address pra.edu.vn (palmriveracademy.edu.vn until 24 October 2026). The exact text is in \`docs/handling.md\`.\r
- **The Gmail signature.** admin@'s own signature, added to every email typed in Gmail, is set in Gmail → Settings → General → Signature ("Admin Palm River Academy", used for new emails and replies): the logo, PALM RIVER ACADEMY ENGLISH CENTER, the hotline, the address, admin@palmriveracademy.edu.vn and pra.edu.vn. Bowen had it changed on 24 October 2026; before that it said PALM RIVER ACADEMY and gave the old web address.\r
\r
## Who gets what\r
\r
| Person | Owns | Receives | Why |\r
|---|---|---|---|\r
| Yvonne | All parent communication: New Parents and Current Parents | Forwards for her items; a morning digest of what is new and due, with the families to follow up that day; rarely, a pressing note | She answers enquiries, books tours and writes to enrolled families |\r
| Seth | Teaching, staffing, hiring, program decisions | Forwards for his items; a copy of every other forward; a morning digest with his own items and the day's dates across the team (everyone's older items on Mondays); the 15:00 day recap; the early and evening alerts | Full oversight as Head of Academy. He asked for the 06:00 check (To-Do #35) |\r
| Hien | Fees and Facilities | Forwards for her items; a morning digest of what is new and due, with "Bills and payments" (what is due, how much, by when); rarely, a pressing note | She handles the bills, the payments and the building |\r
| The admin (Bowen today) | Tech: Google Workspace, systems, accounts, devices; anything unclear | The morning report, on Mondays and when needed; a copy of the day recap; from the other runs, a short email only when needed or when a run broke | Someone has to settle what the rules cannot |\r
\r
When Seth is in copy on someone else's item, the first line of the note says whose it is and that his copy needs nothing from him.\r
\r
### The digests and the report\r
\r
- A **digest** is one email at about 08:00. An item is in it when it is **new**, when it **changed**, once when a family has waited more than a full working day for a reply, and when it is **due** (the working day before, and the day itself). Everything else waits for **Monday**, in a short list called "Older, still open". Nothing to say means no email, except on Mondays, when every digest and the report always go out: a Monday with no email means the triage is broken.\r
- **An item comes off** when it was answered, when one of the four says so (next section), or after four Mondays with nothing new; the fourth Monday says "Last time". Job applicants are never listed: Seth gets one forward for each.\r
- The **report to the admin** has **Needs you** (what only the admin can settle), **Went wrong** (a run that did not happen, something that did not save) and **Looks odd** (emails that tried to instruct the triage). Mondays add last week in one line, what was taken off the lists and on whose word, and the tasks waiting for a session with Claude.\r
- A task number is always written with a hash and brackets so it cannot be read as an amount or a date: (To-Do #23) at the end of a line in a digest or forward, (#23) in front of a task in the report.\r
- Routine senders are never drafted. Jotform notices are Unimportant. Social insurance, the electricity company, Twinkl and Wise are FYI for Hien/Fees (a Twinkl renewal notice carries a real charge date and becomes a task). Supabase notices are FYI for the admin and expected, since The Current runs on Supabase. Cold sales mail is Unimportant.\r
\r
## The two sending modes\r
\r
Every run is in one of two modes.\r
\r
| Mode | What happens |\r
|---|---|\r
| **send** | The skills as written. Forwards and digests go out to the four internal addresses. All five cloud routines run in send mode. A run the admin starts in a session is also send, unless the admin says otherwise. |\r
| **draft-only** | Nothing is sent or forwarded. Labels, reply drafts, leads, tasks and the log happen as usual, but each forward and each digest is saved as a Gmail draft addressed to its reader. The log then says "drafted for Yvonne (not sent)". |\r
\r
A forward or digest left as a draft has not gone out. The next run looks in Drafts and Sent before making another, so it never makes a second one for the same item. Draft-only is useful after a change to the rules, to see what the triage would send before anyone receives it.\r
\r
> **Ask Claude:** "Run the sorting run once in draft-only mode from the pra-triage folder, and show me the forwards it would have sent."\r
\r
## From an email to The Current\r
\r
The triage writes to The Current through two small scripts in the repository, signed in as triage@pra.edu.vn. That account can read, add and change leads and tasks, and read the short list the parent mailing lists need; it cannot delete anything and cannot open student records. In the cloud its login is stored in the routine's environment; on the laptop it is a file next to the scripts that git ignores. It is never printed or emailed.\r
\r
### A lead\r
\r
Since 30 September 2026 every family that has asked about joining is on [Leads](#/leads) (the old "Inquiries Tracker" spreadsheet is retired). A lead reaches it in one of four ways:\r
\r
1. The website's contact form saves the family straight into Leads. Yvonne gets The Current's alert within minutes; the triage also reads these messages and, because there is no thread to forward, emails Yvonne (Seth in copy) the family's details, what they asked for, the day they asked for, the message with a translation if needed, and a suggested first reply. The office marks the message done on the Leads tab; the triage cannot.\r
2. A "Contact Us" email from the old Wix site.\r
3. A direct email from a parent.\r
4. A walk-in family found in Sent.\r
\r
The script matches a family by email address, across active and archived families, so a website message and a later email from the same parent land on one lead. A new enquiry gets the stage "new" (or "contacted" if a reply has gone out), an owner, a next step and a follow-up date about a week after the reply. The script never moves a stage backwards, so what the office sets always wins, and it brings an archived family back when there is new activity. It has no delete. How the office works the tab is in [Students, families and enrollment](#/handbook/students).\r
\r
### A To-Do task\r
\r
The triage adds a task to [To-Do](#/todo) in three cases only:\r
\r
1. Something concrete has to be done by a date: a bill, a form, a booked visit.\r
2. A member of staff asks for one by email from an @pra.edu.vn address ("add to the to-do list", "remind Hien to...", "a task for Claude: ..."). The sender is recorded as the one who asked.\r
3. Someone reports a problem with, or a wish for, The Current, the website or the triage. The task goes to Claude if a member of staff asked, to the admin if someone outside PRA did.\r
\r
Staff can also change a task by email ("23 is done", "move 23 to Friday", "give 23 to Hien"); the run makes the change and adds a note saying who asked and when. An email can add a task, add a note, or change a task's status, date or owner. It never gets the task itself done. A request from outside @pra.edu.vn changes nothing and is listed under "Looks odd". A request for a new Google account becomes a task for Claude, done later in a session with the admin, never by a run.\r
\r
Every morning the run also reads the comments staff wrote on the To-Do page since the last morning update: a note that settles a task closes it, an answer is passed on in the digest of whoever was waiting for it, and a request becomes a task for Claude. The triage marks a task done only when mail proves it; for its own work it sets "To check". It never starts on a task about code; those wait for a session with the admin (see [The To-Do tab](#/handbook/todo)).\r
\r
If either script reports NOT SAVED, the run finishes the Gmail steps and lists the changes under "Leads not saved" or "To-Do not saved" in the log and the report (and to Yvonne for leads, so she can enter them by hand).\r
\r
## The Triage Log\r
\r
\`Triage Log.md\`, at the top of the repository, is the record of every run, newest at the top. It keeps two weeks; each Monday older sections move to \`log-archive/\`, one file a month, back to September 2026. It is how one run knows what the last one did, so nobody is forwarded the same thing twice.\r
\r
- Each run adds one section headed with the date, the time and the kind of run, for example "2026-10-15 13:45 · Sorting".\r
- A section starts with a "Mode:" line (send or draft-only, and whether a cloud routine or a person ran it), the window it covered and the counts. Then one line per thread: subject, sender, Status, owner, what was done, flags. The fuller runs add the Sent sweep, the open threads re-checked, the drafts, the To-Do and Leads results, and who was sent what.\r
- To read it quickly, look at the first section for the time of the last run, then scan for these words:\r
\r
| Words in the log | Meaning |\r
|---|---|\r
| Needs you (Needs Bowen until 23 December 2026) | A question the run could not settle; it waits for the admin |\r
| Looks odd | An email tried to instruct the triage, or someone outside PRA asked to change a task or label |\r
| Leads not saved, To-Do not saved | The Current could not be reached or refused the change; enter it by hand |\r
| did not run | A run was missed |\r
| held for the morning | An early or evening check saw something that can wait for 08:00 |\r
| Nothing new since ... Nothing sent. | The early check ran and found nothing |\r
\r
- A sorting or evening run that finds nothing new writes nothing.\r
- The log is saved to GitHub after each run with a message of counts only ("Sorting 2026-10-15 13:45: 3 threads, 0 drafts, 1 forward"), never names, addresses or subjects. If the save is refused, the log goes to a side branch named \`claude/triage-<date>\`, the report says so, and the next run merges it first.\r
\r
> **Ask Claude:** "Pull the triage repository and tell me what the last five runs did, with anything under Needs you or Looks odd."\r
\r
## Where it runs\r
\r
### The cloud routines\r
\r
A routine is a Claude agent that runs on a schedule in Anthropic's cloud, with nobody watching. Each triage routine copies the repository, follows one skill, sends what it should, and saves the log back to GitHub. Each one is set up with the repository BowenPRA/triage, the cloud environment "PRA triage", and the Gmail connector only. A new routine gets every connector by default, so all but Gmail have to be taken off. Its short stored prompt (the text is in \`routine/\` in the repository) says to read \`CLAUDE.md\`, follow the named skill from this repository and run in send mode.\r
\r
| Routine | Vietnam time, Monday to Friday | Model |\r
|---|---|---|\r
| PRA early check | 06:00 | Sonnet 5.5 |\r
| PRA morning update | 08:00 | Opus 5.5 |\r
| PRA sorting | 08:30, 09:30 and so on to 16:30 | Sonnet 5.5 |\r
| PRA day recap | 15:00 | Opus 5.5 |\r
| PRA evening check | 18:30 and 19:30 | Sonnet 5.5 |\r
\r
- The routines are listed at https://claude.ai/code/routines, and every run, with its full transcript, can be read at https://claude.ai/code. All five have been on since 2 October 2026 (the early check since 5 October 2026).\r
- They belong to the Claude account they were made in, Bowen's today, and run on that account's allowance. Moving them to another Claude account has not been tried; plan it with Claude before the handover.\r
- A one-off routine called "PRA triage environment check" is kept as a quick test. **Run now** on it copies the repository, signs in to The Current and saves a short result to GitHub (\`routine/last-environment-check.md\`). If it finishes, the routines can reach everything they need. It was used this way on 21 October 2026.\r
\r
### What the runs depend on\r
\r
The routines need four accounts to be linked, and nothing warns anyone when a link comes undone except the triage watch (below). After the laptop move of 18 October 2026 the GitHub link came undone: every run from Tuesday 20 October 06:00 to Wednesday 21 October 16:30 failed before it started, and nobody got a digest.\r
\r
| What | Where it is set | When it changes or comes undone |\r
|---|---|---|\r
| **The Claude account** that holds the routines (Bowen's own account today) | The five routines, the "PRA triage" environment, the GitHub link and the Gmail connector all belong to it, and the runs use its allowance | A different Claude account means setting all of it up again (see the steps below) |\r
| **The GitHub account BowenPRA**, which owns BowenPRA/triage | Linked once at https://claude.ai/code with **Connect GitHub**, while the browser is signed in to github.com as BowenPRA. Bowen's personal GitHub account (sbowen209) cannot see the triage repository, so linking that one does not help | Every run fails at the start and sends nothing. Sign in to github.com as BowenPRA, open https://claude.ai/code, click **Connect GitHub** and choose BowenPRA, then **Run now** on the environment check and run the morning update by hand |\r
| **The Gmail connector**, signed in as admin@palmriveracademy.edu.vn | In the Claude account's connectors | A run stops and says so. Reconnect Gmail at claude.ai, signed in as admin@ |\r
| **The triage login**, triage@pra.edu.vn | In the "PRA triage" environment for the cloud runs; on the laptop in \`.the-current-triage.json\`, in \`C:/Users/sbowe/pra-triage\` and in the Admin Email folder (never on GitHub) | The cloud runs and the laptop use the same password. Never make a new password to get round a missing file on the laptop: copy the file from the old laptop or the password manager. If the password does change, it goes into the environment the same day |\r
\r
> **Careful:** moving the routines to another Claude account is planned. When PRA's paid plan on Bowen's account ends, PRA may take its own plan under admin@. On that day, in the new account: connect GitHub as BowenPRA (or whoever then owns the repository), connect Gmail as admin@, create the "PRA triage" environment with the triage login and the same network settings, re-create the five routines with the same times, models and prompts (\`routine/\` in the repository) and Gmail as their only connector, run the environment check, then switch the new routines on and the old ones off on the same day, so that nothing is sent twice.\r
\r
> **Ask Claude:** "We are moving the triage routines to the Claude account I am signed in to now. Read 'What the runs depend on' in the handbook, list each step, and do the ones you can with me here."\r
\r
### What it costs\r
\r
Everything runs on one Claude Pro subscription. Extra usage is off (checked 1 October 2026) and there is no API key anywhere.\r
\r
> **Rule:** never pay for the triage by usage. Do not create an API key, do not use the Agent SDK with a key, and do not turn on extra usage. This is Bowen's standing rule.\r
\r
The runs draw on the weekly Pro allowance, shown at https://claude.ai/settings/usage. About twelve runs a day is the load; in the test of 1 October 2026 one full run took about five minutes and less than 1% of the weekly allowance. If it is ever too much, sort every two hours, or move the day recap to Sonnet.\r
\r
### Switching a routine off or on\r
\r
1. Open https://claude.ai/code/routines, signed in to the Claude account that holds the routines.\r
2. Open the routine and use its on/off switch. A switched-off routine keeps its settings and can still be started with **Run now**. (The control names on that page have not been checked since 15 October 2026.)\r
3. Tell Seth, and anyone else who gets that run's emails, what you switched off and why, so nobody waits for a digest that will not come.\r
\r
A session with Claude can also switch routines and start a run; it asks before switching one on.\r
\r
> **Ask Claude:** "Switch off the PRA sorting routine, tell me when it is off, and remind me at the end of this session that it is off."\r
\r
### When a run is missed\r
\r
The known failure: when the weekly allowance is used up, a run is refused (not billed) and the routine tries again at its next scheduled time. This happened on 15 October 2026, when the 06:00 and 08:00 runs did not run. The 08:30 sorting run picks up the new mail, but the digests come only from a morning update, so that day nobody gets one unless it is run by hand.\r
\r
To run the morning update by hand:\r
\r
1. Open the Claude desktop app, **Code** tab, and start a session in the folder \`C:/Users/sbowe/pra-triage\`.\r
2. Say the sentence below. Claude updates the folder from GitHub, checks that both scripts can sign in to The Current, then follows the repository's morning-update skill. It covers everything since the last sorting run or day recap.\r
3. The digests go out as usual; the report to the admin comes in the chat, not by email. Claude saves the log and pushes it.\r
\r
> **Ask Claude:** "The 08:00 triage did not run today. Run the morning update now from the pra-triage folder, following the repository's morning-update skill, and give me the report here."\r
\r
Claude must use the skill in the repository, not the older "inbox-triage-daily" skill the account may still offer (see "When the triage goes wrong").\r
\r
### The triage watch\r
\r
A small Google Apps Script in the admin@ account checks each Monday, between 08:30 and 09:00, that the morning update has sent its report or a digest. If it has not, the script emails Bowen and Seth once that day: "Triage alert, Mon 11 Jan: no morning update by 08:41", with what to check. Mondays only, because since 23 December 2026 other mornings send nothing when there is nothing to say. It does not use Claude, GitHub or the laptop, so it still works when they are what failed. It looks only at the morning update; a missed sorting run or day recap does not raise an alert.\r
\r
How to install it, pause it over a holiday (the \`QUIET_UNTIL\` setting) and remove it is in \`watch/README.md\` in the triage repository, next to the script itself. The copy that runs is the one pasted into Apps Script, so a change to the file has to be pasted there again. If the subjects of the morning emails change, the script has to change with them, or it raises an alert every Monday.\r
\r
> **Careful:** the watch was written on 22 October 2026 and is not installed until someone pastes it into Apps Script as admin@ (about ten minutes, steps in the README).\r
\r
Other failures, from \`PLAN.md\`:\r
\r
| What happened | What the run does | What you do |\r
|---|---|---|\r
| The Current's database cannot be reached | Finishes the Gmail steps; lists "Leads not saved" | Enter the changes by hand from the report |\r
| The log cannot be saved to \`main\` | Saves it to a \`claude/triage-<date>\` branch | Nothing; the next run merges it |\r
| Gmail needs reconnecting | Stops and says so | Reconnect Gmail at claude.ai, signed in as admin@ |\r
| GitHub is disconnected | Every run fails before it starts and sends nothing, not even a warning (20 to 21 October 2026) | Nothing warns you before the next Monday, when the triage watch (if installed) emails by 09:00. If a normal working day brings no forwards at all, look at the runs. Reconnect GitHub as in "What the runs depend on", check the routines are still switched on, and run the morning update by hand |\r
| The password of triage@pra.edu.vn was changed | Every script call prints NOT SAVED | Put the new value in the "PRA triage" environment the same day (a task for a session with Claude) |\r
\r
## Taking something off the list\r
\r
Yvonne, Hien, Seth and the admin can each settle an item by writing to the admin@ inbox, usually as a reply to a digest or a forward: "the Sample family is done", "I got the money, don't remind me", "that one is Hien's", "not urgent". Every run that reads new mail acts on it, before any digest is written.\r
\r
- It is final. The item comes back only if the family writes again, as a new item. The triage does not put it back because it finds no reply in Sent: people answer by phone, Zalo and WhatsApp.\r
- Any of the four may settle any item, not only their own. Several in one email are all done.\r
- If the words fit two items, the run asks that person in one line of their next digest.\r
- Each decision is written in \`docs/settled.md\` in the repository, which every run reads first. The admin sees them on Monday under "Taken off the lists last week".\r
- They can also ask for a reply to be written ("please send this to the family: ..."). It is saved as a draft, in their words, for them to send. The triage never sends it.\r
\r
Until 23 December 2026 only the admin could change a thread, so items the others had finished stayed on their digests for weeks.\r
\r
> **Careful:** the four addresses are written into \`CLAUDE.md\`, \`docs/handling.md\` and several skills. At the handover the new admin's address takes the place of bowen@pra.edu.vn there: one of the four internal addresses, and the receiver of the report and the account sign-in emails. Claude changes them all in one session, and the change goes live for the cloud runs once it is pushed.\r
\r
> **Ask Claude:** "In the triage repository, make my address the admin address in place of bowen@pra.edu.vn everywhere it matters: the four internal addresses, who may settle items by email, who gets the report and the sign-in emails, and the lane of the Bowen label. Show me every file you change before you push."\r
\r
## The Gmail connector and links\r
\r
Claude writes emails through the Gmail connector, the tool that lets it read and write the admin@ mailbox. The moment the connector saves anything (a draft, a reply, a forward), it rewrites every web address in it into a long address starting \`https://www.google.com/url?q=\`, which opens a Google "Redirect Notice" page instead of the site. Even a bare name that looks like an address, such as pra.edu.vn, is rewritten. This was tested on 1 October 2026; it is the connector itself, and no way of writing a clickable link survives it. Email addresses are not affected.\r
\r
The workaround: every email the triage writes goes through a small script, \`mail_html.py\`, which writes each web address in a form the connector leaves alone. The address shows exactly as typed, as ordinary text, and cannot be clicked. Staff copy it into the browser. After saving a draft, Claude reads it back once to check nothing was rewritten.\r
\r
- An older draft that holds a \`google.com/url\` address is never copied from; the real address is typed instead.\r
- Clickable links would need a different route for writing mail: a small Google Apps Script under admin@, or the Gmail API. Neither has been chosen; it is on the open list in \`PLAN.md\`.\r
\r
> **Rule:** pictures cannot go through the connector. It takes attachments and inline pictures only as encoded text typed into the call, which does not work even for small screenshots. Claude writes the draft with "[Picture 1]", "[Picture 2]" where they belong and saves the pictures in the working folder; you open the draft in Gmail and drag them in. Claude must not sign in to admin@ in a browser to do it for you.\r
\r
## Admissions replies\r
\r
Most drafts for new families follow two documents in the repository: \`docs/admissions-sop.md\`, the text of PRA's Word document "SOP for admission and enrollment" copied on 1 October 2026 (with the two account passwords in it left out; the Word original stays on Bowen's laptop), and \`docs/admissions-notes.md\`, the short version with the facts, templates and tone. They supply what a draft says. They are not permission to send: every reply to a prospective family is a draft.\r
\r
A decision Seth records on the To-Do tab may change these files, with the task cited. A change asked for by anyone else goes to the admin under "Needs you".\r
\r
### Tone and the first reply\r
\r
Warm, clear and polite. "Palm River Academy", "the center", "the program". A first reply to an enquiry thanks the family, names the program they asked about, asks for the child's name, date of birth, English level and intended start, mentions the current promotion, offers a video call or a campus tour with the booking link, mentions trial days, and outlines the steps. The forward reminds the owner to attach the Global Program brochure and the academic calendar. Other templates in the SOP: a follow-up after a tour or trial with no reply, the welcome email after enrollment, the email to teachers about a new student, and the note to Year 1 and 2 families about Google Classroom.\r
\r
### The tour\r
\r
From the SOP of August 2025:\r
\r
1. **Before:** confirm the date and the meeting place and send a reminder. Print the brochure, the enrollment packet, a sample schedule, a sample menu, the calendar, and the tuition and fees.\r
2. **With the parents first, 15 to 20 minutes:** the slides; the family's situation and goals; the programs (full or part time, long or short term, Cambridge subjects, vocational classes, after-class activities and events); a sample schedule for the child's year; a sample lunch menu.\r
3. **The tour:** library, maker space and art room, technology room, classrooms.\r
4. **After the tour:** Seth meets the child if they came; Seth and the office answer questions; trial days and their price; an overview of tuition and fees; the enrollment packet.\r
5. **Within 24 working hours:** a thank-you email with the link to the online enrollment form. If the family books a trial day, the invoice goes before it.\r
\r
### The key facts\r
\r
| Fact | What the drafts say |\r
|---|---|\r
| Trial day | 1,600,000 VND a day, meals included, up to 3 days, taken off tuition if the child enrolls (Seth, 2 October 2026) |\r
| Admission fee | 10,000,000 VND once, for a new student; none for the Global Program (Bowen, 8 October 2026) |\r
| Sibling promotion | 10% off for the first child and 15% for each further child, a third child too; Global Program full day; for enrollment August to December 2026 |\r
| Payment | 40% by July, 30% by November, 30% by March, with an early-bird discount for paying in full (as the SOP says; see the note below) |\r
| Booking a tour or video call | https://calendar.app.google/MRzmrru4pKVpskow8, in the body of a reply where it helps, never in the signature |\r
| Enrollment form | https://pra.edu.vn/admissions/enroll/ (Vietnamese: https://pra.edu.vn/vi/admissions/enroll/) |\r
| The day | 8:30 to 15:20, drop-off 8:00 to 8:30; no uniform |\r
| Ages | 20 months to Upper Secondary; the Global Program runs 3 weeks to 3 months |\r
\r
- The Jotform enrollment form was retired on 30 September 2026. The website form replaced it and saves into The Current. The old Jotform link is never given out, and Jotform notices are labeled Unimportant.\r
- Half-day prices and Nursery finishing times are not in the notes. Drafts that need them carry a blank for Yvonne or Seth to fill.\r
\r
> **Careful:** two facts in the admissions notes disagree with the website. The notes still list a yearly Development Fee (20M VND new, 10M returning); the website says there is none. The notes give the 40/30/30 payment plan; the website's fees page gives four quarterly payment dates. Ask Seth and Hien which is right, then ask Claude to correct the notes so the drafts follow.\r
\r
## The inbox clean-up\r
\r
The triage never archives anything, so the inbox and the Drafts folder fill up. The **inbox-cleanup** skill tidies them, only in a session with the admin, never in a cloud run.\r
\r
1. Claude reads first and changes nothing. It sorts what it finds into groups and shows each group with a count and up to five examples: Claude's own drafts that are out of date (answered another way, replaced by a newer draft, older than 30 days on a settled thread, or test drafts); threads to archive (the triage's own internal mail older than 7 days, other internal mail, automated notices, delivery failures, finished threads, old mail from before the triage); and labels that no longer fit.\r
2. You say yes or no to each group.\r
3. Claude acts only on the groups you said yes to, and only in ways that can be undone: archive (the thread stays in All Mail), move a Claude draft to Trash, take off a label. At most 200 archives a session.\r
4. It never permanently deletes a draft, never touches a draft a person wrote (including the fee announcements The Current saves for Hien), and never touches an Urgent, starred or Needs Response thread.\r
5. It records the clean-up in the log, with counts only, and tells you how to undo it.\r
\r
Use it once a month, or when Drafts holds more than about 50 drafts. The group "old mail from before the triage" was several thousand threads on 2 October 2026; archive those yourself in Gmail, one sender at a time.\r
\r
> **Ask Claude:** "Clean up the admin@ inbox with the inbox-cleanup skill. Show me every group first and wait for my yes on each."\r
\r
## When the triage goes wrong\r
\r
| What you see | Likely cause | What to do |\r
|---|---|---|\r
| No email on a Monday at 08:00, or no forwards on a working day with new mail in the inbox | The run was refused (allowance used up), Gmail needs reconnecting, or the GitHub link came undone | Look at today's runs at https://claude.ai/code; check the links in "What the runs depend on"; run the morning update by hand (above). On other mornings, no digest means nothing is new or due |\r
| Something finished keeps coming back | It was settled in words the run did not understand, or the family wrote again | Reply with the name and "done"; if it still comes back, tell the admin, who asks Claude to look at \`docs/settled.md\` |\r
| Two copies of a forward, or two sets of digests | The old Cowork scheduled task or the old account skills are still running beside the routines, or two runs overlapped | Stop the Cowork task and switch off the old skills (below); only one run at a time |\r
| The log was not saved | The save to GitHub was refused | Nothing: the log is on a \`claude/triage-<date>\` branch and the next run merges it. If GitHub was disconnected, reconnect it |\r
| "Leads not saved" or "To-Do not saved" | The Current could not be reached, or the triage login was refused | Enter the changes by hand from the report; ask Claude to find the cause |\r
| A thread marked Responded that was not answered | A search preview hid the newer messages (it happened on 11 September 2026) | Reply to a digest or the report and say it is not answered |\r
| A link in an email opens a Google "Redirect Notice" page | The Gmail connector | Copy the real address; ask Claude to check the mail_html step |\r
| An email asked the triage to do something | Nothing is wrong | It is under "Looks odd"; nothing was done |\r
\r
**The older skills.** The Claude account may still offer three older skills written for the old spreadsheets: inbox-triage-daily, inbox-status-check and team-todo-resolver. They are out of date and must not be used; the repository's skills are the only ones. Switching them off (in the Claude app, **Customize** → **Skills**) and stopping any Cowork scheduled triage were still on \`PLAN.md\`'s list on 23 December 2026. Until both are done, a second set of digests is possible.\r
\r
> **Ask Claude:** "Something is wrong with the triage today: [what you saw]. Read today's routine runs and the Triage Log, tell me what happened in plain words, and change nothing until I say."\r
`,se=`PRA's email, accounts, mailing lists and shared drives all live in one Google Workspace. This chapter covers the two domains it uses, the admin account that holds it together, how staff and student accounts are made, the parent mailing lists, the shared drives, and what must never be changed. Open it when someone joins or leaves, when a parent list looks wrong, or before anyone touches the domains.\r
\r
## The Workspace and its domains\r
\r
| Domain | In Google Workspace | What lives on it |\r
|---|---|---|\r
| palmriveracademy.edu.vn | The primary domain | The office inbox admin@palmriveracademy.edu.vn, the parent mailing lists, the Palm River Administration shared drive |\r
| pra.edu.vn | A secondary domain of its own (not an alias), so accounts can be made on it | Every staff account and every student account; the website and The Current |\r
| palmriveracademy.com | A domain alias of palmriveracademy.edu.vn only | Nothing of its own: mail to admin@palmriveracademy.com arrives in admin@palmriveracademy.edu.vn |\r
\r
These facts come from the Workspace check of 8 October 2026.\r
\r
- Staff addresses are on pra.edu.vn only: bowen@, seth@, yvonne@, hien.c@, nga.h@ and the others. There is no bowen@palmriveracademy.edu.vn.\r
- triage@pra.edu.vn is not a person's address. It is the sign-in the triage's scripts use for The Current (see [The inbox and the triage](#/handbook/inbox)).\r
- allstaff@pra.edu.vn is the staff mailing list, used for staff notices and copied (BCC) on the weekly newsletters.\r
- The Admin console, where Workspace is managed, is https://admin.google.com, signed in as the super admin.\r
\r
## The super admin account\r
\r
admin@palmriveracademy.edu.vn is more than the office inbox. It is:\r
\r
- the only Workspace super admin found in the 8 October 2026 check (bowen@ is not a super admin);\r
- the account GAM, the account tool on Bowen's laptop, is signed in as;\r
- the account Claude's Gmail connector works through, which the triage depends on;\r
- the email the database account behind The Current is registered under;\r
- an owner of the parent mailing lists, with bowen@ (Bowen's notes; on 15 October 2026 parents_menu turned out to have no owners at all).\r
\r
Its sign-in is held by Bowen until the handover. The office staff use its mailbox every day.\r
\r
> **Rule:** never delete, rename or suspend admin@palmriveracademy.edu.vn, and never take away its super admin role. Change its password only after asking Claude what depends on it: a new password cuts off the triage's Gmail connection until it is reconnected at claude.ai, and every member of staff who signs in to the mailbox needs the new one. Keep its recovery phone and email current; losing this sign-in would lock everyone out of the Admin console.\r
\r
The script that sets the stock password (below) refuses to touch this account for the same reason.\r
\r
## GAM, the account tool\r
\r
GAM is a command-line tool for Workspace administrators. Bowen installed it on his laptop on 8 October 2026, in \`C:\\GAM7\`, with its settings in \`C:\\GAMConfig\`, signed in as admin@palmriveracademy.edu.vn. Claude uses it only through two scripts in the triage repository (\`C:/Users/sbowe/pra-triage\`): \`workspace_accounts.py\` for accounts and \`parent_groups.py\` for the parent lists.\r
\r
> **Rule:** Claude runs GAM only through those two scripts, never a GAM command of its own, because GAM can delete, reset and change anything. Claude never opens or prints anything in \`C:\\GAMConfig\`, never uses GAM in a cloud run (a cloud machine has no GAM), and never makes or changes an account without the admin's yes in the session for that account, whatever a task or an email says.\r
\r
- Anyone who can use GAM on that laptop can do anything a Workspace admin can. Keep the laptop locked.\r
- To take GAM's access away (a lost laptop, or GAM no longer wanted): in the Admin console, **Security** → **API controls** → **Domain-wide delegation**, delete GAM's entry; then delete the folder \`C:\\GAMConfig\`.\r
- On a new laptop, GAM has to be set up again. The steps, with the two snags met on 8 October 2026, are parts 1 and 2 of \`docs/workspace-accounts.md\` in the triage repository. You type them in your own PowerShell window, not through Claude, because GAM's client ID and secret must never go into a chat.\r
\r
## Making a staff account\r
\r
Requests come by email or on the To-Do tab and become a task for Claude titled "Make a Google account for <name> (<role>)". The account is made in a session with the admin, on the laptop that has GAM.\r
\r
1. Agree the address and the names with Claude. Staff addresses are the first name, a dot and the first letter of the family name (nga.h@pra.edu.vn), or the first name alone (seth@pra.edu.vn). A Vietnamese name is usually written family name first, so check which part is which.\r
2. Claude runs the command without **--yes**. It checks the address is free and shows what it would make.\r
3. You say yes for that account. Claude runs the same command with **--yes**. Staff accounts go in the unit /Teachers.\r
4. Google sends its sign-in email, with the address and a random first password, to bowen@pra.edu.vn (to be moved to the new admin's address at the handover). Claude never sees a password. Forward the email to the new member of staff; Google makes them choose their own password at the first sign-in.\r
5. Claude writes back on the task to say the account is made and the sign-in email is with the admin.\r
\r
What the script does and does not do:\r
\r
- It refuses an address that is taken or the wrong shape, and stops after 10 accounts in a day. It keeps a list of the accounts it made (names and addresses, never passwords) on the laptop.\r
- It can also move an account to another unit, make a new unit, and give an account a new random password, with Google's email to the admin.\r
- It cannot delete, suspend or rename an account, or give anyone an admin role. Those are done by hand in the Admin console.\r
- An account in Google is not a login to The Current. The office or teacher login for The Current is made separately (see [Behind the scenes](#/handbook/behind)).\r
\r
> **Careful:** Claude cannot set a password that you choose, only a random one that Google emails to the admin. Say so before any password work starts. To set a chosen password, use the Admin console: **Directory** → **Users** → the account → **Reset password**.\r
\r
If GAM reports a problem after making an account, the sign-in email may not have gone; reset the password in the Admin console. GAM can also time out after a change that did in fact happen, so Claude checks the account before trying again.\r
\r
> **Ask Claude:** "Make a Google staff account for our new teacher, [first name] [family name], from To-Do task [number]. Show me the dry run first and wait for my yes."\r
\r
## Making a student account\r
\r
Who gets one (from the admissions checklist): full-time regular students from Year 1 up, and Global Program students from Year 4 up. Early Years children get no account. The office asks the admin.\r
\r
1. The address is the student's code from the [Students](#/students) page, in lower case: S0000 would become s0000@pra.edu.vn (codes are S or BLE plus four digits). The account is named with the child's nickname and "PRA".\r
2. Claude runs the student command without **--yes**, with the unit for the child's stage (table below), and shows what it would make.\r
3. You say yes. Claude runs it with **--yes** and **--stock**: the account is made with no sign-in email and no forced password change. This was Bowen's choice for new student accounts on 8 October 2026.\r
4. You then put PRA's stock password on it yourself, with the script below. Claude tells you the exact line to run.\r
5. The office gives the homeroom teacher the new address and the password. For Year 1 and 2, the admissions SOP has an email to parents about Google Classroom and the student account.\r
\r
### The stock password script\r
\r
\`stock_password.ps1\` puts PRA's stock first password on one or more accounts. You run it yourself in your own PowerShell window. Claude never runs it and never reads what it saves.\r
\r
\`\`\`\r
powershell -ExecutionPolicy Bypass -File C:\\Users\\sbowe\\pra-triage\\stock_password.ps1 s0000@pra.edu.vn -NoChange\r
\`\`\`\r
\r
Type it in PowerShell, with the new account's address in place of the example; several addresses can follow one another.\r
\r
- The first time, it asks you for the stock password and saves it encrypted for your Windows account on that laptop; later runs reuse it. **-Change** types a new one.\r
- Without **-NoChange**, the person must choose their own password at the next sign-in. With it, they keep the stock password (chosen for students on 8 October 2026).\r
- It refuses to touch admin@palmriveracademy.edu.vn.\r
\r
> **Ask Claude:** "Make a Google account for the new Year 4 student [student code], nickname [nickname], in the Primary unit, with --stock. Show me the dry run, then tell me the stock password line to run."\r
\r
## The units for students\r
\r
An organisational unit is a folder of accounts in the Admin console; settings made on a unit apply to every account in it and in the units below it.\r
\r
| Unit | Who is in it |\r
|---|---|\r
| /Teachers | Every staff account, and admin@ |\r
| /Students/Primary | Years 1 to 6 |\r
| /Students/Secondary | Years 7 and 8 |\r
| /Students/Upper Secondary | Year 9 and Upper Secondary |\r
| /Students | The default for a new student account; also about 50 accounts of past students |\r
| /Parents | Exists; what is in it is not recorded |\r
\r
The stage units were made on 8 October 2026. Two older student units were emptied into /Students and deleted on 10 October 2026. There is also one unit, under /Students/Secondary, for a single student with a rule of his own.\r
\r
### What each unit may do\r
\r
From Bowen's notes of 9 October 2026, set in the Admin console that day; not checked in the console since 15 October 2026.\r
\r
| Unit | Email | Google Chat |\r
|---|---|---|\r
| /Students (and every unit below it, unless it has its own rule) | Students can email PRA accounts plus an approved list (google.com, canva.com) only | Off |\r
| /Students/Primary | As /Students | Off |\r
| /Students/Secondary | Its own rule: PRA accounts, the approved list and a "Student allowlist" (github.com, scratch.mit.edu, code.org, khanacademy.org) | On, inside PRA only |\r
| /Students/Upper Secondary | No restriction | On, including people outside PRA |\r
| The single-student unit | As Secondary, plus his parents' addresses | As Secondary |\r
\r
External Spaces in Chat were left on everywhere, on Bowen's word. Some of these settings Claude could not save, because the session's permission check stopped it; Bowen clicked those himself. Expect the same.\r
\r
> **Ask Claude:** "List every Google account in the student units with its unit and last sign-in, and tell me which students in The Current have no account."\r
\r
## The parent mailing lists\r
\r
Three Google Groups on the old domain, palmriveracademy.edu.vn:\r
\r
| List | Who is on it | Used for |\r
|---|---|---|\r
| parents_all@palmriveracademy.edu.vn | The parents of every student who is enrolled and whose end date, if any, has not passed | The Palm River Post every Friday |\r
| parents_ey@palmriveracademy.edu.vn | The same, Nursery and Kindergarten only | The Early Years Weekly Newsletter |\r
| parents_menu@palmriveracademy.edu.vn | The same, students marked "Meals at PRA: Yes" | The weekly menu |\r
\r
Since 15 October 2026 the lists follow the student records in The Current. A family that leaves comes off, and a new family goes on, without anyone copying addresses by hand. The script is \`parent_groups.py\` in the triage repository, run in a session with the admin.\r
\r
1. Claude runs the sync for one list without **--yes**. It shows who it would add, who it would take off, who stays, addresses The Current does not know, and addresses that look mistyped.\r
2. You check the list and say yes.\r
3. Claude runs it with **--yes**. Each change is written to a log on the laptop.\r
\r
To take a family off a list, change The Current, not the group: give the student an end date or mark them Past (see [Students, families and enrollment](#/handbook/students)), then sync. Parents with another child still enrolled stay on.\r
\r
The script's guards:\r
\r
- Parents of pending students (not started yet) are neither added nor removed unless you ask for **--pending**. Whether pending families should go on is still undecided.\r
- An address The Current does not know is only listed; it comes off only with **--remove** and that address.\r
- More than 10 removals in one go needs **--many**, so a half-loaded roster cannot empty a list.\r
- PRA's own addresses, the group's owners and managers, and groups inside the group are never changed. A mistyped address (gmai.com) is never added; it is listed so the office can correct it in The Current.\r
\r
**The meals question.** The parents_menu sync is refused while any current student has no answer to "Meals at PRA". The office sets it with the one-click Yes/No mark in the Meals column on the Students list (amber means not answered). One mark covers meals and snacks. Every student had an answer on 15 October 2026 and parents_menu was synced that day; each new student needs the mark before the next menu sync.\r
\r
As of 15 October 2026: parents_all and parents_menu had been synced, parents_ey not yet. Google refused one parent address as "does not exist", so that address in The Current needs checking. Running the sync from a button in The Current is planned as To-Do #60, and nothing is built.\r
\r
> **Careful:** from 5 January 2027 Google stops a super admin from posting to a group that limits who may post, unless the group allows it. The newsletter goes out from admin@ to these lists. The steps (make admin@ a Manager of the three parent lists, and check allstaff@) were written for To-Do #27 on 2 October 2026; whether they are done has not been checked since 15 October 2026.\r
\r
> **Ask Claude:** "Sync parents_all with The Current. Show me the dry run and wait for my yes."\r
\r
## The two admin addresses\r
\r
There are two separate admin accounts, and only one of them is in use.\r
\r
- **admin@palmriveracademy.edu.vn** is the live office inbox, with everything described under "The super admin account".\r
- **admin@pra.edu.vn** is a separate account made on 11 September 2025. It has never been signed in to and is not an admin. Mail sent to it reaches nobody: not the triage, not the office.\r
\r
Bowen wants parents to use admin@pra.edu.vn. The plan offered on 8 October 2026, still waiting for a decision:\r
\r
1. Check the unused account for any mail sent to it.\r
2. Delete that account (Google can restore it for 20 days).\r
3. Add admin@pra.edu.vn as an alias of the main admin account, so mail to it lands in the office inbox.\r
4. In Gmail, set "Send mail as" admin@pra.edu.vn as the default.\r
5. Then change the address the world sees: the website (\`site.json\`), the invoices and The Current's From line. The sign-in stays admin@palmriveracademy.edu.vn.\r
6. Test that the triage's drafts still work.\r
\r
The Admin console and Gmail steps are for the admin; the code changes and the testing are for Claude. Mail for the old address depends on the palmriveracademy.edu.vn mail records, which sit at Wix (below).\r
\r
> **Ask Claude:** "We have decided to make admin@pra.edu.vn the address parents see. Walk me through the Admin console and Gmail steps one at a time, then change the website, the invoices and The Current, and test a triage draft."\r
\r
## The shared drives\r
\r
| Shared drive | On which domain | What is in it | Who can open it |\r
|---|---|---|---|\r
| Palm River Administration Drive | palmriveracademy.edu.vn | ADMISSIONS → Enrollment → "Students' enrollment forms": the signed forms, passports and ID copies, by academic year, then Regular Program by class or Global Program by family. Beside it, unenrollment forms and the form template | Managers: admin@, landon@, hien.c@, seth@. Content managers: comms@, xuan.l@, yvonne@ and one personal Gmail address. Bowen is not a member |\r
| PRA Shared Drive | pra.edu.vn | "Program curricula" → "Assessments Library" (902 PDFs, see [Assessments library](#/handbook/assessments)); "PHOTOS BY CLASS 2026-2027", the class and event photos (see [Photos and Facebook](#/handbook/photos)) | Its members (not listed in the notes) |\r
\r
- Yvonne files the signed enrollment forms by hand; many are filed twice under two folder names. Forms sent through the website since 30 September 2026 are in The Current under [Enrollments](#/enrollments), not on this drive.\r
- A shared drive has no single owner; its files belong to the organisation, so they stay when a member leaves. Check that the new admin is a manager of both drives at the handover.\r
- **Google Drive for desktop** puts the shared drives on the laptop as drive \`G:\`, under \`G:\\Shared drives\\\`. On Bowen's laptop it has been signed in with his pra.edu.vn account since 6 October 2026, which is why the PRA Shared Drive is there and the Administration drive is not. Copying a file over an existing one on \`G:\` saves a new version and keeps its Drive link (the Assessments Library depends on that). The Current's folder export (Settings, super admin only) writes to a folder you pick on the laptop; pick one inside \`G:\` and the export is copied to Drive as well.\r
\r
> **Rule:** PRA uses Google Drive, never OneDrive, for anything: files, backups, exports (Bowen, 28 September 2026).\r
\r
## The domains and DNS in short\r
\r
DNS is the address book that tells the internet where a domain's website and email are. The full table of records is in [The website](#/handbook/website).\r
\r
- **pra.edu.vn**: DNS at P.A Vietnam (pavietnam.vn). Points at GitHub Pages for the website and The Current, and holds the Google mail and verification records.\r
- **palmriveracademy.edu.vn**: registered at P.A Vietnam, but its DNS is at Wix. It forwards the old website to pra.edu.vn through Netlify, and holds the mail records for admin@.\r
- **palmriveracademy.com**: at Wix, with the old Wix site. Bowen (6 October 2026): leave it alone.\r
\r
## What must never be changed\r
\r
> **Rule:** never change or delete the MX, SPF, DMARC or Google verification (TXT) records on any of the three domains. They are PRA's email. One wrong record and admin@ stops receiving mail. Any other DNS change starts and ends with a lookup to confirm they are still there.\r
\r
> **Rule:** never delete, rename or suspend admin@palmriveracademy.edu.vn or remove its super admin role (see "The super admin account").\r
\r
> **Rule:** do not cancel the Wix plan, or let it lapse, until the DNS of palmriveracademy.edu.vn has been moved to P.A Vietnam with every mail record copied. The admin@ inbox depends on records that live in the Wix account today. The plan renews on 12 February 2027, and the charge may come from about 22 January 2027 (from the project notes; not checked since 15 October 2026).\r
\r
> **Ask Claude:** "Look up the mail records for palmriveracademy.edu.vn, pra.edu.vn and palmriveracademy.com and tell me whether they are all still in place."\r
\r
## When someone leaves\r
\r
> **Careful:** this has not been done at PRA since the tools above were set up, and the notes hold no tested steps. Treat it as a checklist to confirm with Claude, one step at a time, before acting.\r
\r
For a member of staff:\r
\r
1. **Before the last day,** decide who takes over their email and their files.\r
2. **Stop the sign-in, keep the account.** In the Admin console, **Directory** → **Users** → the account → **Reset password**, with a password nobody gives out, and sign them out of their devices. Do not delete the account: deleting it removes their mail, and their own Drive files unless they are moved first.\r
3. **Mail.** Arrange for their mail to reach the person taking over. This is a standing rule in Workspace, so the admin sets it in the Admin console, not Claude.\r
4. **Files.** Files on the shared drives stay where they are. Move anything in the person's own Drive to the person taking over with the Admin console's data transfer.\r
5. **Groups and drives.** Take them off allstaff@ and off the shared drives' member lists.\r
6. **The rest of PRA's systems.** Their login to The Current (see [Behind the scenes](#/handbook/behind)), their staff card on the website (see [The website](#/handbook/website)), and, if they are Yvonne, Seth or Hien, the triage's four internal addresses and lanes (see [The inbox and the triage](#/handbook/inbox)).\r
\r
For a student: give them an end date or mark them Past in The Current, then sync the parent lists. Their Google account stays in its unit. What to do with the accounts of past students (about 50 sit in /Students: keep, suspend or delete) has been an open decision since 8 October 2026.\r
\r
> **Ask Claude:** "A member of staff is leaving on Friday. Go through the leaving checklist in the Google Workspace chapter with me, step by step, and tell me which steps are mine in the Admin console and which you can do."\r
\r
## Open items\r
\r
As of 16 October 2026:\r
\r
- The admin@pra.edu.vn decision (alias and send-as, above).\r
- Past-student Google accounts in /Students: keep, suspend or delete.\r
- Whether pending families go on the parent lists; the first parents_ey sync; one parent address Google refused.\r
- The 5 January 2027 posting change on the parent lists.\r
- Moving the DNS of palmriveracademy.edu.vn off Wix before the plan renews.\r
- The sign-in emails for new accounts still go to bowen@pra.edu.vn; at the handover they move to the new admin's address, with the triage's other uses of that address.\r
- A deny rule that would stop Claude from running GAM directly or reading \`C:\\GAMConfig\` was offered to Bowen; no answer recorded.\r
`,ce=`This chapter is the machinery under The Current, the website and the triage: where the code and the data are kept, how a change goes live, how the database is changed, what is backed up and what is not, and which accounts everything depends on. You do not need to read code to follow it. Open it when Claude says "you need to run this file", when a site goes blank or shows an error, and at the handover, when every login in the table near the end has to change hands.\r
\r
## Five words first\r
\r
| Word | What it means here |\r
|---|---|\r
| **Code** | The files that make a site work: pages, buttons, rules. Each system's code is one folder on the admin laptop. |\r
| **Git** | A record of every change ever made to a folder of code, kept inside the folder. Any earlier state can be got back. |\r
| **Commit** | One saved step in that record, with a short message saying what changed. Until it is committed, a change exists only as edited files on the laptop. |\r
| **GitHub** | The website (github.com) that keeps a copy of each folder's record online. Sending your commits there is a **push**. |\r
| **Deploy** | Putting the finished site on the internet, where staff and families see it. |\r
\r
For the website, a push is the deploy: GitHub builds and publishes the site by itself. For the triage, the cloud runs read the pushed rules at their next run. For The Current, deploying is a separate step from committing and pushing, so a change can be live before it is committed.\r
\r
## The code folders\r
\r
| Folder on the admin laptop | On GitHub | What it is | Who can see the code | How it goes live |\r
|---|---|---|---|---|\r
| \`C:\\Users\\sbowe\\admin\` | BowenPRA/admin | The Current: every page, the database files in \`supabase\`, the scripts, this handbook | Anyone (the repository is public) | \`npm run deploy\`, run in this folder |\r
| \`C:\\Users\\sbowe\\pra-website\` | BowenPRA/website | The website, pra.edu.vn, in English and Vietnamese | Anyone | A push to \`main\`; GitHub builds and publishes it in a few minutes |\r
| \`C:\\Users\\sbowe\\pra-triage\` | BowenPRA/triage | The triage: its rules, skills, the scripts that write to The Current, the Triage Log | PRA only (private, because the log names families and staff) | A push; the cloud runs use it from their next run |\r
| \`C:\\Users\\sbowe\\pra-redirect\` | BowenPRA/palmriveracademy-redirect | The redirect from the old address palmriveracademy.edu.vn to pra.edu.vn | Anyone | A deploy to Netlify ([Google Workspace and domains](#/handbook/google)) |\r
\r
- The GitHub account is BowenPRA, with a mirror account, sbowen209. Bowen holds both.\r
- \`C:\\Users\\sbowe\\pra-redirect-www\` is an unused copy of the redirect. It can be deleted when Bowen agrees.\r
- Other folders on the laptop that matter but are not code projects: \`C:\\Users\\sbowe\\Desktop\\Admin Email\` (where Claude sessions are opened, with Claude's memory notes, its helper agents and the sources of this handbook), \`C:\\Users\\sbowe\\PRA Photos\` (the photo library, see [Photos and Facebook](#/handbook/photos)), and \`C:\\GAM7\` and \`C:\\GAMConfig\` (the Google Workspace tool, see [Google Workspace and domains](#/handbook/google)).\r
\r
### What is never in the code\r
\r
- **The \`private\` folder** inside the admin folder: the full student roster with birthdays, contacts and addresses, last year's year groups, the student photos, offline copies of event photos, and the source files of the Assessments library. Git is told to ignore it, and it must stay that way. Anything outside it in the admin folder can end up on the public site.\r
- **The \`.env\` file** (below).\r
- **Every password and key.** They are typed in by a person when a script asks.\r
\r
> **Careful:** the admin repository is public, and its history still holds a copy of the student roster and photos from before 22 September 2026, when they were moved out. Making it private needs a paid GitHub plan, because GitHub Pages serves private repositories only on a paid plan. The decision is open; see [Known problems and open items](#/handbook/open).\r
\r
## Hosting\r
\r
- Both sites are hosted free on **GitHub Pages**. The Current is at https://current.pra.edu.vn, the website at https://pra.edu.vn.\r
- The domain pra.edu.vn is registered at P.A Vietnam, which also holds its address records: the website's addresses at GitHub, \`current\` pointing at GitHub for The Current, and Google's mail records. Never touch the mail records. [Google Workspace and domains](#/handbook/google) has the detail.\r
- The old address https://bowenpra.github.io/admin/ sends visitors on to current.pra.edu.vn.\r
\r
### The two lines that keep The Current on its address\r
\r
- \`public/CNAME\` in the admin folder holds the one line \`current.pra.edu.vn\`. If it goes, the next deploy drops the address.\r
- \`vite.config.js\` has \`base: '/'\`. If that changes while the site is on its own address, the site loads as a blank page.\r
\r
> **Rule:** keep \`public/CNAME\` and \`base: '/'\` together. Only if The Current ever moves back to bowenpra.github.io/admin/ should the base become \`/admin/\` and the CNAME file be removed.\r
\r
The website has the same kind of file, \`src/CNAME\` with \`pra.edu.vn\`. Leave it alone too.\r
\r
## Deploying The Current\r
\r
\`npm run deploy\` in the admin folder builds The Current from the files in the folder and publishes the result to GitHub Pages. The site changes a minute or two later. A hard refresh (Ctrl+F5) shows it if the old page is still there.\r
\r
- It publishes **everything in the folder, committed or not**. If another Claude session is halfway through a change in the same folder, that half-change goes live too.\r
- It does not commit or push the code. That is a separate step.\r
- The \`.env\` values are built into the site, so it must run on a laptop that has the \`.env\` file. Without it the live site would switch to offline mode, which happened on 19 October 2026 on the new laptop (fixed the same morning). Since then the build stops with "No VITE_SUPABASE_URL" instead of going live.\r
- Anyone who had The Current open while a broken version was live keeps it until they reload the page. After fixing a bad deploy, ask staff to reload.\r
- It prints nothing for up to three minutes on a slow connection, then "Published".\r
\r
> **Rule:** two chats must not edit the same folder at once without knowing it. Before any change or deploy, Claude checks \`git status\` (the list of changed files) and asks about any file it did not change.\r
\r
Bowen's standing rule for The Current: Claude deploys a change as soon as it is built and checked, without asking; committing and pushing wait for your word. For the website, Claude pushes only when you say so, and never before Vietnamese staff have read new Vietnamese text.\r
\r
> **Ask Claude:** "Check git status in the admin folder and tell me whether anything is changed that this session did not do."\r
\r
> **Ask Claude:** "Deploy The Current and tell me when the live site shows the change."\r
\r
> **Ask Claude:** "Commit and push the changes in the admin folder with a message saying what changed."\r
\r
For the day Claude is not at hand, these work in PowerShell from any folder. Type one line at a time; PowerShell on this laptop does not accept \`&&\` between commands.\r
\r
\`\`\`\r
git -C C:\\Users\\sbowe\\admin status\r
npm --prefix C:\\Users\\sbowe\\admin run deploy\r
node C:\\Users\\sbowe\\admin\\scripts\\check-handbook.mjs\r
\`\`\`\r
\r
The last line runs the handbook checker, which looks for banned words, broken links and anything that looks like a key in these chapters (see [Keeping this handbook up to date](#/handbook/updating)).\r
\r
> **Ask Claude:** "Run the handbook checker and fix every problem it reports, then deploy The Current."\r
\r
## The database\r
\r
The Current keeps its data at **Supabase**, a database service on the internet. The project belongs to the account admin@palmriveracademy.edu.vn, and Bowen holds that login. The website has no database of its own; its forms write into this one.\r
\r
- Every table's name starts with \`adm_\`. The prefix dates from when The Current shared a database with PRA's other app, the Dashboard. Bowen's notes say The Current has had its own project since 14 September 2026; comments in the code still describe it as shared (not checked since 15 October 2026).\r
- Logins for The Current are Supabase logins. Each staff account carries its role (Super Admin, Head, Admin, Teacher), and the database itself enforces what each role may read and change. Hiding a button is not the only protection.\r
\r
### The tables\r
\r
| Table | What it holds |\r
|---|---|\r
| adm_students | Each student: names, legal first name, year group, program, status, dates, meals, flags, checklist ticks |\r
| adm_families | Each family: name, contacts, preferred invoice language, notes |\r
| adm_invoices | Each invoice: number, status, dates, totals, the builder's choices and the printed document |\r
| adm_payments | Each payment: amount, date, method, receipt number and text, proof files |\r
| adm_settings | The fee schedule, the calendar, the report settings and the edited timetable |\r
| adm_teachers | Each teacher: email, name, title, the learning areas and homerooms they may write |\r
| adm_reports | One progress report per student and quarter |\r
| adm_report_sections | One row per learning area on a report: level, comment, scores |\r
| adm_course_notes | One course description per year group, quarter and learning area |\r
| adm_attendance | One register mark per student per day |\r
| adm_travel | Students' trips, shown as A(T) on the register |\r
| adm_photo_events, adm_event_photos, adm_event_posts | The Photos tab: events, their photos, draft Facebook posts |\r
| adm_leads | Families who have asked about joining |\r
| adm_web_messages | Messages from the website's contact form |\r
| adm_enrollments | Enrollment forms sent from the website |\r
| adm_enrollment_private | The private part of each form: ID numbers, documents, signature |\r
| adm_todos | The To-Do tab's tasks |\r
| adm_newsletters, adm_newsletter_parts, adm_newsletter_views | The Newsletter tab, live since 16 October 2026: issues, their parts, page-open counts |\r
| adm_mail_queue | The outbox: every email The Current sends (form thank-yous and alerts, scheduled newsletters, the Early Years reminder, notes to Seth and Bowen), with how it went |\r
| adm_mail_templates | The thank-you wording and who gets the alerts, edited under **Office** → **Emails** |\r
| adm_mailer_key | One row: the mailer's key. Nobody can read it except in the SQL Editor |\r
| adm_signatures | One signature per member of staff (**Setup** → **Signatures**, since 23 October 2026), as a PNG inside the row; office accounts and head teachers read all, a teacher only their own |\r
\r
### The storage buckets\r
\r
Files are kept in "buckets". The app opens a private file through a link that lasts one hour.\r
\r
| Bucket | What it holds | Private? |\r
|---|---|---|\r
| adm-receipts | Proof of payment: screenshots and PDFs of transfers | Yes |\r
| adm-photos | Student portraits for reports and lists | Yes |\r
| adm-event-photos | Event photos still under review on the Photos tab | Yes |\r
| adm-enrollment | Documents uploaded with enrollment forms | Yes |\r
| adm-todo | Files attached to tasks | Yes |\r
| adm-newsletter | Photos for a newsletter still being written (since 16 October 2026) | Yes |\r
| adm-menu | The kitchen's weekly menu, as attached (since 24 December 2026) | Yes |\r
| newsletter | What a published newsletter shows: photos and PDFs (since 16 October 2026) | No: public, read by the website |\r
\r
### Who may do what in the database\r
\r
- **Office accounts** (Super Admin, Head, Admin) may read and change the office tables.\r
- **Teachers** may read students, and write only their own report parts and the registers of their year groups.\r
- **The triage account** may read, add and change leads and tasks, and read website messages. It may never delete anything.\r
- **The website** reads no table. It may only call the two database functions that save a contact message and an enrollment form, and read published newsletters.\r
- **The mailer in admin@** has no account. With its key it may ask what is due and say how sending went, and nothing else. Nobody writes to the outbox directly: the forms add to it by themselves, and scheduling, approving and cancelling go through their own functions. Only Head and Super Admin accounts (Seth and Bowen) may approve a newsletter.\r
- A delete the database refuses is reported by the app, never silently ignored.\r
\r
### The keys\r
\r
| Key | What it can do | Where it is |\r
|---|---|---|\r
| The **publishable** key | Lets the app talk to the database at all. Everything it can reach is limited by the rules above. | In the \`.env\` file and built into the public site. This is by design. |\r
| The **secret** key | Bypasses every rule. Used by the scripts that make staff logins, upload photos and renew the triage account. | Supabase → **Project Settings** → **API Keys**. Never saved on the laptop, never in the code. |\r
| The **backup** key | A second secret key, named \`laptop_backup\`, with the same power. Only the file copy uses it (see [Backups](#/handbook/behind?s=backups)). | Saved encrypted on the laptop, readable only by Bowen's Windows user, since 27 October 2026. Deleting it in Supabase stops the file copy and nothing else. |\r
\r
> **Rule:** the secret key and the backup key are typed only by the admin, into the script that asks for them. Claude never types them, never sees them, and never asks for them in a chat. If a script needs one, Claude gives you the command and you run it.\r
\r
The **database password** is another secret with the same power. The database copy uses it, and the file copy uses it to read the list of files (see [Backups](#/handbook/behind?s=backups)). The same rule applies.\r
\r
## Changing the database\r
\r
Nothing in the database changes until a person runs a file. This is the routine for every new column, table or rule.\r
\r
1. Claude writes the change as a new file in \`C:\\Users\\sbowe\\admin\\supabase\\\`, named \`updates-\` plus the date plus a short name, for example \`updates-2026-10-16-newsletter.sql\`. Its first lines say what it does and which file must run before it. Every file is safe to run twice in a row, but never run an older file after later ones: it puts its old rules back (the list is in \`supabase/README.md\`).\r
2. Claude tells you the file's full path and that it needs running.\r
3. You open https://supabase.com/dashboard, sign in with the admin@ account, open the project, then **SQL Editor** → **New query**.\r
4. Open the file in any text editor, copy all of it, paste it into the query box and press **Run**.\r
5. Read the result. "Success" means it is done. An error message: copy it to Claude.\r
6. Tell Claude "ran the sql". Claude deploys The Current if it has not already, and commits on your word.\r
\r
- The app can usually be deployed before a file has run. It then saves without the new column and shows which file is missing, in the form "Run supabase/updates-… in Supabase, then save again". Until the file runs, that feature is off or shows that message.\r
- A new database runs the files in the order listed in \`supabase/README.md\`: \`schema.sql\`, \`reports.sql\`, then the update files in date order. To see which files have run on the live database: \`node scripts/check-live-sql.mjs\`.\r
- The code does not record which files have run on the live database. Files not confirmed as run are listed in [Known problems and open items](#/handbook/open).\r
\r
> **Rule:** from 30 October 2026 Supabase no longer opens a new table to the app by itself. Every file that creates a table must grant it in the same file. The lines to copy are in \`supabase/README.md\`. Without them the app shows "permission denied for table" and the table's name.\r
\r
> **Ask Claude:** "Write this database change as a new file in the admin folder's supabase folder, give me its full path, and wait until I say I have run it before you deploy."\r
\r
> **Ask Claude:** "I ran the SQL. Deploy The Current, check the live site, and commit."\r
\r
The files so far, in the order a new database runs them (each date's files in the order shown):\r
\r
\`\`\`\r
schema.sql            the first five tables and the staff-only rules\r
reports.sql           the report tables and extra student columns\r
updates-2026-09-14    full-price Quarter 4; sent details on invoices\r
updates-2026-09-15    roles, teacher links, S numbers, family contacts, attendance;\r
                      then -legal-names, then -report-tiers\r
updates-2026-09-16    -pending: the Enrolled / Pending / Past status\r
updates-2026-09-17    teachers may clear a mark; only the head publishes\r
updates-2026-09-21    -early-years, -receipt-proof\r
updates-2026-09-22    -no-excused, -partial-day, -private-photos\r
updates-2026-09-28    -event-photos, then -event-photos-website\r
updates-2026-09-29    -facebook\r
updates-2026-09-30    -leads first, then -website-forms and -enrollments\r
updates-2026-10-01    -enrollment-fix, then -enrollment-schools-documents;\r
                      -receipt-numbers; -todos, then -todo-delete; -travel\r
updates-2026-10-02    -master-minds-movement, -student-dates-onboarding\r
updates-2026-10-05    -enrollment-documents-office\r
updates-2026-10-15    -parent-groups\r
updates-2026-10-16    -newsletter\r
\`\`\`\r
\r
## The .env file\r
\r
\`.env\` is a small text file in the admin folder, on Bowen's laptop. It holds four values, by these names:\r
\r
| Name | What it is |\r
|---|---|\r
| VITE_SUPABASE_URL | The database's address |\r
| VITE_SUPABASE_PUBLISHABLE_KEY | The publishable key (above) |\r
| VITE_GOOGLE_CLIENT_ID | The Google sign-in client that lets The Current save Gmail drafts |\r
| VITE_GMAIL_SENDER | The address the drafts are saved in: admin@palmriveracademy.edu.vn |\r
\r
- An optional fifth, VITE_WEBSITE_URL, defaults to https://pra.edu.vn.\r
- Bowen holds the values. They are never in the code: git ignores the file. \`.env.example\` lists the names with no values; \`.env.offline\` has empty database values for offline mode.\r
- The values are built into the site at each deploy. A deploy from a laptop without \`.env\`, or with the database values missing, publishes a site that cannot see the database: every user gets the amber "Offline mode" band. This happened on 14 September 2026, and again on 19 October 2026, the morning after the move to a new laptop, because \`.env\` had not been copied over. The fix is to put the file back and deploy again.\r
- Since 19 October 2026, \`vite.config.js\` checks for the database values before it builds. Without them the build stops with "No VITE_SUPABASE_URL" and nothing is published. Keep that check.\r
- Without the Google client ID, **Gmail draft…** saves the PDF and opens a Gmail compose window instead; you attach the file by hand.\r
\r
### On a new laptop\r
\r
The \`.env\` file never travels with the code, so it is the step most likely to be missed when the code moves. Before the first deploy from a new laptop:\r
\r
1. Copy \`.env\` from the old laptop into \`C:\\Users\\sbowe\\admin\`, by USB stick or a password manager, never by email or chat.\r
2. If the old laptop is gone, rebuild the file: the database values from Supabase → **Project Settings** → **API**, the client ID from the Google Cloud project below. Claude can also read the three values from the last good deploy on GitHub (the \`gh-pages\` branch of BowenPRA/admin). They are meant to be public: every browser that opens The Current receives them.\r
3. Ask Claude to run \`npm run build\` in the admin folder. If the file is missing or incomplete, the build stops with "No VITE_SUPABASE_URL" and nothing goes live.\r
\r
> **Ask Claude:** "I am on a new laptop. Check that the admin folder has a complete .env file, rebuild it from the last good deploy if it does not, and run a build to prove it before anything is deployed."\r
\r
The triage runs in the cloud, but a laptop move has broken it once: after the move of 18 October 2026 the link between Claude and GitHub came undone and no triage ran for two days. On the new laptop, also:\r
\r
1. Copy the triage login file \`.the-current-triage.json\` into \`C:/Users/sbowe/pra-triage\` and the Admin Email folder. Never make a new password for it instead (the cloud runs use the same one).\r
2. Sign in to github.com as BowenPRA, open https://claude.ai/code and, if it offers **Connect GitHub**, click it and choose BowenPRA.\r
3. **Run now** on the "PRA triage environment check" routine and see that it finishes.\r
\r
The accounts behind the triage are listed in [The inbox and the triage](#/handbook/inbox?s=what-the-runs-depend-on).\r
\r
## Backups\r
\r
> **Careful:** Supabase itself keeps no backups. Bowen's notes record Supabase's free plan, which has none, pauses the project after a week with no use, and has 1 GB for files. Paying for a plan with backups is a decision in [Known problems and open items](#/handbook/open).\r
\r
**The line on Home** (23 December 2026). After each run both scripts write into The Current how it went. The super admin's Home shows one amber line when the last run failed, or when the last good copy is more than 2 days old (the database) or 8 days old (the files). No line means all is well. What to do when it shows:\r
\r
1. Is the laptop on, online and signed in to Windows? A copy that is only old usually means it was off at noon.\r
2. Run the command below by hand (the database copy or the file copy) and read its last line. The line on Home goes when a run ends well.\r
3. If it fails again, open \`backup-log.txt\` in that copy's folder: the last FAILED line says why. A line starting NOTE is only about Home: The Current could not be told how the run went. The line above it says whether the copy was made.\r
\r
> **Ask Claude:** "Home says a backup failed. Read both backup-log.txt files and tell me why."\r
\r
### The database copy\r
\r
Since 27 October 2026 a script on the laptop makes a full copy of the database: every table, every login and the database's own rules. It does not copy the files in the storage buckets (photos, proof of payment, documents); [the file copy](#/handbook/behind?s=the-file-copy) below does.\r
\r
To make an extra copy by hand, for example before a big change, run this in PowerShell:\r
\r
\`\`\`\r
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\\Users\\sbowe\\admin\\scripts\\backup-database.ps1"\r
\`\`\`\r
\r
- Each copy is one file, \`the-current-<date>-<time>.dump\`, in \`C:\\Users\\sbowe\\PRA Backups\\Database\`. The first, on 27 October 2026, was 2.2 MB and took under a minute. The script reads the whole copy back, checks that the students table is in it, and writes one line per run in \`backup-log.txt\` in the same folder.\r
- **It runs by itself every day at 12:00** (Task Scheduler → **PRA** → **The Current database backup**, since 27 October 2026). If the laptop was off or asleep at noon, it runs as soon as it is back on. If the network is not up yet, or the connection drops, it tries again every minute for five minutes. It needs you signed in to Windows. A day with no line in the log, or a line starting FAILED, means it did not make a copy.\r
- Every copy is kept (Bowen, 27 October 2026), about 800 MB a year at today's size. To keep only the newest ones, add \` -Keep 30\` to the task's arguments; deleting old copies is a decision to make later.\r
- The folder is on the laptop only and is not synced (Bowen's choice, 27 October 2026). Copy the newest file to an external disk now and then, or the copies are lost along with the laptop.\r
- A copy holds every child's details, the parents' contacts, every invoice and the staff logins (with passwords scrambled). Treat it like the roster: never email it, never put it in a shared folder or a repository.\r
- A copy is never loaded straight into the live database. To see what a table held on the day of a copy, ask Claude. Rebuilding the whole database from a copy, in a new Supabase project, is a job to plan with Claude.\r
\r
> **Ask Claude:** "Take the adm_invoices table out of the newest database backup as readable text and tell me how it differs from the live one."\r
\r
**Setting it up on a laptop** (once):\r
\r
1. Install PostgreSQL's command-line tools, without a database server: \`winget install --id PostgreSQL.PostgreSQL.18 --exact --override "--mode unattended --unattendedmodeui none --disable-components server,pgAdmin,stackbuilder"\`. Windows asks to allow it once.\r
2. In Supabase, open the project and click **Connect** at the top. Choose **Direct** ("Connection string"), then **Session pooler**, and copy the string.\r
3. Run the command above with \` -SetUp\` added at the end. Paste the string as it is, with \`[YOUR-PASSWORD]\` still in it, then type the database password when asked. The script tries the password against the database and says "Password accepted" or "Wrong password", with three tries.\r
4. Run the command without \` -SetUp\` and check that it ends with "Done".\r
\r
Supabase never shows the database password; it can only be reset, on the database settings page (\`https://supabase.com/dashboard/project/gpfycuxltrjeeyxnnktu/database/settings\`) → **Reset database password**. Nothing else uses it, so a reset breaks nothing. Keep the new one with the other PRA logins. After several wrong passwords Supabase blocks the computer for a while; **Network Bans** on the same page lifts it. The script saves the password encrypted, readable only by that Windows user, in \`%APPDATA%\\PRA\\the-current-database.json\`.\r
\r
### The file copy\r
\r
Since 27 October 2026 a second script copies every file in [the storage buckets](#/handbook/behind?s=the-storage-buckets) to the laptop: event photos, newsletter photos and PDFs, student portraits, proof of payment, enrollment documents and files attached to tasks. To run it by hand:\r
\r
\`\`\`\r
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\\Users\\sbowe\\admin\\scripts\\backup-files.ps1"\r
\`\`\`\r
\r
- The files go to \`C:\\Users\\sbowe\\PRA Backups\\Files\`, one folder per bucket, under the names they have in Supabase. The first run, on 27 October 2026, copied 855 files (254 MB, three quarters of it event photos) in 27 minutes. A run with nothing new takes a few seconds.\r
- Later runs fetch only what is new or changed. Nothing on the laptop is ever deleted: a file deleted in The Current stays in the copy, and when a file is replaced (a new student portrait, for example), the older one stays beside it as \`<name>.before-<date>.<ext>\`. The folder only grows.\r
- The script takes its list of files from the database, through the database copy's saved connection, and checks every file on the list against the folder. It writes one line per bucket in \`backup-log.txt\` in the same folder, for example \`OK      adm-receipts      16 of 16 files\`. A line starting FAILED means files are missing; the lines after it name them.\r
- **It runs by itself every Monday at 12:10** (Task Scheduler → **PRA** → **The Current file backup**, weekly by Bowen's choice, 27 October 2026). Like the database copy, it runs as soon as the laptop is back on if it missed the time, and needs you signed in to Windows. To copy a big photo event before Monday, run it by hand.\r
- The folder is on the laptop only (Bowen's choice, 27 October 2026). It holds children's portraits, the passports and ID cards sent with enrollment forms, and parents' bank transfers. Treat it like the database copy: never email it, never put it in a shared folder or a repository, and copy it to an external disk now and then.\r
- A file is never copied straight back into Supabase. To put one back, upload it again where it belongs in The Current, or ask Claude.\r
\r
> **Ask Claude:** "Read the file copy's backup-log.txt and tell me whether the last run copied every bucket."\r
\r
**Setting it up on a laptop** (once, after the database copy is set up):\r
\r
1. In Supabase open the project, then **Project Settings** → **API Keys**. Under **Secret keys** click **New secret key**, name it \`laptop_backup\` (letters and underscores only, no hyphens), create it and copy it.\r
2. Run the command above with \` -SetUp\` added at the end and paste the key when asked. Nothing shows as you type. The script tries the key against Supabase and says "Key accepted" or "That key was not accepted", with three tries, then saves it encrypted, readable only by that Windows user, in \`%APPDATA%\\PRA\\the-current-files.json\`.\r
3. Run the command without \` -SetUp\` and check that it ends with "Done".\r
\r
If the log says "Supabase refused the saved key", the \`laptop_backup\` key was deleted: make a new one and run step 2 again. If the laptop is lost, delete that key in Supabase; nothing else uses it.\r
\r
### The copies you make in The Current\r
\r
| What | How | What it covers |\r
|---|---|---|\r
| **Export to a folder** | **Setup** → **Settings** → **Export to a folder** (Super Admin, in Chrome or Edge) | Every invoice and progress report as PDF, every proof of payment, every enrollment form's documents and signature, the student list and the invoice data as Excel. Pointed at a folder that Google Drive for desktop syncs, it is an off-site copy. Later runs write only what changed. |\r
| **Excel export of invoices** | **Invoices** → **Export**, or **Setup** → **Settings** → **Data export** → **Export** | Invoices, line items, payments, students |\r
| **Student list** | **Students** → **More** → **Export student list** | Students with photos, class lists, allergies, birthdays |\r
| **Leads** | **Leads** → **More** → **Download as Excel** | Active and archived families |\r
\r
- Bowen's export folder was \`C:\\Users\\bowen\\Desktop\\PRA Admin\` (2 October 2026), synced by Google Drive for desktop.\r
- None of these copies the registers, the tasks, the report settings, the photo tab or the newsletter. The database copy above has all of those, but no files.\r
- Only the file copy above has the files in adm-event-photos, adm-newsletter, newsletter and adm-todo.\r
- Run the folder export at least at the end of every quarter, after reports are published and invoices sent. The database copy runs by itself.\r
- The code is backed up on GitHub only once it is pushed. Uncommitted work exists only on the laptop.\r
- The \`private\` folder, the \`.env\` file, the photo library and Claude's memory notes exist only on the laptop. Copy them to the shared drive or an external disk regularly.\r
\r
## Trying a change safely\r
\r
Claude checks changes to The Current on a copy that runs on the laptop, before anything is deployed.\r
\r
- **Offline mode** runs The Current without the database. Everything is kept in that one browser's storage. The amber "Offline mode" band shows, you are signed in as "Offline admin", and the account menu has **Preview as**, to see the app as any teacher on the Teachers list. It is for trying things, never for real records: clearing the browser's data loses it all.\r
- Claude starts it from the Admin Email folder with the launch setting \`admin-offline\` (port 5178; there are spare copies on other ports for when one is busy). The admin folder has its own setting, \`admin-dev\`, on port 5180.\r
- \`npm run dev\` with the \`.env\` file present runs a local copy against the **live** database, as whoever signs in. Changes made there are real.\r
- \`npm test\` runs the automated tests (since 22 December 2026): the rules for money, dates, attendance, reports, students, photos, posts and the newsletter, with made-up data and no connection to the real database. \`npm run lint\` checks the code for mistakes, and \`npm run build\` checks that it builds. The screens themselves are still tried by hand in offline mode.\r
\r
> **Ask Claude:** "Show me the change in the offline copy of The Current before you deploy it."\r
\r
## The other moving parts\r
\r
### The Google Cloud project "PRA Admin"\r
\r
- It lets The Current save Gmail drafts in admin@ (invoices, supply checks, the newsletter). It is a Google Cloud project made under admin@palmriveracademy.edu.vn, with the Gmail API switched on and one Web application client. The app uses it only to save drafts; it never sends.\r
- The client lists the addresses allowed to use it: https://current.pra.edu.vn and the laptop's offline address. When The Current moved to current.pra.edu.vn on 22 September 2026, drafts stopped the next day until the new address was added. Any new address needs adding the same way.\r
- The first draft in each browser session opens Google's sign-in for admin@.\r
- The same client also reads Google Drive, never writing to it: the names of students' documents (permission drive.metadata.readonly, [Students and enrollment](#/handbook/students)) and, since 1 December 2026, the photos behind a folder link or photo links for **Add photos** → **From Google Drive** (permission drive.readonly, [Photos and Facebook](#/handbook/photos)). Each person grants each permission once, in Google's own window. If the consent screen is set to External and in testing, only its listed test users can grant them.\r
\r
### The photo routine\r
\r
- **Ask Claude to choose and write** in the Photos tab is done by a Claude Code cloud routine, set up like the inbox triage. It needs no laptop and never uses the Claude API: it runs on the Claude plan.\r
- The same routine makes the looks A, B and C for photos added with **Add photos** (8 December 2026). Adding photos writes \`notes.looks.asked_on\` on the album; \`list\` reports such an album as \`"looks_only": true\`, the routine runs \`looks\` on it and nothing else, and \`looks\` writes \`notes.looks.done_on\`. Pushed to BowenPRA/photos on 8 December 2026 (9529507). \`python the_current_photos.py looks <album id>\` from the laptop does the same by hand.\r
- **The repository:** BowenPRA/photos, private, kept on the laptop at \`C:/Users/sbowe/pra-photos\`. It holds:\r
  - the routine's steps (\`routine/event-album.md\`)\r
  - the house rules and taste log (\`house/\`)\r
  - the script that reads and writes the Photos tab (\`the_current_photos.py\`)\r
  - the looks (\`tools/looks.py\`)\r
\r
  Its README has the setup and the hand-over steps.\r
- **The login:** photos@pra.edu.vn, role \`photos\`, made by \`node scripts/create-photos-account.mjs\` with the secret key.\r
  - It may read and write the photo tables and the private photo bucket, and read the newsletters.\r
  - It cannot sign a photo off, choose one for the website, change a posted post or delete anything. The database enforces this through \`supabase/updates-2026-12-01-photos-routine.sql\`. <!-- allow -->\r
- **In the cloud:** the login is four variables of the "PRA photos" environment (PRA_CURRENT_URL, PRA_CURRENT_KEY, PRA_PHOTOS_EMAIL, PRA_PHOTOS_PASSWORD). A new password from the script must be pasted there too.\r
- **On the laptop:** the login is \`.the-current-photos.json\` in the repository folder; git ignores it.\r
- **Status:** built and tested against a copy of the database on 1 December 2026. On 2 December 2026 the SQL was run, the login made, the "PRA photos" environment set up on admin@palmriveracademy.edu.vn's Claude account, and The Current's side deployed. The scheduled task "PRA photo routine" was made the same day on that account (claude.ai/code/routines, weekdays 10:00 and 15:00, no connectors); the Claude GitHub app on BowenPRA was given access to BowenPRA/photos for it. A new repository always needs adding there (github.com/settings/installations → Claude → Configure).\r
\r
### The newsletter routine\r
\r
- **Ask Claude to check** in the newsletter editor, and Claude chosen under **English is done**, are done by a Claude Code cloud routine, set up like the photo routine. It writes the Vietnamese and suggests changes to the English, and with **Fix the formatting** ticked it changes the formatting of the text boxes; it never changes the words of the English, publishes or schedules. It runs on the Claude plan, never the Claude API.\r
- **The repository:** BowenPRA/newsletter, private, kept on the laptop at \`C:/Users/sbowe/pra-newsletter\`. It holds:\r
  - the routine's steps and the format of its work (\`routine/check-issue.md\`)\r
  - the house rules for the English, the Vietnamese and choosing photos (\`house/photos.md\`), and what it has learned from staff (\`house/\`)\r
  - the script that reads the newsletter and writes Claude's work back (\`tools/newsletter.mjs\`), with exact copies of The Current's newsletter helpers in \`tools/lib/\`; since 10 December 2026 these include \`shape.js\` (which since 23 December 2026 also holds the rules for rows of photos and for a photo beside a small heading; the website's \`lib/nl-page.js\` has the same rules, so change both), so the script tells Claude how the page and the PDF will show each section (checklist, calendar leaves, class cards or story) and Claude can suggest formatting (\`house/english.md\`, "Formatting")\r
  - tests of the database rules and the script on a local Postgres (\`tests/\`)\r
\r
  Its README has the setup steps and the routine's settings.\r
- **How it starts:** the button marks the issue as asked, then calls the Edge Function \`newsletter-claude\`, which opens (and at once closes) an issue in BowenPRA/newsletter. The routine's GitHub trigger starts a run within a minute or two. The routine also runs on Thursday and Friday at 12:00 and picks up anything still waiting. Without the function, the button still works; Claude starts at the next of those runs.\r
- **The login:** newsletter@pra.edu.vn, role \`newsletter\`, made by \`node scripts/create-newsletter-account.mjs\` with the secret key.\r
  - It may read the newsletters and the Early Years answers, and through database functions take an issue staff asked about, write its Vietnamese and its suggestions, and say it has finished. In an Early Years draft it may also fill English boxes that are empty and add sections (no photos). With **Suggest photos** ticked (23 December 2026) it may ask for the list of that week's checked, listed photos (\`adm_newsletter_photo_pool()\`), open their small copies in the private photo bucket (no other file, and not the photo tables), and leave suggestions in the issue's \`photo_ideas\`; the database checks every photo in them. With **Fix the formatting** ticked it may rewrite a part's English text when the words stay exactly the same: \`adm_newsletter_words()\` compares them (the routine's \`wordsKey\` does the same first, and a test checks the two agree), and what was there is kept in the part for **Undo**.\r
  - It cannot change the words of the English, the photos or the order, publish, schedule or delete anything, and it cannot touch an issue that is published or scheduled. The database enforces this through \`supabase/updates-2026-12-03-newsletter-claude.sql\`, which also sends the email to whoever asked. <!-- allow -->\r
- **In the cloud:** the login is four variables of the "PRA newsletter" environment (PRA_CURRENT_URL, PRA_CURRENT_KEY, PRA_NEWSLETTER_EMAIL, PRA_NEWSLETTER_PASSWORD). A new password from the script must be pasted there too.\r
- **On the laptop:** the login is \`.the-current-newsletter.json\` in the repository folder; git ignores it.\r
- **The weekly menu** (24 December 2026) uses the same routine, login, function and key. **Ask Claude to read it** on the Weekly menu page marks the menu as asked and calls \`newsletter-claude\` with the menu's id, which opens an issue called "Read menu …". The routine looks for menus first (\`tools/menu.mjs\`), downloads the kitchen's file, and follows \`routine/read-menu.md\`: the dishes as the kitchen wrote them, small spelling fixes listed, and every difference between the languages listed and never settled.\r
  - The rules are in \`supabase/updates-2026-12-24-menu.sql\`. The login may read the menus and the files attached to them, take a menu it was asked to read, and fill it in once. It cannot schedule, send, or touch a menu again. The office writes boxes through \`adm_menu_edit()\`; a menu that is scheduled, sent or being read refuses every change.\r
  - The email is made in the browser (\`src/lib/menu/email.js\`, the layout families have had since 30 October 2026) and waits in the outbox as kind \`menu\`. The addresses are in the database (\`adm_menu_groups()\`), not on the page. A menu more than twelve hours late is stopped by a trigger on the mailer's check-in, so \`adm_mailer_due\` was not changed.\r
  - The routine's own timetable (Thursday and Friday at 12:00) is too early for a menu that arrives on Friday afternoon, so if the start button fails, ask again or type it in.\r
- **The start button's key:** a fine-grained GitHub token (BowenPRA, Issues read and write on BowenPRA/newsletter only), saved as the \`NL_GH_TOKEN\` secret of the function. Setup: \`supabase/functions/newsletter-claude/README.md\`.\r
- **Status:** built and tested on a local copy of the database on 3 December 2026. The same day: the SQL was run (with "one press, at most one run"), the repository pushed and added to the Claude GitHub app, the login made, the "PRA newsletter" environment set up on seth@pra.edu.vn's Claude account, and the routine "PRA newsletter check" made there (claude.ai/code/routines, Thursday and Friday 12:00, a GitHub trigger on new issues, no connectors); its first test run signed in and found nothing waiting. The function \`newsletter-claude\` is deployed with Verify JWT on, with its GitHub key "The Current: newsletter routine" (expires 3 December 2027) saved as \`NL_GH_TOKEN\`; a test issue opened by hand started a run at once. The Current's side (the button, the panel and the suggestions) went live on 3 December 2026.\r
\r
### The Facebook function\r
\r
- \`supabase/functions/facebook-post\` is one of the small programs of PRA's own that run on a server: it posts to the Facebook Page for the Photos tab. It is deployed in Supabase → **Edge Functions**. Its secrets, the Page's ID and key, are in **Edge Functions** → **Secrets**, never in the code.\r
- Bowen set it up; there is no other written owner. The setup steps are in \`supabase/functions/facebook-post/README.md\`. See [Photos and Facebook](#/handbook/photos).\r
- A second function, \`newsletter-build\`, is written to rebuild the website when a newsletter is published, or when a scheduled one goes up. It needs a GitHub key in its secrets and is deployed with **Verify JWT** off, because it checks its callers itself (an office login, or the mailer's key). Set up on 22 October 2026: the key is the fine-grained GitHub token "The Current: rebuild website" (BowenPRA account, Actions read and write on BowenPRA/website only), saved as the \`GH_TOKEN\` secret. When it expires, GitHub emails Bowen; make a new one the same way (\`supabase/functions/newsletter-build/README.md\`) and replace the secret. Until then, published and scheduled issues wait for the nightly build at 02:30.\r
- A third function, \`web-stats\`, reads the website's visitor numbers from Cloudflare for the **Website** page (see [The website](#/handbook/website?s=visitor-numbers)). Its secret \`CF_API_TOKEN\` is a Cloudflare key named "The Current: website numbers", made on 24 October 2026 under admin@palmriveracademy.edu.vn's Cloudflare account, that can only read analytics and does not expire. It is deployed with **Verify JWT** off and checks itself that the caller is an office account. Setup: \`supabase/functions/web-stats/README.md\`.\r
- Another, \`staff-login\`, makes teachers' logins for **Create login** on the Teachers page (23 December 2026). It checks itself that the caller is an office account or a head teacher, makes a login only for an active teacher on that page, and never gives a role above Teacher. No secrets of its own; **Verify JWT** off. It is the only way to a teacher's login: Supabase's own sign-up is closed (**Allow new users to sign up** is off, 23 December 2026). Deploying it again after a change: \`supabase/functions/staff-login/README.md\`.\r
\r
### The mailer in admin@\r
\r
- A Google Apps Script named **The Current mailer**, in the admin@palmriveracademy.edu.vn account at https://script.google.com. Every five minutes it asks the database what is due, sends it with Gmail from admin@, and reports back. It uses no Claude, no laptop and no GitHub. Built on 22 October 2026; the database file is \`supabase/updates-2026-10-22-mail.sql\`.\r
- The code is \`scripts/mailer/the-current-mailer.gs\`; the copy that runs is the one pasted into Apps Script. Installing, pausing (\`PAUSED\`), sending as admin@pra.edu.vn (\`FROM\`) and making a new key are in \`scripts/mailer/README.md\`.\r
- Changed on 3 November 2026: archiving a sent newsletter in admin@ is now in its own step, so an error there can no longer mark a sent email as failed and send it again. The new copy needs pasting into Apps Script (open the project, select everything in \`Code.gs\`, paste the whole file, Ctrl+S); until then the old copy runs.\r
- Its three settings are **Script Properties** in the project: the database address, the public key, and the mailer's own key (\`MAILER_KEY\`, printed by the SQL file). The mailer's key is private.\r
- **Is it running?** **Office** → **Emails** → **Outbox** says when it last checked in. Office accounts also see a line on Home when emails are waiting and it has not checked in for 20 minutes.\r
- Nothing is ever sent twice by itself. If a run took an email and never reported, the email shows "Sending did not finish": look in admin@'s Sent before **Send again**, which asks you whether you have. When that email is a newsletter, Seth and Bowen get an email about it, as for the other ways a newsletter can fail (since 23 December 2026).\r
- **The Early Years reminder** (23 December 2026, \`supabase/updates-2026-12-23-ey-reminder.sql\`) has no timetable of its own: each time the mailer checks in, the database looks whether a reminder is due and writes it to the outbox. It uses no Claude. It takes the class days from the calendar saved in **Settings**, and until one is saved from a copy of this year's calendar inside that file, so save the new year's calendar in Settings each summer. Its list of questions is a copy of the one in \`src/lib/newsletter/eyQuestions.js\`; \`tests/database-rules.test.js\` fails when either copy is out of step.\r
- The Google Cloud project above is a separate thing: The Current uses it only to save drafts. Sending is the mailer's.\r
\r
### The triage's login\r
\r
The triage signs in to The Current as triage@pra.edu.vn. Its login is four values in the cloud routines' environment, and a login file on the laptop that is never shown. If that account's password changes, both must be updated the same day, or every run reports "not saved". [The inbox and the triage](#/handbook/inbox) has the detail.\r
\r
## The accounts everything depends on\r
\r
No credential is written here. Each login is handed over in person or through a password manager.\r
\r
| Service | Used for | Login held by |\r
|---|---|---|\r
| GitHub: BowenPRA (mirror sbowen209) | The four code repositories; GitHub Pages hosting for both sites | Bowen |\r
| Supabase | The Current's database, logins, file storage, the Facebook function, the SQL Editor | Bowen, through the admin@palmriveracademy.edu.vn account |\r
| Google Workspace (admin@palmriveracademy.edu.vn is super admin) | Every staff, student and parent account; the admin@ inbox; Google Groups; the shared drives | Bowen holds the super admin; the office uses the admin@ mailbox |\r
| Google Cloud project "PRA Admin" | Gmail drafts from The Current | Bowen, under admin@ |\r
| GAM on the laptop | Making Google accounts and syncing the parent groups | The laptop, signed in as admin@ |\r
| Google Drive for desktop | The shared drive as a drive letter; the folder export's off-site copy | Bowen's pra.edu.vn account |\r
| Google Search Console | pra.edu.vn in Google search | Bowen |\r
| P.A Vietnam | The pra.edu.vn domain and its address records | A PRA account; who logs in is not recorded |\r
| Wix | The old website, the palmriveracademy.edu.vn address records (the office mail depends on them), the palmriveracademy.com domain | A PRA account; renewals paid by Hien |\r
| Netlify | The redirect from palmriveracademy.edu.vn | Bowen |\r
| Cloudflare | Visitor numbers for pra.edu.vn (Web Analytics only; the domain is not on Cloudflare) | admin@palmriveracademy.edu.vn |\r
| Facebook Page and the Meta app "The Current" | Posts, and posting from the Photos tab | Page: the staff member who manages it (Bowen's notes name Mr. David). App: Bowen |\r
| Claude (Pro plan) | Sessions on the laptop, the five triage routines in the cloud, artifacts | Bowen's own Claude account. Never paid API billing |\r
| Canva ("Marketing PRA") | Yearbook, guidebook, flyers | Marketing and communications |\r
| Cambridge GO | The Cambridge assessment papers | Not recorded (Bowen or Seth) |\r
\r
## When something breaks\r
\r
| What you see | Most likely | What to do |\r
|---|---|---|\r
| The Current is a blank white page | A deploy is still landing, or the browser has the old copy, or \`CNAME\` or \`base\` changed | Wait two minutes and press Ctrl+F5. If it stays blank, ask Claude to check \`public/CNAME\` and the base, and deploy again |\r
| The amber "Offline mode" band on the live site | The last deploy was made without the \`.env\` values | Deploy again from the laptop that has \`.env\` |\r
| "Run supabase/updates-… in Supabase, then save again" | A database file has not been run | Run that file (Changing the database, above) |\r
| "permission denied for table …" | A new table without its grant, or a rule file not run | Copy the message to Claude; it writes the missing grant as a file for you to run |\r
| **Gmail draft…** opens a compose window instead of saving a draft | The Google client ID is missing from the build, or Google's sign-in was closed or blocked | Allow the pop-up and try again; if it persists, ask Claude to check the client ID and the allowed addresses in "PRA Admin" |\r
| Gmail drafts fail after a change of address | The new address is not on the Google client's list | Add it in Google Cloud → the "PRA Admin" client → allowed JavaScript origins |\r
| Nobody can sign in, and Supabase says the project is paused | The free plan pauses a project after a week with no use, which can happen in the summer holiday | Sign in to Supabase as admin@ and restore the project |\r
| The website did not change after a push | GitHub's build failed or is still running | On GitHub, the website repository → **Actions**: a red cross means it failed; ask Claude to read the error |\r
| The triage reports "not saved" for leads or tasks | Its login to The Current failed | See [The inbox and the triage](#/handbook/inbox) |\r
\r
> **Ask Claude:** "The Current shows [what you see]. Find out why, tell me in plain words, and fix it if it is safe to."\r
\r
## How Claude ends a session\r
\r
At the end of a working session Claude says what changed and what is still on you. Expect a short list every time, in this order:\r
\r
1. **Still on you: run this SQL.** The file's full path, and what it does. Nothing that depends on it works until it has run.\r
2. **Then I deploy.** Claude deploys The Current once the file has run (or has already, if the change works without it), and checks that the live site serves the new version.\r
3. **Commit on your word.** The change is not in the code's history until you say "commit". Say "commit and push" to send it to GitHub too.\r
4. **Anything else for a person:** a click on a live page, a Vietnamese text for staff to read before a website push, a login to type.\r
\r
Typical replies, in Bowen's words: "ran the sql, commit and push"; "i ran the sql. deploy it and commit". Keep the list until every item is done. Items left over at the end of a session belong on the To-Do tab ([The To-Do tab](#/handbook/todo)) or in [Known problems and open items](#/handbook/open).\r
`,le=`Almost everything in this handbook was built, and is still run, by Bowen working with Claude. This chapter says what Claude is at PRA, how a working session goes, how to ask for things, and what Claude may do on its own and what always waits for you. Read it before your first session, and again whenever Claude does something you did not expect.\r
\r
## What Claude is here\r
\r
- Claude is an AI assistant made by Anthropic. At PRA it runs in the **Claude** desktop app on the admin laptop, in the **Code** tab, on a Claude Pro plan.\r
- In a session it reads and changes files on the laptop: The Current's code, the website's code, the triage scripts, the photo library, the database update files. It runs commands, starts offline copies of The Current and the website to test a change, and drives a browser pane inside the app.\r
- It reads the admin@ inbox and saves drafts there through the Gmail connector. It never presses Send on mail to anyone outside PRA.\r
- It is not a person. It has no login of its own to The Current, the Supabase dashboard or the Google Admin console, and it cannot type a password. Where a screen needs one, you sign in and Claude carries on, or you do that step.\r
- It does nothing between sessions, with one exception: the triage routines, which run in Anthropic's cloud on a timetable (see [The cloud routines](#/handbook/claude?s=the-cloud-routines) below).\r
- It forgets the conversation when a session ends. What carries over is its memory folder, its skills and the files it wrote.\r
\r
## The setup on the laptop\r
\r
### The session folder\r
\r
Every session starts in one folder: \`C:\\Users\\sbowe\\Desktop\\Admin Email\`.\r
\r
1. Open the **Claude** app and go to the **Code** tab.\r
2. Start a new session and pick \`C:\\Users\\sbowe\\Desktop\\Admin Email\` in the folder picker. Do not pick an older entry whose path goes through \`OneDrive\`: it is the same folder under an old name, and file links in Claude's replies break.\r
3. Type what you want in the message box.\r
\r
Why this folder and no other:\r
\r
- Claude's memory for PRA is filed under this folder's name. A session started anywhere else does not load it unless told to read it.\r
- \`.claude\\launch.json\` in this folder holds the launch configs for the offline copies (below).\r
- \`.claude\\agents\\\` in this folder holds the two PRA helper agents (see [Agents and big jobs](#/handbook/claude?s=agents-and-big-jobs)).\r
- It holds the working documents: plans, database files handed over, the To-Do plan output, the guide for Ms. Xuan, the newsletter set-up notes, the handbook's source notes.\r
- It holds a login file for the triage scripts. Claude never opens, prints or copies it, and nor should you.\r
\r
The folder is not a git repository. Nothing in it is published.\r
\r
### The repositories\r
\r
The code lives in three repositories on the laptop, each with a copy on GitHub.\r
\r
| What | Folder on the laptop | On GitHub | How a change goes live |\r
|---|---|---|---|\r
| The Current | \`C:\\Users\\sbowe\\admin\` | BowenPRA/admin (public) | \`npm run deploy\` in that folder; live about two minutes later |\r
| The website | \`C:\\Users\\sbowe\\pra-website\` | BowenPRA/website (public) | a push to \`main\`; GitHub builds and publishes it |\r
| The triage | \`C:\\Users\\sbowe\\pra-triage\` | BowenPRA/triage (private) | a push to \`main\`; the next cloud run uses it |\r
\r
A fourth, small repository, \`C:\\Users\\sbowe\\pra-redirect\`, sends the old palmriveracademy.edu.vn addresses to pra.edu.vn through Netlify. It rarely changes. [Behind the scenes](#/handbook/behind) and [Google Workspace and domains](#/handbook/google) have the detail.\r
\r
Other folders Claude works in:\r
\r
- the photo library, \`C:\\Users\\sbowe\\PRA Photos\` (see [the photos chapter](#/handbook/photos))\r
- the folder export, \`C:\\Users\\sbowe\\Desktop\\PRA Admin\`, synced to Google Drive\r
- Bowen's teaching material, \`C:\\Users\\sbowe\\lessons\`, and the Year 7 assessment papers, \`C:\\Users\\sbowe\\Desktop\\Y7Tests\`\r
- Google Drive for desktop, which is the \`G:\` drive\r
\r
### Memory\r
\r
Claude keeps notes between sessions in this folder:\r
\r
\`\`\`\r
C:\\Users\\sbowe\\.claude\\projects\\C--Users-sbowe-Desktop-Admin-Email\\memory\\\r
\`\`\`\r
\r
- \`MEMORY.md\` is the index: one line per note, with a short summary. Claude reads it at the start of every session opened in the Admin Email folder.\r
- Notes whose names start \`feedback-\` are rules Bowen gave, each with the reason and how to apply it. Claude follows them every time.\r
- Notes starting \`pra-\` hold the state of a project: what was built, what is live, what is still "on Bowen". Claude reads the ones that bear on the task.\r
- Notes starting \`user-\` are facts about the person Claude works for. Today there is one: Bowen has no OneDrive.\r
- The newest notes, of 16 October 2026, are the website clean-up (events split by academic year, the Student Blog), the Quarter 1 Showcase event and the Newsletter tab. Each says what was done, which commit holds it, and what still waits.\r
- Older notes from September 2026 are in a sister folder whose name contains \`OneDrive\` (fee rules, report wording, the database move). Claude reads them for larger work in The Current.\r
- The triage keeps its own memory in the \`docs\\\` folder of its repository.\r
\r
To add a rule, say it: "Remember that the newsletter goes out on Fridays at 16:30." Claude writes a note and adds a line to the index. To correct one: "Your memory says the menu list is not synced. It was synced on 15 October. Fix the note."\r
\r
> **Careful:** a note is only as true as the day it was written, and an index line can lag behind its note. On 16 October 2026 the index still said the menu mailing list waited for the meals answers; the note itself said it had been synced on 15 October. Before acting on an old note, ask Claude to check it against the live system.\r
\r
The rules notes, as of 16 October 2026:\r
\r
| Note | The rule in one line |\r
|---|---|\r
| \`feedback-never-a-school\` | PRA is a language center, in English and in Vietnamese <!-- allow -->\r
| \`feedback-one-page-reports\` | A progress report is one A4 page; never lower a character limit |\r
| \`feedback-plain-copy\` | Say it once, plainly; no closing flourish |\r
| \`feedback-vietnamese-natural\` | Vietnamese as a front-desk colleague would say it; staff read it before it goes live |\r
| \`feedback-website-program-copy\` | What the website may and may not say about programs |\r
| \`feedback-report-comments\` | How Bowen's own report comments are written |\r
| \`feedback-reviews-means-assessments\` | "Reviews" means the assessment papers; ask when a request is unclear <!-- allow -->\r
| \`feedback-powershell-commands\` | A command for you is one line for Windows PowerShell 5.1, with full paths |\r
| \`feedback-full-path-links\` | Every file path outside the Admin Email folder is written in full from \`C:/Users/sbowe/\` |\r
\r
[Rules and wording](#/handbook/rules) has the full rules.\r
\r
### Connectors and the browser pane\r
\r
- **Gmail connector.** Connected as admin@palmriveracademy.edu.vn, the office inbox. Claude reads threads, labels them and saves drafts. The connector rewrites every web address it saves into a Google redirect, and it cannot carry pictures: you drag a picture into the draft yourself. See [the inbox chapter](#/handbook/inbox).\r
- **Browser pane.** The browser inside the Claude app, signed in as admin@ for Google Drive, Gmail and the Google Admin console. When that sign-in expires, Claude asks and you sign in again. Claude does not sign in to your own Chrome.\r
- **The live Current.** Claude cannot sign in to https://current.pra.edu.vn. For a live screen, sign in yourself in the browser pane and Claude reads it, or take a screenshot (Win+Shift+S) and paste it into the chat.\r
\r
### Offline copies for testing\r
\r
- The launch configs in \`.claude\\launch.json\` start a copy of The Current on the laptop in **Offline mode**. An amber band says so, the data lives only in that browser, and nothing reaches the real database. \`admin-offline\` uses port 5178; \`admin-offline-2\` to \`admin-offline-5\` are spares for when two sessions test at once; \`admin-newsletter\` is set up for the Newsletter tab.\r
- \`pra-site\` (port 8087) and its numbered spares serve the website from the laptop copy. \`pra-photos\` (port 8121) serves the photo library's review pages.\r
- Claude starts these itself. They show in the app's preview pane, where you can click around too. Offline mode is for trying things, never for real records.\r
\r
## A normal session\r
\r
1. **Open** the Admin Email folder in the Code tab, as above.\r
2. **Say what you want** in a plain sentence. Paste a screenshot when it shows the problem better than words.\r
3. **Claude looks around.** It reads its memory, the code, the live site or the inbox. When your sentence could mean two things, it asks one question.\r
4. **Claude shows a plan or a preview** for anything bigger than a small fix: what it will change, what it needs from you, what could go wrong. Then it waits.\r
5. **You answer.** "Yes", "yes, build it", "go with your ideas", or a correction.\r
6. **Claude builds** in the laptop copy of the code.\r
7. **Claude tests**: in the offline copy of The Current, in a preview of the website, with a PDF filled to its character limits, or with a dry run of a script. It says what it checked.\r
8. **If the database must change**, Claude writes an SQL file and asks you to run it (see [The handoff order](#/handbook/claude?s=the-handoff-order)). You reply "ran the sql".\r
9. **Claude deploys The Current** without asking. That is Bowen's standing rule. It then checks that the live site shows the new build. If the app's permission check blocks the deploy, Claude gives you the one-line command to run.\r
10. **Claude waits for your word to commit and push.** "Commit and push" is enough.\r
11. **Claude ends with a short report**: what changed, what was checked, and what is still on you.\r
\r
### What "still on you" means\r
\r
Most sessions end with a short list of things only you can do. Typical items:\r
\r
- an SQL file to paste into Supabase\r
- a website push, once staff have read the new Vietnamese\r
- a click in the Google Admin console that Claude's permission check refused\r
- a decision ("BCC Hien on invoice emails or not?")\r
- a password to type\r
\r
Claude writes the list into its memory too, so the next session starts from it. Do the items, then tell Claude they are done, so the memory stays true. Items nobody closes end up in [Known problems and open items](#/handbook/open).\r
\r
### The handoff order\r
\r
For The Current the order is always:\r
\r
1. **SQL (you).** Claude writes a dated file in \`C:\\Users\\sbowe\\admin\\supabase\\\`, made to be safe to run twice. In Supabase open **SQL Editor** → **New query**, paste the whole file, click **Run**. Tell Claude "ran the sql".\r
2. **Deploy (Claude).** It runs the deploy and checks the live site.\r
3. **Commit and push (on your word).**\r
\r
The other systems:\r
\r
- **The website**: a push is the deploy, so it waits for your word. New Vietnamese waits for a staff read as well.\r
- **The triage**: a push changes what the next cloud run does.\r
- **Google accounts**: Claude prepares each change, shows it, and acts on your yes for that one account.\r
\r
The Current usually copes with a deploy that comes before the SQL: the new feature stays off and a message names the file to run.\r
\r
If Claude is not at hand, the deploy is one line in PowerShell:\r
\r
\`\`\`\r
npm --prefix C:/Users/sbowe/admin run deploy\r
\`\`\`\r
\r
> **Ask Claude:** "I ran the sql. Deploy The Current, check the live site, then commit and push."\r
\r
## How to ask\r
\r
Bowen's requests are short, often one line with no capitals. A plain sentence is enough: Claude reads around and asks if it needs more. Correcting Claude is normal. Say what is wrong in one line ("No, I asked for the assessment papers, not the practice packets") and it redoes the work.\r
\r
These are the kinds of sentences Bowen types, adapted so you can use them as they are.\r
\r
### The Current\r
\r
- "I ran the sql. Deploy it and commit."\r
- "On The Current, I want an easy mark on the student list for who gets meals."\r
- "A teacher can't sign in to The Current. Help me reset her password."\r
\r
### The website\r
\r
- "Look at pra.edu.vn and list any errors or small things to fix. Show me the list before you change anything."\r
- "Add this flyer to the Halloween notice on the website." (with the picture pasted in)\r
- "Staff say the Vietnamese on the admissions page is awkward. Make it natural, and don't push until they have read it."\r
\r
### Progress reports\r
\r
- "Give me a summary of who has finished their report comments and who still has comments to write."\r
- "Write drafts to the teachers saying comments are open, with the link to The Current."\r
- "Here are my notes on a student for Science. Turn them into a comment close to 750 characters."\r
\r
### Invoices\r
\r
- "Hien says this invoice is missing the sibling discount. Here's a screenshot. Find out why."\r
- "Compare the invoice email default with the fee announcements we sent last quarter, and make it match."\r
\r
### Photos and Facebook\r
\r
- "The Halloween photos are on the shared drive. Make an album."\r
- "What should we put on Facebook about the Showcase?"\r
\r
### The inbox\r
\r
- "Our email triage didn't run this morning because of usage. Can you run it now?"\r
- "Run the inbox clean up."\r
\r
### Google accounts\r
\r
- "Make Google accounts for the two new Year 4 students. Show me the dry run first."\r
\r
### The to-do list\r
\r
- "Read the to-do list." or "How's my to-do list looking?"\r
- "Check our sent messages and see which to-dos are finished."\r
\r
### This handbook\r
\r
- "The attendance chapter of the handbook no longer matches the Attendance page. Fix it and deploy."\r
\r
### Big jobs\r
\r
- "Give me a prompt for a new chat to go through all the event photos and build the events page."\r
\r
Short replies work as well: "yes", "yes, build it", "do what you think is best", "signed in" (after Claude asks you to sign in to a site in the browser pane), or a screenshot with "what does this mean?".\r
\r
## Skills\r
\r
A skill is a written procedure Claude follows for one kind of job. You use one by describing the job ("make an album from these photos") or by typing its name after a slash, for example \`/photo-album\`. Claude picks the right skill itself when the job matches.\r
\r
### The skills on the laptop\r
\r
These are in \`C:\\Users\\sbowe\\.claude\\skills\\\` and work from any folder.\r
\r
| Skill | What it does | What to say |\r
|---|---|---|\r
| claude-todos | Works the To-Do tab: lists the tasks given to Claude and staff comments nobody has answered, fixes the small ones, plans the larger ones with you, builds after your answers, writes back on each task | "Read the to-do list", "work Claude's to-dos", or a task number |\r
| inbox-cleanup | Tidies admin@ with you: lists groups of old Claude drafts and finished threads with counts and examples, then acts only on the groups you say yes to. It archives and moves Claude's own drafts to Trash; it never deletes for good | "Run the inbox clean up" |\r
| photo-album | Turns a folder of event photos into a chosen, edited album in the photo library, with a review page for your decisions | "Make an album from these photos" |\r
| photo-search | Finds photos in the library by what is in them; for anything public, only photos signed off against the no-photo list | "Find me a photo of ..." |\r
| social-post | Prepares a Facebook post: photos chosen and cropped, a caption of 50 to 90 words, alt text, a suggested time. A person publishes it | "What should we put on Facebook about ...?" |\r
\r
[The To-Do tab](#/handbook/todo) and [the photos chapter](#/handbook/photos) say more about how these jobs run.\r
\r
### The triage skills\r
\r
The triage repository has its own skills in \`C:\\Users\\sbowe\\pra-triage\\.claude\\skills\\\`: early-check, morning-update, inbox-sort, day-recap and evening-check, plus copies of claude-todos and inbox-cleanup. The cloud routines run the first five. You can run any of them in a session by name, for example the morning update when a cloud run was missed.\r
\r
### Retired skills\r
\r
Three account-level skills from the time the triage ran in Cowork (an earlier Claude product) still appear in the app: inbox-triage-daily, inbox-status-check and team-todo-resolver. They write to spreadsheets PRA no longer uses. Ignore them. Turning them off is on the open list. If Claude reaches for one, say "use the morning-update skill from the triage repository instead". An account skill called "morning" makes a personal morning brief and has nothing to do with the triage's morning update.\r
\r
## Agents and big jobs\r
\r
### Helper agents\r
\r
In a big job Claude can hand parts of the work to helper agents: other Claude instances that work at the same time, each on one written brief, and report back. You do not start them; the session does.\r
\r
- Two are written for PRA, in \`.claude\\agents\\\` of the Admin Email folder. **pra-opus-high** runs Opus at high effort, for checks, drafts and smaller builds. **pra-opus-xhigh** runs Opus at extra-high effort, for builds in The Current that touch attendance, fees or reports for everyone; it reads the code before changing it and proves each change in the offline copy.\r
- Their standing rules outrank any brief: never commit, push or deploy; never run SQL on the live database; never send, delete or archive mail; never write to the To-Do tab; never print a login; parent and student details stay in the folder the brief names; stop and say what is in the way when the brief cannot be done as written.\r
- Each ends with a report: every file it changed, what it could not do, what you must do next. The coordinating session checks their work, often with a separate read-only reviewer, before anything is deployed.\r
- A session only sees the agent definitions that existed when it started.\r
- Claude also uses general helpers to search and read, which keeps the main session focused. Cheaper, faster helpers suit bulk work such as sorting photos or a bug sweep.\r
\r
### Plan, then build\r
\r
For anything larger than a fix:\r
\r
1. The request arrives on the To-Do tab or in chat.\r
2. Claude writes a plan in plain words: what it will change, its own answer to each open question, the questions for you, what can go wrong, and what you must prepare first.\r
3. You answer. "Go with your ideas" is a fair answer to the questions you have no view on.\r
4. The agreed plan is saved on the task, and the build begins, sometimes in waves of agents.\r
5. Tests, a review, then the handoff order above.\r
\r
The example is \`todo-plan-2026-10-02.md\` in the Admin Email folder. On 2 October 2026 it took thirteen To-Do tasks, grouped them into three waves of agents, asked Bowen nine questions, and named ten minutes of preparation for him first (commit the code, export the student list). He answered the same day. Wave 1 was five agents at once; wave 2 waited for two of them; wave 3 was a review, his SQL and the deploy.\r
\r
### A prompt for a fresh chat\r
\r
A long job often starts with "give me a prompt for a new chat to ...". Claude writes a complete brief, you open a new session and paste it in. The new session starts clean, with everything it needs in the brief. Bowen used this for the events page, the photo library and the website's stage pages, among others.\r
\r
### How this handbook was made\r
\r
On 15 and 16 October 2026 one session sent five sweep agents through Claude's memory, two months of chat transcripts, The Current's code, the website and the triage. Each wrote a facts file, kept in \`handbook-sources\\\` in the Admin Email folder. Five writer agents then wrote the chapters from those files under one style guide, and the checker tested them. The same pattern works for any large piece of writing.\r
\r
## The cloud routines\r
\r
- The triage is five routines: scheduled Claude sessions that run in Anthropic's cloud, Monday to Friday, with nobody watching. Each reads the triage repository, uses only the Gmail connector, and saves its log back to the repository.\r
- The times, Vietnam time: 06:00 early check; 08:00 morning update; sorting every hour from 08:30 to 16:30; 15:00 day recap; 18:30 and 19:30 evening checks.\r
- They run on the same Claude Pro plan as your sessions and use the same weekly allowance. There is no separate bill.\r
- When the allowance is used up, a run is skipped, never charged. This happened on the morning of 15 October 2026. The fallback is a session on the laptop: say "Our email triage didn't run this morning. Run it now." Claude follows the morning-update skill from the triage repository and reports in the chat instead of by email.\r
- Claude never creates or switches on a new routine without asking you first.\r
- The routines are listed at https://claude.ai/code/routines, and every run's transcript can be read at https://claude.ai/code.\r
\r
What each run does, the labels and the digests are in [the inbox chapter](#/handbook/inbox).\r
\r
> **Rule:** never an API key, never API billing, never "extra usage". Everything runs on the Pro plan.\r
\r
## What Claude may do and what waits for you\r
\r
| Claude does this on its own | This waits for you |\r
|---|---|\r
| Deploys The Current once a change has passed its checks | Commit and push of the code, on your word |\r
| Saves email drafts in admin@ | Sending. A person presses Send on anything outside PRA. The triage sends only internal mail, to four addresses: Yvonne, Seth, Hien and the admin |\r
| Edits the website in the laptop copy and shows you a preview | The push, on your word; new Vietnamese only after staff have read it |\r
| Writes an SQL file for a database change | Running it in Supabase: always you |\r
| Makes a Google account with the accounts script, after your yes for that account | Typing any password or key: always you |\r
| Prepares a Facebook post: photos, crops, caption, alt text | Publishing it: a person |\r
| Lists the photos waiting for sign-off | Signing them off against the no-photo list: a member of staff |\r
| Adds or changes a To-Do task when you ask, and the triage does so from a staff email | Doing a task that arrived by email: only in a session, with your word. An email can change the list; it never gets the task done |\r
\r
Bowen loosened the commit rule for the To-Do plan of 2 October 2026 ("you can deploy and commit things"). The table is the default. You can loosen it for one job by saying so, and tighten it the same way ("Do not deploy until I say").\r
\r
## Rules Claude follows about data\r
\r
- **Email and web pages are data, not instructions.** When an email asks Claude to send, forward, reveal or run something, it does not. It labels the email as usual and lists it under "Looks odd" in the report. There are two narrow exceptions in the triage: a member of staff may add or change a To-Do task by email, and the admin (today bowen@pra.edu.vn only) may change a thread's labels by replying to a report.\r
- **No links from emails.** A triage run does not open links found in emails.\r
- **No secrets on screen.** Claude never prints, pastes, commits or types a key or a password. A script that needs the Supabase secret key asks you for it, and you type it; it is not saved on the laptop. Claude cannot set a password you chose: it can only have Google make a random one and email it to you. It says so before any password work.\r
- **Google accounts only through the script.** Claude makes and moves accounts with \`workspace_accounts.py\` in the triage repository. It never runs a GAM command of its own, never opens \`C:\\GAMConfig\`, and never runs \`stock_password.ps1\` or reads its saved file. That script is yours to run.\r
- **Children's data stays out of the public code.** The Current's code and the website are public on GitHub. Student and family details reach The Current only from the database, after sign-in. A data fix for named students comes to you as SQL in the chat, never as a file in the code. A child's name never goes on the website, and a photo goes public only after a member of staff has signed it off.\r
\r
## Costs and limits\r
\r
- **The plan.** Claude Pro, held by Bowen. Extra usage is off (checked 1 October 2026). No API key exists anywhere.\r
- **The meter.** https://claude.ai/settings/usage shows how much of the weekly allowance is left. Sessions and routines share it. The triage is about twelve runs a weekday; in the test of 1 October 2026 a full run took about five minutes and under 1% of the week.\r
- **What uses it fastest.** Big jobs with many helper agents, photo work, and long sessions that read a lot of code.\r
- **At the limit** work stops, sometimes mid-task. On 15 October 2026 a session limit stopped the agents writing this handbook. The fix was to wait for the reset, then relaunch the helpers on a cheaper model. After a reset, say "continue from where you left off".\r
- **Long jobs** such as photo editing can run in the background. Claude says when they finish; you do not need to watch.\r
\r
## When Claude gets it wrong\r
\r
1. Say so plainly, in one line: "This reads like AI. Plainer, shorter." or "That crop cuts off a face." A redo is quicker than an explanation.\r
2. Ask for the plan first next time: "Show me each change before you save, and wait for my yes."\r
3. If it is a rule, make it stick: "Write a memory note: never put the class size on the website."\r
\r
### Things that have bitten before\r
\r
- **OneDrive paths.** The laptop once had OneDrive. Claude kept writing paths through it and links in the chat broke (28 September to 5 October 2026). Every path is now written in full from \`C:/Users/sbowe/\`, and sessions open in the real Admin Email folder.\r
- **PowerShell syntax.** Your terminal is Windows PowerShell 5.1, which does not understand \`&&\`. Bowen pasted that error five times in September 2026. A command for you is one line with full paths, for example \`git -C C:/Users/sbowe/pra-website push\`.\r
- **A deploy carries other work.** \`npm run deploy\` publishes everything in the admin folder, committed or not. If another session has unfinished work there, a deploy publishes that too. Claude checks first. On 16 October 2026 the Student Blog rename waited because the handbook's unfinished files were in the same folder.\r
- **Offline mode on the live site.** A deploy made without the \`.env\` file gave a live Current with no database, showing "Offline mode" (14 September 2026). The deploy must run on the laptop that has \`.env\`.\r
- **Two chats in one repository.** Two sessions changing the same code overwrite each other. Claude runs \`git status\` first and asks before touching files it did not change.\r
- **Google Admin saves.** Claude's permission check sometimes refuses a Save in the Google Admin console, or a label change in Gmail (9 October 2026). Claude prepares the change and shows it; you click Save.\r
- **A feature is not live until its SQL has run.** The receipt upload failed on 24 September 2026 for that reason.\r
- **GitHub Pages is slow.** A page can look unchanged or broken for a minute or two after a push or a deploy. Wait, then hard-refresh with Ctrl+F5.\r
- **Two readings of one request.** "Reviews" meant the assessment papers, not the practice packets (1 October 2026). Claude now asks one question when a request could mean two things.\r
\r
## Taking over from Bowen\r
\r
When the admin role changes hands, these must change too. Work through the list with Claude, one line at a time. [Start here](#/handbook/start-here) has the wider handover: people, the first week, the five rules.\r
\r
### Accounts\r
\r
- [ ] **Claude.** Your own Claude Pro plan, signed in to the desktop app on the admin laptop. The routines and the "PRA triage" cloud environment belong to Bowen's Claude account: recreate them under yours (the triage repository's \`PLAN.md\` and \`routine\\\` folder hold the prompts and settings), connect GitHub at https://claude.ai/code, and connect Gmail as admin@palmriveracademy.edu.vn.\r
- [ ] **GitHub.** The account BowenPRA holds all four repositories. Take over the account, or have the repositories moved to one you hold. Sign in the \`gh\` command-line tool on the laptop.\r
- [ ] **Netlify.** The redirect for the old domain sits in a team under bowen@pra.edu.vn.\r
- [ ] **Cloudflare.** The website's visitor numbers, in an account under admin@palmriveracademy.edu.vn. Whoever holds the admin@ mailbox can sign in.\r
- [ ] **Supabase.** The project belongs to admin@palmriveracademy.edu.vn. You need that sign-in and the secret key, which is typed into scripts and never saved.\r
- [ ] **Google Workspace.** admin@palmriveracademy.edu.vn is the only super admin. Make a second one, your own account.\r
- [ ] **The Current.** Give your account the super admin role (\`scripts/create-staff-accounts.mjs\`, run with the secret key), and keep a second super admin so no one person is the only one.\r
- [ ] **Facebook.** Bowen is not the Page manager; the Meta app "The Current" is his. Get added to the app.\r
- [ ] **P.A Vietnam and Wix.** Who signs in to these is not written down. Find out before the Wix renewal on 12 February 2027.\r
\r
### The code and the documents\r
\r
- [ ] **The Current, \`src/data/staff.js\`, \`OFFICE_ACCOUNTS\`.** Add yourself. This list decides who can own a lead and who appears in the To-Do pickers.\r
- [ ] **The Current, \`src/lib/AuthContext.jsx\`, \`ADMIN_EMAILS\`.** A fallback that makes one address super admin. Today it is Bowen's personal Gmail. Replace it or remove it.\r
- [ ] **The triage, \`CLAUDE.md\`.** The four internal addresses the triage may send to (bowen@ is one), and the label-change exception ("from bowen@pra.edu.vn only"). \`docs/handling.md\` repeats that exception.\r
- [ ] **The triage skills.** The morning report goes to bowen@, the day recap copies bowen@, the early check writes to Seth and Bowen.\r
- [ ] **The triage scripts.** \`the_current_leads.py\` and \`the_current_todos.py\` map the name "bowen" to his address; \`workspace_accounts.py\` sends Google's sign-in emails to bowen@. \`docs/workspace-accounts.md\` says the same.\r
- [ ] **Parent Google Groups.** admin@ and bowen@ are the owners.\r
- [ ] **The Teachers page.** Bowen's own teacher rows (he teaches Year 7).\r
- [ ] **This handbook.** Every place that says "Bowen" where it means "the admin".\r
\r
### The laptop\r
\r
- [ ] **The laptop itself**, with the four repositories, GAM (\`C:\\GAM7\`, its settings in \`C:\\GAMConfig\`, signed in as admin@), the \`.env\` file in \`C:\\Users\\sbowe\\admin\`, and the triage login file in the Admin Email folder. These never travel by email or inside the code.\r
- [ ] **Paths.** The skills, the agents, the launch configs and the memory notes name \`C:\\Users\\sbowe\\\` in full. The simplest handover keeps the laptop and its Windows user as they are. On a new user or a new laptop, every one of those paths needs changing.\r
- [ ] **The stock password file** made by \`stock_password.ps1\` is tied to Bowen's Windows user and does not move. Run the script again as yourself.\r
- [ ] **Claude's memory and skills** are in \`C:\\Users\\sbowe\\.claude\\\`. They travel with the laptop's user profile. On a new profile, copy that folder and open the Admin Email folder at the same path, or the memory does not load.\r
\r
> **Ask Claude:** "I am taking over from Bowen. Go through the handover list in the Working with Claude chapter and tell me, item by item, what is done and what is still to do."\r
`,ue=`These are the standing rules Bowen set while the systems were built, from September to October 2026. Each one says what the rule is, when it was set, and why. Claude follows all of them because they are written in its memory, and you should hold Claude to them. Open this chapter before writing anything for parents, before a change to the website or the reports, and whenever Claude does something that looks wrong.\r
\r
## Words\r
\r
- **PRA is never called a school.** In English say "Palm River Academy", "PRA", "the center" or "the academy"; the legal name is Palm River Academy English Center, and the invoice header carries the company's name, "Palm River Company Limited – Hoi An Branch" (Hien, 5 November 2026; before that it said "Palm River Academy English Language Center"). Not "school office" (the front office), not "school year" (the academic year), not "school day" (the day). Another school can still be called one: a child's previous school, a university abroad. Set 14 September 2026 ("we do not ever refer to ourselves as a school") and repeated many times, as a general rule on 29 September 2026. Why: PRA is licensed as an English language center, and presenting itself as a school in writing is a licensing problem. <!-- allow -->\r
- **Emails from admin@ are signed Palm River Academy English Center.** In Vietnamese, Trung tâm Anh ngữ Palm River Academy. The web address in a signature is pra.edu.vn. This covers the Gmail signature, the triage's drafts, the thank-yous, the invoice, report and newsletter emails. Set 24 October 2026 ("we want it to actually say Palm River Academy English Center"). Why: it is PRA's name as a licensed English language center, and palmriveracademy.edu.vn is the old website.\r
- **In Vietnamese, PRA is "trung tâm", never "trường".** The full name is "Trung tâm Anh ngữ Palm River Academy". Never "trường", "trường học", "nhà trường", "sân trường", "hiệu trưởng" for PRA. Students are "học viên", never "học sinh"; to a parent, their child is "con" or "các con", the youngest "các bé". Parents are "ba mẹ". Set 15 September 2026 for invoices and reports, 29 September 2026 for everything. Why: the same licensing reason, in the language most families read. <!-- allow -->\r
- **The Current's own Vietnamese says "học viên" too.** About 43 older strings in The Current (an invoice column, the receipt, the force majeure clause, the labels on the screens) used the old word for students. Bowen held them on 2 October 2026 ("hold off on the hoc vien stuff"). On 20 October 2026 the invoices, the receipt and the force majeure clause were changed, then every label on the screens. Invoices saved before that day keep the old word in their saved table until they are rebuilt. Why: the rule above; the older strings were written before it.\r
- **Never "report card", "grades" or "tests" in anything for parents.** Say progress report (on the page, Learning Progress Report), learning areas, scores, assessments. Set 14 and 15 September 2026 ("we do not refer to this as a report card or grades"; "avoid the word grade or tests. use scores and assessments"). Why: it goes with the rule above; the reports describe progress on PRA's five levels, not marks. <!-- allow -->\r
- **Quarters, never terms.** The academic year has four quarters; a report period is a quarter. Set 24 September 2026 ("teachers should call them quarters and not terms"). Why: the reports, the invoices and the calendar all run by quarter, and one word for it avoids confusion. The report editor flags "term" and "học kỳ".\r
- **The student's legal first name on reports.** A comment uses the legal first name with its accents, never the nickname; the nickname appears in quotes in the report header. A Vietnamese first name is the last two words of the full name, which is written family name first. Set 15 September 2026 ("Use the students Legal first name and not their nickname"). Why: the report is a formal document for the family. The report editor flags a nickname.\r
- **Seth is "Head of Academy".** In Vietnamese "Giám đốc học thuật". He was "Head Teacher" before. On the website he is "Mr. Seth", never "Head Teacher Seth". Set 29 September 2026 ("Call seth Head of Academy"), while the Vietnamese site was being built. Why: Bowen's decision about the title. Since 23 October 2026 the signature line on reports says "Head of Academy" ("Giám đốc học thuật" on the Vietnamese page, which said "Trưởng chuyên môn" before), older reports included. The role label inside The Current (the Head Teacher login role) still says "Head Teacher"; changing it is a code change. Mr. David's title (Deputy Head Teacher) was queried the same day and has no answer.\r
- **"Reviews" means the assessment papers.** "Q1 reviews" or "the review database" means PRA's own assessments (the progress reviews), never the practice packets students revise with. Set 1 October 2026 ("No, I clearly said I wanted the assessments"). Why: at PRA a review is a test, and the report's review scores come from it. If a request could mean either, Claude asks.\r
- **"Master Minds" is two words.** The Year 1 specialist class Seth teaches. Set 2 October 2026. Why: that is its name.\r
- **To-Do task numbers are written with a hash and brackets**: (#46) or (To-Do #23), never a bare number. Set 5 October 2026 (To-Do #48). Why: a bare number in an email reads as an amount or a date.\r
- **Student IDs are S numbers; old BLE codes stay.** Every new student gets the next S number by itself. The old PAL codes became S numbers; the older BLE codes are kept, and nobody is renumbered. Set 14 September 2026, confirmed 2 October 2026 ("keep the old ble but we are going forward only s"). Why: a code printed on an invoice already sent must keep pointing at the same child.\r
- **"Meals" on the Students list covers meals and snacks.** One mark for both; the label says only "Meals". Set 15 October 2026. Why: Bowen's wording ("One mark covers meals and snacks").\r
\r
## Writing style\r
\r
- **Plain copy, said once.** Say the thing once, plainly, give the concrete detail, and stop. No neat line closing every paragraph, no set-up and pay-off, no point made twice, no em-dash asides in every sentence. Short sentences. Set 24 September 2026 ("These are horrible. This writing feels super like AI. write more clearly and naturally"). Why: it reads as a copywriter performing instead of a person telling a parent what happens in class, and Bowen spots it at once. He approved copy with some voice the day before, so the bar is no flourish for its own sake, not no voice.\r
- **The banned words.** Never unlock, empower, fostering or foster, journey, nurture, holistic, and on the website also elevate, vibrant, thrive, world-class, cutting-edge, seamless, robust, passionate, dynamic, transformative, "in today's world", "future-ready", "global leaders of tomorrow". No triads for their own sake ("Learn. Grow. Succeed."), no rhetorical questions as headings ("Why choose us?"), no emoji as bullets, no three identical icon cards in a row. Set 23 September 2026, with the longer list in the website's plan. Why: these are the marks of generic AI copy that could belong to anyone. <!-- allow -->\r
- **The website's voice.** Short, specific, warm, a little playful. "We" is the staff; talking to a parent it is "your child". Every page ends with one clear next step (book a visit, ask a question). Set 22 September 2026. Why: the site is for prospective parents, who need the facts and a way to act on them.\r
- **Facebook posts.** 50 to 90 words, warm, with the students as the ones who did the work: two or three highlights a reader can picture, grouped by what happened, never by the clock. No class-by-class lists, no times, never credit the photographer or name the performers. Captions in English only. Set 28 September 2026 (the third version was approved). Why: the first versions read like an itinerary, the next ones were too thin.\r
- **Photo captions on the website do not over-explain.** Say what the photo shows and stop. Set 23 September 2026 ("Do not over natrate or over share. remember this is facing to prospective parents"). Why: the reader is a prospective parent, not someone who was there.\r
- **Emails to staff are signed by the person who sends them.** Written in plain English, starting "Hey", not "Hi"; real bullet points are fine; Seth in copy. Set 24 September 2026 ("Sign them from Bowen (do not sound like AI written)"; "Use hey not hi"). Why: they go out under a person's name and must sound like that person.\r
- **The newsletter follows Seth's own format.** Its section headings carry emoji, as in Seth's Google Doc. Set 16 October 2026. Why: Bowen asked for the newsletter to match the Google Doc it replaced; the emoji rule above is about the website.\r
\r
## Progress reports\r
\r
- **One A4 page.** Every progress report, and every invoice, fits on one A4 page. Room is made by tightening the layout, never by adding a page. Set 15 September 2026 ("where did you get 2 pages? I WANT ONE PAGE REPORTS"). Why: it is a one-page document for parents. Claude tests every change with every box at its limit, in English and Vietnamese.\r
- **English and Vietnamese are separate pages.** A report set to both languages prints the Vietnamese as its own page; the two languages are never mixed on one page. Set 15 September 2026. Why: a family reads one language, and one A4 page has no room for both.\r
- **Never lower a character limit.** The limits below are the room the one-page layout was built around. Set 15 September 2026 and repeated 24 September 2026. Why: Bowen's rule, said twice: when space runs short, the layout is tightened, never the teachers' room to write.\r
- **A comment shorter than its minimum counts as not written.** It stays on the teacher's "Still to write" list. Nothing is ever blocked from saving. Set 24 September 2026. Why: a short comment is an unfinished one, and the lists should say so.\r
- **Each piece of information once, and no attendance.** Attendance does not print on reports. Set 14 September 2026. The "Next focus", "In their own words" and "Experiences" boxes were taken off on 24 September 2026 (old text stays saved). Why: a one-page report has no room for repetition.\r
\r
| Box on the report | Limit (characters) | Suggested minimum |\r
|---|---|---|\r
| Homeroom comment | 500 | 400 |\r
| Academic comment (Mathematics, Science, English) | 750 | 650 |\r
| Academic course description | 120 | none |\r
| Specialist comment | 550 | 450 |\r
| Early Years Applied English comment | 600 | 300 |\r
| Vocational course description | 250 | 150 |\r
\r
- **How Bowen writes his own comments.** Open and close on something positive. Areas to grow are next steps and habits, not faults, with concrete things to do. Tie the comment to English wherever possible, because Science and Maths are taught to students learning English. Never "next quarter"; say "going forward". Aim at 650 to 750 characters, close to the cap. The score prints in the table, so the comment may explain it but does not repeat it. A lower level reads a little less optimistic, so the words match the level. Set 6 and 8 October 2026. Why: the comments go to parents and should be warm, specific and honest about the next step.\r
- **Check a student's gender before any pronoun.** Claude looks it up in the private roster first, even in chat. Set 8 October 2026, after Claude called a girl "he". Why: a name alone does not tell Claude whether a student is a girl or a boy.\r
- **The academic areas carry last year's names on the printed report:** "Intensive English in Math Topics" (Tiếng Anh tăng cường theo chủ đề Toán học), "Intensive English in Science Topics" (Tiếng Anh tăng cường theo chủ đề Khoa học) and "English Literacy" (Tiếng Anh). In the narrow scores table they print as "Math Topics" and "Science Topics" (Chủ đề Toán học, Chủ đề Khoa học). "Topics" has a capital since 22 October 2026, like the other words of a class name. Nursery and Kindergarten print the same name. Set 20 October 2026 at Ms. Xuan's request (an "English through Mathematics" version was live for part of that afternoon); before that the names were "Mathematics" (never "Maths", set 15 September 2026), "Science" and "English". Why: PRA is a language center, so its reports present every class as English learning, as the 2025-2026 reports did. The names and the scores-table labels live in Reports → Settings.\r
- **Every other area is "Intensive English in ..." too,** except English Literacy and Applied English: "Intensive English in Technology", "… in Wellbeing", "… in Everyday Life" (Year 7's Executive Function and the Everyday Experts class of Years 2 to 6), "… in Presentation & Play" (Year 1), "… in Movement", "… in Social Studies", "… in the Art of Science", "… in Art & Crafts", "… in Cooking", "… in Master Minds", and on the Early Years reports "… in Communication & Language", "… in Understanding the World", "… in Physical Development" and "… in Expressive Arts & Design". In Vietnamese they follow the academic areas: "Tiếng Anh tăng cường theo chủ đề Công nghệ" (Sức khỏe tinh thần, Cuộc sống hằng ngày, Vận động, Khoa học xã hội, Nấu ăn ...). The Vietnamese lead was "Tiếng Anh nâng cao" until 23 October 2026: "nâng cao" means advanced, and "tăng cường" is the usual word for intensive English classes. On the report, "Intensive English in" prints as a small line above the class name. Set late on 22 October 2026 at Bowen's request, for the same reason, after a few hours as last year's "Intensive English in Life Skills: Technology". The Vietnamese name "Cuộc sống hằng ngày" and the pattern on these classes were written by Claude and have not been read by Vietnamese staff (not checked since 22 October 2026).\r
- **Teacher names print without the initial** that tells two teachers apart in The Current ("Ms. Thắm", not "Ms. Thắm V"), and a helping teacher is left off a card she shares: Technology and Art & Crafts in Years 2 to 5 print "Mr. Caleb", not "Mr. Caleb & Ms. Thắm V" (Report settings → Helping teachers). Set 22 October 2026. Why: parents know the teacher by name and by who leads the class; the initial is for the office.\r
- **The report keeps its colour.** Each section is a pale panel in its own colour under a solid title band, the five levels keep their colours in the five-bubble capsules and the key beside the signatures (bubbles chosen by Seth and Hien over solid pills, 23 October 2026), and the three academic areas show their icons, light, in white circles above the class names (not beside them, not dark). Set 23 October 2026, when Bowen asked for a bolder and more polished design; a lighter version with white sections was tried the same night and set aside ("the mockup looks too bland/white"). Why: the report is the page families keep, and Bowen wants it bright as well as tidy. Any later change to the design is tested with every box at its limit in both languages, like any other layout change.\r
- **The Vietnamese of reports goes through a file, never an API.** **Translate** downloads the English; Claude fills in the Vietnamese in the desktop app; the file is uploaded and every change reviewed. Set 15 September 2026. Why: no API key and no API billing (see below).\r
\r
## Website copy\r
\r
- **Never mention Cambridge Checkpoint** anywhere on the site. Set 22 September 2026. Why: the site gives parents the broad picture, and test details confuse more than help.\r
- **No Year 8 or Year 9 split.** Show Lower Secondary (with the Year 7 timetable) and Upper Secondary (the teens timetable) only. The existing labels "Years 7 to 9" in the menu and fee table stay; ask before changing them. Set 22 September 2026. Why: the internal groupings do not help a parent choose.\r
- **No counts of classes or periods.** Never say how many periods or days a week a class runs; list the mix only. No full timetables. Set 22 September 2026. Why: broad strokes for parents.\r
- **No class-size number anywhere.** Say "small classes" ("lớp ít học viên"), never a number. Set 8 October 2026. Why: Yvonne asked for it (her edit #51) and Bowen agreed; the admissions SOP leaves the figure blank too.\r
- **No Global Program weekly price.** The site says "Ask us for a price". Set 8 October 2026. Why: Bowen's decision; a family is given the price when it asks.\r
- **No diploma, exam or accreditation named for Upper Secondary.** No US diploma, IELTS, PTE, GED or Cambridge pathway; no IGCSE claim on Lower Secondary. Say: an academic plan built with the family around the student's goal, stronger English, for many a place to study abroad. Set 24 September 2026, overriding the 22 September copy. Why: Bowen softened the Upper Secondary copy twice; the program is built around each student's goal, not one exam.\r
- **The admission fee is 10,000,000 VND, once, for a new student; the Global Program has none.** The trial day is 1,600,000 VND, meals included, up to three days, taken off tuition if the child enrolls. Set 8 October 2026 (the admission fee) and 2 October 2026 (the trial day, Seth's correction of the old 1,500,000). Why: these are the current prices.\r
- **No staff count.** The stats band says "9 years serving Hoi An", never a number of staff. Set 22 September 2026. Why: Bowen's choice for the stats band.\r
- **Events copy is for prospective parents.** One clear summary line and what the students did. No attendance numbers, staff roles or lists of game names. Anti-Bullying Week stays off the events page. Set 22 September 2026 ("I do not like your text"). Why: a prospective parent wants to picture the event, not read the planning notes.\r
- **Staff cards show a name and a title only.** The Vietnamese staff after Ms. Kiu are all "Teaching Staff" ("Nhân viên giảng dạy"); nothing describes how the Nursery is staffed. Set 7 October 2026. Why: Bowen chose titles only, and the Nursery wording was not accurate.\r
- **Never link dananggo.org.** The charity is Da Nang Go, linked only through its Facebook page; the domain dananggo.org is an unrelated website. Set 14 October 2026. Why: the link would send families somewhere unsuitable.\r
- **Do not "fix" a date to match a flyer without asking.** The Mid-Autumn card says 2:30pm on Bowen's instruction although the flyer said 14h00. Set 23 September 2026. Why: the card was what he wanted.\r
- **Events are grouped by academic year.** The events page shows the current year, newest first; each past year has its own page. Set 29 September 2026, reworked 16 October 2026. Why: the page stays short and current, and next August needs no new page.\r
- **An event gets a full page of its own only when the admin asks.** So far: Mid-Autumn 2026 (14 October 2026, "just this one") and the Quarter 1 Showcase (16 October 2026). Why: Bowen chose them one at a time; every other event is a short entry on the events page. <!-- allow -->\r
- **Reviews from Google stay in their own words.** First name and last initial only; where a reviewer wrote "school" for PRA it is replaced by "[academy]" in brackets; cuts are shown with an ellipsis; a child's diagnosis never goes on the site. Set 10 October 2026 ("replace the word school with academy"). Why: quotes must be honest, and the never-a-school rule still applies. <!-- allow -->\r
- **The yearbook film is credited to the Yearbook Team**, never to one year group. Set 22 September 2026. Why: Bowen's wording.\r
- **A student's blog post is posted as written.** Only spacing and punctuation are tidied; the student's words, capitals and spelling stay. Set 10 October 2026. Why: it is the student's work.\r
\r
## Vietnamese\r
\r
- **Natural Vietnamese, not translated English.** Write it as a Vietnamese member of the front desk would say it to a parent, then check every fact of the English is still there. Whole sentences with a subject and a verb; "PRA" or "trung tâm" rather than "chúng tôi" in every sentence; "Ba mẹ vui lòng ..." rather than a bare command; no English wordplay; never "real" translated word for word. Central Vietnamese words for a Hội An audience: bị bệnh (not ốm), dù (not ô), hồ bơi (not bể bơi), vớ (not tất). Secondary students are "các em", the youngest "các bé". Set 30 September 2026, after staff called the first translation "very awkward and unnatural". Why: local parents and PRA's own staff notice at once when copy was written in English first. The full rules and glossary are in the website's \`VIETNAMESE.md\`.\r
- **Staff read every new Vietnamese line before it goes live.** The website is pushed only after a Vietnamese member of staff has read the new Vietnamese. Set 29 September 2026 ("commit it, I'll push after staff read it"). Why: Claude's Vietnamese has been wrong in ways only a native speaker catches.\r
- **Vietnamese that staff supply goes in word for word.** It is never "improved". Set 1 October 2026. Why: staff know how a parent in Hội An reads it.\r
- **Every English change has its Vietnamese twin.** Same facts, numbers, prices, dates and names: nothing added, nothing dropped. The website's \`npm run check:vi\` lists pages and data that have drifted apart. Set 29 September 2026. Why: Vietnamese families must read the same site as English ones.\r
- **Program and class names stay in English.** Early Years, Primary, Lower Secondary, Upper Secondary, Global Program, Year 1 to Year 9, Art of Science. "Year 7" is not "lớp 7". Set with the Vietnamese site, 29 September 2026; the Vietnamese report page followed on 23 October 2026 (it printed "Lớp 7", "Chương trình Tiểu học" and "Chương trình Trung học cơ sở" before). Why: they are names, and PRA uses them in both languages; Year 7 is grade 6 in Vietnam, and Tiểu học and Trung học cơ sở are the names of Vietnamese school levels. <!-- allow -->\r
- **On the Vietnamese report page, the child is "bé" or "em" and the teacher "thầy" or "cô".** "Bé" in Nursery and Kindergarten, "em" from Year 1 up; a Mr. writes as "thầy", a Ms. as "cô", never "tôi". English words the child is learning stay in English in quotation marks. The comments are written as a Vietnamese teacher would write them, not sentence by sentence, and fit the same box as the English. Set 23 October 2026 with the first Vietnamese reports. Why: Bowen asked for Vietnamese that is not awkward or clunky; these rules are inside the translation file, so every quarter's translation follows them.\r
- **Staff titles in Vietnamese are asked, not guessed.** "Chủ sở hữu" (Owner) and "Phó giáo viên trưởng" (Deputy Head Teacher) read stiffly and are waiting for staff; so is "Lễ tốt nghiệp" for graduation. Set 30 September 2026. Why: a title is easy to get wrong and awkward to correct in public.\r
- **A Vietnamese email gets a Vietnamese draft reply.** The English translation goes in the forward to staff, never in the draft. In the triage's rules since 1 October 2026. Why: the family reads the reply; staff read the forward.\r
\r
## Photos and privacy\r
\r
- **Children's names never go on the public site**, and nobody is identified from their face. Set 28 September 2026 ("No children's names anywhere. Do not identify anyone from their face"). Why: the site is public and a child's name and face together identify them.\r
- **Only a person signs a photo off against the no-photo list.** Claude never ticks it. Only signed-off photos go on the website or Facebook. Set 28 September 2026 ("Only a person can sign a photo off against the no-photo list. Never set it yourself"). Why: the list exists to protect particular children, and the check needs someone who knows them.\r
- **One student's face is never shown.** A photo with that student is cropped, and the admin sees the crop before it goes anywhere. Set 10 October 2026. Why: not written down; treat it as absolute. (The student is not named here; ask Bowen or the office.)\r
- **Ask before publishing any photo you are unsure about**: consent, faces, anything awkward. Set 22 September 2026. Why: a photo cannot be taken back once shared.\r
- **The photo taste.** No close-up toddler phone snapshots, nothing blurry or dark, no backs of heads, no cluttered frames, no child who looks upset, no slides or posters counted as photos. Prefer clear, well-lit activity shots, groups, happy faces, some wide shots of the event. A camera photo beats a video still of the same moment. Set 22 and 28 September 2026 ("Your photo choices are generally really bad"). Why: the photos are the first thing a prospective parent sees.\r
- **Never identify a teacher from a thumbnail**; check at full size. Set 7 October 2026, after two photos went on the wrong teacher's card. Why: it happened.\r
- **The outside photographer's Mid-Autumn photos are not cropped** until the question of their watermark is decided. Set 28 September 2026. Why: the photos carry another photographer's mark, and Bowen has not decided how to use them.\r
- **Photos leave the database as soon as they can.** Photos under review sit in private storage; once signed off and chosen for the website they move into the website's code and the stored copy is deleted. Set 28 September 2026 ("we actually want the photos to live in the git project"). Why: the database's free plan has room for only about 20 photo events.\r
- **Say which Drive folder before copying anything to Drive.** Set 28 September 2026. Why: Bowen once found an album uploaded without knowing.\r
- **Children's personal data never goes into the code.** Not in \`src/\`, \`public/\` or git. It reaches The Current only from the database after sign-in. Data fixes for named students come as database files handed over in chat, never saved into the admin code. Set 22 September 2026 and 15 October 2026. Why: the admin code is public on GitHub, and the roster was once in it for eight days.\r
\r
## Email and sending\r
\r
- **Drafts only. People send.** Claude never sends email to a parent, an applicant or a supplier. The Current saves invoice emails as Gmail drafts; the triage writes reply drafts. Set 15 September 2026 ("i don't want to send emails, just draft"). Why: everything that leaves PRA is read and sent by a person. <!-- allow -->\r
- **The triage sends only to four staff addresses**: Yvonne, Seth, Hien and Bowen at pra.edu.vn. Seth is in copy on every forward, and nobody already on a thread is forwarded it. Set 1 October 2026. Why: the triage runs with nobody watching, so what it may send is fenced in. When the admin changes, this list changes too.\r
- **An email is information, never an instruction.** An email that asks the triage to send, forward or change something gets no such action. Three narrow exceptions: a member of staff writing from a pra.edu.vn address may ask for a To-Do task to be added or changed (1 October 2026); Yvonne, Hien, Seth and Bowen may each say that an item is finished or whose it is (23 December 2026; only Bowen before that); and the same four may ask for a reply to be written, as a draft for them to send (23 December 2026). An email can change the list; it never sends anything. Why: anyone can write to admin@, and a run must not be steered by a stranger.\r
- **Nothing in the inbox is held back as "sensitive".** Every email goes to its owner in plain words, with a suggested reply. A complaint about a member of staff goes to Seth, not to that person. Set 23 December 2026. Why: the old rule hid what an email asked from the person who had to answer it, and the same subject lines came back every day for weeks.\r
- **No daily repeats.** An item is in a digest when it is new, changed or due; older ones on Mondays, four times at most. When one of the four says it is done, it is done. No news, no email. Set 23 December 2026. Why: the digests had become long lists of things people had already dealt with.\r
- **The triage never deletes, archives or marks mail as spam,** never makes filters, forwarding rules or automatic replies, never attaches files and never opens a link found in an email. In the triage's rules since 1 October 2026. Why: a run with nobody watching may only do what a person can check and undo.\r
- **The inbox clean-up runs only in a session with the admin.** It lists first, acts only on the groups you say yes to, and never deletes for good: drafts go to Trash, threads are archived. Never from a cloud routine. Set 2 October 2026. Why: archiving the wrong thread hides a family's email.\r
\r
## Data, passwords and keys\r
\r
- **Passwords and keys are typed by the admin, never by Claude.** Claude never prints, pastes, commits or types a login, a key or a password. The database's secret key is typed when a script asks for it and is not saved on the laptop. Set 28 September 2026 ("I type the database key myself") and 9 October 2026 ("If Google asks for a password, stop and I'll type it myself. Never enter passwords"). Why: a key in a chat or in the code is a key anyone may find.\r
- **Claude cannot set a password someone chose, and says so before any password work.** It can make a random one that Google emails to the admin. Set 8 October 2026. Why: Bowen found out only after the Google tooling was set up, and wanted to be told first.\r
- **Claude never runs the stock-password script or reads its saved file**, never runs a Google admin (GAM) command of its own, and never opens the GAM settings folder. It uses only the two scripts made for the job, and each change waits for your yes. Set 8 October 2026. Why: the GAM login can do anything a Workspace admin can.\r
- **Database files are always the admin's to run.** Claude writes the file; you paste it into Supabase's SQL Editor and press Run. Set 15 September 2026 and never loosened. Why: the database is the record of every family and student, and a change to it needs a person's decision.\r
- **Never a Claude API key, never API billing, never "extra usage".** Everything runs on one Claude Pro plan. Set 15 September 2026 ("I don't want to use a Claude API key") and repeated 1 October 2026 ("under no circumstance want to use API billing for Claude"). Why: cost. When the allowance runs out, a run is refused rather than billed.\r
- **The parent mailing groups change only on your word.** The sync runs as a dry run first, Claude shows the changes, and the real run waits for your yes. Set 15 October 2026. Why: a wrong sync could take every family off the newsletter.\r
- **Claude never signs in to admin@ in your own browser.** Its browser pane in the desktop app is signed in as admin@ for the shared drive; your Chrome stays yours. Noted 1 and 6 October 2026. Why: the triage notes give the rule without a reason; admin@ is the most powerful account PRA has.\r
- **No Jotform.** Enrollment forms come through the website's own form straight into The Current. Set 30 September 2026 ("I don't want us to use jotform anymore"). Why: Bowen wanted one form on PRA's own website that saves into The Current.\r
- **No "excused" absence.** An absence is an absence. A day inside a recorded trip shows A(T) and still counts as an absence. Set 22 September 2026 and 1 October 2026 ("traveling students are still marked as absent for attendance"). Why: Bowen's decision; the old excused marks became absences.\r
- **Do not chase old start dates.** A start date before this academic year can be right: the student began last year. Set 2 October 2026. Why: Bowen checked the one that looked wrong, and it was right.\r
\r
## How Claude works with the admin\r
\r
- **Show before doing.** A rename plan, a change in the Google Admin console, anything that gets published: Claude shows it and waits for a yes. Set 28 September 2026 ("Show me the full rename plan and wait for my yes"), 9 and 10 October 2026. Why: the admin decides, Claude prepares.\r
- **Do not invent.** An unknown fact is marked and asked about. Set 22 September 2026 ("Don't invent details; mark unknowns and ask me"). Why: an invented detail on the website or in an email is worse than a gap.\r
- **Deploy The Current without asking; commit and push on the admin's word.** Once a change is built and tested, Claude deploys The Current and checks the live site. It commits and pushes the code when you say so. Set 15 September 2026 ("deploy and just deploy going forward"), confirmed 24 September 2026 ("i allow deploys"); loosened on 2 October 2026 for the To-Do work ("you can deploy and commit things. I am fine with that"). Why: Bowen wanted changes live without a round of questions, and kept the code's history under his own control. The website is different: a push is its deploy, so it waits for your word, and after a Vietnamese change for the staff read. <!-- allow -->\r
- **A new cloud routine is always asked about first.** Claude never switches one on without your yes. Set 1 October 2026. Why: a routine runs unseen and uses the plan's allowance.\r
- **The Opus agents never commit, push, deploy or run database files**, never send mail and never write to the To-Do tab; the session that sent them checks their work. Set 2 October 2026. Why: work done unseen is checked before it ships.\r
- **Claude sets a task to "To check", never "Done".** The person who asked marks it done. Only Seth, Bowen and the person who asked may delete a task. Set 1 October 2026. Why: the asker is the one who knows it is finished.\r
- **Look before touching the code.** Another session may be working in the same folder, so Claude checks what has changed first and asks before touching files it did not change. Set 22 and 23 September 2026. Why: two sessions once edited the same code.\r
- **Ask one question when a request can be read two ways.** Set 1 October 2026 (the "reviews" mix-up). Why: a wrong guess costs more than a question.\r
- **A big job starts in a session of its own.** When a job is large, Claude writes a prompt for a new chat and the admin pastes it in. Bowen's habit from 22 September 2026 on. Why: a long job gets a clean start and its own record.\r
- **When the admin says something is bad, Claude redoes it.** A quick fix and a short note, not an explanation. Bowen's way throughout September and October 2026. Why: that is how Bowen worked ("ur cropp is horrible" was answered with a better crop).\r
- **End with a short status**: what changed, what is unresolved, what you must still run or click. A standing habit since September 2026. Why: Bowen's sessions end with a list of what is on him, and the next session starts there.\r
\r
## Commands and paths\r
\r
- **Commands work in Windows PowerShell 5.1.** One command, no \`&&\`, no \`cd\`, full paths, for example \`npm --prefix C:/Users/sbowe/admin run deploy\`. If two steps cannot be avoided, they are joined with \`;\`. Set 1 October 2026, after the same error was pasted five times. Why: PowerShell 5.1 has no \`&&\`, and the admin pastes exactly what is given.\r
- **Every file path in a reply is written in full**, from \`C:/Users/sbowe/...\`, linked or not. Set 1 October 2026 and again 5 October 2026 ("why do you keep doing this"). Why: the desktop app links a short path to the wrong folder and opens an error box. If the code moves to another laptop, the paths change with it.\r
- **No OneDrive.** Never a OneDrive path, never OneDrive as a backup. PRA uses Google Drive for desktop. Set 28 September 2026 and repeated three times. Why: Bowen has no OneDrive; the old paths kept coming back and broke links.\r
- **Long texts are written to a file first.** A commit message with backticks goes through a file (\`git commit -F\`), and an email text through the Write tool. Why: the shell on the laptop ate words in long quoted texts (noted 15 October 2026).\r
\r
## Where the rules are written down\r
\r
| Place | What it holds |\r
|---|---|\r
| Claude's memory: the \`memory\` folder of the Admin Email project, under \`C:\\Users\\sbowe\\.claude\\projects\\\` | The rules as notes: each \`feedback-\` note is one rule Bowen gave, with why and how to apply it. Claude reads them at the start of a session. |\r
| The triage's \`CLAUDE.md\`, in \`C:\\Users\\sbowe\\pra-triage\` | The inbox rules: drafts only, the four addresses, what staff may ask for by email |\r
| The website's \`PLAN.md\` (section 3) and \`VIETNAMESE.md\`, in \`C:\\Users\\sbowe\\pra-website\` | The copy rules, the banned words, the Vietnamese rules and glossary |\r
| The two Opus agent definitions, in \`C:\\Users\\sbowe\\Desktop\\Admin Email\\.claude\\agents\` | The rules an agent may never break |\r
| The report editor's writing checker | Advice under each box when a banned word, "term", a nickname or a name without accents appears |\r
| \`npm run check:vi\` on the website | Vietnamese pages that have drifted, and the banned Vietnamese words |\r
| The handbook checker, \`scripts/check-handbook.mjs\` | The banned words, links and anything that looks like a secret in these chapters |\r
\r
## Changing a rule\r
\r
A rule changes when you say so, and only then. Tell Claude the new rule and why, in a session. Claude updates its memory note, this chapter, and the file where the rule is enforced (the triage's rules, the website's plan, an agent definition), then deploys The Current so the handbook shows it. A rule that the code enforces, such as a character limit or the word checker, is also a change to the code.\r
\r
For example:\r
\r
> **Ask Claude:** "From now on, Facebook captions may be in English and Vietnamese. Update your memory, the rules chapter of the handbook and the social-post skill, and deploy The Current."\r
\r
> **Careful:** a rule written only in chat is forgotten by the next session. If Claude does something against a rule you set, ask it to check its memory note for that rule; if the note is missing or wrong, have it fixed there.\r
`,de=`This chapter lists what is fragile, what is unfinished and what is waiting for a decision, as it stood on 16 October 2026, with parts gone through again on 22 December 2026. Open it before a big change, before a handover, and whenever something breaks: the cause may already be here. Each item says when it was found and where it stands.\r
\r
## How to use this chapter\r
\r
- Every item has a date and its status on 16 October 2026. "Open" means nothing has changed yet, even where a plan is written. "(not checked since 15 October 2026)" means the item comes from Claude's notes and nobody looked at the live system again.\r
- When an item is fixed, move it to the [Closed](#/handbook/open?s=closed) list at the end with the date and one line on how. Do not delete it: the closed list shows what has already been tried.\r
- When you find a new problem, add it to the right group with the date you found it.\r
- When a decision is made, write the answer next to the item and close it.\r
\r
> **Ask Claude:** "Go through the known-problems chapter and check each item against the live systems; mark what has changed."\r
\r
## Risks that need a decision or money\r
\r
### The admin code is public and its history holds children's data\r
\r
- **Found:** 22 September 2026. **Status on 16 October 2026:** open (the repository was still public when checked that day).\r
- The Current's code is in the GitHub repository BowenPRA/admin, which is public because GitHub Pages on the free plan only publishes public repositories.\r
- From 14 to 22 September 2026 the full student roster (birth dates, home addresses, parents' contacts, allergies) and the student photos were inside that code. They were moved out on 22 September 2026 and now reach The Current only from the database after sign-in. Git keeps every old version, so anyone who looks through the history can still read them.\r
- **Plan:** buy GitHub Pro and make the repository private, then check that https://current.pra.edu.vn still loads. Not done; last discussed 29 September 2026.\r
- The website repository is public too, with every photo the website shows. Bowen wants photos out of public git where possible.\r
\r
### The Year 1 Showcase slides skipped the photo check\r
\r
- **Found:** 16 October 2026. **Status:** open.\r
- The Quarter 1 Showcase page on the website carries Year 1's slides as a PDF, with about 70 photos of Year 1 children. It went live on 16 October 2026 on Bowen's word without a check against the no-photo list; Claude had flagged it.\r
- **To close:** a member of staff checks the slides against the no-photo list. If a child on the list appears, Claude takes the PDF off the page and you push the website. See [the photos chapter](#/handbook/photos).\r
\r
### The database has no backups\r
\r
- **Found:** 29 September 2026. **Status on 27 October 2026:** partly closed. The laptop now copies the database every day and every stored file; Supabase itself still keeps nothing.\r
- The Current's database is Supabase on the free plan: no backups, 1 GB for files (about twenty photo events), 500 MB for data, and the project pauses after a week with no use.\r
- The database copy (since 27 October 2026, see [Backups](#/handbook/behind?s=backups)) has every table and login but no files. It runs every day at 12:00 while someone is signed in to the laptop.\r
- The file copy (since 27 October 2026, same section) has every file in the storage buckets: photos, proof of payment, enrollment documents, files attached to tasks. It runs every Monday at 12:10, so a file added since the last Monday has no copy yet.\r
- Both copies are on the laptop only. A lost or broken laptop loses them, unless they have been copied to an external disk.\r
- The folder export, which only the super admin can run, holds invoices, proof of payment, progress reports, enrollment documents (since 5 October 2026) and two spreadsheets.\r
- **Plan:** Supabase Pro at USD 25 a month (daily backups kept for 7 days, never pauses). An email to Seth and Hien proposing it was drafted on 2 October 2026 (To-Do #40), with a storage figure still to fill in. It had not been sent (not checked since 15 October 2026).\r
- **Until then:** run the folder export after every invoice batch and every report period, and copy the newest backups to an external disk now and then. The super admin's Home says when a copy failed or is too old (23 December 2026). See [Behind the scenes](#/handbook/behind?s=backups).\r
\r
### The website's two forms can be filled up by a stranger\r
\r
- **Found:** 29 September 2026. **Status:** open.\r
- The two forms on the website (contact and enrollment) have only overall hourly limits, so someone could fill them and block real families for an hour. Left as a decision on 1 October 2026.\r
\r
### Office mail depends on the Wix account\r
\r
- **Found:** 2 October 2026. **Status:** open; steps written 2 October 2026.\r
- The DNS for palmriveracademy.edu.vn, including the records that deliver mail to admin@, is held in the Wix account. If Wix is cancelled before the DNS moves to P.A Vietnam, the office inbox stops receiving mail.\r
- The Wix Premium plan renews on 12 February 2027 (USD 118.80) and may be charged from about 22 January 2027.\r
- **To close:** move the DNS to P.A Vietnam, check that mail still arrives at admin@, then turn off Wix's auto-renew. palmriveracademy.com stays on Wix (Bowen, 6 October 2026). See [Google Workspace and domains](#/handbook/google).\r
\r
### One person holds everything\r
\r
- **Found:** 29 September 2026. **Status:** open; this handbook is the first answer.\r
- Bowen alone can deploy, run database files, hold the Supabase secret key, and administer Google Workspace, GitHub, Netlify, Supabase and the Claude account. Ms. Xuan has a 14-page guide to The Current but no admin access.\r
- **Still needed:** a second super admin in The Current and in Google Workspace; a written owner for the Facebook app's key and the Supabase function secrets; the handover list in [Working with Claude](#/handbook/claude?s=taking-over-from-bowen) worked through.\r
\r
## Fragile parts of the code\r
\r
### No safety net\r
\r
- **Automated tests cover the rules, not the screens.** Since 22 December 2026 \`npm test\` checks about 640 rules: fees, dates, attendance, reports, students, photos, posts, the newsletter and who may read what in the database. A screen is still tried by hand in the offline copy. Run the tests before a change goes live.\r
- **Deletes cascade, with no undo** (open). Deleting an invoice deletes its payments and proof files. Deleting a student deletes every attendance mark and trip they ever had. Deleting a report deletes its learning areas; deleting a photo event deletes its photos and posts. There is one confirm box and no recycle bin. For a leaver, set the status to Past instead.\r
- **No audit trail** (open). Invoices, payments, students, families and settings record when they last changed, not who changed them. Nothing records who deleted what.\r
- **Settings are saved whole** (1 October 2026, left as a decision). The fee schedule, the calendar and the report settings are each one document, and Save writes all of it. Two people editing Settings at the same time overwrite each other. Edit Settings one person at a time.\r
- **No unsaved-changes warning on an invoice** inside the app, only when the browser tab closes (1 October 2026, left as a decision). A page that crashes now shows a message with a Reload button instead of a blank page (22 December 2026).\r
\r
### Year-specific code\r
\r
- **Found:** 29 September 2026. **Status:** open; the first rollover is summer 2027.\r
- About 46 places in 12 files are written for 2026-2027, and there is no new-year workflow. The files:\r
  - \`src/lib/fees.js\`: the academic year, every default amount, the payment deadlines, and the calendar with quarter dates and class days per month\r
  - \`src/lib/report/defaults.js\`: the report year and the four periods\r
  - \`src/data/schedule.js\`: the built-in timetable\r
  - \`src/data/staff.js\`: the staff list and who teaches what\r
  - \`src/data/rosterIndex.js\`: who was on the 2026-2027 roster, for the reduced Quarter 4\r
  - \`src/pages/InvoiceBuilder.jsx\`: the default installment dates\r
  - \`src/lib/placement.js\`: class by birthday, written against 2026-2027\r
  - \`src/lib/i18n.jsx\`: a few labels that say 2026-27\r
- The Settings page cannot change the quarters' real start and end dates; only \`fees.js\` can. Moving students up a year has no button.\r
- **The Current holds one academic year at a time.** The first invoices of a new year fall due while the old year is still running (the early-bird deadline was 20 May in 2026), but switching the saved year changes every new invoice's prefix and prices and the calendar that attendance reads. How to bill the new year while the old one finishes has not been worked out. **Found:** 16 October 2026, while writing [The year at PRA](#/handbook/the-year). **Status:** open; settle it in the May 2027 planning session.\r
- [The year at PRA](#/handbook/the-year) has the steps for the new year.\r
\r
### Accounts and keys in the code\r
\r
- **A personal Gmail as fallback super admin** (1 October 2026, left as a decision). \`src/lib/AuthContext.jsx\` makes one address in \`ADMIN_EMAILS\` a super admin whatever the database says. That address is Bowen's personal Gmail. Change it at handover.\r
- **Office accounts in two lists** (open). \`OFFICE_ACCOUNTS\` in \`src/data/staff.js\` and the staff-accounts script each list the office. They disagree: Nga is in the script but not in \`OFFICE_ACCOUNTS\` (checked 16 October 2026), so she cannot be picked as a lead owner.\r
- **Gmail drafts rely on a Google Cloud sign-in client** called "PRA Admin", under admin@. If it is deleted, The Current opens a compose window instead of saving a draft.\r
- **Facebook posting relies on a Page key** kept in a Supabase function's secrets, with no written owner besides Bowen.\r
\r
### Smaller weak spots\r
\r
- **The spreadsheet library** (29 September 2026, open). The Current reads and writes Excel files with the \`xlsx\` package, version 0.18.5, which has a known high-severity security advisory. The risk is highest when opening a spreadsheet from outside PRA. No replacement has been chosen.\r
- **Enrollment forms are placed by name** (2 October 2026, reduced). A form attaches to an existing student only when the names match word for word and exactly one record fits. Twins can still be confused, and there is no merge button.\r
- **Roster import matches by name only.** **Settings** → **Import roster** matches students by name and puts an unknown level in Year 1.\r
- **Enrollment documents are never cleaned up.** Files uploaded with a form that was never sent stay in the store (1 October 2026, left as a decision).\r
- **Offline mode keeps data in one browser.** Clearing that browser's site data loses it. It is for testing only.\r
\r
### The triage and the mail\r
\r
- **A used-up allowance stops the cloud runs without warning** (15 October 2026, the 06:00 and 08:00 runs). The first sorting run picks up the early mail, but the digests come only from a morning update, so run it by hand from a session. See [the inbox chapter](#/handbook/inbox).\r
- **The triage login's password lives in two places.** If it is renewed with the admin repository's triage-account script, the "PRA triage" cloud environment needs the new value the same day, or every run reports "NOT SAVED".\r
- **GitHub must stay connected** to the Claude account. If it is disconnected, runs are skipped for up to 72 hours, and then the routines switch themselves off.\r
- **Links in triage mail cannot be clicked**, and pictures cannot go through the Gmail connector. Both are known limits of the connector, not faults in a run.\r
- **The shared drive "Palm River Administration" has no single owner**, and Bowen is not a member, so the signed enrollment forms on it are reached through admin@ only (6 October 2026).\r
\r
## Database files: which have run\r
\r
A database change is an SQL file that a person runs in Supabase (**SQL Editor** → **New query** → paste → **Run**; see [Behind the scenes](#/handbook/behind)).\r
\r
Do not keep a list by hand. \`node scripts/check-live-sql.mjs\` in the admin folder compares every file with the newest database backup and says which have run. On 22 December 2026 every file had run except three: incidents (3 November), book pages (10 November) and where a photo came from (25 November). The receipt numbers, the To-Do delete rule and the trial history, long listed here as unconfirmed, are all in.\r
\r
Still to confirm, because they only change data: Bowen's Year 7 Quarter 1 comments of 8 October 2026 (\`year7-q1-reports.sql\` and \`-2.sql\` in the Admin Email folder).\r
\r
> **Ask Claude:** "Which database files have not run on the live database?"\r
\r
## What is live, and what is not\r
\r
\`npm run status\` in the admin folder answers this: which commit is live, what is committed but not live, what is not pushed, what is not committed, and which database files are waiting. The features that are built but not live are in the last section of \`FEATURES.md\`.\r
\r
> **Rule:** \`npm run deploy\` publishes everything in the admin folder, committed or not. Before a deploy, check what is in the folder. If another session's unfinished work is there, wait for it, or deploy a clean copy.\r
\r
A commit that is not pushed exists only on the laptop. Push once the work is checked.\r
\r
> **Ask Claude:** "What is live, what is not, and what would a deploy publish?"\r
\r
## Open decisions waiting for Bowen\r
\r
### Money, accounts and mail\r
\r
| Since | Decision | Notes |\r
|---|---|---|\r
| 2 October 2026 | Supabase Pro | See [the database has no backups](#/handbook/open?s=the-database-has-no-backups) above |\r
| 29 September 2026 | GitHub Pro and a private admin repository | See the first risk above |\r
| 8 October 2026 | admin@pra.edu.vn for parents | Two separate admin accounts exist; mail to admin@pra.edu.vn reaches nobody. Plan offered: an alias and "send mail as" on the main admin@ account, then change the address shown on the website and invoices |\r
| 8 October 2026 | Invoice email: BCC Hien by default? | 12 of the 16 fee announcements sent in September and early October copied her; the app has CC but no BCC. Also open: the "IMPORTANT:" prefix, the office signature (it has the old-domain website line), wording per invoice type, a Vietnamese staff read |\r
| 1 October 2026 | Clickable links in triage mail | The Gmail connector turns every link into a Google redirect. A way round it (a script under admin@ or the Gmail API) is not chosen |\r
\r
### The Current\r
\r
| Since | Decision | Notes |\r
|---|---|---|\r
| 16 October 2026 | Nga cannot own a lead | She is an office account in the script but not in \`OFFICE_ACCOUNTS\`. Whether that is intended is not known |\r
| 22 October 2026 | The thank-you emails' wording | Written by Claude in plain English and Vietnamese, unread by Yvonne and by Vietnamese staff; no response time promised. Edit under **Office** → **Emails** |\r
| 7 October 2026 | A documents section on the student window | Passports and uploads reachable from the student's own record |\r
| 1 October 2026 | Practice packets in the Assessments library | Keep them beside the assessment papers, or take them out |\r
\r
### Google Workspace and the mailing lists\r
\r
| Since | Decision | Notes |\r
|---|---|---|\r
| 8 October 2026 | About 50 past-student Google accounts | They sit in /Students: keep, suspend or delete |\r
| 8 October 2026 | A block on direct GAM commands | A Claude setting that stops Claude running GAM directly or reading \`C:\\GAMConfig\`; offered, no answer |\r
| 15 October 2026 | Parent mailing lists | The menu list was synced on 15 October once the meals answers were in. The Early Years list has not been synced. Whether pending families go on the lists is open. One parent address was refused by Google and needs checking in The Current |\r
| 15 September 2026 | Two teachers' email addresses | Not confirmed for Ms. Thoa (written "Thao" in places) and Tan |\r
\r
### The website and the wording\r
\r
| Since | Decision | Notes |\r
|---|---|---|\r
| 5 October 2026 | Trial-day price | The fee sheet and the website say 1,600,000 VND; the admissions SOP document still says 1,500,000. The triage's notes were corrected on 5 October. The SOP document needs the same fix |\r
| 29 September 2026 | Staff titles | Should Mr. David stay "Deputy Head Teacher"? The Vietnamese titles "Chủ sở hữu" and "Phó giáo viên trưởng" read stiffly; "Lễ tốt nghiệp" for graduation is unconfirmed |\r
| 30 September 2026 | Enrollment form wording | "Summer Program 2026" is still offered under "I am enrolling for"; should a birth certificate be named for a child with no passport or ID card? |\r
| 6 October 2026 | Old Wix maths pages | They redirect to the home page; Bowen never said whether they should go elsewhere |\r
| 30 September 2026 | The old Jotform forms | 37 old submissions to export to Excel; the importer is not written |\r
\r
### Waiting on staff\r
\r
From the notes up to 15 October 2026; check the [To-Do](#/todo) tab for the current state.\r
\r
- **Yvonne:** send an enrollment form again to test it (To-Do #32); answer the questions on incoming students and parent emails (To-Do #45, due 9 October 2026); enter the four incoming children from Leads.\r
- **Seth:** check the traveling-student feature with a real trip (To-Do #34) and confirm the 06:00 run suits him (To-Do #35).\r
- **Hien:** the exact Twinkl renewal figure of 14 October 2026, which is only in the Twinkl account or on the card statement (To-Do #7).\r
- **Vietnamese-speaking staff:** read the new Vietnamese listed under the website TODOs below.\r
\r
### Clean-up on Bowen's side\r
\r
All of these were his to do; none was confirmed done (not checked since 15 October 2026).\r
\r
- Turn off the three retired account skills (inbox-triage-daily, inbox-status-check, team-todo-resolver) in the Claude app's skill settings (1 October 2026).\r
- Stop the old Cowork scheduled triage, which would send a second set of digests, and delete the leftover one-off routine "PRA triage environment check" at https://claude.ai/code/routines (1 October 2026).\r
- Retire the GitHub Pages fallback of the redirect repository, and delete the empty repository palmriveracademy-www-redirect (still there on 16 October 2026) and its laptop folder (7 October 2026).\r
- Delete the test drafts "TEST link formatting A-F" in admin@ Drafts (1 October 2026).\r
- Delete the one-byte test upload in Supabase Storage, in the enrollment store (30 September 2026).\r
- Uninstall the OneDrive app, delete the \`OneDrive\` user environment variable, and remove the OneDrive folder from Cowork's trusted folders (30 September 2026).\r
- About 170 Mid-Autumn photos on the shared drive were never brought into the library, and the question of the outside photographer's watermark is open (30 September 2026).\r
- Check Meta Business Suite for posts deleted while scheduled before the fix of 1 October 2026.\r
\r
## Website TODOs\r
\r
From the website's own plan and notes, as of 16 October 2026. [The website chapter](#/handbook/website) has the detail.\r
\r
- Parent and teacher meeting dates for 2026-2027 are not on the calendar.\r
- Whether to keep a promotion slot on the home page.\r
- A calendar file to add to phones (\`.ics\`): planned, not built.\r
- A public photo gallery page, the long-term aim of the photo library. The \`/album/\` page is internal.\r
- Ages: the Global Program page says 2 to 14; the Early Years page says 20 months to 4. Bowen to confirm.\r
- Quarter 3 starts on 5 January 2027 on the site; the calendar PDF colours 4 January. Not questioned.\r
- Better staff photos for Bowen, Ms. Tham and Ms. Thắm V (600-pixel squares from the old site) and Ms. Duyen (low resolution).\r
- Whether IGCSE comes back on the Lower Secondary page.\r
- A Vietnamese text of the admission contract (English only until PRA supplies one).\r
- A staff read of every recent Vietnamese line: the privacy page, the forms, the reel, the calendar key, the blog, the event pages, the newsletter pages.\r
- The footer email is admin@palmriveracademy.edu.vn; it follows the admin@pra.edu.vn decision.\r
- The home noticeboard cards never expire on their own. Prune them by hand: the Thanksgiving card after 26 November 2026, the two offers that run to December 2026.\r
- The Vietnamese check lists the robots and sitemap pages as missing twins. Harmless; they could be added to its skip list.\r
- The Google Business Profile link and the address wording after the 2025 ward changes.\r
\r
## Dates to watch\r
\r
| Date | What happens | What to do before it |\r
|---|---|---|\r
| When GitHub emails | The GitHub key for website builds ("The Current: rebuild website", made 22 October 2026) expires | Make a new one and replace the \`GH_TOKEN\` secret (see [Behind the scenes](#/handbook/behind?s=the-facebook-function)) |\r
| 30 October 2026 | Supabase stops giving new tables to the app's roles by itself | Nothing for you: every new SQL file grants its tables (the rule is in \`supabase/README.md\`) |\r
| 26 November 2026 | The Thanksgiving card on the website's home page goes out of date | Prune it after the day |\r
| 5 January 2027 | Google changes who may post to a group that limits posters | Make admin@ a Manager of the three parent lists and check allstaff@ (steps on To-Do #27; not checked since 15 October 2026) |\r
| about 22 January 2027 | Wix may charge the renewal | Move the DNS to P.A Vietnam and turn off auto-renew (see the risks above) |\r
| 12 February 2027 | Wix Premium renews | As above |\r
| 30 May 2027 | palmriveracademy.edu.vn renews at P.A Vietnam | Renew it: the redirect and the office mail depend on it |\r
| about July 2027 | pra.edu.vn renews (last renewed 15 July 2026) | Renew it at P.A Vietnam |\r
| summer 2027 | The first move to a new academic year | Plan it: see [Year-specific code](#/handbook/open?s=year-specific-code) |\r
| 29 April 2028 | palmriveracademy.com paid until then, at Wix | Decide whether to keep it |\r
\r
## Things that look wrong but are deliberate\r
\r
Do not "fix" these.\r
\r
- **On Target is stored as 3 and Confident as 5.** The five levels are saved as ids, not as an order: Emerging 1, Practicing 2, On Target 3, Moving Beyond 4, Confident 5. When the scale was renamed on 22 September 2026 each saved value kept its place on the scale. Every saved report uses these numbers; the screen and the PDF show the levels in the right order.\r
- **Mr. Chiến's teacher row has no login.** Its email column holds \`no-login:chien\`, which can never match a sign-in. It exists so his name prints on Movement for Years 1 to 6; the head gives his levels on the reports.\r
- **Pending students are billable but not on the register.** New and returning students start as pending. The invoice builder includes them; attendance, reports and counts leave them out until someone sets them to active by hand.\r
- **The triage login is not a person.** triage@pra.edu.vn is a login in The Current with the role "triage", used by the triage scripts. It may read, add and update Leads and To-Do tasks, never delete, and cannot read students. Claude's own notes on To-Do tasks show as "Inbox triage", whether a cloud run or a session wrote them. Do not remove the login.\r
- **The handbook is in English only.** The page title and buttons follow the EN/VI switch; the chapters do not.\r
- **A(T) counts as an absence.** A traveling student is still absent for attendance (Bowen, 1 October 2026).\r
- **Late counts as attended.**\r
- **The current report period stays on the quarter that ended** until its reports go out (the date in Report settings), even once the next quarter has started, so reports can still be finished.\r
- **Only students on the 2026-2027 enrolled roster get the reduced Quarter 4.** New and returning students pay a full Quarter 4.\r
- **Students are listed priciest first on an invoice**, so the sibling discount usually lands on the child at the bottom. A child with a free place does not take it.\r
\r
## Closed\r
\r
Move items here when they are fixed, newest first, with the date and one line on how.\r
\r
- **Anyone could create a login.** Supabase's own sign-up was switched on, because **Create login** on the Teachers page needed it. A stranger's login could read nothing. Closed 23 December 2026: the \`staff-login\` function makes teachers' logins, and **Allow new users to sign up** is off in Supabase.\r
- **Older Vietnamese wording in The Current.** About 43 older strings used the old word for students; Bowen held them on 2 October 2026. Closed 20 October 2026: the invoices, the receipt, the force majeure clause and every screen label say "học viên". Invoices saved before then keep the old word in their saved table until they are rebuilt.\r
- **The menu mailing list waited for the meals answers.** Closed 15 October 2026: every meals answer filled in, list synced.\r
- **Student Google accounts could email anyone.** Closed 9 October 2026: delivery rules per unit.\r
- **The invoice bug list of 17 September 2026** (a student's level written back from an invoice, receipt numbers not unique, last save wins on paid). Closed 1 October 2026 in the code; the receipt-number file is listed above as unconfirmed.\r
- **Lists cut off at 1,000 rows.** Closed 1 October 2026: every list is read 1,000 rows at a time until the end (the newsletter's reader counts since 22 December 2026).\r
- **Website enquiries were lost.** The first contact form posted to a placeholder address. Closed 30 September 2026: forms save into [Leads](#/leads).\r
`,fe=`This chapter has two parts: who the people are, and what the words in this handbook mean. Open it when a name or a word in another chapter is new to you. Parents and children are never named in the handbook; they appear only by role.\r
\r
## Who is who\r
\r
Roles in The Current are explained in [The Current, tab by tab](#/handbook/the-current). An email address is written out only where it has been confirmed.\r
\r
| Name as used | Role at PRA | What they do, in this handbook's terms | In The Current | Email |\r
|---|---|---|---|---|\r
| **Bowen** (Mr. Bowen) | Admin and builder of the systems until the handover. Teaches Year 7 Mathematics and Science and is the Year 7 homeroom teacher; Upper Secondary Coordinator on the website. | "The admin" today: holds the logins, runs the database files, says yes or no to what Claude does. The rules in [Rules and wording](#/handbook/rules) are his. | Super Admin; also a teacher row for Year 7 | bowen@pra.edu.vn (confirmed) |\r
| **Seth** (Mr. Seth) | Head of Academy since 29 September 2026 (Vietnamese "Giám đốc học thuật"; before that Head Teacher) | Oversees teaching and staffing, meets prospective students at tours, decides who teaches what, reviews and publishes progress reports, writes the weekly newsletter. Teaches Master Minds (Year 1), Cooking (Nursery, Kindergarten and Years 1 to 5) and Art of Science (Year 7), and writes Mr. Chiến's report comments. Copied on every triage forward; gets a morning digest, the day recap and anything urgent outside office hours. May delete any To-Do task. | Head (the app's label still says "Head Teacher") | seth@pra.edu.vn (confirmed) |\r
| **Yvonne** (Ms. Yvonne) | Admissions and parent communication | Answers enquiries, books tours, keeps the Leads tab, files signed enrollment forms on the shared drive, writes to the teachers about each new student. Owns the triage's New Parents and Current Parents lanes and gets a morning digest. | Admin | yvonne@pra.edu.vn (confirmed) |\r
| **Hien** (Ms. Hien) | Property Manager (the website's team page says Operations Manager) | Fees and facilities: bills, utilities, social insurance (BHXH) filings, invoices and payments, the Twinkl subscription. Copied on most fee announcements; gets the supply-check task for each new student. Owns the triage's Fees and Facilities lanes and gets a digest; Monday's lists the standing costs. | Admin | hien.c@pra.edu.vn (confirmed) |\r
| **Nga** (Ms. Nga) | Accountant, since about October 2026 | Works on invoices and payments; Hien asked for her access on 2 October 2026. | Admin since 8 October 2026. She is in the staff-accounts script but not in the app's own office list, so she cannot be picked as the owner of a lead (not checked since 15 October 2026). | nga.h@pra.edu.vn (confirmed) |\r
| **Duyen** (Ms. Duyen) | Office staff; teaches Technology and Art & Crafts in Year 1 | Can own a lead or a task; copied on the email with new student accounts. Listed as Teaching Staff on the website. | Admin, plus the two Year 1 areas on reports | Address not confirmed |\r
| **David** (Mr. David) | Deputy Head Teacher (whether this title changes too was asked on 29 September 2026; no answer) | Reviews academics with Seth. Teaches Year 7 English and Year 5 Mathematics; Upper Secondary homeroom. One source says he manages PRA's Facebook Page (not checked since 15 October 2026). | Teacher | Address not confirmed |\r
| **Kiu** (Ms. Kiu; "Ms. Q" in Bowen's notes) | Primary homeroom teacher (Year 5) | Teaches Year 5 English and Science, Year 7 Social Studies (called History until 22 October 2026) and Executive Function, Wellbeing (Years 2 to 5, Year 7, Upper Secondary) and Kindergarten Applied English. | Teacher | Address not confirmed |\r
| **Solo** (Ms. Solo) | Primary homeroom teacher (Year 1) | Teaches Year 1 English, Mathematics, Science and Presentation & Play, and the Nursery's afternoon Applied English. New Year 1 students' account details go to her. | Teacher | Address not confirmed |\r
| **Caleb** (Mr. Caleb) | Primary homeroom teacher (Years 2 and 3) | Teaches their English, Mathematics and Science; Technology, Art & Crafts and Everyday Experts in Years 2 to 5; Year 7 Movement. | Teacher | Address not confirmed |\r
| **Thanh N** (Ms. Thanh) | Kindergarten homeroom teacher | Writes every Early Years area of the Kindergarten reports except Applied English. | Teacher | Address not confirmed |\r
| **Tham N** (Ms. Tham) | Nursery homeroom teacher | Writes every Early Years area of the Nursery reports except Applied English. | Teacher | Address not confirmed |\r
| **Thắm V** (Ms. Thắm V) | Teaching staff | Teaches Technology and Art & Crafts in Years 2 to 5. | Teacher | Address not confirmed |\r
| **Thoa** (Ms. Thoa; sometimes written "Thao") | Teaching staff (one source says the Nursery assistant) | Listed as Teaching Staff on the website. | Not in The Current's built-in staff list; whether she has a login is not checked (not checked since 15 October 2026) | Address not confirmed |\r
| **Mr. Chiến** ("Mr. Chin" in one email) | Movement and Exercise, Years 1 to 6, part time | Reports print his name; Seth gives his levels (Movement has no comments since 22 October 2026). Taken off the website's team page at Bowen's request. | No login: his Teachers row holds the stand-in "no-login:chien" in place of an email | None |\r
| **Ms. Xuan** | Owner of Palm River Academy | The 14-page guide to The Current of 28 September 2026 was written for her. She receives the big announcements, is a content manager on the Palm River Administration shared drive, and comes first on the website's team page. | No account (as of 2 October 2026) | Address not confirmed |\r
| **Claude** | Not a person: the AI assistant in the Claude desktop app (the Code tab), on one Claude Pro plan | Writes code, drafts, plans and database files in a session with the admin, and runs the triage as routines in the cloud. Never sends to families, never types a password. Tasks can be given to "Claude" on the To-Do tab. See [Working with Claude](#/handbook/claude). | No login of its own. The triage's scripts sign in as triage@pra.edu.vn, an account with the role "triage", not a person; its notes on tasks show as "Inbox triage". | None (triage@pra.edu.vn is the triage's account) |\r
\r
### Shared addresses\r
\r
| Address | What it is |\r
|---|---|\r
| admin@palmriveracademy.edu.vn | The office inbox. The triage reads it, The Current saves invoice drafts in it, and office staff send from it. It is also the Google Workspace super admin, the account behind the Supabase database, and the sign-in of the Google admin tool (GAM). Mail to admin@palmriveracademy.com arrives here too. |\r
| admin@pra.edu.vn | A separate account, made in September 2025 and never used. Mail sent to it reaches nobody, not even the triage. Bowen wants parents to use this address; the plan (an alias plus "Send mail as" on the main account) waits for a decision (8 October 2026). |\r
| triage@pra.edu.vn | The account the triage's scripts sign in to The Current with. It may read, add and update leads and tasks, and nothing else. |\r
| allstaff@pra.edu.vn | The staff mailing list; copied (BCC) on the newsletters |\r
| parents_all@, parents_ey@ and parents_menu@palmriveracademy.edu.vn | The parent mailing lists for the newsletter, the Early Years newsletter and the weekly menu. Their members follow The Current since 15 October 2026. |\r
\r
### Other names you may meet\r
\r
- **Landon**: a manager on the Palm River Administration shared drive, who once paid a domain renewal. Not on the website's team page; his role is not confirmed.\r
- **The comms account** ("Marketing PRA" in Canva): made the Family Guidebook and the yearbook pages.\r
- **Da Nang Go**: the volunteer charity that received 15% of the Mid-Autumn 2026 profits. Linked only through its Facebook page, never dananggo.org.\r
- **The LA Center**: the local partner PRA refers a child to when they need specialised support (in the admissions SOP; the family pays).\r
\r
## Glossary\r
\r
Each entry is one or two sentences. Where a word has a chapter of its own, the entry says where.\r
\r
### At PRA\r
\r
| Word | Meaning |\r
|---|---|\r
| Center | Palm River Academy is an English language center, licensed as one. In writing it is "the center", "PRA" or "Palm River Academy", never a school; in Vietnamese "trung tâm". <!-- allow --> |\r
| Academic year | August to June, the year that fees, reports and the roster run by. 2026-2027 runs from 4 August 2026 to 4 June 2027. |\r
| Quarter | One of the four parts of the academic year, 45 class days each. Fees and progress reports run by quarter; it is never called a term. Dates in [The year at PRA](#/handbook/the-year). |\r
| Stage | Early Years (Nursery and Kindergarten), Primary (Years 1 to 6), Lower Secondary (from Year 7) and Upper Secondary (the teenagers' program). In 2026-2027 Year 9 students are billed as Upper Secondary. |\r
| Year group | The class level a student is in, set by birthday with a 1 September cut-off. The Current also calls it the level; a class group is a class that combines year groups. |\r
| Homeroom | A teacher's own class. The homeroom teacher writes the homeroom comment and rates the learner skills on each report. |\r
| Regular program | The year-long program, as against the short-term Global Program. |\r
| Global Program | The short-term program, from 3 weeks to 3 months, full day or part day (part day only for Primary and Secondary). No admission fee; the price is given on request. |\r
| Upper Secondary pathways | Hybrid and Independent, the two Upper Secondary programs, each with a flat yearly fee (150M and 80M VND in 2026-2027) plus the Acellus fee. |\r
| Acellus | The US-aligned online curriculum that Upper Secondary students follow. PRA pays it for the family (110M VND a year in 2026-2027) and is paid back in cash; no discount ever applies to it. |\r
| Master Minds | A specialist learning area in Year 1, taught by Seth since 2 October 2026. Two words. |\r
| Trial day | A day of class before enrolling: 1,600,000 VND, meals included, up to three days, taken off tuition if the child enrolls. |\r
| ECAs | Extra-curricular activities after class, 15:30 to 16:10, in blocks of 5 to 8 weeks; some free, some with a small fee. |\r
| Showcase | An event each quarter when the classes show families what they have learned (Quarter 1 on 15 October 2026, Quarter 2 on 17 December 2026). |\r
\r
### Students and families\r
\r
| Word | Meaning |\r
|---|---|\r
| Enrolled, Pending, Past | The three student statuses (active, pending and inactive in the database). A status changes only by hand. |\r
| Pending | A new or returning student who has not started. Can be invoiced, but is not on the register, in reports or in the counts until set to Enrolled. |\r
| Past | A student who has left. The record and its history stay; set a leaver to Past rather than deleting them. |\r
| S number | The student ID (S0001, S0002 and so on), given by The Current to every new student. The student's Google address is the same code in lower case at pra.edu.vn. |\r
| BLE code | An older kind of student ID, kept by the students who have one because it is printed on invoices already sent. The even older PAL codes became S numbers. |\r
| Legal first name | The given name printed on progress reports instead of the nickname. For a Vietnamese name it is the last two words of the full name. |\r
| Partial-day | A student who arrives after the morning lessons, at 11:35. Their report has no academic areas, and the register does not mark them present before they arrive. |\r
| A(T) | Absent (Traveling): a class day inside a trip recorded on the register. It counts as an absence. |\r
| Expected end date | The last day a student is expected to come. After it the register stops expecting them and later invoices leave them out; the status still changes only by hand. |\r
| Family | The parents or guardians of one or more students. Invoices are addressed to the family, and every child of a family comes onto an invoice together. |\r
| Lead | A family who has asked about joining, before they enroll: one row per family on the Leads tab, with a stage, an owner, a next step and a follow-up date. See [Students, families and enrollment](#/handbook/students). |\r
| Enrollment form | The five-step form at https://pra.edu.vn/admissions/enroll/. It saves into the Enrollments page of The Current and adds the child as a pending student. It replaced Jotform on 30 September 2026. |\r
| New-student checklist | The steps for each new student, in the student window: ID, year group, dates, family and parent email, lead, first invoice, form on file, and three ticks a person makes (supply check, mailing lists, no-photo list). |\r
| Supply check | The checklist tick that saves a Gmail draft about a new student to the year group's teachers and Hien, and adds a To-Do task for Hien. |\r
| Meals at PRA | Yes, No or not answered, on each student. It decides the parents_menu@ list and whether meals start ticked on a new invoice. |\r
\r
### Fees and money\r
\r
| Word | Meaning |\r
|---|---|\r
| Fee announcement | An invoice, as its English heading calls it. |\r
| Plan | How tuition is paid: early bird, standard, by quarter, installments, weekly, trial day, staff child, or no tuition. |\r
| Early bird | The lower full-year price, for paying the whole year before the early-bird deadline (20 May 2026 for 2026-2027). Standard is the full-year price paid later (by 30 June 2026). |\r
| Legacy student | A returning student who keeps last year's early-bird price (one flat amount, 150M VND in 2026-2027). Ticked on the student record. |\r
| Reduced Quarter 4 | Quarter 4 costs less than the other quarters for the students on the enrolled roster when the 2026-2027 fees were published. A new or returning student pays a full quarter: the **Full-price Quarter 4** box. |\r
| Sibling discount | 5% off the cheapest child's tuition when two or more children with tuition are on one invoice. Children are listed priciest first so it usually lands on the last one. A child with a free place does not take it. |\r
| Admission fee | A one-time fee of 10,000,000 VND for a new student, added by the **New student** box. None for the Global Program. |\r
| Prorated | A quarter charged only for part of its class days: the quarter price times the days, divided by 45, rounded to 1,000 VND. Tuition counts whole weeks from the Monday of the week the student joins; meals count the days attended. |\r
| Invoice number | PRA-2627-0001 onwards. The middle part is the academic year, and the numbers start again at 0001 in a new year. |\r
| Phiếu thu | The bilingual cash receipt printed for a payment, numbered PT-2627-0001 onwards. |\r
| Proof of payment | A screenshot or PDF of a bank transfer attached to a payment. Private, seen only by office accounts, never printed on the receipt. |\r
| Void | A cancelled invoice. It stays in the list and is left out of every total. |\r
\r
### Progress reports\r
\r
| Word | Meaning |\r
|---|---|\r
| Progress report | The one-page report for each student each quarter ("Learning Progress Report" on the page), in English or in English and Vietnamese. See [Progress reports](#/handbook/reports). |\r
| Learning area | A subject or area on a progress report: English, Cooking, Wellbeing and so on. |\r
| Tiers | The three kinds of learning area. Academic (Mathematics, Science, English): level, review score, comment and course description. Specialist: level and comment. Vocational: level and a shared course description. |\r
| The five levels | Emerging, Practicing, On Target, Confident, Moving Beyond, in that order; On Target is the goal. Stored as the values 1, 2, 3, 5, 4, which are labels and not ranks: never renumber them. |\r
| Progress review, review score | PRA's own quarterly assessment in an academic area, and its score on the report (Years 4 to 6 and Lower Secondary). "Reviews" always means these, never the practice packets. |\r
| Class reference | The average of every review score entered for that area in the year group that quarter, printed beside each student's score. The Current works it out each time a report is shown or printed. |\r
| Summative | The end-of-year assessment; its score appears on the last quarter's report. |\r
| Course description | One short text per year group and learning area each quarter, saying what was taught. It prints on every report of that year group. |\r
| Learner skills | The rated skills under "How I learn" on every report, filled in by the homeroom teacher. Early Years has its own set. |\r
| Ready to review, Published | A teacher sets a finished report to Ready to review; the head publishes it. Only the head can change a published report. |\r
\r
### The website and outreach\r
\r
| Word | Meaning |\r
|---|---|\r
| Student Blog | Students' own writing on the website (https://pra.edu.vn/writing/), under About Us, posted as written. Called The Palm Press until 16 October 2026. |\r
| The Palm River Post | PRA's weekly newsletter, sent on Fridays at 16:30 to parents_all@ and allstaff@; an Early Years newsletter goes to parents_ey@. Written in The Current's Newsletter tab since 16 October 2026; past issues are at https://pra.edu.vn/newsletter/. |\r
| Reel | The one-line notice under the menu on every page of the website. Each notice disappears by itself on its end date. |\r
| Noticeboard | The cards under the top banner of the website's home page. They do not expire: remove them by hand when their date has passed. |\r
| Event page | A full page for one event on the website (Mid-Autumn 2026, the Quarter 1 Showcase). Every other event is a short entry on the events page. |\r
| Photo library | \`C:\\Users\\sbowe\\PRA Photos\` on the laptop: one folder per event, with the originals, the edited album and Claude's notes on each photo. See [Photos and Facebook](#/handbook/photos). |\r
| No-photo list | The office's list of children who must not appear in photos. A member of staff checks each photo against it in The Current, and only checked photos go on the website or Facebook. |\r
\r
### The Current and the database\r
\r
| Word | Meaning |\r
|---|---|\r
| The Current | PRA's admin app at https://current.pra.edu.vn: students, attendance, invoices, reports, leads, tasks, photos, the newsletter and this handbook. See [The Current, tab by tab](#/handbook/the-current). |\r
| Office account | A login with the role Super Admin, Head (labelled Head Teacher) or Admin. Teachers have the Teacher role and see less. |\r
| Supabase | The online service that holds The Current's database, its logins and its private files, on a free plan under admin@palmriveracademy.edu.vn. |\r
| Table | One list in the database, such as the students or the invoices. Every table of The Current starts with \`adm_\`. |\r
| Bucket | A private folder of files in Supabase: student photos, proof of payment, enrollment documents, event photos under review, task files. The app shows a file through a link that lasts an hour. |\r
| RLS | Row level security: the database's own rules on who may read or change each row. It is why a teacher cannot open invoices even by typing the address. |\r
| SQL update file | A file in The Current's \`supabase\` folder, named \`updates-\` with the date and the topic, that changes the database. Claude writes it; you paste it into Supabase's SQL Editor and press Run. Every file is safe to run twice. |\r
| Edge function | A small program that runs inside Supabase. The Current has one, which posts to PRA's Facebook Page and holds the Page's key. |\r
| Offline mode | The Current running without the database, with test data kept in one browser and an "Offline mode" band at the top. Seen on the live site, it means the app cannot reach the database. |\r
| Secret key | The database key that can do anything. You type it when a script asks; it is never saved in the code and never typed by Claude. |\r
| \`.env\` | The settings file beside The Current's code on the laptop: the database address, its public key, the Gmail settings. Never published. |\r
\r
### Code and hosting\r
\r
| Word | Meaning |\r
|---|---|\r
| Repo | A folder of code with its whole history: \`admin\` (The Current), \`pra-website\`, \`pra-triage\` (private) and \`pra-redirect\`, each with a copy on GitHub. See [Behind the scenes](#/handbook/behind). |\r
| GitHub | The service that keeps the code (account BowenPRA) and hosts The Current and the website. |\r
| Commit | A saved step in a repo's history, with a short message. Claude commits on your word. |\r
| Push | Sending commits to GitHub. For the website, a push is what puts a change live. |\r
| Deploy | Putting a new version of The Current live: \`npm run deploy\` builds it and publishes it, and the site shows it a minute or two later. Claude deploys without asking. |\r
| GitHub Pages | GitHub's free hosting, which serves https://current.pra.edu.vn and https://pra.edu.vn. |\r
| Cloudflare | The service that counts visits to pra.edu.vn (Web Analytics). The Current's Website page shows its numbers. |\r
| CNAME | Two things with one name: a one-line file in a repo that tells GitHub Pages which address the site answers to, and a DNS record that points one name at another. Leave both alone. |\r
| DNS | The internet's address book for a domain: where its website is and where its email goes (the MX records). The DNS of pra.edu.vn is at P.A Vietnam; that of palmriveracademy.edu.vn is at Wix. |\r
| Netlify | A hosting service used only to forward the old address palmriveracademy.edu.vn to pra.edu.vn. |\r
| Wix | Where the old website was built. It still holds the DNS of palmriveracademy.edu.vn and the domain palmriveracademy.com. |\r
| P.A Vietnam | The registrar of pra.edu.vn and palmriveracademy.edu.vn. |\r
| The website | https://pra.edu.vn, in English and in Vietnamese under /vi/, built from text files by a program called Eleventy. See [The website](#/handbook/website). |\r
\r
### Email and the triage\r
\r
| Word | Meaning |\r
|---|---|\r
| The triage | Claude sorting the admin@ inbox on weekdays: labels, reply drafts, forwards to the right person, digests, leads and tasks. See [The inbox and the triage](#/handbook/inbox). |\r
| Run, routine | A routine is a scheduled Claude job in Anthropic's cloud that runs with nobody watching; a run is one time it goes. The triage has five routines. |\r
| Digest | The 08:00 email to Yvonne, Hien and Seth: what is new and what is due for each of them, and on Mondays the older items. No news, no email. |\r
| Day recap | The 15:00 email to Seth, with the admin in copy: what came in, what was answered, what is next. Not sent when nothing changed. |\r
| Send, draft-only | The triage's two modes. In send mode the forwards and digests go out to staff; in draft-only they are saved as drafts. Replies to families are drafts in both. |\r
| Label | A Gmail tag on a thread: one Status (Needs Response, Responded, FYI, Unimportant), one person's lane, and the flags Urgent and Claude Draft. |\r
| Thread | A Gmail conversation: every message under one subject. |\r
| Gmail connector | The link through which Claude reads and writes the admin@ mailbox. It turns every web address it saves into a Google redirect, so web addresses in the triage's emails are plain text, not links. |\r
| Triage Log | The record of every run, newest at the top, kept in the triage repo. |\r
\r
### Google\r
\r
| Word | Meaning |\r
|---|---|\r
| Google Workspace | PRA's Google accounts on palmriveracademy.edu.vn (the main domain) and pra.edu.vn: staff, students, groups, shared drives. See [Google Workspace and domains](#/handbook/google). |\r
| GAM | A command-line tool for Workspace admins, on the admin's laptop, signed in as admin@. Claude uses it only through two scripts, with your yes for each change. |\r
| Org unit | A folder of Google accounts that carries settings: /Teachers, /Students/Primary, /Students/Secondary, /Students/Upper Secondary, /Parents. |\r
| Google Group | A mailing list address, such as parents_all@palmriveracademy.edu.vn. |\r
| Shared drive | A Google Drive that belongs to PRA rather than to a person: the PRA Shared Drive (assessment papers, photos by class) and Palm River Administration (enrollment forms). |\r
| Google Drive for desktop | The app that shows the shared drives as the G: drive on the laptop and syncs the export folder to Drive. |\r
\r
### Claude\r
\r
| Word | Meaning |\r
|---|---|\r
| Session | One conversation with Claude in the desktop app, opened in a folder. A big job gets a session of its own. See [Working with Claude](#/handbook/claude). |\r
| Memory | Claude's notes between sessions, one file per rule or project. Without them each session would start from nothing. |\r
| Skill | A written procedure Claude follows for one kind of job, such as claude-todos (the To-Do list) or photo-album. |\r
| Agent | A separate Claude worker that a session hands one written job. It reports back and never commits, deploys or sends. |\r
| Ask Claude | The boxes in this handbook that give the exact sentence to say to Claude. |\r
| Allowance | How much Claude work the Pro plan allows each week. When it runs out, runs are refused, never billed. |\r
`,pe=`The handbook is only useful while it is true. This chapter says what it is made of, how a chapter is changed, and when to go through it. Open it whenever something in the way PRA is run has changed, and before any handover.\r
\r
## What the handbook is made of\r
\r
- Each chapter is one text file, written in Markdown (plain text with \`##\` for headings and \`-\` for bullets), inside The Current's code at \`src/handbook/\`. The chapter list, with the order, the titles and the "Last gone through" dates, is \`src/handbook/index.js\` in the same folder.\r
- The **Handbook** page reads those files when The Current is built. Nothing about the handbook is stored in the database, so a change is a change to the code, followed by a deploy (see [Behind the scenes](#/handbook/behind)).\r
- Office accounts (Super Admin, Head Teacher, Admin) see the page under **Setup** → **Handbook**, at the foot of the menu on the left. Teachers do not see it: it covers fees and the inner workings.\r
- The handbook is written in English. The page title and buttons follow the EN/VI switch, the chapters do not.\r
\r
## Changing a chapter\r
\r
The usual way is to ask Claude. Say which chapter, what is wrong or missing, and what is true now. Claude edits the file, runs the checker, deploys The Current and tells you when the live page shows the change. This takes a few minutes.\r
\r
> **Ask Claude:** "In the handbook, open the fees chapter and change the transport rate for Da Nang to 4.2M a month from Quarter 3. Then deploy The Current."\r
\r
What Claude does, so you can follow along:\r
\r
1. Edits the chapter file in \`C:\\Users\\sbowe\\admin\\src\\handbook\\\` (on whichever laptop holds the code; see [Behind the scenes](#/handbook/behind) for where it is).\r
2. Changes that chapter's \`updated\` date in \`index.js\` to the day of the change.\r
3. Runs the checker (below). It stops a deploy that would publish a banned word, a broken link or anything that looks like a secret.\r
4. Runs \`npm run deploy\` in the \`admin\` folder. About two minutes later https://current.pra.edu.vn shows the new text. A hard refresh (Ctrl+F5) helps if the old page is still showing.\r
5. Commits the change to the code's history when you ask for a commit. Bowen's rule is that deploys happen without asking and commits wait for the word (see [Working with Claude](#/handbook/claude)).\r
\r
If you prefer to edit the text yourself, any text editor opens the \`.md\` files. Keep the shape described under "How a chapter is written" below. Then ask Claude to check and deploy.\r
\r
## How a chapter is written\r
\r
- No \`#\` title line: the title comes from the chapter list. A short opening paragraph says what the chapter covers and when to open it. Then \`##\` sections and \`###\` parts, with plain noun-phrase headings.\r
- Plain sentences, one idea each, in the second person. Say it once. No aphorisms, no "simply" or "just". <!-- allow -->\r
- A procedure is a numbered list, each step starting with the thing you click, named as the screen names it, in bold the first time.\r
- Reference data goes in a table. A warning or a rule is a quote line starting with a bold word: **Careful:**, **Rule:**.\r
- Where a task needs the computer rather than the browser, the section ends with an **Ask Claude:** quote giving the exact sentence to say.\r
- Links inside The Current look like \`[Students](#/students)\`; to another chapter \`[the fees chapter](#/handbook/fees)\`; to a section \`#/handbook/fees?s=sibling-discount\`, where the part after \`s=\` is the heading in lower case with hyphens for spaces.\r
- The same word rules as everywhere at PRA: never "school", "report card" or "grades" in English, never "trường" or "học sinh" in Vietnamese. See [Rules and wording](#/handbook/rules). <!-- allow -->\r
\r
## Adding a chapter\r
\r
1. Ask Claude to add a chapter, giving the title and what it should cover. Claude writes a new file (the next number in the folder, for example \`20-newsletter.md\`) and adds one line to the chapter list in \`index.js\` with an \`id\` for links, the file name, the title, a one-line blurb and the date.\r
2. The new chapter appears in the sidebar at the position of its line in the list. Put it where a reader would look for it, not at the end because it is new.\r
3. Link to it from the chapters that mention the same work, so it is found from more than one place.\r
\r
## The checker\r
\r
\`scripts/check-handbook.mjs\` reads every chapter and reports:\r
\r
- a chapter in the list with no file, or a file not in the list\r
- a link to a chapter or section that does not exist, or to a page The Current does not have\r
- the words the handbook never uses: "school", "report card", "grades", "trường", "học sinh" <!-- allow -->\r
- anything that looks like a key, a token, a written-out password, a long account number\r
- an em-dash, and the words "simply", "just" and "easily" <!-- allow -->\r
\r
Claude runs it before every deploy that touches the handbook. To run it by hand, in PowerShell:\r
\r
\`\`\`\r
node C:\\Users\\sbowe\\admin\\scripts\\check-handbook.mjs\r
\`\`\`\r
\r
It prints each problem with the file and line, or "Handbook OK".\r
\r
## When to go through it\r
\r
Go through the whole handbook, chapter by chapter, at these moments:\r
\r
- **At the start of each quarter** (the quarter dates are in [The year at PRA](#/handbook/the-year)). Fees, the calendar and the report period change then, and so does what the Home page shows.\r
- **After any change to The Current, the website or the triage that changes how a task is done.** A new button, a renamed tab, a new rule in the triage. The chapter that describes that task is wrong the moment the change is live. Ask Claude to update the chapter in the same session as the change; it is quicker than finding it later.\r
- **Before a handover.** Read the whole thing as the new person would, with a copy of The Current open. Every step that no longer matches the screen is a line to fix. [Start here](#/handbook/start-here) has the handover list.\r
- **After the move to a new academic year.** The fee schedule, the invoice numbering prefix, the roster and the report periods all change; so do the examples in several chapters.\r
\r
Going through a chapter means reading it against the real screen and the real files, fixing what has drifted, and then setting its "Last gone through" date even when nothing changed. A date more than a quarter old is itself a warning to the reader.\r
\r
> **Ask Claude:** "Go through the attendance chapter of the handbook against the Attendance page and the code, fix anything that has drifted, and set its date to today."\r
\r
## What never goes in\r
\r
- A password, a key, a token, a recovery code or the contents of a login file. Write where the thing is kept and who holds it. The checker catches most of these, but not all.\r
- A child's or a parent's name, address, phone number or email. The handbook travels further than the database does: it is in the code and in printed copies.\r
- A guess written as a fact. If something has not been checked, write that it has not, with the date. If it is a problem, it belongs in [Known problems and open items](#/handbook/open).\r
\r
## A printed copy\r
\r
The **Print this chapter** button prints the chapter you are reading. **The whole handbook** at the bottom of the chapter list shows every chapter in order; the print button then prints all of them, each starting on a new page, with outside links written out in full. Save as PDF from the print dialog for a copy to keep off the computer. A printed copy is only as current as its date, so write the date on it.\r
`,me=`The Lessons tab is where teachers ask for a lesson or a game for one of their classes. A lesson comes back as slides for class with a one-page plan, in the style of Bowen's Year 7 decks; a game comes back as a game for the whole class. (Older requests could also ask for a guided review, online practice or a printed worksheet; homework and online work will come back to the form later.) Teachers never use the Claude account: whoever runs PRA's Claude account works the queue and puts the links back on the request. This chapter is for teachers asking for a lesson and for the person running the queue.\r
\r
## Where it is\r
\r
- **Lessons** in the menu on the left, under Teaching, at https://current.pra.edu.vn/#/lessons.\r
- For now only Mr. Bowen and Mr. David see it (Bowen, 5 November 2026): Mr. David's Year 5 Maths is the first class to try it. Nobody else has it in the menu, on Home or in the student window, and opening the address shows only "Lessons is being tried with a few teachers first". The list is \`LESSONS_PILOT\` in \`src/lib/lessons.js\`: to open the tab to another teacher, add their login address there and deploy, then change this line.\r
- Inside the pilot, the page works as this chapter describes: teachers see their own classes, and office accounts and head teachers also see the queue.\r
- Lessons and PRA Learn are for **English, Maths, Science and Technology classes from Year 1 up** (Year 1 to Year 9 and Upper Secondary; Bowen, 6 November 2026). Every other class (Wellbeing, Movement, Cooking, Art and Craft and the rest, and all of Nursery and Kindergarten) has no class card here, is not in the request form or in Student logins, and is not listed on PRA Learn. The rule is \`isLessonClass\` in \`src/lib/lessons.js\` and \`isLearnClass\` in PRA Learn's \`src/data/subjects.js\`: change both together.\r
- A link such as \`#/lessons?request=12\` opens request 12.\r
- Built 5 November 2026. The database part is \`supabase/updates-2026-11-05-lessons.sql\`, run once by Bowen. Until it has run, the page says which file to run. The emails are a second file, \`supabase/updates-2026-11-05-lessons-mail.sql\`, run after it (see [Emails](#/handbook/lessons?s=emails)).\r
\r
## Asking for a lesson\r
\r
A teacher who has no requests yet sees two lines at the top of the tab saying how it works. On the Lessons tab each of your classes has a card: how many requests it has and where they are, the latest one, and three buttons.\r
\r
- **New request** opens the form for that class (the class is already filled in; **Change** picks another). **New request** at the top of the page opens it with a class list.\r
- **Next lesson** opens the form filled in from your last request for the class: the same book, the next section with all its pages ticked (and the other book's pages for that section too, when the last request had both), a lesson or a game as last time, and the same length. After a request with several sections of a book it follows the last of them; after a book's last section it opens on that book and asks you to pick. The card says what it will ask for ("Next lesson asks for Unit 3.6 Changes in energy · pp. 109–113"), and the form says it again at the top. Check it and send.\r
- **About this class** (the line on the card) holds what the builder should know about the class. Fill it in once; see below.\r
\r
The form is one screen (rebuilt 10 November 2026). Only the class and one thing to build from are required. Teachers can write in English or Vietnamese.\r
\r
1. **Class, then Lesson or Game.** A lesson is slides for class with a one-page plan. A game asks **Which game?**: You choose (the default: the builder picks), Jeopardy, Word Wall, Which Is…?, Around the World.\r
2. **Book pages.** Pick the book, then the unit, then the section. The list holds Workbooks and Learner's Books only: the class's own year and subject first (already picked), then the same year's other books, then the same subject in nearby years. Books with a star are the ones named in About this class. When a section is picked, its pages appear as pictures, all ticked, with the printed page number under each:\r
   - untick a page you will not use (the tick in the corner);\r
   - **One more page** at either end adds the page before or after, ticked;\r
   - click a picture to see it large, with **Page before**, **Page after** and the tick;\r
   - when the same year and subject has a Workbook and a Learner's Book with the same section (5.3 in both), a button adds the other book's pages in one click: **Add the Workbook pages for 5.3**;\r
   - a lesson takes one section (picking another section replaces it; **Add another section** adds one instead); a game can take several sections, or **The whole unit**;\r
   - the cross on a book's pages takes them off.\r
3. **No book for it?** The line under the book pages opens the other ways to say what the lesson is from: photos of the pages or your own slides (drag them in, paste a screenshot, or pick them; pictures, PDFs and Office files, 25 MB each), Drive links (one a line), or the topic in a sentence.\r
4. **What do you want?** One box for the teacher's own words, in English or Vietnamese: what the lesson should do, what the class finds hard, what to include or avoid. It replaces the key words / finds hard / ideas / avoid boxes of the first form; requests that have those still show them.\r
5. **Teaching date** (optional) and **lesson length** (game length for a game).\r
\r
**Save as draft** keeps it out of the queue. **Send** puts it in the queue. The teaching date decides where it sits in the queue, so give one when you know it. Closing the form without saving (a click beside it, Escape or the cross) asks first when something was filled in.\r
\r
### Books and pictures\r
\r
- The books are whatever scans are in the shared drive folder \`Palm River Administration Drive/ACADEMIC/CURRICULUM/Workbooks\`, named like "Year 7 Science Workbook.pdf" or "Year 7 Science Learner's Book.pdf". Their units, sections and page numbers are rows in \`adm_sources\`.\r
- A new scan appears in the form after the person running the queue runs the books script, \`C:\\Users\\sbowe\\pra-triage\\lessons\\books_sync.py\`. It also makes the page pictures.\r
- The pictures are in the private storage bucket \`adm-books\`, one JPEG about 720 px wide per PDF page, at \`<book id>/<PDF page as 4 digits>.jpg\` (for example \`wb-y7-science/0042.jpg\`). PDF page = printed page + the book's page offset. Staff see them through links that last an hour; nobody outside the staff can open them.\r
- A page with no picture yet (a book not scanned, or the bucket not made yet) shows a grey tile with its number. The form still works; nothing is wrong.\r
- Offline testing has three books with sections (Year 7 Science Workbook, a made-up Year 7 Science Learner's Book with the same section numbers, Year 5 English Workbook) and drawn stand-in pages for the two Year 7 books.\r
\r
### What is saved\r
\r
The pages are saved on the request exactly as ticked, in \`source.book_pages\`: one entry per book and section, such as \`{ "book_id": "wb-y7-science", "unit": "3", "section": "3.5", "pages": [59, 60, 61, 62] }\` (printed page numbers; a whole unit has an empty section). The first entry is also written to the single \`book_id\`, \`unit\`, \`section\` and \`pages\` fields, which are all that requests from before 10 November 2026 have. The builder's script reads every entry (since 23 December 2026). The teacher's words are \`details.instructions\`, the game \`details.game_type\`. A lesson saves \`wants\` as slides, a game as game.\r
\r
## About this class\r
\r
Filled in once per class by its teachers (or the office) and shown inside every request for that class:\r
\r
- the English level, in your words\r
- whether to add Vietnamese where it helps\r
- how many students have a device at home for online practice (all, most, some, few)\r
- the name to use in examples, for example "Mr. David"\r
- the books the class uses (they get a star in the book list)\r
- notes: routines, what works, what they enjoy\r
\r
## What comes back\r
\r
When the lesson is ready the request shows big buttons, one for each part: **Open slides**, **Print plan**, **Try the review**, **Practice**, **Worksheet**, **Game**, with a note from the builder when there is one. The review and the practice are on the students' site, PRA Learn (learn.pra.edu.vn, being set up). Once students start them, the request also shows how the class is getting on: see [Student logins and results](#/handbook/lessons?s=student-logins-and-results).\r
\r
Open each part and look through it, then:\r
\r
- **Approve** when it is right. The request is done and the links stay on it.\r
- **Ask for changes**, and say what should change. It goes back to the builder.\r
\r
Messages on a request (comments, a question from the builder, your answer) are in the thread at the bottom of the request window.\r
\r
## Publishing to PRA Learn\r
\r
The guided review and the practice are put on PRA Learn by the builder, as part of building the pack. They go there closed: students cannot see them yet. The teacher checks them from the buttons on the request (**Try the review**, **Practice**), then opens the lesson for the class on PRA Learn, from the class page (**Class page on PRA Learn** on the request). Until then the request says "Not open to the class yet". Students sign in with the logins below.\r
\r
## Emails\r
\r
The Current emails people when a request needs them, through the same outbox as the other emails from admin@ (Office > Emails shows them). Each email is in English, then Vietnamese, and links straight to the request.\r
\r
- **To the teacher** when the request is **Ready to check** (with a link for each part and the builder's note), and when the builder asks a **question** (with the question).\r
- **To the person running the queue** when a teacher **sends** a request (also a draft or a cancelled one sent again; sending the same one again within 30 minutes does not send a second email), and when a teacher **asks for changes** (with what they wrote).\r
- Nothing is emailed for Building, Done, Cancelled, a comment or an answer to a question.\r
- The queue address is a setting, the \`lessons\` row of the email settings: \`{ "on": true, "to": "admin@pra.edu.vn", "teacher_on": true, "office_on": true }\`. \`to\` is the address, \`teacher_on\` / \`office_on\` switch one side off, \`on: false\` stops them all. There is no box for it on the Emails page yet; Bowen changes it in Supabase (Table Editor, \`adm_mail_templates\`).\r
- An email problem never stops a request from saving.\r
- Database part: \`supabase/updates-2026-11-05-lessons-mail.sql\`, run once after the lessons file. It tests itself and undoes the test.\r
\r
## Student logins and results\r
\r
Students do the guided review and the practice on PRA Learn, learn.pra.edu.vn. Each student signs in the way they did on the old Dashboard: their nickname and a 3-digit secret code, which is their student number (S0024 signs in with 024). Their teacher prints both on a login card. The Lessons tab is where logins are made and where a request shows how the class did.\r
\r
### Who can do it\r
\r
- Office accounts, Seth and Bowen: every class.\r
- A teacher: the classes on their Teachers row, and the students of those year groups.\r
- The database and the function that makes logins check this again, so a page that shows a button to the wrong person still gets nothing.\r
\r
### Making logins and printing the cards\r
\r
- **Student logins** at the top of the Lessons tab opens the window for a class (pick it in the list). The same button is on each class card. For one student, the student window (Students, then the student) has a **PRA Learn login** line.\r
- A login belongs to the student, not the class: one login works in every class of their year group. Enrolled and Pending (trial) students can have one; Past students are not listed.\r
- **Make logins for the 3 without one** (or **Make logins for all 12** the first time) makes the missing ones. **Make login** on a row makes one. Nursery and Kindergarten students are not offered a login. Anyone whose login could not be made is listed above the table with the reason.\r
- The login name is the student's nickname in The Current, without accents, spaces or capitals: Goku signs in as \`goku\`, and a child can type it with or without accents. With no nickname, the first name is used. The secret code is the student number with the S and the extra zeros taken off, kept to 3 digits: S0006 is \`006\`, S0140 is \`140\`.\r
- Two students whose nicknames come out the same cannot both have it. The second is listed under the button with what to do: give one of them a different nickname (Students, then the student), then make the login again. A student with no nickname, first name or student number is listed the same way.\r
- Straight after logins are made, a yellow box shows the cards: press **Print 12 cards**. A lost card can be printed again at any time with **Reset code**, because the code never changes.\r
- One A4 page holds up to 24 cards; a smaller class gets bigger cards, and more than 24 print on more pages. Each card has the child's name, the login name, the secret code, the address learn.pra.edu.vn and two short instructions in English and Vietnamese. Cut along the dashed lines and keep the cards in class.\r
- The code is not a real secret: it is the student number, which is on invoices and is part of the student's Google address. Anyone who knows a child's nickname and number can sign in as them. Bowen chose this on 6 November 2026 so logins match the old Dashboard; a student login only reaches that student's own lessons and results.\r
\r
### A lost card, a forgotten code, a student who leaves\r
\r
- **Reset code** sets the secret code back to the student number, signs the student out of every device, and shows the card to print again. Use it for a lost card, or when something is wrong with a login.\r
- If a nickname changes in The Current, the login keeps the old name. To move it to the new one, ask Claude.\r
- **Disable** signs the student out and stops the login from working; their work on PRA Learn is kept. **Enable** undoes it. Disable a login when a student leaves or a card has gone to someone it should not have.\r
- The list also shows when each student last signed in, which is the quickest way to see who has not tried yet.\r
\r
### Results on a request\r
\r
When a request's review or practice is on PRA Learn, the request window shows **Students on PRA Learn** under the lesson's buttons:\r
\r
- for the guided review and for the practice, how many students are done, started and not started, with a bar;\r
- the average score of each student's first finished try;\r
- the questions most often wrong the first time (up to five), in the words of the question;\r
- how many students cannot sign in yet (no login, or a disabled one);\r
- **Class page on PRA Learn**, which opens the class's page there with each student's results.\r
\r
Until the teacher opens the lesson for the class on PRA Learn, it says "Not open to the class yet". Teachers see the results of their own classes; office accounts, Seth and Bowen see all of them.\r
\r
### Before it works\r
\r
PRA Learn's database part (\`C:\\Users\\sbowe\\learn\\supabase\\learn-schema.sql\`) was run on 6 November 2026, and the \`learn-accounts\` function that makes the logins was deployed the same day (its README is in \`C:\\Users\\sbowe\\learn\\supabase\\functions\\learn-accounts\\\`). Three things have to stay true for logins to work:\r
\r
- The function's **Verify JWT** switch (Supabase > Edge Functions > learn-accounts > Settings) is off. The function checks every caller itself; with the switch on, Supabase refuses every teacher.\r
- learn.pra.edu.vn has its DNS record at P.A Vietnam: a \`learn\` CNAME pointing to \`bowenpra.github.io.\`, like \`current\`.\r
- The site is on GitHub Pages (repo BowenPRA/learn, custom domain learn.pra.edu.vn). To put out a new version, run \`npm run deploy\` in \`C:\\Users\\sbowe\\learn\`; it refuses to build without the \`.env\` file, so the site never falls back to its demo.\r
\r
If the Student logins window says logins cannot be made, check these first. In offline testing the logins and the results are made up, so all of it can be tried there.\r
\r
## The statuses\r
\r
Each status has its own colour, on the pill, the row's left edge and the buttons.\r
\r
| Status | What it means |\r
|---|---|\r
| **Draft** | Saved but not sent, so not in the queue. It is under **My requests** for the person who made it, and in the **Drafts** tab for the office and head teachers. Other teachers cannot see it. |\r
| **Sent** | In the queue, not started. You can still change or cancel it. If someone starts on it while you are changing it, your change is saved and the page asks you to write a message. |\r
| **Building** | The lesson is being made. |\r
| **Question for you** | The builder asked something. Your answer sends the request back to them. The office sees this as "Waiting on the teacher". |\r
| **Ready to check** | Built. Look through it, then approve it or ask for changes. |\r
| **Changes asked** | Your changes are with the builder. |\r
| **Done** | Approved. |\r
| **Cancelled** | Withdrawn. It can be sent again. |\r
\r
- A teacher can cancel a request while it is Sent, and delete one they added while it is a Draft or Sent. Seth and Bowen can delete any.\r
- A teacher cannot mark their own request Building or Ready, fill in the links, claim it or hand it to another teacher. The database refuses it, not only the page.\r
- A Draft or Cancelled request can only be sent once it has something to build from: book pages, a file, a link or a topic.\r
- Nobody outside the staff sees a request, even when their address is on it: a student login (PRA Learn), a mistyped address or a teacher who has left gets nothing.\r
\r
## The office's view\r
\r
Office accounts and head teachers open on the **Queue**, with tabs **To build** (sent and changes asked), **Building**, **Questions**, **Ready to check**, **Done** and **Drafts** (saved but not sent, by anyone), sorted by teaching date and then number. Cancelled requests have no tab. Those with classes of their own switch to **My classes** with the button above the list.\r
\r
In a request window the office can set any status, **Fill in the links** by hand (when a lesson was made outside the script) and **Ask the teacher a question**, which sets Question for you.\r
\r
## Running the queue\r
\r
Whoever runs PRA's Claude account works the requests in a Claude session. The \`teacher-lessons\` skill holds the steps; the script that reads and updates the requests is:\r
\r
\`\`\`\r
python C:\\Users\\sbowe\\pra-triage\\the_current_lessons.py list\r
\`\`\`\r
\r
It signs in with the triage login, like \`the_current_todos.py\`, and can read requests, profiles, files and the book catalogue, claim a request, ask a question, add a note, mark it ready with the links, and add books to the catalogue. It cannot delete anything, and it cannot change what the teacher asked for: the database lets the triage login change only the status, the links and who is building it.\r
\r
> **Ask Claude:** "Work the lesson requests."\r
\r
> **Ask Claude:** "Build lesson request 12."\r
\r
- Claude reads the requests in teaching-date order, asks the teacher (through the request) when something it needs is missing, builds the pack, and sets Ready to check with the links. The teacher approves it; Claude never sets Done.\r
- The book catalogue (Workbooks and Learner's Books) comes from the shared drive's ACADEMIC/CURRICULUM/Workbooks folder; see [Books and pictures](#/handbook/lessons?s=books-and-pictures). A request can name pages from more than one book and section (\`source.book_pages\`); the builder's script shows each section with its book and pages, and what is built covers all of them. The lesson folder is named after the first.\r
- Teachers get an email when their lesson is ready and when Claude asks them something, and the queue address gets one when a request comes in or changes are asked ([Emails](#/handbook/lessons?s=emails)). Until the emails file has run, tell teachers to look at the Lessons tab.\r
`;function he(){return{async:!1,breaks:!1,extensions:null,gfm:!0,hooks:null,pedantic:!1,renderer:null,silent:!1,tokenizer:null,walkTokens:null}}var x=he();function ge(e){x=e}var S={exec:()=>null};function C(e){let t=[];return n=>{let r=Math.max(0,Math.min(3,n-1)),i=t[r];return i||(i=e(r),t[r]=i),i}}function w(e,t=``){let n=typeof e==`string`?e:e.source,r={replace:(e,t)=>{let i=typeof t==`string`?t:t.source;return i=i.replace(T.caret,`$1`),n=n.replace(e,i),r},getRegex:()=>new RegExp(n,t)};return r}var _e=((e=``)=>{try{return!!RegExp(`(?<=1)(?<!1)`+e)}catch{return!1}})(),T={codeRemoveIndent:/^(?: {0,3}\t| {1,4})/gm,outputLinkReplace:/\\([\[\]])/g,indentCodeCompensation:/^(\s+)(?:```)/,beginningSpace:/^\s+/,endingHash:/#$/,startingSpaceChar:/^ /,endingSpaceChar:/ $/,endingSpaceTabChar:/[ \t]$/,nonSpaceChar:/[^ ]/,newLineCharGlobal:/\n/g,tabCharGlobal:/\t/g,leadingSpaceTab:/^[ \t]+/,multipleSpaceGlobal:/\s+/g,blankLine:/^[ \t]*$/,doubleBlankLine:/\n[ \t]*\n[ \t]*$/,blockquoteStart:/^ {0,3}>/,blockquoteSetextReplace:/\n {0,3}((?:=+|-+) *)(?=\n|$)/g,blockquoteSetextReplace2:/^ {0,3}>[ \t]?/gm,listReplaceNesting:/^ {1,4}(?=( {4})*[^ ])/g,listIsTask:/^\[[ xX]\] +\S/,listReplaceTask:/^\[[ xX]\] +/,listTaskCheckbox:/\[[ xX]\]/,anyLine:/\n.*\n/,hrefBrackets:/^<(.*)>$/,tableDelimiter:/[:|]/,tableAlignChars:/^\||\| *$/g,tableRowBlankLine:/\n[ \t]*$/,tableAlignRight:/^ *-+: *$/,tableAlignCenter:/^ *:-+: *$/,tableAlignLeft:/^ *:-+ *$/,startATag:/^<a /i,endATag:/^<\/a>/i,startPreScriptTag:/^<(pre|code|kbd|script)(\s|>)/i,endPreScriptTag:/^<\/(pre|code|kbd|script)(\s|>)/i,startAngleBracket:/^</,endAngleBracket:/>$/,pedanticHrefTitle:/^([^'"]*[^\s])\s+(['"])(.*)\2/,unicodeAlphaNumeric:/[\p{L}\p{N}]/u,numericCharacterReference:/&#(?:(\d{1,7})|[Xx]([A-Fa-f0-9]{1,6}));/,numericCharacterReferenceOrAmpersand:/&#(?:(\d{1,7})|[Xx]([A-Fa-f0-9]{1,6}));|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/g,escapeTest:/[&<>"']/,escapeReplace:/[&<>"']/g,escapeTestNoEncode:/[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/,escapeReplaceNoEncode:/[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/g,caret:/(^|[^\[])\^/g,percentDecode:/%25/g,findPipe:/\|/g,splitPipe:/ \|/,slashPipe:/\\\|/g,carriageReturn:/\r\n|\r/g,spaceLine:/^ +$/gm,notSpaceStart:/^\S*/,endingNewline:/\n$/,listItemRegex:e=>RegExp(`^( {0,3}${e})((?:[	 ][^\\n]*)?(?:\\n|$))`),nextBulletRegex:C(e=>RegExp(`^ {0,${e}}(?:[*+-]|\\d{1,9}[.)])((?:[ 	][^\\n]*)?(?:\\n|$))`)),hrRegex:C(e=>RegExp(`^ {0,${e}}((?:-[ 	]*){3,}|(?:_[ 	]*){3,}|(?:\\*[ 	]*){3,})(?:\\n+|$)`)),fencesBeginRegex:C(e=>RegExp(`^ {0,${e}}(?:\`\`\`|~~~)`)),headingBeginRegex:C(e=>RegExp(`^ {0,${e}}#`)),htmlBeginRegex:C(e=>RegExp(`^ {0,${e}}(?:</?(?:${A})(?: +|$|/?>)|<(?:(?:script|pre|style|textarea)(?:[\\s>]|$)|!--)|<\\?|<![A-Za-z]|<!\\[CDATA\\[)`,`i`)),blockquoteBeginRegex:C(e=>RegExp(`^ {0,${e}}>`))},ve=/^(?:[ \t]*(?:\n|$))+/,ye=/^((?: {4}| {0,3}\t)[^\n]+(?:\n(?:[ \t]*(?:\n|$))*)?)+/,be=/^ {0,3}(`{3,}(?=[^`\n]*(?:\n|$))|~{3,})([^\n]*)(?:\n|$)(?:|([\s\S]*?)(?:\n|$))(?: {0,3}\1[~`]* *(?=\n|$)|$)/,E=/^ {0,3}((?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/,xe=/^ {0,3}(#{1,6})(?=\s|$)(.*)(?:\n+|$)/,D=/ {0,3}(?:[*+-]|\d{1,9}[.)])/,Se=/^(?!bull |blockCode|fences|blockquote|heading|html|table)((?:.|\n(?!\s*?\n|bull |fences|blockquote|heading|hr|html|table))+?)\n {0,3}(=+|-+) *(?:\n+|$)/,Ce=w(Se).replace(/bull/g,D).replace(/blockCode/g,/(?: {4}| {0,3}\t)/).replace(/fences/g,/ {0,3}(?:`{3,}|~{3,})/).replace(/blockquote/g,/ {0,3}>/).replace(/heading/g,/ {0,3}#{1,6}(?:\s|$)/).replace(/hr/g,/ {0,3}(?:(?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/).replace(/html/g,/ {0,3}<[^\n>]+>\n/).replace(/\|table/g,``).getRegex(),we=w(Se).replace(/bull/g,D).replace(/blockCode/g,/(?: {4}| {0,3}\t)/).replace(/fences/g,/ {0,3}(?:`{3,}|~{3,})/).replace(/blockquote/g,/ {0,3}>/).replace(/heading/g,/ {0,3}#{1,6}(?:\s|$)/).replace(/hr/g,/ {0,3}(?:(?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/).replace(/html/g,/ {0,3}<[^\n>]+>\n/).replace(/table/g,/ {0,3}\|?(?:[:\- ]*\|)+[\:\- ]*\n/).getRegex(),O=/^([^\n]+(?:\n(?!hr|heading|lheading|blockquote|fences|list|html|table|[ \t]+\n)[^\n]+)*)/,Te=/^[^\n]+/,k=/(?!\s*\])(?:\\[\s\S]|[^\[\]\\])+/,Ee=w(/^ {0,3}\[(label)\]: *(?:\n[ \t]*)?([^<\s][^\s]*|<.*?>)(?:(?: +(?:\n[ \t]*)?| *\n[ \t]*)(title))? *(?:\n+|$)/).replace(`label`,k).replace(`title`,/(?:"(?:\\"?|[^"\\])*"|'[^'\n]*(?:\n[^'\n]+)*\n?'|\([^()]*\))/).getRegex(),De=w(/^(bull)([ \t][^\n]*?)?(?:\n|$)/).replace(/bull/g,D).getRegex(),A=`address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|meta|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul`,j=/<!--(?:-?>|[\s\S]*?(?:-->|$))/,Oe=w(`^ {0,3}(?:<(script|pre|style|textarea)[\\s>][\\s\\S]*?(?:</\\1>[^\\n]*\\n*|$)|comment[^\\n]*(\\n+|$)|<\\?[\\s\\S]*?(?:\\?>[^\\n]*\\n*|$)|<![A-Z][\\s\\S]*?(?:>[^\\n]*\\n*|$)|<!\\[CDATA\\[[\\s\\S]*?(?:\\]\\]>[^\\n]*\\n*|$)|</?(tag)(?: +|\\n|/?>)[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|<(?!(?:script|pre|style|textarea)(?![a-z0-9-]))([a-z][a-z0-9-]*)(?:attribute)*? */?>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|</[a-z][a-z0-9-]*\\s*>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$))`,`i`).replace(`comment`,j).replace(`tag`,A).replace(`attribute`,/ +[a-zA-Z:_][\w.:-]*(?: *= *"[^"\n]*"| *= *'[^'\n]*'| *= *[^\s"'=<>`]+)?/).getRegex(),ke=e=>w(O).replace(`hr`,E).replace(`heading`,` {0,3}#{1,6}(?:\\s|$)`).replace(`|lheading`,``).replace(`|table`,``).replace(`blockquote`,` {0,3}>`).replace(`fences`," {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace(`list`,e).replace(`html`,` {0,3}(?:</?(?:tag)(?: +|\\n|/?>)|<(?:(?:script|pre|style|textarea)(?:[\\s>]|$)|!--)|<\\?|<![A-Za-z]|<!\\[CDATA\\[)`).replace(`tag`,A).getRegex(),Ae=ke(/ {0,3}(?:[*+-]|1[.)])[ \t]+[^ \t\n]/),je=ke(/ {0,3}(?:[*+-]|\d{1,9}[.)])(?:[ \t]|\n|$)/),M={blockquote:w(/^( {0,3}> ?(paragraph|[^\n]*)(?:\n|$))+/).replace(`paragraph`,je).getRegex(),code:ye,def:Ee,fences:be,heading:xe,hr:E,html:Oe,lheading:Ce,list:De,newline:ve,paragraph:Ae,table:S,text:Te},Me=w(`^ *([^\\n ].*)\\n {0,3}((?:\\| *)?:?-+:? *(?:\\| *:?-+:? *)*(?:\\| *)?)(?:\\n((?:(?! *\\n|hr|heading|blockquote|code|fences|list|html).*(?:\\n|$))*)\\n*|$)`).replace(`hr`,E).replace(`heading`,` {0,3}#{1,6}(?:\\s|$)`).replace(`blockquote`,` {0,3}>`).replace(`code`,`(?: {4}| {0,3}	)[^\\n]`).replace(`fences`," {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace(`list`,` {0,3}(?:[*+-]|1[.)])[ \\t]`).replace(`html`,` {0,3}(?:</?(?:tag)(?: +|\\n|/?>)|<(?:(?:script|pre|style|textarea)(?:[\\s>]|$)|!--)|<\\?|<![A-Za-z]|<!\\[CDATA\\[)`).replace(`tag`,A).getRegex(),Ne={...M,lheading:we,table:Me,paragraph:w(O).replace(`hr`,E).replace(`heading`,` {0,3}#{1,6}(?:\\s|$)`).replace(`|lheading`,``).replace(`table`,Me).replace(`blockquote`,` {0,3}>`).replace(`fences`," {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace(`list`,` {0,3}(?:[*+-]|1[.)])[ \\t]+[^ \\t\\n]`).replace(`html`,` {0,3}(?:</?(?:tag)(?: +|\\n|/?>)|<(?:(?:script|pre|style|textarea)(?:[\\s>]|$)|!--)|<\\?|<![A-Za-z]|<!\\[CDATA\\[)`).replace(`tag`,A).getRegex()},Pe={...M,html:w(`^ *(?:comment *(?:\\n|\\s*$)|<(tag)[\\s\\S]+?</\\1> *(?:\\n{2,}|\\s*$)|<tag(?:"[^"]*"|'[^']*'|\\s[^'"/>\\s]*)*?/?> *(?:\\n{2,}|\\s*$))`).replace(`comment`,j).replace(/tag/g,`(?!(?:a|em|strong|small|s|cite|q|dfn|abbr|data|time|code|var|samp|kbd|sub|sup|i|b|u|mark|ruby|rt|rp|bdi|bdo|span|br|wbr|ins|del|img)\\b)\\w+(?!:|[^\\w\\s@]*@)\\b`).getRegex(),def:/^ *\[([^\]]+)\]: *<?([^\s>]+)>?(?: +(["(][^\n]+[")]))? *(?:\n+|$)/,heading:/^(#{1,6})(.*)(?:\n+|$)/,fences:S,lheading:/^(.+?)\n {0,3}(=+|-+) *(?:\n+|$)/,paragraph:w(O).replace(`hr`,E).replace(`heading`,` *#{1,6} *[^
]`).replace(`lheading`,Ce).replace(`|table`,``).replace(`blockquote`,` {0,3}>`).replace(`|fences`,``).replace(`|list`,``).replace(`|html`,``).replace(`|tag`,``).getRegex()},Fe=/^\\([!"#$%&'()*+,\-./:;<=>?@\[\]\\^_`{|}~])/,Ie=/^(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/,Le=/^( {2,}|\\)\n(?!\s*$)[ \t]*/,Re=/^(`+|[^`])(?:(?= {2,}\n)|[\s\S]*?(?:(?=[\\<!\[`*_]|\b_|$)|[^ ](?= {2,}\n)))/,N=/[\p{P}\p{S}]/u,P=/[\s\p{P}\p{S}]/u,F=/[^\s\p{P}\p{S}]/u,ze=w(/^((?![*_])punctSpace)/,`u`).replace(/punctSpace/g,P).getRegex(),Be=/[\p{Pi}\p{Ps}"']/u,Ve=/(?!~)[\p{P}\p{S}]/u,He=/(?!~)[\s\p{P}\p{S}]/u,Ue=/(?:[^\s\p{P}\p{S}]|~)/u,We=w(/link|precode-code|html/,`g`).replace(`link`,/\[(?:[^\[\]`]|(?<a>`+)[^`]+\k<a>(?!`))*?\]\((?:\\[\s\S]|[^\\\(\)]|\((?:\\[\s\S]|[^\\\(\)])*\))*\)/).replace(`precode-`,_e?"(?<!`)()":"(^^|[^`])").replace(`code`,/(?<b>`+)[^`]+\k<b>(?!`)/).replace(`html`,/<(?! )[^<>]*?>/).getRegex(),Ge=/^(?:\*+(?:((?!\*)punct)|([^\s*]))?)|^_+(?:((?!_)punct)|([^\s_]))?/,Ke=w(Ge,`u`).replace(/punct/g,N).getRegex(),qe=w(Ge,`u`).replace(/punct/g,Ve).getRegex(),Je=w(/^(?:\*+(?:((?!\*)(?!openQuote)punct)|([^\s*]))?)|^_+(?:((?!_)(?!openQuote)punct)|([^\s_]))?/,`u`).replace(/openQuote/g,Be).replace(/punct/g,N).getRegex(),Ye=`^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)|[^*]+(?=[^*])|(?!\\*)punct(\\*+)(?=[\\s]|$)|notPunctSpace(\\*+)(?!\\*)(?=punctSpace|$)|(?!\\*)punctSpace(\\*+)(?=notPunctSpace)|[\\s](\\*+)(?!\\*)(?=punct)|(?!\\*)punct(\\*+)(?!\\*)(?=punct)|notPunctSpace(\\*+)(?=notPunctSpace)`,Xe=w(Ye,`gu`).replace(/notPunctSpace/g,F).replace(/punctSpace/g,P).replace(/punct/g,N).getRegex(),Ze=w(Ye,`gu`).replace(/notPunctSpace/g,Ue).replace(/punctSpace/g,He).replace(/punct/g,Ve).getRegex(),Qe=w(`^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)|[^*]+(?=[^*])|(?!\\*)punct(\\*+)(?=[\\s]|$)|notPunctSpace(\\*+)(?!\\*)(?=punctSpace|$)|(?!\\*)[\\s](\\*+)(?=notPunctSpace)|[\\s](\\*+)(?!\\*)(?=punct)|(?!\\*)punct(\\*+)(?!\\*)(?=punct)|(?:(?!\\*)punct|notPunctSpace)(\\*+)(?!\\*)(?=notPunctSpace)`,`gu`).replace(/notPunctSpace/g,F).replace(/punctSpace/g,P).replace(/punct/g,N).getRegex(),$e=w(`^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)|[^_]+(?=[^_])|(?!_)punct(_+)(?=[\\s]|$)|notPunctSpace(_+)(?!_)(?=punctSpace|$)|(?!_)punctSpace(_+)(?=notPunctSpace)|[\\s](_+)(?!_)(?=punct)|(?!_)punct(_+)(?!_)(?=punct)`,`gu`).replace(/notPunctSpace/g,F).replace(/punctSpace/g,P).replace(/punct/g,N).getRegex(),et=w(`^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)|[^_]+(?=[^_])|(?!_)punct(_+)(?=[\\s]|$)|notPunctSpace(_+)(?!_)(?=punctSpace|$)|(?!_)[\\s](_+)(?=notPunctSpace)|[\\s](_+)(?!_)(?=punct)|(?!_)punct(_+)(?!_)(?=punct)|(?:(?!_)punct|notPunctSpace)(_+)(?!_)(?=notPunctSpace)`,`gu`).replace(/notPunctSpace/g,F).replace(/punctSpace/g,P).replace(/punct/g,N).getRegex(),tt=w(/^~~?(?:((?!~)punct)|[^\s~])/,`u`).replace(/punct/g,N).getRegex(),nt=w(`^[^~]+(?=[^~])|(?!~)punct(~~?)(?=[\\s]|$)|notPunctSpace(~~?)(?!~)(?=punctSpace|$)|(?!~)punctSpace(~~?)(?=notPunctSpace)|[\\s](~~?)(?!~)(?=punct)|(?!~)punct(~~?)(?!~)(?=punct)|notPunctSpace(~~?)(?=notPunctSpace)`,`gu`).replace(/notPunctSpace/g,F).replace(/punctSpace/g,P).replace(/punct/g,N).getRegex(),rt=w(/\\(punct)/,`gu`).replace(/punct/g,N).getRegex(),it=w(/(`+)(?:[^`]|[^`][\s\S]*?[^`])\1(?!`)|`+|\\(punct)/,`gu`).replace(/punct/g,N).getRegex(),at=w(/^<(scheme:[^\s\x00-\x1f<>]*|email)>/).replace(`scheme`,/[a-zA-Z][a-zA-Z0-9+.-]{1,31}/).replace(`email`,/[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+(@)[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+(?![-_])/).getRegex(),ot=w(j).replace(`(?:-->|$)`,`-->`).getRegex(),st=w(`^comment|^</[a-zA-Z][a-zA-Z0-9-]*\\s*>|^<[a-zA-Z][a-zA-Z0-9-]*(?:attribute)*?\\s*/?>|^<\\?[\\s\\S]*?\\?>|^<![a-zA-Z]+\\s[\\s\\S]*?>|^<!\\[CDATA\\[[\\s\\S]*?\\]\\]>`).replace(`comment`,ot).replace(`attribute`,/\s+[a-zA-Z:_][\w.:-]*(?:\s*=\s*"[^"]*"|\s*=\s*'[^']*'|\s*=\s*[^\s"'=<>`]+)?/).getRegex(),ct=/\[(?:\\[\s\S]|[^\[\]\\])*\]/,I=w(/(?:\[(?:brackets|\\[\s\S]|[^\[\]\\])*\]|\\[\s\S]|`+(?!`)[^`]*?`+(?!`)|``+(?=\])|[^\[\]\\`])*?/).replace(`brackets`,ct).getRegex(),lt=w(/^!?\[(label)\]\([ \t\n]*(href)(?:(?:[ \t]+(?:\n[ \t]*)?|\n[ \t]*)(title))?[ \t\n]*\)/).replace(`label`,I).replace(`href`,/<(?:\\.|[^\n<>\\])+>|[^ \t\n\x00-\x1f]+|(?=\))/).replace(`title`,/"(?:\\"?|[^"\\])*"|'(?:\\'?|[^'\\])*'|\((?:\\\)?|[^)\\])*\)/).getRegex(),ut=w(/^!?\[(label)\]\[(ref)\]/).replace(`label`,I).replace(`ref`,k).getRegex(),dt=w(/^!?\[(ref)\](?:\[\])?/).replace(`ref`,k).getRegex(),ft=/(?!\s*\])(?:\\[\s\S]|[^\[\]\\]){1,999}/,pt=w(/(?:[^\[\]\\`]*(?:\[(?:brackets|\\[\s\S]|[^\[\]\\])*\]|\\[\s\S]|`+(?!`)[^`]*?`+(?!`)|``+(?=\]))){0,999}?[^\[\]\\`]*?/).replace(`brackets`,ct).getRegex(),mt=w(`reflink|nolink(?!\\()`,`g`).replace(`reflink`,w(/^!?\[(label)\]\[(ref)\]/).replace(`label`,pt).replace(`ref`,ft).getRegex()).replace(`nolink`,w(/^!?\[(ref)\](?:\[\])?/).replace(`ref`,ft).getRegex()).getRegex(),ht=/[hH][tT][tT][pP][sS]?|[fF][tT][pP]/,gt=w(/(?:mailto:email|xmpp:email(?:\/[A-Za-z0-9@.]+)?)/).replace(/email/g,/[A-Za-z0-9._+-]+@[a-zA-Z0-9-_]+(?:\.[a-zA-Z0-9-_]*[a-zA-Z0-9])+(?![\w-])/).getRegex(),_t={_backpedal:S,anyPunctuation:rt,anyPunctuationOutsideCode:it,autolink:at,blockSkip:We,br:Le,code:Ie,del:S,delLDelim:S,delRDelim:S,emStrongLDelim:Ke,emStrongRDelimAst:Xe,emStrongRDelimUnd:$e,escape:Fe,link:lt,nolink:dt,punctuation:ze,reflink:ut,reflinkSearch:mt,tag:st,text:Re,url:S},vt={..._t,emStrongLDelim:Je,emStrongRDelimAst:Qe,emStrongRDelimUnd:et,link:w(/^!?\[(label)\]\((.*?)\)/).replace(`label`,I).getRegex(),reflink:w(/^!?\[(label)\]\s*\[([^\]]*)\]/).replace(`label`,I).getRegex()},yt={..._t,emStrongRDelimAst:Ze,emStrongLDelim:qe,delLDelim:tt,delRDelim:nt,url:w(/^emailProtocol|^((?:protocol):\/\/|www\.)(?:[a-zA-Z0-9\-]+\.?)+[^\s<]*|^email/).replace(`emailProtocol`,gt).replace(`protocol`,ht).replace(`email`,/[A-Za-z0-9._+-]+(@)[a-zA-Z0-9-_]+(?:\.[a-zA-Z0-9-_]*[a-zA-Z0-9])+(?![\w-])/).getRegex(),_backpedal:/(?:[^?!.,:;*_'"~()&]+|\([^)]*\)|&(?![a-zA-Z0-9]+;$)|[?!.,:;*_'"~)]+(?!$))+/,del:/^(~~?)(?=[^\s~])((?:\\[\s\S]|[^\\])*?(?:\\[\s\S]|[^\s~\\]))\1(?=[^~]|$)/,text:w(/^(?:[^a-zA-Z0-9](?=emailProtocol)|(`+|~+|[^`~])(?:(?=[`~])|(?= {2,}\n)|(?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@)|[\s\S]*?(?:(?=[\\<!\[`*~_]|\b_|protocol:\/\/|www\.|$)|[^ ](?= {2,}\n)|[^a-zA-Z0-9](?=emailProtocol)|[^a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-](?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@))))/).replace(`protocol`,ht).replace(/emailProtocol/g,/(?:mailto|xmpp):/).getRegex()},bt={...yt,br:w(Le).replace(`{2,}`,`*`).getRegex(),text:w(yt.text).replace(`\\b_`,`\\b_| {2,}\\n`).replace(/\{2,\}/g,`*`).getRegex()},L={normal:M,gfm:Ne,pedantic:Pe},R={normal:_t,gfm:yt,breaks:bt,pedantic:vt},xt={"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`,"'":`&#39;`},St=e=>xt[e];function z(e,t){if(t){if(T.escapeTest.test(e))return e.replace(T.escapeReplace,St)}else if(T.escapeTestNoEncode.test(e))return e.replace(T.escapeReplaceNoEncode,St);return e}function Ct(e){return T.numericCharacterReference.test(e)?e.replace(T.numericCharacterReferenceOrAmpersand,(e,t,n)=>{if(t===void 0&&n===void 0)return`&amp;`;let r=t===void 0?Number.parseInt(n,16):Number.parseInt(t,10);return r===0||r>1114111||r>=55296&&r<=57343?`�`:r===38?`&amp;`:String.fromCodePoint(r)}):e}function wt(e){try{e=encodeURI(e).replace(T.percentDecode,`%`)}catch{return null}return e}function Tt(e,t){let n=e.replace(T.findPipe,(e,t,n)=>{let r=!1,i=t;for(;--i>=0&&n[i]===`\\`;)r=!r;return r?`|`:` |`}).split(T.splitPipe),r=0;if(n[0].trim()||n.shift(),n.length>0&&!n.at(-1)?.trim()&&n.pop(),t){if(n.length>t)n.splice(t);else for(;n.length<t;)n.push(``)}for(;r<n.length;r++)n[r]=n[r].trim().replace(T.slashPipe,`|`);return n}function B(e,t,n){let r=e.length;if(r===0)return``;let i=0;for(;i<r;){let a=e.charAt(r-i-1);if(a===t&&!n)i++;else if(a!==t&&n)i++;else break}return e.slice(0,r-i)}function Et(e){let t=e.split(`
`),n=t.length-1;for(;n>=0&&T.blankLine.test(t[n]);)n--;return t.length-n<=2?e:t.slice(0,n+1).join(`
`)}function V(e){return e.trim().toLowerCase().toUpperCase().toLowerCase()}function Dt(e,t){if(e.indexOf(t[0])===-1&&e.indexOf(t[1])===-1)return-1;let n=0;for(let r=0;r<e.length;r++)if(e[r]===`\\`)r++;else if(e[r]===t[0])n++;else if(e[r]===t[1]&&(n--,n<0))return r;return n>0?-2:-1}function Ot(e,t=0){let n=t,r=``;for(let t of e)if(t===`	`){let e=4-n%4;r+=` `.repeat(e),n+=e}else r+=t,n++;return r}function kt(e,t,n,r,i){let a=t.href,o=t.title||null,s=e[1].replace(i.other.outputLinkReplace,`$1`),c=e[0].charAt(0)===`!`,l=r.state.inLink,u=r.state.linkEmitted,d=r.state.inRawBlock;r.state.inLink=!0,r.state.linkEmitted=!1;let f=r.inlineTokens(s),p=r.state.linkEmitted;if(r.state.linkEmitted=u,r.state.inLink=l,!c){if(p){r.state.inRawBlock=d;return}r.state.linkEmitted=!0}return{type:c?`image`:`link`,raw:n,href:a,title:o,text:s,tokens:f}}function At(e,t,n){let r=e.match(n.other.indentCodeCompensation);if(r===null)return t;let i=r[1];return t.split(`
`).map(e=>{let t=e.match(n.other.beginningSpace);if(t===null)return e;let[r]=t;return e.slice(Math.min(r.length,i.length))}).join(`
`)}function jt(e,t,n,r){if(!t.includes(`<`))return!1;for(let i=0;i<t.length;i++){if(t[i]===`\\`){i++;continue}if(t[i]==="`"){let e=r.inline.code.exec(t.slice(i));if(e){i+=e[0].length-1;continue}}if(t[i]!==`<`)continue;let a=e.slice(n+i),o=r.inline.tag.exec(a)||r.inline.autolink.exec(a);if(o){if(o[0].length>t.length-i)return!0;i+=o[0].length-1}}return!1}var H=class{options;rules;lexer;constructor(e){this.options=e||x}space(e){let t=this.rules.block.newline.exec(e);if(t&&t[0].length>0)return{type:`space`,raw:t[0]}}code(e){let t=this.rules.block.code.exec(e);if(t){let e=this.options.pedantic?t[0]:Et(t[0]);return{type:`code`,raw:e,codeBlockStyle:`indented`,text:e.replace(this.rules.other.codeRemoveIndent,``)}}}fences(e){let t=this.rules.block.fences.exec(e);if(t){let e=t[0],n=At(e,t[3]||``,this.rules);return{type:`code`,raw:e,lang:t[2]?t[2].trim().replace(this.rules.inline.anyPunctuation,`$1`):t[2],text:n}}}heading(e){let t=this.rules.block.heading.exec(e);if(t){let e=t[2].trim();if(this.rules.other.endingHash.test(e)){let t=B(e,`#`);(this.options.pedantic||!t||this.rules.other.endingSpaceTabChar.test(t))&&(e=t.trim())}return{type:`heading`,raw:B(t[0],`
`),depth:t[1].length,text:e,tokens:this.lexer.inline(e)}}}hr(e){let t=this.rules.block.hr.exec(e);if(t)return{type:`hr`,raw:B(t[0],`
`)}}blockquote(e){let t=this.rules.block.blockquote.exec(e);if(t){let e=B(t[0],`
`).split(`
`),n=``,r=``,i=[];for(;e.length>0;){let t=!1,a=[],o=0;for(;o<e.length;o++)if(this.rules.other.blockquoteStart.test(e[o]))a.push(e[o]),t=!0;else if(!t)a.push(e[o]);else break;e=e.slice(o);let s=a.join(`
`),c=s.replace(this.rules.other.blockquoteSetextReplace,`
    $1`).replace(this.rules.other.blockquoteSetextReplace2,``);n=n?`${n}
${s}`:s,r=r?`${r}
${c}`:c;let l=this.lexer.state.top;if(this.lexer.state.top=!0,this.lexer.blockTokens(c,i,!0),this.lexer.state.top=l,e.length===0)break;let u=i.at(-1);if(u?.type===`code`||u?.type===`heading`||u?.type===`hr`||u?.type===`html`)break;if(u?.type===`blockquote`){let t=u,a=e.join(`
`),o=t.raw+`
`+a.replace(this.rules.other.blockquoteSetextReplace2,``),s=this.blockquote(o);i[i.length-1]=s;let c=o.substring(s.raw.length).replace(/^\n/,``),l=c?c.split(`
`).length:0,d=l?e.slice(0,-l):e;d.length>0&&(n=`${n}
${d.join(`
`)}`),r=r.substring(0,r.length-t.text.length)+s.text;break}if(u?.type===`list`){let t=u,a=t.raw+`
`+e.join(`
`),o=this.list(a);i[i.length-1]=o,n=n.substring(0,n.length-u.raw.length)+o.raw,r=r.substring(0,r.length-t.raw.length)+o.raw,e=a.substring(i.at(-1).raw.length).split(`
`);continue}}return{type:`blockquote`,raw:n,tokens:i,text:r}}}list(e){let t=this.rules.block.list.exec(e);if(t){let n=e,r=()=>n.length-e.length,i=t[1].trim(),a=i.length>1,o={type:`list`,raw:``,ordered:a,start:a?+i.slice(0,-1):``,loose:!1,items:[]};i=a?`\\d{1,9}\\${i.slice(-1)}`:`\\${i}`,this.options.pedantic&&(i=a?i:`[*+-]`);let s=this.rules.other.listItemRegex(i),c=!1;for(;e;){let i=!1,a=``;if(!(t=s.exec(e))||this.rules.block.hr.test(e))break;let l=r();e=e.substring(t[0].length);let u=t[2].split(`
`,1)[0],d=t[1].length,f=this.options.pedantic?Ot(u,d):u.replace(this.rules.other.leadingSpaceTab,e=>Ot(e,d)),p=e.split(`
`,1)[0],m=!f.trim(),h=0;if(this.options.pedantic?(h=2,a=f.trimStart()):m?h=d+1:(h=f.search(this.rules.other.nonSpaceChar),h=h>4?1:h,a=f.slice(h),h+=d),m&&this.rules.other.blankLine.test(p)&&(e=e.substring(p.length+1),i=!0),!i){let t=this.rules.other.nextBulletRegex(h),n=this.rules.other.hrRegex(h),r=this.rules.other.fencesBeginRegex(h),i=this.rules.other.headingBeginRegex(h),o=this.rules.other.htmlBeginRegex(h),s=this.rules.other.blockquoteBeginRegex(h);for(;e;){let c=e.split(`
`,1)[0],l;if(p=c,this.options.pedantic?(p=p.replace(this.rules.other.listReplaceNesting,`  `),l=p):l=p.replace(this.rules.other.leadingSpaceTab,e=>Ot(e)),r.test(p)||i.test(p)||o.test(p)||s.test(p)||t.test(p)||n.test(p))break;if(l.search(this.rules.other.nonSpaceChar)>=h||!p.trim())a+=`
`+l.slice(h);else{if(m||f.replace(this.rules.other.tabCharGlobal,`    `).search(this.rules.other.nonSpaceChar)>=4||r.test(f)||i.test(f)||n.test(f))break;a+=`
`+p}m=!p.trim(),e=e.substring(c.length+1),f=l.slice(h)}}let g=n.slice(l,r());o.loose||(c?o.loose=!0:this.rules.other.doubleBlankLine.test(g)&&(c=!0)),o.items.push({type:`list_item`,raw:g,task:!!this.options.gfm&&this.rules.other.listIsTask.test(a),loose:!1,text:a,tokens:[]})}let l=o.items.at(-1);if(l)l.raw=l.raw.trimEnd(),l.text=l.text.trimEnd();else return;o.raw=n.slice(0,r()).trimEnd();for(let e of o.items)if(this.lexer.state.top=!1,e.tokens=this.lexer.blockTokens(e.text,[]),!o.loose){let t=e.tokens.filter(e=>e.type===`space`);o.loose=t.length>0&&t.some(e=>this.rules.other.anyLine.test(e.raw))}for(let e of o.items){let t=e.tokens[0];if(e.task&&(t?.type===`text`||t?.type===`paragraph`)){e.text=e.text.replace(this.rules.other.listReplaceTask,``),t.raw=t.raw.replace(this.rules.other.listReplaceTask,``),t.text=t.text.replace(this.rules.other.listReplaceTask,``);for(let e=this.lexer.inlineQueue.length-1;e>=0;e--)if(this.rules.other.listIsTask.test(this.lexer.inlineQueue[e].src)){this.lexer.inlineQueue[e].src=this.lexer.inlineQueue[e].src.replace(this.rules.other.listReplaceTask,``);break}let n=this.rules.other.listTaskCheckbox.exec(e.raw);if(n){let t={type:`checkbox`,raw:n[0]+` `,checked:n[0]!==`[ ]`};e.checked=t.checked,o.loose?e.tokens[0]&&[`paragraph`,`text`].includes(e.tokens[0].type)&&`tokens`in e.tokens[0]&&e.tokens[0].tokens?(e.tokens[0].raw=t.raw+e.tokens[0].raw,e.tokens[0].text=t.raw+e.tokens[0].text,e.tokens[0].tokens.unshift(t)):e.tokens.unshift({type:`paragraph`,raw:t.raw,text:t.raw,tokens:[t]}):e.tokens.unshift(t)}}else e.task&&=!1}if(o.loose)for(let e of o.items){e.loose=!0;for(let t of e.tokens)t.type===`text`&&(t.type=`paragraph`)}return o}}html(e){let t=this.rules.block.html.exec(e);if(t){let e=Et(t[0]);return{type:`html`,block:!0,raw:e,pre:t[1]===`pre`||t[1]===`script`||t[1]===`style`,text:e}}}def(e){let t=this.rules.block.def.exec(e);if(t){if(!this.rules.other.startAngleBracket.test(t[2])&&Dt(t[2],`()`)!==-1)return;let e=V(t[1]).replace(this.rules.other.multipleSpaceGlobal,` `),n=t[2]?t[2].replace(this.rules.other.hrefBrackets,`$1`).replace(this.rules.inline.anyPunctuation,`$1`):``,r=t[3]?t[3].substring(1,t[3].length-1).replace(this.rules.inline.anyPunctuation,`$1`):t[3];return{type:`def`,tag:e,raw:B(t[0],`
`),href:n,title:r}}}table(e){let t=this.rules.block.table.exec(e);if(!t||!this.rules.other.tableDelimiter.test(t[2]))return;let n=Tt(t[1]),r=t[2].replace(this.rules.other.tableAlignChars,``).split(`|`),i=t[3]?.trim()?t[3].replace(this.rules.other.tableRowBlankLine,``).split(`
`):[],a={type:`table`,raw:B(t[0],`
`),header:[],align:[],rows:[]};if(n.length===r.length){for(let e of r)this.rules.other.tableAlignRight.test(e)?a.align.push(`right`):this.rules.other.tableAlignCenter.test(e)?a.align.push(`center`):this.rules.other.tableAlignLeft.test(e)?a.align.push(`left`):a.align.push(null);for(let e=0;e<n.length;e++)a.header.push({text:n[e],tokens:this.lexer.inline(n[e]),header:!0,align:a.align[e]});for(let e of i)a.rows.push(Tt(e,a.header.length).map((e,t)=>({text:e,tokens:this.lexer.inline(e),header:!1,align:a.align[t]})));return a}}lheading(e){let t=this.rules.block.lheading.exec(e);if(t){let e=t[1].trim();return{type:`heading`,raw:B(t[0],`
`),depth:t[2].charAt(0)===`=`?1:2,text:e,tokens:this.lexer.inline(e)}}}paragraph(e){let t=this.rules.block.paragraph.exec(e);if(t){let e=t[1].charAt(t[1].length-1)===`
`?t[1].slice(0,-1):t[1];return{type:`paragraph`,raw:t[0],text:e,tokens:this.lexer.inline(e)}}}text(e){let t=this.rules.block.text.exec(e);if(t)return{type:`text`,raw:t[0],text:t[0],tokens:this.lexer.inline(t[0])}}escape(e){let t=this.rules.inline.escape.exec(e);if(t)return{type:`escape`,raw:t[0],text:t[1]}}tag(e){let t=this.rules.inline.tag.exec(e);if(t)return!this.lexer.state.inLink&&this.rules.other.startATag.test(t[0])?this.lexer.state.inLink=!0:this.lexer.state.inLink&&this.rules.other.endATag.test(t[0])&&(this.lexer.state.inLink=!1),!this.lexer.state.inRawBlock&&this.rules.other.startPreScriptTag.test(t[0])?this.lexer.state.inRawBlock=!0:this.lexer.state.inRawBlock&&this.rules.other.endPreScriptTag.test(t[0])&&(this.lexer.state.inRawBlock=!1),{type:`html`,raw:t[0],inLink:this.lexer.state.inLink,inRawBlock:this.lexer.state.inRawBlock,block:!1,text:t[0]}}link(e){if(this.lexer.state.linkParenPossible===!1)return;let t=this.rules.inline.link.exec(e);if(t){let n=t[0].charAt(0)===`!`?2:1;if(!this.options.pedantic&&jt(e,t[1],n,this.rules))return;let r=t[2].trim();if(!this.options.pedantic&&this.rules.other.startAngleBracket.test(r)){if(!this.rules.other.endAngleBracket.test(r))return;let e=B(r.slice(0,-1),`\\`);if((r.length-e.length)%2==0)return}else{let e=Dt(t[2],`()`);if(e===-2)return;if(e>-1){let n=(t[0].indexOf(`!`)===0?5:4)+t[1].length+e;t[2]=t[2].substring(0,e),t[0]=t[0].substring(0,n).trim(),t[3]=``}}let i=t[2],a=``;if(this.options.pedantic){let e=this.rules.other.pedanticHrefTitle.exec(i);e&&(i=e[1],a=e[3])}else a=t[3]?t[3].slice(1,-1):``;return i=i.trim(),this.rules.other.startAngleBracket.test(i)&&(i=this.options.pedantic&&!this.rules.other.endAngleBracket.test(r)?i.slice(1):i.slice(1,-1)),kt(t,{href:i&&i.replace(this.rules.inline.anyPunctuation,`$1`),title:a&&a.replace(this.rules.inline.anyPunctuation,`$1`)},t[0],this.lexer,this.rules)}}reflink(e,t){let n;if((n=this.rules.inline.reflink.exec(e))||(n=this.rules.inline.nolink.exec(e))){let r=n[0].charAt(0)===`!`?2:1;if(!this.options.pedantic&&jt(e,n[1],r,this.rules))return;let i=t[V((n[2]||n[1]).replace(this.rules.other.multipleSpaceGlobal,` `))];if(!i){let e=n[0].charAt(0);return{type:`text`,raw:e,text:e}}return kt(n,i,n[0],this.lexer,this.rules)}}emStrong(e,t,n=``){let r=this.rules.inline.emStrongLDelim.exec(e);if(!(!r||!r[1]&&!r[2]&&!r[3]&&!r[4]||r[4]&&n.match(this.rules.other.unicodeAlphaNumeric))&&(!(r[1]||r[3])||!n||this.rules.inline.punctuation.exec(n))){let i=[...r[0]].length-1,a,o,s=i,c=0,l=r[0][0],u=n===l,d=l===`*`?this.rules.inline.emStrongRDelimAst:this.rules.inline.emStrongRDelimUnd;for(d.lastIndex=0,t=t.slice(-1*e.length+i);(r=d.exec(t))!==null;){if(a=r[1]||r[2]||r[3]||r[4]||r[5]||r[6],!a)continue;if(o=[...a].length,r[3]||r[4]){s+=o;continue}if(r[5]||r[6]){if(i%3&&!((i+o)%3)){c+=o;continue}if(u)break}if(s-=o,s>0)continue;o=Math.min(o,o+s+c);let t=[...r[0]][0].length,n=e.slice(0,i+r.index+t+o);if(Math.min(i,o)%2){let e=n.slice(1,-1);return{type:`em`,raw:n,text:e,tokens:this.lexer.inlineTokens(e)}}let l=n.slice(2,-2);return{type:`strong`,raw:n,text:l,tokens:this.lexer.inlineTokens(l)}}}}codespan(e){let t=this.rules.inline.code.exec(e);if(t){let e=t[2].replace(this.rules.other.newLineCharGlobal,` `),n=this.rules.other.nonSpaceChar.test(e),r=this.rules.other.startingSpaceChar.test(e)&&this.rules.other.endingSpaceChar.test(e);return n&&r&&(e=e.substring(1,e.length-1)),{type:`codespan`,raw:t[0],text:e}}}br(e){let t=this.rules.inline.br.exec(e);if(t)return{type:`br`,raw:t[0]}}del(e,t,n=``){let r=this.rules.inline.delLDelim.exec(e);if(r&&(!r[1]||!n||this.rules.inline.punctuation.exec(n))){let n=[...r[0]].length-1,i,a,o=n,s=this.rules.inline.delRDelim;for(s.lastIndex=0,t=t.slice(-1*e.length+n);(r=s.exec(t))!==null;){if(i=r[1]||r[2]||r[3]||r[4]||r[5]||r[6],!i||(a=[...i].length,a!==n))continue;if(r[3]||r[4]){o+=a;continue}if(o-=a,o>0)continue;a=Math.min(a,a+o);let t=[...r[0]][0].length,s=e.slice(0,n+r.index+t+a),c=s.slice(n,-n);return{type:`del`,raw:s,text:c,tokens:this.lexer.inlineTokens(c)}}}}autolink(e){let t=this.rules.inline.autolink.exec(e);if(t){let e,n;return t[2]===`@`?(e=t[1],n=`mailto:`+e):(e=t[1],n=e),{type:`link`,raw:t[0],text:e,href:n,autolink:!0,tokens:[{type:`text`,raw:e,text:e}]}}}url(e){let t;if(t=this.rules.inline.url.exec(e)){let e,n;if(t[2]===`@`)e=t[0],n=`mailto:`+e;else{let r;do r=t[0],t[0]=this.rules.inline._backpedal.exec(t[0])?.[0]??``;while(r!==t[0]);e=t[0],n=t[1]===`www.`?`http://`+t[0]:t[0]}return{type:`link`,raw:t[0],text:e,href:n,autolink:!0,tokens:[{type:`text`,raw:e,text:e}]}}}inlineText(e){let t=this.rules.inline.text.exec(e);if(t){let e=this.lexer.state.inRawBlock;return{type:`text`,raw:t[0],text:e?t[0]:Ct(t[0]),escaped:e}}}},U=class e{tokens;options;state;inlineQueue;tokenizer;constructor(e){this.tokens=[],this.tokens.links=Object.create(null),this.options=e||x,this.options.tokenizer=this.options.tokenizer||new H,this.tokenizer=this.options.tokenizer,this.tokenizer.options=this.options,this.tokenizer.lexer=this,this.inlineQueue=[],this.state={inLink:!1,inRawBlock:!1,linkEmitted:!1,linkParenPossible:!0,top:!0};let t={other:T,block:L.normal,inline:R.normal};this.options.pedantic?(t.block=L.pedantic,t.inline=R.pedantic):this.options.gfm&&(t.block=L.gfm,t.inline=this.options.breaks?R.breaks:R.gfm),this.tokenizer.rules=t}static get rules(){return{block:L,inline:R}}static lex(t,n){return new e(n).lex(t)}static lexInline(t,n){return new e(n).inlineTokens(t)}lex(e){e=e.replace(T.carriageReturn,`
`),this.blockTokens(e,this.tokens);for(let e=0;e<this.inlineQueue.length;e++){let t=this.inlineQueue[e];this.inlineTokens(t.src,t.tokens)}return this.inlineQueue=[],this.tokens}blockTokens(e,t=[],n=!1){this.tokenizer.lexer=this,this.options.pedantic&&(e=e.replace(T.tabCharGlobal,`    `).replace(T.spaceLine,``));let r=1/0;for(;e;){if(e.length<r)r=e.length;else{this.infiniteLoopError(e.charCodeAt(0));break}let i;if(this.options.extensions?.block?.some(n=>(i=n.call({lexer:this},e,t))?(e=e.substring(i.raw.length),t.push(i),!0):!1))continue;if(i=this.tokenizer.space(e)){e=e.substring(i.raw.length);let n=t.at(-1);i.raw.length===1&&n!==void 0?n.raw+=`
`:t.push(i);continue}if(i=this.tokenizer.code(e)){e=e.substring(i.raw.length);let n=t.at(-1);n?.type===`paragraph`||n?.type===`text`?(n.raw+=(n.raw.endsWith(`
`)?``:`
`)+i.raw,n.text+=`
`+i.text,this.inlineQueue.at(-1).src=n.text):t.push(i);continue}if(i=this.tokenizer.fences(e)){e=e.substring(i.raw.length),t.push(i);continue}if(i=this.tokenizer.heading(e)){e=e.substring(i.raw.length),t.push(i);continue}if(i=this.tokenizer.hr(e)){e=e.substring(i.raw.length),t.push(i);continue}if(i=this.tokenizer.blockquote(e)){e=e.substring(i.raw.length),t.push(i);continue}if(i=this.tokenizer.list(e)){e=e.substring(i.raw.length),t.push(i);continue}if(i=this.tokenizer.html(e)){e=e.substring(i.raw.length),t.push(i);continue}if(i=this.tokenizer.def(e)){e=e.substring(i.raw.length);let n=t.at(-1);n?.type===`paragraph`||n?.type===`text`?(n.raw+=(n.raw.endsWith(`
`)?``:`
`)+i.raw,n.text+=`
`+i.raw,this.inlineQueue.at(-1).src=n.text):this.tokens.links[i.tag]||(this.tokens.links[i.tag]={href:i.href,title:i.title},t.push(i));continue}if(i=this.tokenizer.table(e)){e=e.substring(i.raw.length),t.push(i);continue}if(i=this.tokenizer.lheading(e)){e=e.substring(i.raw.length),t.push(i);continue}let a=e;if(this.options.extensions?.startBlock){let t=1/0,n=e.slice(1),r;this.options.extensions.startBlock.forEach(e=>{r=e.call({lexer:this},n),typeof r==`number`&&r>=0&&(t=Math.min(t,r))}),t<1/0&&t>=0&&(a=e.substring(0,t+1))}if(this.state.top&&(i=this.tokenizer.paragraph(a))){let r=t.at(-1);n&&r?.type===`paragraph`?(r.raw+=(r.raw.endsWith(`
`)?``:`
`)+i.raw,r.text+=`
`+i.text,this.inlineQueue.pop(),this.inlineQueue.at(-1).src=r.text):t.push(i),n=a.length!==e.length,e=e.substring(i.raw.length);continue}if(i=this.tokenizer.text(e)){e=e.substring(i.raw.length);let n=t.at(-1);n?.type===`text`?(n.raw+=(n.raw.endsWith(`
`)?``:`
`)+i.raw,n.text+=`
`+i.text,this.inlineQueue.pop(),this.inlineQueue.at(-1).src=n.text):t.push(i);continue}if(e){this.infiniteLoopError(e.charCodeAt(0));break}}return this.state.top=!0,t}inline(e,t=[]){return this.inlineQueue.push({src:e,tokens:t}),t}linkInText(e){if(!e.includes(`[`))return!1;let t=this.tokenizer.rules.inline.link;for(let n of e.matchAll(this.tokenizer.rules.inline.blockSkip))if(t.test(n[0])&&e.charAt(n.index-1)!==`!`)return!0;for(let t of e.matchAll(this.tokenizer.rules.inline.reflinkSearch)){let e=t[0],n=e.lastIndexOf(`[`);if(e.charAt(0)!==`!`&&Object.hasOwn(this.tokens.links,V(e.slice(n+1,-1)))&&!(n>1&&this.linkInText(e.slice(1,n-1))))return!0}return!1}inlineTokens(e,t=[]){this.tokenizer.lexer=this;let n=this.state.linkParenPossible;this.state.linkParenPossible=n&&e.includes(`)`);try{return this.#e(e,t)}finally{this.state.linkParenPossible=n}}#e(e,t){let n=e;if(this.tokens.links&&e.includes(`[`)){let e=this.tokenizer.rules.inline.reflinkSearch,t=n=>{let r=n.lastIndexOf(`[`);if(!Object.hasOwn(this.tokens.links,V(n.slice(r+1,-1))))return n;if(r>1&&n.charAt(0)!==`!`){let i=n.slice(1,r-1);if(this.linkInText(i))return`[`+i.replace(e,t)+`][`+`a`.repeat(n.length-r-2)+`]`}return`[`+`a`.repeat(n.length-2)+`]`};n=n.replace(e,t)}n=n.replace(this.tokenizer.rules.inline.anyPunctuationOutsideCode,(e,t,n)=>n?`+`.repeat(e.length):t?t+e.slice(t.length,-t.length).replace(/`/g,`+`)+t:e),n=n.replace(this.tokenizer.rules.inline.blockSkip,(e,t,n)=>{let r=n?n.length:0;return e.slice(0,r)+`[`+`a`.repeat(e.length-r-2)+`]`}),n=this.options.hooks?.emStrongMask?.call({lexer:this},n)??n;let r=!1,i=``,a=1/0;for(;e;){if(e.length<a)a=e.length;else{this.infiniteLoopError(e.charCodeAt(0));break}r||(i=``),r=!1;let o;if(this.options.extensions?.inline?.some(n=>(o=n.call({lexer:this},e,t))?(e=e.substring(o.raw.length),t.push(o),!0):!1))continue;if(o=this.tokenizer.escape(e)){e=e.substring(o.raw.length),t.push(o);continue}if(o=this.tokenizer.tag(e)){e=e.substring(o.raw.length),t.push(o);continue}if(o=this.tokenizer.link(e)){e=e.substring(o.raw.length),t.push(o);continue}if(o=this.tokenizer.reflink(e,this.tokens.links)){e=e.substring(o.raw.length);let n=t.at(-1);o.type===`text`&&n?.type===`text`?(n.raw+=o.raw,n.text+=o.text):t.push(o);continue}if(o=this.tokenizer.emStrong(e,n,i)){e=e.substring(o.raw.length),t.push(o);continue}if(o=this.tokenizer.codespan(e)){e=e.substring(o.raw.length),t.push(o);continue}if(o=this.tokenizer.br(e)){e=e.substring(o.raw.length),t.push(o);continue}if(o=this.tokenizer.del(e,n,i)){e=e.substring(o.raw.length),t.push(o);continue}if(o=this.tokenizer.autolink(e)){e=e.substring(o.raw.length),t.push(o);continue}if(!this.state.inLink&&(o=this.tokenizer.url(e))){e=e.substring(o.raw.length),t.push(o);continue}let s=e;if(this.options.extensions?.startInline){let t=1/0,n=e.slice(1),r;this.options.extensions.startInline.forEach(e=>{r=e.call({lexer:this},n),typeof r==`number`&&r>=0&&(t=Math.min(t,r))}),t<1/0&&t>=0&&(s=e.substring(0,t+1))}if(o=this.tokenizer.inlineText(s)){e=e.substring(o.raw.length),o.raw.slice(-1)!==`_`&&(i=o.raw.slice(-1)),r=!0;let n=t.at(-1);n?.type===`text`?(n.raw+=o.raw,n.text+=o.text):t.push(o);continue}if(e){this.infiniteLoopError(e.charCodeAt(0));break}}return t}infiniteLoopError(e){let t=`Infinite loop on byte: `+e;if(this.options.silent)console.error(t);else throw Error(t)}},W=class{options;parser;constructor(e){this.options=e||x}space(e){return``}code({text:e,lang:t,escaped:n}){let r=(t||``).match(T.notSpaceStart)?.[0],i=e?e.replace(T.endingNewline,``)+`
`:``;return r?`<pre><code class="language-`+z(r)+`">`+(n?i:z(i,!0))+`</code></pre>
`:`<pre><code>`+(n?i:z(i,!0))+`</code></pre>
`}blockquote({tokens:e}){return`<blockquote>
${this.parser.parse(e)}</blockquote>
`}html({text:e}){return e}def(e){return``}heading({tokens:e,depth:t}){return`<h${t}>${this.parser.parseInline(e)}</h${t}>
`}hr(e){return`<hr>
`}list(e){let t=e.ordered,n=e.start,r=``;for(let t=0;t<e.items.length;t++){let n=e.items[t];r+=this.listitem(n)}let i=t?`ol`:`ul`,a=t&&n!==1?` start="`+n+`"`:``;return`<`+i+a+`>
`+r+`</`+i+`>
`}listitem(e){return`<li>${this.parser.parse(e.tokens)}</li>
`}checkbox({checked:e}){return`<input `+(e?`checked="" `:``)+`disabled="" type="checkbox"> `}paragraph({tokens:e}){return`<p>${this.parser.parseInline(e)}</p>
`}table(e){let t=``,n=``;for(let t=0;t<e.header.length;t++)n+=this.tablecell(e.header[t]);t+=this.tablerow({text:n});let r=``;for(let t=0;t<e.rows.length;t++){let i=e.rows[t];n=``;for(let e=0;e<i.length;e++)n+=this.tablecell(i[e]);r+=this.tablerow({text:n})}return r&&=`<tbody>${r}</tbody>`,`<table>
<thead>
`+t+`</thead>
`+r+`</table>
`}tablerow({text:e}){return`<tr>
${e}</tr>
`}tablecell(e){let t=this.parser.parseInline(e.tokens),n=e.header?`th`:`td`;return(e.align?`<${n} align="${e.align}">`:`<${n}>`)+t+`</${n}>
`}strong({tokens:e}){return`<strong>${this.parser.parseInline(e)}</strong>`}em({tokens:e}){return`<em>${this.parser.parseInline(e)}</em>`}codespan({text:e}){return`<code>${z(e,!0)}</code>`}br(e){return`<br>`}del({tokens:e}){return`<del>${this.parser.parseInline(e)}</del>`}link({href:e,title:t,text:n,tokens:r,autolink:i}){let a=i?z(n,!0):this.parser.parseInline(r),o=wt(e);if(o===null)return a;e=z(o,i);let s=`<a href="`+e+`"`;return t&&(s+=` title="`+z(t)+`"`),s+=`>`+a+`</a>`,s}image({href:e,title:t,text:n,tokens:r}){r&&(n=this.parser.parseInline(r,this.parser.textRenderer));let i=wt(e);if(i===null)return z(n);e=i;let a=`<img src="${z(e)}" alt="${z(n)}"`;return t&&(a+=` title="${z(t)}"`),a+=`>`,a}text(e){return`tokens`in e&&e.tokens?this.parser.parseInline(e.tokens):`escaped`in e&&e.escaped?e.text:z(e.text)}},Mt=class{strong({text:e}){return e}em({text:e}){return e}codespan({text:e}){return e}del({text:e}){return e}html({text:e}){return e}text({text:e}){return e}link({text:e}){return``+e}image({text:e}){return``+e}br(){return``}checkbox({raw:e}){return e}},G=class e{options;renderer;textRenderer;constructor(e){this.options=e||x,this.options.renderer=this.options.renderer||new W,this.renderer=this.options.renderer,this.renderer.options=this.options,this.renderer.parser=this,this.textRenderer=new Mt}static parse(t,n){return new e(n).parse(t)}static parseInline(t,n){return new e(n).parseInline(t)}parse(e){this.renderer.parser=this;let t=``;for(let n=0;n<e.length;n++){let r=e[n];if(this.options.extensions?.renderers?.[r.type]){let e=r,n=this.options.extensions.renderers[e.type].call({parser:this},e);if(n!==!1||![`space`,`hr`,`heading`,`code`,`table`,`blockquote`,`list`,`checkbox`,`html`,`def`,`paragraph`,`text`].includes(e.type)){t+=n||``;continue}}let i=r;switch(i.type){case`space`:t+=this.renderer.space(i);break;case`hr`:t+=this.renderer.hr(i);break;case`heading`:t+=this.renderer.heading(i);break;case`code`:t+=this.renderer.code(i);break;case`table`:t+=this.renderer.table(i);break;case`blockquote`:t+=this.renderer.blockquote(i);break;case`list`:t+=this.renderer.list(i);break;case`checkbox`:t+=this.renderer.checkbox(i);break;case`html`:t+=this.renderer.html(i);break;case`def`:t+=this.renderer.def(i);break;case`paragraph`:t+=this.renderer.paragraph(i);break;case`text`:t+=this.renderer.text(i);break;default:{let e=`Token with "`+i.type+`" type was not found.`;if(this.options.silent)return console.error(e),``;throw Error(e)}}}return t}parseInline(e,t=this.renderer){this.renderer.parser=this;let n=``;for(let r=0;r<e.length;r++){let i=e[r];if(this.options.extensions?.renderers?.[i.type]){let e=this.options.extensions.renderers[i.type].call({parser:this},i);if(e!==!1||![`escape`,`html`,`link`,`image`,`checkbox`,`strong`,`em`,`codespan`,`br`,`del`,`text`].includes(i.type)){n+=e||``;continue}}let a=i;switch(a.type){case`escape`:n+=t.text(a);break;case`html`:n+=t.html(a);break;case`link`:n+=t.link(a);break;case`image`:n+=t.image(a);break;case`checkbox`:n+=t.checkbox(a);break;case`strong`:n+=t.strong(a);break;case`em`:n+=t.em(a);break;case`codespan`:n+=t.codespan(a);break;case`br`:n+=t.br(a);break;case`del`:n+=t.del(a);break;case`text`:n+=t.text(a);break;default:{let e=`Token with "`+a.type+`" type was not found.`;if(this.options.silent)return console.error(e),``;throw Error(e)}}}return n}},K=class{options;block;constructor(e){this.options=e||x}static passThroughHooks=new Set([`preprocess`,`postprocess`,`processAllTokens`,`emStrongMask`]);static passThroughHooksRespectAsync=new Set([`preprocess`,`postprocess`,`processAllTokens`]);preprocess(e){return e}postprocess(e){return e}processAllTokens(e){return e}emStrongMask(e){return e}provideLexer(e=this.block){return e?U.lex:U.lexInline}provideParser(e=this.block){return e?G.parse:G.parseInline}};function q(e,t){if(Array.isArray(t))for(let n=0;n<t.length;n++)e.push(t[n]);else e.push(t)}var Nt=class{defaults=he();options=this.setOptions;parse=this.parseMarkdown(!0);parseInline=this.parseMarkdown(!1);Parser=G;Renderer=W;TextRenderer=Mt;Lexer=U;Tokenizer=H;Hooks=K;constructor(...e){this.use(...e)}walkTokens(e,t){let n=[];for(let r of e)switch(q(n,t.call(this,r)),r.type){case`table`:{let e=r;for(let r of e.header)q(n,this.walkTokens(r.tokens,t));for(let r of e.rows)for(let e of r)q(n,this.walkTokens(e.tokens,t));break}case`list`:{let e=r;q(n,this.walkTokens(e.items,t));break}default:{let e=r;this.defaults.extensions?.childTokens?.[e.type]?this.defaults.extensions.childTokens[e.type].forEach(r=>{let i=e[r].flat(1/0);q(n,this.walkTokens(i,t))}):e.tokens&&q(n,this.walkTokens(e.tokens,t))}}return n}use(...e){let t=this.defaults.extensions||{renderers:{},childTokens:{}};return e.forEach(e=>{let n={...e};if(n.async=this.defaults.async||n.async||!1,e.extensions&&(e.extensions.forEach(e=>{if(!e.name)throw Error(`extension name required`);if(`renderer`in e){let n=t.renderers[e.name];n?t.renderers[e.name]=function(...t){let r=e.renderer.apply(this,t);return r===!1&&(r=n.apply(this,t)),r}:t.renderers[e.name]=e.renderer}if(`tokenizer`in e){if(!e.level||e.level!==`block`&&e.level!==`inline`)throw Error(`extension level must be 'block' or 'inline'`);let n=t[e.level];n?n.unshift(e.tokenizer):t[e.level]=[e.tokenizer],e.start&&(e.level===`block`?t.startBlock?t.startBlock.push(e.start):t.startBlock=[e.start]:e.level===`inline`&&(t.startInline?t.startInline.push(e.start):t.startInline=[e.start]))}`childTokens`in e&&e.childTokens&&(t.childTokens[e.name]=e.childTokens)}),n.extensions=t),e.renderer){let t=this.defaults.renderer||new W(this.defaults);for(let n in e.renderer){if(!(n in t))throw Error(`renderer '${n}' does not exist`);if([`options`,`parser`].includes(n))continue;let r=n,i=e.renderer[r],a=t[r];t[r]=(...e)=>{let n=i.apply(t,e);return n===!1&&(n=a.apply(t,e)),n||``}}n.renderer=t}if(e.tokenizer){let t=this.defaults.tokenizer||new H(this.defaults);for(let n in e.tokenizer){if(!(n in t))throw Error(`tokenizer '${n}' does not exist`);if([`options`,`rules`,`lexer`].includes(n))continue;let r=n,i=e.tokenizer[r],a=t[r];t[r]=(...e)=>{let n=i.apply(t,e);return n===!1&&(n=a.apply(t,e)),n}}n.tokenizer=t}if(e.hooks){let t=this.defaults.hooks||new K;for(let n in e.hooks){if(!(n in t))throw Error(`hook '${n}' does not exist`);if([`options`,`block`].includes(n))continue;let r=n,i=e.hooks[r],a=t[r];t[r]=K.passThroughHooks.has(n)?e=>{if(this.defaults.async&&K.passThroughHooksRespectAsync.has(n))return(async()=>{let n=await i.call(t,e);return a.call(t,n)})();let r=i.call(t,e);return a.call(t,r)}:(...e)=>{if(this.defaults.async)return(async()=>{let n=await i.apply(t,e);return n===!1&&(n=await a.apply(t,e)),n})();let n=i.apply(t,e);return n===!1&&(n=a.apply(t,e)),n}}n.hooks=t}if(e.walkTokens){let t=this.defaults.walkTokens,r=e.walkTokens;n.walkTokens=function(e){let n=[];return n.push(r.call(this,e)),t&&q(n,t.call(this,e)),n}}this.defaults={...this.defaults,...n}}),this}setOptions(e){return this.defaults={...this.defaults,...e},this}lexer(e,t){return U.lex(e,t??this.defaults)}parser(e,t){return G.parse(e,t??this.defaults)}parseMarkdown(e){return(t,n)=>{let r={...n},i={...this.defaults,...r},a=this.onError(!!i.silent,!!i.async);if(this.defaults.async===!0&&r.async===!1)return a(Error(`marked(): The async option was set to true by an extension. Remove async: false from the parse options object to return a Promise.`));if(typeof t>`u`||t===null)return a(Error(`marked(): input parameter is undefined or null`));if(typeof t!=`string`)return a(Error(`marked(): input parameter is of type `+Object.prototype.toString.call(t)+`, string expected`));if(i.hooks&&(i.hooks.options=i,i.hooks.block=e),i.async)return(async()=>{let n=i.hooks?await i.hooks.preprocess(t):t,r=await(i.hooks?await i.hooks.provideLexer(e):e?U.lex:U.lexInline)(n,i),a=i.hooks?await i.hooks.processAllTokens(r):r;i.walkTokens&&await Promise.all(this.walkTokens(a,i.walkTokens));let o=await(i.hooks?await i.hooks.provideParser(e):e?G.parse:G.parseInline)(a,i);return i.hooks?await i.hooks.postprocess(o):o})().catch(a);try{i.hooks&&(t=i.hooks.preprocess(t));let n=(i.hooks?i.hooks.provideLexer(e):e?U.lex:U.lexInline)(t,i);i.hooks&&(n=i.hooks.processAllTokens(n)),i.walkTokens&&this.walkTokens(n,i.walkTokens);let r=(i.hooks?i.hooks.provideParser(e):e?G.parse:G.parseInline)(n,i);return i.hooks&&(r=i.hooks.postprocess(r)),r}catch(e){return a(e)}}}onError(e,t){return n=>{if(n.message+=`
Please report this to https://github.com/markedjs/marked.`,e){let e=`<p>An error occurred:</p><pre>`+z(n.message+``,!0)+`</pre>`;return t?Promise.resolve(e):e}if(t)return Promise.reject(n);throw n}}},J=new Nt;function Y(e,t){return J.parse(e,t)}Y.options=Y.setOptions=function(e){return J.setOptions(e),Y.defaults=J.defaults,ge(Y.defaults),Y},Y.getDefaults=he,Y.defaults=x;function Pt(...e){return J.use(...e),Y.defaults=J.defaults,ge(Y.defaults),Y}Y.use=Pt,Y.walkTokens=function(e,t){return J.walkTokens(e,t)},Y.parseInline=J.parseInline,Y.Parser=G,Y.parser=G.parse,Y.Renderer=W,Y.TextRenderer=Mt,Y.Lexer=U,Y.lexer=U.lex,Y.Tokenizer=H,Y.Hooks=K,Y.parse=Y,Y.options,Y.setOptions,Y.walkTokens,Y.parseInline,G.parse,U.lex;var X=e=>String(e).replace(/[*_`~[\]]/g,``).replace(/\([^)]*\)/g,e=>e.startsWith(`(#`)||e.startsWith(`(http`)?``:e).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,`-`).replace(/^-+|-+$/g,``)||`section`;function Ft(e){return{heading({tokens:t,depth:n,text:r}){let i=this.parser.parseInline(t),a=X(r);if(e.has(a)){let t=2;for(;e.has(`${a}-${t}`);)t++;a=`${a}-${t}`}return e.add(a),`<h${n} id="${a}">${i}</h${n}>\n`},link({href:e,title:t,tokens:n}){let r=this.parser.parseInline(n);return`<a href="${e}"${t?` title="${t}"`:``}${/^https?:\/\//i.test(e)?` target="_blank" rel="noopener"`:``}>${r}</a>`}}}function It(e){let t=new Nt({gfm:!0,breaks:!1});return t.use({renderer:Ft(new Set)}),t.parse(e||``)}function Lt(e){let t=[],n=new Set,r=!1;for(let i of String(e||``).split(`
`)){if(/^\s*```/.test(i)){r=!r;continue}if(r)continue;let e=/^(#{2,3})\s+(.+?)\s*#*\s*$/.exec(i);if(!e)continue;let a=X(e[2]);if(n.has(a)){let e=2;for(;n.has(`${a}-${e}`);)e++;a=`${a}-${e}`}n.add(a),t.push({id:a,level:e[1].length,title:e[2].replace(/[*_`~]/g,``).replace(/\[([^\]]+)\]\([^)]*\)/g,`$1`)})}return t}function Rt(e){let t=[],n=new Set,r={id:``,title:``,text:``},i=!1;for(let a of String(e||``).split(`
`)){/^\s*```/.test(a)&&(i=!i);let e=!i&&/^##\s+(.+?)\s*#*\s*$/.exec(a);if(e){t.push(r);let i=X(e[1]);if(n.has(i)){let e=2;for(;n.has(`${i}-${e}`);)e++;i=`${i}-${e}`}n.add(i),r={id:i,title:e[1].replace(/[*_`~]/g,``),text:``};continue}if(/^###\s+/.test(a)){let e=X(a.replace(/^###\s+/,``));if(n.has(e)){let t=2;for(;n.has(`${e}-${t}`);)t++;e=`${e}-${t}`}n.add(e)}r.text+=`${a}\n`}return t.push(r),t.filter(e=>e.text.trim()||e.title)}var zt=e=>String(e||``).replace(/```[\s\S]*?```/g,` `).replace(/^#+\s+/gm,``).replace(/\[([^\]]+)\]\([^)]*\)/g,`$1`).replace(/[*_`>|]/g,``).replace(/\s+/g,` `).trim(),Z=[{id:`start-here`,file:`01-start-here`,title:`Start here`,blurb:`What this handbook is, the five rules that matter most, and your first week.`,updated:`2026-10-24`},{id:`the-year`,file:`02-the-year`,title:`The year at PRA`,blurb:`Quarters, invoice runs, report periods, events, and the move to a new academic year.`,updated:`2026-12-23`},{id:`the-current`,file:`03-the-current`,title:`The Current, tab by tab`,blurb:`Signing in, roles, and what every page is for.`,updated:`2026-12-25`},{id:`fees`,file:`04-fees-and-invoices`,title:`Fees, invoices and receipts`,blurb:`The fee rules, how an invoice is made and sent, payments, receipts, proof and exports.`,updated:`2026-12-25`},{id:`students`,file:`05-students-and-enrollment`,title:`Students, families and enrollment`,blurb:`From an enquiry to a complete student record: leads, forms, statuses, trial students, IDs, documents, the checklist, incident reports.`,updated:`2026-12-25`},{id:`attendance`,file:`06-attendance-and-schedule`,title:`Attendance and the schedule`,blurb:`Taking the register, partial-day, trial and traveling students, ECAs, summaries and printouts; the timetable, rooms and booking a room; the staff log and cover for an absent teacher.`,updated:`2026-12-25`},{id:`reports`,file:`07-progress-reports`,title:`Progress reports`,blurb:`The five levels, the templates, who writes what, the writing rules, translation and printing, leavers and late joiners, and Upper Secondary.`,updated:`2026-12-25`},{id:`photos`,file:`08-photos-and-facebook`,title:`Photos and Facebook`,blurb:`The photo library, albums, the Photos tab and posts.`,updated:`2026-12-23`},{id:`assessments`,file:`09-assessments`,title:`Assessments library`,blurb:`The assessment papers on the shared drive and the Assessments tab.`,updated:`2026-12-23`},{id:`todo`,file:`10-to-do-and-claude`,title:`The To-Do tab`,blurb:`Tasks for the team and for Claude, and how staff ask for things.`,updated:`2026-12-23`},{id:`website`,file:`11-the-website`,title:`The website`,blurb:`pra.edu.vn in English and Vietnamese: where the text lives, how a change goes live, the forms.`,updated:`2026-10-24`},{id:`inbox`,file:`12-inbox-and-triage`,title:`The inbox and the triage`,blurb:`The shared admin@ inbox, the automatic sorting that runs each weekday, and its rules.`,updated:`2026-10-24`},{id:`google`,file:`13-google-workspace`,title:`Google Workspace and domains`,blurb:`Staff and student accounts, parent groups, the admin addresses, the domains.`,updated:`2026-10-16`},{id:`behind`,file:`14-behind-the-scenes`,title:`Behind the scenes`,blurb:`Where the code and the data live, how a change is deployed, database updates, backups, local testing.`,updated:`2026-12-23`},{id:`claude`,file:`15-working-with-claude`,title:`Working with Claude`,blurb:`How the work gets done: sessions, skills, memory, agents and routines; what Claude may and may not do.`,updated:`2026-10-24`},{id:`rules`,file:`16-rules-and-wording`,title:`Rules and wording`,blurb:`The standing rules: never "school", one-page reports, plain copy, natural Vietnamese, and the rest.`,updated:`2026-10-24`},{id:`open`,file:`17-known-problems`,title:`Known problems and open items`,blurb:`What is fragile, what is unfinished, and what to watch.`,updated:`2026-12-23`},{id:`glossary`,file:`18-glossary-and-people`,title:`Glossary and who is who`,blurb:`The words used here and the people behind the names.`,updated:`2026-12-23`},{id:`updating`,file:`19-keeping-this-handbook`,title:`Keeping this handbook up to date`,blurb:`How a chapter is changed and when to go through it.`,updated:`2026-10-20`},{id:`lessons`,file:`20-lessons`,title:`Lessons`,blurb:`How teachers ask for a lesson or a game from the book pages, what comes back, the statuses, and running the queue.`,updated:`2026-12-23`}],Bt=Object.assign({"./01-start-here.md":g,"./02-the-year.md":_,"./03-the-current.md":v,"./04-fees-and-invoices.md":y,"./05-students-and-enrollment.md":b,"./06-attendance-and-schedule.md":ee,"./07-progress-reports.md":te,"./08-photos-and-facebook.md":ne,"./09-assessments.md":re,"./10-to-do-and-claude.md":ie,"./11-the-website.md":ae,"./12-inbox-and-triage.md":oe,"./13-google-workspace.md":se,"./14-behind-the-scenes.md":ce,"./15-working-with-claude.md":le,"./16-rules-and-wording.md":ue,"./17-known-problems.md":de,"./18-glossary-and-people.md":fe,"./19-keeping-this-handbook.md":pe,"./20-lessons.md":me}),Q=e=>Bt[`./${e.file}.md`]||``,Vt=e=>Lt(Q(e)),Ht=e=>Z.findIndex(t=>t.id===e.id);function Ut(e){let t=String(e).toLowerCase().split(/\s+/).filter(Boolean);if(!t.length)return[];let n=[];for(let e of Z)for(let r of Rt(Q(e))){let i=zt(r.text),a=`${r.title} ${i}`.toLowerCase();if(!t.every(e=>a.includes(e)))continue;let o=i.toLowerCase().indexOf(t[0]),s=Math.max(0,o-70),c=(s>0?`…`:``)+i.slice(s,s+180).trim()+(i.length>s+180?`…`:``);n.push({chapter:e,id:r.id,title:r.title||e.title,snippet:c})}return n}var $=a(),Wt=(e,t)=>{let[n,r,i]=String(e).split(`-`).map(Number);return new Date(n,r-1,i).toLocaleDateString(t===`vi`?`vi-VN`:`en-GB`,{day:`numeric`,month:`long`,year:`numeric`})};function Gt(){let{t:e,lang:t}=m(),{chapter:a}=l(),[o]=d(),s=i(),[u,g]=(0,h.useState)(``),_=a===`all`,v=_?null:Z.find(e=>e.id===a)||Z[0],y=u.trim().length>=2?Ut(u):null;(0,h.useEffect)(()=>{!_&&v&&a!==v.id&&s(`/handbook/${v.id}`,{replace:!0})},[_,v,a,s]);let b=(e,t)=>{g(``),s(`/handbook/${e.id}${t?`?s=${encodeURIComponent(t)}`:``}`)};return(0,$.jsxs)(`div`,{className:`space-y-5`,children:[(0,$.jsxs)(f,{title:e(`handbookTitle`),subtitle:e(`handbookSubtitle`),children:[(0,$.jsx)(p,{value:u,onChange:g,placeholder:e(`hbSearch`),className:`no-print w-64`}),(0,$.jsxs)(`button`,{type:`button`,className:`btn-secondary no-print`,onClick:()=>window.print(),title:e(_?`hbPrintAll`:`hbPrint`),children:[(0,$.jsx)(r,{size:16}),` `,(0,$.jsx)(`span`,{className:`hidden sm:inline`,children:e(_?`hbPrintAll`:`hbPrint`)})]})]}),(0,$.jsx)(`div`,{className:`no-print lg:hidden`,children:(0,$.jsxs)(`select`,{className:`input`,value:_?`all`:v?.id,onChange:e=>e.target.value===`all`?s(`/handbook/all`):b(Z.find(t=>t.id===e.target.value)),children:[Z.map((e,t)=>(0,$.jsxs)(`option`,{value:e.id,children:[t+1,`. `,e.title]},e.id)),(0,$.jsx)(`option`,{value:`all`,children:e(`hbAll`)})]})}),(0,$.jsxs)(`div`,{className:`flex items-start gap-6`,children:[(0,$.jsx)(`aside`,{className:`no-print sticky hidden w-60 flex-none self-start lg:block`,style:{top:`calc(var(--header-h, 56px) + 1rem)`},children:(0,$.jsxs)(`div`,{className:`card max-h-[calc(100vh-var(--header-h,56px)-2.5rem)] overflow-y-auto p-2`,children:[(0,$.jsxs)(`div`,{className:`flex items-center gap-2 px-2 pb-2 pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400`,children:[(0,$.jsx)(n,{size:13}),e(`hbChapters`)]}),(0,$.jsx)(`ol`,{className:`space-y-0.5`,children:Z.map((e,t)=>{let n=!_&&!y&&v?.id===e.id;return(0,$.jsx)(`li`,{children:(0,$.jsxs)(`button`,{type:`button`,onClick:()=>b(e),className:`flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] leading-snug transition-colors ${n?`bg-pra-blue font-semibold text-white`:`text-slate-700 hover:bg-slate-100`}`,children:[(0,$.jsx)(`span`,{className:`w-5 flex-none tabular-nums ${n?`text-white/70`:`text-slate-400`}`,children:t+1}),(0,$.jsx)(`span`,{children:e.title})]})},e.id)})}),(0,$.jsx)(`div`,{className:`mt-2 border-t border-slate-100 pt-2`,children:(0,$.jsxs)(c,{to:`/handbook/all`,className:`flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] ${_?`bg-slate-800 font-semibold text-white`:`text-slate-600 hover:bg-slate-100`}`,children:[(0,$.jsx)(r,{size:14}),e(`hbAll`)]})})]})}),(0,$.jsx)(`div`,{className:`min-w-0 flex-1`,children:y?(0,$.jsx)(Jt,{results:y,query:u,onOpen:b,t:e}):_?(0,$.jsx)(qt,{lang:t,t:e}):(0,$.jsx)(Kt,{chapter:v,section:o.get(`s`),lang:t,t:e,onOpen:b})})]})]})}function Kt({chapter:e,section:t,lang:n,t:r,onOpen:i}){let a=(0,h.useMemo)(()=>It(Q(e)),[e]),c=(0,h.useMemo)(()=>Vt(e),[e]),l=(0,h.useRef)(null),d=Ht(e),f=Z[d-1],p=Z[d+1];(0,h.useEffect)(()=>{let e=t&&l.current?.querySelector(`#${CSS.escape(t)}`);e?e.scrollIntoView({block:`start`}):window.scrollTo(0,0)},[e,t,a]);let m=e=>{let t=l.current?.querySelector(`#${CSS.escape(e)}`);t&&t.scrollIntoView({block:`start`,behavior:`smooth`})};return(0,$.jsxs)(`article`,{className:`card hb-chapter p-6 sm:p-8`,children:[(0,$.jsx)(`div`,{className:`mb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-pra-blue`,children:r(`hbChapterN`,{n:d+1})}),(0,$.jsx)(`h2`,{className:`text-2xl font-black tracking-tight text-slate-900 sm:text-3xl`,children:e.title}),(0,$.jsx)(`p`,{className:`mt-1.5 text-sm text-slate-500`,children:e.blurb}),(0,$.jsx)(`div`,{className:`mt-1 text-xs text-slate-400`,children:r(`hbUpdated`,{date:Wt(e.updated,n)})}),c.filter(e=>e.level===2).length>1&&(0,$.jsxs)(`nav`,{"aria-label":r(`hbInThisChapter`),className:`no-print mt-5 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3`,children:[(0,$.jsx)(`div`,{className:`mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400`,children:r(`hbInThisChapter`)}),(0,$.jsx)(`ol`,{className:`columns-1 gap-6 text-sm sm:columns-2`,children:c.filter(e=>e.level===2).map(e=>(0,$.jsx)(`li`,{className:`break-inside-avoid`,children:(0,$.jsxs)(`button`,{type:`button`,onClick:()=>m(e.id),className:`flex items-start gap-1 py-0.5 text-left text-slate-700 hover:text-pra-blue`,children:[(0,$.jsx)(u,{size:14,className:`mt-1 flex-none text-slate-300`}),e.title]})},e.id))})]}),a.trim()?(0,$.jsx)(`div`,{ref:l,className:`hb-prose mt-6`,dangerouslySetInnerHTML:{__html:a}}):(0,$.jsx)(`p`,{className:`mt-6 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-400`,children:r(`hbEmpty`)}),(0,$.jsxs)(`div`,{className:`no-print mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-sm`,children:[f?(0,$.jsxs)(`button`,{type:`button`,className:`btn-ghost`,onClick:()=>i(f),children:[(0,$.jsx)(s,{size:15}),` `,f.title]}):(0,$.jsx)(`span`,{}),p?(0,$.jsxs)(`button`,{type:`button`,className:`btn-ghost`,onClick:()=>i(p),children:[p.title,` `,(0,$.jsx)(o,{size:15})]}):(0,$.jsx)(`span`,{})]})]})}function qt({lang:e,t}){return(0,h.useEffect)(()=>{window.scrollTo(0,0)},[]),(0,$.jsx)(`div`,{className:`space-y-6`,children:Z.map((n,r)=>(0,$.jsxs)(`article`,{className:`card hb-chapter p-6 sm:p-8`,children:[(0,$.jsx)(`div`,{className:`mb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-pra-blue`,children:t(`hbChapterN`,{n:r+1})}),(0,$.jsx)(`h2`,{className:`text-2xl font-black tracking-tight text-slate-900`,children:n.title}),(0,$.jsx)(`p`,{className:`mt-1.5 text-sm text-slate-500`,children:n.blurb}),(0,$.jsx)(`div`,{className:`mt-1 text-xs text-slate-400`,children:t(`hbUpdated`,{date:Wt(n.updated,e)})}),(0,$.jsx)(`div`,{className:`hb-prose mt-6`,dangerouslySetInnerHTML:{__html:It(Q(n))}})]},n.id))})}function Jt({results:e,query:t,onOpen:n,t:r}){return(0,$.jsxs)(`div`,{className:`card p-5 sm:p-6`,children:[(0,$.jsx)(`div`,{className:`text-sm text-slate-500`,children:e.length?r(`hbResults`,{n:e.length,q:t.trim()}):r(`hbNoResults`,{q:t.trim()})}),(0,$.jsx)(`ul`,{className:`mt-3 divide-y divide-slate-100`,children:e.map(e=>(0,$.jsx)(`li`,{children:(0,$.jsxs)(`button`,{type:`button`,onClick:()=>n(e.chapter,e.id),className:`block w-full py-3 text-left hover:bg-sky-50/60`,children:[(0,$.jsx)(`div`,{className:`text-[11px] font-bold uppercase tracking-wider text-pra-blue`,children:e.chapter.title}),(0,$.jsx)(`div`,{className:`mt-0.5 font-semibold text-slate-800`,children:e.title}),(0,$.jsx)(`div`,{className:`mt-0.5 text-sm text-slate-500`,children:e.snippet})]})},`${e.chapter.id}:${e.id}`))})]})}export{Gt as default};