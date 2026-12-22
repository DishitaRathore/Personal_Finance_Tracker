import argon2 from 'argon2'
import { generateToken } from '../utils/jwt.js'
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
export async function loginUser(db, { email, password }) {
  const query = `
    SELECT id, email, password_hash, role, active
    FROM users
    WHERE email = $1
  `

  const result = await db.query(query, [email])

  const user = result.rows[0]

  if (!user || !user.active) {
    return null
  }

  const isPasswordValid = await argon2.verify(
    user.password_hash,
    password
  )

  if (!isPasswordValid) {
    return null
  }

  const token = generateToken(user)

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role
    }
  }
}