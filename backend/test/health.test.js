import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { createServices } from '../src/services.js'

test('the API reaches the migrated database and Redis', async t => {
  const services = createServices()
  t.after(async () => {
    if (services.cache.isOpen) services.cache.destroy()
    await services.db.end()
  })
  // Fail quickly if the local Redis service was not started.
  const controller = setTimeout(() => {
    if (services.cache.isOpen) services.cache.destroy()
  }, 5000)
  try {
    await services.cache.connect()
  } finally {
    clearTimeout(controller)
  }
  const response = await request(createApp(services)).get('/api/health').expect(200)
  assert.deepEqual(response.body, { ok: true, postgres: 'ready', redis: 'ready' })
})

test('an unavailable dependency gives 503 without exposing connection details', async () => {
  const db = { query: async () => { throw new Error('private details') } }
  const cache = { ping: async () => 'PONG' }
  const response = await request(createApp({ db, cache })).get('/api/health').expect(503)
  assert.deepEqual(response.body, { ok: false, postgres: 'unavailable', redis: 'ready' })
})
