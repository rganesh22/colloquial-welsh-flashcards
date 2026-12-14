/**
 * 2027 goals: what you're aiming for, what you've logged, and whether you're on pace.
 * Saved in this browser and, when signed in, synced with your account like the trip plan.
 */
import { getSession, sessionMinutes } from '../data/trip/plan'
import { localCalendarDay, notifyLocalChange } from './srs'
import type { TripState } from './trip'

export const YEAR_START = '2027-01-01'
export const YEAR_END = '2027-12-31'
const YEAR_DAYS = 365
const GOALS_KEY = 'goals-2027-v1'

export type AreaId =
  | 'languages'
  | 'fitness'
  | 'career'
  | 'music'
  | 'acting'
  | 'reading'
  | 'content'
  | 'community'

export const AREAS: { id: AreaId; title: string }[] = [
  { id: 'languages', title: 'Languages' },
  { id: 'fitness', title: 'Fitness, martial arts & kitchen' },
  { id: 'career', title: 'Career & shipping' },
  { id: 'music', title: 'Music & performance' },
  { id: 'acting', title: 'Acting & screenwriting' },
  { id: 'reading', title: 'Reading' },
  { id: 'content', title: 'Content creation' },
  { id: 'community', title: 'Community & service' },
]

/**
 * count: log items (books, videos) toward a total.
 * weekly: a week counts once you log at least one session in it.
 * metric: a number you measure (body fat, 1RM) moving from a start to a target.
 * milestones: a checklist of steps with due dates.
 * language: hours of study toward a level.
 */
export type GoalKind = 'count' | 'weekly' | 'metric' | 'milestones' | 'language'

type Cefr = 'A0' | 'A1' | 'A2' | 'B1'
const LEVELS: Cefr[] = ['A0', 'A1', 'A2', 'B1']

/**
 * Rough focused hours per level step (A0→A1, A1→A2, A2→B1) for an adult English
 * speaker, by difficulty 1–4. From Cambridge guided hours (B1 ≈ 350–400) scaled by
 * FSI difficulty. Only the starting target: change it on the goal.
 */
const STEP_HOURS: Record<number, number[]> = {
  1: [70, 110, 170],
  2: [90, 130, 210],
  3: [100, 150, 250],
  4: [120, 180, 300],
}

function estimateHours(now: Cefr, target: Cefr, group: number, factor = 1): number {
  let h = 0
  for (let i = LEVELS.indexOf(now); i < LEVELS.indexOf(target); i++) h += STEP_HOURS[group]![i] ?? 0
  return Math.round((h * factor) / 10) * 10
}

export interface Milestone {
  id: string
  text: string
  /** YYYY-MM-DD. */
  due?: string
  /** Day it was finished, YYYY-MM-DD. */
  done?: string
}

export interface Goal {
  id: string
  area: AreaId
  title: string
  detail?: string
  kind: GoalKind
  /** Count total, weeks, metric target value, or language hours. */
  target: number
  /** Plural unit: books, weeks, lb, %, hours. */
  unit: string
  unitOne?: string
  /** Hint for the note box when logging. */
  notePlaceholder?: string
  /** Metric starting value. Filled from the first measurement if empty. */
  start?: number | null
  lowerIsBetter?: boolean
  /** Language: the level you're aiming for. */
  level?: string
  milestones?: Milestone[]
  order: number
  updatedAt: string
}

export interface GoalLog {
  id: string
  goalId: string
  /** YYYY-MM-DD. */
  date: string
  /** Amount for counts, 1 for sessions, minutes for languages, the value for measurements. */
  value: number
  note?: string
  /** When this entry was last written; the newer copy wins in sync. */
  at: string
  deleted?: boolean
}

export interface GoalsState {
  goals: Record<string, Goal>
  logs: GoalLog[]
  updatedAt: string
}

// ---------- Dates ----------

function utc(day: string): number {
  const [y, m, d] = day.split('-').map(Number)
  return Date.UTC(y!, (m ?? 1) - 1, d ?? 1)
}

export function dayDiff(from: string, to: string): number {
  return Math.round((utc(to) - utc(from)) / 86_400_000)
}

export function addDays(day: string, n: number): string {
  return new Date(utc(day) + n * 86_400_000).toISOString().slice(0, 10)
}

function mondayOf(day: string): string {
  const dow = new Date(utc(day)).getUTCDay()
  return addDays(day, -((dow + 6) % 7))
}

/** Week 0 is the Monday-to-Sunday week holding 1 January. */
const WEEK0 = mondayOf(YEAR_START)
export const TOTAL_WEEKS = Math.floor(dayDiff(WEEK0, YEAR_END) / 7) + 1

export function weekIndex(day: string): number {
  return Math.floor(dayDiff(WEEK0, day) / 7)
}

export function weekStartOf(index: number): string {
  return addDays(WEEK0, index * 7)
}

export function inYear(day: string): boolean {
  return day >= YEAR_START && day <= YEAR_END
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function fmtDay(day: string, withYear = false): string {
  const [y, m, d] = day.split('-').map(Number)
  return `${MONTHS[(m ?? 1) - 1]} ${d}${withYear ? `, ${y}` : ''}`
}

/** Today, or ?today=YYYY-MM-DD while developing (to preview later in the year). */
export function goalsToday(): string {
  if (import.meta.env.DEV && typeof location !== 'undefined') {
    const q = new URLSearchParams(location.search).get('today')
    if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q
  }
  return localCalendarDay()
}

export interface YearClock {
  today: string
  started: boolean
  ended: boolean
  /** Days until 1 January when not started. */
  daysUntil: number
  /** Day of the year, 1-based (0 before the year). */
  dayNumber: number
  /** Share of the year gone before today, 0–1. */
  f: number
  /** Days left including today. */
  daysLeft: number
  weeksLeft: number
  week: number
}

export function yearClock(today = goalsToday()): YearClock {
  const started = today >= YEAR_START
  const ended = today > YEAR_END
  const elapsed = Math.min(YEAR_DAYS, Math.max(0, dayDiff(YEAR_START, today)))
  const daysLeft = ended ? 0 : started ? dayDiff(today, YEAR_END) + 1 : YEAR_DAYS
  return {
    today,
    started,
    ended,
    daysUntil: started ? 0 : dayDiff(today, YEAR_START),
    dayNumber: started ? elapsed + 1 : 0,
    f: elapsed / YEAR_DAYS,
    daysLeft,
    weeksLeft: daysLeft / 7,
    week: Math.min(TOTAL_WEEKS - 1, Math.max(0, weekIndex(today))),
  }
}

// ---------- Your goals ----------

function steps(list: [string, string][]): Milestone[] {
  return list.map(([text, due], i) => ({ id: `m${i + 1}`, text, due }))
}

type Seed = Omit<Goal, 'order' | 'updatedAt'>

function lang(
  id: string,
  title: string,
  target: Cefr,
  group: number,
  now: Cefr = 'A0',
  detail?: string,
  factor = 1,
): Seed {
  return {
    id: `lang-${id}`,
    area: 'languages',
    title,
    detail,
    kind: 'language',
    target: estimateHours(now, target, group, factor),
    unit: 'hours',
    unitOne: 'hour',
    notePlaceholder: 'What you did (lesson, tutor, podcast…)',
    level: target,
  }
}

const SEEDS: Seed[] = [
  lang('french', 'French', 'B1', 1),
  lang('spanish', 'Spanish', 'B1', 1),
  lang('portuguese', 'Portuguese', 'B1', 1, 'A0', 'Estimate assumes Spanish first: most grammar and vocabulary carry over.', 0.7),
  lang('welsh', 'Welsh', 'B1', 2, 'A1', 'Patagonia-plan hours you log in this app in 2027 count here too.'),
  lang('hindi', 'Hindi', 'B1', 2),
  lang('urdu', 'Urdu', 'B1', 2, 'A0', 'Spoken Urdu shares Hindi’s grammar, so the estimate assumes Hindi first and covers script and vocabulary.', 0.5),
  lang('tamil', 'Tamil', 'B1', 3),
  lang('telugu', 'Telugu', 'B1', 3),
  lang('kannada', 'Kannada', 'B1', 3, 'A0', 'Script is close to Telugu’s.'),
  lang('malayalam', 'Malayalam', 'B1', 3),
  lang('persian', 'Persian (Farsi)', 'A2', 2),
  lang('mandarin', 'Mandarin', 'A2', 4),
  lang('vietnamese', 'Vietnamese', 'A2', 3),
  {
    id: 'bodyfat',
    area: 'fitness',
    title: 'Hit 12% body fat',
    kind: 'metric',
    target: 12,
    unit: '%',
    lowerIsBetter: true,
    start: null,
    notePlaceholder: 'How you measured (DEXA, calipers, scale)',
    detail: 'Measure the same way each time, ideally every 2–4 weeks.',
  },
  {
    id: 'bench',
    area: 'fitness',
    title: '225 lb bench press 1RM',
    kind: 'metric',
    target: 225,
    unit: 'lb',
    start: null,
    notePlaceholder: 'Tested or estimated from a set (e.g. 185×5)',
    detail: 'Log a tested max, or an estimate from a hard set.',
  },
  {
    id: 'half',
    area: 'fitness',
    title: 'Run a half marathon',
    kind: 'metric',
    target: 13.1,
    unit: 'mi',
    start: null,
    notePlaceholder: 'Route or race',
    detail: 'Log your longest run. Reaching 13.1 miles is the goal.',
    milestones: steps([
      ['Pick a race and sign up', '2027-03-31'],
      ['Run a 10K (6.2 mi)', '2027-05-31'],
      ['Run 10 miles', '2027-08-31'],
      ['Race day: 13.1 miles', '2027-10-31'],
    ]),
  },
  {
    id: 'martial',
    area: 'fitness',
    title: 'Weekly martial arts classes',
    kind: 'weekly',
    target: 40,
    unit: 'weeks',
    unitOne: 'week',
    notePlaceholder: 'Muay Thai, boxing, BJJ, MMA…',
    detail: 'Any class counts: Muay Thai, boxing, BJJ or MMA.',
  },
  {
    id: 'meals',
    area: 'fitness',
    title: '15-meal solo cooking rotation',
    kind: 'count',
    target: 15,
    unit: 'meals',
    unitOne: 'meal',
    notePlaceholder: 'Meal name and protein per serving',
    detail: 'Log a high-protein vegan meal once you can cook it without the recipe.',
  },
  {
    id: 'ml-interviews',
    area: 'career',
    title: 'Frontier-lab ML interview prep',
    kind: 'milestones',
    target: 0,
    unit: 'steps',
    detail: 'ML fundamentals, coding, systems design and timed mock interviews.',
    milestones: steps([
      ['ML fundamentals review: math, deep learning, transformers', '2027-03-31'],
      ['Coding: 100 timed problems', '2027-06-30'],
      ['ML systems design: 10 practice designs', '2027-08-31'],
      ['10 timed mock interviews', '2027-10-31'],
      ['Applications and interviews scheduled', '2027-11-30'],
    ]),
  },
  {
    id: 'ship-app',
    area: 'career',
    title: 'Ship 1 app for real users',
    kind: 'milestones',
    target: 0,
    unit: 'steps',
    milestones: steps([
      ['Pick the idea and who it’s for', '2027-02-28'],
      ['Working MVP', '2027-04-30'],
      ['Deployed online', '2027-06-30'],
      ['First 10 real users', '2027-08-31'],
      ['v1 shipped from their feedback', '2027-10-31'],
    ]),
  },
  {
    id: 'ship-game',
    area: 'career',
    title: 'Ship 1 game for real users',
    kind: 'milestones',
    target: 0,
    unit: 'steps',
    milestones: steps([
      ['Concept and paper prototype', '2027-03-31'],
      ['Core loop playable', '2027-05-31'],
      ['Art, sound and polish', '2027-08-31'],
      ['Deployed online', '2027-09-30'],
      ['First real players', '2027-11-30'],
    ]),
  },
  {
    id: 'songs',
    area: 'music',
    title: '6-track multilingual EP',
    kind: 'count',
    target: 6,
    unit: 'songs',
    unitOne: 'song',
    notePlaceholder: 'Song title and language',
    detail: 'Log a song once it’s written and recorded. Releasing the EP is the last step.',
    milestones: steps([['Release the EP', '2027-12-15']]),
  },
  {
    id: 'barre',
    area: 'music',
    title: 'Guitar barre chords and fluid changes',
    kind: 'milestones',
    target: 0,
    unit: 'steps',
    milestones: steps([
      ['F major rings clean', '2027-02-28'],
      ['B minor rings clean', '2027-03-31'],
      ['A-shape and E-shape barres up the neck', '2027-05-31'],
      ['Clean F–C–G–Am changes at 80 bpm', '2027-07-31'],
      ['10 full songs with barre chords, played cleanly', '2027-10-31'],
    ]),
  },
  {
    id: 'gigs',
    area: 'music',
    title: 'Perform at 10 live events',
    kind: 'count',
    target: 10,
    unit: 'events',
    unitOne: 'event',
    notePlaceholder: 'Venue: open mic, show or busking set',
  },
  {
    id: 'acting',
    area: 'acting',
    title: 'Acting and scene-study classes',
    kind: 'weekly',
    target: 30,
    unit: 'weeks',
    unitOne: 'week',
    notePlaceholder: 'Class or scene',
    detail: 'About three 10-week terms. Change the target to match your school.',
  },
  {
    id: 'script',
    area: 'acting',
    title: 'Write a pilot or feature script',
    kind: 'milestones',
    target: 0,
    unit: 'steps',
    milestones: steps([
      ['Logline and premise', '2027-02-28'],
      ['Outline or beat sheet', '2027-04-30'],
      ['First act drafted', '2027-06-30'],
      ['Complete first draft', '2027-09-30'],
      ['Rewrite and a table read', '2027-11-30'],
    ]),
  },
  {
    id: 'books',
    area: 'reading',
    title: 'Read 10 books',
    kind: 'count',
    target: 10,
    unit: 'books',
    unitOne: 'book',
    notePlaceholder: 'Title and author',
  },
  {
    id: 'shorts',
    area: 'content',
    title: '30 short-form videos',
    kind: 'count',
    target: 30,
    unit: 'videos',
    unitOne: 'video',
    notePlaceholder: 'Title or link (1–5 min)',
  },
  {
    id: 'longform',
    area: 'content',
    title: '10 long-form videos',
    kind: 'count',
    target: 10,
    unit: 'videos',
    unitOne: 'video',
    notePlaceholder: 'Title or link (10+ min)',
  },
  {
    id: 'community-events',
    area: 'community',
    title: 'A community event every week',
    kind: 'weekly',
    target: 40,
    unit: 'weeks',
    unitOne: 'week',
    notePlaceholder: 'Event',
  },
  {
    id: 'service',
    area: 'community',
    title: 'A service activity every week',
    kind: 'weekly',
    target: 40,
    unit: 'weeks',
    unitOne: 'week',
    notePlaceholder: 'Where you helped',
  },
]

export function defaultGoals(): Record<string, Goal> {
  const out: Record<string, Goal> = {}
  SEEDS.forEach((s, i) => {
    out[s.id] = { ...s, order: i, updatedAt: '' } as Goal
  })
  return out
}

// ---------- Storage ----------

export function readGoalsRaw(): Record<string, unknown> | null {
  try {
    const raw = localStorage.getItem(GOALS_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as unknown
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

export function writeGoalsRaw(raw: Record<string, unknown>): void {
  localStorage.setItem(GOALS_KEY, JSON.stringify(raw))
}

function goalsFromRaw(raw: Record<string, unknown> | null): GoalsState {
  const goals = defaultGoals()
  const stored = raw?.goals
  if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
    for (const [id, g] of Object.entries(stored as Record<string, unknown>)) {
      const base = goals[id]
      if (!base || !g || typeof g !== 'object') continue
      const goal = g as Partial<Goal>
      goals[id] = {
        ...base,
        ...(typeof goal.target === 'number' ? { target: goal.target } : {}),
        ...(goal.start !== undefined ? { start: goal.start } : {}),
        ...(Array.isArray(goal.milestones) ? { milestones: goal.milestones } : {}),
        updatedAt: typeof goal.updatedAt === 'string' ? goal.updatedAt : '',
      }
    }
  }
  const logs = Array.isArray(raw?.logs)
    ? (raw.logs as unknown[]).filter(
        (l): l is GoalLog =>
          !!l &&
          typeof l === 'object' &&
          typeof (l as GoalLog).id === 'string' &&
          typeof (l as GoalLog).goalId === 'string' &&
          typeof (l as GoalLog).date === 'string' &&
          typeof (l as GoalLog).value === 'number',
      )
    : []
  return { goals, logs, updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : '' }
}

export function loadGoals(): GoalsState {
  return goalsFromRaw(readGoalsRaw())
}

function saveGoals(state: GoalsState): GoalsState {
  const next = { ...state, updatedAt: new Date().toISOString() }
  writeGoalsRaw(next as unknown as Record<string, unknown>)
  notifyLocalChange()
  return next
}

function newId(prefix: string): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

export function allGoals(state: GoalsState): Goal[] {
  return Object.values(state.goals).sort((a, b) => a.order - b.order)
}

export function logsFor(state: GoalsState, goalId: string): GoalLog[] {
  return state.logs
    .filter((l) => l.goalId === goalId && !l.deleted)
    .sort((a, b) => (a.date === b.date ? a.at.localeCompare(b.at) : a.date.localeCompare(b.date)))
}

export function addLog(
  state: GoalsState,
  goalId: string,
  entry: { date: string; value: number; note?: string },
): { state: GoalsState; id: string } {
  const id = newId('l')
  const log: GoalLog = {
    id,
    goalId,
    date: entry.date,
    value: entry.value,
    ...(entry.note?.trim() ? { note: entry.note.trim() } : {}),
    at: new Date().toISOString(),
  }
  let next: GoalsState = { ...state, logs: [...state.logs, log] }
  // The first measurement becomes the starting point.
  const g = state.goals[goalId]
  if (g?.kind === 'metric' && g.start == null) next = withGoal(next, goalId, { start: entry.value })
  return { state: saveGoals(next), id }
}

export function removeLog(state: GoalsState, logId: string): GoalsState {
  const at = new Date().toISOString()
  return saveGoals({
    ...state,
    logs: state.logs.map((l) => (l.id === logId ? { ...l, deleted: true, at } : l)),
  })
}

function withGoal(state: GoalsState, id: string, patch: Partial<Goal>): GoalsState {
  const cur = state.goals[id]
  if (!cur) return state
  return { ...state, goals: { ...state.goals, [id]: { ...cur, ...patch, updatedAt: new Date().toISOString() } } }
}

export function updateGoal(state: GoalsState, id: string, patch: Partial<Goal>): GoalsState {
  return saveGoals(withGoal(state, id, patch))
}

export function toggleMilestone(state: GoalsState, goalId: string, msId: string, today: string): GoalsState {
  const g = state.goals[goalId]
  if (!g?.milestones) return state
  const milestones = g.milestones.map((m) => {
    if (m.id !== msId) return m
    if (!m.done) return { ...m, done: today }
    return { id: m.id, text: m.text, ...(m.due ? { due: m.due } : {}) }
  })
  return updateGoal(state, goalId, { milestones })
}

// ---------- Welsh hours from the Patagonia plan ----------

/** Welsh minutes logged in the trip plan during 2027: sessions, busy-day minimums, outside hours. */
export function welshPlanMinutes(trip: TripState): number {
  let total = 0
  for (const [key, log] of Object.entries(trip.done)) {
    if (!log?.date || !inYear(log.date)) continue
    const s = getSession(Number(key))
    if (s) total += sessionMinutes(s).core
  }
  total += trip.light.filter(inYear).length * 10
  for (const o of trip.outside) {
    if (inYear(o.date)) total += o.minutes || 0
  }
  return total
}

// ---------- Pace ----------

export type Status = 'done' | 'on' | 'behind' | 'setup' | 'upcoming'

export const STATUS_LABEL: Record<Status, string> = {
  done: 'Done',
  on: 'On track',
  behind: 'Behind',
  setup: 'Needs a start',
  upcoming: 'Starts Jan 1',
}

export interface GoalReport {
  status: Status
  /** Progress toward the target, 0–1. */
  pct: number
  /** Where you should be by now, 0–1. */
  pacePct: number
  /** "4 / 10 books" */
  headline: string
  /** "2 weeks behind" or "Next: Working MVP · by Apr 30" */
  line: string
  /** "1 book every 5 weeks" */
  need: string
  /** Weekly goals: logged in the current week. */
  thisWeek?: boolean
}

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

export function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return '–'
  return String(round1(n))
}

export function span(days: number): string {
  const d = Math.round(Math.abs(days))
  if (d < 14) return `${d} day${d === 1 ? '' : 's'}`
  if (d < 60) return `${Math.round(d / 7)} weeks`
  const m = Math.round(d / 30.4)
  return `${m} month${m === 1 ? '' : 's'}`
}

/** Three weeks of slack before a goal counts as behind. */
const SLACK_DAYS = 21

function paceLine(daysBehind: number): string {
  return daysBehind > 3 ? `${span(daysBehind)} behind` : 'On pace'
}

function rate(remaining: number, weeksLeft: number, one: string, many: string): string {
  if (remaining <= 0) return ''
  if (weeksLeft <= 0) return `${fmtNum(remaining)} ${many} short`
  const perWeek = remaining / weeksLeft
  if (perWeek >= 0.95) return `${fmtNum(perWeek)} ${perWeek < 1.05 ? one : many} a week`
  const perMonth = perWeek * 4.345
  if (perMonth >= 1.5) return `${fmtNum(perMonth)} ${many} a month`
  return `1 ${one} every ${fmtNum(weeksLeft / remaining)} weeks`
}

function metricUnit(goal: Goal): string {
  return goal.unit === '%' ? '%' : ` ${goal.unit}`
}

export function goalReport(goal: Goal, logs: GoalLog[], clock: YearClock, extraMinutes = 0): GoalReport {
  const { f, started } = clock
  const weeksLeft = started ? clock.weeksLeft : YEAR_DAYS / 7

  if (goal.kind === 'count' || goal.kind === 'language') {
    const isLang = goal.kind === 'language'
    let amount = logs.filter((l) => inYear(l.date)).reduce((n, l) => n + l.value, 0)
    if (isLang) amount = (amount + extraMinutes) / 60
    const target = Math.max(0.0001, goal.target)
    const raw = target * f - amount
    // Books and songs arrive in lumps: allow most of one before calling it behind.
    const gap = isLang ? raw : Math.max(0, raw - 0.7)
    const daysBehind = gap / (target / YEAR_DAYS)
    const done = amount >= goal.target
    const status: Status = done ? 'done' : !started ? 'upcoming' : daysBehind > SLACK_DAYS ? 'behind' : 'on'
    const remaining = goal.target - amount
    return {
      status,
      pct: Math.min(1, amount / target),
      pacePct: f,
      headline: `${fmtNum(amount)} / ${fmtNum(goal.target)} ${isLang ? 'h' : goal.unit}`,
      line: done ? 'Target reached' : started ? paceLine(daysBehind) : '',
      need: isLang
        ? remaining > 0 ? `${fmtNum(remaining / weeksLeft)} h a week` : ''
        : rate(remaining, weeksLeft, goal.unitOne ?? goal.unit, goal.unit),
    }
  }

  if (goal.kind === 'weekly') {
    const weeks = new Set<number>()
    for (const l of logs) if (inYear(l.date)) weeks.add(weekIndex(l.date))
    const hit = weeks.size
    const completed = started ? (clock.ended ? TOTAL_WEEKS : clock.week) : 0
    let hitBefore = 0
    for (const w of weeks) if (w < completed) hitBefore++
    const missed = completed - hitBefore
    const canMiss = Math.max(0, TOTAL_WEEKS - goal.target)
    const fairShare = (canMiss * completed) / TOTAL_WEEKS
    const status: Status =
      hit >= goal.target ? 'done' : !started ? 'upcoming' : missed > fairShare + 1 ? 'behind' : 'on'
    const left = canMiss - missed
    return {
      status,
      pct: Math.min(1, hit / Math.max(1, goal.target)),
      pacePct: (completed / TOTAL_WEEKS),
      headline: `${hit} / ${goal.target} weeks`,
      line:
        status === 'done'
          ? 'Target reached'
          : left < 0
            ? `Missed too many weeks to reach ${goal.target}`
            : `Can miss ${left} more week${left === 1 ? '' : 's'}`,
      need: '',
      thisWeek: started && !clock.ended && weeks.has(clock.week),
    }
  }

  if (goal.kind === 'metric') {
    const u = metricUnit(goal)
    const start = goal.start ?? logs[0]?.value ?? null
    if (start == null) {
      return {
        status: 'setup',
        pct: 0,
        pacePct: f,
        headline: `Goal: ${fmtNum(goal.target)}${u}`,
        line: 'Log where you’re starting',
        need: '',
      }
    }
    const latest = logs[logs.length - 1]?.value ?? start
    const span0 = goal.target - start
    const reached = goal.lowerIsBetter ? latest <= goal.target : latest >= goal.target
    const expected = start + span0 * f
    const perDay = Math.abs(span0) / YEAR_DAYS
    const daysBehind = perDay > 0 ? ((expected - latest) * Math.sign(span0)) / perDay : 0
    const status: Status = reached ? 'done' : !started ? 'upcoming' : daysBehind > SLACK_DAYS ? 'behind' : 'on'
    const perMonth = (goal.target - latest) / Math.max(0.25, (started ? clock.daysLeft : YEAR_DAYS) / 30.4)
    return {
      status,
      pct: span0 === 0 ? 1 : Math.max(0, Math.min(1, (latest - start) / span0)),
      pacePct: f,
      headline: `${fmtNum(latest)}${u} → ${fmtNum(goal.target)}${u}`,
      line: reached ? 'Target reached' : started ? paceLine(daysBehind) : `Starting at ${fmtNum(start)}${u}`,
      need: reached ? '' : `${perMonth > 0 ? '+' : '−'}${fmtNum(Math.abs(perMonth))}${u} a month`,
    }
  }

  // Steps
  const ms = goal.milestones ?? []
  const done = ms.filter((m) => m.done).length
  const today = clock.today
  const dueSoFar = ms.filter((m) => m.due && m.due < today).length
  const late = ms
    .filter((m) => !m.done && m.due && m.due < today)
    .sort((a, b) => a.due!.localeCompare(b.due!))[0]
  const lateBy = late ? dayDiff(late.due!, today) : 0
  const next = ms.filter((m) => !m.done).sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999'))[0]
  const status: Status =
    ms.length && done === ms.length ? 'done' : lateBy > 14 ? 'behind' : !started && done === 0 ? 'upcoming' : 'on'
  return {
    status,
    pct: ms.length ? done / ms.length : 0,
    pacePct: ms.length ? dueSoFar / ms.length : 0,
    headline: `${done} / ${ms.length} steps`,
    line:
      status === 'done'
        ? 'All steps done'
        : late && lateBy > 0
          ? `“${late.text}” is ${span(lateBy)} late`
          : next
            ? `Next: ${next.text}${next.due ? ` · by ${fmtDay(next.due)}` : ''}`
            : 'Add a step',
    need: '',
  }
}
