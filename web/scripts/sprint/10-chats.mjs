/**
 * Step 10: words and phrases that came up in real conversation practice.
 * Missing ones are added, late ones are pulled forward, each onto a day whose
 * pattern suits it (never before OPEN_FROM, so finished days don't reopen).
 * To keep days a sane size, less urgent words move from the busy days to later,
 * lighter ones.
 * Then run steps 8 and 3 (notes, days) and `npm run local-tts`.
 *
 *   node scripts/sprint/10-chats.mjs
 */
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { here, privateDir } from './claude.mjs'
import { knownTokens, unknownIn } from './3-days.mjs'
import { DAYS, isCatchUp } from './syllabus.mjs'
import { norm, slug } from './6-twins.mjs'

const dataDir = join(here, '..', '..', 'src', 'data', 'sprint')
const dayDir = join(privateDir, 'days')
const json = async (p) => JSON.parse(await readFile(p, 'utf8'))
const OPEN_FROM = 22
/** Most words on a day that receives new ones. */
const MAX = 35

/** [day, welsh, english, pos, note, extra forms] */
const ADD = [
  [22, 'fy enw i', 'my name', 'phrase', 'Alex ydy fy enw i. = My name is Alex. (also: yw)', ["f'enw i"]],
  [22, "be wyt ti'n neud?", 'what are you doing?', 'phrase', 'South: beth wyt ti’n neud?', ["be wyt ti'n gneud", "beth wyt ti'n neud", "be ti'n neud"]],
  [22, 'beth yw', 'what is', 'phrase', 'North: be ydy. Beth yw’r gair? = What’s the word?', ['be ydy', 'beth ydy', "be 'di"]],
  [22, 'eleni', 'this year', 'adverb', '', []],
  [22, 'wela i chi', 'see you', 'phrase', 'Wela i chi tro nesa! = See you next time! To a friend: wela i di.', ['wela i di', 'wela i chi tro nesa']],
  [22, 'Prydain', 'Britain', 'noun', '', ['Brydain']],
  [23, 'Prydeinig', 'British', 'adjective', 'acen Brydeinig = a British accent.', ['Brydeinig']],
  [23, 'Unol Daleithiau', 'United States', 'noun', 'yr Unol Daleithiau = the United States.', ['yr unol daleithiau']],
  [23, 'talaith', 'state, province', 'noun', 'talaith Chubut = Chubut province.', ['dalaith', 'taleithiau', 'daleithiau']],
  [23, 'sut i ddweud', 'how to say', 'phrase', 'Dw i ddim yn gwybod sut i ddweud hyn.', ['sut i ddeud']],
  [23, 'ynganiad', 'pronunciation', 'noun', '', ['ynganiadau']],
  [24, 'hoffet ti', 'would you like', 'verb-form', 'Also: baset ti’n hoffi / licio.', ["baset ti'n hoffi", "baset ti'n licio"]],
  [24, 'gallet ti', 'could you', 'verb-form', 'Gallet ti esbonio? = Could you explain?', ["allet ti", 'gallech chi', 'allech chi']],
  [24, 'golygu', 'to mean', 'verb', 'Mae “canu” yn golygu “sing”.', ['olygu']],
  [24, 'edrych i fyny', 'to look up (a word)', 'phrase', 'Copied from English, but common. chwilio am = to look for.', ['chwilio i fyny']],
  [25, "dw i'n meddwl bod", 'I think that', 'phrase', 'Wyt ti’n meddwl bod …? = Do you think that …? Keep the ’n.', ["wyt ti'n meddwl bod", "dw i'n meddwl mod i", "dw i'n meddwl fod"]],
  [25, 'llawer o bethau', 'lots of things', 'phrase', 'o causes soft mutation: pethau → bethau.', []],
  [25, 'helpgar', 'helpful', 'adjective', '', ['helpgar iawn']],
  [25, 'hyder', 'confidence', 'noun', 'Mae mwy o hyder gen ti. = You have more confidence.', []],
  [26, "pan o'n i'n blentyn", 'when I was a child', 'phrase', 'yn + plentyn → yn blentyn.', ["pan o'n i'n fach"]],
  [27, 'pa mor bell', 'how far', 'phrase', 'pa mor + soft mutation: pell → bell.', []],
  [27, 'pa mor fawr', 'how big', 'phrase', 'pa mor + soft mutation: mawr → fawr.', []],
  [29, 'oes gen ti', 'do you have?', 'phrase', 'Followed by a soft mutation: Oes gen ti gwestiwn?', ["oes gen ti gwestiwn", "oes 'na"]],
  [29, "mae'n rhaid iddi hi", 'she has to', 'phrase', 'i fi, i ti, iddo fo, iddi hi, i ni, i chi, iddyn nhw.', ["mae'n rhaid iddo fo", 'rhaid iddi hi']],
  [29, 'dw i erioed wedi bod', "I've never been", 'phrase', 'Dw i erioed wedi bod tu allan i’r Ariannin.', ['erioed wedi bod']],
  [30, 'gwelais i', 'I saw', 'verb-form', '-ais i is the “I did” ending. Spoken: weles i; also wnes i weld.', ['weles i', 'welais i', 'mi welais i']],
  [30, 'dechreuais i', 'I started', 'verb-form', 'Mi ddechreuais i ddysgu Cymraeg … yn ôl.', ['mi ddechreuais i', 'ddechreuais i', 'ddechreues i']],
  [30, 'deunaw', 'eighteen', 'number', 'Also: un deg wyth. After numbers the noun stays singular: deunaw diwrnod.', ['un deg wyth', 'ddeunaw']],
  [30, 'dwy fil', 'two thousand', 'number', 'Years: dwy fil dau ddeg un = 2021.', ['ddwy fil', 'dwy fil dau ddeg un', 'dwy fil ac un ar hugain']],
  [31, "ro'n i'n arfer", 'I used to', 'phrase', 'Ro’n i’n arfer byw … = I used to live …', ["o'n i'n arfer", "roeddwn i'n arfer"]],
]

/** Already in the sprint, but too late for words you're already using. */
const PULL = [
  ['yw', 22],
  ['hoff', 22],
  ['acen', 23],
  ['gêm', 23],
  ['tu allan i', 29],
  ['wythnos', 30],
  ['diwethaf', 30],
  ['ymarfer', 31],
  ['gwella', 27],
  ['er mwyn', 26],
  ['rhaid', 24],
]

/** Extra forms and notes for words that cover a term already. */
const EXTEND = [
  ['rhaid i fi', ["mae'n rhaid i fi", 'rhaid i mi'], 'Also: mae’n rhaid i mi.'],
  ['diwethaf', ['dwetha', 'diwetha'], 'Spoken: dwetha.'],
  ['wythnos', ['dwy wythnos', 'pythefnos'], 'dwy wythnos or pythefnos = a fortnight.'],
  ['wnes i', ['gwnes i', 'nes i'], 'Also: gwnes i (fuller form).'],
]

/** Hand-written examples, checked below against the words known by each day. */
const EX = {
  'fy enw i': ['Alex ydy fy enw i.', 'My name is Alex.'],
  "be wyt ti'n neud?": ["Be wyt ti'n neud rŵan?", 'What are you doing now?'],
  'beth yw': ['Beth yw dy enw di?', 'What is your name?'],
  eleni: ["Dw i'n dysgu Cymraeg eleni.", "I'm learning Welsh this year."],
  'wela i chi': ['Hwyl, wela i chi tro nesa!', 'Bye, see you next time!'],
  Prydain: ["Dw i'n dod o Brydain.", 'I come from Britain.'],
  yw: ['Alex yw fy enw i.', 'My name is Alex.'],
  hoff: ['Be ydy dy hoff le?', "What's your favourite place?"],
  'Prydeinig': ['Mae gen ti acen Brydeinig.', 'You have a British accent.'],
  'Unol Daleithiau': ["Mae o'n byw yn yr Unol Daleithiau.", 'He lives in the United States.'],
  talaith: ['Mae Chubut yn dalaith fawr.', 'Chubut is a big province.'],
  'sut i ddweud': ["Dw i ddim yn gwybod sut i ddweud y gair.", "I don't know how to say the word."],
  ynganiad: ['Mae dy ynganiad di yn dda iawn.', 'Your pronunciation is very good.'],
  acen: ['Mae gen ti acen braf.', 'You have a lovely accent.'],
  'gêm': ["Dw i'n chwarae gêm rŵan.", "I'm playing a game now."],
  'hoffet ti': ['Hoffet ti baned o de?', 'Would you like a cup of tea?'],
  'gallet ti': ['Gallet ti helpu fi?', 'Could you help me?'],
  golygu: ['Be mae\'r gair yn ei olygu?', 'What does the word mean?'],
  'edrych i fyny': ["Dw i'n edrych i fyny'r gair.", "I'm looking up the word."],
  rhaid: ['Does dim rhaid i ti fynd.', "You don't have to go."],
  "dw i'n meddwl bod": ["Dw i'n meddwl bod dy Gymraeg di yn dda iawn.", 'I think your Welsh is very good.'],
  'llawer o bethau': ['Mae llawer o bethau yn y siop.', 'There are lots of things in the shop.'],
  helpgar: ['Mae pawb yn helpgar iawn yma.', 'Everyone is very helpful here.'],
  hyder: ['Mae mwy o hyder gen i rŵan.', 'I have more confidence now.'],
  "pan o'n i'n blentyn": ["Pan o'n i'n blentyn, o'n i'n byw yn y dref.", 'When I was a child, I lived in town.'],
  'er mwyn': ["Dw i'n dysgu Cymraeg er mwyn siarad efo pobl.", "I'm learning Welsh in order to talk with people."],
  'pa mor bell': ["Pa mor bell ydy'r capel?", 'How far is the chapel?'],
  'pa mor fawr': ["Pa mor fawr ydy'r dref?", 'How big is the town?'],
  gwella: ["Mae fy Nghymraeg i'n gwella.", 'My Welsh is improving.'],
  'oes gen ti': ['Oes gen ti gwestiwn?', 'Do you have a question?'],
  "mae'n rhaid iddi hi": ["Mae'n rhaid iddi hi fynd adra.", 'She has to go home.'],
  'dw i erioed wedi bod': ['Dw i erioed wedi bod yn yr Ariannin.', "I've never been to Argentina."],
  'tu allan i': ["Dw i'n aros tu allan i'r capel.", "I'm waiting outside the chapel."],
  'gwelais i': ['Gwelais i fo yn y dref.', 'I saw him in town.'],
  'dechreuais i': ["Mi ddechreuais i ddysgu Cymraeg yn yr ysgol.", 'I started learning Welsh at school.'],
  deunaw: ['Mae deunaw o bobl yma.', 'There are eighteen people here.'],
  'dwy fil': ['Mae dwy fil o bobl yn byw yma.', 'Two thousand people live here.'],
  wythnos: ['Dw i yma am wythnos.', "I'm here for a week."],
  'diwethaf': ["Es i i'r capel wythnos diwethaf.", 'I went to the chapel last week.'],
  "ro'n i'n arfer": ["Ro'n i'n arfer byw yn y dref.", 'I used to live in town.'],
  ymarfer: ['Mae rhaid i fi ymarfer bob dydd.', 'I have to practise every day.'],
}

async function main() {
  const words = await json(join(dataDir, 'words.json'))
  const find = (cy) => words.find((w) => norm(w.cy) === norm(cy))
  const early = new Set((await json(join(privateDir, 'backup-before-twins', 'words.json'))).map((w) => w.id))
  const files = new Map()
  for (let d = 1; d <= DAYS; d++) files.set(d, await json(join(dayDir, `${d}.json`)))

  const needEx = new Set()
  const moveTo = (w, day) => {
    const from = files.get(w.day)
    const i = (from.examples ?? []).findIndex((e) => norm(e.word) === norm(w.cy))
    const [ex] = i < 0 ? [] : from.examples.splice(i, 1)
    w.day = day
    w.n = 999
    if (ex) files.get(day).examples.push(ex)
  }

  for (const [day, cy, en, pos, note, forms] of ADD) {
    if (day < OPEN_FROM || isCatchUp(day)) throw new Error(`bad day for ${cy}`)
    if (find(cy)) continue
    const w = { id: `sp-${slug(cy.replace(/\?/g, ''))}`, day, n: 999, cy, en, pos, forms: [norm(cy), ...forms.map(norm)] }
    if (note) w.note = note
    words.push(w)
    needEx.add(w)
  }
  for (const [cy, day] of PULL) {
    const w = find(cy)
    if (!w || w.day <= day) continue
    moveTo(w, day)
    // The old example may use words taught after the new day.
    const f = files.get(day)
    f.examples = f.examples.filter((e) => norm(e.word) !== norm(w.cy))
    needEx.add(w)
  }
  for (const [cy, forms, note] of EXTEND) {
    const w = find(cy)
    if (!w) continue
    w.forms = [...new Set([...(w.forms ?? []), ...forms.map(norm)])]
    if (!w.note?.includes(note)) w.note = w.note ? `${w.note} ${note}` : note
  }

  // Make room: words steps 6 and 7 added aren't used by any day's lessons, so they can
  // move later. Southern twins Y Wladfa doesn't prefer go first, then the least
  // useful verbs.
  const { verbs } = await json(join(privateDir, 'verbs.json'))
  const rank = new Map(verbs.map((v, i) => [norm(v.cy), i]))
  const southern = (w) => /North Wales:/.test(w.note ?? '') && !(w.note ?? '').includes(`mostly “${w.cy}”`)
  const value = (w) => (southern(w) ? 1000 : (rank.get(norm(w.cy)) ?? (/Y Wladfa: mostly/.test(w.note ?? '') ? 0 : 500)))
  const count = (d) => words.filter((w) => w.day === d).length
  let pushed = 0
  for (let d = OPEN_FROM; d <= 34; d++) {
    const spare = words.filter((w) => w.day === d && !early.has(w.id) && !needEx.has(w) && value(w) >= 100).sort((a, b) => value(a) - value(b))
    while (count(d) > MAX && spare.length) {
      const later = Array.from({ length: DAYS - 35 }, (_, i) => 36 + i)
        .filter((x) => !isCatchUp(x))
        .sort((a, b) => count(a) - count(b) || a - b)[0]
      moveTo(spare.pop(), later)
      pushed++
    }
  }

  words.sort((a, b) => a.day - b.day || (a.n ?? 999) - (b.n ?? 999))
  for (let d = 1; d <= DAYS; d++) words.filter((w) => w.day === d).forEach((w, i) => (w.n = i + 1))

  const problems = []
  for (const w of needEx) {
    const pair = EX[w.cy]
    if (!pair) {
      problems.push(`${w.cy}: no example`)
      continue
    }
    const [cy, en] = pair
    const unknown = unknownIn(cy, knownTokens(words.filter((x) => x.day <= w.day)))
    if (unknown.length) problems.push(`day ${w.day} ${w.cy}: ${cy}  [not yet taught: ${unknown.join(', ')}]`)
    const file = files.get(w.day)
    file.examples = [...(file.examples ?? []).filter((e) => norm(e.word) !== norm(w.cy)), { word: w.cy, cy, en }]
    w.ex = { cy, en }
  }
  if (problems.length) console.log(problems.join('\n'))
  if (process.argv.includes('--check')) return
  for (const [d, file] of files) await writeFile(join(dayDir, `${d}.json`), JSON.stringify(file, null, 1))
  await writeFile(join(dataDir, 'words.json'), JSON.stringify(words, null, 1) + '\n')

  const counts = {}
  for (let d = OPEN_FROM; d <= DAYS; d++) counts[d] = count(d)
  console.log(`Words: ${words.length}. Examples written: ${needEx.size}. Words moved later: ${pushed}.`)
  console.log(JSON.stringify(counts))
  for (const w of needEx) console.log(`  day ${w.day}  ${w.cy} — ${w.ex?.cy ?? 'NO EXAMPLE'}  (${w.ex?.en ?? ''})`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
