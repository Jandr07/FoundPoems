// Optional: snapshot published poems into data/poems.json (the fallback used by
// /api/collection) and collection.js (used by the local preview). The live site
// does not need this to update.
import { writeFile } from 'node:fs/promises'
import { fetchPublished } from '../lib/published-poems.mjs'

const poems = await fetchPublished()
if (!poems.length) { console.error('No published poems found. Refusing to overwrite.'); process.exit(1) }
const root = new URL('../', import.meta.url)
await writeFile(new URL('data/poems.json', root), JSON.stringify(poems, null, 2) + '\n')
await writeFile(new URL('collection.js', root),
  '// Snapshot from scripts/publish.mjs. The live site serves /api/collection instead.\nconst collection = ' + JSON.stringify(poems, null, 2) + '\n')
console.log(`Wrote ${poems.length} poems.`)
