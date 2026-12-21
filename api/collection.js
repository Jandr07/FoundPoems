// Serves /collection.js (see vercel.json rewrite) built live from Firestore, so
// edits in /admin appear on the site without a redeploy. Cached at the edge for
// a minute. If Firestore is unreachable or empty, the last snapshot in
// data/poems.json (kept in git) is served instead.
import { readFileSync } from 'node:fs'
import { fetchPublished } from '../lib/published-poems.mjs'

export default async function handler(req, res) {
  let poems, live = false
  try {
    const fresh = await fetchPublished()
    if (fresh.length) { poems = fresh; live = true }
  } catch (err) { console.error('collection fallback:', err.message) }
  poems ??= JSON.parse(readFileSync(new URL('../data/poems.json', import.meta.url), 'utf8'))

  res.setHeader('Content-Type', 'text/javascript; charset=utf-8')
  res.setHeader('Cache-Control', live
    ? 'public, s-maxage=60, stale-while-revalidate=600'
    : 'public, s-maxage=10')
  res.status(200).send('const collection = ' + JSON.stringify(poems) + '\n')
}
