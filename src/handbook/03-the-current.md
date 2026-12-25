The Current is PRA's own web app for the office and the teachers: students, attendance, invoices, progress reports, leads, enrollment forms, photos and the task list. This chapter covers signing in, who can see what, and every page in the order the menu lists them. Open it when you are new to the app, when you give someone access, or when someone leaves. Each page has its own chapter for the detail; the links are at the end of each part.

## What The Current is

The Current runs in a web browser at https://current.pra.edu.vn, on a laptop or a phone (the register and the phone menu are built for thumbs). It is one web page that talks straight to a database run by a company called Supabase. That database is shared with another PRA app, the student Dashboard, which is why every table in it starts with `adm_`. PRA has no server of its own apart from one small function that posts photos to Facebook. The page is hosted for free on GitHub Pages; the code is in `C:/Users/sbowe/admin` on the laptop that holds the code, and on GitHub as BowenPRA/admin. A change to how the app works is a change to that code followed by a deploy (see [Behind the scenes](#/handbook/behind)). The app replaced the Google Sheets invoices in September 2026, the Inquiries Tracker spreadsheet on 30 September 2026, Jotform for enrollment on 30 September 2026, and the Team To-Do spreadsheet on 1 October 2026.

## Signing in

- The address is https://current.pra.edu.vn. The old address https://bowenpra.github.io/admin/ forwards there.
- Page addresses contain `#/`, for example https://current.pra.edu.vn/#/invoices. That is normal. A link such as https://current.pra.edu.vn/#/todo?task=23 opens task 23 on the To-Do page.

1. Open https://current.pra.edu.vn.
2. Type your PRA email in full (name@pra.edu.vn) and your password.
3. Press **Log in**.

- Always type the full email. If a short name is typed, the app tries the login pattern of the Dashboard app, which office accounts do not use.
- There is no "forgot password" link in the app. When someone forgets their password, Claude gives them a new temporary one with the account script (see "Giving someone access" below).
- If you are already signed in, the page goes straight on without asking for your password. Until 2 November 2026 it showed the form anyway to anyone who came in through a saved link or browser suggestion ending in `#/login`, so people typed a password they did not need, and teachers who had forgotten theirs looked locked out.

### When someone cannot sign in

1. Ask them to open https://current.pra.edu.vn on the computer and browser they used before, with nothing typed after `.vn`. An earlier sign-in on that browser usually still works, and they can then change their password from the menu.
2. If the form appears, ask what the red message says. "Invalid login credentials" means the email or the password is wrong. "Email not confirmed" means the login was made on the Teachers page and never confirmed, because Supabase has **Confirm email** switched on. Both are fixed with a new temporary password from `--reset` (see "Giving someone access" below).
3. If they have to sign in every morning on one computer, that browser is deleting its own data. In Firefox: Settings → Privacy & Security → turn off **Delete cookies and site data when Firefox is closed**, and do not use a private window.

The database backup shows each person's last sign-in and devices, without the secret key. Failed attempts are not in the backup: they are in Supabase under Logs → Auth.

> **Ask Claude:** "Someone cannot sign in to The Current. Read the newest database backup and tell me when they last signed in and on which devices."

### Your menu and your password

Click your name at the foot of the menu on the left (on a phone, open the menu first). A small window shows **Signed in as** with your email, your role and one line on what it allows, **Change password** and **Log out**. **Log out** signs you out of this device only (since 3 November 2026); your phone or other computers stay signed in.

1. **Change password** opens a small window.
2. Type the new password twice. It needs at least 8 characters, and the two boxes must match.
3. Press **Save**. The message "Password changed" confirms it.

### English and Vietnamese

- The **English | Tiếng Việt** switch at the foot of the menu changes every label on the screen. When the menu is narrow it shows as **EN** or **VI**; click it to change.
- Invoices and progress reports have their own language, chosen on each document. The switch does not change them.
- Printouts have their own **English / Tiếng Việt** choice in their toolbar.
- The handbook is in English whichever way the switch is set.
- Many Vietnamese labels were written by Claude and have not all been read by Vietnamese staff. Every label calls students "học viên"; until 20 October 2026 about 40 older ones used the word for "pupil" that PRA avoids.

## Roles

Every login carries a role. The role decides which pages and buttons the app shows.

| Role (as the app names it) | Who has it on 15 October 2026 | What they see and do |
|---|---|---|
| Super Admin | Bowen | Everything. Only this role sees **Export to a folder** in Settings and may delete enrollment forms and their documents. |
| Head Teacher | Seth | Everything an Admin can, plus the Teachers page, Report settings, creating, publishing and translating progress reports. |
| Admin (Văn phòng) | Yvonne, Hien, Duyen, Nga (the accountant, added 8 October 2026) | Invoices, students, families, the fee settings, attendance for every year group, Leads, Enrollments, To-Do, Photos, Newsletter, Handbook. Progress reports only for a learning area the Teachers page gives them (Duyen has Technology and Art & Crafts in Year 1). |
| Teacher | David, Kiu, Solo, Caleb, Thanh, Tham N, Thắm V | Their own learning areas and homeroom parts of progress reports, attendance for the year groups they teach, Students read-only, Schedule and Assessments read-only, the Newsletter page. No Office pages. |
| View only | Anyone who signs in with no role and no Teachers row | Signed in but linked to nothing. If a Teachers row carries their email, the app treats them as a teacher. |
| Triage | triage@pra.edu.vn | Not a person. The inbox triage scripts sign in with it to add and update Leads and To-Do tasks and to read the parent lists. The app shows it as view only. |

- "Office accounts" in this handbook means Super Admin, Head Teacher and Admin together.
- For progress reports, "the head" is Super Admin, Head Teacher, or anyone whose Teachers row has **Head teacher (can edit every report)** ticked.
- A teacher's rights come from their row on the Teachers page: the learning areas ticked for each year group (for example English in Year 7) and the homeroom year groups. Attendance follows the same year groups.
- Mr. Chiến (Movement, Years 1 to 6) has no login on purpose. His Teachers row says "No login"; progress reports print his name and Mr. Seth gives his levels (Movement has a fixed description and no comments since 22 October 2026).

> **Rule:** the database enforces the same rights as the screen. Hiding a button is not the only protection: if an account without the right tries something, the database refuses it and the app shows the error. This is why giving someone a role is done with care, and why the public key built into the page does no harm.

> **Careful:** one of Bowen's personal email addresses is written into the code as a stand-by Super Admin for an account that has no role. It should come out before the handover. It is listed in [Known problems and open items](#/handbook/open).

## The menu

Every page you can open is listed in the menu down the left side of the screen, under a few headings. The page you are on is shaded blue. (Until 20 October 2026 the pages sat in a row of tabs along the top. The groups below date from 25 December 2026: no page changed its name or its address, some moved to another heading.)

| Heading | Pages | Who sees it |
|---|---|---|
| None, at the top | **Home**, **Students**, **Attendance**, **To-Do** | Everyone; To-Do for office accounts only |
| **Day to day** | Schedule, Cover, Authorized pickups, ECAs, Birthdays; for teachers also Trial calendar | Everyone; Authorized pickups for office accounts; ECAs for office accounts and for teachers who run an ECA this term |
| **Teaching** | Reports, Lessons, Assessments; for teachers also Newsletter | Everyone; Lessons for the people in its pilot |
| **Admissions** | Leads, Enrollments, Trial calendar | Office accounts |
| **Office** | Invoices, Staff log, Emails | Office accounts |
| **Outreach** | Newsletter, Weekly menu, Photos, Website | Office accounts |
| **Setup**, at the foot | Settings, Teachers (Super Admin and Head Teacher only), Signatures, Handbook | Office accounts; Signatures for everyone on the Teachers page too |

- **Click a heading to fold its pages away**, and again to bring them back. Each computer or phone remembers what you folded. For office accounts Setup starts folded. A folded group still shows the page you are on, and quick find opens any page, folded or not. In the narrow menu, click the line between two groups; three dots mean a folded group.
- The box above the pages, **Find a student…**, opens quick find: see [Finding a student quickly](#/handbook/the-current?s=finding-a-student-quickly).
- A heading with no page you may open is left out. A teacher sees no Admissions, Office or Outreach, and under Setup only Signatures.
- Under the pages come the **English | Tiếng Việt** switch and your name, which opens your own menu.
- On a laptop, the small round arrow button on the edge of the menu, beside the logo, makes the menu narrow: icons only, and each page's name shows when you point at its icon. The same button makes it wide again. Each computer remembers the choice. On a screen under 1,100 pixels wide the menu starts narrow.
- On a phone or a tablet the menu is hidden. Tap the three lines at the top left to open it. It closes when you pick a page, tap outside it, or press the cross.
- On a short screen the menu scrolls, and it scrolls itself to the page you are on. A soft shadow at its foot means there are more pages below.
- From 8:00 to 9:00 on a class day, **Attendance** glows amber with "by 8:45" beside it, as a reminder of the morning register. [Attendance and the schedule](#/handbook/attendance?s=taking-the-register) has the detail.
- **Unsaved work asks first.** When something you typed is not saved yet and you follow a link, open something with quick find or log out, a question asks whether to leave it behind. This holds for an invoice (a new one too), Settings, the wording under Emails, Schedule, Cover, Report settings and Upper Secondary, and for the newsletter when a save has failed. A window with boxes to fill in (a lead, a family, a teacher, an ECA, a payment, an incident) asks too when you click beside it, press Escape or use the cross; **Cancel** closes it at once. Only the browser's own Back button cannot be stopped; on Upper Secondary it saves the comments.
- The browser tab shows the name of the page you are on, for example "Invoices · The Current".
- A red band at the top of the page reading "Could not load data." with an error after it means the app could not read the database. Reload the page. If it stays, copy the whole message and give it to Claude.

## Finding a student quickly

Since 23 December 2026 one box finds any student from any page.

1. Click **Find a student…** at the top of the menu, or press **Ctrl K** (Cmd K on a Mac). In the narrow menu it is the magnifying glass; on a phone it is the magnifying glass at the top right.
2. Type part of what you know: the full name, the nickname, the legal first name, the student ID ("120" finds S0120), the family's name, or a parent's name, email or phone number. Accents and capitals do not matter: "bong" finds Bống. Names that start with what you typed come first, and enrolled students before pending and past ones.
3. Press **Enter** or click the student to open the student window. The arrow keys move up and down the list; **Esc** closes the box.

- Each line shows the photo, name, year group, ID and where the student stands: Enrolled, Starts 5 Jan, Trial 5 Jan, Left 17 Dec. When it was not the name that matched, the line says what did, for example "Parent: ...".
- Beside the list (on a phone, below it) is what people open next for the marked student: **Open record** and **Progress reports**, which lists that student's reports to open. Office accounts also have **Invoices**, **Enrollment form**, **Copy the parents' emails** and the phone numbers; clicking a number copies it. The **Tab** key goes to these.
- The pages of the menu are found by name in English or Vietnamese: "invoice" goes to Invoices.
- Office accounts also find leads and enrollment forms that have no student yet. These are read when the box opens; if one cannot be read, the box says so. A parent known only from a lead or a form leads to the student it belongs to.
- Before you type, the box lists the last six students opened on this computer.
- If a window with typing in it is open, the box asks before leaving it.

## The pages

### Home

- **What it is for:** a first look at the day. It is **Home** at the top of the menu; clicking the logo opens it too.
- **Office accounts see**, from the top (laid out again on 23 December 2026):
  - A greeting band with today's facts: classes still to register (or "No classes today" and the next class day, at a weekend or when PRA is closed), report parts left this quarter, who is on trial or traveling today, and the ECAs meeting today (or, in the week before a term, the day ECAs start). Click a fact to open its page.
  - Four buttons for the pages opened most: Take attendance, New invoice, Students and Progress reports.
  - **Waiting for someone**: one line for each thing that needs a person, with its number, and a click opens the place to do it. Enrollment forms to check, invoices past their due date (the line opens them on [Invoices](#/invoices)), trial emails to send, leads to follow up (and how many are new), messages from the website, new students with steps left on their checklist, students with nobody but their parents named to collect them (see [Authorized pickups](#/pickups)), newsletters to approve, To-Do tasks for you, late or to check, lessons (questions for you, ready to check, to build; for the people in the Lessons pilot), and students finishing this quarter. "Emails not going out" shows in red when the admin@ mailer has stopped. A line with nothing waiting is left out. If a list could not be read, the card names it.
  - **Today** if you are on the Schedule. With no classes today it is **Next class day**, with that day's lessons.
  - **Trial days and new students**, a day at a time. Trials that are over and wait for an answer come first, with **Set to Enrolled** and **Didn't join**. Today and the next day are open; later days are one line each with the names, and a click opens them. Each child has a photo, class, how long the trial is, the time or note, any allergy in red, and **Write the email** once for each family (amber when it is due).
  - **Attendance today** with one row per class (Done, In progress, Not taken yet), a click on a class opening its register; it is left out at a weekend or on a closed day; **Your reports**; the Invoiced, Collected and Outstanding totals in VND (void invoices left out); and the most recent invoices.
  - The super admin also sees one amber line when a backup failed or is too old (see [Backups](#/handbook/behind?s=backups)).
- **Teachers see:** the greeting band (with their own ECA when it meets today), Today's lessons (the next class day's when there are no classes today), Attendance today for their classes, trial days and new students for their classes (the next day is open when it is within a week), Your reports, and **Your classes** (each year group with its learning areas and what each still needs).

### Students

- **What it is for:** every student record and every family.
- **Main things you do:** add a student (**Add student**); open a student by clicking the row and change their details, status, dates or family; mark **Meals** Yes or No on the list; print **Class lists**; under **More**: **Load roster file…**, **Group into families**, **Add family** and **Export student list**; **Copy parent emails** for the rows shown.
- Two tabs, **Students** and **Families**. Status buttons: **Enrolled**, **Pending**, **Past**, **All**. Filters for year group, program, without a family, finishing this quarter, new students with steps to finish, and meals not answered.
- **Who sees it:** everyone; only office accounts can change anything. Teachers see "View only" at the foot.
- Deeper: [Students, families and enrollment](#/handbook/students).

### Attendance

- **What it is for:** the daily register and the attendance totals.
- **Main things you do:** on **Take attendance**, pick the day and a year group and tap **Present**, **Late** or **Absent** for each student, or **Mark everyone else present**; add a note or a trip. On **Summary**, read the totals for a month, a quarter or the year, and print them with **Print summary**.
- **Who sees it:** everyone. Office accounts take every year group; a teacher takes the year groups on their Teachers row.
- Deeper: [Attendance and the schedule](#/handbook/attendance).

### Birthdays

- **What it is for:** whose birthday is coming up. It is **Birthdays** in the menu, under **Day to day** ([open it](#/birthdays)).
- **Who uses it:** everyone on staff. A homeroom teacher starts on their homeroom class, another teacher on the classes they teach, the office on everyone; the list at the top right changes it.
- **Coming up** shows today, the next seven days, the rest of the month and the two months after. The months beside it, each with its number of birthdays, show one whole month, with the ones that have been faded.
- Each line says the day, the age the child turns and whether there are classes that day. Click a child to open their record.
- Only children who are here that day are listed: enrolled, or pending with a first day by then, and not past their last day. A child with no birthday on file is named at the foot of the page.
- **Homeroom teachers** have **Birthdays in (month)** on Home for their class: today's stands out, and in the last ten days of the month the next month follows. A birthday today is also on the greeting band of Home.
- Staff birthdays show to office accounts, for people whose birthday is on the staff log (**Office** → **Staff log** → **People**, the pencil, **Birthday**), without an age.

### Authorized pickups

- **What it is for:** who may collect each enrolled student, and who must not. It is **Authorized pickups** in the menu, under **Day to day** ([open it](#/pickups)).
- **Who uses it:** office accounts only, like the emergency contacts.
- **Main things you do:** find a child or a person by name, phone or class; **Add person**; change a person with the pencil; press **Family confirmed today** once the family has said the list is complete and right.
- A person who must not collect a child is in red at the top of the child's card.
- Deeper: [Students, families and enrollment](#/handbook/students), "Who may collect a child".

### ECAs

- **What it is for:** the after-class activities (3:30 to 4:15 in Quarter 2): each quarter's term, its activities, who is on each list, and a register for each session. Added 21 October 2026, in place of keeping the lists from the Google Form by hand.
- **Main things you do:** see which activity runs on which day (each weekday has its own colour) and every week of the term on the term calendar; open an activity's tile; on **Register** pick the session and tap **Present**, **Late** or **Absent**, or **Mark everyone else present**; on **Students** add students, move one to the waiting list or take one off; on **Summary** see each student's sessions; **Print register** for a paper copy. Office accounts also add a term (**New term**), change it (**Edit term**) and add or change activities (**Add activity**, **Edit activity**); teachers cannot.
- **Who sees it:** office accounts, and teachers who run an ECA this term. The teacher who runs an activity takes its register and changes its list; other activities are read-only for them.
- Deeper: [Attendance and the schedule](#/handbook/attendance?s=ecas).

### Incidents

**Not switched on yet** (23 December 2026): the page is built but not in the menu. It needs its database file run first.

- **What it is for:** injury and incident reports, about students and about staff. Added 3 November 2026 in place of the Word reports in the shared drive.
- **Main things you do:** write a report (**New student incident**, or **New staff incident** for office accounts); add the parent contact and the follow-up later; set it to **Closed** when nothing more needs doing; **Print** it on an A4 page in English or Tiếng Việt. Tabs **Students** and **Staff** (office accounts only); filters for status and type.
- **Who sees it:** everyone on staff. A teacher sees the student incidents they wrote and the ones about students in their classes. Staff incidents only office accounts write and see. Only office accounts delete.
- Deeper: [Students, families and enrollment](#/handbook/students?s=incident-reports).

### To-Do

- **What it is for:** the shared task list for the team and for Claude. It replaced the "Team To-Do & Issues Tracker" spreadsheet on 1 October 2026.
- **Main things you do:** add a task (title, details, who it is for, who asked, due date, priority, up to 10 files); add a note; change the status (To do, Doing, Waiting, To check, Done) with the pill on the row. Tabs: **For me**, **All**, **To check**, **Claude**, **Done**.
- Tasks have a number (#23). The inbox triage adds tasks from staff emails through its own account and cannot delete. Seth and Bowen may delete any task; anyone else only a task they added or asked for.
- **Who sees it:** office accounts.
- Deeper: [The To-Do tab](#/handbook/todo).

### Reports

Under **Teaching**.

- **What it is for:** writing, checking, publishing and printing the quarterly progress reports.
- **Main things you do:** pick the quarter and year group; find a student by name; open a report and write your parts (everything saves as you type), with the student's **Previous reports** beside them; see what is still to write; print a whole year group with **Print all** (English) or **Tiếng Việt (n)**. The head also has **Create reports** and, under **More**, **Translate** and **Report settings** (wording, periods, the five levels, learning areas, templates, learner skills, signature lines). The Super Admin also has **Report date** under **More**, which sets one date on every report of the quarter.
- **Who sees it:** everyone. What you can change depends on your Teachers row; only the head publishes.
- Deeper: [Progress reports](#/handbook/reports).

### Schedule

Under **Day to day**.

- **What it is for:** the 2026-2027 timetable: each class's week with its homeroom teacher and room, each teacher's week, and the duty roster.
- **Main things you do:** read it by **Classes**, **Teachers**, **Rooms** or **Duty**; **Print** it; book a room for a date. Office accounts can **Edit** it and **Save**. **Built-in schedule** puts back the timetable that ships with the app.
- The Schedule is where progress reports take the homeroom teacher's name from, and where Home takes "Today's lessons".
- **Who sees it:** everyone; office accounts edit.
- Deeper: [Attendance and the schedule](#/handbook/attendance?s=the-schedule).

### Assessments

Under **Teaching**.

- **What it is for:** a searchable list of the Cambridge and PRA assessment papers for Years 1 to 9 in Maths, Science and English.
- **Main things you do:** search; switch between **My classes** and all; filter by class, subject, year and type; open a paper. Every file opens on the PRA shared Google Drive (Program curricula › Assessments Library), so only members of that shared drive can open it. The app holds only the list.
- **Who sees it:** everyone.
- Deeper: [Assessments library](#/handbook/assessments).

### Newsletter

Under **Outreach** for office accounts, under **Teaching** for teachers.

- **What it is for:** writing the two weekly newsletters, The Palm River Post (to all parents and all staff) and the Early Years newsletter (to Early Years parents and all staff), which go out from admin@ on Fridays at 16:30.
- **Main things you do:** **New issue** for a Friday (the page offers the next Friday of a week with classes, so after the winter break it is the first Friday back); write the sections in English, then the Vietnamese; preview it as the website page, the email and the PDF; then **Publish or schedule…**.
  - **Schedule…** picks a day and time (it starts at the issue's Friday, 16:30). Seth or Bowen approves it; when one of them schedules it, that is the approval. Ten minutes before the time the page goes on pra.edu.vn, and at the time the mailer in admin@ emails it to the edition's parent group and allstaff@, with both PDFs. While it waits, the issue shows **Waiting for approval** or **Goes Fri …, 16:30**.
  - While a schedule waits, the issue cannot be deleted, and **Take off the website** and **Save the email in Gmail** are hidden: the email would go anyway, without its page, photos or PDFs. Press **Cancel the schedule** first (under the **Goes …** button). Taking an issue off the website also breaks the photos and PDF links in emails already sent with it; the confirm box says so.
  - **Publish now** works as before: the page goes up at once and the email is saved in admin@'s Gmail Drafts for a person to send.
  - **Publish the changes now**, on an issue whose scheduled email has already gone to families, updates the page and the PDFs and saves no Gmail draft, so nobody sends a second email by mistake. The window says so. **Save the email in Gmail** in the same window still makes a draft if you want one.
  - Two amber lines can show in the Publish and Schedule windows. Neither stops you. One says how many parts have Vietnamese by Claude that nobody has read. The other shows when the email is over 90 KB: Gmail hides what comes after about 102 KB, which is the end of the Vietnamese half, so shorten a part or take out a few photos.
  - While a photo in the issue is still to be checked, the editor shows **The no-photo list**: the students whose enrollment form says photos are for private use only, and the children on such a form that is not linked to a student, by the name on the form, marked **from a form**. A family who said no on paper or by message may not be on it.
  - **Send a test…** (beside Publish, at any stage, and on a scheduled issue) emails the issue to staff only: to you, or up to six @pra.edu.vn addresses, with "[Test]" in front of the subject and a yellow box on top with your name and an optional note ("Check the Vietnamese in the Kindergarten section"). It arrives within five minutes. While writing, it is the issue as it is now, with its photos (they show for a week) and no PDFs. Once scheduled, you can choose the scheduled email exactly as it will go, PDFs attached: read that one on your phone before approving. The link to the website page works once the issue is on the website. At most ten tests an hour each. In a test of an issue still being written, a part with no Vietnamese yet shows a short grey note in the Vietnamese half, not the English a second time.
  - The email opens with two buttons in its coloured band, **Read it online** (the English page) and **Đọc trên web** (the Vietnamese page). Pages opened from them count under "From email" in the issue's readers.
  - A section takes up to four photos, a **Photos** part up to eight. Since 23 December 2026 every photo keeps its own shape on the website page and in the PDF, as it already did in the email: the photos of a row have the same height and nothing is cut off. (Before, the page and the PDF cropped every photo to a wide frame, and tall photos lost heads.) The PDF makes its rows a little lower when that saves a page. In the email, portraits sit with portraits and landscapes with landscapes, so photos can move a little from their order in the issue.
  - **Stands beside** (since 23 December 2026): in a section with small headings, such as Nursery and Kindergarten, each photo has a small list under it with those headings. Choose one and the photo stands next to that paragraph on the page, in the PDF and in the email (under it on a phone). **Under the whole section** puts it at the end. If the heading is reworded later, choose it again.
  - **The cover:** click the faces on it, so crops keep them. A tall cover is trimmed round that point in the email and the PDF, so a phone shows the first sentence under it; the website shows the whole photo. A photo from an album brings its own point along.
  - When you add a photo by hand, **From the Photos tab** opens the album of the issue's own week, and photos the issue shows already are marked **In this issue**.
  - On the website page and in the PDF, a section that is one short bullet list shows as a checklist with a tick by each line, and a list of dates shows as calendar leaves. Text written above the list stays above it and text written below stays below, and the date and time line and the button show as on any other section (since 10 December 2026; before, text after the list moved above it and the date line was left out).
  - Changes made after scheduling are not in the email. The window says so and offers **Schedule again**. Times are Hội An time, whatever the computer is set to. Publishing by hand stops with a message while a schedule waits, even one made on another computer.
- **Ask Claude to check** (office accounts, any time before the issue is scheduled; since 3 December 2026). The window has four ticks, **Check the English**, **Fix the formatting** (since 11 December 2026), **Suggest photos** (since 23 December 2026) and **Write the Vietnamese**, and a box for anything Claude should know. Claude usually starts within a few minutes and takes about ten. You can go on working: what it writes appears by itself, and whoever asked gets an email when it has finished.
  - **The Vietnamese:** Claude writes it for every part that has none, or whose English changed since it was translated. Vietnamese a person wrote that still fits is left alone. Each part Claude writes shows **Vietnamese by Claude** until someone presses **Read, it's fine** beside it or edits that Vietnamese. Have a Vietnamese member of staff read it, or send them a test, before it goes out.
  - **The English:** Claude never changes its words. Its suggestions sit at the top of each part, as word-by-word changes with a short reason: **Use this** puts the change in, with Claude's Vietnamese for it (Vietnamese someone has corrected since stays); **Keep mine** puts it away. Claude learns from both.
  - **Formatting** (since 10 December 2026): Claude also suggests formatting where it helps families read: bullets for a list typed with dashes or line breaks, the one thing families must do (and by when) in bold, every line of a list of dates starting the same way so the page shows calendar leaves, a sentence in bold on its own line that would show as a small heading, and a date and time line filled in from the text when it is empty. A formatting change shows as the text will look; when the words stay the same, it shows **Now** beside **With the change**. Claude leaves formatting that already reads well.
  - **Fix the formatting** (the third tick, since 11 December 2026; ticked by itself): Claude makes those formatting changes itself instead of suggesting them, in each part's text and in its Vietnamese, so both look alike. Every word stays exactly as you wrote it: the database compares the words before and after and refuses the change if one differs (a "-" or "•" typed at the start of a line may become a bullet). A change that needs words, such as filling in an empty date line, still comes as a suggestion. Each part it changed shows **Formatting by Claude**: **Undo** puts back what was there (it shows only while nobody has changed that text since), and **Looks fine** puts the mark away. Claude learns from the parts you undo. A text you change while Claude is working keeps your formatting.
  - **Suggest photos** (since 23 December 2026; ticked by itself while the issue has no photos). Claude looks at the photos in the [Photos tab](#/photos) from the albums of the two weeks before the issue's Friday, only those checked against the no-photo list and still listed, and reads the issue. It suggests a cover, photos for the sections (each beside the small heading it shows) and one or two sets for the rest of the week. The window says how many checked photos this week has. If this week's are not in the Photos tab yet, or not checked, it says so in amber and the tick is off, because Claude could then only choose from last week's photos, most of which families have seen: add the week's photos and check them first. With no photos at all the tick is grey.
    - The suggestions show under the issue as small pictures. **Use these** puts the photos of one place in, **Use all of these** puts them all in, and **Keep mine** puts a suggestion away. Press a picture first to leave that one out. Claude never puts a photo in the issue itself.
    - It uses no photo twice, avoids two photos of the same moment, and says which class had no photo. Look through the preview afterwards: move, remove or swap photos as usual. Claude learns from what you used, and from what you chose instead.
    - The no-photo list is always a person's check. The database refuses an album photo that is not checked or was taken out of its album, whether Claude suggests it or someone adds it by hand.
  - **The panel under the issue** says **Waiting for Claude** (with **Cancel**), then **Claude is checking this issue** (with **Ask again** if a run has not finished after 90 minutes), then what it did: how many suggestions are left, which parts' Vietnamese still need reading, anything **To confirm** (a date the academic calendar does not have, a name spelled two ways), and a subject line if it has a better one.
  - Under **English is done**, **Claude** is also a choice for who writes the Vietnamese. No To-Do is made.
  - **Early Years: Draft from the teachers' answers** (one more tick, at the top of the same window, on Early Years issues only; ticked by itself while the issue is still mostly empty). Claude reads that week's [Early Years questions](#/newsletter/questions) answers and writes the opening, a section for Nursery and one for Kindergarten (a small heading for each area answered), Cooking (from the one answer Seth writes for both classes) and Family Reminders (from the Reminders and Looking Ahead answers and this week's Post), in the shape of the last published issue. It writes only into empty boxes and new sections: anything already written stays as it is. Tick **Suggest photos** too for photos beside the new sections. An area nobody answered is left out and listed under **To confirm**. Ask after the answers are in, by the end of Thursday.
  - It is a Claude routine in the cloud, not a person: see [Behind the scenes](#/handbook/behind?s=the-newsletter-routine).
- Seth and Bowen see a line at the top of the Newsletter page, and on their Home page, when an issue is waiting for them. Each also gets a short email asking them to approve it.
- The page was added on 16 October 2026 and follows the layout of Seth's Google Doc "Weekly Newsletters 2026-27". Some parts (class corners, dates, reminders) are hidden for now. Since 22 October 2026 publishing starts a website build, and the issue's page is up about two minutes later.
- **Early Years questions** (the button at the top of the page; since 22 October 2026). Each week the Nursery and Kindergarten teachers answer a short form about their class, by the end of Thursday (Friday at noon until 13 November 2026), as they did in the "Nursery Qs" and "Kindy Qs" tabs of Seth's Google Doc. The questions are Seth's, grouped by the areas of the Early Years report (Communication & Language, Math Topics, Understanding the World, Applied English, Cooking, Physical Development, Expressive Arts & Design, and Growing Together for the learner skills), plus the week's focus, Looking Ahead and Reminders for the newsletter. The section names are the newsletter's headings, and they present each area as English: Maths is "Numbers & Reasoning" and Kindergarten's science section is "Investigate & Describe" (since 27 October 2026; the Vietnamese names are unchanged).
  - Pick the class and the week (each week shows how many sections are answered). Every box saves by itself. A section says who usually answers it (the area's teacher on the Teachers page, or the homeroom teacher) and is marked **Yours** for that teacher, but anyone on staff can write in any box.
  - **Cooking is one answer for both classes** (23 December 2026): Mr. Seth writes it once, under Nursery or Kindergarten, and it shows and counts under both. Changing it in either place changes it for both. Until then it counted only where it was written, so the other class looked unfinished.
  - **The reminder** (23 December 2026). At 15:00 on Thursday, each person who still has sections with no answer gets one email, in English and Vietnamese, naming those sections, with a link. When Friday has no classes it goes on Wednesday; nothing goes in a break, or once that week's issue is published. If something is still missing at 8:00 the next morning, Seth gets one email saying what and whose. Who answers a section comes from the Teachers page, so keep that right. Switch it off, or change who hears the next morning, under **Office** → **Emails** → **Office alerts**.
  - **Copy for the newsletter** copies the class's answers for the week, heading by heading. In an Early Years issue, **Teachers' answers** (beside "English is done") shows the same answers for that issue's week, with a Copy button on each section.
  - **By report area** shows one area of one class week by week for the whole quarter, with **Copy all weeks**: read it before writing that area's report comments.
  - Nursery and Kindergarten teachers get the page when they open Newsletter, and a line on their Home page saying how much of this week's form is answered. On the office list, the Early Years card for the coming Friday shows the same count.
  - The answers for Quarter 2, Weeks 1 and 2 were copied from the Google Doc on 22 October 2026 (supabase/updates-2026-10-22-ey-questions.sql). The questions themselves are in src/lib/newsletter/eyQuestions.js; changing one is a code change.
- **Who sees it:** office accounts write and publish. Teachers see the page under Teaching: Nursery and Kindergarten teachers get the Early Years questions there; other teachers are told the office writes the newsletter, with a link to the questions.
- There is no chapter for it yet. The website side is in [The website](#/handbook/website).

### Invoices

Under **Office**.

- **What it is for:** making, sending and tracking fee invoices, recording payments, and printing receipts.
- **Main things you do:** **New invoice** (the builder); open an invoice to edit it, make a **Gmail draft…**, **Mark as sent**, **Record payment** and **Print receipt**; change a status from the list; tick several and use **Set status…**, **Gmail drafts** or **Delete selected**; **Export Excel**; **Print summary**.
- **Who sees it:** office accounts.
- Deeper: [Fees, invoices and receipts](#/handbook/fees).

### Leads

Under **Admissions**.

- **What it is for:** every family who has asked about joining, one row per family, from first contact to enrolled or lost. It replaced the Inquiries Tracker spreadsheet on 30 September 2026.
- **Main things you do:** read the "From the website" panel at the top and mark messages done (each message shows whether its thank-you and the office alert went; **Emails** on the panel opens the wording and the outbox); change a family's stage; set the next step, who has it and a follow-up date; **Make the student records** when a family agrees; **Archive** families that have gone quiet; **Print summary**; **Add family**.
- The daily inbox triage adds and updates rows through its own account.
- **Who sees it:** office accounts.
- Deeper: [Students, families and enrollment](#/handbook/students?s=leads).

### Enrollments

Under **Admissions**.

- **What it is for:** the enrollment forms parents send from https://pra.edu.vn/admissions/enroll/. Each form arrives by itself and adds the child as a pending student, or links to an existing one.
- **Main things you do:** press **Review** on a family: what they wrote stands beside what the records will say, and one button adds the students, saves the changes and marks the forms checked (see [Reviewing the forms of a family](#/handbook/students?s=reviewing-the-forms-of-a-family)). Click a child's name to read the whole form, including the documents and ID details. A family that still needs a student record is first on the page and has a card on the office's Home.
- Each form shows at the top whether the family's thank-you and the alert to the office went. **Emails** (top right) holds the wording of the thank-you emails, who gets the alerts, and the outbox: every email The Current has sent or is waiting to send.
- **Who sees it:** office accounts. Only the Super Admin can delete a form.
- Deeper: [Students, families and enrollment](#/handbook/students?s=enrollment-forms).

### Emails

Under **Office**. Added on 22 October 2026.

- **What it is for:** everything The Current emails by itself from admin@. That is the thank-you to each family who sends a form on pra.edu.vn, the alert to Yvonne and admin@, scheduled newsletters and weekly menus and their tests, the reminder to teachers about the Early Years questions, and the notes to Seth and Bowen.
- **Main things you do:** read the **Outbox**, newest first. The filters are To families, Office alerts, Newsletters, Menus and Not sent; you can search an address or subject. Each email has **Open** (the form, the Leads page or the issue it is about), **See** (the email itself) and **Gmail** (the copy in admin@'s Sent). An email that did not go has **Send again**; it asks first when the email may have gone already ("Sending did not finish"). The line at the top says whether the mailer in admin@ is running; it checks in every five minutes. The other tabs hold the wording of the two thank-yous, with a preview, who gets the office alerts, and the switch for the Early Years reminder: change, then **Save the wording**.
- **Who sees it:** office accounts.
- Deeper: [Students, families and enrollment](#/handbook/students?s=the-emails-after-a-form), and [Behind the scenes](#/handbook/behind?s=the-mailer-in-admin) for the mailer.

### Photos

Under **Outreach**.

- **What it is for:** the curated photos of each event, their captions, the internal notes on the event, and the draft Facebook posts.
- **Main things you do:** **Upload event** from the laptop; check each photo against the no-photo list; choose a look and write captions; prepare posts and send them with **Post to Facebook…**; choose photos for the website; **Finish event** when it is done.
- **Who sees it:** office accounts.
- Deeper: [Photos and Facebook](#/handbook/photos).

### Weekly menu

Under **Outreach**. Added on 24 December 2026; before that Claude rebuilt the kitchen's menu by hand each Friday.

- **What it is for:** the lunch menu that families with meals at PRA get by email, in English and then in Vietnamese. It opens on the next week PRA is open; the arrows go to other weeks. The dates, the quarter and week, and days off on the academic calendar are filled in by themselves.
- **Main things you do:**
  1. **Attach the menu:** the kitchen's PDF, or a picture of it. You can also drop it on the page.
  2. **Ask Claude to read it.** Claude fills in every box in both languages, usually within ten minutes, and emails you when it has finished. Meanwhile the boxes are closed. You can also skip this and type the menu in.
  3. Read **To confirm with the kitchen** at the top. These are dishes that differ between the English and the Vietnamese, such as pineapple against chuối. Ask the kitchen, correct the box, then tick the line. Claude never chooses which side is right. **Small fixes Claude made** lists the spelling it corrected.
  4. **Preview** shows the email. **Send a test…** sends it to staff, up to six addresses.
  5. **Schedule…** sends it at a set time, normally the Friday before at 16:30. Any office account can do this; nobody has to approve it.
- **The boxes:** the English is above its Vietnamese, one dish on each line, in the same order. They save by themselves. A red box is empty in one language or both, and the menu cannot be scheduled until it is filled. A yellow box has something to look at. On a day PRA is closed, leave both snacks empty and say why in the lunch box.
- **Who gets it:** parents_menu@ and allstaff@, from admin@. The page cannot send it to anyone else. The parents_menu@ list follows the Meals answers on the student records.
- **After scheduling** the menu is closed: **Cancel the schedule** opens it again. Once it has been sent, a correction goes from Gmail.
- **If it goes wrong:** "Claude could not be started" or nothing after fifteen minutes: press **Cancel**, then ask again or type the menu in. A menu the mailer could not send within twelve hours of its time is not sent late: it shows in red with **Send it again**, and whoever scheduled it gets an email.
- **Who sees it:** office accounts and head teachers.
- Deeper: [Behind the scenes](#/handbook/behind?s=the-newsletter-routine) for how Claude reads it.

### Website

Under **Outreach**.

- **What it is for:** how many people visit pra.edu.vn, counted by Cloudflare Web Analytics on the website. Added on 24 October 2026; nothing is counted before that day.
- **Main things you do:** choose **Last 7 days**, **Last 30 days** or **Last 90 days**. The four numbers at the top are visits, page views, pages per visit and the share read in Vietnamese, with the change on the same number of days before them. Below: visits (or page views) per day, with a table under **Day by day as a table**; the most-read pages (VI marks a Vietnamese page); where visitors came from (Facebook, Google, Zalo, typed in); countries; devices. **Cloudflare** opens Cloudflare's own page for more detail.
- **Who sees it:** office accounts.
- Deeper: [The website](#/handbook/website?s=visitor-numbers).

### Settings

Under **Setup**.

- **What it is for:** the numbers and names the invoices are built from.
- **Main things you do:** **Fee schedule** (every price, the sibling discount, the deadlines); **Academic calendar** (class days per month and per quarter, the printed date ranges, transport months); **Bank account**; **Center details** (the names on invoices, email, address, the legal name and tax code for receipts); **Data export** (**Export Excel**, **Export student list**, **Import roster (Excel)**); **Export to a folder** (Super Admin only); **Save**; **Reset to defaults**.
- **Who sees it:** office accounts.

> **Careful:** Save writes the whole fee schedule and calendar at once. If two people have Settings open and both save, the second one wins and the first person's changes are gone. Change Settings one person at a time.

- Deeper: [Fees, invoices and receipts](#/handbook/fees) and, for the new academic year, [The year at PRA](#/handbook/the-year).

### Signatures

Under **Setup**. Added on 23 October 2026.

- **What it is for:** collecting one signature from each member of staff, so it can go onto documents. Since 23 October 2026 the progress reports print the homeroom teacher's and the Head of Academy's signatures beside their names on the signature lines (see [Progress reports](#/handbook/reports)); invoices and receipts do not print signatures.
- **Who is on it:** everyone active on the Teachers page (Mr. Chiến too, though he has no login), the office accounts, and anyone added with **Someone not on the list** (a person who signs PRA papers but has no account). The chip at the top counts how many have signed; **Not signed** lists who is left.
- **Signing on the touch-screen laptop:** tap a person's card (or **Sign**). The whole screen becomes a signing pad with their name under the line. They sign with a finger or the pen, then **Save signature**. **Undo** takes back the last stroke, **Clear** starts again. After saving, **Next:** opens the next person who has not signed, so the laptop can be passed round the staff room. Once the pen has touched the pad, touches from a hand resting on the screen are ignored.
- **From a photo:** **Upload**, then choose a photo or scan of the signature on plain white paper (JPG or PNG; an iPhone HEIC photo will not open, a screenshot of it will). The page takes out the paper and any shadows and keeps the ink. **Rotate** turns the picture; drag a box round the signature if there is anything else in the picture; the **Ink** slider keeps fainter lines (**Darker**) or drops grey marks (**Lighter**); **Colour** keeps the pen's colour or uses the same dark ink as a signature drawn on screen.
- **Sign again** or a new upload replaces the saved signature. The download button saves it as a PNG with a see-through background, for a Word document in the meantime. The bin deletes it.
- **Who sees it:** office accounts and head teachers see and change everyone's. A teacher sees only their own card, under **Setup** → **Signatures**, and can sign from their own laptop or phone.
- Each signature is kept in the database as a picture cropped to the ink (table adm_signatures); one drawn on screen also keeps its pen strokes, so it can be drawn again at any size or in another colour.

### Teachers

Under **Setup**.

- **What it is for:** who teaches what. Each teacher's row decides which parts of the progress reports they can write and which registers they can take.
- **Main things you do:** **Add teacher**; open a row to set the title, name, sign-in email (or "No login"), the **Head** flag, **Active**, the learning areas ticked per year group and the homeroom year groups; make a login for a teacher (see "Giving someone access"). "Who teaches what" lists every year group with enrolled students and flags any learning area with nobody, and any homeroom teacher on the Schedule who cannot yet write the homeroom parts. The buttons **Add n from 2026-27 schedule**, **Add n new classes from the schedule** and **Add n homerooms from the schedule** fill rows from the timetable.
- Office accounts are listed separately at the bottom. They are made by the account script, not on this page.
- **Who sees it:** Super Admin and Head Teacher.
- Deeper: [Progress reports](#/handbook/reports).

### Handbook

Under **Setup**.

- **What it is for:** this handbook. Search, read a chapter, **Print this chapter**, or open **The whole handbook** to print every chapter.
- **Who sees it:** office accounts. Teachers do not: it covers fees and the inner workings.
- Deeper: [Keeping this handbook up to date](#/handbook/updating).

## Printouts

Each printout opens with a toolbar (invoices, receipts and progress reports in a new tab, the rest in the same one): **Back**, the period or year group pickers, **English / Tiếng Việt** where it applies, and **Print**. To keep a copy, choose "Save as PDF" in the print dialog.

| What prints | Opened from | Who |
|---|---|---|
| Attendance summary: an overview sheet, then one register per year group with its notes (A4 landscape) | **Attendance** → **Summary** → **Print summary** | Everyone; teachers their own year groups |
| ECA register: one A4 page per activity with its students, allergies, a box per week (marks taken so far filled in) and the waiting list | **ECAs** → an activity → **Print register**, or **Print all registers** on the ECAs page | Everyone who can open ECAs |
| One incident: Injury report or Incident report, laid out like the old Word form, with its pictures | **Incidents** → an incident → **Print** | Everyone who can open that incident |
| Class lists: one A4 page per class with photo, birthday, allergies and health notes, who to call, emergency contacts and pick-up list, with anyone who must not collect the child in red | **Students** → **More** → **Class lists** (teachers: the **Class lists** button) | Everyone; teachers their own classes; emergency contacts and pick-up for office accounts only. Marked confidential |
| Fees summary: money received, invoiced, still owed and how late, for a month or the year | **Invoices** → **Print summary** | Office accounts |
| Admissions summary: enquiries, stages, sources, tours and calls, enrollment forms, follow-ups due | **Leads** → **Print summary** | Office accounts |
| One invoice, full screen | An invoice → **Open PDF** | Office accounts |
| A cash receipt (Phiếu thu), English and Vietnamese | An invoice → Payments → **Print receipt** | Office accounts |
| One progress report | A report → **PDF** | Everyone who can open that report |
| Every report of a year group and quarter, one page per student, one language | **Reports** → **Print all** or **Tiếng Việt (n)** | Everyone who can see that year group |
| The timetable | **Schedule** → **Print** | Everyone |

## Giving someone access

Every staff member also needs a Google account (name@pra.edu.vn) to receive email. That is separate from The Current; see [Google Workspace and domains](#/handbook/google).

### A teacher

A teacher's login is made on the Teachers page by the Super Admin or the Head Teacher.

1. **Setup** → **Teachers** → **Add teacher**. Type the title (Mr., Ms.), the name and their PRA email.
2. Tick the learning areas they teach in each year group, and their homeroom year groups. Press **Save teacher**.
3. Open their row again. At the bottom, open **Create a login for this teacher**.
4. Type a temporary password of at least 6 characters in **Temporary password** and press **Create login**. The message under it says whether the login was made.
5. Give the teacher the temporary password in person, not by email. They sign in and change it from the menu under their name.

- If the message says an account with this email already exists, the teacher already has a login and signs in with their own password.
- If it says no active teacher has this email yet, press **Save teacher** first, then open the row again.
- A teacher marked **Head teacher** is refused, because that login could open and change every report. Bowen makes it with the staff accounts script (next section).
- What the login may open is decided by its Teachers row, found by the email. If the row is removed or set inactive, the login has no rights. Logins made here since 23 December 2026 carry the role Teacher; older ones carry none and work the same.

### An office account

Office accounts (Admin, Head Teacher, Super Admin) are made with a script on the laptop that holds the code: `scripts/create-staff-accounts.mjs` in `C:/Users/sbowe/admin`. The list of office staff and their roles is written inside that script. The script creates any login that is missing with a temporary password, printed once, and sets everyone's role.

The script asks for the Supabase **secret** key. You type it yourself; Claude never types or sees it. The key is in Supabase (signed in as admin@palmriveracademy.edu.vn) under Project Settings → API Keys → Secret key. Today it is held by Bowen.

1. Ask Claude to add the person to the script's list with their PRA email and role (`admin`, `head` or `super_admin`).
2. Claude starts the script with `--dry-run` in the Terminal panel. You paste the key and read what would change.
3. Claude starts the real run in the Terminal panel. When it asks for the key, paste it there yourself.
4. Note the temporary password it prints and give it to the person in person. They change it from their menu.

The key shows on screen as you paste it, and the temporary password prints in the same tab. Claude does not read a tab once the key is in it, for the dry run too: read the result yourself and tell Claude what it says. On 20 October 2026 Claude read a dry run's output and the key reached the chat, so the key was due to be replaced (Supabase → Project Settings → API Keys).

The shared office inbox admin@palmriveracademy.edu.vn has its own Admin login, named Office, since 20 October 2026.

> **Ask Claude:** "Add a new Admin account to The Current for the PRA email I give you. Show me the dry run of the staff account script, then start the real run in my terminal so I can paste the secret key myself."

- The same script gives an existing login a new temporary password with `--reset` and the person's email. That is the answer to a forgotten password.

> **Ask Claude:** "A teacher has forgotten her password for The Current. Run the staff account script with --reset for the email I give you, in my terminal; I will paste the key."

- The office account list also exists in a second place in the code, `src/data/staff.js`, which decides who can be picked as the owner of a lead. On 15 October 2026 Nga was in the script but not in that file. When you add an office account, ask Claude to add it to both.
- On the command line, if Claude is not at hand, in PowerShell (the script then asks for the key):

```
node C:\Users\sbowe\admin\scripts\create-staff-accounts.mjs --dry-run
```

### The triage account

triage@pra.edu.vn is not a person. The inbox triage scripts sign in with it to read, add and update Leads and To-Do tasks (never delete), add files to tasks, read the website messages and read the parent lists for the Google Groups sync. It is made or renewed by a second script, `scripts/create-triage-account.mjs`, which also asks for the secret key and writes a login file that the triage scripts read, kept in the Admin Email folder on the laptop and never in the code. Do not delete it, do not give it a role in the staff script, and do not use it to sign in to the app. See [The inbox and the triage](#/handbook/inbox).

## When someone leaves

### A student

1. Open the student on **Students**.
2. In **Enrollment**, set the **Expected end date** to their last day. Once they have gone, set **Status** (at the top of the window) to **Past**.
3. Press **Save**.

> **Rule:** never delete a student who has attended. Deleting a student deletes every attendance mark and trip they ever had, with no undo. Their progress reports and enrollment form stay, but lose the link to them. Past keeps their history and takes them off the register, the reports and the parent mailing lists.

More in [Students, families and enrollment](#/handbook/students).

### A teacher

1. **Setup** → **Teachers**, open their row, untick **Active** and press **Save**. From that moment they cannot write report parts or take registers. Their name stays on the reports they wrote.
2. Remove their login. The app has no button for it: the login is deleted in Supabase under Authentication → Users, signed in as admin@palmriveracademy.edu.vn.
3. Their Google account is handled in [Google Workspace and domains](#/handbook/google).

> **Ask Claude:** "A teacher has left. Walk me through unticking her Teachers row and deleting her login in Supabase, and check nothing else in The Current still names her as a homeroom teacher."

### An office account

Ask Claude to take the person out of the staff account script and out of `src/data/staff.js`, then delete their login in Supabase under Authentication → Users. Reassign their open tasks on **To-Do** and their leads on **Leads** first, so nothing is left with nobody.

## The offline mode band

The Current can run without the database, keeping everything in that one browser. It is meant for trying things on the laptop. When it does, a yellow band at the top of the page reads "Offline mode: data is stored in this browser only.", you are signed in as "Offline admin", and your menu has **Preview as (offline only)** to see the app as any teacher.

- On your own laptop, while Claude is testing a change, the band is expected. Nothing typed there reaches the real records.
- On https://current.pra.edu.vn the band should never appear. If it does, the last deploy was built without the database settings (this happened on 14 September 2026, and on 19 October 2026 after the move to a new laptop). Do not type anything into it: it would be lost. Real records are safe in the database; the page cannot see them. Anything staff typed while the band was showing stays in their own browser only, so ask them to check and enter it again once the real site is back, and to reload the page.

> **Ask Claude:** "The live Current shows the yellow Offline mode band. Check the .env file on the laptop and deploy The Current again, then tell me when the live site shows the real data."
