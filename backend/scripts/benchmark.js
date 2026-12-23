import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { createServices } from '../src/services.js'
import { generateToken } from '../src/utils/jwt.js'

if (process.env.NODE_ENV === 'production') throw Error('Use a local demo database')
const { db, cache } = createServices()
const prefix = 'benchmark:' + randomUUID() + ':'
const keys = new Set()
const app = createApp({ db, cache: {
  get isReady() { return cache.isReady },
  get: key => cache.get(prefix + key),
  set(key, value, options) {
    keys.add(prefix + key)
    return cache.set(prefix + key, value, options)
  }
} })
const clear = async () => {
  if (keys.size && cache.isReady) await cache.del([...keys])
}
function stats(samples) {
  const sorted = [...samples].sort((a,b) => a-b)
  const n = sorted.length
  const mean = sorted.reduce((a,b) => a+b,0) / n
  return { mean, median: (sorted[n/2-1]+sorted[n/2])/2, p95: sorted[Math.ceil(n*.95)-1] }
}

try {
  await cache.connect()
  const { rows: [viewer] } = await db.query(
    "SELECT id,role FROM users WHERE email='viewer@finsight.test' AND active")
  assert.ok(viewer, 'Run npm run db:seed first')
  const token = generateToken(viewer)
  const samples = { MISS: [], HIT: [] }
  let baseline
  for (let pair = 0; pair < 22; pair++) {
    await clear()
    for (const state of ['MISS','HIT']) {
      const start = performance.now()
      const res = await request(app).get('/api/analytics?period=year&year=2026')
        .set('Authorization','Bearer ' + token)
      const ms = performance.now() - start
      assert.equal(res.status,200)
      assert.equal(res.headers['x-cache'],state)
      baseline ??= res.body.analytics
      assert.ok(baseline.summary.transactionCount > 0, 'Run npm run db:seed-transactions')
      assert.deepEqual(res.body.analytics,baseline)
      if (pair >= 2) samples[state].push(ms)
    }
  }
  const miss = stats(samples.MISS)
  const hit = stats(samples.HIT)
  const row = (name,s) => '| ' + name + ' | ' +
    [s.mean,s.median,s.p95].map(v => v.toFixed(2)).join(' | ') + ' |'
  const report = [
    '# Redis analytics benchmark', '',
    'Node ' + process.version + ' on ' + process.platform + ' ' + process.arch +
      '. The 2026 viewer account held ' + baseline.summary.transactionCount + ' transactions.',
    '', '| Cache state | Mean ms | Median ms | P95 ms |','|---|---:|---:|---:|',
    row('MISS',miss),row('HIT',hit),'',
    'Mean latency reduction with a hit was ' + ((1-hit.mean/miss.mean)*100).toFixed(1) + '%.',
    '', 'Run `npm run benchmark` from the repository root after seeding. Each pair clears only this run’s private Redis keys, then requests the same yearly analytics twice. The first two pairs warm up the app. The next 20 pairs give 20 misses and 20 hits, a 50% hit ratio by design. This says nothing about the hit rate of real users.',
    '', 'Timing includes local Supertest HTTP overhead, JWT verification, PostgreSQL checks and JSON parsing. A miss includes cache population. P95 uses nearest rank. The script checks every response for matching data and cache status. Results depend on hardware and concurrent load.',
    '', 'The finance integration test separately verifies that creating, editing and deleting transactions invalidate cached analytics.',
    '', '## Raw samples in milliseconds', '',
    ...Object.entries(samples).map(([key,values]) => key + ' — ' + values.map(v=>v.toFixed(3)).join(', ') + '\n')
  ].join('\n')
  await writeFile(new URL('../../docs/benchmark.md',import.meta.url),report)
  console.log(report)
} finally {
  try { await clear() } finally {
    if (cache.isOpen) cache.destroy()
    await db.end()
  }
}
