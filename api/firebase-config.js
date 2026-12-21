// Serves /firebase-config.js (see vercel.json rewrite) from environment variables.
import { configModule } from '../lib/firebase-config.mjs'

export default function handler(req, res) {
  try {
    res.setHeader('Content-Type', 'text/javascript; charset=utf-8')
    res.setHeader('Cache-Control', 'public, s-maxage=300')
    res.status(200).send(configModule())
  } catch (err) {
    console.error(err.message)
    res.status(500).send('// Firebase environment variables are not set.\n')
  }
}
