import { request as httpRequest } from 'node:https'

// The learning service needs persistent storage and runs separately from Vercel.
export default function handler(req, res) {
  const origin = process.env.LEARNING_API_ORIGIN
  if (!origin) {
    res.status(503).json({ error: 'Сервис тестов временно недоступен.' })
    return
  }

  let target
  try {
    target = new URL(req.url, origin)
    if (target.protocol !== 'https:' || target.origin !== new URL(origin).origin) throw new Error('Invalid origin')
  } catch {
    res.status(503).json({ error: 'Сервис тестов временно недоступен.' })
    return
  }

  const headers = { ...req.headers, host: target.host, 'x-forwarded-proto': 'https' }
  delete headers['content-length']
  const upstream = httpRequest(target, { method: req.method, headers }, (response) => {
    res.writeHead(response.statusCode || 502, response.headers)
    response.pipe(res)
  })
  upstream.on('error', () => {
    if (!res.headersSent) res.status(502).json({ error: 'Сервис тестов временно недоступен.' })
    else res.destroy()
  })
  // Vercel parses JSON bodies before invoking the function.
  if (req.body !== undefined) upstream.end(typeof req.body === 'string' ? req.body : JSON.stringify(req.body))
  else req.pipe(upstream)
}
