/**
 * 2027 goals: what you're aiming for, what you've logged, and whether you're on pace.
 * Saved in this browser and, when signed in, synced with your account like the trip plan.
 */
import { getSession, sessionMinutes } from '../data/trip/plan'
import { localCalendarDay, notifyLocalChange } from './srs'
import type { TripState } from './trip'

export const GOALS_YEAR = 2027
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

export function areaTitle(id: AreaId): string {
  return AREAS.find((a) => a.id === id)?.title ?? id
}

/**
 * count: log items (books, videos) toward a total.
 * weekly: a week counts once you log at least one session in it.
 * metric: a number you measure (body fat, 1RM) moving from a start to a target.
 * milestones: a checklist of steps with due dates.
 * language: hours of study toward a CEFR level.
 */
export type GoalKind = 'count' | 'weekly' | 'metric' | 'milestones' | 'language'

export const KIND_LABEL: Record<GoalKind, string> = {
  count: 'Count',
  weekly: 'Weekly habit',
  metric: 'Measurement',
  milestones: 'Steps',
  language: 'Language hours',
}

export const CEFR = ['A0', 'A1', 'A2', 'B1', 'B2'] as const
export type Cefr = (typeof CEFR)[number]

/** How hard a language is for an English speaker; sets the hour estimate. */
export type LangGroup = 1 | 2 | 3 | 4

/**
 * Rough focused hours per level step (A0→A1, A1→A2, A2→B1, B1→B2) for an adult
 * English speaker. Built from Cambridge guided-learning hours (A2 ≈ 180–200,
 * B1 ≈ 350–400) scaled by FSI difficulty. A guide for pacing, not a promise.
 */
const STEP_HOURS: Record<LangGroup, number[]> = {
  1: [70, 110, 170, 200],
  2: [90, 130, 210, 250],
  3: [100, 150, 250, 300],
  4: [120, 180, 300, 350],
}

export const GROUP_LABEL: Record<LangGroup, string> = {
  1: 'Closest to English',
  2: 'Moderate',
  3: 'Hard',
  4: 'Hardest',
}

export function estimateHours(now: Cefr, target: Cefr, group: LangGroup, factor = 1): number {
  const a = CEFR.indexOf(now)
  const b = CEFR.indexOf(target)
  let h = 0
  for (let i = a; i < b; i++) h += STEP_HOURS[group][i] ?? 0
  return Math.max(0, Math.round((h * factor) / 10) * 10)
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
  /** Language level and difficulty. */
  level?: { now: Cefr; target: Cefr; group: LangGroup; factor?: number }
  /** Language: target hours follow the level estimate until you change them. */
  autoTarget?: boolean
  milestones?: Milestone[]
  /** Your own notes: why this matters, the plan, links. */
  notes?: string
  order: number
  updatedAt: string
  deleted?: boolean
  custom?: boolean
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
  const t = new Date(utc(day) + n * 86_400_000)
  return t.toISOString().slice(0, 10)
}

export function mondayOf(day: string): string {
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

// ---------- Defaults ----------

function steps(list: [string, string][]): Milestone[] {
  return list.map(([text, due], i) => ({ id: `m${i + 1}`, text, due }))
}

type Seed = Omit<Goal, 'order' | 'updatedAt'>

function lang(
  id: string,
  title: string,
  target: Cefr,
  group: LangGroup,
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
    level: { now, target, group, ...(factor !== 1 ? { factor } : {}) },
    autoTarget: true,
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

export function goalsFromRaw(raw: Record<string, unknown> | null): GoalsState {
  const goals = defaultGoals()
  const stored = raw?.goals
  if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
    for (const [id, g] of Object.entries(stored as Record<string, unknown>)) {
      if (!g || typeof g !== 'object') continue
      const goal = g as Goal
      if (typeof goal.title !== 'string' || typeof goal.kind !== 'string') continue
      goals[id] = { ...goals[id], ...goal, id }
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
  return {
    goals,
    logs,
    updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : '',
  }
}

export function loadGoals(): GoalsState {
  return goalsFromRaw(readGoalsRaw())
}

export function saveGoals(state: GoalsState): GoalsState {
  const next = { ...state, updatedAt: new Date().toISOString() }
  writeGoalsRaw(next as unknown as Record<string, unknown>)
  notifyLocalChange()
  return next
}

function newId(prefix: string): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

export function activeGoals(state: GoalsState): Goal[] {
  return Object.values(state.goals)
    .filter((g) => !g.deleted)
    .sort((a, b) => a.order - b.order)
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
  if (g?.kind === 'metric' && (g.start == null || Number.isNaN(g.start))) {
    next = withGoal(next, goalId, { start: entry.value })
  }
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
  let next: Goal = { ...cur, ...patch, updatedAt: new Date().toISOString() }
  if (next.kind === 'language' && next.level && next.autoTarget !== false && patch.target == null) {
    next = { ...next, target: estimateHours(next.level.now, next.level.target, next.level.group, next.level.factor) }
  }
  return { ...state, goals: { ...state.goals, [id]: next } }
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
    const { done: _drop, ...rest } = m
    void _drop
    return rest
  })
  return updateGoal(state, goalId, { milestones })
}

export function newMilestoneId(): string {
  return newId('m')
}

export function addGoal(
  state: GoalsState,
  seed: { area: AreaId; title: string; kind: GoalKind; target: number; unit: string },
): { state: GoalsState; id: string } {
  const id = newId('g')
  const order = Math.max(0, ...Object.values(state.goals).map((g) => g.order)) + 1
  const goal: Goal = {
    id,
    area: seed.area,
    title: seed.title,
    kind: seed.kind,
    target: seed.kind === 'milestones' ? 0 : seed.target,
    unit: seed.kind === 'weekly' ? 'weeks' : seed.kind === 'milestones' ? 'steps' : seed.unit,
    ...(seed.kind === 'weekly' ? { unitOne: 'week' } : {}),
    ...(seed.kind === 'metric' ? { start: null } : {}),
    ...(seed.kind === 'milestones' ? { milestones: [] } : {}),
    ...(seed.kind === 'language'
      ? { level: { now: 'A0' as Cefr, target: 'B1' as Cefr, group: 2 as LangGroup }, autoTarget: false, unit: 'hours', unitOne: 'hour' }
      : {}),
    custom: true,
    order,
    updatedAt: new Date().toISOString(),
  }
  return { state: saveGoals({ ...state, goals: { ...state.goals, [id]: goal } }), id }
}

export function deleteGoal(state: GoalsState, id: string): GoalsState {
  return updateGoal(state, id, { deleted: true })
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

export type Status = 'done' | 'ahead' | 'on' | 'behind' | 'off' | 'setup' | 'upcoming'

export const STATUS_LABEL: Record<Status, string> = {
  done: 'Done',
  ahead: 'Ahead',
  on: 'On track',
  behind: 'Behind',
  off: 'Off track',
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
  /** "2 weeks behind pace" */
  paceLine: string
  /** "1 book every 5 weeks" */
  needLine: string
  /** Days behind (+) or ahead (−) of a straight-line pace. */
  daysBehind: number
  /** Language goals: hours a week still needed. */
  hoursPerWeek?: number
  /** Weekly goals: logged in the current week. */
  thisWeek?: boolean
  /** Count/language/weekly: the amount so far. */
  amount: number
}

function round(n: number, digits = 1): number {
  const p = 10 ** digits
  return Math.round(n * p) / p
}

export function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return '–'
  return Number.isInteger(round(n)) ? String(Math.round(n)) : String(round(n))
}

export function span(days: number): string {
  const d = Math.round(Math.abs(days))
  if (d < 14) return `${d} day${d === 1 ? '' : 's'}`
  if (d < 60) return `${Math.round(d / 7)} weeks`
  const m = Math.round(d / 30.4)
  return `${m} month${m === 1 ? '' : 's'}`
}

function paceWords(daysBehind: number): string {
  if (Math.abs(daysBehind) <= 3) return 'Right on pace'
  return daysBehind > 0 ? `${span(daysBehind)} behind pace` : `${span(daysBehind)} ahead of pace`
}

function statusFor(daysBehind: number): Status {
  if (daysBehind < -10) return 'ahead'
  if (daysBehind <= 21) return 'on'
  if (daysBehind <= 60) return 'behind'
  return 'off'
}

function rateLine(remaining: number, weeksLeft: number, one: string, many: string): string {
  if (remaining <= 0) return 'Target reached'
  if (weeksLeft <= 0) return `${fmtNum(remaining)} ${remaining === 1 ? one : many} short`
  const perWeek = remaining / weeksLeft
  if (perWeek >= 0.95) return `${fmtNum(perWeek)} ${perWeek < 1.05 ? one : many} a week`
  const perMonth = perWeek * 4.345
  if (perMonth >= 1.5) return `${fmtNum(perMonth)} ${many} a month`
  const every = weeksLeft / remaining
  return `1 ${one} every ${fmtNum(every)} weeks`
}

function hoursLine(h: number): string {
  if (h <= 0) return 'Target reached'
  if (h < 1) return `${Math.round(h * 60)} min a week`
  return `${fmtNum(h)} h a week`
}

export function goalReport(
  goal: Goal,
  logs: GoalLog[],
  clock: YearClock,
  extraMinutes = 0,
): GoalReport {
  const { f, weeksLeft, started } = clock
  const one = goal.unitOne ?? goal.unit
  const many = goal.unit

  if (goal.kind === 'count' || goal.kind === 'language') {
    const isLang = goal.kind === 'language'
    let amount = logs.filter((l) => inYear(l.date)).reduce((n, l) => n + l.value, 0)
    if (isLang) amount = (amount + extraMinutes) / 60
    const target = Math.max(0.0001, goal.target)
    const pct = Math.min(1, amount / target)
    const expected = target * f
    // Items like books arrive in lumps; give most of one item's grace.
    const raw = expected - amount
    const gap = isLang || raw <= 0 ? raw : Math.max(0, raw - 0.7)
    const daysBehind = gap / (target / YEAR_DAYS)
    const remaining = Math.max(0, goal.target - amount)
    const fullYear = started ? weeksLeft : YEAR_DAYS / 7
    const hoursPerWeek = isLang ? remaining / Math.max(0.1, fullYear) : undefined
    const status: Status =
      amount >= goal.target && goal.target > 0 ? 'done' : !started ? 'upcoming' : statusFor(Math.max(daysBehind, -999))
    return {
      status,
      pct,
      pacePct: Math.min(1, f),
      headline: `${fmtNum(amount)} / ${fmtNum(goal.target)} ${many}`,
      paceLine: status === 'done' ? 'Target reached' : !started ? 'Not started yet' : paceWords(daysBehind),
      needLine: isLang ? hoursLine(hoursPerWeek ?? 0) : rateLine(remaining, fullYear, one, many),
      daysBehind: started ? daysBehind : 0,
      hoursPerWeek,
      amount,
    }
  }

  if (goal.kind === 'weekly') {
    const weeks = new Set<number>()
    for (const l of logs) if (inYear(l.date)) weeks.add(weekIndex(l.date))
    const hit = weeks.size
    const cur = clock.week
    const completed = started ? (clock.ended ? TOTAL_WEEKS : cur) : 0
    let hitBefore = 0
    for (const w of weeks) if (w < completed) hitBefore++
    const thisWeek = started && !clock.ended && weeks.has(cur)
    const allowed = Math.max(0, TOTAL_WEEKS - goal.target)
    const used = completed - hitBefore
    const allowedSoFar = (allowed * completed) / TOTAL_WEEKS
    let status: Status
    if (hit >= goal.target) status = 'done'
    else if (!started) status = 'upcoming'
    else if (used > allowed) status = 'off'
    else if (used <= allowedSoFar - 2) status = 'ahead'
    else if (used <= allowedSoFar + 1) status = 'on'
    else status = 'behind'
    const left = Math.max(0, allowed - used)
    const expectedHits = (goal.target * completed) / TOTAL_WEEKS
    return {
      status,
      pct: Math.min(1, hit / Math.max(1, goal.target)),
      pacePct: Math.min(1, expectedHits / Math.max(1, goal.target)),
      headline: `${hit} / ${goal.target} weeks`,
      paceLine:
        status === 'done'
          ? 'Target reached'
          : status === 'off'
            ? `Can’t reach ${goal.target} now: used ${used} skip weeks`
            : `${used} of ${allowed} skip weeks used`,
      needLine: !started
        ? `${allowed} skip weeks allowed`
        : thisWeek
          ? 'Done this week'
          : `Not yet this week · ${left} skip${left === 1 ? '' : 's'} left`,
      daysBehind: (used - allowedSoFar) * 7,
      thisWeek,
      amount: hit,
    }
  }

  if (goal.kind === 'metric') {
    const latestLog = logs.length ? logs[logs.length - 1] : undefined
    const start = goal.start ?? (logs[0]?.value ?? null)
    if (start == null) {
      return {
        status: 'setup',
        pct: 0,
        pacePct: Math.min(1, f),
        headline: `Target ${fmtNum(goal.target)}${goal.unit === '%' ? '%' : ` ${goal.unit}`}`,
        paceLine: 'Log your starting value',
        needLine: '',
        daysBehind: 0,
        amount: 0,
      }
    }
    const latest = latestLog?.value ?? start
    const span0 = goal.target - start
    const down = goal.lowerIsBetter ?? span0 < 0
    const reached = down ? latest <= goal.target : latest >= goal.target
    const pct = span0 === 0 ? 1 : Math.max(0, Math.min(1, (latest - start) / span0))
    const expected = start + span0 * f
    const sign = span0 >= 0 ? 1 : -1
    const gap = (expected - latest) * sign
    const perDay = Math.abs(span0) / YEAR_DAYS
    const daysBehind = perDay > 0 ? gap / perDay : 0
    const status: Status = reached ? 'done' : !started ? 'upcoming' : statusFor(daysBehind)
    const monthsLeft = Math.max(0.25, (started ? clock.daysLeft : YEAR_DAYS) / 30.4)
    const remaining = goal.target - latest
    const perMonth = remaining / monthsLeft
    const u = goal.unit === '%' ? '%' : ` ${goal.unit}`
    return {
      status,
      pct,
      pacePct: Math.min(1, f),
      headline: `${fmtNum(latest)}${u} → ${fmtNum(goal.target)}${u}`,
      paceLine: reached ? 'Target reached' : !started ? `Starting from ${fmtNum(start)}${u}` : paceWords(daysBehind),
      needLine: reached ? 'Hold it there' : `${perMonth > 0 ? '+' : '−'}${fmtNum(Math.abs(perMonth))}${u} a month`,
      daysBehind: started ? daysBehind : 0,
      amount: latest,
    }
  }

  // Milestones
  const ms = goal.milestones ?? []
  const total = ms.length
  const done = ms.filter((m) => m.done).length
  if (total === 0) {
    return {
      status: 'setup',
      pct: 0,
      pacePct: 0,
      headline: 'No steps yet',
      paceLine: 'Add the steps to get there',
      needLine: '',
      daysBehind: 0,
      amount: 0,
    }
  }
  const today = clock.today
  const dueSoFar = ms.filter((m) => m.due && m.due < today).length
  const overdue = ms.filter((m) => !m.done && m.due && m.due < today)
  const worst = overdue.reduce((d, m) => Math.max(d, dayDiff(m.due!, today)), 0)
  const next = ms
    .filter((m) => !m.done)
    .sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999'))[0]
  let status: Status
  if (done === total) status = 'done'
  else if (worst > 45) status = 'off'
  else if (worst > 14) status = 'behind'
  else if (done > dueSoFar) status = 'ahead'
  else if (!started && done === 0) status = 'upcoming'
  else status = 'on'
  const worstStep = overdue.sort((a, b) => a.due!.localeCompare(b.due!))[0]
  return {
    status,
    pct: done / total,
    pacePct: dueSoFar / total,
    headline: `${done} / ${total} steps`,
    paceLine:
      status === 'done'
        ? 'All steps done'
        : worstStep && worst > 0
          ? `“${worstStep.text}” is ${span(worst)} overdue`
          : done > dueSoFar
            ? `${done - dueSoFar} step${done - dueSoFar === 1 ? '' : 's'} ahead of schedule`
            : started
              ? 'On schedule'
              : 'Not started yet',
    needLine: next ? `Next: ${next.text}${next.due ? ` · by ${fmtDay(next.due)}` : ''}` : '',
    daysBehind: worst,
    amount: done,
  }
}

export const STATUS_ORDER: Status[] = ['off', 'behind', 'setup', 'on', 'upcoming', 'ahead', 'done']

/** Cumulative amount by day, for count, language and weekly charts. */
export function cumulative(goal: Goal, logs: GoalLog[]): { date: string; total: number }[] {
  const out: { date: string; total: number }[] = []
  let total = 0
  if (goal.kind === 'weekly') {
    const seen = new Set<number>()
    for (const l of logs) {
      if (!inYear(l.date)) continue
      const w = weekIndex(l.date)
      if (seen.has(w)) continue
      seen.add(w)
      total += 1
      out.push({ date: l.date, total })
    }
    return out
  }
  for (const l of logs) {
    if (!inYear(l.date)) continue
    total += goal.kind === 'language' ? l.value / 60 : l.value
    out.push({ date: l.date, total })
  }
  return out
}
