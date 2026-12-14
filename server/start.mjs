import { createNestApp } from './nest-app.mjs'

const port = Number(process.env.PORT || 4173)
const host = process.env.HOST || '127.0.0.1'
const app = await createNestApp({ site: process.env.SERVE_SITE !== 'false' })
app.enableShutdownHooks()
await app.listen(port, host)
console.log(`Третья форма · http://${host}:${port}`)
