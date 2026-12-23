import { before, after, test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import pg from 'pg'
import request from 'supertest'
import { createClient } from 'redis'
import { createApp } from '../src/app.js'
import { generateToken } from '../src/utils/jwt.js'

// Only generated hexadecimal identifiers are interpolated into schema DDL.
// No public schema fallback. The admin service can open its own transactions.
const schema = 'finance_test_' + randomBytes(12).toString('hex')
const db = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  options: '-c search_path=' + schema
})
const redis = createClient({ url: process.env.REDIS_URL, socket: { reconnectStrategy: false } })
redis.on('error', err => console.error('Test Redis error', err.code))
const keys = new Set()
const cache = {
  get isReady() { return redis.isReady },
  get: key => redis.get(schema + ':' + key),
  set(key, value, options) {
    const name = schema + ':' + key
    keys.add(name)
    return redis.set(name, value, options)
  }
}
const app = createApp({ db, cache })
let created = false
let expense
const tx = '/transactions'
const month = '/analytics?period=month&year=2024&month=2'
const api = (user, method, path, server = app) =>
  request(server)[method]('/api' + path).set('Authorization', 'Bearer ' + generateToken(user))
async function account(role = 'user') {
  const email = randomBytes(10).toString('hex') + '@example.test'
  const result = await db.query(
    "INSERT INTO users(email,password_hash,role) VALUES($1,'unused',$2) RETURNING id,role",
    [email, role])
  return result.rows[0]
}

before(async () => {
  await db.query('CREATE SCHEMA ' + schema)
  created = true
  assert.equal((await db.query('SELECT current_schema() AS name')).rows[0].name, schema)
  const dir = new URL('../sql/', import.meta.url)
  for (const file of (await readdir(dir)).sort()) {
    if (/^\d+.*\.sql$/.test(file)) await db.query(await readFile(new URL(file, dir), 'utf8'))
  }
  await redis.connect()
  const { rows } = await db.query("SELECT id FROM categories WHERE name='Food'")
  expense = { kind:'expense', categoryId:rows[0].id, occurredOn:'2024-02-29',
    amountPaise:35000, note:"Chef's special" }
})

after(async () => {
  try {
    if (created) await db.query('DROP SCHEMA ' + schema + ' CASCADE')
    if (redis.isReady && keys.size) await redis.del([...keys])
  } finally {
    if (redis.isOpen) redis.destroy()
    await db.end()
  }
})

async function add(user, data = expense) {
  const result = await api(user,'post',tx).send(data).expect(201)
  return result.body.transaction.id
}

test('CRUD preserves exact paise and deleted transactions disappear', async () => {
  const u = await account()
  const path = tx + '/' + await add(u)
  const first = await api(u,'get',path).expect(200)
  assert.equal(first.body.transaction.amountPaise,'35000')
  await api(u,'put',path).send({ ...expense, amountPaise:1 }).expect(200)
  assert.equal((await api(u,'get',path)).body.transaction.amountPaise,'1')
  await api(u,'delete',path).expect(204)
  await api(u,'get',path).expect(404)
})

test('filters, pagination and literal apostrophes preserve result boundaries', async () => {
  const u = await account()
  await add(u)
  await add(u, { ...expense, occurredOn:'2024-02-28' })
  await add(u, { ...expense, kind:'income' })
  const result = await api(u,'get',tx).query({ q:"Chef's", kind:'expense',
    categoryId:expense.categoryId, from:'2024-02-28', to:'2024-02-29', pageSize:1, page:2 }).expect(200)
  assert.equal(result.body.pagination.total,2)
  assert.equal(result.body.transactions.length,1)
  assert.equal(result.body.transactions[0].occurredOn,'2024-02-28')
  const empty = await api(u,'get',tx).query({ q:"' OR '1'='1" }).expect(200)
  assert.equal(empty.body.pagination.total,0)
})

test('invalid amounts, dates, owner fields and inverted ranges are rejected', async () => {
  const u = await account()
  for (const change of [{ amountPaise:0 },{ amountPaise:1.2 },{ amountPaise:-1 },
    { occurredOn:'2024-02-30' },{ userId:u.id },{ note:'a'.repeat(241) }]) {
    await api(u,'post',tx).send({ ...expense,...change }).expect(400)
  }
  await api(u,'get',tx).query({ from:'2024-03-01',to:'2024-02-29' }).expect(400)
  await api(u,'get',month + '&extra=1').expect(400)
  assert.equal((await api(u,'get',tx)).body.pagination.total,0)
})

test('another user cannot read, edit, delete or select an account', async () => {
  const owner = await account()
  const other = await account()
  const path = tx + '/' + await add(owner)
  await api(other,'get',path).expect(404)
  await api(other,'put',path).send(expense).expect(404)
  await api(other,'delete',path).expect(404)
  for (const url of [tx,month]) await api(other,'get',url).query({ userId:owner.id }).expect(403)
  assert.equal((await api(other,'get',tx)).body.transactions.length,0)
  await api(owner,'get',path).expect(200)
  await api(other,'get','/users').expect(403)
})

test('read-only users can view their own records but cannot write', async () => {
  const admin = await account('admin')
  const viewer = await account('read-only')
  const result = await api(admin,'post',tx).query({ userId:viewer.id }).send(expense).expect(201)
  const path = tx + '/' + result.body.transaction.id
  await api(viewer,'get',path).expect(200)
  await api(viewer,'post',tx).send(expense).expect(403)
  await api(viewer,'put',path).send(expense).expect(403)
  await api(viewer,'delete',path).expect(403)
  const read = await api(viewer,'get',month).expect(200)
  assert.equal(read.body.analytics.summary.totalExpenses,35000)
  const managed = await api(admin,'get',month).query({ userId:viewer.id }).expect(200)
  assert.deepEqual(managed.body.analytics,read.body.analytics)
  assert.equal((await api(admin,'get',month)).body.analytics.summary.totalExpenses,0)
})

test('admin creation, role updates and deactivation invalidate stale credentials', async () => {
  const admin = await account('admin')
  const data = { email:'member@example.test', password:'Test9' + randomBytes(16).toString('hex') }
  const result = await api(admin,'post','/users').send(data).expect(201)
  const member = result.body.user
  const path = '/users/' + member.id
  await api(admin,'post','/users').send(data).expect(409)
  await api(admin,'patch','/users/' + admin.id).send({ active:false }).expect(403)
  await api(member,'get','/me').expect(200)
  await api(admin,'patch',path).send({ role:'read-only' }).expect(200)
  await api(member,'get','/me').expect(401)
  const updated = (await api(admin,'get',path).expect(200)).body.user
  assert.equal(updated.role,'read-only')
  await api(updated,'get','/me').expect(200)
  await api(admin,'patch',path).send({ active:false }).expect(200)
  await api(updated,'get','/me').expect(401)
})

test('income, savings and leap day totals respect month and year boundaries', async () => {
  const u = await account()
  await add(u, { ...expense, kind:'income',amountPaise:100000 })
  await add(u)
  await add(u, { ...expense, occurredOn:'2024-03-01' })
  await add(u, { ...expense, occurredOn:'2023-12-31' })
  const { analytics:a } = (await api(u,'get',month).expect(200)).body
  assert.equal(a.summary.netSavings,65000)
  assert.equal(a.summary.savingsRate,65)
  assert.equal(a.dailyTrends.length,29)
  assert.equal(a.dailyTrends[28].expenses,35000)
  assert.equal(a.categoryBreakdown[0].percentage,100)
  const year = (await api(u,'get','/analytics?period=year&year=2024').expect(200)).body.analytics
  assert.equal(year.summary.totalExpenses,70000)
  assert.equal(year.monthlyTrends.length,12)
})

async function checkTTL(seconds, action) {
  const previous = new Set(keys)
  await action()
  const added = [...keys].filter(key => !previous.has(key))
  assert.equal(added.length,1)
  const ttl = await redis.ttl(added[0])
  assert.ok(ttl > seconds - 10 && ttl <= seconds)
}

test('categories are cached for an hour', async () => {
  const u = await account()
  const read = () => api(u,'get','/categories').expect(200)
  await checkTTL(3600, () => read().expect('X-Cache','MISS'))
  await read().expect('X-Cache','HIT')
})

test('15 minute analytics cache refreshes after create, update and delete', async () => {
  const u = await account()
  const read = async (state, total) => {
    const res = await api(u,'get',month).expect(200).expect('X-Cache',state)
    assert.equal(res.body.analytics.summary.totalExpenses,total)
    assert.equal(res.body.analytics.summary.savingsRate,null)
  }
  await checkTTL(900, () => read('MISS',0))
  await read('HIT',0)
  const path = tx + '/' + await add(u)
  await read('MISS',35000)
  await read('HIT',35000)
  await api(u,'put',path).send({ ...expense, amountPaise:100 }).expect(200)
  await read('MISS',100)
  await api(u,'delete',path).expect(204)
  await read('MISS',0)
})

test('analytics still returns correct totals when Redis is offline', async () => {
  const u = await account()
  await add(u)
  const offline = createApp({ db,cache:{ isReady:false } })
  const result = await api(u,'get',month,offline).expect(200).expect('X-Cache','BYPASS')
  assert.equal(result.body.analytics.summary.totalExpenses,35000)
})

for (const [endpoint, limit] of [[tx,100],[month,50]]) {
  test(endpoint + ' enforces its per-account rate limit', async () => {
    const u = await account()
    for (let i = 0; i < limit; i++) await api(u,'get',endpoint).expect(200)
    await api(u,'get',endpoint).expect(429)
    await api(await account(),'get',endpoint).expect(200)
  })
}
