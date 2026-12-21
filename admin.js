const $ = s => document.querySelector(s)
let poems = [], current = null
const msg = t => { $('#msg').textContent = t; setTimeout(() => $('#msg').textContent = '', 3000) }
const api = (path, method = 'GET', body) => fetch(path, {
  method, headers: body ? {'Content-Type': 'application/json'} : {}, body: body && JSON.stringify(body)
})
async function load(select) {
  poems = await (await api('/api/poems')).json()
  current = poems.find(p => p.id === select) || poems[0] || null
  render()
}
function render() {
  $('#list').replaceChildren(...poems.map(p => {
    const li = document.createElement('li'), b = document.createElement('button')
    b.textContent = p.id + ' · ' + p.text.split('\n')[0].slice(0, 28)
    if (p === current) b.setAttribute('aria-current', 'true')
    b.onclick = () => { current = p; render() }
    li.append(b); return li
  }))
  $('#text').value = current?.text ?? ''
  $('#note').value = current?.note ?? ''
  $('#idLabel').textContent = current ? '#' + current.id : '(new)'
  $('#del').hidden = !current
}
$('#new').onclick = () => { current = null; render(); $('#text').focus() }
$('#form').onsubmit = async e => {
  e.preventDefault()
  const r = await api('/api/poems', 'POST', {id: current?.id, text: $('#text').value, note: $('#note').value})
  if (!r.ok) return msg('Could not save (' + r.status + ')')
  const saved = await r.json(); await load(saved.id); msg('Saved')
}
$('#del').onclick = async () => {
  if (!confirm('Delete poem ' + current.id + '? Its link will stop working.')) return
  const r = await api('/api/poems/' + current.id, 'DELETE')
  if (!r.ok) return msg('Could not delete (' + r.status + ')')
  await load()
}
load()
