import express from 'express'
import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'
import { createApp } from './app.js'
import { createServices } from './services.js'

const services = createServices()
services.cache.connect().catch(() => console.error('Could not start Redis client.'))
const app = createApp(services)
if (process.env.TRUST_PROXY_HOPS === '1') app.set('trust proxy', 1)
if (process.env.NODE_ENV === 'production' || process.env.SERVE_WEB === '1') {
  const dist = fileURLToPath(new URL('../../frontend/dist/', import.meta.url))
  if (!existsSync(dist + 'index.html')) throw Error('Run npm run build before starting')
  app.use(express.static(dist, { index: false }))
  app.get(['/', '/login', '/register', '/dashboard', '/transactions', '/admin'], (_req, res) => {
    res.set('Cache-Control', 'no-cache').sendFile(dist + 'index.html')
  })
}

const port = Number(process.env.PORT || 4000)
const server = app.listen(port, process.env.HOST || '127.0.0.1', () => console.log('API listening on port', port))

function shutdown() {
  server.close(async () => {
    if (services.cache.isOpen) services.cache.destroy()
    await services.db.end()
  })
}
process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
