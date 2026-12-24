# Starting Claude when someone asks it to check a newsletter

When someone presses **Ask Claude to check** in the newsletter editor (or chooses Claude
under **English is done**), The Current asks this function to start the Claude newsletter
routine at once. The function opens an issue in the private repository
BowenPRA/newsletter and closes it again. The routine has a GitHub trigger on new issues in
that repository, so a run starts within a minute or two. The GitHub issue holds only the
newsletter's id.

Since 24 December 2026 the same function starts the reading of the **weekly menu** (Ask Claude
to read it, on the Weekly menu page): The Current sends the menu's id instead, and the GitHub
issue is called "Read menu …". It needs no new key or setting, only this folder's `index.ts`
deployed again.

Without it, nothing breaks for a newsletter (a menu would wait: the timetable below is too early
for one that arrives on Friday afternoon, so the page then says to ask again or type it in): the routine also looks for work on its own timetable (Thursday
and Friday at 12:00, Vietnam time), and picks the request up then.

It takes about ten minutes to set up, once.

## 1. A GitHub key that can only open issues

1. On GitHub, signed in as BowenPRA: **Settings → Developer settings → Personal access
   tokens → Fine-grained tokens → Generate new token**.
2. Fill in the form:
   - **Name:** `The Current: start the newsletter routine`.
   - **Expiration:** the longest offered. Put the date in your calendar.
   - **Resource owner:** BowenPRA.
   - **Repository access:** *Only select repositories* → **BowenPRA/newsletter**.
   - **Permissions → Repository permissions → Issues:** *Read and write*. Leave everything
     else at *No access*.
3. **Generate token** and copy it. GitHub shows it once.

Keep it private. Do not paste it into chat, email, or any file in these projects.

## 2. Supabase

1. **Edge Functions → Secrets:** add `NL_GH_TOKEN` with the key.
2. **Edge Functions → Deploy a new function → Via Editor.** The name must be exactly
   `newsletter-claude`. Paste `index.ts` from this folder and deploy. Deployed this way on
   3 December 2026, with **Verify JWT** left on. The function checks the caller itself (an
   office account, an issue waiting for Claude, once per request), so if presses are
   refused with "Invalid JWT" in the function's log, turn Verify JWT off on its Settings
   page, as newsletter-build has it.

## 3. Check

In The Current, open an issue that is not published and press **Ask Claude to check**. The
panel under the issue should say "Waiting for Claude · It usually starts within a few
minutes." If it says "It starts at its next check", the function is missing or the key is
wrong. The function's log in Supabase (**Edge Functions → newsletter-claude → Logs**) says
which. On GitHub, BowenPRA/newsletter → Issues → Closed shows one "Check newsletter …"
issue per press.

When the key expires, GitHub emails you. Make a new one (step 1) and replace the
`NL_GH_TOKEN` secret.
