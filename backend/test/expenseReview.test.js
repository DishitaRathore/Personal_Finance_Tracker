import test from 'node:test'
import assert from 'node:assert/strict'
import { createServices } from '../src/services.js'
import { getAnalytics } from '../src/services/analyticsService.js'

test('expense review uses prior months, same account and category, and at least eight expenses', async t => {
  const { db } = createServices()
  const client = await db.connect()
  t.after(async () => {
    await client.query('ROLLBACK')
    client.release()
    await db.end()
  })
  await client.query('BEGIN')
  const { rows: [owner, other] } = await client.query(`
    INSERT INTO users(email,password_hash)
    SELECT gen_random_uuid()::text || '@example.test','unused'
    FROM generate_series(1,2) RETURNING id`)
  async function add(id, date, amounts, category = 'Food', kind = 'expense') {
    await client.query(`
      INSERT INTO transactions(user_id, occurred_on, amount_paise, category_id, kind)
      SELECT $1, $2, amount, c.id, $5 FROM unnest($3::bigint[]) amount
      CROSS JOIN categories c WHERE c.name=$4`, [id, date, amounts, category, kind])
  }
  const read = async (period = 'month') =>
    (await getAnalytics(client,owner.id,{period,year:2026,month:9})).review
  await add(owner.id,'2026-03-01',[100,100,100,100,200,200,200])
  await add(owner.id,'2026-02-28',[900])
  await add(owner.id,'2026-08-31',[900],'Transport')
  await add(owner.id,'2026-08-31',[900],'Food','income')
  await add(other.id,'2026-08-31',[900])
  await add(other.id,'2026-09-01',[9999])
  await add(owner.id,'2026-09-01',[350,351])
  await add(owner.id,'2026-10-01',[9999])
  assert.deepEqual(await read(), {total:2,checked:0,flagged:0,items:[]})
  await add(owner.id,'2026-08-31',[200])
  const result = await read()
  assert.equal(result.checked,2)
  assert.equal(result.flagged,1)
  assert.equal(result.items[0].threshold,350)
  assert.equal(result.items[0].amount,351)
  assert.ok((await read('year')).items.some(row => row.id === result.items[0].id))
})
