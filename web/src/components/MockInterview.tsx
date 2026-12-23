import { useEffect, useRef, useState } from 'react'
import { KIT_ASKS, KIT_RESCUE } from '../data/sprint/kit'
import { EXPECTED_QUESTIONS } from '../data/trip/story'
import { lineVoice } from '../lib/courseAudio'
import { getApiKey } from '../lib/gemini'
import { liveTranscriptSupported, micSupported, startMic, type MicSession } from '../lib/recorder'
import { speakWelsh } from '../lib/tts'
import type { IntroProfile } from '../lib/trip'
import { Key } from './Key'

interface Say {
  cy: string
  en: string
  note?: string
}

/** One turn of the interview. */
interface Turn {
  kind: 'answer' | 'ask' | 'rescue'
  /** What you hear (answer turns). */
  heard?: Say
  /** What you’re told to do (ask and rescue turns). */
  prompt?: string
  /** What you should say. */
  model: Say
  /** What they say back after you ask (ask turns). */
  reply?: Say
}

type Rating = 'easy' | 'effort' | 'not-yet'

const LENGTHS = [6, 10, 14]

function pick<T>(xs: T[], n: number): T[] {
  return [...xs].sort(() => Math.random() - 0.5).slice(0, n)
}

/** A mix of questions to answer, questions to ask and moments to rescue yourself. */
function buildTurns(profile: IntroProfile, total: number): Turn[] {
  const nAnswer = Math.ceil(total * 0.5)
  const nRescue = Math.max(1, Math.round(total * 0.2))
  const nAsk = total - nAnswer - nRescue

  const [first, ...rest] = EXPECTED_QUESTIONS
  const answers = [first!, ...pick(rest, nAnswer - 1)].map<Turn>((q) => {
    const a = q.answer(profile)
    return { kind: 'answer', heard: { cy: q.welsh, en: q.english }, model: { cy: a.welsh, en: a.english, note: a.note } }
  })
  const asks = pick(KIT_ASKS, nAsk).map<Turn>((a) => ({
    kind: 'ask',
    prompt: `Ask them: “${a.question.en}”`,
    model: a.question,
    reply: pick(a.answers, 1)[0],
  }))
  const rescues = pick(KIT_RESCUE, nRescue).map<Turn>((r) => ({
    kind: 'rescue',
    prompt: `You can’t keep up. Say: “${r.en}”`,
    model: r,
  }))
  // Keep the name question first, mix the rest.
  return [answers[0]!, ...pick([...answers.slice(1), ...asks, ...rescues], total - 1)]
}

/**
 * A spoken mock interview: you hear questions and answer out loud, ask your
 * own, and rescue yourself when it gets too fast. Record yourself, compare with
 * the model, and rate each turn honestly.
 */
export function MockInterview({
  profile,
  apiKeyStored,
  onBack,
}: {
  profile: IntroProfile
  apiKeyStored: string
  onBack: () => void
}) {
  const apiKey = getApiKey(apiKeyStored)
  const who = useRef<'Elena' | 'Ifor'>(Math.random() < 0.5 ? 'Elena' : 'Ifor')
  const [length, setLength] = useState(10)
  const [turns, setTurns] = useState<Turn[] | null>(null)
  const [i, setI] = useState(0)
  const [ratings, setRatings] = useState<Rating[]>([])
  const [mic, setMic] = useState<MicSession | null>(null)
  const [mine, setMine] = useState<string | null>(null)
  const [spoken, setSpoken] = useState('')
  const [reviewed, setReviewed] = useState(false)
  const [showHeard, setShowHeard] = useState(false)
  const [showReply, setShowReply] = useState(false)
  const [micDenied, setMicDenied] = useState(false)
  const myAudio = useRef<HTMLAudioElement | null>(null)

  useEffect(() => () => mic?.cancel(), [mic])

  const turn = turns?.[i] ?? null

  const say = (text: string, who2: 'Elena' | 'Ifor' | 'you') =>
    void speakWelsh({ ...lineVoice({ who: who2, welsh: text }), apiKey }).catch(() => {})

  // Answer turns play the question as soon as they appear.
  useEffect(() => {
    if (turn?.kind === 'answer' && turn.heard) say(turn.heard.cy, who.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn])

  function start() {
    // An empty profile would make “… dw i”, so borrow a name until yours is filled in.
    setTurns(buildTurns({ ...profile, name: profile.name || 'Alex' }, length))
    setI(0)
    setRatings([])
    resetTurn()
  }

  function resetTurn() {
    setMine(null)
    setSpoken('')
    setReviewed(false)
    setShowHeard(false)
    setShowReply(false)
    myAudio.current?.pause()
  }

  async function toggleRecord() {
    if (mic) {
      const m = mic
      setMic(null)
      const rec = await m.stop()
      setMine(URL.createObjectURL(rec.raw))
      setSpoken(rec.spoken ?? '')
      setReviewed(true)
      return
    }
    try {
      setMic(await startMic({ listen: liveTranscriptSupported() }))
    } catch {
      setMicDenied(true)
    }
  }

  function playMine() {
    if (!mine) return
    myAudio.current?.pause()
    myAudio.current = new Audio(mine)
    void myAudio.current.play()
  }

  function rate(r: Rating) {
    setRatings((rs) => [...rs, r])
    setI((n) => n + 1)
    resetTurn()
  }

  // ---------- Set-up ----------
  if (!turns) {
    return (
      <section className="sprint sprint-panel kit">
        <header className="sprint-panel-head">
          <button type="button" className="talk-link" aria-keyshortcuts="Escape" onClick={onBack}>
            ← Video kit <Key k="Esc" />
          </button>
          <h2>Cyfweliad ffug · Mock interview</h2>
          <p className="muted-line">
            A pretend conversation with a local. You’ll hear questions and answer out loud, ask a few of your own, and rescue
            yourself when it gets too fast. Say every answer aloud, even if you’re alone: the speaking is the point.
          </p>
        </header>
        <div className="kit-block">
          <p className="muted-line">How many turns?</p>
          <div className="mock-lengths">
            {LENGTHS.map((n, k) => (
              <button
                key={n}
                type="button"
                className={`session-pill ${length === n ? 'on' : ''}`}
                aria-pressed={length === n}
                aria-keyshortcuts={String(k + 1)}
                onClick={() => setLength(n)}
              >
                {n} turns · about {Math.round(n * 0.7)} min <Key k={String(k + 1)} />
              </button>
            ))}
          </div>
          {!profile.name && (
            <p className="muted-line">
              Your name, home city and job aren’t filled in yet, so the model answers say “Alex”. Fill in Your story to make them
              yours.
            </p>
          )}
          {!micSupported() && (
            <p className="muted-line">This browser can’t record, so you’ll say each answer aloud and check it against the model.</p>
          )}
          <button type="button" className="primary-btn" aria-keyshortcuts="Enter" onClick={start}>
            Start the interview <Key k="Enter" />
          </button>
        </div>
      </section>
    )
  }

  // ---------- Summary ----------
  if (!turn) {
    const count = (r: Rating) => ratings.filter((x) => x === r).length
    const notYet = turns.filter((_, k) => ratings[k] === 'not-yet')
    return (
      <section className="sprint sprint-panel kit">
        <header className="sprint-panel-head">
          <h2>Da iawn! · Done</h2>
          <p className="muted-line">
            {count('easy')} easy · {count('effort')} with effort · {count('not-yet')} not yet
          </p>
        </header>
        {notYet.length > 0 && (
          <div className="kit-block">
            <h3 className="sprint-sub">Say these again</h3>
            <div className="sprint-lines">
              {notYet.map((t) => (
                <div key={t.model.cy} className="sprint-line">
                  <button type="button" className="sprint-play" aria-label="Play" onClick={() => say(t.model.cy, 'you')}>
                    ▶
                  </button>
                  <span className="sprint-line-text">
                    <span className="cy">{t.model.cy}</span>
                    <span className="sprint-en">{t.model.en}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="mock-actions">
          <button type="button" className="primary-btn" aria-keyshortcuts="Enter" onClick={start}>
            Another round <Key k="Enter" />
          </button>
          <button type="button" className="secondary-btn" aria-keyshortcuts="Escape" onClick={onBack}>
            Back to the kit <Key k="Esc" />
          </button>
        </div>
      </section>
    )
  }

  // ---------- A turn ----------
  const recording = mic !== null
  return (
    <section className="sprint sprint-panel kit">
      <header className="sprint-panel-head">
        <button type="button" className="talk-link" aria-keyshortcuts="Escape" onClick={onBack}>
          ← Video kit <Key k="Esc" />
        </button>
        <h2>
          Cyfweliad ffug · {i + 1} / {turns.length}
        </h2>
      </header>

      <div className="mock-card">
        {turn.kind === 'answer' && turn.heard && (
          <>
            <p className="mock-label">{who.current} asks you…</p>
            <div className="mock-row">
              <button type="button" className="secondary-btn" aria-keyshortcuts={reviewed ? 'q' : 'q r'} onClick={() => say(turn.heard!.cy, who.current)}>
                ▶ Hear it again <Key k={reviewed ? 'Q' : 'R'} />
              </button>
              <button type="button" className="talk-link" aria-keyshortcuts="w" onClick={() => setShowHeard((v) => !v)}>
                {showHeard ? 'Hide the question' : 'Show the question'} <Key k="W" />
              </button>
            </div>
            {showHeard && (
              <p className="mock-heard">
                <span className="cy">{turn.heard.cy}</span>
                <span className="sprint-en">{turn.heard.en}</span>
              </p>
            )}
            <p className="muted-line">Answer out loud in Welsh.</p>
          </>
        )}
        {turn.kind !== 'answer' && (
          <>
            <p className="mock-label">{turn.kind === 'ask' ? 'Your turn to ask' : 'Rescue yourself'}</p>
            <p className="mock-prompt">{turn.prompt}</p>
          </>
        )}

        {!reviewed && (
          <div className="mock-row">
            {micSupported() && !micDenied ? (
              <button type="button" className={`primary-btn ${recording ? 'recording' : ''}`} aria-keyshortcuts="Space Enter" onClick={() => void toggleRecord()}>
                {recording ? 'Stop' : 'Record my answer'} <Key k="Space" />
              </button>
            ) : (
              <button type="button" className="primary-btn" aria-keyshortcuts="Enter a" onClick={() => setReviewed(true)}>
                I’ve said it: show the answer <Key k="Enter" />
              </button>
            )}
            {!recording && micSupported() && !micDenied && (
              <button type="button" className="talk-link" aria-keyshortcuts="a" onClick={() => setReviewed(true)}>
                Skip recording, show the answer <Key k="A" />
              </button>
            )}
          </div>
        )}
        {micDenied && <p className="muted-line">The microphone is blocked, so say it aloud and check it yourself.</p>}

        {reviewed && (
          <div className="mock-review">
            {mine && (
              <div className="mock-row">
                <button type="button" className="secondary-btn" aria-keyshortcuts="h" onClick={playMine}>
                  ▶ Hear me <Key k="H" />
                </button>
              </div>
            )}
            {spoken && (
              <p className="muted-line">
                Your browser heard: <em>{spoken}</em> (rough, so treat it as a hint)
              </p>
            )}
            {turn.kind === 'answer' && turn.heard && (
              <p className="mock-heard">
                <span className="cy">{turn.heard.cy}</span>
                <span className="sprint-en">{turn.heard.en}</span>
              </p>
            )}
            <p className="mock-label">
              What to say <Key k="R" />
            </p>
            <div className="sprint-line">
              <button type="button" className="sprint-play" aria-label="Play" aria-keyshortcuts="r" onClick={() => say(turn.model.cy, 'you')}>
                ▶
              </button>
              <span className="sprint-line-text">
                <span className="cy">{turn.model.cy}</span>
                <span className="sprint-en">{turn.model.en}</span>
                {turn.model.note && <span className="sprint-en">{turn.model.note}</span>}
              </span>
            </div>
            {turn.reply && (
              <>
                <p className="mock-label">{who.current} might answer…</p>
                <div className="mock-row">
                  <button type="button" className="secondary-btn" aria-keyshortcuts="t" onClick={() => say(turn.reply!.cy, who.current)}>
                    ▶ Hear their answer <Key k="T" />
                  </button>
                  <button type="button" className="talk-link" aria-keyshortcuts="y" onClick={() => setShowReply((v) => !v)}>
                    {showReply ? 'Hide the text' : 'Show the text'} <Key k="Y" />
                  </button>
                </div>
                {showReply && (
                  <p className="mock-heard">
                    <span className="cy">{turn.reply.cy}</span>
                    <span className="sprint-en">{turn.reply.en}</span>
                  </p>
                )}
                <p className="muted-line">Now react in Welsh: “Go iawn?”, “Hyfryd!”, “Anhygoel!”</p>
              </>
            )}
            <p className="mock-label">How did that feel?</p>
            <div className="mock-row">
              <button type="button" className="secondary-btn" aria-keyshortcuts="1" onClick={() => rate('easy')}>
                Easy <Key k="1" />
              </button>
              <button type="button" className="secondary-btn" aria-keyshortcuts="2" onClick={() => rate('effort')}>
                With effort <Key k="2" />
              </button>
              <button type="button" className="secondary-btn" aria-keyshortcuts="3" onClick={() => rate('not-yet')}>
                Not yet <Key k="3" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
