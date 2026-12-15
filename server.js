import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createGameEngine } from './server/gameEngine.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.join(__dirname, 'dist')
const port = Number(process.env.PORT || 3000)
const engine = createGameEngine()

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json; charset=utf-8',
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0]

  if (urlPath === '/api/game') {
    if (req.method !== 'POST') {
      res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify({ error: 'POST isteği gerekli.' }))
      return
    }

    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
    })
    req.on('end', () => {
      try {
        const body = raw ? JSON.parse(raw) : {}
        const result = engine.handleAction(body)
        res.writeHead(result.status, { 'Content-Type': 'application/json; charset=utf-8' })
        res.end(JSON.stringify(result.data))
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' })
        res.end(JSON.stringify({ error: 'Geçersiz JSON isteği.' }))
      }
    })
    return
  }

  let filePath = path.join(distDir, urlPath === '/' ? 'index.html' : urlPath)
  if (!filePath.startsWith(distDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(distDir, 'index.html')
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('dist bulunamadi. Once "npm run build" calistirin.')
    return
  }

  const ext = path.extname(filePath)
  res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' })
  fs.createReadStream(filePath).pipe(res)
})

server.listen(port, () => {
  console.log(`GORA BOM sunucusu http://127.0.0.1:${port} adresinde calisiyor`)
})
