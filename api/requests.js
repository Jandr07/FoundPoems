// Receives "Who wrote this?" requests (POST /requests, see vercel.json rewrite)
// and stores them in the private Firestore `requests` collection. Only the owner
// can read them (firestore.rules); anyone may create one with a valid shape.
import { firebaseConfig } from '../lib/firebase-config.mjs'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()
  if (!/^application\/json/.test(req.headers['content-type'] || '')) return res.status(415).end()
  const origin = req.headers.origin
  if (origin) {
    let host
    try { host = new URL(origin).host } catch { return res.status(403).end() }
    if (host !== req.headers.host) return res.status(403).end()
  }

  const { id, email } = req.body || {}
  if (typeof id !== 'string' || !/^\d{3}$/.test(id)) return res.status(400).end()
  if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(email)) return res.status(400).end()

  try {
    const { projectId } = firebaseConfig()
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: {
        poemId: { stringValue: id },
        email: { stringValue: email },
        createdAt: { timestampValue: new Date().toISOString() }
      } })
    })
    if (!r.ok) console.error('requests write failed', r.status, await r.text())
    return res.status(r.ok ? 201 : 502).end()
  } catch (err) {
    console.error(err.message)
    return res.status(500).end()
  }
}
