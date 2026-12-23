# staff-login: logins for teachers

**Create login** on the Teachers page asks this function for a teacher's login. Only
the service role can make one without open sign-up, and that key must never reach a
browser. Once this works, sign-up can be closed in Supabase (step 3).

**Not deployed yet (23 December 2026).** Until it is, Create login works the old way,
through the open sign-up. The page notices by itself; nothing in it changes later.

| It checks | Otherwise |
|---|---|
| The person asking is signed in with an office account (super admin, head, admin) or is a head teacher on the Teachers page | 401 or 403 |
| The email is on an **active** row of the Teachers page, already saved | "not on the page yet" |
| That row is not marked **Head teacher** (such a login would have every right on reports and teachers) | refused; use `scripts/create-staff-accounts.mjs` |
| There is no login with that email yet | nothing is changed: no new password, no new role |

The login gets the role `teacher`, never another one. No email is sent: the head gives
the temporary password in person. The function's log says only what happened ("made 1",
"exists (409)"), never an address, a password or a key.

## 1. Deploy (Bowen, about five minutes)

No secrets to add, and no database file has to run first.

1. In Supabase open The Current's project → **Edge Functions** → **Deploy a new
   function** → **Via Editor**.
2. Name it exactly `staff-login`. Replace the sample with the whole of `index.ts` from
   this folder. **Deploy**.
3. Open the function's settings and turn **Verify JWT** off. The function checks every
   caller itself, like `learn-accounts`; Supabase's own check can refuse everyone.

## 2. Check that it is the function that answers

After The Current is deployed with this change too:

1. In The Current: **Teachers** → open a teacher who already has a login → **Create a
   login for this teacher** → any password of 6 characters → **Create login**. It must
   say that an account with this email already exists. Their password does not change.
2. In Supabase → **Edge Functions** → `staff-login` → **Logs**: a line
   `staff-login: exists (409)` from that minute. No line means the page still went the
   old way: do not do step 3 yet.

## 3. Close sign-up

1. Supabase → **Authentication** → **Sign In / Providers**.
2. Turn off **Allow new users to sign up** and press **Save**. Leave the **Email**
   provider itself on: everyone signs in with it.
3. Sign out of The Current and in again, to see that signing in still works.

Everyone who has a login keeps it. Teachers' logins (this function), office accounts
(`scripts/create-staff-accounts.mjs`) and students' logins (`learn-accounts`) do not
use sign-up. To undo it, turn the switch on again.

## Changing it

The rules are tested in `tests/staff-login.test.js`, which runs this `index.ts` with a
make-believe Supabase. After a change, deploy the file again as in step 1.
