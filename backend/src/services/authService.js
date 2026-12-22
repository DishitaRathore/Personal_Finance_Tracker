import argon2 from 'argon2'

/**
 * Register a new user with a securely hashed password.
 */
export async function registerUser(db, { email, password }) {
  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id
  })

  const query = `
    INSERT INTO users (email, password_hash)
    VALUES ($1, $2)
    ON CONFLICT (email) DO NOTHING
    RETURNING id, email, role, created_at
  `

  const result = await db.query(query, [
    email,
    passwordHash
  ])

  return result.rows[0] ?? null
}