// The database rules, tried for real: every file in supabase/ is loaded, in the order of
// supabase/README.md, into a throwaway Postgres in memory (PGlite), and each kind of login
// then tries what it may and may not do. Made-up people only; nothing here touches Supabase.
//
// PGlite is not a dependency of this app. It is borrowed from the PRA Learn folder when that is
// on the computer; without it every test here is skipped.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { DEFAULT_CALENDAR } from '../src/lib/fees.js'
import { isClassDay } from '../src/lib/studentDates.js'
import { EY_CLASSES, EY_FORMS } from '../src/lib/newsletter/eyQuestions.js'
import { answerWeek } from '../src/lib/newsletter/eyAnswers.js'
import { addDays } from '../src/lib/newsletter/dates.js'

const PGLITE = join(homedir(), 'learn', 'node_modules', '@electric-sql', 'pglite', 'dist')
const here = existsSync(join(PGLITE, 'index.js'))
const dir = join(import.meta.dirname, '..', 'supabase')

// The date in the name decides the order; files of one date that need another first are listed.
const FIRST = ['schema.sql', 'reports.sql']
const SAME_DAY = [
  'updates-2026-09-15.sql', 'updates-2026-09-15-legal-names.sql', 'updates-2026-09-15-report-tiers.sql',
  'updates-2026-09-28-event-photos.sql', 'updates-2026-09-28-event-photos-website.sql',
  'updates-2026-09-30-leads.sql', 'updates-2026-09-30-website-forms.sql', 'updates-2026-09-30-enrollments.sql',
  'updates-2026-10-01-enrollment-fix.sql', 'updates-2026-10-01-enrollment-schools-documents.sql', 'updates-2026-10-01-receipt-numbers.sql',
  'updates-2026-10-01-todos.sql', 'updates-2026-10-01-todo-delete.sql', 'updates-2026-10-01-travel.sql',
  'updates-2026-10-22-ey-questions.sql', 'updates-2026-10-22-mail.sql',
  'updates-2026-10-23-report-send.sql', 'updates-2026-10-23-report-drafts.sql', 'updates-2026-10-23-signatures.sql',
  'updates-2026-11-05-enrollment-guard.sql', 'updates-2026-11-05-lessons.sql', 'updates-2026-11-05-lessons-mail.sql',
]
const day = (f) => f.match(/\d{4}-\d\d-\d\d/)?.[0] || ''
const place = (f) => (SAME_DAY.includes(f) ? SAME_DAY.indexOf(f) : 999)
const files = () => [...FIRST, ...readdirSync(dir).filter((f) => f.startsWith('updates-') && f.endsWith('.sql'))
  .sort((a, b) => day(a).localeCompare(day(b)) || place(a) - place(b) || a.localeCompare(b))]

// What Supabase has before our files run: the three API roles, its default grants, auth and storage.
const SUPABASE = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
create schema auth; grant usage on schema auth to anon, authenticated, service_role;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
create function auth.role() returns text language sql stable as $$ select auth.jwt() ->> 'role' $$;
grant execute on all functions in schema auth to anon, authenticated, service_role;
create schema storage; grant usage on schema storage to anon, authenticated, service_role;
create table storage.buckets (id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id), name text,
  owner uuid default nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid, created_at timestamptz default now(), unique (bucket_id, name));
alter table storage.objects enable row level security; alter table storage.buckets enable row level security;
grant all on storage.objects, storage.buckets to anon, authenticated, service_role;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
grant execute on all functions in schema storage to anon, authenticated, service_role;`

const id = (n) => `10000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const MENU = JSON.stringify({ morning: [[], [], [], [], []], lunch: [['Pho'], ['Pho'], ['Pho'], ['Pho'], ['Pho']], afternoon: [[], [], [], [], []] })
const ROWS = `
insert into adm_teachers (email, name, title, role, subjects, homeroom_groups, active) values
  ('teacher@pra-test.invalid', 'Test Teacher', 'Ms.', 'teacher', array['math:Year 5'], array['Year 5'], true),
  ('left@pra-test.invalid', 'Test Left', 'Mr.', 'teacher', array['math:Year 5'], array['Year 5'], false);
insert into adm_families (id, name, email) values ('${id(1)}', 'Test family', 'parent@family-test.invalid');
insert into adm_students (id, family_id, full_name, first_name, level, status, active, dob) values
  ('${id(2)}', '${id(1)}', 'Test Student', 'Test', 'Year 5', 'active', true, '2015-03-04');
insert into adm_leads (id, family, email, stage) values ('${id(3)}', 'Test lead', 'lead@family-test.invalid', 'new');
insert into adm_invoices (id, number, family_id, total) values ('${id(4)}', 'TEST-1', '${id(1)}', 1000);
insert into adm_payments (invoice_id, amount) values ('${id(4)}', 500);
insert into adm_settings (key, value) values ('fees', '{}'), ('reports', '{}');
insert into adm_reports (id, student_id, school_year, period_label, year_group, status) values
  ('${id(5)}', '${id(2)}', '2026-2027', 'Quarter 1', 'Year 5', 'draft'), ('${id(6)}', '${id(2)}', '2026-2027', 'Quarter 2', 'Year 5', 'sent');
insert into adm_enrollments (id, submission_id, source, student_name) values ('${id(7)}', 'test-1', 'import', 'An Nguyen');
insert into adm_enrollment_private (enrollment_id) values ('${id(7)}');
insert into adm_newsletters (id, edition, issue_date, school_year, slug) values ('${id(8)}', 'post', '2026-12-18', '2026-2027', 'test-issue');
insert into adm_newsletter_parts (newsletter_id, type) values ('${id(8)}', 'story');
insert into adm_eca_terms (id, name, from_date, to_date) values ('${id(9)}', 'Test term', '2026-10-20', '2026-12-18');
insert into adm_eca_activities (id, term_id, name, weekday, teacher_email) values
  ('${id(10)}', '${id(9)}', 'Games', 1, 'teacher@pra-test.invalid'), ('${id(11)}', '${id(9)}', 'Chess', 2, 'left@pra-test.invalid'), ('${id(12)}', '${id(9)}', 'Art', 3, 'stranger@pra-test.invalid');
insert into adm_photo_events (id, slug, name) values ('${id(13)}', 'test-event', 'Test event');
insert into adm_event_photos (id, event_id, code) values ('${id(14)}', '${id(13)}', 'p1');
insert into adm_todos (title) values ('Test task');
insert into adm_signatures (person, image) values ('teacher@pra-test.invalid', 'data:image/png;base64,AAAA');
insert into adm_staff (id, name) values ('${id(15)}', 'Test Person');
insert into adm_staff_days (staff_id, on_date) values ('${id(15)}', '2026-12-21');
insert into adm_incidents (id, kind, happened_on, student_ids) values ('${id(16)}', 'student', '2026-12-01', array['${id(2)}'::uuid]), ('${id(17)}', 'staff', '2026-12-01', '{}');
insert into adm_menus (id, monday, school_year, quarter, week, en, vi) values ('${id(18)}', '2026-12-07', '2026-2027', 2, 9, '${MENU}', '${MENU}');`

const login = (email, role) => ({ role: 'authenticated', sub: id(900 + email.length), email, app_metadata: role ? { role } : {} })
const WHO = {
  nobody: { role: 'anon' },
  stranger: login('stranger@pra-test.invalid'), // open sign-up: signed in, on no list
  student: login('otter27@learn.pra.edu.vn', 'student'),
  left: login('left@pra-test.invalid', 'teacher'),
  teacher: login('teacher@pra-test.invalid', 'teacher'),
  office: login('office@pra-test.invalid', 'admin'),
  head: login('head@pra-test.invalid', 'head'),
  triage: login('triage@pra-test.invalid', 'triage'),
  photos: login('photos@pra-test.invalid', 'photos'),
  newsletter: login('newsletter@pra-test.invalid', 'newsletter'),
}

let db
/** Runs one statement as a login, then takes it back (unless keep). Gives { rows } or { refused }. */
async function as(who, sql, params = [], keep = false) {
  await db.exec('begin')
  let end = 'rollback'
  try {
    await db.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(WHO[who])])
    await db.exec(`set local role ${who === 'nobody' ? 'anon' : 'authenticated'}`)
    const { rows } = await db.query(sql, params)
    if (keep) end = 'commit'
    return { rows }
  } catch (e) { return { refused: e.message } } finally { await db.exec(end) }
}
const count = async (who, table) => { const r = await as(who, `select count(*)::int n from ${table}`); return r.refused ? 0 : r.rows[0].n }
const tables = async () => (await db.query(`select relname t from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' order by 1`)).rows.map((r) => r.t)

describe.skipIf(!here)('database rules', () => {
  beforeAll(async () => {
    const load = (p) => import(/* @vite-ignore */ pathToFileURL(join(PGLITE, p)).href)
    const [{ PGlite }, { pgcrypto }] = [await load('index.js'), await load('contrib/pgcrypto.js')]
    db = new PGlite({ extensions: { pgcrypto } })
    await db.exec(SUPABASE)
    for (const f of files()) {
      try { await db.exec(readFileSync(join(dir, f), 'utf8')) } catch (e) { throw new Error(`${f}: ${e.message}`, { cause: e }) }
    }
    await db.exec(ROWS)
    const { rows } = await db.query('select id from storage.buckets')
    for (const b of rows) await db.query('insert into storage.objects (bucket_id, name, owner) values ($1, $2, null)', [b.id, `${id(99)}/1-test.jpg`])
  }, 240000)

  it('the newest files run twice', async () => {
    for (const f of ['updates-2026-12-22-review.sql', 'updates-2026-12-23-decisions.sql', 'updates-2026-12-23-ey-reminder.sql', 'updates-2026-12-03-newsletter-claude.sql', 'updates-2026-12-24-menu.sql', 'updates-2026-12-25-pickups.sql']) await db.exec(readFileSync(join(dir, f), 'utf8'))
    expect((await db.query(`select count(*)::int n from adm_mail_queue where kind = 'notice' or subject ~* 'zz'`)).rows[0].n).toBe(0)
    expect((await db.query(`select count(*)::int n from adm_students where full_name like 'Zz%'`)).rows[0].n).toBe(0)
  }, 60000)

  // Sign-up is open and the students' site shares the project: being signed in proves nothing.
  // Tables are found by name, so one added later is checked too.
  it('every table has its row rules switched on', async () => {
    expect((await db.query(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`)).rows).toEqual([])
  })
  it('nobody outside the staff reads, changes or deletes a row of any table', async () => {
    for (const t of await tables()) {
      for (const who of ['nobody', 'stranger', 'student', 'left']) {
        const own = who === 'left' && t === 'adm_room_bookings' // a booking they made themselves
        expect([t, who, await count(who, t)]).toEqual([t, who, 0])
        const gone = await as(who, `delete from ${t} where true returning 1`)
        if (!own) expect([t, who, gone.rows?.length || 0]).toEqual([t, who, 0])
      }
    }
  }, 60000)
  it('nobody outside the staff opens a stored file', async () => {
    for (const who of ['nobody', 'stranger', 'student', 'left']) expect([who, await count(who, 'storage.objects')]).toEqual([who, 0])
  })
  it('only the newsletter folder is public', async () => {
    expect((await db.query('select id from storage.buckets where public')).rows).toEqual([{ id: 'newsletter' }])
  })

  it('functions that run with full rights have a fixed search path', async () => {
    expect((await db.query(`select p.oid::regprocedure::text f from pg_proc p where pronamespace = 'public'::regnamespace and prosecdef and coalesce(array_to_string(proconfig, ','), '') !~ 'search_path'`)).rows).toEqual([])
  })
  it('without a login, only the website and the mailer can call a function with full rights', async () => {
    const { rows } = await db.query(`select p.proname f from pg_proc p where pronamespace = 'public'::regnamespace and prosecdef and prorettype <> 'trigger'::regtype
      and has_function_privilege('anon', p.oid, 'execute') order by 1`)
    // Each answers only about the caller, or saves one checked form, or needs the mailer's key.
    const open = ['adm_enroll_submit', 'adm_enroll_upload_ok', 'adm_mailer_build', 'adm_mailer_claim', 'adm_mailer_done', 'adm_mailer_due', 'adm_mailer_ok',
      'adm_newsletter_seen', 'adm_newsletters_public', 'adm_web_submit',
      // Yes/no about the caller: PRA Learn's current-hardening.sql closes these on the live database.
      'adm_can_attendance', 'adm_can_eca', 'adm_can_homeroom', 'adm_can_incident', 'adm_can_incident_folder', 'adm_can_signature', 'adm_can_subject', 'adm_can_subject_in_report',
      'adm_can_travel', 'adm_is_head', 'adm_is_report_staff', 'adm_newsletter_can_edit', 'adm_newsletter_office']
    expect(rows.map((r) => r.f).filter((f) => !open.includes(f))).toEqual([])
  })

  it('a teacher reads no money, families, leads, forms, staff log or tasks', async () => {
    for (const t of ['adm_families', 'adm_invoices', 'adm_payments', 'adm_leads', 'adm_enrollments', 'adm_enrollment_private', 'adm_staff', 'adm_staff_days', 'adm_todos', 'adm_mail_queue', 'adm_drive_files', 'adm_photo_events']) {
      expect([t, await count('teacher', t)]).toEqual([t, 0])
    }
    expect(await count('teacher', 'adm_students')).toBe(1)
    expect((await as('teacher', 'select kind from adm_incidents')).rows).toEqual([{ kind: 'student' }]) // never one about staff
  })
  it('the office reads them, and changes everything but the reports and the Teachers page', async () => {
    for (const t of ['adm_families', 'adm_invoices', 'adm_payments', 'adm_leads', 'adm_enrollments', 'adm_enrollment_private', 'adm_staff', 'adm_todos']) expect([t, await count('office', t)]).toEqual([t, 1])
    expect((await as('office', `update adm_students set nickname = 'T' where true returning 1`)).rows).toHaveLength(1)
    expect((await as('office', `update adm_teachers set role = 'head' where true returning 1`)).rows).toHaveLength(0)
    expect((await as('office', `update adm_reports set glance = 'x' where true returning 1`)).rows).toHaveLength(0)
  })

  it('who may collect a student is for the office, and nobody can delete a person from the list', async () => {
    const add = `insert into adm_pickups (student_id, name, rule) values ('${id(2)}', 'Test Aunt', 'not_allowed') returning created_by`
    expect((await as('teacher', add)).refused).toBeTruthy()
    const kept = await as('office', add, [], true)
    expect(kept.rows).toHaveLength(1)
    expect(kept.rows[0].created_by).toBeTruthy()
    expect([await count('office', 'adm_pickups'), await count('teacher', 'adm_pickups')]).toEqual([1, 0])
    expect((await as('teacher', `update adm_pickups set rule = 'allowed' where true returning 1`)).rows || []).toHaveLength(0)
    for (const who of ['office', 'teacher']) expect((await as(who, 'delete from adm_pickups where true returning 1')).refused).toBeTruthy()
    expect((await as('office', `insert into adm_pickups (student_id, name) values ('${id(2)}', '  ')`)).refused).toBeTruthy()
    await db.exec('delete from adm_pickups')
  })

  const report = (status) => [`insert into adm_reports (student_id, school_year, period_label, year_group, status) values ('${id(2)}', '2026-2027', 'Quarter 3', 'Year 5', $1) returning status`, [status]]
  it('only a head makes or changes a published or sent report', async () => {
    for (const s of ['published', 'sent']) {
      expect((await as('teacher', ...report(s))).refused).toMatch(/row-level security/)
      expect((await as('head', ...report(s))).rows).toEqual([{ status: s }])
    }
    expect((await as('teacher', ...report('draft'))).rows).toEqual([{ status: 'draft' }])
    // Saving is an upsert in the app (lib/db.js): the teacher's own draft still saves, a sent one does not.
    const save = (n, status) => as('teacher', `insert into adm_reports (id, student_id, school_year, period_label, year_group, status) values ('${id(n)}', '${id(2)}', '2026-2027', 'Quarter ${n - 4}', 'Year 5', '${status}')
      on conflict (id) do update set status = excluded.status returning status`)
    expect((await save(5, 'ready')).rows).toEqual([{ status: 'ready' }])
    expect((await save(6, 'draft')).refused).toMatch(/row-level security/)
  })

  it('an ECA is run by its teacher while they are on staff, and by nobody else', async () => {
    const mark = (n) => `insert into adm_eca_attendance (activity_id, student_id, date) values ('${id(n)}', '${id(2)}', '2026-12-07')`
    expect((await as('teacher', mark(10))).refused).toBeUndefined()
    expect((await as('teacher', mark(11))).refused).toMatch(/row-level security/)
    expect((await as('left', mark(11))).refused).toMatch(/row-level security/)
    expect((await as('stranger', mark(12))).refused).toMatch(/row-level security/)
    expect((await as('office', mark(12))).refused).toBeUndefined()
  })

  it('a newsletter takes only album photos that are checked and listed, and Claude sees no others', async () => {
    const n = async (who) => { const r = await as(who, `select jsonb_array_length(adm_newsletter_photo_pool('${id(8)}')) n`); return r.refused || r.rows[0].n }
    const put = () => as('office', `update adm_newsletter_parts set data = jsonb_build_object('photos', jsonb_build_array(jsonb_build_object('id', 'a', 'album_photo', '${id(14)}'))) where newsletter_id = '${id(8)}' returning 1`)
    const cover = () => as('office', `update adm_newsletters set settings = jsonb_build_object('cover', jsonb_build_object('album_photo', '${id(14)}')) where id = '${id(8)}' returning 1`)
    const state = (cleared, listed) => db.exec(`update adm_photo_events set event_date = '2026-12-14' where id = '${id(13)}'; update adm_event_photos set cleared = ${cleared}, listed = ${listed}, files = '{"B_thumb": "test/p1-B_thumb.jpg", "B": "test/p1-B.jpg"}' where id = '${id(14)}'`)
    await db.exec(`insert into storage.objects (bucket_id, name) values ('adm-event-photos', 'test/p1-B_thumb.jpg'), ('adm-event-photos', 'test/p1-B.jpg')`)
    const files = async () => (await as('newsletter', `select name from storage.objects where bucket_id = 'adm-event-photos'`)).rows.map((r) => r.name)
    for (const [cleared, listed] of [[false, true], [true, false]]) {
      await state(cleared, listed)
      expect([await n('newsletter'), await n('office'), await files()]).toEqual([0, 0, []])
      expect((await put()).refused).toMatch(/no-photo list/)
      expect((await cover()).refused).toMatch(/no-photo list/)
    }
    await state(true, true)
    expect([await n('newsletter'), await n('office'), await files()]).toEqual([1, 1, ['test/p1-B_thumb.jpg']])
    expect([(await put()).rows, (await cover()).rows].map((r) => r?.length)).toEqual([1, 1])
    for (const who of ['teacher', 'stranger', 'nobody']) expect(await n(who)).toMatch(/Only office|permission denied/)
    for (const who of ['teacher', 'office', 'newsletter']) expect((await as(who, `select * from adm_newsletter_pool('2026-12-18')`)).refused).toMatch(/permission denied/)
    await state(false, true)
    await db.exec(`delete from storage.objects where name like 'test/p1-%'`)
  })
  it('the email about a newsletter Claude has checked is written by the database only', async () => {
    const call = `select adm_newsletter_claude_mail(jsonb_populate_record(null::adm_newsletters, '{"id": "${id(8)}", "edition": "post", "issue_date": "2026-12-18"}'), '{"status": "done", "asked_by": "office@pra.edu.vn"}')`
    for (const who of ['nobody', 'stranger', 'teacher', 'office']) expect((await as(who, call)).refused).toMatch(/permission denied/)
  })

  it('the photos login never signs a photo off', async () => {
    expect((await as('photos', `update adm_event_photos set title = 'Test' where true returning 1`)).rows).toHaveLength(1)
    expect((await as('photos', 'update adm_event_photos set cleared = true where true')).refused).toMatch(/sign-off/)
    expect((await as('photos', 'delete from adm_event_photos where true returning 1')).rows).toHaveLength(0)
  })
  it('the triage login reads leads and tasks, deletes nothing, and sees no student', async () => {
    expect([await count('triage', 'adm_leads'), await count('triage', 'adm_todos'), await count('triage', 'adm_students'), await count('triage', 'adm_families')]).toEqual([1, 1, 0, 0])
    for (const t of ['adm_leads', 'adm_todos']) expect((await as('triage', `delete from ${t} where true returning 1`)).rows).toHaveLength(0)
  })

  it('student codes go on past four digits', async () => {
    const add = (name) => as('office', `insert into adm_students (full_name, level, student_code) values ('${name}', 'Year 1', null) returning student_code c`, [], true)
    expect((await add('Test One')).rows[0].c).toBe('S0002')
    await db.exec(`insert into adm_students (full_name, level, student_code) values ('Test Long', 'Year 1', 'S20260001')`)
    expect((await add('Test Two')).rows[0].c).toBe('S20260002')
    expect((await add('Test Three')).rows[0].c).toBe('S20260003')
    await db.exec(`delete from adm_students where full_name in ('Test One', 'Test Long', 'Test Two', 'Test Three')`)
  })

  it('a form from the website changes nothing already in The Current', async () => {
    const form = (n, first, last, dob, email) => as('nobody', 'select adm_enroll_submit($1)', [JSON.stringify({
      submission_id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`, terms: true, applying_for: 'Academic Year 26-27',
      student: { first, last, dob }, parents: [{ first: 'An', last: 'Test', email }] })], true)
    const all = async () => (await db.query('select (select count(*)::int from adm_students) s, (select count(*)::int from adm_families) f')).rows[0]
    const before = await all()
    expect((await form(1, 'Test', 'Student', '2015-03-04', 'someone@else-test.invalid')).refused).toBeUndefined() // the child on the list
    expect((await form(2, 'Made', 'Up', '2016-01-01', 'parent@family-test.invalid')).refused).toBeUndefined() // a family on the list
    expect(await all()).toEqual(before)
    expect((await db.query(`select parents_email from adm_students where id = '${id(2)}'`)).rows[0].parents_email).toBeNull()
    expect((await form(3, 'New', 'Child', '2019-02-03', 'new@family-test.invalid')).refused).toBeUndefined()
    expect(await all()).toEqual({ s: before.s + 1, f: before.f + 1 })
  })

  it('the contact form\'s thank-you carries nothing the sender typed, whatever wording is saved', async () => {
    const day = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
    const send = async (email, lang) => {
      const sent = await as('nobody', 'select adm_web_submit($1)', [JSON.stringify({ want: 'tour', name: 'Typedname https://link-test.invalid/x', email, phone: '0900 typedphone', child_age: 'typedage', message: 'typedmessage', visit_date: day, visit_time: 'morning', lang })], true)
      expect(sent.refused).toBeUndefined()
      return (await db.query('select kind, subject s, body b, html h from adm_mail_queue where ref_id = (select id from adm_web_messages where email = $1)', [email])).rows
    }
    const typed = /typed|link-test/i
    const rows = await send('one@family-test.invalid', 'en')
    const family = rows.find((r) => r.kind === 'web_family')
    expect(`${family.s}${family.b}${family.h}`).not.toMatch(typed)
    expect(family.b).toContain('Dear parents,')
    expect(family.b).toContain('Kính gửi ba mẹ,')
    const office = rows.find((r) => r.kind === 'web_office')
    for (const x of ['Typedname https://link-test.invalid/x', '0900 typedphone', 'typedage', 'typedmessage']) expect(office.b).toContain(x)
    // The office's own wording, with the name in every place.
    const { rows: [was] } = await db.query(`select data from adm_mail_templates where key = 'web_family'`)
    const own = { on: true, subject: { en: 'Hello {name}', vi: 'Chào {name}' }, body: { en: 'Dear {name}, {request} {when}', vi: 'Kính gửi {name}, {request} {when}' } }
    expect((await as('office', `update adm_mail_templates set data = $1 where key = 'web_family' returning key`, [JSON.stringify(own)], true)).rows).toHaveLength(1)
    const mine = (await send('two@family-test.invalid', 'vi')).find((r) => r.kind === 'web_family')
    await db.query(`update adm_mail_templates set data = $1 where key = 'web_family'`, [JSON.stringify(was.data)])
    expect(mine.s).toBe('Chào ba mẹ')
    expect(mine.b).toMatch(/Dear parents, You asked for a campus tour on \w+day \d+ \w+, in the morning\./)
    expect(`${mine.s}${mine.b}${mine.h}`).not.toMatch(typed)
  })

  it('the contact form\'s thank-you reads well with a time and no day', async () => {
    const line = async (want, visit_time, visit_date) => {
      const email = `${want}-${visit_time}-${visit_date ? 'day' : 'none'}@family-test.invalid`
      const { rows: [m] } = await db.query('insert into adm_web_messages (want, name, email, message, visit_date, visit_time, lang) values ($1, $2, $3, $4, $5, $6, $7) returning id', [want, 'Test', email, 'x', visit_date || null, visit_time, 'en'])
      await db.query('select adm_mail_web_message($1)', [m.id])
      return (await db.query(`select body b from adm_mail_queue where ref_id = $1 and kind = 'web_family'`, [m.id])).rows[0].b
    }
    expect(await line('tour', 'morning')).toContain('You asked for a campus tour in the morning. We will confirm the day and time with you.')
    expect(await line('call', 'afternoon')).toContain('You asked for a video call in the afternoon.')
    expect(await line('tour', 'morning', '2030-01-15')).toContain('You asked for a campus tour on Tuesday 15 January, in the morning.')
  })

  it('the enrollment form\'s thank-you keeps the names, without a link typed as one', async () => {
    const send = async (n, first, email) => {
      const sent = await as('nobody', 'select adm_enroll_submit($1)', [JSON.stringify({ submission_id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`, terms: true,
        applying_for: 'Academic Year 26-27', student: { first, last: 'Test', dob: '2018-05-06' }, parents: [{ first: 'Minh Anh', last: 'Nguyễn', email }] })], true)
      expect(sent.refused).toBeUndefined()
      return (await db.query(`select body b, html h from adm_mail_queue where kind = 'enroll_family' and to_addr = $1`, [email])).rows[0]
    }
    const linked = await send(11, 'An https://link-test.invalid/x', 'three@family-test.invalid')
    expect(`${linked.b}${linked.h}`).not.toContain('link-test')
    expect(linked.b).toMatch(/Dear .*Minh Anh/)
  })

  it('a newsletter whose sending did not finish tells Seth and Bowen once', async () => {
    const key = (await db.query('select key from adm_mailer_key')).rows[0].key
    const due = () => as('nobody', 'select adm_mailer_due($1) d', [key], true)
    const notices = async () => (await db.query(`select to_addr a, subject s, body b from adm_mail_queue where kind = 'notice' and ref_id = '${id(8)}'`)).rows
    const stuck = (kind, ref, mins) => db.exec(`insert into adm_mail_queue (kind, ref_id, to_addr, subject, html, status, claimed_at, tries, extra) values
      ('${kind}', '${ref}', 'x@family-test.invalid', 'x', 'x', 'sending', now() - interval '${mins} minutes', 1, '{"name": "Test Post", "label": "Week 1", "published_at": "2026-12-18"}')`)
    await stuck('newsletter', id(8), 5)
    await stuck('trial_family', id(2), 30)
    await due()
    expect(await notices()).toEqual([]) // still within its twenty minutes; and a family's email tells nobody
    await db.exec(`update adm_mail_queue set claimed_at = now() - interval '21 minutes' where kind = 'newsletter'`)
    const { rows } = await due()
    await due()
    const sent = await notices()
    expect(sent.map((n) => [n.a, n.s])).toEqual([['seth@pra.edu.vn, bowen@pra.edu.vn', 'Newsletter may not have been sent: Test Post, Week 1']])
    expect(sent[0].b).toContain('Its page is on the website already.')
    expect(rows[0].d.jobs.some((j) => j.kind === 'notice' && j.subject === sent[0].s)).toBe(true) // it goes in the same run
    expect((await db.query(`select status s, error e from adm_mail_queue where kind = 'newsletter'`)).rows).toEqual([{ s: 'failed', e: 'Sending did not finish. Look in admin@ Sent before sending it again.' }])
    // Sent again by hand and stuck again: that is a new failure, and a new email.
    await db.exec(`update adm_mail_queue set status = 'sending', claimed_at = now() - interval '21 minutes' where kind = 'newsletter'`)
    await due()
    expect(await notices()).toHaveLength(2)
    await db.exec(`delete from adm_mail_queue where kind in ('newsletter', 'notice', 'trial_family')`)
  })

  // supabase/updates-2026-12-23-ey-reminder.sql: who is reminded, on which day, and only once.
  describe('the Early Years reminder', () => {
    /** Runs `fn` with made-up Early Years teachers, then takes everything back. */
    const early = async (fn) => {
      await db.exec('begin')
      try {
        await db.exec(`update adm_teachers set active = false; delete from adm_mail_queue;
          insert into adm_teachers (email, name, title, role, subjects, homeroom_groups, active) values
          ('nur@pra.edu.vn', 'Nur', 'Ms.', 'teacher', array['communication:Nursery','math:Nursery','understanding_world:Nursery','physical:Nursery','expressive_arts:Nursery'], array['Nursery'], true),
          ('kin@pra.edu.vn', 'Kin', 'Ms.', 'teacher', array['communication:Kindergarten','math:Kindergarten','understanding_world:Kindergarten','physical:Kindergarten','expressive_arts:Kindergarten'], array['Kindergarten'], true),
          ('eng@pra.edu.vn', 'Eng', 'Ms.', 'teacher', array['applied_english:Nursery','applied_english:Kindergarten'], '{}', true),
          ('cook@pra.edu.vn', 'Cook', 'Mr.', 'teacher', array['cooking:Nursery','cooking:Kindergarten'], array['*'], true),
          ('gone@pra.edu.vn', 'Gone', 'Mr.', 'teacher', array['math:Nursery'], array['Nursery'], false)`)
        await fn()
      } finally { await db.exec('rollback') }
    }
    const at = async (t) => (await db.query('select adm_ey_remind($1::timestamptz) n', [`${t}+07`])).rows[0].n
    const mails = async () => (await db.query(`select to_addr a, subject s, body b, html h from adm_mail_queue where kind = 'ey_reminder' order by created_at, to_addr`)).rows
    const answer = (week, cls, q, text = 'Counting to ten.', quarter = 3) => db.query(`insert into adm_ey_answers (school_year, quarter, week, class_key, question, answer) values ('2026-2027', $1, $2, $3, $4, $5)`, [quarter, week, cls, q, text])
    const all = async (week, skip = () => false) => { for (const c of Object.keys(EY_FORMS)) for (const s of EY_FORMS[c]) if (!skip(c, s.key)) await answer(week, c, `${s.key}.1`) }

    it('knows the same class days as The Current, every day of the year', async () => {
      const { rows } = await db.query(`select to_char(g, 'YYYY-MM-DD') d, adm_class_day(g::date) c from generate_series('2026-07-27'::date, '2027-06-20'::date, interval '1 day') g`)
      expect(rows.filter((r) => r.c).map((r) => r.d)).toEqual(rows.filter((r) => isClassDay(DEFAULT_CALENDAR, r.d) && DEFAULT_CALENDAR.quarters.some((q) => q.start <= r.d && r.d <= q.end)).map((r) => r.d))
      expect(rows.filter((r) => r.c).length).toBe(180)
    })
    it('asks for the same sections as the page, Cooking once', async () => {
      const { rows } = await db.query('select class_key, year_group, section, en, vi, area, shared from adm_ey_sections() order by n')
      const page = Object.values(EY_CLASSES).flatMap((c) => EY_FORMS[c.key].filter((s) => !s.shared || c.key === 'nursery')
        .map((s) => ({ class_key: c.key, year_group: c.yearGroup, section: s.key, en: s.en, vi: s.vi, area: s.area === 'skills' ? null : s.area, shared: !!s.shared })))
      expect(rows).toEqual(page)
    })
    it('goes on Thursday at 15:00 to each person, naming their own sections, once', () => early(async () => {
      await all(1, (c, s) => (c === 'nursery' && ['math', 'reminders'].includes(s)) || s === 'applied_english' || s === 'cooking')
      expect([await at('2027-01-07 14:59'), await at('2027-01-06 15:05'), await at('2027-01-08 15:05')]).toEqual([0, 0, 0])
      expect(await at('2027-01-07 15:02')).toBe(3)
      const m = await mails()
      expect(m.map((x) => [x.a, x.s])).toEqual([
        ['cook@pra.edu.vn', 'Early Years newsletter: 1 section still to answer today'],
        ['eng@pra.edu.vn', 'Early Years newsletter: 2 sections still to answer today'],
        ['nur@pra.edu.vn', 'Early Years newsletter: 2 sections still to answer today']])
      expect(m[0].b).toContain('Nursery: Cooking (both classes)')
      expect(m[0].b).toContain('Nấu ăn (cả hai lớp)')
      expect(m[1].b).toContain('Nursery: Applied English\nKindergarten: Applied English')
      expect(m[2].b).toContain('Nursery: Numbers & Reasoning, Reminders\n')
      expect(m[2].b).not.toContain('Kindergarten')
      expect(m[2].h).toContain('href="https://current.pra.edu.vn/#/newsletter/questions?q=3&amp;w=1&amp;c=nursery"')
      expect([await at('2027-01-07 15:07'), await at('2027-01-07 16:59')]).toEqual([0, 0])
    }))
    it('tells Seth the next morning what is still missing, or says nothing', () => early(async () => {
      await all(1, (c, s) => c === 'nursery' && ['math', 'cooking'].includes(s)) // Cooking is written under Kindergarten: enough for both
      expect(await at('2027-01-08 07:55')).toBe(0)
      expect(await at('2027-01-08 08:01')).toBe(1)
      const [m] = await mails()
      expect(m.a).toBe('seth@pra.edu.vn')
      expect(m.b).toContain('still have no answer:\n\nNursery (Ms. Nur): Numbers & Reasoning\n\nOpen')
      expect(await at('2027-01-08 08:06')).toBe(0)
      await all(2)
      expect([await at('2027-01-14 15:00'), await at('2027-01-15 08:00')]).toEqual([0, 0])
    }))
    it('goes on Wednesday when Friday has no classes, and never in a break', () => early(async () => {
      expect([await at('2027-04-15 15:00'), await at('2027-04-14 15:00') > 0]).toEqual([0, true])
      expect(await at('2027-04-15 08:00')).toBe(1)
      for (const d of ['2026-12-24', '2026-12-31', '2027-02-04', '2027-02-11', '2027-04-29', '2027-07-01']) expect(await at(`${d} 15:00`)).toBe(0)
    }))
    it('counts the week as the newsletter does', () => early(async () => {
      const seen = []
      for (let monday = '2027-01-04'; monday < '2027-06-05'; monday = addDays(monday, 7)) {
        const days = [0, 1, 2, 3, 4].map((i) => addDays(monday, i)).filter((d) => isClassDay(DEFAULT_CALENDAR, d))
        if (days.length < 2) continue
        const w = answerWeek(days.at(-2), DEFAULT_CALENDAR)
        const last = async () => (await db.query(`select extra ->> 'key' k from adm_mail_queue where kind = 'ey_reminder' order by (extra ->> 'quarter')::int desc, (extra ->> 'week')::int desc, extra ->> 'step' desc limit 1`)).rows[0].k
        expect(await at(`${days.at(-2)} 15:00`)).toBeGreaterThan(0)
        expect(await last()).toBe(`2026-2027 q${w.quarter} w${w.week} ask`)
        // The next morning asks about the same week, also when a quarter began in between.
        expect(await at(`${days.at(-1)} 08:00`)).toBe(1)
        expect(await last()).toBe(`2026-2027 q${w.quarter} w${w.week} missing`)
        seen.push(`${days.at(-2)} q${w.quarter} w${w.week}`)
      }
      expect(seen).toContain('2027-03-24 q4 w1')
      expect(seen).toContain('2027-04-01 q4 w2')
    }), 60000)
    it('stays quiet once the issue is out, when it is switched off, and when the mailer was late', () => early(async () => {
      expect(await at('2027-01-07 17:00')).toBe(0)
      await db.exec('savepoint a')
      await db.exec(`insert into adm_newsletters (edition, issue_date, school_year, quarter, week, slug, status) values ('ey', '2027-01-08', '2026-2027', 3, 1, 'test-ey', 'published')`)
      expect(await at('2027-01-07 15:00')).toBe(0)
      await db.exec('rollback to a')
      await db.exec(`update adm_mail_templates set data = data || '{"ey_reminder": {"on": false}}' where key = 'office'`)
      expect(await at('2027-01-07 15:00')).toBe(0)
      await db.exec(`update adm_mail_templates set data = data || '{"ey_reminder": {"on": true, "to": "someone@pra.edu.vn"}}' where key = 'office'`)
      expect(await at('2027-01-08 08:00')).toBe(1)
      expect((await mails())[0].a).toBe('someone@pra.edu.vn')
    }))
    it('hangs on the mailer checking in, and a fault in it never stops the emails that are waiting', () => early(async () => {
      const key = (await db.query('select key from adm_mailer_key')).rows[0].key
      await db.exec(`insert into adm_mail_queue (kind, to_addr, subject, html) values ('notice', 'x@pra.edu.vn', 'Waiting', 'x')`)
      await db.exec(`create or replace function adm_ey_remind(p_now timestamptz default now()) returns int language plpgsql as $f$ begin insert into adm_mail_queue (kind, to_addr, subject, html) values ('ey_reminder', 'nur@pra.edu.vn', 'Ran', 'x'); return 1; end $f$`)
      const due = async () => (await db.query('select adm_mailer_due($1) d', [key])).rows[0].d.jobs.map((j) => j.subject)
      expect((await due()).sort()).toEqual(['Ran', 'Waiting']) // written and sent in the same check
      await db.exec(`create or replace function adm_ey_remind(p_now timestamptz default now()) returns int language plpgsql as $f$ begin raise exception 'broken'; end $f$`)
      expect(await due()).toContain('Waiting')
    }))
    it('nobody can start it from outside', async () => {
      for (const who of ['nobody', 'stranger', 'teacher', 'office', 'head']) expect((await as(who, 'select adm_ey_remind(now())')).refused).toMatch(/permission denied/)
    })
  })
  // supabase/updates-2026-12-24-menu.sql: Claude reads the kitchen's menu, the office sends it.
  describe('the weekly menu', () => {
    const menu = id(18)
    const file = { name: 'MENU.pdf', path: `${menu}/a1.pdf`, type: 'application/pdf', size: 9 }
    const mail = { subject: '2026-2027 | Weekly Menu - Quarter 2 Week 9', html: '<html><body style="margin:0"><p>Menu</p></body></html>', text: 'Menu' }
    const FRIDAY = '2026-12-04T16:30:00+07:00'
    /** Runs `fn` with an empty outbox, then takes everything back. */
    const trial = async (fn) => {
      await db.exec('begin')
      try { await db.exec('delete from adm_mail_queue'); await fn() } finally { await db.exec('rollback') }
    }
    /** One call as a login, inside the test's own transaction. */
    const call = async (who, fn, ...args) => {
      await db.exec('savepoint s')
      await db.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(WHO[who])])
      await db.exec('set local role authenticated')
      try {
        const v = args.map((a) => (a && typeof a === 'object' ? JSON.stringify(a) : a))
        const { rows } = await db.query(`select to_jsonb(${fn}(${args.map((a, i) => `$${i + 1}${a && typeof a === 'object' ? '::jsonb' : ''}`).join(', ')})) v`, v)
        await db.exec('reset role')
        return rows[0].v
      } catch (e) { await db.exec('rollback to s'); return { refused: e.message } }
    }
    const queue = async (kind = 'menu') => (await db.query('select * from adm_mail_queue where kind = $1 order by created_at', [kind])).rows
    const next = `${new Date(Date.now() + 21 * 864e5).toISOString().slice(0, 10)}`
    const monday = addDays(next, -((new Date(`${next}T00:00:00Z`).getUTCDay() + 6) % 7))
    const soon = async () => db.query('update adm_menus set monday = $1 where id = $2', [monday, menu])
    const read = (more = {}) => ({ en: JSON.parse(MENU), vi: JSON.parse(MENU), to_confirm: [{ day: 0, meal: 'afternoon', en: 'Granola is only in the English.', vi: 'Granola chỉ có ở bản tiếng Anh.' }], fixes: [], summary: { en: 'Read.', vi: 'Đã đọc.' }, ...more })
    const asked = async () => { await soon(); await call('office', 'adm_menu_file', menu, file); return call('office', 'adm_menu_claude', menu, 'ask', {}) }

    it('is written by the office only, box by box', () => trial(async () => {
      for (const who of ['teacher', 'triage', 'photos', 'newsletter', 'stranger']) {
        expect((await call(who, 'adm_menu_edit', menu, [])).refused).toMatch(/Only the office/)
        expect((await call(who, 'adm_menu_start', '2027-01-04', '2026-2027', 3, 1, JSON.parse(MENU), JSON.parse(MENU))).refused).toMatch(/Only the office/)
      }
      const m = await call('office', 'adm_menu_edit', menu, [{ lang: 'vi', meal: 'lunch', day: 2, dishes: ['Cơm', 'Canh'] }])
      expect([m.vi.lunch[2], m.en.lunch[2], m.updated_by]).toEqual([['Cơm', 'Canh'], ['Pho'], 'office@pra-test.invalid'])
      expect((await call('office', 'adm_menu_edit', menu, [{ lang: 'vi', meal: 'dinner', day: 2, dishes: [] }])).refused).toMatch(/names no box/)
      expect((await call('office', 'adm_menu_edit', menu, [{ lang: 'vi', meal: 'lunch', day: 2, dishes: ['x'.repeat(251)] }])).refused).toMatch(/up to 12 dishes/)
      expect((await call('office', 'adm_menu_edit', menu, [{ lang: 'vi', meal: 'lunch', day: 2, dishes: [{ a: 1 }] }])).refused).toMatch(/up to 12 dishes/)
    }))
    it('a week has one menu, and a menu starts on a Monday', () => trial(async () => {
      const g = JSON.parse(MENU)
      const a = await call('office', 'adm_menu_start', '2027-01-04', '2026-2027', 3, 1, g, g)
      const b = await call('head', 'adm_menu_start', '2027-01-04', '2026-2027', 3, 1, g, g)
      expect(b.id).toBe(a.id)
      expect((await call('office', 'adm_menu_start', '2027-01-05', '2026-2027', 3, 1, g, g)).refused).toMatch(/check constraint/)
    }))
    it('no table can be written straight, by anyone', () => trial(async () => {
      for (const who of ['office', 'head', 'newsletter']) {
        await db.exec('savepoint t')
        await db.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(WHO[who])])
        await db.exec('set local role authenticated')
        await expect(db.query(`update adm_menus set week = 1 where true`)).rejects.toThrow(/permission denied/)
        await db.exec('rollback to t')
      }
    }))
    it('Claude is asked once, with the kitchen’s file, and fills in the week once', () => trial(async () => {
      expect((await call('office', 'adm_menu_claude', menu, 'ask', {})).refused).toMatch(/Attach the kitchen/)
      expect((await call('office', 'adm_menu_file', menu, { ...file, path: `${id(1)}/a1.pdf` })).refused).toMatch(/not in this menu/)
      expect((await asked()).claude.status).toBe('requested')
      expect((await call('office', 'adm_menu_claude', menu, 'ask', {})).refused).toMatch(/has been asked/)
      expect((await call('office', 'adm_menu_claude', menu, 'ring', {})).claude.rung_on).toBeTruthy()
      expect((await call('office', 'adm_menu_claude', menu, 'ring', {})).refused).toMatch(/already been started/)
      expect((await call('office', 'adm_menu_claude', menu, 'claim', {})).refused).toMatch(/Only the newsletter login/)
      expect((await call('newsletter', 'adm_menu_claude', menu, 'done', read())).refused).toMatch(/not taken/)
      expect((await call('newsletter', 'adm_menu_claude', menu, 'claim', {})).claude.status).toBe('working')
      // While it reads, nobody else writes, and nothing can be scheduled.
      expect((await call('office', 'adm_menu_edit', menu, [])).refused).toMatch(/reading this menu/)
      expect((await call('office', 'adm_menu_schedule', menu, FRIDAY, mail)).refused).toMatch(/still reading/)
      expect((await call('office', 'adm_menu_claude', menu, 'cancel', {})).refused).toMatch(/already started/)
      expect((await call('newsletter', 'adm_menu_claude', menu, 'done', read({ vi: { lunch: [] } }))).refused).toMatch(/three meals of five days/)
      const m = await call('newsletter', 'adm_menu_claude', menu, 'done', read({ vi: { ...JSON.parse(MENU), lunch: [['Phở'], ['Phở'], ['Phở'], ['Phở'], ['Phở']] } }))
      expect([m.claude.status, m.vi.lunch[0], m.claude.to_confirm.length]).toEqual(['done', ['Phở'], 1])
      expect((await call('newsletter', 'adm_menu_claude', menu, 'done', read())).refused).toMatch(/not taken/)
    }))
    it('tells whoever asked, in both languages, and only at a PRA address', () => trial(async () => {
      await asked()
      await db.exec(`update adm_menus set claude = claude || '{"asked_by": "yvonne@pra.edu.vn"}' where id = '${menu}'`)
      await call('newsletter', 'adm_menu_claude', menu, 'claim', {})
      await call('newsletter', 'adm_menu_claude', menu, 'done', read())
      const [n] = await queue('notice')
      expect([n.to_addr, n.status]).toEqual(['yvonne@pra.edu.vn', 'ready'])
      expect(n.subject).toMatch(/^Claude has read the menu for the week of .+: 1 to confirm$/)
      expect(n.body).toContain('Thực đơn chưa được gửi')
      expect(n.body).toContain(`#/menu?week=${monday}`)
      await db.exec(`delete from adm_mail_queue; update adm_menus set claude = '{"status": "working", "started_on": "${new Date().toISOString()}", "asked_by": "someone@gmail.com"}' where id = '${menu}'`)
      expect((await call('newsletter', 'adm_menu_claude', menu, 'fail', { error: 'The file is blank.' })).claude.error).toBe('The file is blank.')
      expect(await queue('notice')).toEqual([])
    }))
    it('a line to confirm is ticked off and put back by the office', () => trial(async () => {
      await asked()
      await call('newsletter', 'adm_menu_claude', menu, 'claim', {})
      await call('newsletter', 'adm_menu_claude', menu, 'done', read())
      expect((await call('office', 'adm_menu_claude', menu, 'settle', { index: 0, settled: true })).claude.to_confirm[0].settled.by).toBe('office@pra-test.invalid')
      expect((await call('office', 'adm_menu_claude', menu, 'settle', { index: 0, settled: false })).claude.to_confirm[0].settled).toBeUndefined()
      expect((await call('office', 'adm_menu_claude', menu, 'settle', { index: 4 })).refused).toMatch(/not on the list/)
      expect((await call('newsletter', 'adm_menu_claude', menu, 'settle', { index: 0 })).refused).toMatch(/Only the office/)
    }))
    it('Claude opens only the file attached to a menu', () => trial(async () => {
      await call('office', 'adm_menu_file', menu, file)
      await db.query(`insert into storage.objects (bucket_id, name) values ('adm-menu', $1), ('adm-menu', $2)`, [file.path, `${menu}/other.pdf`])
      await db.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(WHO.newsletter)])
      await db.exec('set local role authenticated')
      expect((await db.query(`select name from storage.objects where bucket_id = 'adm-menu'`)).rows).toEqual([{ name: file.path }])
      await db.exec('reset role')
    }))
    it('any office account schedules it, to the menu families and staff only, with no approval', () => trial(async () => {
      await soon()
      for (const who of ['teacher', 'newsletter', 'triage']) expect((await call(who, 'adm_menu_schedule', menu, FRIDAY, mail)).refused).toMatch(/Only the office/)
      const at = `${addDays(monday, -3)}T09:30:00+00:00`
      const q = await call('office', 'adm_menu_schedule', menu, at, { ...mail, to: 'someone@gmail.com', bcc: 'someone@gmail.com' })
      expect([q.kind, q.status, q.to_addr, q.bcc_addr, q.send_at]).toEqual(['menu', 'ready', 'admin@palmriveracademy.edu.vn', 'parents_menu@palmriveracademy.edu.vn, allstaff@pra.edu.vn', at])
      expect((await call('office', 'adm_menu_edit', menu, [])).refused).toMatch(/Cancel the schedule/)
      expect((await call('office', 'adm_menu_file', menu, null)).refused).toMatch(/Cancel the schedule/)
      expect((await call('office', 'adm_menu_claude', menu, 'ask', {})).refused).toMatch(/Cancel the schedule/)
      const again = await call('office', 'adm_menu_schedule', menu, null, mail)
      expect((await queue()).map((x) => x.status).sort()).toEqual(['cancelled', 'ready'])
      expect((await call('office', 'adm_menu_unschedule', again.id)).status).toBe('cancelled')
      expect((await call('office', 'adm_menu_edit', menu, [])).id).toBe(menu)
    }))
    it('refuses a menu with a day missing, a week that is over, and a second sending', () => trial(async () => {
      await soon()
      await call('office', 'adm_menu_edit', menu, [{ lang: 'vi', meal: 'lunch', day: 4, dishes: [] }])
      expect((await call('office', 'adm_menu_schedule', menu, null, mail)).refused).toMatch(/Every day needs its lunch/)
      await call('office', 'adm_menu_edit', menu, [{ lang: 'vi', meal: 'lunch', day: 4, dishes: ['Phở'] }])
      expect((await call('office', 'adm_menu_schedule', menu, `${addDays(monday, 5)}T00:00:00+07:00`, mail)).refused).toMatch(/after the week/)
      expect((await call('office', 'adm_menu_schedule', menu, `${addDays(monday, 4)}T16:00:00+07:00`, mail)).status).toBe('ready')
      await db.exec(`update adm_mail_queue set status = 'sent' where kind = 'menu'`)
      expect((await call('office', 'adm_menu_schedule', menu, null, mail)).refused).toMatch(/already been sent/)
      expect((await call('office', 'adm_menu_edit', menu, [])).refused).toMatch(/has been sent/)
    }))
    it('a test goes to staff only, marked as a test, and leaves the menu open', () => trial(async () => {
      expect((await call('office', 'adm_menu_test', menu, mail, 'mum@gmail.com')).refused).toMatch(/staff addresses only/)
      for (const list of ['parents_menu@palmriveracademy.edu.vn', 'allstaff@pra.edu.vn']) expect((await call('office', 'adm_menu_test', menu, mail, list)).refused).toMatch(/staff addresses only/)
      const q = await call('office', 'adm_menu_test', menu, mail, 'bowen@pra.edu.vn, hien.c@pra.edu.vn')
      expect([q.kind, q.bcc_addr || '', q.subject]).toEqual(['menu_test', '', `[Test] ${mail.subject}`])
      expect(q.html).toMatch(/^<html><body style="margin:0"><div[^>]*><b>Test<\/b> from .+Families have not received this\.<\/div><p>Menu<\/p>/)
      expect((await call('teacher', 'adm_menu_test', menu, mail, 'bowen@pra.edu.vn')).refused).toMatch(/Only the office/)
      expect((await call('office', 'adm_menu_edit', menu, [])).id).toBe(menu)
    }))
    it('goes out with the mailer at its time; twelve hours late it waits for a person, and says so', () => trial(async () => {
      const key = (await db.query('select key from adm_mailer_key')).rows[0].key
      const due = async () => (await db.query('select adm_mailer_due($1) d', [key])).rows[0].d.jobs.filter((j) => j.kind === 'menu')
      await soon()
      await call('office', 'adm_menu_schedule', menu, `${addDays(monday, -3)}T16:30:00+07:00`, mail)
      expect(await due()).toEqual([])
      await db.exec(`update adm_mail_queue set send_at = now() - interval '1 minute' where kind = 'menu'`)
      const [job] = await due()
      expect([job.to, job.subject, job.html]).toEqual(['admin@palmriveracademy.edu.vn', mail.subject, mail.html])
      await db.exec(`update adm_mail_queue set send_at = now() - interval '13 hours', requested_by = 'yvonne@pra.edu.vn' where kind = 'menu'`)
      expect(await due()).toEqual([])
      expect((await queue())[0].status).toBe('failed')
      expect((await queue('notice')).map((n) => [n.to_addr, n.subject])).toEqual([['yvonne@pra.edu.vn', 'Menu not sent: Quarter 2 · Week 9']])
      expect((await call('office', 'adm_mail_retry', (await queue())[0].id)).status).toBe('ready')
    }))
  })
})
