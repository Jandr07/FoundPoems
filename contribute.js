import { auth, signIn, signOut, onAuthStateChanged, db, collection, getDocs, query, where,
  doc, setDoc, deleteDoc, serverTimestamp, $, el, when } from './fb.js'

let user = null, mine = [], editing = null

const msg = t => { $('#msg').textContent = t; if (t) setTimeout(() => $('#msg').textContent = '', 4000) }
const show = id => ['signin', 'app'].forEach(s => $('#' + s).hidden = s !== id)

$('#in').onclick = () => signIn().catch(e => alert(e.message))
$('#out').onclick = () => signOut(auth)

onAuthStateChanged(auth, async u => {
  user = u
  $('#out').hidden = !u
  $('#who').textContent = u ? u.email : ''
  if (!u) return show('signin')
  show('app'); reset(); await load()
})

async function load() {
  const snap = await getDocs(query(collection(db, 'submissions'), where('authorId', '==', user.uid)))
  mine = snap.docs.map(d => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.createdAt?.seconds ?? 1e12) - (a.createdAt?.seconds ?? 1e12))
  render()
}

function reset() {
  editing = null
  $('#form').reset()
  $('#formTitle').textContent = 'Share a poem'
  $('#send').textContent = 'Send for review'
  $('#cancel').hidden = true
}

$('#cancel').onclick = reset

function edit(s) {
  editing = s
  $('#text').value = s.text; $('#note').value = s.note ?? ''; $('#name').value = s.authorName ?? ''
  $('#rights').checked = true; $('#forward').checked = !!s.forward
  $('#formTitle').textContent = 'Edit your poem'
  $('#send').textContent = 'Save changes'
  $('#cancel').hidden = false
  scrollTo({ top: 0, behavior: 'smooth' })
}

function render() {
  $('#mine').replaceChildren(...(mine.length ? mine.map(s => {
    const first = s.text.split('\n')[0]
    const card = el('div', { className: 'card' },
      el('div', { className: 'meta' }, when(s.createdAt) || 'Just now', el('span', { className: 'tag ' + s.status }, s.status === 'approved' ? 'published' : s.status)),
      el('blockquote', {}, first + (s.text.includes('\n') ? ' …' : '')))
    if (s.reviewNote) card.append(el('p', {}, el('i', {}, 'Editor: '), s.reviewNote))
    if (s.status === 'pending') {
      card.append(el('div', { className: 'row' },
        el('button', { onclick: () => edit(s) }, 'Edit'),
        el('button', { className: 'danger', onclick: () => withdraw(s) }, 'Withdraw')))
    }
    return card
  }) : [el('p', { className: 'empty' }, 'Nothing sent yet.')]))
}

async function withdraw(s) {
  if (!confirm('Withdraw this poem? It will be deleted.')) return
  try { await deleteDoc(doc(db, 'submissions', s.id)); if (editing?.id === s.id) reset(); await load() }
  catch (e) { msg('Could not withdraw: ' + e.code) }
}

$('#form').onsubmit = async e => {
  e.preventDefault()
  const send = $('#send'); send.disabled = true
  const data = {
    authorId: user.uid,
    authorEmail: user.email,
    authorName: $('#name').value.trim(),
    text: $('#text').value.replace(/\r\n/g, '\n').trim(),
    note: $('#note').value.trim(),
    rights: true,
    forward: $('#forward').checked,
    status: 'pending',
    createdAt: editing?.createdAt ?? serverTimestamp(),
    updatedAt: serverTimestamp()
  }
  try {
    const ref = editing ? doc(db, 'submissions', editing.id) : doc(collection(db, 'submissions'))
    await setDoc(ref, data)
    const wasEditing = !!editing
    reset(); await load(); msg(wasEditing ? 'Changes saved.' : 'Sent. Thank you.')
  } catch (err) { msg('Could not send: ' + err.code) }
  send.disabled = false
}
