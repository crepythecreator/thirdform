import { operationsSettings } from './operations-store.mjs'
import { recordOwnerMetric, setupMetrics } from './operations-metrics.mjs'
import { openLearningDatabase } from './database.mjs'
import { HttpError, body, json } from './learning.mjs'
import {
  activateOwner, answerOwner, claimOwner, cleanCode, collectItems, endSession, enrollOwner, hitLimit, labelInstance, makePassword, newSession,
  ownedInstance, ownerSettings, passwordMatches, publicOwnerQuizzes, readUser, serialPattern, sessionSeconds, setupOwnerDatabase, validCode, validCredentials,
} from './owner-store.mjs'

const cookie = 'tf_owner'
function cookieToken(request) {
  return request.headers.cookie?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${cookie}=`))?.slice(cookie.length + 1)
}

export function createOwnerHandler() {
  const settings = ownerSettings()
  const metrics = operationsSettings()
  let db

  function setCookie(response, token) {
    response.setHeader('Set-Cookie', `${cookie}=${token ?? ''}; Path=/api/owner; Max-Age=${token ? sessionSeconds : 0}; HttpOnly; SameSite=Strict${settings.secure ? '; Secure' : ''}`)
  }

  const handle = async (request, response, next) => {
    const path = request.url?.split('?')[0]
    if (!path?.startsWith('/api/owner/')) return next()
    const endpoint = path.slice('/api/owner/'.length)
    const { mode } = settings

    try {
      if (mode === 'demo') {
        if (endpoint === 'session' && request.method === 'GET') return json(response, 200, { mode, user: null, items: [] })
        throw new HttpError(403, 'Сейчас доступна демонстрация кабинета.')
      }
      if (request.method === 'POST' && request.headers.origin !== settings.origin) throw new HttpError(403, 'Откройте кабинет на сайте.')
      if (!db) {
        db = openLearningDatabase()
        setupOwnerDatabase(db)
        if (metrics.retention) setupMetrics(db)
      }
      const token = cookieToken(request)
      const user = readUser(db, mode, token)
      const session = (account) => ({
        mode, user: account ? { handle: account.handle } : null,
        items: account ? collectItems(db, mode, account) : [],
      })
      if (endpoint === 'session' && request.method === 'GET') return json(response, 200, session(user))
      if (request.method !== 'POST') throw new HttpError(405, 'Действие недоступно.')

      if (endpoint === 'logout') {
        endSession(db, token)
        setCookie(response, null)
        return json(response, 200, session(null))
      }
      if (endpoint === 'register') throw new HttpError(404, 'Аккаунт владельца создаётся при активации бирки.')
      if (endpoint === 'login' || (endpoint === 'activate' && !user)) {
        const peer = request.socket.remoteAddress ?? 'local'
        const login = endpoint === 'login'
        if (!hitLimit(db, `auth-peer:${mode}`, peer, 80)) throw new HttpError(429, 'Слишком много попыток. Попробуйте позже.')
        const { handle: rawHandle, password, code: rawCode } = await body(request)
        const handle = typeof rawHandle === 'string' ? rawHandle.trim().toLowerCase() : ''
        if (!validCredentials(handle, password)) throw new HttpError(400, 'Укажите логин на латинице и пароль от 12 символов.')
        if (login) {
          if (!hitLimit(db, `auth-account:${mode}`, handle, 10)) throw new HttpError(429, 'Слишком много попыток. Попробуйте позже.')
          const account = db.prepare('SELECT * FROM owner_users WHERE environment = ? AND handle = ?').get(mode, handle)
          if (!(await passwordMatches(password, account))) throw new HttpError(401, 'Проверьте логин и пароль.')
          setCookie(response, newSession(db, account.id, token))
          return json(response, 200, session(account))
        }
        const code = cleanCode(rawCode)
        if (!validCode(code)) throw new HttpError(400, 'Проверьте формат защищённого кода на бирке.')
        const label = labelInstance(db, mode, code)
        if (!label || label.user_id) throw new HttpError(409, 'Бирка недоступна для активации. Если вы уже активировали её, войдите по логину и паролю.')
        if (!hitLimit(db, `enroll-label:${mode}`, label.id, 12)) throw new HttpError(429, 'Слишком много попыток. Попробуйте позже.')
        const passwordHash = await makePassword(password)
        const result = enrollOwner(db, mode, code, handle, passwordHash, token, (instance) =>
          recordOwnerMetric(db, metrics, request, 'activation_success', instance))
        if (result.state === 'handle_taken') throw new HttpError(409, 'Логин занят. Выберите другой или войдите, чтобы добавить изделие.')
        if (result.state !== 'added') throw new HttpError(409, 'Бирка недоступна для активации.')
        setCookie(response, result.token)
        return json(response, 200, { ...session(result.user), activation: result.activation })
      }
      if (!user) throw new HttpError(401, 'Войдите в FORM ID.')
      if (!hitLimit(db, `owner-action:${mode}`, user.id, 100)) throw new HttpError(429, 'Слишком много попыток. Попробуйте позже.')
      const input = await body(request)
      if (endpoint === 'activate') {
        if (!hitLimit(db, `activate:${mode}`, user.id, 12)) throw new HttpError(429, 'Слишком много попыток. Попробуйте позже.')
        const code = cleanCode(input.code)
        if (!validCode(code)) throw new HttpError(400, 'Проверьте формат защищённого кода на бирке.')
        const result = activateOwner(db, mode, user, code, (instance) => recordOwnerMetric(db, metrics, request, 'activation_success', instance))
        if (result.state === 'invalid') throw new HttpError(404, 'Код не найден. Проверьте ввод или обратитесь в поддержку.')
        if (result.state === 'claimed') throw new HttpError(409, 'Изделие уже активировано. Если вы считаете это ошибкой, обратитесь в поддержку.')
        return json(response, 200, { ...session(user), activation: result })
      }

      if (!['questions', 'answer', 'claim'].includes(endpoint)) throw new HttpError(404, 'Страница не найдена.')
      const instance = typeof input.serial === 'string' && serialPattern.test(input.serial) && ownedInstance(db, mode, user, input.serial)
      if (!instance) throw new HttpError(404, 'Изделие недоступно.')
      if (endpoint === 'questions') return json(response, 200, { quizzes: publicOwnerQuizzes })
      if (endpoint === 'answer') {
        const result = answerOwner(db, instance, input.quizId, input.answers)
        if (!result) throw new HttpError(400, 'Выберите ответ на каждый вопрос.')
        return json(response, 200, { ...session(user), result })
      }
      if (!claimOwner(db, mode, instance, () => {
        if (mode === 'live') recordOwnerMetric(db, metrics, request, 'benefit_used', instance.id)
      })) throw new HttpError(409, 'Пройдите три серверные проверки на 3 из 3.')
      return json(response, 200, session(user))
    } catch (error) {
      if (error instanceof HttpError) return json(response, error.status, { error: error.message })
      console.error('FORM OWNER: ошибка обработки запроса')
      return json(response, 500, { error: 'Сервис временно недоступен. Попробуйте ещё раз.' })
    }
  }
  handle.close = () => {
    db?.close()
    db = undefined
  }
  return handle
}
