/**
 * Step 11: fewer new words, more practice.
 *  - days 29–31: keep what the lessons need plus the top verbs / Y Wladfa / video words,
 *    drop the rest, and add the missing essentials (numbers, time, greetings)
 *  - days 32–45: no new vocabulary except the person-forms and a few essentials;
 *    every day becomes targeted practice on tenses and agreement
 * Then run steps 8 and 3, `npm run local-tts`.
 *
 *   node scripts/sprint/11-practice.mjs [--check]
 */
import { existsSync } from 'node:fs'
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { here, privateDir } from './claude.mjs'
import { knownTokens, tokens, unknownIn } from './3-days.mjs'
import { DAYS, isCatchUp } from './syllabus.mjs'
import { norm, slug } from './6-twins.mjs'
import { ADD, CATCH_UP, FIX, GENDER, KEEP, NO_GENDER, PRACTICE } from './practice-data.mjs'

const dataDir = join(here, '..', '..', 'src', 'data', 'sprint')
const dayDir = join(privateDir, 'days')
const json = async (p) => JSON.parse(await readFile(p, 'utf8'))
const check = process.argv.includes('--check')
const LAST_NEW_DAY = 31
const NAMES = new Set(['alex','sam','elen','mirta','gwen','mererid','tomás','mair','mari','ana','bethel','friend','lysenwau','chubut','trevelin','gaiman','trelew','mimosa'])

/** Grammar the old days 32–40 taught that you still need by day 31. */
const GRAMMAR_PULL = {
  29: {
    explain: " Lost? Say Dw i ddim yn deall (I don't understand) and Allwch chi ddeud o eto? (Can you say it again?).",
    examples: [],
    build: [
      { cy: 'Dw i ddim yn deall.', en: "I don't understand." },
      { cy: 'Allwch chi ddeud o eto?', en: 'Can you say it again?' },
    ],
  },
  30: {
    explain:
      " Also: must and should. Mae'n rhaid i fi / i ti / iddo fo / iddi hi / i ni / i chi / iddyn nhw + verb (I have to). Dylwn i = I should: dylwn i, dylet ti, dylai fo / hi, dylen ni, dylech chi, dylen nhw.",
    examples: [
      { cy: "Mae'n rhaid i fi fynd adra.", en: 'I have to go home.' },
      { cy: 'Dylwn i fynd adra.', en: 'I should go home.' },
    ],
    build: [
      { cy: "Mae'n rhaid i ni fynd.", en: 'We have to go.' },
      { cy: 'Dylech chi ddysgu bob dydd.', en: 'You (pl.) should learn every day.' },
      { cy: 'Yn arafach, os gwelwch yn dda.', en: 'More slowly, please.' },
      { cy: 'Sut dach chi\'n deud "friend" yn Gymraeg?', en: 'How do you say "friend" in Welsh?' },
    ],
  },
  31: {
    explain:
      " Also: Dw i ddim yn gwybod os … (I don't know if), Dw i ddim yn gwybod be / lle (what / where). And ers: Dw i'n dysgu ers wythnos = I've been learning for a week. Pwy sy'n siarad? = Who is speaking?",
    examples: [
      { cy: "Dw i ddim yn gwybod lle mae'r capel.", en: "I don't know where the chapel is." },
      { cy: "Dw i'n dysgu Cymraeg ers wythnos.", en: "I've been learning Welsh for a week." },
    ],
    build: [
      { cy: "Dw i ddim yn gwybod be mae o'n neud.", en: "I don't know what he's doing." },
      { cy: "Pwy sy'n siarad Cymraeg yma?", en: 'Who speaks Welsh here?' },
      { cy: 'Be mae "ffrind" yn ei olygu?', en: 'What does "ffrind" mean?' },
      { cy: "Dw i'n meddwl 'mod i'n deall.", en: 'I think I understand.' },
    ],
  },
}

/** Words on days 29–31 worth keeping even if no lesson sentence uses them. */
function keepValue(w, rank) {
  const occ = (w.videos ?? []).length
  return occ >= 3 || (rank.get(norm(w.cy)) ?? 999) < 100 || w.patagonia
}

const welshOf = (c) => [
  ...(c.examples ?? []).map((e) => e.cy),
  ...c.grammar.examples.map((e) => e.cy),
  ...c.build.map((b) => b.cy),
  ...c.story.lines.map((l) => l.cy),
  ...c.story.questions.flatMap((q) => [q.q, ...q.options]),
  ...c.speak.map((s) => s.cy),
]

async function backup() {
  const dest = join(privateDir, 'backup-before-practice')
  if (existsSync(dest)) return
  await mkdir(dest, { recursive: true })
  await cp(dayDir, join(dest, 'days'), { recursive: true })
  await cp(join(dataDir, 'words.json'), join(dest, 'words.json'))
  await cp(join(dataDir, 'videos.json'), join(dest, 'videos.json'))
}

async function main() {
  await backup()
  const dest = join(privateDir, 'backup-before-practice')
  // Always start from the backup, so reruns are repeatable.
  const all = await json(join(dest, 'words.json'))
  const files = new Map()
  for (let d = 1; d <= DAYS; d++) files.set(d, await json(join(dest, 'days', `${d}.json`)))
  const { verbs } = await json(join(privateDir, 'verbs.json'))
  const rank = new Map(verbs.map((v, i) => [norm(v.cy), i]))

  // ---- 1. which words stay ----
  const dropped = []
  let words = all.filter((w) => {
    if (w.day <= 28) return true
    if (w.day <= LAST_NEW_DAY) {
      if (keepValue(w, rank)) return true
      return 'maybe'
    }
    if (KEEP.some(([cy]) => norm(cy) === norm(w.cy))) return true
    dropped.push(w)
    return false
  })
  // 'maybe' words (days 29–31): only if a lesson sentence needs them. Restore until clean.
  const maybe = all.filter((w) => w.day > 28 && w.day <= LAST_NEW_DAY && !keepValue(w, rank))
  words = words.filter((w) => !maybe.includes(w))
  const restored = []
  for (let guard = 0; guard < 200; guard++) {
    let changed = false
    for (let d = 29; d <= LAST_NEW_DAY; d++) {
      const known = knownTokens(words.filter((w) => w.day <= d))
      const c = files.get(d)
      const unknown = new Set(welshOf(c).flatMap((s) => unknownIn(s, known)))
      for (const t of unknown) {
        const w = maybe.find((m) => m.day <= d && !words.includes(m) && knownTokens([m]).has(t))
        if (w) {
          words.push(w)
          restored.push(w.cy)
          changed = true
        } else if (guard === 0) console.log(`  day ${d}: still unknown in lessons: ${t}`)
      }
    }
    if (!changed) break
  }
  for (const w of maybe) if (!words.includes(w)) dropped.push(w)

  for (const [cy, day] of KEEP) {
    const w = words.find((x) => norm(x.cy) === norm(cy))
    if (w) w.day = day
  }

  // ---- 2. add the essentials ----
  const needEx = []
  for (const [day, cy, en, pos, note, forms, exCy, exEn] of ADD) {
    if (words.some((w) => norm(w.cy) === norm(cy))) continue
    const w = { id: `sp-${slug(cy.replace(/\?/g, ''))}`, day, n: 999, cy, en, pos, forms: [norm(cy), ...forms.map(norm)] }
    if (note) w.note = note
    w.ex = { cy: exCy, en: exEn }
    words.push(w)
    needEx.push(w)
  }
  for (const [id, fix] of Object.entries(FIX)) Object.assign(words.find((w) => w.id === id), fix)
  const problems = []
  for (const [g, list] of Object.entries(GENDER)) {
    for (const id of list) {
      const w = words.find((x) => x.id === id)
      if (w) w.gender = g
      else problems.push(`gender: no word ${id}`)
    }
  }
  for (const w of words) if (w.pos === 'noun' && !w.gender && !NO_GENDER.includes(w.id)) problems.push(`noun without a gender: ${w.id} (${w.en})`)
  words.sort((a, b) => a.day - b.day || (a.n ?? 999) - (b.n ?? 999))
  for (let d = 1; d <= DAYS; d++) words.filter((w) => w.day === d).forEach((w, i) => (w.n = i + 1))

  // ---- 3. examples must use only words known by then ----
  const known = (day) => {
    const k = knownTokens(words.filter((x) => x.day <= day))
    for (const n of NAMES) k.add(n)
    return k
  }
  const unknownOf = (cy, day) => unknownIn(cy, known(day))
  for (const w of words.filter((x) => x.day > 28)) {
    if (!w.ex) continue
    const bad = unknownOf(w.ex.cy, w.day)
    if (bad.length) {
      const isNew = needEx.includes(w)
      problems.push(`${isNew ? 'NEW ' : 'kept'} day ${w.day} ${w.cy}: ${w.ex.cy}  [${bad.join(', ')}]`)
      if (!isNew) delete w.ex
    }
  }

  // ---- 4. days 29–31: pull grammar forward ----
  for (const d of Object.keys(GRAMMAR_PULL).map(Number)) {
    const g = GRAMMAR_PULL[d]
    const f = files.get(d)
    f.grammar.explain = f.grammar.explain.trimEnd() + g.explain
    f.grammar.examples.push(...g.examples)
    f.build.push(...g.build)
    for (const s of [...g.examples, ...g.build]) {
      const bad = unknownOf(s.cy, d)
      if (bad.length) problems.push(`grammar day ${d}: ${s.cy}  [${bad.join(', ')}]`)
    }
  }

  // ---- 5. practice days ----
  const toBuild = (pairs) => pairs.map(([en, cy]) => ({ cy, en }))
  const rowsOf = (rows) => rows.map(([cy, en]) => ({ cy, en }))
  const pickSpeak = (build) => {
    const step = Math.max(1, Math.floor(build.length / 4))
    return [0, 1, 2, 3].map((i) => {
      const b = build[Math.min(build.length - 1, i * step)]
      return { prompt: 'Say it out loud in Welsh, then change the person.', cy: b.cy, en: b.en }
    })
  }
  const storyOf = (n) => structuredClone(files.get(n).story)
  const out = new Map()
  const dayWords = (d) => words.filter((w) => w.day === d)
  const examplesFor = (d) => dayWords(d).filter((w) => w.ex).map((w) => ({ word: w.cy, cy: w.ex.cy, en: w.ex.en }))
  for (const [ds, p] of Object.entries(PRACTICE)) {
    const d = Number(ds)
    const build = toBuild(p.build)
    const grammar = { explain: p.explain, examples: rowsOf(p.rows) }
    const day = {
      day: d,
      title: p.title,
      why: p.why,
      catchUp: false,
      examples: examplesFor(d),
      grammar,
      build,
      story: storyOf(p.story),
      speak: pickSpeak(build),
    }
    out.set(d, day)
  }
  for (const [ds, c] of Object.entries(CATCH_UP)) {
    const d = Number(ds)
    const rows = c.from.flatMap((n) => PRACTICE[n].rows.slice(0, 3))
    const build = c.from.flatMap((n) => toBuild(PRACTICE[n].build).filter((_, i) => i % 5 === 0))
    out.set(d, {
      day: d,
      title: files.get(d).title,
      why: 'Review, reread, rewatch.',
      catchUp: true,
      examples: [],
      grammar: {
        explain: `A week of practice: ${c.from.map((n) => PRACTICE[n].title).join('; ')}. Say each sentence out loud, then cover it and say it from the English.`,
        examples: rowsOf(rows),
      },
      build,
      story: storyOf(c.story),
      speak: pickSpeak(build),
    })
  }
  // Check every sentence of every practice day against what's known by then.
  for (const [d, day] of out) {
    const kn = known(d)
    const bad = new Map()
    for (const s of welshOf({ ...day, story: { lines: [], questions: [] } })) for (const t of unknownIn(s, kn)) bad.set(t, [...(bad.get(t) ?? []), s])
    for (const [t, ss] of bad) problems.push(`practice day ${d}: "${t}" in ${ss.length}× e.g. ${ss[0]}`)
  }
  for (const [d, day] of out) files.set(d, { ...files.get(d), ...day })

  const counts = Object.fromEntries(Array.from({ length: DAYS }, (_, i) => [i + 1, words.filter((w) => w.day === i + 1).length]).slice(26))
  console.log(`Words: ${all.length} → ${words.length} (dropped ${dropped.length}, restored ${restored.length}, added ${needEx.length}).`)
  console.log(JSON.stringify(counts))
  if (problems.length) console.log(problems.join('\n'))
  if (check) return

  for (const [d, file] of files) await writeFile(join(dayDir, `${d}.json`), JSON.stringify(file, null, 1))
  await writeFile(join(dataDir, 'words.json'), JSON.stringify(words, null, 1) + '\n')
  await writeFile(join(privateDir, 'dropped-words.json'), JSON.stringify(dropped.map((w) => `${w.cy} — ${w.en}`), null, 1))
  await videoCoverage(words)
}

/** How much of each video you can follow by each day (same as step 2). */
async function videoCoverage(words) {
  const SKIP_POS = new Set(['english', 'name', 'place', 'interjection'])
  const videos = await json(join(dataDir, 'videos.json'))
  const tdir = join(privateDir, 'transcripts')
  const dayOf = new Map(words.map((w) => [norm(w.cy), w.day]))
  for (const f of await readdir(tdir)) {
    if (!f.endsWith('.json')) continue
    const t = await json(join(tdir, f))
    const v = videos.find((x) => x.id === t.id)
    if (!v) continue
    const counts = t.words.filter((w) => !SKIP_POS.has(w.pos))
    const total = counts.reduce((n, w) => n + w.count, 0)
    const coverage = []
    for (let d = 1; d <= DAYS; d++) {
      const known = counts.reduce((n, w) => n + ((dayOf.get(norm(w.lemma)) ?? 99) <= d ? w.count : 0), 0)
      coverage.push(+(known / Math.max(1, total)).toFixed(3))
    }
    v.coverage = coverage
    if (!/Basic Phrases/i.test(v.title) && v.readyDay !== 1) v.readyDay = coverage.findIndex((c) => c >= 0.8) + 1 || null
    console.log(`  ${v.id} ready day ${v.readyDay} · day 31 ${Math.round(coverage[30] * 100)}% · day 50 ${Math.round(coverage.at(-1) * 100)}%`)
  }
  await writeFile(join(dataDir, 'videos.json'), JSON.stringify(videos, null, 1) + '\n')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
