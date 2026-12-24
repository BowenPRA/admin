// The weekly menu's own copy of the database rules (offline), and what its panels say in each state.
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it } from 'vitest'
import { askToRead, cancelAsk, claudeBusy, claudeStale, getMenu, saveBoxes, settle, startMenu, toConfirm } from '../src/lib/menu/data.js'
import { listMail, menuJob, scheduleMenu, sendMenuTest, unscheduleMenu } from '../src/lib/mail.js'
import { DEFAULT_CALENDAR } from '../src/lib/fees.js'
import { emptyMenu, nextMenuWeek } from '../src/lib/menu/week.js'
import { ClaudePanel, KitchenFile } from '../src/components/menu/MenuBits.jsx'
import MenuGrid from '../src/components/menu/MenuGrid.jsx'

const L = (en) => en
const me = { email: 'yvonne@pra.edu.vn' }
const text = (el) => renderToStaticMarkup(el).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
const mail = { subject: 'Menu', html: '<p>Menu</p>', text: 'Menu' }
const lines = [{ day: 3, meal: 'lunch', en: 'Beef against pork.', vi: 'x' }, { day: 0, meal: 'afternoon', en: 'Granola in English only.', vi: 'x' }]

describe('the weekly menu page', () => {
  let menu
  beforeEach(async () => { menu = await startMenu(emptyMenu('2027-01-11', { calendar: DEFAULT_CALENDAR }), '2026-2027') })

  it('opens on the next week PRA is open in', () => {
    const EVENTS = [{ iso: '2026-12-18', end: '2027-01-04', tag: 'off' }, { iso: '2027-02-03', end: '2027-02-15', tag: 'off' }]
    expect(['2026-12-10', '2026-12-12', '2026-12-24', '2027-01-08', '2027-01-29', '2027-02-05'].map((d) => nextMenuWeek(d, EVENTS)))
      .toEqual(['2026-12-14', '2026-12-14', '2027-01-04', '2027-01-11', '2027-02-01', '2027-02-15'])
  })
  it('a week has one menu, and a box saves without touching the others', async () => {
    expect((await startMenu(emptyMenu('2027-01-11', { calendar: DEFAULT_CALENDAR }), '2026-2027')).id).toBe(menu.id)
    await saveBoxes(menu.id, [{ lang: 'vi', meal: 'lunch', day: 2, dishes: ['Cơm'] }])
    await saveBoxes(menu.id, [{ lang: 'en', meal: 'lunch', day: 2, dishes: ['Rice'] }])
    const now = await getMenu({ monday: '2027-01-11' })
    expect([now.vi.lunch[2], now.en.lunch[2], now.en.lunch[1]]).toEqual([['Cơm'], ['Rice'], []])
  })
  it('Claude needs the kitchen’s file, and a request can be taken back', async () => {
    await expect((async () => askToRead(menu))()).rejects.toThrow(/Attach the kitchen/)
    const rows = JSON.parse(localStorage.getItem('pra-admin-menus-v1')); rows[0].file = { name: 'm.pdf' }; localStorage.setItem('pra-admin-menus-v1', JSON.stringify(rows))
    const asked = await askToRead(menu)
    expect(claudeBusy(asked)).toBe(true)
    expect(claudeBusy(await cancelAsk(asked))).toBe(false)
  })
  it('a run that died gives the menu back after 90 minutes', () => {
    const ran = (mins) => ({ claude: { status: 'working', started_on: new Date(Date.now() - mins * 60000).toISOString() } })
    expect([claudeBusy(ran(80)), claudeStale(ran(80)), claudeBusy(ran(95)), claudeStale(ran(95))]).toEqual([true, false, false, true])
  })
  it('lists Claude’s lines Monday to Friday, and ticks the right one', async () => {
    const rows = JSON.parse(localStorage.getItem('pra-admin-menus-v1')); rows[0].claude = { status: 'done', to_confirm: lines }; localStorage.setItem('pra-admin-menus-v1', JSON.stringify(rows))
    const m = await getMenu({ id: menu.id })
    expect(toConfirm(m).map((c) => [c.day, c.index])).toEqual([[0, 1], [3, 0]])
    const after = await settle(m, 1, true)
    expect(after.claude.to_confirm.map((c) => !!c.settled)).toEqual([false, true])
    expect(text(<ClaudePanel menu={after} L={L} />)).toContain('To confirm with the kitchen: 1')
  })
  it('says where Claude is, and never offers it on a closed menu', () => {
    const at = (claude, more = {}) => text(<ClaudePanel menu={{ claude: { asked_by: 'yvonne@pra.edu.vn', ...claude } }} L={L} {...more} />)
    expect(at({ status: 'requested' }, { started: { ok: true } })).toContain('Waiting for Claude')
    expect(at({ status: 'requested' }, { started: { ok: false } })).toContain('Claude could not be started')
    expect(at({ status: 'working', started_on: new Date().toISOString() })).toContain('Claude is reading the menu')
    expect(at({ status: 'failed', error: 'The file is blank.' })).toContain('The file is blank.')
    expect(at({ status: 'failed', error: 'x' }, { locked: true })).toBe('')
    expect(at({ status: 'done', to_confirm: [], fixes: [] })).toContain('match')
    expect(text(<KitchenFile menu={{ file: { name: 'a.pdf' }, claude: {} }} locked L={L} />)).not.toContain('Ask Claude')
  })
  it('one schedule at a time; a test does not count as one', async () => {
    const soon = new Date(Date.now() + 864e5).toISOString()
    await sendMenuTest({ menuId: menu.id, mail, me })
    expect(await menuJob(menu.id)).toBe(null)
    const first = await scheduleMenu({ menuId: menu.id, sendAt: soon, mail, me })
    const second = await scheduleMenu({ menuId: menu.id, sendAt: soon, mail, me })
    expect((await menuJob(menu.id)).id).toBe(second.id)
    expect((await listMail({ kinds: ['menu'] })).find((r) => r.id === first.id).status).toBe('cancelled')
    await unscheduleMenu(second.id, me)
    expect(await menuJob(menu.id)).toBe(null)
  })
  it('every box has a name of its own', () => {
    const html = renderToStaticMarkup(<MenuGrid menu={menu} text={() => ''} flags={[]} L={L} lang="en" />)
    const names = [...html.matchAll(/aria-label="([^"]+, (?:English|Vietnamese))"/g)].map((m) => m[1])
    expect([names.length, new Set(names).size]).toEqual([30, 30])
  })
})
