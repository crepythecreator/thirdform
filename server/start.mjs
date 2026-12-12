import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { createLearningHandler } from './learning.mjs'

const root = resolve('dist')
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}
const application = /^\/(?:learn(?:\/[a-z0-9-]+)?|product\/[a-z0-9-]+)?\/?$/

async function serve(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }

  const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
  const appRoute = application.test(pathname)
  const file = appRoute ? resolve(root, 'index.html') : resolve(root, `.${pathname}`)
  const contentType = mime[extname(file)]
  if (!file.startsWith(`${root}${sep}`) || !contentType) {
    response.writeHead(404).end()
    return
  }

  const info = await stat(file).catch(() => undefined)
  if (!info?.isFile()) {
    response.writeHead(404).end()
    return
  }

  const publicImage = pathname.startsWith('/images/') && contentType.startsWith('image/')
  const cacheControl = pathname.startsWith('/assets/')
    ? 'public, max-age=31536000, immutable'
    : publicImage ? 'public, max-age=3600' : 'no-cache'
  const headers = {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Content-Type-Options': 'nosniff',
  }
  if (publicImage) {
    const etag = `W/"${info.size.toString(16)}-${Math.round(info.mtimeMs).toString(16)}"`
    headers.ETag = etag
    if (request.headers['if-none-match']?.split(',').some((tag) => tag.trim() === etag || tag.trim() === '*')) {
      response.writeHead(304, headers).end()
      return
    }
  }

  response.writeHead(200, { ...headers, 'Content-Length': info.size })
  if (request.method === 'HEAD') {
    response.end()
    return
  }
  createReadStream(file)
    .on('error', () => response.destroy())
    .pipe(response)
}

const handler = createLearningHandler()
const port = Number(process.env.PORT || 4173)
const host = process.env.HOST || '127.0.0.1'
createServer((request, response) => {
  void handler(request, response, () => {
    void serve(request, response).catch(() => response.writeHead(400).end())
  })
}).listen(port, host, () => console.log(`Третья форма · http://${host}:${port}`))
