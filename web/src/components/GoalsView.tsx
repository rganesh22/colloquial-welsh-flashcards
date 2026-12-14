import { useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent } from 'react'
import {
  AREAS,
  CEFR,
  GROUP_LABEL,
  KIND_LABEL,
  STATUS_LABEL,
  STATUS_ORDER,
  TOTAL_WEEKS,
  YEAR_START,
  activeGoals,
  addDays,
  addGoal,
  addLog,
  areaTitle,
  cumulative,
  dayDiff,
  deleteGoal,
  estimateHours,
  fmtDay,
  fmtNum,
  goalReport,
  goalsFromRaw,
  inYear,
  logsFor,
  newMilestoneId,
  readGoalsRaw,
  removeLog,
  saveGoals,
  span,
  toggleMilestone,
  updateGoal,
  weekIndex,
  weekStartOf,
  welshPlanMinutes,
  yearClock,
  type AreaId,
  type Cefr,
  type Goal,
  type GoalKind,
  type GoalLog,
  type GoalReport,
  type GoalsState,
  type LangGroup,
  type Milestone,
  type Status,
  type YearClock,
} from '../lib/goals'
import type { TripState } from '../lib/trip'

interface Props {
  state: GoalsState
  onState: (next: GoalsState) => void
  trip: TripState
}

type Filter = { kind: 'all' } | { kind: 'area'; area: AreaId } | { kind: 'attention' }

interface Toast {
  id: number
  text: string
  undo?: () => void
}

const ON_TRACK: Status[] = ['done', 'ahead', 'on']

const TALLY_LABEL: Record<Status, string> = {
  done: 'done',
  ahead: 'ahead',
  on: 'on track',
  behind: 'behind',
  off: 'off track',
  setup: 'need a starting point',
  upcoming: 'start Jan 1',
}

export function GoalsView({ state, onState, trip }: Props) {
  const clock = yearClock()
  const goals = activeGoals(state)
  const welshExtra = useMemo(() => welshPlanMinutes(trip), [trip])
  const reports = useMemo(() => {
    const m = new Map<string, GoalReport>()
    for (const g of goals) {
      m.set(g.id, goalReport(g, logsFor(state, g.id), clock, g.id === 'lang-welsh' ? welshExtra : 0))
    }
    return m
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, welshExtra, clock.today])
  const [filter, setFilter] = useState<Filter>({ kind: 'all' })
  const [openId, setOpenId] = useState<string | null>(null)
  const [focusLog, setFocusLog] = useState(false)
  const [adding, setAdding] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 6000)
    return () => window.clearTimeout(t)
  }, [toast])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      if (openId) setOpenId(null)
      else if (adding) setAdding(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openId, adding])

  function say(text: string, undo?: () => void) {
    setToast({ id: Date.now(), text, undo })
  }

  function open(id: string, log = false) {
    setFocusLog(log)
    setOpenId(id)
  }

  function quickLog(goal: Goal, value: number, label: string) {
    const { state: next, id } = addLog(state, goal.id, { date: clock.today, value })
    onState(next)
    say(label, () => onState(removeLog(next, id)))
  }

  function tickStep(goal: Goal, ms: Milestone) {
    const next = toggleMilestone(state, goal.id, ms.id, clock.today)
    onState(next)
    say(ms.done ? `Unticked “${ms.text}”` : `Done: ${ms.text}`, () =>
      onState(toggleMilestone(next, goal.id, ms.id, clock.today)),
    )
  }

  const counts = useMemo(() => {
    const c: Record<Status, number> = { done: 0, ahead: 0, on: 0, behind: 0, off: 0, setup: 0, upcoming: 0 }
    for (const r of reports.values()) c[r.status]++
    return c
  }, [reports])
  const scored = goals.length - counts.setup - counts.upcoming
  const onTrack = counts.done + counts.ahead + counts.on
  const attention = goals
    .filter((g) => {
      const s = reports.get(g.id)!.status
      return s === 'off' || s === 'behind' || s === 'setup'
    })
    .sort((a, b) => {
      const ra = reports.get(a.id)!
      const rb = reports.get(b.id)!
      const oa = STATUS_ORDER.indexOf(ra.status)
      const ob = STATUS_ORDER.indexOf(rb.status)
      return oa !== ob ? oa - ob : rb.daysBehind - ra.daysBehind
    })

  const shown = goals.filter((g) => {
    if (filter.kind === 'area') return g.area === filter.area
    if (filter.kind === 'attention') return attention.includes(g)
    return true
  })

  const openGoal = openId ? state.goals[openId] : null

  return (
    <div className="goals">
      <Hero clock={clock} counts={counts} scored={scored} onTrack={onTrack} total={goals.length} />

      <ThisWeek
        clock={clock}
        state={state}
        goals={goals}
        reports={reports}
        attention={attention}
        onOpen={open}
        onQuick={quickLog}
        onStep={tickStep}
      />

      <div className="goals-filters" role="toolbar" aria-label="Show goals">
        <button
          type="button"
          className={`goals-chip ${filter.kind === 'all' ? 'is-on' : ''}`}
          onClick={() => setFilter({ kind: 'all' })}
        >
          All <span>{goals.length}</span>
        </button>
        {attention.length > 0 && (
          <button
            type="button"
            className={`goals-chip goals-chip-warn ${filter.kind === 'attention' ? 'is-on' : ''}`}
            onClick={() => setFilter({ kind: 'attention' })}
          >
            Needs attention <span>{attention.length}</span>
          </button>
        )}
        {AREAS.map((a) => {
          const n = goals.filter((g) => g.area === a.id).length
          if (!n) return null
          return (
            <button
              key={a.id}
              type="button"
              className={`goals-chip ${filter.kind === 'area' && filter.area === a.id ? 'is-on' : ''}`}
              onClick={() => setFilter({ kind: 'area', area: a.id })}
            >
              {a.title.split(',')[0]!.split(' &')[0]} <span>{n}</span>
            </button>
          )
        })}
        <button type="button" className="goals-chip goals-chip-add" onClick={() => setAdding(true)}>
          + Add goal
        </button>
      </div>

      {AREAS.map((a) => {
        const list = shown.filter((g) => g.area === a.id)
        if (!list.length) return null
        const good = list.filter((g) => ON_TRACK.includes(reports.get(g.id)!.status)).length
        const live = list.filter((g) => !['setup', 'upcoming'].includes(reports.get(g.id)!.status)).length
        return (
          <section key={a.id} className="goals-area" aria-labelledby={`area-${a.id}`}>
            <header className="goals-area-head">
              <h2 id={`area-${a.id}`}>{a.title}</h2>
              <p>{live ? `${good} of ${live} on track` : `${list.length} goal${list.length === 1 ? '' : 's'}`}</p>
            </header>
            {a.id === 'languages' ? (
              <LanguageTable goals={list} reports={reports} clock={clock} onOpen={open} onQuick={quickLog} />
            ) : (
              <div className="goals-grid">
                {list.map((g) => (
                  <GoalCard
                    key={g.id}
                    goal={g}
                    report={reports.get(g.id)!}
                    logs={logsFor(state, g.id)}
                    clock={clock}
                    onOpen={open}
                    onQuick={quickLog}
                    onStep={tickStep}
                  />
                ))}
              </div>
            )}
          </section>
        )
      })}

      <BackupBar state={state} onState={onState} say={say} />

      {openGoal && !openGoal.deleted && (
        <GoalSheet
          key={openGoal.id}
          goal={openGoal}
          state={state}
          report={reports.get(openGoal.id)!}
          clock={clock}
          focusLog={focusLog}
          welshExtra={openGoal.id === 'lang-welsh' ? welshExtra : 0}
          onState={onState}
          onClose={() => setOpenId(null)}
          say={say}
          onStep={tickStep}
        />
      )}

      {adding && (
        <AddGoal
          onClose={() => setAdding(false)}
          onAdd={(seed) => {
            const { state: next, id } = addGoal(state, seed)
            onState(next)
            setAdding(false)
            open(id)
          }}
        />
      )}

      {toast && (
        <div className="goals-toast" role="status" key={toast.id}>
          <span>{toast.text}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                toast.undo?.()
                setToast(null)
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  )
}

// ---------- Hero ----------

function Hero({
  clock,
  counts,
  scored,
  onTrack,
  total,
}: {
  clock: YearClock
  counts: Record<Status, number>
  scored: number
  onTrack: number
  total: number
}) {
  const share = scored ? onTrack / scored : 0
  const tally: Status[] = ['done', 'ahead', 'on', 'behind', 'off', 'setup', 'upcoming']
  return (
    <section className="goals-hero">
      <div className="goals-hero-main">
        <p className="goals-kicker">2027 goals</p>
        {clock.started && !clock.ended ? (
          <>
            <h1 className="goals-big">
              Day {clock.dayNumber}
              <span> of 365</span>
            </h1>
            <p className="goals-sub">
              Week {clock.week + 1} · {clock.daysLeft} days left · {Math.round(clock.f * 100)}% of the year gone
            </p>
          </>
        ) : clock.ended ? (
          <>
            <h1 className="goals-big">2027 is done</h1>
            <p className="goals-sub">Here’s how the year went.</p>
          </>
        ) : (
          <>
            <h1 className="goals-big">
              {clock.daysUntil}
              <span> day{clock.daysUntil === 1 ? '' : 's'} to go</span>
            </h1>
            <p className="goals-sub">until 2027 starts. Set your starting points now so the pace is right from Jan 1.</p>
          </>
        )}
        <div className="goals-yearbar" aria-hidden="true">
          <span style={{ width: `${clock.f * 100}%` }} />
          {Array.from({ length: 11 }, (_, i) => (
            <i key={i} style={{ left: `${((i + 1) / 12) * 100}%` }} />
          ))}
        </div>
        <ul className="goals-tally">
          {tally.map((s) =>
            counts[s] ? (
              <li key={s} data-status={s}>
                <b>{counts[s]}</b> {TALLY_LABEL[s]}
              </li>
            ) : null,
          )}
        </ul>
      </div>
      <div className="goals-ring" aria-label={scored ? `${onTrack} of ${scored} goals on track` : `${total} goals`}>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="50" className="goals-ring-bg" />
          {scored > 0 && (
            <circle
              cx="60"
              cy="60"
              r="50"
              className="goals-ring-fg"
              strokeDasharray={`${share * 314.16} 314.16`}
              transform="rotate(-90 60 60)"
            />
          )}
        </svg>
        <div className="goals-ring-text">
          {scored ? (
            <>
              <b>
                {onTrack}/{scored}
              </b>
              <span>on track</span>
            </>
          ) : (
            <>
              <b>{total}</b>
              <span>goals</span>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

// ---------- This week ----------

function ThisWeek({
  clock,
  state,
  goals,
  reports,
  attention,
  onOpen,
  onQuick,
  onStep,
}: {
  clock: YearClock
  state: GoalsState
  goals: Goal[]
  reports: Map<string, GoalReport>
  attention: Goal[]
  onOpen: (id: string, log?: boolean) => void
  onQuick: (g: Goal, value: number, label: string) => void
  onStep: (g: Goal, m: Milestone) => void
}) {
  const weekly = goals.filter((g) => g.kind === 'weekly')
  const langs = goals.filter((g) => g.kind === 'language')
  const monday = clock.started ? weekStartOf(clock.week) : weekStartOf(weekIndex(clock.today))
  const sunday = addDays(monday, 6)
  const langMinutes = state.logs
    .filter((l) => !l.deleted && l.date >= monday && l.date <= sunday && langs.some((g) => g.id === l.goalId))
    .reduce((n, l) => n + l.value, 0)
  const langNeed = langs.reduce((n, g) => n + (reports.get(g.id)?.hoursPerWeek ?? 0), 0)
  const soon = goals
    .flatMap((g) => (g.milestones ?? []).filter((m) => !m.done && m.due).map((m) => ({ g, m })))
    .filter(({ m }) => dayDiff(clock.today, m.due!) <= 31)
    .sort((a, b) => a.m.due!.localeCompare(b.m.due!))
    .slice(0, 4)
  const setup = goals.filter((g) => reports.get(g.id)?.status === 'setup')
  const behind = attention.filter((g) => reports.get(g.id)?.status !== 'setup').slice(0, 3)

  return (
    <section className="goals-week">
      <header className="goals-week-head">
        <h2>{clock.started ? 'This week' : 'Before Jan 1'}</h2>
        <p>{clock.started ? `${fmtDay(monday)} – ${fmtDay(sunday)}` : 'Get set up'}</p>
      </header>

      <div className="goals-week-cols">
        <div className="goals-week-col">
          <h3>Weekly habits</h3>
          <ul className="goals-habits">
            {weekly.map((g) => {
              const r = reports.get(g.id)!
              return (
                <li key={g.id}>
                  <button type="button" className="goals-link" onClick={() => onOpen(g.id)}>
                    {g.title}
                    <small>
                      {r.headline}
                      {clock.started && r.status !== 'done' ? ` · ${r.paceLine}` : ''}
                    </small>
                  </button>
                  {r.thisWeek ? (
                    <span className="goals-check is-done" aria-label="Done this week">
                      ✓
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="goals-check"
                      disabled={!clock.started}
                      title={clock.started ? 'Log a session today' : 'Starts Jan 1'}
                      onClick={() => onQuick(g, 1, `Logged: ${g.title}`)}
                    >
                      <span className="sr-only">Log {g.title} this week</span>
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
          {langs.length > 0 && (
            <div className="goals-langweek">
              <div className="goals-langweek-top">
                <span>Language time this week</span>
                <b>
                  {fmtNum(langMinutes / 60)} / {fmtNum(langNeed)} h
                </b>
              </div>
              <div className="goals-bar" aria-hidden="true">
                <span style={{ width: `${Math.min(100, (langMinutes / 60 / Math.max(1, langNeed)) * 100)}%` }} />
              </div>
              <p className="goals-fine">What all {langs.length} language targets need each week from here.</p>
            </div>
          )}
        </div>

        <div className="goals-week-col">
          {setup.length > 0 && (
            <>
              <h3>Set a starting point</h3>
              <ul className="goals-todo">
                {setup.map((g) => (
                  <li key={g.id}>
                    <button type="button" className="goals-link" onClick={() => onOpen(g.id, true)}>
                      {g.title}
                      <small>{reports.get(g.id)!.paceLine}</small>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {behind.length > 0 && (
            <>
              <h3>Needs attention</h3>
              <ul className="goals-todo">
                {behind.map((g) => {
                  const r = reports.get(g.id)!
                  return (
                    <li key={g.id} data-status={r.status}>
                      <button type="button" className="goals-link" onClick={() => onOpen(g.id)}>
                        {g.title}
                        <small>
                          {r.paceLine} · {r.needLine}
                        </small>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
          {soon.length > 0 && (
            <>
              <h3>{soon.some(({ m }) => m.due! < clock.today) ? 'Overdue & due soon' : 'Due in the next month'}</h3>
              <ul className="goals-todo">
                {soon.map(({ g, m }) => (
                  <li key={`${g.id}-${m.id}`}>
                    <label className="goals-step">
                      <input type="checkbox" checked={!!m.done} onChange={() => onStep(g, m)} />
                      <span>
                        {m.text}
                        <small>
                          {g.title} · {dueWords(m.due!, clock.today)}
                        </small>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}
          {setup.length === 0 && behind.length === 0 && soon.length === 0 && (
            <p className="goals-calm">Nothing is behind. Keep logging as you go.</p>
          )}
          {!clock.started && (
            <p className="goals-fine">
              Your starting language levels are set to A0 (A1 for Welsh). Open each language to change it; the hour
              targets follow.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

function dueWords(due: string, today: string): string {
  const d = dayDiff(today, due)
  if (d < 0) return `${span(-d)} overdue`
  if (d === 0) return 'due today'
  if (d === 1) return 'due tomorrow'
  return `due ${fmtDay(due)}`
}

// ---------- Cards ----------

function StatusPill({ status }: { status: Status }) {
  return (
    <span className="goals-pill" data-status={status}>
      <i aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  )
}

function PaceBar({ report }: { report: GoalReport }) {
  return (
    <div className="goals-pacebar" data-status={report.status}>
      <span className="goals-pacebar-fill" style={{ width: `${report.pct * 100}%` }} />
      {report.pacePct > 0 && report.pacePct < 1 && report.status !== 'done' && (
        <span className="goals-pacebar-mark" style={{ left: `${report.pacePct * 100}%` }} title="Where you should be by now" />
      )}
    </div>
  )
}

function WeekStrip({ logs, clock, compact }: { logs: GoalLog[]; clock: YearClock; compact?: boolean }) {
  const counts = new Map<number, number>()
  for (const l of logs) if (inYear(l.date)) counts.set(weekIndex(l.date), (counts.get(weekIndex(l.date)) ?? 0) + 1)
  const cur = clock.started ? clock.week : -1
  const from = compact ? Math.max(0, Math.min(TOTAL_WEEKS - 12, cur - 11)) : 0
  const to = compact ? from + 12 : TOTAL_WEEKS
  const cells = []
  for (let w = from; w < to; w++) {
    const n = counts.get(w) ?? 0
    const state = n ? 'hit' : w < cur ? 'miss' : w === cur ? 'now' : 'future'
    cells.push(
      <span
        key={w}
        className="goals-weekcell"
        data-state={state}
        title={`Week ${w + 1} · ${fmtDay(weekStartOf(w))}${n ? ` · ${n} session${n === 1 ? '' : 's'}` : ''}`}
      />,
    )
  }
  return (
    <div className={`goals-weekstrip ${compact ? 'is-compact' : ''}`} aria-label="Weeks logged">
      {cells}
    </div>
  )
}

function GoalCard({
  goal,
  report,
  logs,
  clock,
  onOpen,
  onQuick,
  onStep,
}: {
  goal: Goal
  report: GoalReport
  logs: GoalLog[]
  clock: YearClock
  onOpen: (id: string, log?: boolean) => void
  onQuick: (g: Goal, value: number, label: string) => void
  onStep: (g: Goal, m: Milestone) => void
}) {
  const next = (goal.milestones ?? [])
    .filter((m) => !m.done)
    .sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999'))[0]
  return (
    <article className="goal-card" data-status={report.status}>
      <button type="button" className="goal-card-main" onClick={() => onOpen(goal.id)}>
        <div className="goal-card-top">
          <h3>{goal.title}</h3>
          <StatusPill status={report.status} />
        </div>
        <p className="goal-card-headline">{report.headline}</p>
        <PaceBar report={report} />
        {goal.kind === 'weekly' && <WeekStrip logs={logs} clock={clock} compact />}
        <p className="goal-card-pace">{report.paceLine}</p>
        {goal.kind !== 'milestones' && report.needLine && report.status !== 'done' && (
          <p className="goal-card-need">
            {goal.kind === 'weekly' ? report.needLine : `Needs ${report.needLine}`}
          </p>
        )}
      </button>
      <div className="goal-card-actions">
        {goal.kind === 'count' && (
          <button type="button" className="goals-act" onClick={() => onOpen(goal.id, true)}>
            + Log {goal.unitOne ?? goal.unit}
          </button>
        )}
        {goal.kind === 'metric' && (
          <button type="button" className="goals-act" onClick={() => onOpen(goal.id, true)}>
            + Log {goal.unit === '%' ? 'a measurement' : goal.unit === 'mi' ? 'a run' : 'a value'}
          </button>
        )}
        {goal.kind === 'weekly' &&
          (report.thisWeek ? (
            <button type="button" className="goals-act is-done" onClick={() => onQuick(goal, 1, `Logged another: ${goal.title}`)}>
              ✓ This week · log another
            </button>
          ) : (
            <button
              type="button"
              className="goals-act is-primary"
              disabled={!clock.started}
              onClick={() => onQuick(goal, 1, `Logged: ${goal.title}`)}
            >
              ✓ Log this week
            </button>
          ))}
        {goal.kind === 'milestones' && next && (
          <label className="goals-step goals-act-step">
            <input type="checkbox" checked={false} onChange={() => onStep(goal, next)} />
            <span>
              {next.text}
              {next.due && <small>{dueWords(next.due, clock.today)}</small>}
            </span>
          </label>
        )}
        {goal.kind === 'milestones' && !next && (goal.milestones?.length ?? 0) === 0 && (
          <button type="button" className="goals-act" onClick={() => onOpen(goal.id)}>
            + Add steps
          </button>
        )}
      </div>
    </article>
  )
}

function LanguageTable({
  goals,
  reports,
  clock,
  onOpen,
  onQuick,
}: {
  goals: Goal[]
  reports: Map<string, GoalReport>
  clock: YearClock
  onOpen: (id: string, log?: boolean) => void
  onQuick: (g: Goal, value: number, label: string) => void
}) {
  const total = goals.reduce((n, g) => n + g.target, 0)
  const done = goals.reduce((n, g) => n + (reports.get(g.id)?.amount ?? 0), 0)
  const perWeek = goals.reduce((n, g) => n + (reports.get(g.id)?.hoursPerWeek ?? 0), 0)
  return (
    <div className="goals-langs">
      <p className="goals-langs-sum">
        <b>
          {fmtNum(done)} / {fmtNum(total)} h
        </b>{' '}
        across {goals.length} languages · about <b>{fmtNum(perWeek)} h a week</b>
        {clock.started ? ' needed from here' : ' over the year'}
      </p>
      <ul className="goals-langlist">
        {goals.map((g) => {
          const r = reports.get(g.id)!
          return (
            <li key={g.id} className="goals-lang" data-status={r.status}>
              <button type="button" className="goals-lang-main" onClick={() => onOpen(g.id)}>
                <span className="goals-lang-name">{g.title}</span>
                <span className="goals-lang-level">
                  {g.level?.now ?? '?'} <span aria-hidden="true">→</span>
                  <span className="sr-only">to</span> <b>{g.level?.target ?? '?'}</b>
                </span>
                <span className="goals-lang-bar">
                  <PaceBar report={r} />
                </span>
                <span className="goals-lang-hours">
                  {r.headline.replace(' hours', ' h')}
                  <small>{r.status === 'done' ? 'Done' : r.needLine}</small>
                </span>
                <span className="goals-lang-status">
                  <StatusPill status={r.status} />
                </span>
              </button>
              <button
                type="button"
                className="goals-act goals-lang-add"
                disabled={!clock.started}
                title={clock.started ? 'Log 30 minutes today' : 'Starts Jan 1'}
                onClick={() => onQuick(g, 30, `Logged 30 min of ${g.title}`)}
              >
                +30m
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

// ---------- Chart ----------

const CW = 640
const CH = 200
const PAD = { l: 36, r: 12, t: 14, b: 24 }
const MONTH_LETTERS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']

function GoalChart({ goal, logs, clock, extraHours }: { goal: Goal; logs: GoalLog[]; clock: YearClock; extraHours: number }) {
  const [hover, setHover] = useState<number | null>(null)
  const isMetric = goal.kind === 'metric'
  const series = isMetric
    ? logs.map((l) => ({ day: Math.max(0, Math.min(364, dayDiff(YEAR_START, l.date))), v: l.value, date: l.date }))
    : cumulative(goal, logs).map((p) => ({ day: dayDiff(YEAR_START, p.date), v: p.total, date: p.date }))
  if (!isMetric && extraHours > 0) {
    // Plan hours aren't dated here; fold them in from the start.
    for (const p of series) p.v += extraHours
    series.unshift({ day: 0, v: extraHours, date: YEAR_START })
  }
  const start = isMetric ? (goal.start ?? series[0]?.v ?? null) : 0
  const values = [goal.target, ...series.map((p) => p.v), ...(start != null ? [start] : [])]
  let lo = isMetric ? Math.min(...values) : 0
  let hi = Math.max(...values, 1)
  if (isMetric) {
    const padY = (hi - lo || Math.abs(hi) * 0.1 || 1) * 0.15
    lo -= padY
    hi += padY
  } else hi *= 1.08
  const x = (d: number) => PAD.l + (d / 364) * (CW - PAD.l - PAD.r)
  const y = (v: number) => PAD.t + (1 - (v - lo) / (hi - lo || 1)) * (CH - PAD.t - PAD.b)
  const todayDay = clock.started ? Math.min(364, dayDiff(YEAR_START, clock.today)) : -1
  const endDay = clock.ended ? 364 : todayDay

  let path = ''
  if (isMetric) {
    path = series.map((p, i) => `${i ? 'L' : 'M'}${x(p.day)},${y(p.v)}`).join(' ')
  } else if (endDay >= 0) {
    let cur = 0
    path = `M${x(0)},${y(0)}`
    for (const p of series) {
      if (p.day > endDay) break
      path += ` L${x(p.day)},${y(cur)} L${x(p.day)},${y(p.v)}`
      cur = p.v
    }
    path += ` L${x(endDay)},${y(cur)}`
  }
  const paceFrom = isMetric ? start : 0
  const ticks = isMetric ? [lo + (hi - lo) * 0.15, (lo + hi) / 2, hi - (hi - lo) * 0.15] : [0, goal.target / 2, goal.target]

  function valueAt(day: number): number | null {
    if (isMetric) {
      let v: number | null = null
      for (const p of series) if (p.day <= day) v = p.v
      return v
    }
    let v = 0
    for (const p of series) if (p.day <= day) v = p.v
    return v
  }

  function onMove(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - box.left) / box.width) * CW
    const d = Math.round(((px - PAD.l) / (CW - PAD.l - PAD.r)) * 364)
    setHover(Math.max(0, Math.min(364, d)))
  }

  const hv = hover != null ? valueAt(hover) : null
  const hp = hover != null && paceFrom != null ? paceFrom + (goal.target - paceFrom) * (hover / 365) : null
  const unit = goal.kind === 'language' ? 'h' : goal.kind === 'weekly' ? 'weeks' : goal.unit
  const showActual = hover != null && (isMetric || hover <= endDay)

  return (
    <figure className="goals-chart">
      <svg
        viewBox={`0 0 ${CW} ${CH}`}
        role="img"
        aria-label={`${goal.title}: progress through 2027 against a straight-line pace`}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={PAD.l} x2={CW - PAD.r} y1={y(t)} y2={y(t)} className="goals-chart-grid" />
            <text x={PAD.l - 6} y={y(t) + 4} className="goals-chart-axis" textAnchor="end">
              {fmtNum(t)}
            </text>
          </g>
        ))}
        {MONTH_LETTERS.map((m, i) => {
          const d = dayDiff(YEAR_START, `2027-${String(i + 1).padStart(2, '0')}-01`)
          return (
            <text key={i} x={x(d + 14)} y={CH - 6} className="goals-chart-axis" textAnchor="middle">
              {m}
            </text>
          )
        })}
        <line x1={PAD.l} x2={CW - PAD.r} y1={y(goal.target)} y2={y(goal.target)} className="goals-chart-target" />
        <text x={CW - PAD.r} y={y(goal.target) - 5} textAnchor="end" className="goals-chart-label">
          Target {fmtNum(goal.target)}
        </text>
        {paceFrom != null && (
          <>
            <line x1={x(0)} y1={y(paceFrom)} x2={x(364)} y2={y(goal.target)} className="goals-chart-pace" />
            <text x={x(150)} y={y(paceFrom + (goal.target - paceFrom) * (150 / 365)) - 7} className="goals-chart-label">
              Pace
            </text>
          </>
        )}
        {todayDay >= 0 && !clock.ended && (
          <line x1={x(todayDay)} x2={x(todayDay)} y1={PAD.t} y2={CH - PAD.b} className="goals-chart-today" />
        )}
        {path && <path d={path} className="goals-chart-line" />}
        {isMetric &&
          series.map((p, i) => <circle key={i} cx={x(p.day)} cy={y(p.v)} r={4.5} className="goals-chart-dot" />)}
        {hover != null && (
          <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={CH - PAD.b} className="goals-chart-cross" />
        )}
      </svg>
      {hover != null && (
        <div className="goals-chart-tip" style={{ left: `${(x(hover) / CW) * 100}%` }}>
          <b>{fmtDay(addDays(YEAR_START, hover))}</b>
          {showActual && hv != null && (
            <span>
              You: {fmtNum(hv)} {unit}
            </span>
          )}
          {hp != null && (
            <span>
              Pace: {fmtNum(hp)} {unit}
            </span>
          )}
        </div>
      )}
    </figure>
  )
}

// ---------- Detail sheet ----------

function fmtLogValue(goal: Goal, l: GoalLog): string {
  if (goal.kind === 'language') {
    const h = Math.floor(l.value / 60)
    const m = l.value % 60
    return h ? `${h} h${m ? ` ${m} min` : ''}` : `${m} min`
  }
  if (goal.kind === 'metric') return `${fmtNum(l.value)}${goal.unit === '%' ? '%' : ` ${goal.unit}`}`
  if (goal.kind === 'weekly') return 'Session'
  return l.value === 1 ? `1 ${goal.unitOne ?? goal.unit}` : `${fmtNum(l.value)} ${goal.unit}`
}

function GoalSheet({
  goal,
  state,
  report,
  clock,
  focusLog,
  welshExtra,
  onState,
  onClose,
  say,
  onStep,
}: {
  goal: Goal
  state: GoalsState
  report: GoalReport
  clock: YearClock
  focusLog: boolean
  welshExtra: number
  onState: (s: GoalsState) => void
  onClose: () => void
  say: (t: string, undo?: () => void) => void
  onStep: (g: Goal, m: Milestone) => void
}) {
  const logs = logsFor(state, goal.id)
  const [showAll, setShowAll] = useState(false)
  const recent = [...logs].reverse()
  const list = showAll ? recent : recent.slice(0, 8)
  const hasSteps = goal.kind === 'milestones' || (goal.milestones?.length ?? 0) > 0
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    panelRef.current?.focus()
  }, [])

  function patch(p: Partial<Goal>) {
    onState(updateGoal(state, goal.id, p))
  }

  return (
    <div className="modal-backdrop goals-backdrop" onClick={onClose}>
      <div
        className="modal-panel goal-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="goal-sheet-title"
        tabIndex={-1}
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head goal-sheet-head">
          <div>
            <p className="goals-kicker">
              {areaTitle(goal.area)} · {KIND_LABEL[goal.kind]}
            </p>
            <h2 id="goal-sheet-title">{goal.title}</h2>
          </div>
          <button type="button" className="ghost-btn" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="goal-sheet-summary" data-status={report.status}>
          <div>
            <StatusPill status={report.status} />
            <p className="goal-sheet-headline">{report.headline}</p>
          </div>
          <div className="goal-sheet-lines">
            <p>{report.paceLine}</p>
            {report.needLine && report.status !== 'done' && (
              <p className="goals-fine">
                {goal.kind === 'weekly' || goal.kind === 'milestones' ? report.needLine : `Needs ${report.needLine} from here`}
              </p>
            )}
          </div>
        </div>
        <PaceBar report={report} />

        {goal.detail && <p className="goal-sheet-detail">{goal.detail}</p>}
        {welshExtra > 0 && (
          <p className="goals-fine">Includes {fmtNum(welshExtra / 60)} h from the Patagonia plan in 2027.</p>
        )}

        {goal.kind !== 'milestones' && (
          <GoalChart goal={goal} logs={logs} clock={clock} extraHours={welshExtra / 60} />
        )}
        {goal.kind === 'weekly' && (
          <div className="goal-sheet-block">
            <h3>Every week of 2027</h3>
            <WeekStrip logs={logs} clock={clock} />
          </div>
        )}

        {goal.kind !== 'milestones' && (
          <LogForm goal={goal} clock={clock} autoFocus={focusLog} onLog={(entry) => {
            const { state: next, id } = addLog(state, goal.id, entry)
            onState(next)
            const shown = fmtLogValue(goal, { id, goalId: goal.id, date: entry.date, value: goal.kind === 'weekly' ? 1 : entry.value, at: '' })
            say(`Logged ${goal.kind === 'weekly' ? 'a session' : shown}`, () => onState(removeLog(next, id)))
          }} />
        )}

        {hasSteps && (
          <StepsEditor goal={goal} clock={clock} onPatch={patch} onStep={(m) => onStep(goal, m)} />
        )}

        {goal.kind !== 'milestones' && (
          <div className="goal-sheet-block">
            <h3>History {logs.length > 0 && <span className="goals-count">{logs.length}</span>}</h3>
            {logs.length === 0 ? (
              <p className="goals-fine">Nothing logged yet.</p>
            ) : (
              <ul className="goals-history">
                {list.map((l) => (
                  <li key={l.id} className={inYear(l.date) ? '' : 'is-outside'}>
                    <span className="goals-history-date">{fmtDay(l.date, !inYear(l.date))}</span>
                    <span className="goals-history-val">{fmtLogValue(goal, l)}</span>
                    <span className="goals-history-note">{l.note}</span>
                    <button
                      type="button"
                      className="goals-x"
                      aria-label={`Delete entry from ${fmtDay(l.date)}`}
                      onClick={() => {
                        const next = removeLog(state, l.id)
                        onState(next)
                        say('Entry deleted', () => {
                          const { state: back } = addLog(next, goal.id, { date: l.date, value: l.value, note: l.note })
                          onState(back)
                        })
                      }}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {recent.length > list.length && (
              <button type="button" className="goals-textbtn" onClick={() => setShowAll(true)}>
                Show all {recent.length}
              </button>
            )}
          </div>
        )}

        <div className="goal-sheet-block">
          <h3>Notes</h3>
          <textarea
            className="goals-input goals-notes"
            defaultValue={goal.notes ?? ''}
            placeholder="Why this matters, the plan, links…"
            rows={3}
            onBlur={(e) => {
              if ((goal.notes ?? '') !== e.target.value) patch({ notes: e.target.value })
            }}
          />
        </div>

        <GoalSettings
          goal={goal}
          onPatch={patch}
          onDelete={() => {
            if (!window.confirm(`Remove “${goal.title}”? Its history stays in your backup but it leaves this page.`)) return
            const next = deleteGoal(state, goal.id)
            onState(next)
            onClose()
            say(`Removed ${goal.title}`, () => onState(updateGoal(next, goal.id, { deleted: false })))
          }}
        />
      </div>
    </div>
  )
}

function LogForm({
  goal,
  clock,
  autoFocus,
  onLog,
}: {
  goal: Goal
  clock: YearClock
  autoFocus: boolean
  onLog: (e: { date: string; value: number; note?: string }) => void
}) {
  const defaultValue = goal.kind === 'language' ? '30' : goal.kind === 'metric' ? '' : '1'
  const [date, setDate] = useState(clock.today)
  const [value, setValue] = useState(defaultValue)
  const [note, setNote] = useState('')
  const firstRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (autoFocus) firstRef.current?.focus()
  }, [autoFocus])

  const num = Number(value)
  const valid = value.trim() !== '' && Number.isFinite(num) && (goal.kind === 'metric' ? num > 0 : num > 0)

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    onLog({ date, value: goal.kind === 'weekly' ? 1 : num, note })
    setValue(defaultValue)
    setNote('')
  }

  const label =
    goal.kind === 'weekly' ? 'Log a session' : goal.kind === 'metric' ? 'Log a measurement' : goal.kind === 'language' ? 'Log study time' : `Log ${goal.unit}`
  const before = date < YEAR_START

  return (
    <form className="goal-sheet-block goals-logform" onSubmit={submit}>
      <h3>{label}</h3>
      <div className="goals-logrow">
        {goal.kind === 'language' && (
          <div className="goals-mins" role="group" aria-label="Minutes">
            {[15, 30, 45, 60, 90].map((m) => (
              <button
                key={m}
                type="button"
                className={`goals-chip ${value === String(m) ? 'is-on' : ''}`}
                onClick={() => setValue(String(m))}
              >
                {m < 60 ? `${m}m` : `${m / 60}h`}
              </button>
            ))}
          </div>
        )}
        {goal.kind !== 'weekly' && (
          <label className="goals-field goals-field-num">
            <span>{goal.kind === 'language' ? 'Minutes' : goal.kind === 'metric' ? goal.unit : 'How many'}</span>
            <input
              ref={goal.kind === 'metric' ? firstRef : undefined}
              className="goals-input"
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              required
            />
          </label>
        )}
        <label className="goals-field goals-field-note">
          <span>Note</span>
          <input
            ref={goal.kind !== 'metric' ? firstRef : undefined}
            className="goals-input"
            value={note}
            placeholder={goal.notePlaceholder ?? 'Optional'}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        <label className="goals-field goals-field-date">
          <span>Date</span>
          <input className="goals-input" type="date" value={date} max={clock.today > '2027-12-31' ? undefined : clock.today} onChange={(e) => setDate(e.target.value || clock.today)} />
        </label>
        <button type="submit" className="goals-act is-primary goals-logbtn" disabled={!valid}>
          Log
        </button>
      </div>
      {before && (
        <p className="goals-fine">
          {goal.kind === 'metric'
            ? 'Before 2027: this sets your starting point.'
            : 'Before 2027: kept in your history but not counted toward the goal.'}
        </p>
      )}
    </form>
  )
}

function StepsEditor({
  goal,
  clock,
  onPatch,
  onStep,
}: {
  goal: Goal
  clock: YearClock
  onPatch: (p: Partial<Goal>) => void
  onStep: (m: Milestone) => void
}) {
  const ms = goal.milestones ?? []
  const [draft, setDraft] = useState('')
  const [due, setDue] = useState('')
  function setMs(list: Milestone[]) {
    onPatch({ milestones: list })
  }
  return (
    <div className="goal-sheet-block">
      <h3>Steps</h3>
      {ms.length === 0 && <p className="goals-fine">Break it into steps with dates. Pace comes from the dates.</p>}
      <ul className="goals-steps">
        {ms.map((m, i) => {
          const overdue = !m.done && m.due && m.due < clock.today
          return (
            <li key={m.id} className={m.done ? 'is-done' : overdue ? 'is-overdue' : ''}>
              <input
                type="checkbox"
                checked={!!m.done}
                onChange={() => onStep(m)}
                aria-label={`Mark “${m.text}” ${m.done ? 'not done' : 'done'}`}
              />
              <input
                className="goals-input goals-step-text"
                defaultValue={m.text}
                aria-label="Step"
                onBlur={(e) => {
                  const t = e.target.value.trim()
                  if (t && t !== m.text) setMs(ms.map((x) => (x.id === m.id ? { ...x, text: t } : x)))
                }}
              />
              <input
                className="goals-input goals-step-due"
                type="date"
                value={m.due ?? ''}
                aria-label="Due"
                onChange={(e) =>
                  setMs(
                    ms.map((x) => {
                      if (x.id !== m.id) return x
                      if (e.target.value) return { ...x, due: e.target.value }
                      const { due: _d, ...rest } = x
                      void _d
                      return rest
                    }),
                  )
                }
              />
              <span className="goals-step-when">{m.done ? `Done ${fmtDay(m.done)}` : m.due ? dueWords(m.due, clock.today) : ''}</span>
              <span className="goals-step-moves">
                <button
                  type="button"
                  className="goals-x"
                  aria-label="Move up"
                  disabled={i === 0}
                  onClick={() => {
                    const next = [...ms]
                    ;[next[i - 1], next[i]] = [next[i]!, next[i - 1]!]
                    setMs(next)
                  }}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="goals-x"
                  aria-label={`Delete “${m.text}”`}
                  onClick={() => setMs(ms.filter((x) => x.id !== m.id))}
                >
                  ×
                </button>
              </span>
            </li>
          )
        })}
      </ul>
      <form
        className="goals-addstep"
        onSubmit={(e) => {
          e.preventDefault()
          const t = draft.trim()
          if (!t) return
          setMs([...ms, { id: newMilestoneId(), text: t, ...(due ? { due } : {}) }])
          setDraft('')
          setDue('')
        }}
      >
        <input className="goals-input" placeholder="Add a step" value={draft} onChange={(e) => setDraft(e.target.value)} />
        <input className="goals-input" type="date" value={due} aria-label="Due date" onChange={(e) => setDue(e.target.value)} />
        <button type="submit" className="goals-act" disabled={!draft.trim()}>
          Add
        </button>
      </form>
    </div>
  )
}

function NumInput({ value, onCommit, label, step = 'any' }: { value: number | null | undefined; onCommit: (n: number | null) => void; label: string; step?: string }) {
  return (
    <label className="goals-field">
      <span>{label}</span>
      <input
        className="goals-input"
        type="number"
        inputMode="decimal"
        step={step}
        defaultValue={value ?? ''}
        key={String(value ?? '')}
        onBlur={(e) => {
          const raw = e.target.value.trim()
          const n = raw === '' ? null : Number(raw)
          if (n !== null && !Number.isFinite(n)) return
          if (n !== (value ?? null)) onCommit(n)
        }}
      />
    </label>
  )
}

function GoalSettings({ goal, onPatch, onDelete }: { goal: Goal; onPatch: (p: Partial<Goal>) => void; onDelete: () => void }) {
  const lvl = goal.level
  const estimate = lvl ? estimateHours(lvl.now, lvl.target, lvl.group, lvl.factor) : 0
  return (
    <details className="goal-sheet-block goals-settings">
      <summary>Edit goal</summary>
      <div className="goals-settings-grid">
        <label className="goals-field goals-field-wide">
          <span>Title</span>
          <input
            className="goals-input"
            defaultValue={goal.title}
            onBlur={(e) => {
              const t = e.target.value.trim()
              if (t && t !== goal.title) onPatch({ title: t })
            }}
          />
        </label>
        <label className="goals-field">
          <span>Area</span>
          <select className="goals-input" value={goal.area} onChange={(e) => onPatch({ area: e.target.value as AreaId })}>
            {AREAS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </select>
        </label>

        {goal.kind === 'language' && lvl && (
          <>
            <label className="goals-field">
              <span>Level now</span>
              <select className="goals-input" value={lvl.now} onChange={(e) => onPatch({ level: { ...lvl, now: e.target.value as Cefr } })}>
                {CEFR.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="goals-field">
              <span>Target level</span>
              <select className="goals-input" value={lvl.target} onChange={(e) => onPatch({ level: { ...lvl, target: e.target.value as Cefr } })}>
                {CEFR.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="goals-field">
              <span>Difficulty</span>
              <select
                className="goals-input"
                value={lvl.group}
                onChange={(e) => onPatch({ level: { ...lvl, group: Number(e.target.value) as LangGroup } })}
              >
                {([1, 2, 3, 4] as LangGroup[]).map((g) => (
                  <option key={g} value={g}>
                    {GROUP_LABEL[g]}
                  </option>
                ))}
              </select>
            </label>
            <NumInput
              label="Target hours"
              value={goal.target}
              step="10"
              onCommit={(n) => n != null && n > 0 && onPatch({ target: n, autoTarget: false })}
            />
            <p className="goals-fine goals-field-wide">
              {goal.autoTarget !== false ? (
                <>Estimate for {lvl.now} → {lvl.target}: {estimate} h. It updates when you change the level.</>
              ) : (
                <>
                  You set {fmtNum(goal.target)} h. Estimate: {estimate} h.{' '}
                  <button type="button" className="goals-textbtn" onClick={() => onPatch({ autoTarget: true })}>
                    Use the estimate
                  </button>
                </>
              )}
            </p>
          </>
        )}

        {(goal.kind === 'count' || goal.kind === 'weekly') && (
          <NumInput
            label={goal.kind === 'weekly' ? `Target weeks (of ${TOTAL_WEEKS})` : 'Target'}
            value={goal.target}
            step="1"
            onCommit={(n) => n != null && n > 0 && onPatch({ target: Math.round(n) })}
          />
        )}
        {goal.kind === 'count' && (
          <label className="goals-field">
            <span>Unit</span>
            <input
              className="goals-input"
              defaultValue={goal.unit}
              onBlur={(e) => {
                const t = e.target.value.trim()
                if (t && t !== goal.unit) onPatch({ unit: t, unitOne: t.replace(/s$/, '') })
              }}
            />
          </label>
        )}

        {goal.kind === 'metric' && (
          <>
            <NumInput label={`Start (${goal.unit})`} value={goal.start} onCommit={(n) => onPatch({ start: n })} />
            <NumInput label={`Target (${goal.unit})`} value={goal.target} onCommit={(n) => n != null && onPatch({ target: n })} />
            <label className="goals-field">
              <span>Unit</span>
              <input
                className="goals-input"
                defaultValue={goal.unit}
                onBlur={(e) => {
                  const t = e.target.value.trim()
                  if (t && t !== goal.unit) onPatch({ unit: t })
                }}
              />
            </label>
            <label className="goals-field goals-field-check">
              <input type="checkbox" checked={!!goal.lowerIsBetter} onChange={(e) => onPatch({ lowerIsBetter: e.target.checked })} />
              <span>Lower is better</span>
            </label>
          </>
        )}

        <label className="goals-field goals-field-wide">
          <span>Description</span>
          <input
            className="goals-input"
            defaultValue={goal.detail ?? ''}
            onBlur={(e) => {
              if (e.target.value !== (goal.detail ?? '')) onPatch({ detail: e.target.value })
            }}
          />
        </label>
        {goal.kind !== 'milestones' && !(goal.milestones?.length) && (
          <p className="goals-fine goals-field-wide">
            <button type="button" className="goals-textbtn" onClick={() => onPatch({ milestones: [{ id: newMilestoneId(), text: 'First step' }] })}>
              Add steps to this goal
            </button>
          </p>
        )}
      </div>
      <button type="button" className="goals-danger" onClick={onDelete}>
        Remove goal
      </button>
    </details>
  )
}

// ---------- Add goal ----------

function AddGoal({
  onClose,
  onAdd,
}: {
  onClose: () => void
  onAdd: (seed: { area: AreaId; title: string; kind: GoalKind; target: number; unit: string }) => void
}) {
  const [area, setArea] = useState<AreaId>('fitness')
  const [title, setTitle] = useState('')
  const [kind, setKind] = useState<GoalKind>('count')
  const [target, setTarget] = useState('10')
  const [unit, setUnit] = useState('times')
  const kinds: { id: GoalKind; hint: string }[] = [
    { id: 'count', hint: 'Log items toward a total: books, gigs, videos.' },
    { id: 'weekly', hint: 'A week counts once you log a session in it.' },
    { id: 'metric', hint: 'A number you measure, moving from a start to a target.' },
    { id: 'milestones', hint: 'A checklist of steps with due dates.' },
    { id: 'language', hint: 'Study hours toward a CEFR level.' },
  ]
  const needsTarget = kind !== 'milestones'
  const ok = title.trim() && (!needsTarget || Number(target) > 0)
  return (
    <div className="modal-backdrop goals-backdrop" onClick={onClose}>
      <form
        className="modal-panel goal-sheet goals-add"
        role="dialog"
        aria-modal="true"
        aria-labelledby="goals-add-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault()
          if (!ok) return
          onAdd({ area, title: title.trim(), kind, target: Number(target) || 0, unit: kind === 'language' ? 'hours' : unit.trim() || 'times' })
        }}
      >
        <div className="modal-head">
          <h2 id="goals-add-title">Add a goal</h2>
          <button type="button" className="ghost-btn" onClick={onClose}>
            Cancel
          </button>
        </div>
        <label className="goals-field">
          <span>Goal</span>
          <input className="goals-input" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Learn 5 songs on piano" />
        </label>
        <label className="goals-field">
          <span>Area</span>
          <select className="goals-input" value={area} onChange={(e) => setArea(e.target.value as AreaId)}>
            {AREAS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="goals-kinds">
          <legend>How to track it</legend>
          {kinds.map((k) => (
            <label key={k.id} className={`goals-kind ${kind === k.id ? 'is-on' : ''}`}>
              <input type="radio" name="kind" checked={kind === k.id} onChange={() => setKind(k.id)} />
              <b>{KIND_LABEL[k.id]}</b>
              <span>{k.hint}</span>
            </label>
          ))}
        </fieldset>
        {needsTarget && (
          <div className="goals-logrow">
            <label className="goals-field">
              <span>{kind === 'weekly' ? 'Weeks' : kind === 'language' ? 'Hours' : 'Target'}</span>
              <input className="goals-input" type="number" step="any" min="0" value={target} onChange={(e) => setTarget(e.target.value)} />
            </label>
            {(kind === 'count' || kind === 'metric') && (
              <label className="goals-field">
                <span>Unit</span>
                <input className="goals-input" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="books, lb, km…" />
              </label>
            )}
          </div>
        )}
        <button type="submit" className="goals-act is-primary" disabled={!ok}>
          Add goal
        </button>
      </form>
    </div>
  )
}

// ---------- Backup ----------

function BackupBar({ state, onState, say }: { state: GoalsState; onState: (s: GoalsState) => void; say: (t: string) => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  return (
    <footer className="goals-backup">
      <p className="goals-fine">
        Saved in this browser{' '}
        {state.updatedAt ? `· last change ${fmtDay(state.updatedAt.slice(0, 10), true)}` : ''}. Signed in, it syncs with
        your account.
      </p>
      <div>
        <button
          type="button"
          className="goals-textbtn"
          onClick={() => {
            const blob = new Blob([JSON.stringify(readGoalsRaw() ?? state, null, 2)], { type: 'application/json' })
            const a = document.createElement('a')
            a.href = URL.createObjectURL(blob)
            a.download = `goals-2027-${new Date().toISOString().slice(0, 10)}.json`
            a.click()
            URL.revokeObjectURL(a.href)
          }}
        >
          Download backup
        </button>
        <button type="button" className="goals-textbtn" onClick={() => fileRef.current?.click()}>
          Restore from backup
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            try {
              const parsed = JSON.parse(await file.text()) as Record<string, unknown>
              const next = goalsFromRaw(parsed)
              if (!window.confirm(`Replace your goals with this backup (${next.logs.length} entries)?`)) return
              onState(saveGoals(next))
              say('Backup restored')
            } catch {
              say('That file isn’t a goals backup')
            }
          }}
        />
      </div>
    </footer>
  )
}
