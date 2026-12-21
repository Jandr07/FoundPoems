import { createServer } from 'node:http'
import { appendFile, readFile, writeFile, rename } from 'node:fs/promises'

const assets = {
  '/':'text/html; charset=utf-8',
  '/index.html':'text/html; charset=utf-8',
  '/style.css':'text/css',
  '/app.js':'text/javascript',
  '/drawing.js':'text/javascript',
  '/collection.js':'text/javascript',
  '/assets/garamond.ttf':'font/ttf',
  '/assets/garamond-italic.ttf':'font/ttf',
  '/assets/tree.png':'image/png',
  '/assets/bud.svg':'image/svg+xml',
  '/admin':'text/html; charset=utf-8',
  '/admin.js':'text/javascript'
}
const dataFile = new URL('data/poems.json',import.meta.url)
const readPoems = async () => JSON.parse(await readFile(dataFile,'utf8'))
// Saves the source of truth, then regenerates collection.js so the public
// site (and opening index.html directly) keeps working unchanged.
async function savePoems(poems){
  const tmp = new URL('data/poems.json.tmp',import.meta.url)
  await writeFile(tmp,JSON.stringify(poems,null,2)+'\n')
  await rename(tmp,dataFile)
  const js = '// Generated from data/poems.json by the admin page. Edit poems at /admin.\nconst collection = '+JSON.stringify(poems,null,2)+'\n'
  await writeFile(new URL('collection.js',import.meta.url),js)
}
async function readJson(req,limit){
  let body=''
  for await(const chunk of req.setEncoding('utf8')){
    body+=chunk
    if(body.length>limit) throw 413
  }
  try { return JSON.parse(body) } catch { throw 400 }
}
const port = Number(process.env.PORT || 5173)
createServer(async (req, res) => {
  const send = (status, content = '', type='text/plain') => {
    res.writeHead(status,{'Content-Type':type,'X-Content-Type-Options':'nosniff'})
    res.end(content)
  }
  try {
    const path = req.url.split('?')[0]
    if(req.method === 'POST' && path === '/requests'){
      if(req.headers['content-type'] !== 'application/json') return send(415)
      let body=''
      for await(const chunk of req.setEncoding('utf8')){
        body+=chunk
        if(body.length>1024) return send(413)
      }
      let item
      try { item=JSON.parse(body) } catch { return send(400) }
      const {id,email}=item || {}
      if(typeof id !== 'string' || !/^\d{3}$/.test(id) || typeof email !== 'string' || email.length>254 || !/^[^\s@]+@[^\s@]+$/.test(email)) return send(400)
      await appendFile(new URL('requests.jsonl',import.meta.url),JSON.stringify({id,email,at:new Date()})+'\n',{mode:0o600})
      return send(201)
    }
    if(path.startsWith('/api/')){
      // Local editing only: JSON content type forces a CORS preflight, and
      // any Origin must be this server itself.
      const origin=req.headers.origin
      if(origin && origin!=='http://'+req.headers.host) return send(403)
      const json=(status,data)=>send(status,JSON.stringify(data),'application/json')
      if(req.method==='GET' && path==='/api/poems') return json(200,await readPoems())
      if(req.method==='POST' && path==='/api/poems'){
        if(req.headers['content-type']!=='application/json') return send(415)
        const {id,text,note}=await readJson(req,20000)
        if(typeof text!=='string' || !text.trim() || text.length>10000) return send(400)
        if(note!==undefined && (typeof note!=='string' || note.length>5000)) return send(400)
        const poems=await readPoems()
        const clean={text:text.replace(/\r\n/g,'\n').trim(),...(note?.trim()?{note:note.trim()}:{})}
        if(id===undefined){
          const next=Math.max(0,...poems.map(p=>+p.id))+1
          if(next>999) return send(400)
          const poem={id:String(next).padStart(3,'0'),...clean}
          poems.push(poem); await savePoems(poems); return json(201,poem)
        }
        const i=poems.findIndex(p=>p.id===id)
        if(i<0) return send(404)
        poems[i]={id,...clean}; await savePoems(poems); return json(200,poems[i])
      }
      const m=path.match(/^\/api\/poems\/(\d{3})$/)
      if(req.method==='DELETE' && m){
        const poems=await readPoems()
        if(!poems.some(p=>p.id===m[1])) return send(404)
        if(poems.length<=1) return send(400)
        await savePoems(poems.filter(p=>p.id!==m[1])); return send(204)
      }
      return send(404)
    }
    if(req.method!=='GET' || !Object.hasOwn(assets,path)) return send(404)
    const file = path==='/' ? 'index.html' : path==='/admin' ? 'admin.html' : path.slice(1)
    send(200,await readFile(new URL(file,import.meta.url)),assets[path])
  } catch(e) { send(typeof e==='number'?e:500) }
}).listen(port,'127.0.0.1',()=>console.log('Found Poems at http://127.0.0.1:'+port))
