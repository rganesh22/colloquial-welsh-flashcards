import assert from 'node:assert/strict'
import { dueKind, local, message } from './logic.mjs'

const LA = 'America/Los_Angeles'
const at = (iso, tz = LA) => local(tz, new Date(iso))
const habits = [{ id: 'a', label: 'one' }, { id: 'b', label: 'two' }, { id: 'c', label: 'three' }]

assert.equal(dueKind(at('2027-01-04T01:30:00Z')), null) // Sunday 5:30pm
const sun = at('2027-01-04T03:00:00Z') // Sunday 7pm
assert.deepEqual([sun.monday, dueKind(sun)], ['2026-12-28', 'sunday'])
assert.equal(dueKind(sun, { sunday: '2026-12-28' }), null) // once per week
const mon = at('2027-01-04T17:30:00Z') // Monday 9:30am
assert.deepEqual([mon.monday, mon.lastMonday, dueKind(mon)], ['2027-01-04', '2026-12-28', 'monday'])
assert.equal(dueKind(at('2027-01-04T03:00:00Z', 'Asia/Kolkata')), null) // Monday 8:30am
assert.equal(at('2027-01-04T03:00:00Z', 'Not/AZone').hour, 3) // falls back to UTC

const weeks = { '2026-12-28': { a: 'x' } }
assert.equal(message('sunday', habits, weeks, sun).body, 'Still open: two and three. Tick off what you did.')
assert.equal(message('monday', habits, weeks, mon).body, 'Last week: 1 of 3. This week: one, two and three.')
assert.equal(message('sunday', habits, { '2026-12-28': { a: 1, b: 1, c: 1 } }, sun).body, 'All 3 weekly goals done. Great week.')
assert.equal(message('sunday', [], {}, sun).body, 'Tick off what you did this week.')
console.log('reminders ok')
