import { useState } from 'react'
import { GRAMMAR_TOPICS, type GrammarTopic } from '../data/sprint/grammarCore'
import {
  buildRound,
  loadGrammarScores,
  mixTopics,
  plain,
  saveGrammarScores,
  topicDone,
  topicProgress,
  type GrammarScores,
  type QuizItem,
} from '../lib/grammarQuiz'
import { speakWelsh } from '../lib/tts'
import { Key } from './Key'

type Screen = { name: 'list' } | { name: 'topic'; topic: GrammarTopic } | { name: 'quiz'; topics: GrammarTopic[] }

/** The grammar you need for the trip: short topics, each with a table and a quiz. */
export function GrammarCram({
  apiKey,
  daysLeft,
  onBack,
  onDone,
}: {
  apiKey: string | null
  daysLeft: number
  onBack: () => void
  /** Ticks the day's grammar: any quiz finished. */
  onDone: () => void
}) {
  const [scores, setScores] = useState<GrammarScores>(loadGrammarScores)
  // Straight to the next topic; once they're all done, straight to the mixed quiz.
  const [screen, setScreen] = useState<Screen>(() => {
    const topic = GRAMMAR_TOPICS.find((t) => !topicDone(t, scores))
    return topic ? { name: 'topic', topic } : { name: 'quiz', topics: GRAMMAR_TOPICS }
  })
  const say = (text: string) => void speakWelsh({ text, apiKey }).catch(() => {})

  const go = (s: Screen) => {
    setScreen(s)
    window.scrollTo({ top: 0 })
  }
  const record = (id: string, right: boolean) =>
    setScores((s) => {
      const next = { ...s, [id]: right ? (s[id] ?? 0) + 1 : 0 }
      saveGrammarScores(next)
      return next
    })

  if (screen.name === 'quiz') {
    const one = screen.topics.length === 1 ? screen.topics[0]! : null
    return (
      <Quiz
        topics={screen.topics}
        scores={scores}
        say={say}
        onAnswer={record}
        onFinish={onDone}
        onToday={onBack}
        onBack={() => go(one ? { name: 'topic', topic: one } : { name: 'list' })}
        onList={() => go({ name: 'list' })}
      />
    )
  }
  if (screen.name === 'topic') {
    return (
      <Topic
        topic={screen.topic}
        scores={scores}
        say={say}
        onBack={() => go({ name: 'list' })}
        onQuiz={() => go({ name: 'quiz', topics: [screen.topic] })}
      />
    )
  }

  const finished = GRAMMAR_TOPICS.filter((t) => topicDone(t, scores)).length
  const next = GRAMMAR_TOPICS.find((t) => !topicDone(t, scores))
  const todo = GRAMMAR_TOPICS.length - finished
  // Keep the last two days for mixed practice.
  const perDay = Math.max(1, Math.ceil(todo / Math.max(1, daysLeft - 2)))
  return (
    <section className="sprint sprint-panel">
      <header className="sprint-panel-head">
        <button type="button" className="talk-link" aria-keyshortcuts="Escape" onClick={onBack}>
          ← Today <Key k="Esc" />
        </button>
        <h2>Gramadeg · The grammar you need</h2>
        <p className="muted-line">
          {GRAMMAR_TOPICS.length} short topics, the most useful first. Read the table, then take the quiz. Finish any quiz to
          tick off today’s grammar. The mixed quiz brings back what you missed.
        </p>
        <p className="muted-line">
          {finished} of {GRAMMAR_TOPICS.length} done
          {next ? ` · aim for ${perDay} a day, then mix` : ' · keep them warm with the mix'}
        </p>
      </header>
      <div className="mock-actions">
        {next && (
          <button type="button" className="primary-btn" aria-keyshortcuts="Enter" onClick={() => go({ name: 'topic', topic: next })}>
            Next: {next.title} <Key k="Enter" />
          </button>
        )}
        <button
          type="button"
          className={next ? 'secondary-btn' : 'primary-btn'}
          aria-keyshortcuts={next ? 'x' : 'x Enter'}
          onClick={() => go({ name: 'quiz', topics: mixTopics(scores) })}
        >
          Mixed quiz, weakest first <Key k={next ? 'X' : 'Enter'} />
        </button>
      </div>
      <ol className="gram-list">
        {GRAMMAR_TOPICS.map((t, i) => {
          const p = topicProgress(t, scores)
          const done = topicDone(t, scores)
          return (
            <li key={t.id}>
              <button type="button" className={`sprint-step ${done ? 'done' : ''}`} onClick={() => go({ name: 'topic', topic: t })}>
                <span className="sprint-step-n" aria-hidden>
                  {done ? '✓' : i + 1}
                </span>
                <span className="sprint-step-body">
                  <span className="sprint-step-title">{t.title}</span>
                  <span className="sprint-step-detail">{t.need}</span>
                </span>
                <span className="sprint-step-min">
                  {p.right}/{p.total}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function Topic({
  topic,
  scores,
  say,
  onBack,
  onQuiz,
}: {
  topic: GrammarTopic
  scores: GrammarScores
  say: (t: string) => void
  onBack: () => void
  onQuiz: () => void
}) {
  const p = topicProgress(topic, scores)
  const table = topic.table
  const someCore = table && table.core.length < table.rows.length
  return (
    <section className="sprint sprint-panel">
      <header className="sprint-panel-head">
        <button type="button" className="talk-link" aria-keyshortcuts="Escape" onClick={onBack}>
          ← All grammar <Key k="Esc" />
        </button>
        <h2>{topic.title}</h2>
        <p className="muted-line">{topic.need}</p>
      </header>
      {table && (
        <div className="gram-table-wrap">
          <table className="gram-table">
            <thead>
              <tr>
                <th aria-label="Who" />
                {table.columns.map((c) => (
                  <th key={c.head} scope="col">
                    {c.head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={r} className={someCore && table.core.includes(i) ? 'core' : ''}>
                  <th scope="row">{r}</th>
                  {table.columns.map((c) => (
                    <td key={c.head}>
                      <button type="button" className="gram-cell" onClick={() => say(c.cells[i]!.cy)}>
                        {c.cells[i]!.cy}
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted-line">
            Tap any form to hear it.{someCore && ' Learn to say the highlighted rows; for the others, recognising them is enough.'}
          </p>
        </div>
      )}
      <ul className="gram-notes">
        {topic.notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
      <div className="sprint-lines">
        {topic.examples.map((e) => (
          <div key={e.cy} className="sprint-line">
            <button type="button" className="sprint-play" aria-label="Play" onClick={() => say(e.cy)}>
              ▶
            </button>
            <span className="sprint-line-text gram-static">
              <span className="cy">{e.cy}</span>
              <span className="sprint-en">{e.en}</span>
            </span>
          </div>
        ))}
      </div>
      <button type="button" className="primary-btn" aria-keyshortcuts="Enter" onClick={onQuiz}>
        Quiz me on this{p.right > 0 && ` (${p.right}/${p.total} right so far)`} <Key k="Enter" />
      </button>
    </section>
  )
}

function Quiz({
  topics,
  scores,
  say,
  onAnswer,
  onFinish,
  onToday,
  onBack,
  onList,
}: {
  topics: GrammarTopic[]
  scores: GrammarScores
  say: (t: string) => void
  onAnswer: (id: string, right: boolean) => void
  /** Every question of the round has been answered once. */
  onFinish: () => void
  onToday: () => void
  onBack: () => void
  onList: () => void
}) {
  const [everyone, setEveryone] = useState(false)
  const [typing, setTyping] = useState(false)
  const [items, setItems] = useState<QuizItem[]>(() => buildRound(topics, scores, false))
  const [i, setI] = useState(0)
  const [given, setGiven] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [missed, setMissed] = useState<QuizItem[]>([])
  /** Questions already brought back once this round. */
  const [again, setAgain] = useState<string[]>([])

  const restart = (all: boolean) => {
    setItems(buildRound(topics, scores, all))
    setI(0)
    setGiven(null)
    setDraft('')
    setMissed([])
    setAgain([])
  }

  const item = items[i]
  if (!item) {
    const first = items.length - again.length
    return (
      <section className="sprint sprint-panel">
        <header className="sprint-panel-head">
          <h2>{missed.length ? 'Da iawn! · Done' : 'Perffaith! · Perfect'}</h2>
          <p className="muted-line">
            {first - missed.length} of {first} right first time
          </p>
          <p className="muted-line">That’s your grammar ticked off for today.</p>
        </header>
        {missed.length > 0 && (
          <div className="kit-block">
            <h3 className="sprint-sub">Look at these again</h3>
            <ul className="gram-notes">
              {missed.map((m) => (
                <li key={m.id}>
                  {m.prompt} <strong>{m.answer}</strong>
                  {!m.produce && m.why ? <span className="sprint-en"> {m.why}</span> : null}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mock-actions">
          <button type="button" className="primary-btn" aria-keyshortcuts="Enter Escape" onClick={onToday}>
            Back to today <Key k="Enter" />
          </button>
          <button type="button" className="secondary-btn" aria-keyshortcuts="n" onClick={() => restart(everyone)}>
            Another round <Key k="N" />
          </button>
          <button type="button" className="secondary-btn" onClick={onBack}>
            {topics.length === 1 ? 'Back to the table' : 'All grammar'}
          </button>
          {topics.length === 1 && (
            <button type="button" className="secondary-btn" onClick={onList}>
              All grammar
            </button>
          )}
        </div>
      </section>
    )
  }

  const right = given !== null && item.accept.some((a) => plain(a) === plain(given))
  const answer = (text: string) => {
    if (given !== null || !text.trim()) return
    const ok = item.accept.some((a) => plain(a) === plain(text))
    setGiven(text)
    onAnswer(item.id, ok)
    if (item.sound) say(item.sound)
    // Only repeats left: the round counts, even if you leave now.
    if (items.slice(i + 1).every((x) => again.includes(x.id))) onFinish()
    if (!ok && !again.includes(item.id)) {
      setMissed((m) => [...m, item])
      setAgain((a) => [...a, item.id])
      setItems((xs) => [...xs.slice(0, i + 4), item, ...xs.slice(i + 4)])
    }
  }
  const forward = () => {
    setGiven(null)
    setDraft('')
    setI((n) => n + 1)
  }

  return (
    <section className="sprint sprint-panel">
      <header className="sprint-panel-head">
        <button type="button" className="talk-link" aria-keyshortcuts="Escape" onClick={onBack}>
          {topics.length === 1 ? '← Back to the table' : '← All grammar'} <Key k="Esc" />
        </button>
        <h2>
          Cwis · {i + 1} / {items.length}
        </h2>
        <div className="gram-options">
          <label>
            <input type="checkbox" checked={typing} aria-keyshortcuts="t" onChange={(e) => setTyping(e.target.checked)} /> Type the Welsh{' '}
            <Key k="T" />
          </label>
          <label>
            <input
              type="checkbox"
              checked={everyone}
              aria-keyshortcuts="e"
              onChange={(e) => {
                setEveryone(e.target.checked)
                restart(e.target.checked)
              }}
            />{' '}
            Every person, not just I and you <Key k="E" />
          </label>
        </div>
      </header>
      <div className="mock-card">
        <p className="mock-label">{item.hint}</p>
        <p className="mock-prompt">{item.prompt}</p>
        {typing && item.produce ? (
          <form
            className="mock-row"
            onSubmit={(e) => {
              e.preventDefault()
              answer(draft)
            }}
          >
            <input
              key={i}
              className="gram-input"
              value={draft}
              autoFocus
              autoCapitalize="none"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              lang="cy"
              aria-label="Your answer in Welsh"
              aria-keyshortcuts="/"
              disabled={given !== null}
              onChange={(e) => setDraft(e.target.value)}
            />
            {given === null && (
              <button type="submit" className="primary-btn">
                Check
              </button>
            )}
          </form>
        ) : (
          <div className="gram-choices">
            {item.options.map((o, n) => (
              <button
                key={o}
                type="button"
                className={`gram-choice ${given !== null && o === item.answer ? 'right' : ''} ${given === o && !right ? 'wrong' : ''}`}
                aria-keyshortcuts={String(n + 1)}
                disabled={given !== null}
                onClick={() => answer(o)}
              >
                {o} <Key k={String(n + 1)} />
              </button>
            ))}
          </div>
        )}
        {given !== null && (
          <div className="mock-review" role="status">
            <p className="gram-verdict">
              <strong>{right ? 'Cywir! Right.' : `Not quite: ${item.answer}`}</strong>
              {item.why && <span className="sprint-en">{item.why}</span>}
            </p>
            <div className="mock-row">
              <button type="button" className="primary-btn" autoFocus aria-keyshortcuts="Enter" onClick={forward}>
                Next <Key k="Enter" />
              </button>
              {item.sound && (
                <button type="button" className="secondary-btn" aria-keyshortcuts="r" onClick={() => say(item.sound!)}>
                  ▶ Hear it <Key k="R" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
