// Firebase web config comes from environment variables, not from git.
// (Locally: .env via `node --env-file=.env`. On Vercel: Project Settings → Environment Variables.)
export function firebaseConfig() {
  const e = process.env
  const config = {
    apiKey: e.FIREBASE_API_KEY,
    authDomain: e.FIREBASE_AUTH_DOMAIN,
    projectId: e.FIREBASE_PROJECT_ID,
    storageBucket: e.FIREBASE_STORAGE_BUCKET,
    messagingSenderId: e.FIREBASE_MESSAGING_SENDER_ID,
    appId: e.FIREBASE_APP_ID
  }
  const missing = Object.entries(config).filter(([, v]) => !v).map(([k]) => k)
  if (missing.length) throw new Error('Missing Firebase env vars for: ' + missing.join(', '))
  return config
}

// Served to the browser as /firebase-config.js (the admin page imports it).
export const configModule = () => 'export const firebaseConfig = ' + JSON.stringify(firebaseConfig()) + '\n'
