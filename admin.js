import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js'
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged }
  from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js'
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, serverTimestamp }
  from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js'
import { firebaseConfig } from './firebase-config.js'

const $ = s => document.querySelector(s)
const app = initializeApp(firebaseConfig), auth = getAuth(app), db = getFirestore(app)
let poems = [], current = null

const msg = t => { $('#msg').textContent = t; setTimeout(() => $('#msg').textContent = '', 3000) }
const show = name => ['signin', 'denied', 'editor'].forEach(id => $('#' + id).hidden = id !== name)

$('#in').onclick = () => signInWithPopup(auth, new GoogleAuthProvider()).catch(e => alert(e.message))
$('#out').onclick = () => signOut(auth)

onAuthStateChanged(auth, async user => {
  $('#out').hidden = !user
  $('#who').textContent = user ? user.email : ''
  if (!user) return show('signin')
  try { await load() } catch (e) {
    // Rules reject reading drafts unless you are the owner.
    $('#uid').textContent = user.uid; show('denied')
  }
})

async function load(select) {
  const snap = await getDocs(collection(db, 'poems'))
  poems = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.id.localeCompare(b.id))
  current = poems.find(p => p.id === select) || poems[0] || null
  show('editor'); render()
}

function render() {
  $('#import').hidden = poems.length > 0
  $('#list').replaceChildren(...poems.map(p => {
    const li = document.createElement('li'), b = document.createElement('button')
    b.textContent = `${p.id}${p.status === 'published' ? '' : ' (draft)'} · ${p.text.split('\n')[0].slice(0, 24)}`
    if (p === current) b.setAttribute('aria-current', 'true')
    b.onclick = () => { current = p; render() }
    li.append(b); return li
  }))
  $('#text').value = current?.text ?? ''
  $('#note').value = current?.note ?? ''
  $('#published').checked = current ? current.status === 'published' : false
  $('#idLabel').textContent = current ? '#' + current.id : '(new)'
  $('#del').hidden = !current
}

$('#new').onclick = () => { current = null; render(); $('#text').focus() }

$('#form').onsubmit = async e => {
  e.preventDefault()
  const text = $('#text').value.replace(/\r\n/g, '\n').trim(), note = $('#note').value.trim()
  const id = current?.id ?? String(Math.max(0, ...poems.map(p => +p.id)) + 1).padStart(3, '0')
  if (+id > 999) return msg('Out of IDs')
  try {
    await setDoc(doc(db, 'poems', id), {
      text, note, status: $('#published').checked ? 'published' : 'draft', updatedAt: serverTimestamp()
    })
    await load(id); msg('Saved')
  } catch (err) { msg('Could not save: ' + err.code) }
}

$('#del').onclick = async () => {
  if (!confirm(`Delete poem ${current.id}? Its link will stop working once you publish.`)) return
  try { await deleteDoc(doc(db, 'poems', current.id)); await load() }
  catch (err) { msg('Could not delete: ' + err.code) }
}

$('#import').onclick = async () => {
  const seed = await (await fetch('/data/poems.json')).json()
  for (const p of seed)
    await setDoc(doc(db, 'poems', p.id), { text: p.text, note: p.note ?? '', status: 'published', updatedAt: serverTimestamp() })
  await load(); msg('Imported')
}
