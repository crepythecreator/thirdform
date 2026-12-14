import { transaction } from './database.mjs'
import { HttpError } from './learning.mjs'
import { ownerSettings, setupOwnerDatabase } from './owner-store.mjs'

export const roles = ['editor', 'reviewer', 'admin']
export const kinds = ['article', 'module', 'challenge', 'card', 'season', 'event']
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function operationsSettings(env = process.env) {
  const owner = ownerSettings(env)
  if (owner.mode === 'demo' || env.FORM_OPERATIONS_MODE !== owner.mode) return { mode: 'off', retention: 0 }
  const days = Number(env.FORM_METRICS_RETENTION_DAYS)
  return { ...owner, retention: Number.isInteger(days) && days >= 31 && days <= 365 ? days : 0 }
}

export function setupOperations(db) {
  setupOwnerDatabase(db)
  db.exec(`
    CREATE TABLE IF NOT EXISTS form_staff (
      user_id TEXT PRIMARY KEY REFERENCES owner_users(id), role TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS form_documents (
      mode TEXT NOT NULL, slug TEXT NOT NULL, version INTEGER NOT NULL,
      status TEXT NOT NULL, payload TEXT NOT NULL, published INTEGER, updated_at TEXT NOT NULL,
      PRIMARY KEY(mode, slug)
    );
    CREATE TABLE IF NOT EXISTS form_revisions (
      mode TEXT NOT NULL, slug TEXT NOT NULL, version INTEGER NOT NULL, actor TEXT NOT NULL,
      action TEXT NOT NULL, status TEXT NOT NULL, payload TEXT NOT NULL, at TEXT NOT NULL,
      PRIMARY KEY(mode, slug, version)
    );
    CREATE TABLE IF NOT EXISTS form_invitations (
      mode TEXT NOT NULL, slug TEXT NOT NULL, user_id TEXT NOT NULL REFERENCES owner_users(id),
      state TEXT NOT NULL, expires_at TEXT, confirmed_at TEXT,
      PRIMARY KEY(mode, slug, user_id)
    );
  `)
}

const fail = (message) => { throw new HttpError(400, message) }
const tidy = (value, limit, required = false) => {
  if (typeof value !== 'string' || value.length > limit || (required && !value.trim())) fail('Проверьте обязательные поля и длину текста.')
  return value.trim()
}
const webLink = (value) => {
  const link = tidy(value, 600, true)
  try {
    const url = new URL(link)
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href
  } catch { /* The same validation message applies to malformed URLs. */ }
  return fail('Используйте HTTPS-ссылку.')
}
const list = (value, limit) => {
  if (!Array.isArray(value) || value.length > limit) fail('Проверьте количество элементов в списке.')
  return value
}
function media(value, strict) {
  const src = tidy(value?.src, 600, strict)
  return {
    src: /^\/images\/[a-zA-Z0-9/_-]+\.(?:webp|svg|jpe?g|png|avif)$/.test(src) || !strict ? src : webLink(src),
    alt: tidy(value?.alt, 240, strict),
  }
}

function normalize(payload, strict = false) {
  if (!kinds.includes(payload?.kind) || payload.schemaVersion !== 1) fail('Выберите тип материала.')
  const blocks = list(payload.blocks, 24).map((block) => {
    switch (block?.type) {
      case 'heading':
      case 'text':
      case 'quote':
        return { type: block.type, text: tidy(block.text, block.type === 'heading' ? 120 : 1800, strict) }
      case 'image': return { type: 'image', ...media(block, strict) }
      case 'question': {
        const options = list(block.options, 5).map((option) => tidy(option, 240, strict))
        if (options.length < 2 || (strict && new Set(options).size !== options.length) || !Number.isInteger(block.correct) ||
            block.correct < 0 || block.correct >= options.length) fail('Добавьте разные варианты и отметьте правильный ответ.')
        return { type: 'question', prompt: tidy(block.prompt, 400, strict), options, correct: block.correct, explanation: tidy(block.explanation, 900, strict) }
      }
      default: return fail('Выберите доступный тип блока.')
    }
  })
  const conceptId = tidy(payload.conceptId ?? '', 64)
  if (strict && conceptId && !slugPattern.test(conceptId)) fail('Проверьте идентификатор понятия.')
  const result = {
    schemaVersion: 1, kind: payload.kind, title: tidy(payload.title, 120, strict),
    summary: tidy(payload.summary ?? '', 500), conceptId,
    sourceLinks: strict ? list(payload.sourceLinks, 12).map((link) => tidy(link, 600)).filter(Boolean).map(webLink) : list(payload.sourceLinks, 12).map((link) => typeof link === 'string' && link.length <= 600 ? link : fail('Проверьте длину ссылки.')), blocks,
  }
  if (payload.kind === 'season') result.revealed = payload.revealed === true
  if (payload.kind === 'event') {
    const input = payload.event ?? {}
    const access = input.access === 'owner' ? 'owner' : 'public'
    const confirmed = input.confirmed === true
    if (!confirmed) return { ...result, event: { confirmed, access } }
    const date = tidy(input.date ?? '', 40, strict)
    if (strict) {
      const isoFormat = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/
      const calendarDay = new Date(`${date.slice(0, 10)}T00:00:00Z`)
      if (!isoFormat.test(date) || !Number.isFinite(Date.parse(date)) ||
          !Number.isFinite(calendarDay.valueOf()) || calendarDay.toISOString().slice(0, 10) !== date.slice(0, 10)) {
        fail('Укажите подтверждённую дату и часовой пояс.')
      }
    }
    const capacity = input.capacity === null || input.capacity === undefined ? undefined : input.capacity
    if (strict && capacity !== undefined && (!Number.isInteger(capacity) || capacity < 1 || capacity > 100000)) fail('Проверьте вместимость.')
    result.event = {
      confirmed, access, date: strict ? new Date(date).toISOString() : date, venue: tidy(input.venue ?? '', 240, strict),
      terms: tidy(input.terms ?? '', 800, strict), partner: tidy(input.partner ?? '', 160),
      registration: access === 'public' && input.registration ? (strict ? webLink(input.registration) : tidy(input.registration, 600)) : undefined,
      capacity: access === 'owner' ? capacity : undefined,
    }
  }
  return result
}

const unpack = ({ payload, updated_at, ...row }) => ({ ...row, updatedAt: updated_at, payload: JSON.parse(payload) })
export function documents(db, mode) {
  return db.prepare('SELECT slug, version, status, payload, published, updated_at FROM form_documents WHERE mode = ? ORDER BY updated_at DESC').all(mode).map(unpack)
}
export function publicDocuments(db, mode) {
  return db.prepare(`
    SELECT d.slug, r.version, r.payload, r.at AS updated_at FROM form_documents d JOIN form_revisions r
      ON r.mode = d.mode AND r.slug = d.slug AND r.version = d.published WHERE d.mode = ? ORDER BY r.at DESC
  `).all(mode).map(unpack)
}
export const staffRole = (db, user) => user && db.prepare('SELECT role FROM form_staff WHERE user_id = ?').get(user.id)?.role

export function editDocument(db, mode, user, input) {
  const { action, slug } = input
  if (typeof slug !== 'string' || slug.length > 64 || !slugPattern.test(slug)) fail('Введите короткий адрес латиницей.')
  return transaction(db, () => {
    const role = staffRole(db, user)
    const allowed = {
      save: ['editor', 'admin'], submit: ['editor', 'admin'], approve: ['reviewer', 'admin'],
      return: ['reviewer', 'admin'], publish: ['admin'], archive: ['admin'], rollback: ['admin'],
    }
    if (!Object.hasOwn(allowed, action) || !allowed[action].includes(role)) throw new HttpError(403, 'У вашей роли нет доступа к этому действию.')
    const doc = db.prepare('SELECT * FROM form_documents WHERE mode = ? AND slug = ?').get(mode, slug)
    if (input.version !== (doc?.version ?? 0)) throw new HttpError(409, 'Появилась другая версия. Обновите список перед сохранением.')
    if (!doc && action !== 'save') throw new HttpError(404, 'Материал не найден.')
    let payload = doc ? JSON.parse(doc.payload) : null
    let published = doc?.published ?? null
    let status = doc?.status ?? 'draft'
    const version = (doc?.version ?? 0) + 1
    const at = new Date().toISOString()
    if (action === 'save') {
      if (['review', 'approved'].includes(status)) throw new HttpError(409, 'Сначала верните материал в черновик.')
      const next = normalize(input.payload)
      if (payload && payload.kind !== next.kind) fail('Тип существующего материала закреплён за его адресом.')
      payload = next
      status = 'draft'
    } else if (action === 'submit' && status === 'draft') {
      payload = normalize(payload, true)
      if (!payload.blocks.length && payload.kind !== 'event') fail('Добавьте хотя бы один блок.')
      status = 'review'
    } else if (action === 'return' && ['review', 'approved'].includes(status)) {
      status = 'draft'
    } else if (action === 'approve' && status === 'review') {
      if (input.verified !== true) fail('Подтвердите проверку фактов, источников и предпросмотра.')
      if (['article', 'module', 'challenge', 'card'].includes(payload.kind) && !payload.sourceLinks.length) fail('Добавьте ссылку на источник.')
      status = 'approved'
    } else if (action === 'publish' && status === 'approved') {
      status = 'published'
      published = version
    } else if (action === 'archive' && published !== null) {
      status = 'archived'
      published = null
    } else if (action === 'rollback' && doc) {
      if (!Number.isInteger(input.target) || input.target < 1) fail('Выберите ранее опубликованную версию.')
      const revision = db.prepare(`SELECT payload FROM form_revisions WHERE mode = ? AND slug = ? AND version = ? AND status = 'published'`).get(mode, slug, input.target)
      if (!revision) fail('Выберите ранее опубликованную версию.')
      payload = JSON.parse(revision.payload)
      status = 'published'
      published = version
    } else {
      throw new HttpError(409, 'Обновите список. Действие недоступно для текущего статуса.')
    }
    const data = JSON.stringify(payload)
    db.prepare(`
      INSERT INTO form_documents VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(mode, slug) DO UPDATE SET version=excluded.version, status=excluded.status,
        payload=excluded.payload, published=excluded.published, updated_at=excluded.updated_at
    `).run(mode, slug, version, status, data, published, at)
    db.prepare('INSERT INTO form_revisions VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(mode, slug, version, user.id, action, status, data, at)
    return { slug, version, status, payload, published, updatedAt: at }
  })
}

export const hasOwnership = (db, mode, user) => Boolean(user && db.prepare(`
  SELECT 1 FROM owner_ownership o JOIN owner_instances i ON i.id = o.instance_id WHERE o.user_id = ? AND i.environment = ? LIMIT 1
`).get(user.id, mode))

function ownerEvents(db, mode) {
  return publicDocuments(db, mode).filter(({ payload }) => payload.kind === 'event' && payload.event?.confirmed && payload.event.access === 'owner')
}

export function invitationList(db, mode, user) {
  if (!hasOwnership(db, mode, user)) return []
  const saved = new Map(db.prepare('SELECT * FROM form_invitations WHERE mode = ? AND user_id = ?').all(mode, user.id).map((row) => [row.slug, row]))
  const published = new Map(ownerEvents(db, mode).map(({ slug, payload }) => [slug, payload]))
  const prior = db.prepare(`SELECT payload FROM form_revisions WHERE mode=? AND slug=? AND status='published' ORDER BY version DESC LIMIT 1`)
  return Array.from(saved, ([slug, row]) => {
    const payload = published.get(slug)
    if (!payload) {
      const previous = prior.get(mode, slug)
      return {
        slug, title: previous ? JSON.parse(previous.payload).title : 'Событие OWNER',
        summary: '', event: null, state: 'cancelled', expiresAt: null,
      }
    }
    const expired = Date.parse(payload.event.date) <= Date.now() ||
      (row.expires_at && Date.parse(row.expires_at) <= Date.now() && row.state !== 'confirmed')
    const state = row.state === 'cancelled' ? 'cancelled' : expired ? 'expired' : row.state
    return { slug, title: payload.title, summary: payload.summary, event: payload.event, state, expiresAt: row.expires_at }
  })
}

export function confirmInvitation(db, mode, user, slug) {
  return transaction(db, () => {
    const invitation = invitationList(db, mode, user).find((item) => item.slug === slug)
    if (!invitation) throw new HttpError(404, 'Приглашение недоступно.')
    if (invitation.state === 'confirmed') return invitation
    if (!['available', 'invited'].includes(invitation.state)) throw new HttpError(409, 'Участие недоступно. Проверьте статус приглашения.')
    if (invitation.event.capacity) {
      const { total } = db.prepare("SELECT COUNT(*) AS total FROM form_invitations WHERE mode = ? AND slug = ? AND state = 'confirmed'").get(mode, slug)
      if (total >= invitation.event.capacity) throw new HttpError(409, 'Подтверждённые места закончились.')
    }
    db.prepare("UPDATE form_invitations SET state = 'confirmed', confirmed_at = ? WHERE mode = ? AND slug = ? AND user_id = ?")
      .run(new Date().toISOString(), mode, slug, user.id)
    return { ...invitation, state: 'confirmed' }
  })
}

export function issueInvitation(db, mode, user, slug, state, expiresAt) {
  return transaction(db, () => {
    const existing = db.prepare('SELECT state FROM form_invitations WHERE mode = ? AND slug = ? AND user_id = ?').get(mode, slug, user.id)
    if (state === 'cancelled' && existing) {
      db.prepare("UPDATE form_invitations SET state = 'cancelled' WHERE mode = ? AND slug = ? AND user_id = ?").run(mode, slug, user.id)
      return
    }
    const event = ownerEvents(db, mode).find((item) => item.slug === slug)
    if (!event || Date.parse(event.payload.event.date) <= Date.now() || !hasOwnership(db, mode, user)) throw new Error('Нужно опубликованное событие OWNER и активированное изделие.')
    if (!['available', 'invited'].includes(state) || existing?.state === 'confirmed') throw new Error('Проверьте статус приглашения.')
    if (expiresAt && (!Number.isFinite(Date.parse(expiresAt)) || Date.parse(expiresAt) <= Date.now())) throw new Error('Проверьте срок приглашения.')
    db.prepare(`
      INSERT INTO form_invitations VALUES (?, ?, ?, ?, ?, NULL)
      ON CONFLICT(mode, slug, user_id) DO UPDATE SET state=excluded.state, expires_at=excluded.expires_at, confirmed_at=NULL
    `).run(mode, slug, user.id, state, expiresAt ? new Date(expiresAt).toISOString() : null)
  })
}
