// Sends weekly check-in reminders, run hourly on Sundays and Mondays (UTC) by .github/workflows/reminders.yml.
// This repo and its Actions logs are public: habit names, links and message text come from each user's
// private Firestore data and must never be logged or written here.
// FORCE=test|monday|sunday sends that message now, to every device.
import { cert, initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { getMessaging } from 'firebase-admin/messaging'
import { dueKind, local, message } from './logic.mjs'

const raw = process.env.FIREBASE_SERVICE_ACCOUNT
if (!raw) {
  console.log('No FIREBASE_SERVICE_ACCOUNT secret yet, so there is nothing to send.')
  process.exit(0)
}
const force = (process.env.FORCE || '').trim().toLowerCase()
if (force && !['test', 'monday', 'sunday'].includes(force)) {
  console.log('FORCE must be test, monday or sunday.')
  process.exit(1)
}
let account
try {
  account = JSON.parse(raw)
} catch {
  // Do not print the parse error: it can quote part of the key.
  console.log('FIREBASE_SERVICE_ACCOUNT is not valid JSON.')
  process.exit(1)
}
initializeApp({ credential: cert(account) })
const db = getFirestore()

const devices = (await db.collectionGroup('goalsPush').get()).docs.filter((d) => d.data().on === true)
let sent = 0
let failed = 0
for (const dev of devices) {
  const d = dev.data()
  const t = local(d.tz || 'UTC')
  const kind = force || dueKind(t, d.lastSent)
  if (!kind) continue
  try {
    const state = (await dev.ref.parent.parent.collection('goals').doc('state').get()).data() || {}
    await getMessaging().send({
      token: d.token,
      notification: message(kind, d.habits || [], state.weeks || {}, t),
      data: { tag: `goals-${kind}` },
      webpush: { headers: { TTL: '43200', Urgency: 'normal' }, ...(d.link ? { fcmOptions: { link: d.link } } : {}) },
    })
    sent++
    if (!force) await dev.ref.set({ lastSent: { [kind]: t.monday } }, { merge: true })
  } catch (err) {
    const code = err.errorInfo?.code || err.code || 'unknown error'
    console.log(`Could not send to one device: ${code}`)
    if (code === 'messaging/registration-token-not-registered') await dev.ref.set({ on: false }, { merge: true })
    else failed++
  }
}
console.log(`${devices.length} device(s) with reminders on, ${sent} sent, ${failed} failed.`)
if (failed) process.exit(1)
