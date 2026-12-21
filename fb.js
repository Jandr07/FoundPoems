// One place that initializes Firebase for the browser pages (/admin, /contribute).
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js'
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js'
import { getFirestore } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js'
import { firebaseConfig } from './firebase-config.js'

const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
export const signIn = () => signInWithPopup(auth, new GoogleAuthProvider())
export { signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js'
export { collection, getDocs, query, where, doc, setDoc, updateDoc, deleteDoc, serverTimestamp }
  from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js'

// Tiny DOM helper. Always text nodes, never innerHTML, so poem text can't inject markup.
export const $ = s => document.querySelector(s)
export const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props)
  e.append(...kids)
  return e
}
export const when = ts => ts?.toDate ? ts.toDate().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : ''
