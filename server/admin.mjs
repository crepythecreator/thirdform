import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { issueOwnerItems, ownerSettings } from './owner-store.mjs'
import { operationsSettings } from './operations-store.mjs'
import { recordRedemption, setupMetrics } from './operations-metrics.mjs'
import QRCode from 'qrcode'
import { hashToken, newToken, openLearningDatabase, redeemPromo, transaction } from './database.mjs'

async function issue(origin, rawCount) {
  const url = new URL(origin)
  if (url.pathname !== '/' || url.search || url.hash || url.username || url.password ||
      (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))) {
    throw new Error('Укажите HTTPS-адрес сайта без пути или HTTP-адрес localhost для проверки.')
  }
  const count = rawCount === undefined ? 1 : Number(rawCount)
  if (!Number.isInteger(count) || count < 1 || count > 1000) throw new Error('Количество бирок должно быть целым числом от 1 до 1000.')

  const root = resolve('.data', 'labels')
  await mkdir(root, { recursive: true, mode: 0o700 })
  const folder = await mkdtemp(join(root, 'staging-'))
  const target = join(root, `batch-${randomUUID()}`)
  let exported = false
  try {
    const rows = []
    for (let index = 1; index <= count; index += 1) {
      const token = newToken()
      const link = new URL(`/learn/scan#${token}`, url).href
      const file = `tag-${String(index).padStart(3, '0')}.svg`
      const svg = await QRCode.toString(link, { type: 'svg', errorCorrectionLevel: 'Q', width: 300, margin: 4 })
      await writeFile(join(folder, file), svg, { mode: 0o600 })
      rows.push({ token, link, file, id: randomUUID() })
    }
    await writeFile(join(folder, 'manifest.csv'), 'id,file,url\n' + rows
      .map(({ id, file, link }) => `${id},${file},${link}`).join('\n') + '\n', { mode: 0o600 })

    const db = openLearningDatabase()
    try {
      transaction(db, () => {
        const insert = db.prepare('INSERT INTO garments (id, token_hash) VALUES (?, ?)')
        for (const { id, token } of rows) insert.run(id, hashToken(token))
      })
      await rename(folder, target)
      exported = true
    } finally {
      if (!exported) {
        transaction(db, () => {
          const remove = db.prepare('DELETE FROM garments WHERE id = ?')
          for (const { id } of rows) remove.run(id)
        })
      }
      db.close()
    }

    console.log(`Выпущено бирок: ${count}. SVG и манифест: ${target}`)
  } finally {
    if (!exported) await rm(folder, { recursive: true, force: true })
  }
}

async function issueOwners(slug, rawCount) {
  const { mode, origin } = ownerSettings()
  if (mode === 'demo') throw new Error('Включите режим preview или live и задайте FORM_OWNER_ORIGIN.')
  const root = resolve('.data', 'owner-labels')
  await mkdir(root, { recursive: true, mode: 0o700 })
  const folder = await mkdtemp(join(root, 'batch-'))
  let db
  let exported = false
  try {
    db = openLearningDatabase()
    const rows = issueOwnerItems(db, mode, slug, rawCount === undefined ? 1 : Number(rawCount), (items) => {
      const labels = items.map(({ serial, product, activation }) => {
        const link = new URL(`/form-id/owner#activate=${activation}`, origin).href
        const file = `${serial}.svg`
        const qr = QRCode.create(link, { errorCorrectionLevel: 'Q' })
        const { size, data } = qr.modules
        const modules = []
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) if (data[y * size + x]) modules.push(`M${x + 4},${y + 4}h1v1h-1z`)
        }
        const width = size + 8
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${width}" shape-rendering="crispEdges"><rect width="${width}" height="${width}" fill="white"/><path d="${modules.join('')}"/></svg>`
        writeFileSync(join(folder, file), svg, { mode: 0o600, flag: 'wx' })
        return `${serial},${product},${activation},${file},${link}`
      })
      writeFileSync(join(folder, 'private.csv'), 'serial,product,activation,file,url\n' + labels.join('\n') + '\n',
        { mode: 0o600, flag: 'wx' })
    })
    exported = true
    console.log(`Выпущено изделий: ${rows.length}. Закрытый файл: ${folder}/private.csv`)
  } finally {
    db?.close()
    if (!exported) await rm(folder, { recursive: true, force: true })
  }
}

function redeem(rawCode, rawOrder) {
  const code = rawCode?.trim().toUpperCase()
  const order = rawOrder?.trim()
  if (!/^TF-(?:[A-F0-9]{16}|[A-F0-9]{24})$/.test(code ?? '') || !order || order.length > 120) {
    throw new Error('Укажите промокод и номер заказа.')
  }
  const db = openLearningDatabase()
  try {
    const settings = operationsSettings()
    if (settings.retention) setupMetrics(db)
    const result = transaction(db, () => redeemPromo(db, code, order, (instance) => recordRedemption(db, settings, instance)))
    console.log(JSON.stringify(result))
    if (result.status === 'already_redeemed' || result.status === 'unknown_code') process.exitCode = 1
  } finally {
    db.close()
  }
}

try {
  const [command, first, second] = process.argv.slice(2)
  if (command === 'issue') await issue(first, second)
  else if (command === 'owner-issue') await issueOwners(first, second)
  else if (command === 'redeem') redeem(first, second)
  else throw new Error('Используйте npm run qr:issue, npm run owner:issue или npm run promo:redeem.')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
