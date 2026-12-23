The Lessons tab is where teachers ask for a lesson or a game for one of their classes. A lesson comes back as slides for class with a one-page plan, in the style of Bowen's Year 7 decks; a game comes back as a game for the whole class. (Older requests could also ask for a guided review, online practice or a printed worksheet; homework and online work will come back to the form later.) Teachers never use the Claude account: whoever runs PRA's Claude account works the queue and puts the links back on the request. This chapter is for teachers asking for a lesson and for the person running the queue.

## Where it is

- **Lessons** in the menu on the left, under Teaching, at https://current.pra.edu.vn/#/lessons.
- For now only Mr. Bowen and Mr. David see it (Bowen, 5 November 2026): Mr. David's Year 5 Maths is the first class to try it. Nobody else has it in the menu, on Home or in the student window, and opening the address shows only "Lessons is being tried with a few teachers first". The list is `LESSONS_PILOT` in `src/lib/lessons.js`: to open the tab to another teacher, add their login address there and deploy, then change this line.
- Inside the pilot, the page works as this chapter describes: teachers see their own classes, and office accounts and head teachers also see the queue.
- Lessons and PRA Learn are for **English, Maths, Science and Technology classes from Year 1 up** (Year 1 to Year 9 and Upper Secondary; Bowen, 6 November 2026). Every other class (Wellbeing, Movement, Cooking, Art and Craft and the rest, and all of Nursery and Kindergarten) has no class card here, is not in the request form or in Student logins, and is not listed on PRA Learn. The rule is `isLessonClass` in `src/lib/lessons.js` and `isLearnClass` in PRA Learn's `src/data/subjects.js`: change both together.
- A link such as `#/lessons?request=12` opens request 12.
- Built 5 November 2026. The database part is `supabase/updates-2026-11-05-lessons.sql`, run once by Bowen. Until it has run, the page says which file to run. The emails are a second file, `supabase/updates-2026-11-05-lessons-mail.sql`, run after it (see [Emails](#/handbook/lessons?s=emails)).

## Asking for a lesson

A teacher who has no requests yet sees two lines at the top of the tab saying how it works. On the Lessons tab each of your classes has a card: how many requests it has and where they are, the latest one, and three buttons.

- **New request** opens the form for that class (the class is already filled in; **Change** picks another). **New request** at the top of the page opens it with a class list.
- **Next lesson** opens the form filled in from your last request for the class: the same book, the next section with all its pages ticked (and the other book's pages for that section too, when the last request had both), a lesson or a game as last time, and the same length. After a request with several sections of a book it follows the last of them; after a book's last section it opens on that book and asks you to pick. The card says what it will ask for ("Next lesson asks for Unit 3.6 Changes in energy · pp. 109–113"), and the form says it again at the top. Check it and send.
- **About this class** (the line on the card) holds what the builder should know about the class. Fill it in once; see below.

The form is one screen (rebuilt 10 November 2026). Only the class and one thing to build from are required. Teachers can write in English or Vietnamese.

1. **Class, then Lesson or Game.** A lesson is slides for class with a one-page plan. A game asks **Which game?**: You choose (the default: the builder picks), Jeopardy, Word Wall, Which Is…?, Around the World.
2. **Book pages.** Pick the book, then the unit, then the section. The list holds Workbooks and Learner's Books only: the class's own year and subject first (already picked), then the same year's other books, then the same subject in nearby years. Books with a star are the ones named in About this class. When a section is picked, its pages appear as pictures, all ticked, with the printed page number under each:
   - untick a page you will not use (the tick in the corner);
   - **One more page** at either end adds the page before or after, ticked;
   - click a picture to see it large, with **Page before**, **Page after** and the tick;
   - when the same year and subject has a Workbook and a Learner's Book with the same section (5.3 in both), a button adds the other book's pages in one click: **Add the Workbook pages for 5.3**;
   - a lesson takes one section (picking another section replaces it; **Add another section** adds one instead); a game can take several sections, or **The whole unit**;
   - the cross on a book's pages takes them off.
3. **No book for it?** The line under the book pages opens the other ways to say what the lesson is from: photos of the pages or your own slides (drag them in, paste a screenshot, or pick them; pictures, PDFs and Office files, 25 MB each), Drive links (one a line), or the topic in a sentence.
4. **What do you want?** One box for the teacher's own words, in English or Vietnamese: what the lesson should do, what the class finds hard, what to include or avoid. It replaces the key words / finds hard / ideas / avoid boxes of the first form; requests that have those still show them.
5. **Teaching date** (optional) and **lesson length** (game length for a game).

**Save as draft** keeps it out of the queue. **Send** puts it in the queue. The teaching date decides where it sits in the queue, so give one when you know it. Closing the form without saving (a click beside it, Escape or the cross) asks first when something was filled in.

### Books and pictures

- The books are whatever scans are in the shared drive folder `Palm River Administration Drive/ACADEMIC/CURRICULUM/Workbooks`, named like "Year 7 Science Workbook.pdf" or "Year 7 Science Learner's Book.pdf". Their units, sections and page numbers are rows in `adm_sources`.
- A new scan appears in the form after the person running the queue runs the books script, `C:\Users\sbowe\pra-triage\lessons\books_sync.py`. It also makes the page pictures.
- The pictures are in the private storage bucket `adm-books`, one JPEG about 720 px wide per PDF page, at `<book id>/<PDF page as 4 digits>.jpg` (for example `wb-y7-science/0042.jpg`). PDF page = printed page + the book's page offset. Staff see them through links that last an hour; nobody outside the staff can open them.
- A page with no picture yet (a book not scanned, or the bucket not made yet) shows a grey tile with its number. The form still works; nothing is wrong.
- Offline testing has three books with sections (Year 7 Science Workbook, a made-up Year 7 Science Learner's Book with the same section numbers, Year 5 English Workbook) and drawn stand-in pages for the two Year 7 books.

### What is saved

The pages are saved on the request exactly as ticked, in `source.book_pages`: one entry per book and section, such as `{ "book_id": "wb-y7-science", "unit": "3", "section": "3.5", "pages": [59, 60, 61, 62] }` (printed page numbers; a whole unit has an empty section). The first entry is also written to the single `book_id`, `unit`, `section` and `pages` fields, which are all that requests from before 10 November 2026 have. The builder's script reads every entry (since 23 December 2026). The teacher's words are `details.instructions`, the game `details.game_type`. A lesson saves `wants` as slides, a game as game.

## About this class

Filled in once per class by its teachers (or the office) and shown inside every request for that class:

- the English level, in your words
- whether to add Vietnamese where it helps
- how many students have a device at home for online practice (all, most, some, few)
- the name to use in examples, for example "Mr. David"
- the books the class uses (they get a star in the book list)
- notes: routines, what works, what they enjoy

## What comes back

When the lesson is ready the request shows big buttons, one for each part: **Open slides**, **Print plan**, **Try the review**, **Practice**, **Worksheet**, **Game**, with a note from the builder when there is one. The review and the practice are on the students' site, PRA Learn (learn.pra.edu.vn, being set up). Once students start them, the request also shows how the class is getting on: see [Student logins and results](#/handbook/lessons?s=student-logins-and-results).

Open each part and look through it, then:

- **Approve** when it is right. The request is done and the links stay on it.
- **Ask for changes**, and say what should change. It goes back to the builder.

Messages on a request (comments, a question from the builder, your answer) are in the thread at the bottom of the request window.

## Publishing to PRA Learn

The guided review and the practice are put on PRA Learn by the builder, as part of building the pack. They go there closed: students cannot see them yet. The teacher checks them from the buttons on the request (**Try the review**, **Practice**), then opens the lesson for the class on PRA Learn, from the class page (**Class page on PRA Learn** on the request). Until then the request says "Not open to the class yet". Students sign in with the logins below.

## Emails

The Current emails people when a request needs them, through the same outbox as the other emails from admin@ (Office > Emails shows them). Each email is in English, then Vietnamese, and links straight to the request.

- **To the teacher** when the request is **Ready to check** (with a link for each part and the builder's note), and when the builder asks a **question** (with the question).
- **To the person running the queue** when a teacher **sends** a request (also a draft or a cancelled one sent again; sending the same one again within 30 minutes does not send a second email), and when a teacher **asks for changes** (with what they wrote).
- Nothing is emailed for Building, Done, Cancelled, a comment or an answer to a question.
- The queue address is a setting, the `lessons` row of the email settings: `{ "on": true, "to": "admin@pra.edu.vn", "teacher_on": true, "office_on": true }`. `to` is the address, `teacher_on` / `office_on` switch one side off, `on: false` stops them all. There is no box for it on the Emails page yet; Bowen changes it in Supabase (Table Editor, `adm_mail_templates`).
- An email problem never stops a request from saving.
- Database part: `supabase/updates-2026-11-05-lessons-mail.sql`, run once after the lessons file. It tests itself and undoes the test.

## Student logins and results

Students do the guided review and the practice on PRA Learn, learn.pra.edu.vn. Each student signs in the way they did on the old Dashboard: their nickname and a 3-digit secret code, which is their student number (S0024 signs in with 024). Their teacher prints both on a login card. The Lessons tab is where logins are made and where a request shows how the class did.

### Who can do it

- Office accounts, Seth and Bowen: every class.
- A teacher: the classes on their Teachers row, and the students of those year groups.
- The database and the function that makes logins check this again, so a page that shows a button to the wrong person still gets nothing.

### Making logins and printing the cards

- **Student logins** at the top of the Lessons tab opens the window for a class (pick it in the list). The same button is on each class card. For one student, the student window (Students, then the student) has a **PRA Learn login** line.
- A login belongs to the student, not the class: one login works in every class of their year group. Enrolled and Pending (trial) students can have one; Past students are not listed.
- **Make logins for the 3 without one** (or **Make logins for all 12** the first time) makes the missing ones. **Make login** on a row makes one. Nursery and Kindergarten students are not offered a login. Anyone whose login could not be made is listed above the table with the reason.
- The login name is the student's nickname in The Current, without accents, spaces or capitals: Goku signs in as `goku`, and a child can type it with or without accents. With no nickname, the first name is used. The secret code is the student number with the S and the extra zeros taken off, kept to 3 digits: S0006 is `006`, S0140 is `140`.
- Two students whose nicknames come out the same cannot both have it. The second is listed under the button with what to do: give one of them a different nickname (Students, then the student), then make the login again. A student with no nickname, first name or student number is listed the same way.
- Straight after logins are made, a yellow box shows the cards: press **Print 12 cards**. A lost card can be printed again at any time with **Reset code**, because the code never changes.
- One A4 page holds up to 24 cards; a smaller class gets bigger cards, and more than 24 print on more pages. Each card has the child's name, the login name, the secret code, the address learn.pra.edu.vn and two short instructions in English and Vietnamese. Cut along the dashed lines and keep the cards in class.
- The code is not a real secret: it is the student number, which is on invoices and is part of the student's Google address. Anyone who knows a child's nickname and number can sign in as them. Bowen chose this on 6 November 2026 so logins match the old Dashboard; a student login only reaches that student's own lessons and results.

### A lost card, a forgotten code, a student who leaves

- **Reset code** sets the secret code back to the student number, signs the student out of every device, and shows the card to print again. Use it for a lost card, or when something is wrong with a login.
- If a nickname changes in The Current, the login keeps the old name. To move it to the new one, ask Claude.
- **Disable** signs the student out and stops the login from working; their work on PRA Learn is kept. **Enable** undoes it. Disable a login when a student leaves or a card has gone to someone it should not have.
- The list also shows when each student last signed in, which is the quickest way to see who has not tried yet.

### Results on a request

When a request's review or practice is on PRA Learn, the request window shows **Students on PRA Learn** under the lesson's buttons:

- for the guided review and for the practice, how many students are done, started and not started, with a bar;
- the average score of each student's first finished try;
- the questions most often wrong the first time (up to five), in the words of the question;
- how many students cannot sign in yet (no login, or a disabled one);
- **Class page on PRA Learn**, which opens the class's page there with each student's results.

Until the teacher opens the lesson for the class on PRA Learn, it says "Not open to the class yet". Teachers see the results of their own classes; office accounts, Seth and Bowen see all of them.

### Before it works

PRA Learn's database part (`C:\Users\sbowe\learn\supabase\learn-schema.sql`) was run on 6 November 2026, and the `learn-accounts` function that makes the logins was deployed the same day (its README is in `C:\Users\sbowe\learn\supabase\functions\learn-accounts\`). Three things have to stay true for logins to work:

- The function's **Verify JWT** switch (Supabase > Edge Functions > learn-accounts > Settings) is off. The function checks every caller itself; with the switch on, Supabase refuses every teacher.
- learn.pra.edu.vn has its DNS record at P.A Vietnam: a `learn` CNAME pointing to `bowenpra.github.io.`, like `current`.
- The site is on GitHub Pages (repo BowenPRA/learn, custom domain learn.pra.edu.vn). To put out a new version, run `npm run deploy` in `C:\Users\sbowe\learn`; it refuses to build without the `.env` file, so the site never falls back to its demo.

If the Student logins window says logins cannot be made, check these first. In offline testing the logins and the results are made up, so all of it can be tried there.

## The statuses

Each status has its own colour, on the pill, the row's left edge and the buttons.

| Status | What it means |
|---|---|
| **Draft** | Saved but not sent, so not in the queue. It is under **My requests** for the person who made it, and in the **Drafts** tab for the office and head teachers. Other teachers cannot see it. |
| **Sent** | In the queue, not started. You can still change or cancel it. If someone starts on it while you are changing it, your change is saved and the page asks you to write a message. |
| **Building** | The lesson is being made. |
| **Question for you** | The builder asked something. Your answer sends the request back to them. The office sees this as "Waiting on the teacher". |
| **Ready to check** | Built. Look through it, then approve it or ask for changes. |
| **Changes asked** | Your changes are with the builder. |
| **Done** | Approved. |
| **Cancelled** | Withdrawn. It can be sent again. |

- A teacher can cancel a request while it is Sent, and delete one they added while it is a Draft or Sent. Seth and Bowen can delete any.
- A teacher cannot mark their own request Building or Ready, fill in the links, claim it or hand it to another teacher. The database refuses it, not only the page.
- A Draft or Cancelled request can only be sent once it has something to build from: book pages, a file, a link or a topic.
- Nobody outside the staff sees a request, even when their address is on it: a student login (PRA Learn), a mistyped address or a teacher who has left gets nothing.

## The office's view

Office accounts and head teachers open on the **Queue**, with tabs **To build** (sent and changes asked), **Building**, **Questions**, **Ready to check**, **Done** and **Drafts** (saved but not sent, by anyone), sorted by teaching date and then number. Cancelled requests have no tab. Those with classes of their own switch to **My classes** with the button above the list.

In a request window the office can set any status, **Fill in the links** by hand (when a lesson was made outside the script) and **Ask the teacher a question**, which sets Question for you.

## Running the queue

Whoever runs PRA's Claude account works the requests in a Claude session. The `teacher-lessons` skill holds the steps; the script that reads and updates the requests is:

```
python C:\Users\sbowe\pra-triage\the_current_lessons.py list
```

It signs in with the triage login, like `the_current_todos.py`, and can read requests, profiles, files and the book catalogue, claim a request, ask a question, add a note, mark it ready with the links, and add books to the catalogue. It cannot delete anything, and it cannot change what the teacher asked for: the database lets the triage login change only the status, the links and who is building it.

> **Ask Claude:** "Work the lesson requests."

> **Ask Claude:** "Build lesson request 12."

- Claude reads the requests in teaching-date order, asks the teacher (through the request) when something it needs is missing, builds the pack, and sets Ready to check with the links. The teacher approves it; Claude never sets Done.
- The book catalogue (Workbooks and Learner's Books) comes from the shared drive's ACADEMIC/CURRICULUM/Workbooks folder; see [Books and pictures](#/handbook/lessons?s=books-and-pictures). A request can name pages from more than one book and section (`source.book_pages`); the builder's script shows each section with its book and pages, and what is built covers all of them. The lesson folder is named after the first.
- Teachers get an email when their lesson is ready and when Claude asks them something, and the queue address gets one when a request comes in or changes are asked ([Emails](#/handbook/lessons?s=emails)). Until the emails file has run, tell teachers to look at the Lessons tab.
