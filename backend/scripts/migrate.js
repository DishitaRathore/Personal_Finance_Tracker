import pg from 'pg'
import { readFile, readdir } from 'node:fs/promises'
if (!process.env.DATABASE_URL) throw Error('DATABASE_URL is required')
const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
const dir = new URL('../sql/', import.meta.url)
await client.connect()
try {
  await client.query('SELECT pg_advisory_lock(815422)')
  for (const file of (await readdir(dir)).sort()) {
    if (!/^\d+.*\.sql$/.test(file)) continue
    console.log('Applying', file)
    await client.query(await readFile(new URL(file,dir),'utf8'))
  }
} finally {
  await client.end()
}
