import { auth, signIn, signOut, onAuthStateChanged, db, collection, getDocs, doc, setDoc, updateDoc,
  deleteDoc, serverTimestamp, $, el, when } from './fb.js'

let poems = [], subs = [], reqs = [], maxId = 0, tab = 'poems', curPoem = null, curSub = null
const msg = t => { $('#msg').textContent = t; if (t) setTimeout(() => $('#msg').textContent = '', 3500) }
const show = id => ['signin', 'denied', 'editor'].forEach(s => $('#' + s).hidden = s !== id)
const first = t => t.split('\n')[0].slice(0, 40)
// maxId counts taken-down poems too, so an id is never handed out twice.
const nextId = () => String(maxId + 1).padStart(3, '0')
const time = d => d.createdAt?.seconds ?? 0

$('#in').onclick = () => signIn().catch(e => alert(e.message))
$('#out').onclick = () => signOut(auth)

onAuthStateChanged(auth, async user => {
  $('#out').hidden = !user
  $('#who').textContent = user ? user.email : ''
  if (!user) return show('signin')
  try { await load() } catch { $('#uid').textContent = user.uid; show('denied') }
})

async function load({ poem, sub } = {}) {
  const read = async name => (await getDocs(collection(db, name))).docs.map(d => ({ id: d.id, ...d.data() }))
  ;[poems, subs, reqs] = await Promise.all([read('poems'), read('submissions'), read('requests')])
  maxId = Math.max(0, ...poems.map(p => +p.id))
  poems = poems.filter(p => p.status !== 'removed').sort((a, b) => a.id.localeCompare(b.id))
  subs.sort((a, b) => time(b) - time(a))
  reqs.sort((a, b) => time(b) - time(a))
  curPoem = poems.find(p => p.id === poem) ?? (poem === null ? null : curPoem && poems.find(p => p.id === curPoem.id)) ?? poems[0] ?? null
  curSub = subs.find(s => s.id === (sub ?? curSub?.id)) ?? subs.find(s => s.status === 'pending') ?? subs[0] ?? null
  show('editor'); render()
}

// ---- tabs
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; render() })

function render() {
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab))
  for (const t of ['poems', 'subs', 'reqs']) $('#tab-' + t).hidden = t !== tab
  const pending = subs.filter(s => s.status === 'pending').length
  $('#subCount').textContent = pending; $('#subCount').hidden = !pending
  $('#reqCount').textContent = reqs.length; $('#reqCount').hidden = !reqs.length
  renderPoems(); renderSubs(); renderReqs()
}

// ---- poems
function renderPoems() {
  $('#import').hidden = poems.length > 0
  $('#list').replaceChildren(...poems.map(p => el('li', {}, el('button', {
    onclick: () => { curPoem = p; render() },
    ariaCurrent: String(p === curPoem)
  }, el('span', { className: 'meta' }, 'ID ' + p.id, p.status === 'published' ? '' : el('span', { className: 'tag' }, 'draft')), first(p.text)))))
  $('#text').value = curPoem?.text ?? ''
  $('#note').value = curPoem?.note ?? ''
  $('#published').checked = curPoem ? curPoem.status === 'published' : false
  $('#idLabel').textContent = curPoem ? '· ID ' + curPoem.id : '· new'
  $('#del').hidden = !curPoem
}

$('#new').onclick = () => { curPoem = null; render(); $('#text').focus() }

$('#form').onsubmit = async e => {
  e.preventDefault()
  const id = curPoem?.id ?? nextId()
  if (+id > 999) return msg('Out of IDs')
  try {
    await setDoc(doc(db, 'poems', id), {
      text: $('#text').value.replace(/\r\n/g, '\n').trim(), note: $('#note').value.trim(),
      status: $('#published').checked ? 'published' : 'draft', updatedAt: serverTimestamp(),
      ...(curPoem?.submissionId ? { submissionId: curPoem.submissionId } : {})
    })
    await load({ poem: id }); msg('Saved')
  } catch (err) { msg('Could not save: ' + err.code) }
}

$('#del').onclick = async () => {
  if (!confirm(`Take down poem ID ${curPoem.id}? Its link will stop working and the text is erased. The ID is never reused.`)) return
  try {
    // Keep a blank placeholder so the id can never be reassigned to a different poem.
    await setDoc(doc(db, 'poems', curPoem.id), { text: '', note: '', status: 'removed', removedAt: serverTimestamp(), updatedAt: serverTimestamp() })
    curPoem = null; await load({ poem: undefined })
  } catch (err) { msg('Could not take down: ' + err.code) }
}

$('#import').onclick = async () => {
  const seed = await (await fetch('/data/poems.json')).json()
  for (const p of seed) await setDoc(doc(db, 'poems', p.id), { text: p.text, note: p.note ?? '', status: 'published', updatedAt: serverTimestamp() })
  await load()
}

// ---- submissions
function renderSubs() {
  $('#subList').replaceChildren(...(subs.length ? subs.map(s => el('li', {}, el('button', {
    onclick: () => { curSub = s; render() }, ariaCurrent: String(s === curSub)
  }, el('span', { className: 'meta' }, when(s.createdAt), el('span', { className: 'tag ' + s.status }, s.status)), first(s.text)))) : [el('li', { className: 'empty' }, 'No submissions yet.')]))

  const v = $('#subView')
  if (!curSub) return v.replaceChildren()
  const s = curSub, open = s.status === 'pending'
  const text = el('textarea', { className: 'poem-field', value: s.text, disabled: !open })
  const review = el('textarea', { className: 'note-field', value: s.reviewNote ?? '', disabled: !open, placeholder: 'Optional message the poet will see' })
  v.replaceChildren(
    el('p', { className: 'meta' }, `${s.authorName || 'No name given'} · ${s.authorEmail} · ${when(s.createdAt)}` + (s.forward ? ' · OK to forward requests' : '')),
    el('label', {}, 'Poem' + (open ? ' (you can fix line breaks before publishing)' : '')), text,
    ...(s.note ? [el('label', {}, 'Behind the poem'), el('p', { style: 'white-space:pre-wrap' }, s.note)] : []),
    ...(open ? [el('label', {}, 'Note to the poet'), review,
      el('div', { className: 'row' },
        el('button', { className: 'solid', onclick: () => approve(s, text.value) }, 'Publish'),
        el('button', { onclick: () => reject(s, review.value) }, 'Decline'),
        el('span', { role: 'status', id: 'subMsg' }))]
      : [el('p', { className: 'fine' }, s.status === 'approved' ? `Published with ID ${s.poemId}.` : 'Declined.'),
         el('div', { className: 'row' }, el('button', { className: 'danger', onclick: () => removeSub(s) }, 'Delete record'))]))
}

async function approve(s, text) {
  if (!text.trim()) return
  const id = nextId()
  try {
    await setDoc(doc(db, 'poems', id), {
      text: text.replace(/\r\n/g, '\n').trim(), note: s.note ?? '', status: 'published',
      submissionId: s.id, updatedAt: serverTimestamp()
    })
    await updateDoc(doc(db, 'submissions', s.id), { status: 'approved', poemId: id, reviewedAt: serverTimestamp() })
    tab = 'subs'; await load({ sub: s.id })
  } catch (err) { alert('Could not publish: ' + err.code) }
}

async function reject(s, note) {
  try {
    await updateDoc(doc(db, 'submissions', s.id), { status: 'rejected', reviewNote: note.trim(), reviewedAt: serverTimestamp() })
    await load({ sub: s.id })
  } catch (err) { alert('Could not decline: ' + err.code) }
}

async function removeSub(s) {
  if (!confirm('Delete this record? Published poems are not affected.')) return
  await deleteDoc(doc(db, 'submissions', s.id)); curSub = null; await load()
}

// ---- requests
function renderReqs() {
  $('#reqList').replaceChildren(...(reqs.length ? reqs.map(r => {
    const poem = poems.find(p => p.id === r.poemId)
    const author = poem?.submissionId && subs.find(s => s.id === poem.submissionId)
    return el('div', { className: 'card' },
      el('div', { className: 'meta' }, `${when(r.createdAt)} · ID ${r.poemId}`),
      el('p', {}, poem ? first(poem.text) + '…' : '(poem removed)'),
      el('p', {}, 'Reader: ', el('a', { href: 'mailto:' + encodeURIComponent(r.email).replace('%40', '@') }, r.email)),
      author
        ? el('p', { className: 'fine' }, `Poet: ${author.authorName || 'unnamed'} · ${author.authorEmail} · ${author.forward ? 'agreed to forwarding' : 'did NOT agree to forwarding'}`)
        : el('p', { className: 'fine' }, 'Your own poem.'),
      el('div', { className: 'row' }, el('button', { onclick: async () => { await deleteDoc(doc(db, 'requests', r.id)); await load() } }, 'Mark done')))
  }) : [el('p', { className: 'empty' }, 'No requests.')]))
}
