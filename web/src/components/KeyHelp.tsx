import { useEffect, useRef } from 'react'

const GROUPS: { title: string; rows: [string[], string][] }[] = [
  {
    title: 'Everywhere',
    rows: [
      [['↑', '↓', '←', '→'], 'Move between buttons, lines and boxes'],
      [['Enter'], 'Press what’s highlighted, or the green button'],
      [['Esc'], 'Go back, or leave a text box'],
      [['R'], 'Hear it (the highlighted line, if there is one)'],
      [['S'], 'Sprint'],
      [['M'], 'Menu: flashcards, course, settings'],
      [['?'], 'This list'],
    ],
  },
  {
    title: 'Today',
    rows: [
      [['Enter'], 'Start the next step'],
      [['1', '–', '5'], 'Open a step'],
      [['←', '→'], 'Previous or next day'],
      [['D'], 'What the day teaches'],
      [['V'], 'Video kit'],
      [['W'], 'All words, grammar and videos'],
    ],
  },
  {
    title: 'Flashcards',
    rows: [
      [['Space'], 'Flip the card'],
      [['1', '–', '4'], 'Again, Hard, Good, Easy'],
      [['~'], 'Previous card'],
      [['A'], 'Ask about the card'],
    ],
  },
  {
    title: 'Grammar, sentences and stories',
    rows: [
      [['1', '–', '9'], 'Pick the answer or word with that number'],
      [['Backspace'], 'Undo a word'],
      [['A'], 'Show the answer'],
      [['T'], 'Grammar quiz: type instead of choosing'],
      [['E'], 'Story: show the English · Quiz: every person'],
    ],
  },
  {
    title: 'Watching',
    rows: [
      [['K'], 'Play or pause'],
      [['J', 'L'], 'Back or forward 5 seconds'],
      [['F'], 'Full screen'],
    ],
  },
  {
    title: 'Speaking practice',
    rows: [
      [['Space'], 'Start or stop recording'],
      [['H'], 'Hear yourself'],
      [['1', '–', '3'], 'Rate how it felt'],
    ],
  },
]

export function KeyHelp({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (open) ref.current?.showModal()
    else ref.current?.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      className="key-help"
      aria-labelledby="key-help-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <div className="key-help-body">
        <header>
          <h2 id="key-help-title">Keyboard</h2>
          <button type="button" className="ghost-btn" aria-keyshortcuts="?" onClick={onClose}>
            Close
          </button>
        </header>
        <div className="key-help-groups">
          {GROUPS.map((g) => (
            <section key={g.title}>
              <h3>{g.title}</h3>
              <dl>
                {g.rows.map(([keys, what]) => (
                  <div key={what}>
                    <dt>{keys.map((k) => (k === '–' ? <span key={k}>–</span> : <kbd key={k}>{k}</kbd>))}</dt>
                    <dd>{what}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </dialog>
  )
}
