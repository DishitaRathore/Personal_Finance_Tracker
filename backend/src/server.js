import { createApp } from './app.js'
import { createServices } from './services.js'

const services = createServices()
services.cache.connect().catch(() => console.error('Could not start Redis client.'))
const app = createApp(services)
const port = Number(process.env.PORT || 4000)
const server = app.listen(port, '127.0.0.1', () => console.log('API listening on port', port))

function shutdown() {
  server.close(async () => {
    if (services.cache.isOpen) services.cache.destroy()
    await services.db.end()
  })
}
process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
