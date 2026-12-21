// Reads published poems from Firestore over its public REST API (the security
// rules allow reading only status == "published", so no credentials are used).
import { firebaseConfig } from './firebase-config.mjs'

export async function fetchPublished() {
  const res = await fetch(
    `https://firestore.googleapis.com/v1/projects/${firebaseConfig().projectId}/databases/(default)/documents:runQuery`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ structuredQuery: {
        from: [{ collectionId: 'poems' }],
        where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'published' } } }
      } })
    })
  if (!res.ok) throw new Error('Firestore ' + res.status)
  return (await res.json())
    .filter(r => r.document)
    .map(({ document: d }) => ({
      id: d.name.split('/').pop(),
      text: d.fields.text?.stringValue ?? '',
      ...(d.fields.note?.stringValue ? { note: d.fields.note.stringValue } : {})
    }))
    .filter(p => /^\d{3}$/.test(p.id) && p.text.trim())
    .sort((a, b) => a.id.localeCompare(b.id))
}
