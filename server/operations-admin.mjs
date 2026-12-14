import { readFileSync } from 'node:fs'
import { insertOwnerAccount, makePassword, validCredentials } from './owner-store.mjs'
import { openLearningDatabase, transaction } from './database.mjs'
import { issueInvitation, operationsSettings, roles, setupOperations } from './operations-store.mjs'
import { purgeMetrics, setupMetrics } from './operations-metrics.mjs'

let db
try {
  const [action, handle, value, state, expiry] = process.argv.slice(2)
  const settings = operationsSettings()
  if (settings.mode === 'off') throw new Error('Включите FORM OPERATIONS в режиме preview или live.')
  db = openLearningDatabase()
  if (action === 'purge') {
    setupMetrics(db)
    if (!settings.retention) throw new Error('Укажите утверждённый срок хранения.')
    purgeMetrics(db, settings)
  } else if (action === 'staff-create') {
    if (!roles.includes(value)) throw new Error('Укажите роль editor, reviewer или admin.')
    if (process.stdin.isTTY) throw new Error('Передайте пароль через закрытый ввод и stdin.')
    const password = readFileSync(0, 'utf8').replace(/\r?\n$/, '')
    if (!validCredentials(handle, password)) throw new Error('Укажите логин на латинице и пароль от 12 символов.')
    setupOperations(db)
    const passwordHash = await makePassword(password)
    transaction(db, () => {
      const account = insertOwnerAccount(db, settings.mode, handle, passwordHash)
      if (!account) throw new Error('Логин занят.')
      db.prepare('INSERT INTO form_staff VALUES (?, ?)').run(account.id, value)
    })
  } else {
    setupOperations(db)
    const user = db.prepare('SELECT id FROM owner_users WHERE environment=? AND handle=?').get(settings.mode, handle ?? '')
    if (!user) throw new Error('Аккаунт FORM ID не найден в выбранном окружении.')
    if (action === 'role' && value === 'remove') db.prepare('DELETE FROM form_staff WHERE user_id=?').run(user.id)
    else if (action === 'role' && roles.includes(value)) {
      db.prepare('INSERT OR REPLACE INTO form_staff VALUES (?, ?)').run(user.id, value)
    } else if (action === 'invite' && value) issueInvitation(db, settings.mode, user, value, state, expiry)
    else throw new Error('Укажите role <логин> <editor|reviewer|admin|remove> или invite <логин> <событие> <available|invited|cancelled>.')
  }
  console.log('FORM OPERATIONS: готово.')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  db?.close()
}
