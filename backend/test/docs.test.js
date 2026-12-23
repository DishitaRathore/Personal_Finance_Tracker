import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../src/app.js'

const app = createApp({})
test('Swagger UI and its local assets load without authentication', async () => {
  await request(app).get('/api/docs/').expect(200).expect(/swagger-ui-bundle/)
  await request(app).get('/api/docs/swagger-ui-init.js').expect(200).expect(/openapi.json/)
  await request(app).get('/api/docs/swagger-ui.css').expect(200)
})

test('OpenAPI describes bearer auth and keeps protected routes private', async () => {
  const { body } = await request(app).get('/api/openapi.json').expect(200)
  assert.equal(body.components.securitySchemes.bearerAuth.scheme, 'bearer')
  assert.deepEqual(body.security, [{ bearerAuth: [] }])
  assert.deepEqual(body.paths['/auth/login'].post.security, [])
  for (const [path, methods] of Object.entries(body.paths)) {
    for (const [method, operation] of Object.entries(methods)) {
      if (operation.security?.length === 0) continue
      assert.ok(operation.responses[401])
      await request(app)[method]('/api' + path.replace('{id}', '1')).expect(401)
    }
  }
})
