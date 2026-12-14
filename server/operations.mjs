import { openLearningDatabase, transaction } from './database.mjs'
import { HttpError, body, json } from './learning.mjs'
import { hitLimit, readUser } from './owner-store.mjs'
import { confirmInvitation, documents, editDocument, hasOwnership, invitationList, operationsSettings, publicDocuments, setupOperations, slugPattern, staffRole } from './operations-store.mjs'
import { consentFor, metricsSummary, purgeMetrics, recordMeasurement, requestCookie, setConsent, setupMetrics } from './operations-metrics.mjs'

const prefix = '/api/owner/operations/'
const open = { mode: 'off', entries: [] }
export function createOperationsHandler() {
  const settings = operationsSettings()
  const { mode, retention } = settings
  let db
  let nextPurge = 0
  const handle = async (request, response, next) => {
    const path = request.url?.split('?')[0]
    if (!path?.startsWith(prefix)) return next()
    const endpoint = path.slice(prefix.length)
    const get = request.method === 'GET'
    const post = request.method === 'POST'
    try {
      if (mode === 'off') {
        if (get && endpoint === 'public') return json(response, 200, open)
        if (get && endpoint === 'privacy') return json(response, 200, { enabled: false, allowed: false })
        if (get && endpoint === 'editor') return json(response, 200, { mode, role: null, documents: [] })
        if (get && endpoint === 'invitations') return json(response, 200, { mode, signedIn: false, owner: false, invitations: [] })
        throw new HttpError(403, 'Сервис пока недоступен.')
      }
      if (!get && !post) throw new HttpError(405, 'Действие недоступно.')
      if (post && request.headers.origin !== settings.origin) throw new HttpError(403, 'Откройте страницу на сайте.')
      if (!db) {
        db = openLearningDatabase()
        setupOperations(db)
        setupMetrics(db)
      }
      if (Date.now() >= nextPurge) {
        purgeMetrics(db, settings)
        nextPurge = Date.now() + 3600000
      }
      if (endpoint === 'public' && get) {
        const entries = publicDocuments(db, mode).filter(({ payload }) => payload.event?.access !== 'owner')
          .map(({ slug, version, updatedAt, payload }) => ({
            slug, version, updatedAt,
            payload: payload.kind === 'season' && !payload.revealed
              ? { schemaVersion: 1, kind: 'season', revealed: false, title: 'Следующая глава', summary: '', blocks: [], sourceLinks: [], conceptId: '' }
              : payload,
          }))
        return json(response, 200, { mode, entries })
      }
      if (endpoint === 'privacy') {
        if (get) return json(response, 200, { enabled: Boolean(retention), allowed: Boolean(consentFor(db, settings, request)), retention })
        const input = await body(request)
        if (!retention && input.allowed !== false) throw new HttpError(403, 'Измерения отключены.')
        if (typeof input.allowed !== 'boolean') throw new HttpError(400, 'Укажите решение о согласии.')
        if (input.allowed && !hitLimit(db, `form-consent:${mode}`, request.socket.remoteAddress ?? 'local', 60)) throw new HttpError(429, 'Попробуйте позже.')
        return json(response, 200, { enabled: Boolean(retention), allowed: setConsent(db, settings, request, response, input.allowed), retention })
      }
      if (post && endpoint === 'measure') {
        const token = retention && consentFor(db, settings, request)
        if (!token) throw new HttpError(403, 'Измерения выключены.')
        const input = await body(request, 1024)
        if (!hitLimit(db, `form-metrics:${mode}`, token, 450)) throw new HttpError(429, 'Попробуйте позже.')
        transaction(db, () => recordMeasurement(db, mode, token, input))
        return json(response, 200, { saved: true })
      }

      const user = readUser(db, mode, requestCookie(request, 'tf_owner'))
      if (get && endpoint === 'invitations') return json(response, 200, {
        mode, signedIn: Boolean(user), owner: hasOwnership(db, mode, user), invitations: invitationList(db, mode, user),
      })
      if (post && endpoint === 'invitations') {
        if (!user || !hasOwnership(db, mode, user)) throw new HttpError(403, 'Требуется активированное изделие.')
        if (!hitLimit(db, `form-invitation:${mode}`, user.id, 100)) throw new HttpError(429, 'Попробуйте позже.')
        const { slug } = await body(request)
        if (typeof slug !== 'string' || slug.length > 64 || !slugPattern.test(slug)) throw new HttpError(400, 'Проверьте адрес события.')
        return json(response, 200, { invitation: confirmInvitation(db, mode, user, slug) })
      }
      const role = staffRole(db, user)
      if (get && endpoint === 'editor') return json(response, 200, { mode, role: role ?? null, documents: role ? documents(db, mode) : [] })
      if (!role) throw new HttpError(403, 'Требуется редакционная роль.')
      if (post && endpoint === 'editor') {
        if (!hitLimit(db, `form-editor:${mode}`, user.id, 200)) throw new HttpError(429, 'Слишком много сохранений. Попробуйте позже.')
        return json(response, 200, { document: editDocument(db, mode, user, await body(request, 65536)) })
      }
      if (get && endpoint === 'history') {
        const slug = new URL(request.url, 'http://localhost').searchParams.get('slug')
        const revisions = db.prepare(`
          SELECT r.version, r.action, r.status, r.at, u.handle AS actor FROM form_revisions r
          JOIN owner_users u ON u.id = r.actor WHERE r.mode=? AND r.slug=? ORDER BY r.version DESC
        `).all(mode, slug)
        return json(response, 200, { revisions })
      }
      if (get && endpoint === 'metrics' && role === 'admin') return json(response, 200, {
        enabled: Boolean(retention), retention, summary: retention ? metricsSummary(db, settings) : null,
      })
      throw new HttpError(404, 'Раздел недоступен.')
    } catch (error) {
      if (error instanceof HttpError) return json(response, error.status, { error: error.message })
      console.error('FORM OPERATIONS: ошибка обработки запроса')
      return json(response, 500, { error: 'Сервис временно недоступен. Попробуйте ещё раз.' })
    }
  }
  handle.close = () => {
    db?.close()
    db = undefined
  }
  return handle
}
