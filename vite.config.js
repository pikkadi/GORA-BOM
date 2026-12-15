import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { createGameEngine } from './server/gameEngine.js'

function localGameApiPlugin() {
  const engine = createGameEngine()

  const attachMiddleware = (middlewares) => {
    middlewares.use('/api/game', (req, res) => {
      if (req.method !== 'POST') {
        res.statusCode = 405
        res.setHeader('Content-Type', 'application/json')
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
          res.statusCode = result.status
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(result.data))
        } catch {
          res.statusCode = 400
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Geçersiz JSON isteği.' }))
        }
      })
    })
  }

  return {
    name: 'local-game-api',
    configureServer(server) {
      attachMiddleware(server.middlewares)
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localGameApiPlugin()],
  server: {
    host: true,
    allowedHosts: true,
  },
  preview: {
    host: true,
    allowedHosts: true,
  },
})
