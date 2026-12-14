import { randomBytes } from 'node:crypto'
import { hashToken, newToken, openLearningDatabase, rewardPercent, sessionSeconds, transaction } from './database.mjs'
import { quizzes } from '../shared/quizzes.mjs'

const tokenPattern = /^[A-Za-z0-9_-]{43}$/
const cookieName = 'tf_learn'
const publicQuizzes = quizzes.map(({ id, title, article, items }) => ({
  id, title, article,
  questions: items.map(({ question, options }) => ({ question, options })),
}))

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function json(response, status, value) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  response.end(JSON.stringify(value))
}

export async function body(request, maxBytes = 4096) {
  const type = request.headers['content-type']?.split(';')[0]
  if (type !== 'application/json') throw new HttpError(415, 'Ожидается JSON.')
  if (request.headers['sec-fetch-site'] === 'cross-site') throw new HttpError(403, 'Откройте страницу на сайте.')

  const chunks = []
  let length = 0
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    length += chunk.length
    if (length > maxBytes) {
      request.resume()
      throw new HttpError(413, 'Слишком большой запрос.')
    }
    chunks.push(chunk)
  }

  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (value && typeof value === 'object' && !Array.isArray(value)) return value
  } catch {
    // Invalid JSON gets the same response as a non-object body.
  }
  throw new HttpError(400, 'Не удалось прочитать запрос.')
}

function nowSeconds() {
  return Math.floor(Date.now() / 1000)
}

function garmentFromCookie(db, request) {
  const token = request.headers.cookie?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1)

  if (!token || !tokenPattern.test(token)) return undefined
  return db.prepare('SELECT garment_id FROM sessions WHERE token_hash = ? AND expires_at > ?')
    .get(hashToken(token), nowSeconds())?.garment_id
}

function progress(db, garmentId) {
  const passed = db.prepare('SELECT quiz_id FROM quiz_passes WHERE garment_id = ?')
    .all(garmentId).map((row) => row.quiz_id)
  const promo = db.prepare('SELECT code, redeemed_at FROM promos WHERE garment_id = ?').get(garmentId)
  return {
    unlocked: true,
    quizzes: publicQuizzes,
    passed,
    reward: promo ? { code: promo.code, redeemed: Boolean(promo.redeemed_at), percent: rewardPercent } : null,
  }
}

function activate(db, request, response, token) {
  if (typeof token !== 'string' || !tokenPattern.test(token)) {
    throw new HttpError(400, 'Отсканируйте QR-код на бирке изделия.')
  }
  const garment = db.prepare('SELECT id FROM garments WHERE token_hash = ?').get(hashToken(token))
  if (!garment) throw new HttpError(404, 'Этот QR-код не найден. Проверьте код на бирке.')

  if (garmentFromCookie(db, request) !== garment.id) {
    const session = newToken()
    transaction(db, () => {
      db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(nowSeconds())
      db.prepare('INSERT INTO sessions VALUES (?, ?, ?)')
        .run(hashToken(session), garment.id, nowSeconds() + sessionSeconds)
    })
    const secure = request.socket.encrypted || request.headers['x-forwarded-proto'] === 'https'
    response.setHeader('Set-Cookie', `${cookieName}=${session}; Path=/api/learning; Max-Age=${sessionSeconds}; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`)
  }
  json(response, 200, progress(db, garment.id))
}

function submitQuiz(db, garmentId, quizId, answers) {
  const quiz = quizzes.find(({ id }) => id === quizId)
  if (!quiz) throw new HttpError(404, 'Тест не найден.')
  if (!Array.isArray(answers) || answers.length !== quiz.items.length ||
      answers.some((choice, index) => !Number.isInteger(choice) || choice < 0 || choice >= quiz.items[index].options.length)) {
    throw new HttpError(400, 'Выберите ответ на каждый вопрос.')
  }

  const feedback = quiz.items.map(({ correct, explanation }, index) => ({
    correct: answers[index] === correct,
    explanation,
  }))
  const score = feedback.filter(({ correct }) => correct).length

  if (score === quiz.items.length) {
    transaction(db, () => {
      db.prepare('INSERT OR IGNORE INTO quiz_passes (garment_id, quiz_id) VALUES (?, ?)').run(garmentId, quiz.id)
      const passed = new Set(db.prepare('SELECT quiz_id FROM quiz_passes WHERE garment_id = ?')
        .all(garmentId).map((row) => row.quiz_id))
      if (quizzes.every(({ id }) => passed.has(id)) &&
          !db.prepare('SELECT 1 FROM promos WHERE garment_id = ?').get(garmentId)) {
        const code = `TF-${randomBytes(8).toString('hex').toUpperCase()}`
        db.prepare('INSERT INTO promos (garment_id, code) VALUES (?, ?)').run(garmentId, code)
      }
    })
  }
  return { ...progress(db, garmentId), score, feedback }
}

export function createLearningHandler() {
  let db

  const handle = async (request, response, next) => {
    const path = request.url?.split('?')[0]
    if (path !== '/api/learning' && !path?.startsWith('/api/learning/')) return next()

    try {
      db ??= openLearningDatabase()
      if (path === '/api/learning/session' && request.method === 'GET') {
        const garmentId = garmentFromCookie(db, request)
        return json(response, 200, garmentId ? progress(db, garmentId) : { unlocked: false })
      }
      if (path === '/api/learning/activate' && request.method === 'POST') {
        const { token } = await body(request)
        return activate(db, request, response, token)
      }
      if (path === '/api/learning/answer' && request.method === 'POST') {
        const garmentId = garmentFromCookie(db, request)
        if (!garmentId) throw new HttpError(401, 'Отсканируйте QR-код на бирке, чтобы открыть тесты.')
        const { quizId, answers } = await body(request)
        return json(response, 200, submitQuiz(db, garmentId, quizId, answers))
      }
      return json(response, 404, { error: 'Страница не найдена.' })
    } catch (error) {
      if (error instanceof HttpError) return json(response, error.status, { error: error.message })
      console.error('Learning API:', error.message)
      return json(response, 500, { error: 'Сервис временно недоступен. Попробуйте ещё раз.' })
    }
  }
  handle.close = () => {
    db?.close()
    db = undefined
  }
  return handle
}
