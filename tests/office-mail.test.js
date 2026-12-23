import { Buffer } from 'node:buffer'
import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { DEFAULT_TEMPLATES, SPOTS, listMail, listNewsletterJobs, mayHaveGone, mergeWording, queueTrialMail, renderFamily, retryMail, sampleVars, saveTemplate, listTemplates } from '../src/lib/mail.js'

describe('the wording', () => {
  it('fills every spot it offers, in both languages', () => {
    for (const k of ['enroll_family', 'web_family']) {
      for (const lang of ['en', 'vi']) {
        const out = renderFamily(DEFAULT_TEMPLATES[k], lang, sampleVars(k, 'en'), sampleVars(k, 'vi'))
        for (const s of SPOTS[k]) expect(`${out.subject}${out.text}`).not.toContain(`{${s.key}}`)
      }
    }
  })
  it('shows the contact form\'s thank-you as it goes: "parents", never the name typed', () => {
    const vars = [sampleVars('web_family', 'en'), sampleVars('web_family', 'vi')]
    expect(renderFamily(DEFAULT_TEMPLATES.web_family, 'en', ...vars).text).toMatch(/^Dear parents,/)
    const mine = { subject: { en: '', vi: 'Chào {name}' }, body: { en: '', vi: 'Kính gửi {name},' } }
    expect(renderFamily(mine, 'vi', ...vars)).toMatchObject({ subject: 'Chào ba mẹ', text: 'Kính gửi ba mẹ,' })
  })
  it('puts the family\'s language first and never lets a name become HTML', () => {
    const tpl = { subject: { en: 'Hello {child}', vi: 'Chào {child}' }, body: { en: 'EN {child}', vi: 'VI {child}' } }
    const out = renderFamily(tpl, 'vi', { child: '<b>x</b>' }, { child: 'An' })
    expect(out.subject).toBe('Chào An')
    expect(out.text).toBe('VI An\n\n------\n\nEN <b>x</b>')
    expect(out.html).toContain('EN &lt;b&gt;x&lt;/b&gt;')
  })
  it('keeps both when two people change different boxes', async () => {
    const opened = { on: true, subject: { en: 'A', vi: 'B' }, body: { en: 'C', vi: 'D' } }
    const mine = { ...opened, body: { en: 'C', vi: 'D mine' } }
    const now = { ...opened, subject: { en: 'A theirs', vi: 'B' }, on: false }
    expect(mergeWording(opened, mine, now)).toEqual({ on: false, subject: { en: 'A theirs', vi: 'B' }, body: { en: 'C', vi: 'D mine' } })
    // The same box: the last one to save it wins, as before.
    expect(mergeWording(opened, { ...opened, on: false }, { ...opened, on: true }).on).toBe(false)
    await saveTemplate('web_family', { ...mine, updated_by: 'x' })
    expect((await listTemplates()).web_family).toEqual(mine)
  })
})

describe('the outbox', () => {
  it('sends again only what did not go', async () => {
    const row = await queueTrialMail({ studentIds: ['s1'], mail: { to: 'parent@example.com', subject: 'Trial', text: 't', html: 'h' } })
    await expect(retryMail(row.id)).rejects.toThrow('Only an email that was not sent')
    expect((await listMail({ refs: ['s1'] })).map((r) => r.kind)).toEqual(['trial_family'])
  })
  it('asks before sending again only when the email may have gone', () => {
    // The sentence the database writes, read from its own file, so the two cannot drift apart.
    const [, unsure] = readFileSync('supabase/updates-2026-10-22-mail.sql', 'utf8').match(/error = '(Sending did not finish[^']*)'/)
    expect(mayHaveGone({ status: 'failed', error: unsure })).toBe(true)
    expect(mayHaveGone({ status: 'failed', error: 'Gmail refused the address' })).toBe(false)
    expect(mayHaveGone({ status: 'failed', error: null })).toBe(false)
    expect(mayHaveGone({ status: 'skipped', error: 'Not sent: more than two days late (the admin@ script was not running).' })).toBe(false)
    expect(mayHaveGone({ status: 'ready', error: unsure })).toBe(false)
  })
  it('sends a test to the sender, never to the family', async () => {
    const row = await queueTrialMail({ studentIds: ['s2'], mail: { to: 'parent@example.com', subject: 'Trial', text: 't', html: 'h' }, test: true, me: { email: 'office@pra.edu.vn' } })
    expect([row.kind, row.to_addr, row.subject]).toEqual(['trial_test', 'office@pra.edu.vn', '[Test] Trial'])
  })
  it('shows an issue\'s live schedule before older ones', async () => {
    localStorage.setItem('pra-admin-mail-v1', JSON.stringify({ queue: [
      { id: '1', kind: 'newsletter', ref_id: 'n', status: 'cancelled', created_at: '2026-12-03' }, { id: '2', kind: 'newsletter', ref_id: 'n', status: 'ready', created_at: '2026-12-01' },
    ] }))
    expect((await listNewsletterJobs()).n.id).toBe('2')
  })
})

// The script that runs in admin@ (pasted by hand into Apps Script), with Google's services stood in for.
describe('the mailer script', () => {
  const src = readFileSync('scripts/mailer/the-current-mailer.gs', 'utf8')
  const setup = ({ jobs, send, archive = () => {}, done, claim = () => true }) => {
    const calls = []
    const reply = (v, code = 200) => ({ getResponseCode: () => code, getContentText: () => JSON.stringify(v ?? null) })
    const g = {
      LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
      PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => ({ SUPABASE_URL: 'https://db.invalid', SUPABASE_KEY: 'k', MAILER_KEY: 'm' })[k] || '' }) },
      UrlFetchApp: { fetch: (url, o) => {
        const fn = url.split('/').pop()
        const body = JSON.parse(o.payload)
        calls.push([fn, body])
        if (fn === 'adm_mailer_due') return reply({ build: false, jobs })
        if (fn === 'adm_mailer_claim') return reply(claim(body))
        if (fn === 'adm_mailer_done' && done) return done(body)
        return reply(null)
      } },
      Session: { getEffectiveUser: () => ({ getEmail: () => 'admin@example.com' }) },
      Utilities: {
        Charset: { UTF_8: 'utf8' }, getUuid: () => 'u',
        base64Encode: (s) => Buffer.from(s, 'utf8').toString('base64'), base64EncodeWebSafe: (s) => Buffer.from(s, 'latin1').toString('base64url'),
      },
      Gmail: { Users: { Messages: { send: (m) => { const text = Buffer.from(m.raw, 'base64url').toString('latin1'); calls.push(['SEND', text]); return send(text) } } } },
      GmailApp: { getMessageById: () => ({ getThread: () => ({ moveToArchive: archive }) }) },
      console: { error: () => {}, log: () => {} },
    }
    const names = Object.keys(g)
    const { run } = new Function(...names, `${src}\nreturn { run: run }`)(...names.map((n) => g[n]))
    run()
    return { sends: calls.filter(([c]) => c === 'SEND').map(([, m]) => m), done: calls.filter(([c]) => c === 'adm_mailer_done').map(([, b]) => b) }
  }
  const job = { id: 'j1', kind: 'enroll_family', to: 'parent@example.com', subject: 'PRA đã nhận được đơn', text: 'x', html: '<p>x</p>', attachments: [], send_at: '2026-12-22T01:00:00Z' }

  it('sends once and reports the Gmail id', () => {
    const r = setup({ jobs: [job], send: () => ({ id: 'g1' }) })
    expect(r.sends).toHaveLength(1)
    expect(r.sends[0]).toContain('To: parent@example.com')
    expect(r.done).toEqual([expect.objectContaining({ p_id: 'j1', p_ok: true, p_message_id: 'g1' })])
  })
  it('does not send what another run has taken', () => {
    expect(setup({ jobs: [job], send: () => ({ id: 'g1' }), claim: () => false }).sends).toHaveLength(0)
  })
  it('says so when Gmail refuses it, and goes on with the next email', () => {
    const r = setup({ jobs: [job, { ...job, id: 'j2', to: 'second@example.com' }], send: (m) => { if (m.includes('To: parent@')) throw new Error('refused'); return { id: 'g2' } } })
    expect(r.done.map((d) => [d.p_id, d.p_ok])).toEqual([['j1', false], ['j2', true]])
  })
  it('counts a newsletter as sent when only archiving it fails', () => {
    const r = setup({ jobs: [{ ...job, kind: 'newsletter', to: '', bcc: 'group@example.com' }], send: () => ({ id: 'g3' }), archive: () => { throw new Error('no thread') } })
    expect(r.sends[0]).toContain('Bcc: group@example.com')
    expect(r.done).toEqual([expect.objectContaining({ p_ok: true, p_message_id: 'g3' })])
  })
  it('never reports a failure for an email that went but could not be reported', () => {
    const r = setup({ jobs: [job], send: () => ({ id: 'g4' }), done: () => { throw new Error('network') } })
    expect(r.sends).toHaveLength(1)
    expect(r.done.map((d) => d.p_ok)).toEqual([true])
  })
})
