import { createHash, randomBytes } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export const rewardPercent = 10
export const sessionSeconds = 90 * 86400
export const newToken = () => randomBytes(32).toString('base64url')
export const hashToken = (token) => createHash('sha256').update(token).digest('hex')

export function openLearningDatabase() {
  const path = resolve(process.env.LEARNING_DB_PATH || '.data/learning.sqlite')
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS garments (
      id TEXT PRIMARY KEY NOT NULL,
      token_hash TEXT UNIQUE NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY NOT NULL,
      garment_id TEXT NOT NULL REFERENCES garments(id),
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires_at);
    CREATE TABLE IF NOT EXISTS quiz_passes (
      garment_id TEXT NOT NULL REFERENCES garments(id),
      quiz_id TEXT NOT NULL,
      PRIMARY KEY (garment_id, quiz_id)
    );
    CREATE TABLE IF NOT EXISTS promos (
      garment_id TEXT PRIMARY KEY NOT NULL REFERENCES garments(id),
      code TEXT UNIQUE NOT NULL,
      redeemed_at TEXT,
      order_reference TEXT
    );
  `)
  return db
}

export function transaction(db, work) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = work()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function redeemPromo(db, code, orderReference, onRedeemed) {
  const row = db.prepare(`
    UPDATE promos
    SET redeemed_at = ?, order_reference = ?
    WHERE code = ? AND redeemed_at IS NULL
    RETURNING redeemed_at, order_reference, garment_id
  `).get(new Date().toISOString(), orderReference, code)

  if (row) {
    const { garment_id, ...receipt } = row
    onRedeemed?.(garment_id)
    return { status: 'redeemed', percent: rewardPercent, ...receipt }
  }
  const previous = db.prepare('SELECT redeemed_at, order_reference FROM promos WHERE code = ?').get(code)
  if (previous?.order_reference === orderReference) {
    return { status: 'already_applied_to_order', percent: rewardPercent, ...previous }
  }
  return { status: previous ? 'already_redeemed' : 'unknown_code' }
}
