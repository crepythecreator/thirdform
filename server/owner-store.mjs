import { randomBytes, randomUUID, scrypt as derive, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { hashToken, newToken, transaction } from './database.mjs'
import { ownerQuizzes, ownerRule } from './owner-quizzes.mjs'

const scrypt = promisify(derive)
const params = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }
const slugSet = new Set(['bez-tela', 'ravenstvo', 'hranilishche', 'ne-kripta'])
export const sessionSeconds = 14 * 86400
export const tokenPattern = /^[A-Za-z0-9_-]{43}$/
const now = () => Math.floor(Date.now() / 1000)
const timestamp = () => new Date().toISOString()

export function ownerSettings(env = process.env) {
  try {
    const url = new URL(env.FORM_OWNER_ORIGIN)
    if (url.origin !== env.FORM_OWNER_ORIGIN) return { mode: 'demo' }
    if (env.FORM_OWNERS_MODE === 'preview' && ['http:', 'https:'].includes(url.protocol) &&
        ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return { mode: 'preview', origin: url.origin, secure: url.protocol === 'https:' }
    if (env.FORM_OWNERS_MODE === 'live' && url.protocol === 'https:') return { mode: 'live', origin: url.origin, secure: true }
  } catch { /* Missing configuration leaves access in demo. */ }
  return { mode: 'demo' }
}

export function setupOwnerDatabase(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS owner_users (
      id TEXT PRIMARY KEY NOT NULL, environment TEXT NOT NULL, handle TEXT NOT NULL,
      salt TEXT NOT NULL, password_hash TEXT NOT NULL, created_at TEXT NOT NULL,
      UNIQUE(environment, handle)
    );
    CREATE TABLE IF NOT EXISTS owner_sessions (
      token_hash TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES owner_users(id),
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS owner_session_expiry ON owner_sessions(expires_at);
    CREATE TABLE IF NOT EXISTS owner_instances (
      id TEXT PRIMARY KEY NOT NULL REFERENCES garments(id), environment TEXT NOT NULL,
      serial TEXT NOT NULL UNIQUE, product TEXT NOT NULL, drop_id TEXT NOT NULL, rule_version TEXT NOT NULL,
      activation_hash TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS owner_ownership (
      instance_id TEXT PRIMARY KEY NOT NULL REFERENCES owner_instances(id),
      user_id TEXT NOT NULL REFERENCES owner_users(id), activated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS owner_by_user ON owner_ownership(user_id);
    CREATE TABLE IF NOT EXISTS owner_passes (
      instance_id TEXT NOT NULL REFERENCES owner_ownership(instance_id), rule_version TEXT NOT NULL,
      quiz_id TEXT NOT NULL, passed_at TEXT NOT NULL, PRIMARY KEY(instance_id, rule_version, quiz_id)
    );
    CREATE TABLE IF NOT EXISTS owner_attempts (
      id INTEGER PRIMARY KEY, instance_id TEXT NOT NULL REFERENCES owner_ownership(instance_id),
      rule_version TEXT NOT NULL, quiz_id TEXT NOT NULL, score INTEGER NOT NULL, attempted_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS owner_rewards (
      instance_id TEXT PRIMARY KEY NOT NULL REFERENCES owner_ownership(instance_id),
      rule_version TEXT NOT NULL, percent INTEGER NOT NULL, issued_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS owner_events (
      id INTEGER PRIMARY KEY, instance_id TEXT NOT NULL REFERENCES owner_ownership(instance_id),
      kind TEXT NOT NULL, detail TEXT, at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS owner_limits (
      key TEXT NOT NULL, bucket INTEGER NOT NULL, attempts INTEGER NOT NULL, PRIMARY KEY(key, bucket)
    );
  `)
}

export function hitLimit(db, scope, value, max, seconds = 900) {
  const bucket = Math.floor(now() / seconds)
  const key = `${scope}:${seconds}:${hashToken(value)}`
  const { attempts } = db.prepare(`
    INSERT INTO owner_limits VALUES (?, ?, 1)
    ON CONFLICT(key, bucket) DO UPDATE SET attempts = attempts + 1
    RETURNING attempts
  `).get(key, bucket)
  if (attempts === 1) db.prepare('DELETE FROM owner_limits WHERE key = ? AND bucket < ?').run(key, bucket - 1)
  return attempts <= max
}

export const cleanCode = (code) => typeof code === 'string' ? code.trim().toUpperCase().replace(/[- ]/g, '') : ''
export const validCode = (code) => /^TF[A-F0-9]{32}$/.test(code)
export const serialPattern = /^TF-(?:001|P01)-[0-9]{4,8}$/

export function issueOwnerItems(db, mode, slug, count, publish) {
  if (!['preview', 'live'].includes(mode) || !slugSet.has(slug) || !Number.isInteger(count) || count < 1 || count > 100) {
    throw new Error('Проверьте режим, название изделия и количество от 1 до 100.')
  }
  setupOwnerDatabase(db)
  return transaction(db, () => {
    const prefix = mode === 'preview' ? 'P01' : '001'
    const { last } = db.prepare('SELECT COALESCE(MAX(CAST(substr(serial, 8) AS INTEGER)), 0) AS last FROM owner_instances WHERE environment = ?').get(mode)
    const rows = Array.from({ length: count }, (_, index) => {
      const id = randomUUID()
      const serial = `TF-${prefix}-${String(last + index + 1).padStart(4, '0')}`
      const code = `TF-${randomBytes(16).toString('hex').toUpperCase().match(/.{8}/g).join('-')}`
      db.prepare('INSERT INTO garments VALUES (?, ?)').run(id, hashToken(newToken()))
      db.prepare('INSERT INTO owner_instances VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .run(id, mode, serial, slug, '001', ownerRule, hashToken(cleanCode(code)), timestamp())
      return { serial, product: slug, activation: code }
    })
    publish?.(rows)
    return rows
  })
}

export async function makePassword(password) {
  const salt = randomBytes(16).toString('hex')
  return { salt, hash: (await scrypt(password, salt, 64, params)).toString('hex') }
}

export async function passwordMatches(password, user) {
  const digest = await scrypt(password, user?.salt ?? 'third-form-public-fallback-salt', 64, params)
  return Boolean(user && timingSafeEqual(digest, Buffer.from(user.password_hash, 'hex')))
}

export function readUser(db, mode, token) {
  if (!token || !tokenPattern.test(token)) return undefined
  return db.prepare(`
    SELECT u.id, u.handle FROM owner_sessions s JOIN owner_users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ? AND u.environment = ?
  `).get(hashToken(token), now(), mode)
}

function insertSession(db, id, oldToken) {
  const token = newToken()
  db.prepare('DELETE FROM owner_sessions WHERE expires_at <= ?').run(now())
  endSession(db, oldToken)
  db.prepare('INSERT INTO owner_sessions VALUES (?, ?, ?)').run(hashToken(token), id, now() + sessionSeconds)
  return token
}

export function newSession(db, id, oldToken) {
  return transaction(db, () => insertSession(db, id, oldToken))
}

export function endSession(db, token) {
  if (token && tokenPattern.test(token)) db.prepare('DELETE FROM owner_sessions WHERE token_hash = ?').run(hashToken(token))
}

function event(db, id, kind, detail = null) {
  db.prepare('INSERT INTO owner_events(instance_id, kind, detail, at) VALUES (?, ?, ?, ?)').run(id, kind, detail, timestamp())
}

export function labelInstance(db, mode, code) {
  return db.prepare(`
    SELECT i.id, i.serial, o.user_id FROM owner_instances i LEFT JOIN owner_ownership o ON o.instance_id = i.id
    WHERE i.activation_hash = ? AND i.environment = ?
  `).get(hashToken(code), mode)
}

function attachLabel(db, instance, user, onActivated) {
  db.prepare('INSERT INTO owner_ownership VALUES (?, ?, ?)').run(instance.id, user.id, timestamp())
  event(db, instance.id, 'activated')
  onActivated?.(instance.id)
  return { state: 'added', serial: instance.serial }
}

export function activateOwner(db, mode, user, code, onActivated) {
  return transaction(db, () => {
    const instance = labelInstance(db, mode, code)
    if (!instance) return { state: 'invalid' }
    if (instance.user_id === user.id) return { state: 'existing', serial: instance.serial }
    if (instance.user_id) return { state: 'claimed' }
    return attachLabel(db, instance, user, onActivated)
  })
}

export const validCredentials = (handle, password) =>
  typeof handle === 'string' && /^[a-z0-9._-]{3,48}$/.test(handle) &&
  typeof password === 'string' && password.length >= 12 && Buffer.byteLength(password) <= 256

export function insertOwnerAccount(db, mode, handle, { salt, hash }) {
  const user = { id: randomUUID(), handle }
  const created = db.prepare(`
    INSERT INTO owner_users VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(environment, handle) DO NOTHING
  `).run(user.id, mode, handle, salt, hash, timestamp())
  return created.changes ? user : undefined
}

export function enrollOwner(db, mode, code, handle, passwordHash, oldToken, onActivated) {
  return transaction(db, () => {
    const instance = labelInstance(db, mode, code)
    if (!instance) return { state: 'invalid' }
    if (instance.user_id) return { state: 'claimed' }
    const user = insertOwnerAccount(db, mode, handle, passwordHash)
    if (!user) return { state: 'handle_taken' }
    const activation = attachLabel(db, instance, user, onActivated)
    const token = insertSession(db, user.id, oldToken)
    return { state: 'added', user, activation, token }
  })
}

const instanceQuery = `
  SELECT i.id, i.serial, i.product, i.drop_id, i.rule_version, i.environment, o.activated_at
  FROM owner_instances i JOIN owner_ownership o ON o.instance_id = i.id WHERE o.user_id = ? AND i.environment = ?
`
export function ownedInstance(db, mode, user, serial) {
  return db.prepare(`${instanceQuery} AND i.serial = ?`).get(user.id, mode, serial)
}
function passedQuizzes(db, instance) {
  return db.prepare('SELECT quiz_id FROM owner_passes WHERE instance_id = ? AND rule_version = ?')
    .all(instance.id, instance.rule_version).map(({ quiz_id }) => quiz_id)
}
function routeCompleted(db, instance) {
  if (instance.rule_version !== ownerRule) return false
  const passed = passedQuizzes(db, instance)
  return ownerQuizzes.every(({ id }) => passed.includes(id))
}

export const publicOwnerQuizzes = ownerQuizzes.map(({ id, title, article, items }) => ({
  id, title, article, questions: items.map(([question, options]) => ({ question, options })),
}))

export function collectItems(db, mode, user) {
  return db.prepare(`${instanceQuery} ORDER BY o.activated_at DESC, i.serial`).all(user.id, mode)
    .map((instance) => {
      const reward = db.prepare(`
        SELECT r.issued_at, r.percent, p.code, p.redeemed_at FROM owner_rewards r LEFT JOIN promos p ON p.garment_id = r.instance_id
        WHERE r.instance_id = ?
      `).get(instance.id)
      return {
        serial: instance.serial, product: instance.product, drop: instance.drop_id, ruleVersion: instance.rule_version,
        activatedAt: instance.activated_at, passed: passedQuizzes(db, instance),
        reward: reward ? {
          status: reward.redeemed_at ? 'redeemed' : 'issued',
          code: mode === 'preview' ? 'DEMO-OWNER-10' : reward.code,
          percent: reward.percent, issuedAt: reward.issued_at, redeemedAt: reward.redeemed_at ?? null,
        } : { status: routeCompleted(db, instance) ? 'ready' : 'locked' },
        history: db.prepare('SELECT kind, detail, at FROM owner_events WHERE instance_id = ? ORDER BY id DESC LIMIT 20').all(instance.id),
      }
    })
}

export function answerOwner(db, instance, quizId, answers) {
  const quiz = instance.rule_version === ownerRule && ownerQuizzes.find(({ id }) => id === quizId)
  if (!quiz || !Array.isArray(answers) || answers.length !== quiz.items.length ||
      answers.some((choice, index) => !Number.isInteger(choice) || choice < 0 || choice >= quiz.items[index][1].length)) return
  const feedback = quiz.items.map(([, , correct, explanation], index) => ({ correct: answers[index] === correct, explanation }))
  const score = feedback.filter(({ correct }) => correct).length
  transaction(db, () => {
    const at = timestamp()
    db.prepare('INSERT INTO owner_attempts(instance_id, rule_version, quiz_id, score, attempted_at) VALUES (?, ?, ?, ?, ?)')
      .run(instance.id, instance.rule_version, quiz.id, score, at)
    if (score !== quiz.items.length) return
    const saved = db.prepare('INSERT OR IGNORE INTO owner_passes VALUES (?, ?, ?, ?)').run(instance.id, instance.rule_version, quiz.id, at)
    if (saved.changes) event(db, instance.id, 'passed', quiz.id)
  })
  return { score, feedback }
}

export function claimOwner(db, mode, instance, onClaimed) {
  return transaction(db, () => {
    if (db.prepare('SELECT 1 FROM owner_rewards WHERE instance_id = ?').get(instance.id)) return true
    if (!routeCompleted(db, instance)) return false
    if (mode === 'live') db.prepare('INSERT INTO promos (garment_id, code) VALUES (?, ?)')
      .run(instance.id, `TF-${randomBytes(12).toString('hex').toUpperCase()}`)
    db.prepare('INSERT INTO owner_rewards VALUES (?, ?, ?, ?)').run(instance.id, instance.rule_version, 10, timestamp())
    event(db, instance.id, 'issued')
    onClaimed?.()
    return true
  })
}
