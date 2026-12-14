import proxy from '../learning/[...path].mjs'

const offline = {
  session: { mode: 'demo', user: null, items: [] },
  'operations/public': { mode: 'off', entries: [] },
  'operations/privacy': { enabled: false, allowed: false },
  'operations/editor': { mode: 'off', role: null, documents: [] },
  'operations/invitations': { mode: 'off', signedIn: false, owner: false, invitations: [] },
}

export default function owner(req, res) {
  const endpoint = req.url?.split('?')[0]?.slice('/api/owner/'.length)
  if (!process.env.LEARNING_API_ORIGIN && req.method === 'GET' && Object.hasOwn(offline, endpoint)) {
    res.setHeader('Cache-Control', 'no-store')
    res.status(200).json(offline[endpoint])
    return
  }
  proxy(req, res)
}
