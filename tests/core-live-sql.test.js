import { describe, it, expect } from 'vitest'
import { stateOf } from '../scripts/check-live-sql.mjs'

const file = `
-- creates adm_things
create table if not exists adm_things (id uuid primary key);
alter table adm_students add column if not exists shoe_size text;
create policy things_read on adm_things for select to authenticated using (true);
`
const live = (cols, extra = '') => `create table public.adm_students (\n    id uuid not null,\n${cols}    level text\n);\n${extra}`
const things = 'create table public.adm_things (\n    id uuid not null\n);\ncreate policy things_read on public.adm_things for select to authenticated using (true);\n'

describe('check-live-sql', () => {
  it('tells a file that has run from one that has not, and names what is missing', () => {
    expect(stateOf(file, live('    shoe_size text,\n', things)).state).toBe('run')
    expect(stateOf(file, live('')).state).toBe('not run')
    expect(stateOf(file, live('', things))).toEqual({ state: 'partly', missing: ['column adm_students.shoe_size'] })
  })
  it('does not guess about a file that only changes data', () => {
    expect(stateOf("update adm_teachers set role = 'head' where name = 'Demo';", live('')).state).toBe('cannot tell')
  })
})
