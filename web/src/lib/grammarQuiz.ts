import { GRAMMAR_TOPICS, type Cell, type GrammarTopic } from '../data/sprint/grammarCore'

/** Right answers in a row, per question. Kept in this browser only. */
export type GrammarScores = Record<string, number>
const KEY = 'cw-grammar-core-v1'
/** Right answers in a row after which a question stops coming first. */
const WARM = 3
export const ROUND = 12

export interface QuizItem {
  id: string
  topic: GrammarTopic
  /** Small print above the question. */
  hint: string
  prompt: string
  answer: string
  /** Everything accepted when typing. */
  accept: string[]
  options: string[]
  why?: string
  /** Welsh to play once answered. */
  sound?: string
  /** You produce Welsh, so it can be typed. */
  produce: boolean
}

export function loadGrammarScores(): GrammarScores {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as GrammarScores
  } catch {
    return {}
  }
}

export function saveGrammarScores(s: GrammarScores): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* storage full or blocked: the quiz still works */
  }
}

/** Compare answers without caring about case, accents, apostrophes or punctuation. */
export function plain(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function shuffled<T>(xs: T[]): T[] {
  const out = [...xs]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

const forms = (c: Cell) => [c.cy, ...(c.also ?? [])].map(plain)
const cellId = (t: GrammarTopic, c: number, r: number) => `${t.id}:${c}:${r}`

/** A topic's key questions: the rows to say, and the hand-written ones. */
export function coreIds(t: GrammarTopic): string[] {
  const cells = (t.table?.columns ?? []).flatMap((_, c) => t.table!.core.map((r) => cellId(t, c, r)))
  return [...cells, ...t.questions.map((_, i) => `${t.id}:q${i}`)]
}

/** How many of the key questions you got right the last time you saw them. */
export function topicProgress(t: GrammarTopic, scores: GrammarScores): { right: number; total: number } {
  const ids = coreIds(t)
  return { right: ids.filter((id) => (scores[id] ?? 0) > 0).length, total: ids.length }
}

/** Done once you've been through one quiz on it, whatever you got right. The mixed quiz brings back the rest. */
export function topicDone(t: GrammarTopic, scores: GrammarScores): boolean {
  const seen = Object.keys(scores).filter((id) => id.startsWith(`${t.id}:`)).length
  return seen >= Math.min(ROUND, coreIds(t).length)
}

/** Three wrong cells: the same tense for other people first, then the same person elsewhere. */
function distractors(t: GrammarTopic, col: number, row: number): Cell[] {
  const target = t.table!.columns[col]!.cells[row]!
  const taken = new Set(forms(target))
  const seenEn = new Set([target.en])
  const out: Cell[] = []
  const add = (c: Cell | undefined, max: number) => {
    if (!c || out.length >= max || seenEn.has(c.en) || forms(c).some((f) => taken.has(f))) return
    out.push(c)
    seenEn.add(c.en)
    for (const f of forms(c)) taken.add(f)
  }
  for (const c of shuffled(t.table!.columns[col]!.cells)) add(c, 2)
  const elsewhere = [t, ...GRAMMAR_TOPICS.filter((x) => x !== t && x.table?.rows === t.table!.rows)]
  for (const c of shuffled(elsewhere.flatMap((x) => x.table?.columns.map((k) => k.cells[row]) ?? []))) add(c, 3)
  for (const c of shuffled(t.table!.columns.flatMap((k) => k.cells))) add(c, 3)
  return out
}

function cellItem(t: GrammarTopic, col: number, row: number): QuizItem {
  const column = t.table!.columns[col]!
  const cell = column.cells[row]!
  const wrong = distractors(t, col, row)
  // Say the core rows; mostly just recognise the rest.
  const produce = Math.random() < (t.table!.core.includes(row) ? 0.7 : 0.25)
  return {
    id: cellId(t, col, row),
    topic: t,
    hint: `${t.title} · ${column.head}`,
    prompt: produce ? `How do you say “${cell.en}”?` : `What does “${cell.cy}” mean?`,
    answer: produce ? cell.cy : cell.en,
    accept: produce ? [cell.cy, ...(cell.also ?? [])] : [cell.en],
    options: shuffled([produce ? cell.cy : cell.en, ...wrong.map((c) => (produce ? c.cy : c.en))]),
    why: `${cell.cy} = ${cell.en}${cell.also ? `. Also heard: ${cell.also.join(', ')}` : ''}`,
    sound: cell.cy,
    produce,
  }
}

function itemsOf(t: GrammarTopic, everyone: boolean): (() => QuizItem)[] {
  const cells = (t.table?.columns ?? []).flatMap((k, c) =>
    k.cells.flatMap((_, r) => (everyone || t.table!.core.includes(r) ? [() => cellItem(t, c, r)] : [])),
  )
  const written = t.questions.map((q, i) => () => ({
    id: `${t.id}:q${i}`,
    topic: t,
    hint: t.title,
    prompt: q.q,
    answer: q.answer,
    accept: [q.answer],
    options: shuffled([q.answer, ...q.wrong]),
    why: q.why,
    produce: false,
  }))
  return [...cells, ...written]
}

/** A round of questions, weakest first. */
export function buildRound(topics: GrammarTopic[], scores: GrammarScores, everyone: boolean): QuizItem[] {
  const items = shuffled(topics.flatMap((t) => itemsOf(t, everyone))).map((make) => make())
  items.sort((a, b) => Math.min(WARM, scores[a.id] ?? 0) - Math.min(WARM, scores[b.id] ?? 0))
  return shuffled(items.slice(0, ROUND))
}

/** Topics to mix: everything you've started, or the first two if you haven't. */
export function mixTopics(scores: GrammarScores): GrammarTopic[] {
  const started = GRAMMAR_TOPICS.filter((t) => Object.keys(scores).some((id) => id.startsWith(`${t.id}:`)))
  return started.length ? started : GRAMMAR_TOPICS.slice(0, 2)
}
