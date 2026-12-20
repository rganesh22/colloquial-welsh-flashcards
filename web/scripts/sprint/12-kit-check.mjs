/**
 * Step 12 (check only): every Welsh line in the video kit
 * (src/data/sprint/kit.ts) must use only words the sprint teaches by day 45.
 * Prints the words that don't, so they can be added in practice-data.mjs.
 *
 *   node scripts/sprint/12-kit-check.mjs
 */
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { here } from './claude.mjs'
import { knownTokens, unknownIn } from './3-days.mjs'

const root = join(here, '..', '..')
const { createServer } = createRequire(join(root, 'package.json'))('vite')
const words = JSON.parse(await readFile(join(root, 'src', 'data', 'sprint', 'words.json'), 'utf8'))
const known = knownTokens(words)
/** Names and places the course always allows. */
const NAMES = new Set(['alex', 'elena', 'ifor', 'india', 'gaiman', 'trevelin', 'trelew', 'cheese'])

const server = await createServer({ root, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false } })
try {
  const kit = await server.ssrLoadModule('/src/data/sprint/kit.ts')
  const bad = new Map()
  for (const line of kit.kitWelsh()) {
    const quoted = line.replace(/“[^”]*”/g, '')
    for (const t of unknownIn(quoted, known)) {
      if (NAMES.has(t)) continue
      if (!bad.has(t)) bad.set(t, [])
      bad.get(t).push(line)
    }
  }
  if (!bad.size) console.log(`Kit OK: ${kit.kitWelsh().length} lines, every word is taught.`)
  for (const [w, ls] of bad) console.log(`${w}  ←  ${ls[0]}`)
} finally {
  await server.close()
}
