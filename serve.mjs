import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'

const routes = new Map(Object.entries(JSON.parse(await readFile(new URL('routes.json', import.meta.url)))))
const mime = {'.json':'application/json','.css':'text/css','.js':'text/javascript','.webmanifest':'application/manifest+json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.html':'text/html'}
const host = '127.0.0.1:4173'
const server = createServer(async (req, res) => {
  try {
    if (req.headers.host !== host || !['GET','HEAD'].includes(req.method)) throw Error()
    const path = new URL(req.url, 'http://' + host).pathname
    const file = routes.get(path)
    if (!file || !mime[extname(file)]) throw Error()
    const data = await readFile(new URL('dist/' + file, import.meta.url))
    res.writeHead(200, {'Content-Type':mime[extname(file)],'Content-Length':data.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
    res.end(req.method === 'HEAD' ? undefined : data)
  } catch {
    res.writeHead(404)
    res.end('Not found')
  }
})
server.on('error', err => {
  console.error(err.code === 'EADDRINUSE' ? 'Port 4173 is in use. Close the other server first.' : err.message)
  process.exitCode = 1
})
server.listen(4173, '127.0.0.1', () => console.log('Open http://' + host + '/ in your browser. Press Ctrl+C to stop.'))
