// Decides which reminder a device is due, and what it says. No I/O, so it can be tested on its own.

// Day of week, hour and that week's Monday (YYYY-MM-DD) in a time zone.
export function local(tz, d = new Date()) {
  let parts
  try {
    parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(d)
  } catch {
    return local('UTC', d)
  }
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]))
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday)
  const date = new Date(Date.UTC(+p.year, +p.month - 1, +p.day - ((day + 6) % 7)))
  const prev = new Date(date)
  prev.setUTCDate(prev.getUTCDate() - 7)
  return { day, hour: +p.hour, monday: date.toISOString().slice(0, 10), lastMonday: prev.toISOString().slice(0, 10) }
}

// 'monday' from 9am Monday, 'sunday' from 6pm Sunday, once each per week; otherwise null.
export function dueKind(t, lastSent = {}) {
  if (t.day === 1 && t.hour >= 9 && lastSent.monday !== t.monday) return 'monday'
  if (t.day === 0 && t.hour >= 18 && lastSent.sunday !== t.monday) return 'sunday'
  return null
}

const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

export function message(kind, habits, weeks, t) {
  if (kind === 'test') return { title: 'Weekly reminders', body: 'Test reminder. Notifications are working.' }
  if (!habits.length) return { title: 'Weekly check-in', body: 'Tick off what you did this week.' }
  if (kind === 'monday') {
    const last = habits.filter((h) => weeks[t.lastMonday]?.[h.id]).length
    const lead = Object.keys(weeks).length ? `Last week: ${last} of ${habits.length}. ` : ''
    return { title: 'New week', body: `${lead}This week: ${list(habits.map((h) => h.label))}.` }
  }
  const open = habits.filter((h) => !weeks[t.monday]?.[h.id]).map((h) => h.label)
  return {
    title: 'Sunday check-in',
    body: open.length ? `Still open: ${list(open)}. Tick off what you did.` : `All ${habits.length} weekly goals done. Great week.`,
  }
}
