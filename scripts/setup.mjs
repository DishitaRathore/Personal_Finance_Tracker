import { randomBytes } from 'node:crypto'
import { writeFileSync } from 'node:fs'

const password = randomBytes(24).toString('hex')
const config = [
  'POSTGRES_PASSWORD=' + password,
  'DATABASE_URL=postgresql://tracker:' + password + '@127.0.0.1:5433/tracker_dev',
  'REDIS_URL=redis://127.0.0.1:6380',
  'JWT_SECRET=' + randomBytes(32).toString('hex'),
  'PORT=4000',
  ...['ADMIN', 'USER', 'VIEWER'].map(role =>
    'DEMO_' + role + '_PASSWORD=Fin9' + randomBytes(16).toString('hex')),
  ''
].join('\n')

try {
  writeFileSync(new URL('../.env', import.meta.url), config, { flag: 'wx', mode: 0o600 })
  console.log('Created private local .env. Keep this file out of Git.')
} catch (error) {
  if (error.code !== 'EEXIST') throw error
  console.log('Keeping your existing .env.')
}
