import { hashToken, newToken } from './database.mjs'
import { HttpError } from './learning.mjs'
import { tokenPattern } from './owner-store.mjs'

const modules = ['form', 'value', 'storage', 'difference']
const tasks = ['forms-sort', 'form-print', 'equal-value', 'balance-interest', 'payment-order', 'wrong-recipient', 'cash-myth', 'currency-compare', 'wallet-check', 'diagnostic']
const paths = ['world', 'fact', 'practice', 'season', 'drop']
const formats = ['article', 'module', 'challenge', 'decode', 'simulator', 'city', 'releases', 'archive', 'route', 'editorial']
const publicEvents = {
  module_started: modules, module_completed: modules,
  first_attempt: tasks, pre: ['ruble-nominal'], post: ['ruble-nominal'],
  review: modules, active_time: formats, format_view: formats, release_open: paths,
  card_awarded: [...modules, 'payment-fieldwork', 'city-001', 'season-001', 'review-001'],
  qr_open: ['decode', 'label'],
}

export const requestCookie = (request, name) => request.headers.cookie?.split(';').map((part) => part.trim())
  .find((part) => part.startsWith(`${name}=`))?.slice(name.length + 1)

export function setupMetrics(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS form_consent (
      mode TEXT NOT NULL, token TEXT NOT NULL, expires INTEGER NOT NULL, first_day INTEGER NOT NULL, PRIMARY KEY(mode, token)
    );
    CREATE TABLE IF NOT EXISTS form_measurements (
      id INTEGER PRIMARY KEY, mode TEXT NOT NULL, token TEXT NOT NULL, name TEXT NOT NULL,
      content TEXT NOT NULL, schema_version INTEGER NOT NULL, outcome INTEGER NOT NULL, window INTEGER NOT NULL, at INTEGER NOT NULL,
      FOREIGN KEY(mode, token) REFERENCES form_consent(mode, token) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS form_measure_cohort ON form_measurements(mode, token, at);
    CREATE TABLE IF NOT EXISTS form_funnel (
      mode TEXT NOT NULL, item_key TEXT NOT NULL, token TEXT NOT NULL, PRIMARY KEY(mode, item_key),
      FOREIGN KEY(mode, token) REFERENCES form_consent(mode, token) ON DELETE CASCADE
    );
  `)
}
const seconds = () => Math.floor(Date.now() / 1000)
const day = 86400
export function purgeMetrics(db, settings) {
  const cutoff = seconds() - settings.retention * day
  db.prepare('DELETE FROM form_consent WHERE mode = ? AND expires <= ?').run(settings.mode, seconds())
  if (settings.retention) db.prepare('DELETE FROM form_measurements WHERE mode = ? AND at <= ?').run(settings.mode, cutoff)
}

export function consentFor(db, settings, request) {
  const token = requestCookie(request, 'tf_edu')
  if (!token || !tokenPattern.test(token)) return undefined
  const hash = hashToken(token)
  return db.prepare('SELECT token FROM form_consent WHERE mode = ? AND token = ? AND expires > ?').get(settings.mode, hash, seconds())?.token
}

export function setConsent(db, settings, request, response, allowed) {
  const prior = consentFor(db, settings, request)
  const token = allowed && !prior ? newToken() : undefined
  if (allowed && prior) return true
  if (token) db.prepare('INSERT INTO form_consent VALUES (?, ?, ?, ?)').run(settings.mode, hashToken(token), seconds() + settings.retention * day, -1)
  if (!allowed && prior) db.prepare('DELETE FROM form_consent WHERE mode = ? AND token = ?').run(settings.mode, prior)
  response.setHeader('Set-Cookie', `tf_edu=${token ?? ''}; Path=/api/owner; Max-Age=${token ? settings.retention * day : 0}; HttpOnly; SameSite=Strict${settings.secure ? '; Secure' : ''}`)
  return allowed
}

function insert(db, mode, token, name, content, outcome = 1, interval = 0, unique = false) {
  const at = seconds()
  db.prepare('UPDATE form_consent SET first_day=? WHERE mode=? AND token=? AND first_day=-1')
    .run(Math.floor(at / day), mode, token)
  if (unique && db.prepare('SELECT 1 FROM form_measurements WHERE mode=? AND token=? AND name=? AND content=? AND window=?').get(mode, token, name, content, interval)) return
  db.prepare('INSERT INTO form_measurements (mode, token, name, content, schema_version, outcome, window, at) VALUES (?, ?, ?, ?, 1, ?, ?, ?)')
    .run(mode, token, name, content, outcome, interval, at)
}

export function recordMeasurement(db, mode, token, input) {
  const { name, contentId, schemaVersion, outcome, interval } = input
  const binary = ['first_attempt', 'pre', 'post', 'review'].includes(name)
  const isReview = name === 'review'
  if (schemaVersion !== 1 || typeof name !== 'string' || !Object.hasOwn(publicEvents, name) ||
      !publicEvents[name].includes(contentId) || Object.keys(input).some((key) => !['name', 'contentId', 'schemaVersion', 'outcome', 'interval'].includes(key)) ||
      (isReview ? ![1, 7, 30].includes(interval) : interval !== undefined) ||
      (binary ? ![0, 1].includes(outcome) : name === 'active_time' ? !Number.isInteger(outcome) || outcome < 1 || outcome > 15 : outcome !== undefined)) {
    throw new HttpError(400, 'Неизвестный тип измерения.')
  }
  if (name === 'post' && !db.prepare("SELECT 1 FROM form_measurements WHERE mode=? AND token=? AND name='pre' AND content=?").get(mode, token, contentId)) return
  const unique = ['module_started', 'module_completed', 'first_attempt', 'pre', 'post', 'review', 'card_awarded'].includes(name)
  insert(db, mode, token, name, contentId, outcome, interval, unique)
}

export function recordOwnerMetric(db, settings, request, name, instance) {
  if (!settings.retention) return
  const token = consentFor(db, settings, request)
  if (!token) return
  insert(db, settings.mode, token, name, 'owner', 1, 0)
  if (name === 'activation_success' || name === 'benefit_used') {
    db.prepare('INSERT OR REPLACE INTO form_funnel VALUES (?, ?, ?)').run(settings.mode, hashToken(`funnel:${instance}`), token)
  }
}

export function recordRedemption(db, settings, instance) {
  if (!settings.retention) return
  const { token } = db.prepare(`
    SELECT f.token FROM form_funnel f JOIN form_consent c USING(mode, token)
    WHERE f.mode=? AND f.item_key=? AND c.expires>?
  `).get(settings.mode, hashToken(`funnel:${instance}`), seconds()) ?? {}
  if (!token) return
  insert(db, settings.mode, token, 'reward_redeemed', 'owner', 1, 0)
  db.prepare('DELETE FROM form_funnel WHERE mode=? AND item_key=?').run(settings.mode, hashToken(`funnel:${instance}`))
}

export function metricsSummary(db, settings) {
  const { mode } = settings
  const ratio = ({ n, d }) => d ? n / d : null
  const names = db.prepare('SELECT name, COUNT(*) AS count FROM form_measurements WHERE mode=? GROUP BY name').all(mode)
  const completion = db.prepare(`
    SELECT COUNT(*) AS d, COUNT(c.id) AS n FROM form_measurements s
    LEFT JOIN form_measurements c ON c.mode=s.mode AND c.token=s.token AND c.content=s.content AND c.name='module_completed' AND c.at>=s.at
    WHERE s.mode=? AND s.name='module_started'
  `).get(mode)
  const first = db.prepare("SELECT AVG(outcome) AS rate FROM form_measurements WHERE mode=? AND name='first_attempt'").get(mode).rate
  const gain = db.prepare(`
    SELECT AVG(b.outcome-a.outcome) AS rate, COUNT(*) AS pairs FROM form_measurements a JOIN form_measurements b
      ON b.mode=a.mode AND b.token=a.token AND b.content=a.content AND b.at>=a.at
    WHERE a.mode=? AND a.name='pre' AND b.name='post'
  `).get(mode)
  const review = db.prepare("SELECT window AS interval, AVG(outcome) AS rate, COUNT(*) AS count FROM form_measurements WHERE mode=? AND name='review' GROUP BY window").all(mode)
  const cohort = (offset) => ratio(db.prepare(`
    SELECT COUNT(*) AS d, COALESCE(SUM(EXISTS(
      SELECT 1 FROM form_measurements m WHERE m.mode=c.mode AND m.token=c.token AND m.at>= (c.first_day+?)*86400 AND m.at<(c.first_day+?+1)*86400
    )),0) AS n FROM form_consent c WHERE c.mode=? AND c.first_day+?< ?
    AND EXISTS(SELECT 1 FROM form_measurements m WHERE m.mode=c.mode AND m.token=c.token AND m.at>=c.first_day*86400 AND m.at<(c.first_day+1)*86400)
  `).get(offset, offset, mode, offset, Math.floor(seconds() / day)))
  const formatsUsed = db.prepare("SELECT content, COUNT(*) AS count FROM form_measurements WHERE mode=? AND name='format_view' GROUP BY content").all(mode)
  const active = db.prepare("SELECT SUM(outcome) AS seconds FROM form_measurements WHERE mode=? AND name='active_time'").get(mode).seconds
  return { completion: ratio(completion), first, gain, review, d7: cohort(7), d30: cohort(30), names, formats: formatsUsed, active }
}
