import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  AREAS,
  STATUS_LABEL,
  YEAR_START,
  addDays,
  addLog,
  allGoals,
  fmtDay,
  fmtNum,
  goalReport,
  inYear,
  logsFor,
  removeLog,
  toggleMilestone,
  updateGoal,
  weekStartOf,
  welshPlanMinutes,
  yearClock,
  type Goal,
  type GoalLog,
  type GoalReport,
  type GoalsState,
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

interface Toast {
  id: number
  text: string
  undo?: () => void
}

export function GoalsView({ state, onState, trip }: Props) {
  const clock = yearClock()
  const goals = allGoals(state)
  const welshExtra = useMemo(() => welshPlanMinutes(trip), [trip])
  const reports = useMemo(() => {
    const m = new Map<string, GoalReport>()
    for (const g of goals) {
      m.set(g.id, goalReport(g, logsFor(state, g.id), clock, g.id === 'lang-welsh' ? welshExtra : 0))
    }
    return m
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, welshExtra, clock.today])
  const [openId, setOpenId] = useState<string | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 5000)
    return () => window.clearTimeout(t)
  }, [toast])

  useEffect(() => {
    if (!openId) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenId(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openId])

  function log(goal: Goal, entry: { date: string; value: number; note?: string }, text: string) {
    const { state: next, id } = addLog(state, goal.id, entry)
    onState(next)
    setToast({ id: Date.now(), text, undo: () => onState(removeLog(next, id)) })
  }

  const count = (s: Status) => goals.filter((g) => reports.get(g.id)!.status === s).length
  const behind = count('behind')
  const summary = clock.started
    ? [`${count('on')} on track`, behind ? `${behind} behind` : '', count('done') ? `${count('done')} done` : '']
        .filter(Boolean)
        .join(' · ')
    : `${goals.length} goals ready`
  const weekly = goals.filter((g) => g.kind === 'weekly')
  const monday = weekStartOf(clock.week)
  const openGoal = openId ? state.goals[openId] : null

  return (
    <div className="goals">
      <header className="goals-head">
        <p className="goals-kicker">2027 goals</p>
        <h1 className="goals-big">
          {clock.ended ? '2027 is done' : clock.started ? `Day ${clock.dayNumber}` : `${clock.daysUntil} days`}
          <span>{clock.ended ? '' : clock.started ? ' of 365' : ' until 2027'}</span>
        </h1>
        <div className="goals-yearbar" aria-hidden="true">
          <span style={{ width: `${clock.f * 100}%` }} />
        </div>
        <p className="goals-sub">{summary}</p>
      </header>

      <section className="goals-box">
        <h2 className="goals-h2">
          This week
          {clock.started && !clock.ended && (
            <small>
              {fmtDay(monday)} – {fmtDay(addDays(monday, 6))}
            </small>
          )}
        </h2>
        <ul className="goals-habits">
          {weekly.map((g) => {
            const r = reports.get(g.id)!
            return (
              <li key={g.id}>
                <button
                  type="button"
                  className={`goals-check ${r.thisWeek ? 'is-done' : ''}`}
                  disabled={!clock.started || clock.ended}
                  aria-pressed={!!r.thisWeek}
                  onClick={() => log(g, { date: clock.today, value: 1 }, `Logged: ${g.title}`)}
                  title={r.thisWeek ? 'Done this week. Tap to log another session.' : 'Log a session today'}
                >
                  {r.thisWeek ? '✓' : ''}
                  <span className="sr-only">Log {g.title}</span>
                </button>
                <button type="button" className="goals-habit-text" onClick={() => setOpenId(g.id)}>
                  {g.title}
                  <small>
                    {r.headline}
                    {clock.started ? ` · ${r.line}` : ''}
                  </small>
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      {AREAS.map((a) => {
        const list = goals.filter((g) => g.area === a.id && g.kind !== 'weekly')
        if (!list.length) return null
        return (
          <section key={a.id} className="goals-box">
            <h2 className="goals-h2">{a.title}</h2>
            <ul className={a.id === 'languages' ? 'goals-rows' : 'goals-grid'}>
              {list.map((g) => {
                const r = reports.get(g.id)!
                return (
                  <li key={g.id} className="goal-item">
                    <button type="button" className="goal-tile" onClick={() => setOpenId(g.id)}>
                      <span className="goal-tile-top">
                        <b>
                          {g.title}
                          {g.level ? <span className="goals-soft"> · {g.level}</span> : null}
                        </b>
                        <Pill status={r.status} />
                      </span>
                      <span className="goal-tile-num">{r.headline}</span>
                      <Bar report={r} />
                      {r.line && <span className="goal-tile-line">{r.line}</span>}
                    </button>
                    {g.kind === 'language' && clock.started && !clock.ended && (
                      <button
                        type="button"
                        className="goals-btn goals-plus"
                        onClick={() => log(g, { date: clock.today, value: 30 }, `Logged 30 min of ${g.title}`)}
                      >
                        +30m
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}

      {openGoal && (
        <GoalSheet
          key={openGoal.id}
          goal={openGoal}
          state={state}
          report={reports.get(openGoal.id)!}
          clock={clock}
          welshExtra={openGoal.id === 'lang-welsh' ? welshExtra : 0}
          onState={onState}
          onLog={(entry, text) => log(openGoal, entry, text)}
          onClose={() => setOpenId(null)}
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

function Pill({ status }: { status: Status }) {
  if (status === 'upcoming') return null
  return (
    <span className="goals-pill" data-status={status}>
      {STATUS_LABEL[status]}
    </span>
  )
}

function Bar({ report }: { report: GoalReport }) {
  return (
    <span className="goals-bar" data-status={report.status}>
      <span className="goals-bar-fill" style={{ width: `${report.pct * 100}%` }} />
      {report.pacePct > 0 && report.pacePct < 1 && report.status !== 'done' && (
        <span className="goals-bar-mark" style={{ left: `${report.pacePct * 100}%` }} title="Where you should be by now" />
      )}
    </span>
  )
}

function fmtValue(goal: Goal, l: GoalLog): string {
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
  welshExtra,
  onState,
  onLog,
  onClose,
}: {
  goal: Goal
  state: GoalsState
  report: GoalReport
  clock: YearClock
  welshExtra: number
  onState: (s: GoalsState) => void
  onLog: (entry: { date: string; value: number; note?: string }, text: string) => void
  onClose: () => void
}) {
  const logs = [...logsFor(state, goal.id)].reverse()
  const [showAll, setShowAll] = useState(false)
  const shown = showAll ? logs : logs.slice(0, 6)

  return (
    <div className="modal-backdrop goals-backdrop" onClick={onClose}>
      <div
        className="modal-panel goal-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="goal-sheet-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="goal-sheet-head">
          <h2 id="goal-sheet-title">{goal.title}</h2>
          <button type="button" className="ghost-btn" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="goal-sheet-now">
          <span className="goal-tile-num">{report.headline}</span>
          <Pill status={report.status} />
        </div>
        <Bar report={report} />
        <p className="goal-sheet-line">
          {report.line}
          {report.need && report.status !== 'done' && <span className="goals-soft"> · to finish: {report.need}</span>}
        </p>
        {goal.detail && <p className="goals-soft goals-small">{goal.detail}</p>}
        {welshExtra > 0 && (
          <p className="goals-soft goals-small">Includes {fmtNum(welshExtra / 60)} h from the Patagonia plan.</p>
        )}

        {goal.kind === 'milestones' || goal.milestones?.length ? (
          <Steps goal={goal} state={state} clock={clock} onState={onState} />
        ) : null}

        {goal.kind !== 'milestones' && <LogForm goal={goal} clock={clock} onLog={onLog} />}

        {goal.kind !== 'milestones' && logs.length > 0 && (
          <div className="goal-sheet-part">
            <h3>History</h3>
            <ul className="goals-history">
              {shown.map((l) => (
                <li key={l.id} className={inYear(l.date) ? '' : 'is-before'}>
                  <span className="goals-soft">{fmtDay(l.date, !inYear(l.date))}</span>
                  <b>{fmtValue(goal, l)}</b>
                  <span className="goals-history-note">{l.note}</span>
                  <button
                    type="button"
                    className="goals-x"
                    aria-label={`Delete entry from ${fmtDay(l.date)}`}
                    onClick={() => onState(removeLog(state, l.id))}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
            {logs.length > shown.length && (
              <button type="button" className="goals-link" onClick={() => setShowAll(true)}>
                Show all {logs.length}
              </button>
            )}
          </div>
        )}

        <TargetEdit goal={goal} state={state} onState={onState} />
      </div>
    </div>
  )
}

function LogForm({
  goal,
  clock,
  onLog,
}: {
  goal: Goal
  clock: YearClock
  onLog: (entry: { date: string; value: number; note?: string }, text: string) => void
}) {
  const start = goal.kind === 'language' ? '30' : goal.kind === 'metric' ? '' : '1'
  const [value, setValue] = useState(start)
  const [note, setNote] = useState('')
  const [date, setDate] = useState(clock.today)
  const num = Number(value)
  const ok = goal.kind === 'weekly' || (value.trim() !== '' && num > 0)
  const label =
    goal.kind === 'language' ? 'Minutes' : goal.kind === 'metric' ? goal.unit : goal.kind === 'count' ? 'How many' : ''

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!ok) return
    const v = goal.kind === 'weekly' ? 1 : num
    onLog({ date, value: v, note }, `Logged ${fmtValue(goal, { id: '', goalId: goal.id, date, value: v, at: '' }).toLowerCase()}`)
    setValue(start)
    setNote('')
  }

  return (
    <form className="goal-sheet-part" onSubmit={submit}>
      <h3>Log</h3>
      <div className="goals-form">
        {goal.kind !== 'weekly' && (
          <label className="goals-field goals-field-num">
            <span>{label}</span>
            <input
              className="goals-input"
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              value={value}
              autoFocus={goal.kind === 'metric'}
              onChange={(e) => setValue(e.target.value)}
            />
          </label>
        )}
        <label className="goals-field goals-field-note">
          <span>Note</span>
          <input
            className="goals-input"
            value={note}
            placeholder={goal.notePlaceholder ?? 'Optional'}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        <label className="goals-field goals-field-date">
          <span>Date</span>
          <input className="goals-input" type="date" value={date} onChange={(e) => setDate(e.target.value || clock.today)} />
        </label>
        <button type="submit" className="goals-btn is-primary" disabled={!ok}>
          Log
        </button>
      </div>
      {date < YEAR_START && (
        <p className="goals-soft goals-small">
          {goal.kind === 'metric' ? 'Before 2027: this sets your starting point.' : 'Before 2027: saved, but doesn’t count yet.'}
        </p>
      )}
    </form>
  )
}

function Steps({
  goal,
  state,
  clock,
  onState,
}: {
  goal: Goal
  state: GoalsState
  clock: YearClock
  onState: (s: GoalsState) => void
}) {
  const ms = goal.milestones ?? []
  const [text, setText] = useState('')
  const [due, setDue] = useState('')
  const save = (milestones: Milestone[]) => onState(updateGoal(state, goal.id, { milestones }))

  return (
    <div className="goal-sheet-part">
      <h3>Steps</h3>
      <ul className="goals-steps">
        {ms.map((m) => {
          const late = !m.done && m.due && m.due < clock.today
          return (
            <li key={m.id} className={m.done ? 'is-done' : late ? 'is-late' : ''}>
              <label>
                <input
                  type="checkbox"
                  checked={!!m.done}
                  onChange={() => onState(toggleMilestone(state, goal.id, m.id, clock.today))}
                />
                <span>{m.text}</span>
              </label>
              <small>{m.done ? `Done ${fmtDay(m.done)}` : m.due ? `by ${fmtDay(m.due)}` : ''}</small>
              <button
                type="button"
                className="goals-x"
                aria-label={`Delete “${m.text}”`}
                onClick={() => save(ms.filter((x) => x.id !== m.id))}
              >
                ×
              </button>
            </li>
          )
        })}
      </ul>
      <form
        className="goals-form"
        onSubmit={(e) => {
          e.preventDefault()
          const t = text.trim()
          if (!t) return
          save([...ms, { id: `m${Date.now().toString(36)}`, text: t, ...(due ? { due } : {}) }])
          setText('')
          setDue('')
        }}
      >
        <input className="goals-input goals-field-note" placeholder="Add a step" value={text} onChange={(e) => setText(e.target.value)} />
        <input className="goals-input goals-field-date" type="date" aria-label="Due date" value={due} onChange={(e) => setDue(e.target.value)} />
        <button type="submit" className="goals-btn" disabled={!text.trim()}>
          Add
        </button>
      </form>
    </div>
  )
}

function TargetEdit({ goal, state, onState }: { goal: Goal; state: GoalsState; onState: (s: GoalsState) => void }) {
  if (goal.kind === 'milestones') return null
  const unit = goal.kind === 'language' ? 'hours' : goal.kind === 'weekly' ? 'weeks' : goal.unit
  function field(label: string, value: number | null | undefined, onCommit: (n: number | null) => void) {
    return (
      <label className="goals-field goals-field-num">
        <span>{label}</span>
        <input
          className="goals-input"
          type="number"
          step="any"
          defaultValue={value ?? ''}
          key={String(value ?? '')}
          onBlur={(e) => {
            const raw = e.target.value.trim()
            const n = raw === '' ? null : Number(raw)
            if (n !== (value ?? null) && (n === null || Number.isFinite(n))) onCommit(n)
          }}
        />
      </label>
    )
  }
  return (
    <details className="goal-sheet-part goals-edit">
      <summary>Change target</summary>
      <div className="goals-form">
        {goal.kind === 'metric' &&
          field(`Start (${unit})`, goal.start, (n) => onState(updateGoal(state, goal.id, { start: n })))}
        {field(`Target (${unit})`, goal.target, (n) => {
          if (n != null && n > 0) onState(updateGoal(state, goal.id, { target: n }))
        })}
      </div>
    </details>
  )
}
