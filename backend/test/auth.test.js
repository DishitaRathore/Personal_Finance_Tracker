import { describe, it, before, after } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'

import { createApp } from '../src/app.js'
import { createServices } from '../src/services.js'

describe('Authentication and authorization', {
  concurrency: false
}, () => {

  let app
  let services

  let adminToken
  let userToken
  let viewerToken

  before(async () => {
    const requiredPasswords = [
      'DEMO_ADMIN_PASSWORD',
      'DEMO_USER_PASSWORD',
      'DEMO_VIEWER_PASSWORD'
    ]

    for (const key of requiredPasswords) {
      assert.ok(process.env[key], 'Missing ' + key)
    }

    services = createServices()
    app = createApp(services)
  })

  after(async () => {
    if (services) {
      if (services.cache.isOpen) {
        services.cache.destroy()
      }

      await services.db.end()
    }
  })

  it('Rejects profile access without a token', async () => {
    const response = await request(app)
      .get('/api/me')

    assert.equal(response.status, 401)
    assert.equal(response.body.success, false)
  })

  it('Rejects an invalid token', async () => {
    const response = await request(app)
      .get('/api/me')
      .set('Authorization', 'Bearer invalid-token')

    assert.equal(response.status, 401)
  })

  it('Rejects an incorrect password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'user@finsight.test',
        password: 'IncorrectPassword123'
      })

    assert.equal(response.status, 401)
    assert.equal(response.body.success, false)
  })

  it('Allows administrator login', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@finsight.test',
        password: process.env.DEMO_ADMIN_PASSWORD
      })

    assert.equal(response.status, 200)
    assert.equal(response.body.user.role, 'admin')
    assert.ok(response.body.token)

    adminToken = response.body.token
  })

  it('Allows regular user login', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'user@finsight.test',
        password: process.env.DEMO_USER_PASSWORD
      })

    assert.equal(response.status, 200)
    assert.equal(response.body.user.role, 'user')
    assert.ok(response.body.token)

    userToken = response.body.token
  })

  it('Allows read-only user login', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'viewer@finsight.test',
        password: process.env.DEMO_VIEWER_PASSWORD
      })

    assert.equal(response.status, 200)
    assert.equal(response.body.user.role, 'read-only')
    assert.ok(response.body.token)

    viewerToken = response.body.token
  })

  it('Allows admin to retrieve users', async () => {
    const response = await request(app)
      .get('/api/users')
      .set('Authorization', 'Bearer ' + adminToken)

    assert.equal(response.status, 200)
    assert.ok(Array.isArray(response.body.users))
    assert.ok(response.body.users.length >= 3)

    for (const user of response.body.users) {
      assert.equal(user.password_hash, undefined)
    }
  })

  it('Prevents regular users from accessing admin data', async () => {
    const response = await request(app)
      .get('/api/users')
      .set('Authorization', 'Bearer ' + userToken)

    assert.equal(response.status, 403)
  })

  it('Prevents viewers from accessing admin data', async () => {
    const response = await request(app)
      .get('/api/users')
      .set('Authorization', 'Bearer ' + viewerToken)

    assert.equal(response.status, 403)
  })

  it('Returns the authenticated user profile', async () => {
    const response = await request(app)
      .get('/api/me')
      .set('Authorization', 'Bearer ' + userToken)

    assert.equal(response.status, 200)
    assert.equal(response.body.user.email, 'user@finsight.test')
    assert.equal(response.body.user.role, 'user')
    assert.equal(response.body.user.password_hash, undefined)
  })

  it('Rejects invalid login input', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'invalid-email',
        password: ''
      })

    assert.equal(response.status, 400)
  })

  it('Enforces authentication rate limiting', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'user@finsight.test',
        password: process.env.DEMO_USER_PASSWORD
      })

    assert.equal(response.status, 429)
  })

})