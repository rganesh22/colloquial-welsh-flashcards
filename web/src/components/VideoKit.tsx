import { useState } from 'react'
import { DIALOGUES, type Dialogue } from '../data/trip/dialogues'
import {
  KIT_ASKS,
  KIT_BEATS,
  KIT_DIALOGUES,
  KIT_REACTIONS,
  KIT_RESCUE,
  type KitLine as KitLineData,
} from '../data/sprint/kit'
import { getApiKey } from '../lib/gemini'
import { speakWelsh } from '../lib/tts'
import type { IntroProfile } from '../lib/trip'
import { DialogueView } from './DialogueView'
import { Key } from './Key'
import { MockInterview } from './MockInterview'

/** Ready-made conversations from the Patagonia course that fit the sprint's words. */
const COURSE_DIALOGUE_IDS = ['d1', 'd3', 'd4', 'd7', 'd8']

/**
 * The video kit: what to say on camera, how to approach someone, what to
 * ask, how to react, how to rescue yourself, and conversations to rehearse.
 */
export function VideoKit({
  apiKeyStored,
  profile,
  onBack,
  onStory,
}: {
  apiKeyStored: string
  profile: IntroProfile
  onBack: () => void
  onStory: () => void
}) {
  const apiKey = getApiKey(apiKeyStored)
  const [quiz, setQuiz] = useState(false)
  const [mock, setMock] = useState(false)
  const [open, setOpen] = useState<{ dialogue: Dialogue; mode: 'listen' | 'shadow' } | null>(null)

  if (mock) {
    return <MockInterview profile={profile} apiKeyStored={apiKeyStored} onBack={() => setMock(false)} />
  }
  if (open) {
    return (
      <DialogueView
        dialogue={open.dialogue}
        mode={open.mode}
        apiKey={apiKeyStored}
        onDone={() => setOpen(null)}
        onClose={() => setOpen(null)}
      />
    )
  }

  const dialogues = [
    ...KIT_DIALOGUES,
    ...COURSE_DIALOGUE_IDS.map((id) => DIALOGUES.find((d) => d.id === id)).filter((d): d is Dialogue => Boolean(d)),
  ]

  return (
    <section className="sprint sprint-panel kit">
      <header className="sprint-panel-head">
        <button type="button" className="talk-link" aria-keyshortcuts="Escape" onClick={onBack}>
          ← Today <Key k="Esc" />
        </button>
        <h2>Fideo · Video kit</h2>
        <p className="muted-line">
          What to say, ask and do when you film yourself speaking Welsh with locals. Tap ▶ to hear a line, tap a line to show or
          hide the English.
        </p>
        <label className="kit-quiz">
          <input type="checkbox" checked={quiz} aria-keyshortcuts="t" onChange={(e) => setQuiz(e.target.checked)} />
          <span>Say it first: show the English, say the Welsh out loud, then tap to check <Key k="T" /></span>
        </label>
      </header>

      <div className="kit-block">
        <h3 className="sprint-sub">1 · Your story</h3>
        <p className="muted-line">
          Your name, where you’re from, why Welsh. Every conversation starts here, so make it automatic. It also has the 16 questions
          locals will ask you, with answers to rehearse.
        </p>
        <button type="button" className="secondary-btn" aria-keyshortcuts="o" onClick={onStory}>
          Open your story and the 16 questions <Key k="O" />
        </button>
      </div>

      <div className="kit-block">
        <h3 className="sprint-sub">2 · Mock interview</h3>
        <p className="muted-line">
          The real test: a pretend local asks you questions out loud, you answer, ask your own, and rescue yourself when it gets too
          fast. Record yourself and compare with a model answer.
        </p>
        <button type="button" className="primary-btn" aria-keyshortcuts="Enter" onClick={() => setMock(true)}>
          Start a mock interview <Key k="Enter" />
        </button>
      </div>

      <div className="kit-block">
        <h3 className="sprint-sub">3 · The video, step by step</h3>
        {KIT_BEATS.map((b, i) => (
          <details key={b.id} className="kit-beat" open={i < 2}>
            <summary>
              <span className="cy">{b.cy}</span> · {b.en}
            </summary>
            {b.tip && <p className="muted-line">{b.tip}</p>}
            <div className="sprint-lines" key={String(quiz)}>
              {b.lines.map((l) => (
                <KitLine key={l.cy} line={l} apiKey={apiKey} quiz={quiz} />
              ))}
            </div>
          </details>
        ))}
      </div>

      <div className="kit-block">
        <h3 className="sprint-sub">4 · Rehearse whole conversations</h3>
        <p className="muted-line">
          Listen first without the text, then shadow them: play each line, say it back, and record yourself if you like. The first
          four are the video itself.
        </p>
        <ul className="kit-dialogues">
          {dialogues.map((d) => (
            <li key={d.id}>
              <span className="kit-dlg-title">
                <span className="cy">{d.titleCy}</span> · {d.title}
              </span>
              <span className="kit-dlg-btns">
                <button type="button" className="secondary-btn" onClick={() => setOpen({ dialogue: d, mode: 'listen' })}>
                  Listen
                </button>
                <button type="button" className="secondary-btn" onClick={() => setOpen({ dialogue: d, mode: 'shadow' })}>
                  Shadow
                </button>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="kit-block">
        <h3 className="sprint-sub">5 · Questions you ask them</h3>
        <p className="muted-line">
          Ask the question, then listen for an answer like these. You won’t catch every word, so aim for the gist and react.
        </p>
        <div className="kit-asks" key={String(quiz)}>
          {KIT_ASKS.map((a) => (
            <div key={a.question.cy} className="kit-ask">
              <KitLine line={a.question} apiKey={apiKey} quiz={quiz} />
              <div className="kit-answers">
                {a.answers.map((l) => (
                  <KitLine key={l.cy} line={l} apiKey={apiKey} quiz={quiz} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="kit-block">
        <h3 className="sprint-sub">6 · Keep it going</h3>
        <p className="muted-line">Short reactions keep the other person talking while you think. Use them after every answer.</p>
        <div className="sprint-lines" key={String(quiz)}>
          {KIT_REACTIONS.map((l) => (
            <KitLine key={l.cy} line={l} apiKey={apiKey} quiz={quiz} />
          ))}
        </div>
      </div>

      <div className="kit-block">
        <h3 className="sprint-sub">7 · When you’re lost</h3>
        <p className="muted-line">Say these without shame. Asking for help is part of the video, and people love helping a learner.</p>
        <div className="sprint-lines" key={String(quiz)}>
          {KIT_RESCUE.map((l) => (
            <KitLine key={l.cy} line={l} apiKey={apiKey} quiz={quiz} />
          ))}
        </div>
      </div>
    </section>
  )
}

function KitLine({ line, apiKey, quiz }: { line: KitLineData; apiKey: string | null; quiz: boolean }) {
  const [en, setEn] = useState(true)
  const [shown, setShown] = useState(false)
  const hidden = quiz && !shown
  return (
    <div className="sprint-line">
      <button
        type="button"
        className="sprint-play"
        aria-label="Play"
        onClick={() => void speakWelsh({ text: line.cy, apiKey }).catch(() => {})}
      >
        ▶
      </button>
      <button
        type="button"
        className="sprint-line-text"
        onClick={() => (quiz ? setShown((v) => !v) : setEn((v) => !v))}
      >
        {hidden ? (
          <span className="sprint-en kit-prompt">{line.en}</span>
        ) : (
          <>
            <span className="cy">{line.cy}</span>
            {(quiz || en) && <span className="sprint-en">{line.en}</span>}
          </>
        )}
      </button>
    </div>
  )
}
