import pg from 'pg'
import argon2 from 'argon2'

const { Pool } = pg

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is missing')
}

if (process.env.NODE_ENV === 'production' && process.env.SEED_DEMO !== '1') {
  throw new Error('Local demo seeding is disabled in production')
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
})

const demoUsers = [
  {
    email: 'admin@finsight.test',
    password: process.env.DEMO_ADMIN_PASSWORD,
    role: 'admin'
  },
  {
    email: 'user@finsight.test',
    password: process.env.DEMO_USER_PASSWORD,
    role: 'user'
  },
  {
    email: 'viewer@finsight.test',
    password: process.env.DEMO_VIEWER_PASSWORD,
    role: 'read-only'
  }
]

async function seedUsers() {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    for (const user of demoUsers) {
      if (!user.password || user.password.length < 12) {
        throw new Error(
          'Demo passwords must be at least 12 characters'
        )
      }

      const passwordHash = await argon2.hash(
        user.password,
        {
          type: argon2.argon2id
        }
      )

      const result = await client.query(
        `INSERT INTO users (
          email,
          password_hash,
          role
        )
        VALUES ($1, $2, $3)
        ON CONFLICT (email) DO NOTHING
        RETURNING id, email, role`,
        [user.email, passwordHash, user.role]
      )

      if (result.rowCount === 1) {
        console.log('Created:', result.rows[0].email)
      } else {
        console.log('Already exists:', user.email)
      }
    }

    await client.query('COMMIT')

    console.log('Demo user seeding completed successfully')
  } catch (error) {
    await client.query('ROLLBACK')

    console.error('Seeding failed:', error.message)

    process.exitCode = 1
  } finally {
    client.release()
  }
}

seedUsers()
  .catch(error => {
    console.error('Database connection failed:', error.message)
    process.exitCode = 1
  })
  .finally(() => pool.end())