import { createServer } from 'node:http'
import { appendFile, readFile } from 'node:fs/promises'
import { configModule } from './lib/firebase-config.mjs'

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
  '/admin.js':'text/javascript',
  '/contribute':'text/html; charset=utf-8',
  '/contribute.js':'text/javascript',
  '/fb.js':'text/javascript',
  '/portal.css':'text/css',
  '/data/poems.json':'application/json'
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
    if(req.method==='GET' && path==='/firebase-config.js') return send(200,configModule(),'text/javascript')
    if(req.method!=='GET' || !Object.hasOwn(assets,path)) return send(404)
    const file = path==='/' ? 'index.html' : path==='/admin' ? 'admin.html' : path==='/contribute' ? 'contribute.html' : path.slice(1)
    send(200,await readFile(new URL(file,import.meta.url)),assets[path])
  } catch { send(500) }
}).listen(port,'127.0.0.1',()=>console.log('Found Poems at http://127.0.0.1:'+port))
