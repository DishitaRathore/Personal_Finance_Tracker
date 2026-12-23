import argon2 from 'argon2'

// Retrieve administrative statistics

export async function getAdminStatistics(db) {

  const userQuery = `
    SELECT
      COUNT(*) AS total_users,

      COUNT(*) FILTER (
        WHERE active = true
      ) AS active_users,

      COUNT(*) FILTER (
        WHERE active = false
      ) AS inactive_users,

      COUNT(*) FILTER (
        WHERE role = 'admin'
      ) AS administrators,

      COUNT(*) FILTER (
        WHERE role = 'user'
      ) AS regular_users,

      COUNT(*) FILTER (
        WHERE role = 'read-only'
      ) AS read_only_users

    FROM users
  `

  const transactionQuery = `
    SELECT
      COUNT(*) AS total_transactions,

      COUNT(*) FILTER (
        WHERE kind = 'income'
      ) AS income_transactions,

      COUNT(*) FILTER (
        WHERE kind = 'expense'
      ) AS expense_transactions

    FROM transactions
  `

  const [userResult, transactionResult] =
    await Promise.all([
      db.query(userQuery),
      db.query(transactionQuery)
    ])

  const users = userResult.rows[0]

  const transactions = transactionResult.rows[0]

  return {
    totalUsers: Number(users.total_users),

    activeUsers: Number(users.active_users),

    inactiveUsers: Number(users.inactive_users),

    administrators: Number(users.administrators),

    regularUsers: Number(users.regular_users),

    readOnlyUsers: Number(users.read_only_users),

    totalTransactions: Number(
      transactions.total_transactions
    ),

    incomeTransactions: Number(
      transactions.income_transactions
    ),

    expenseTransactions: Number(
      transactions.expense_transactions
    )
  }
}

// Retrieve users with search and pagination

export async function getAllUsers(db, filters) {

  const {
    page,
    pageSize,
    q,
    role,
    status
  } = filters

  const conditions = []

  const values = []

  if (q) {
    values.push(`%${q}%`)

    conditions.push(
      `u.email ILIKE $${values.length}`
    )
  }

  if (role) {
    values.push(role)

    conditions.push(
      `u.role = $${values.length}`
    )
  }

  if (status) {
    values.push(status === 'active')

    conditions.push(
      `u.active = $${values.length}`
    )
  }

  const whereClause = conditions.length > 0
    ? `WHERE ${conditions.join(' AND ')}`
    : ''

  const countQuery = `
    SELECT COUNT(*) AS total
    FROM users u
    ${whereClause}
  `

  const countResult = await db.query(
    countQuery,
    values
  )

  const total = Number(countResult.rows[0].total)

  const offset = (page - 1) * pageSize

  const query = `
    SELECT
      u.id,
      u.email,
      u.role,
      u.active,
      u.created_at AS "createdAt",

      (
        SELECT COUNT(*)::int
        FROM transactions t
        WHERE t.user_id = u.id
      ) AS "transactionCount"

    FROM users u

    ${whereClause}

    ORDER BY u.created_at DESC, u.id DESC

    LIMIT $${values.length + 1}
    OFFSET $${values.length + 2}
  `

  const result = await db.query(
    query,
    [...values, pageSize, offset]
  )

  return {
    users: result.rows,

    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize)
    }
  }
}

// Retrieve individual user information

export async function getUserById(db, userId) {

  const query = `
    SELECT
      u.id,
      u.email,
      u.role,
      u.active,
      u.created_at AS "createdAt",

      COUNT(t.id)::int AS "transactionCount"

    FROM users u

    LEFT JOIN transactions t
      ON t.user_id = u.id

    WHERE u.id = $1

    GROUP BY u.id
  `

  const result = await db.query(query, [userId])

  return result.rows[0] ?? null
}

// Create a user account

export async function createUser(db, data) {

  const passwordHash = await argon2.hash(
    data.password,
    {
      type: argon2.argon2id
    }
  )

  const query = `
    INSERT INTO users (
      email,
      password_hash,
      role
    )

    VALUES ($1, $2, $3)

    ON CONFLICT (email) DO NOTHING

    RETURNING
      id,
      email,
      role,
      active,
      created_at AS "createdAt"
  `

  const result = await db.query(query, [
    data.email,
    passwordHash,
    data.role
  ])

  return result.rows[0] ?? null
}

// Update permissions or account status

export async function updateUser(
  db,
  adminId,
  targetUserId,
  data
) {

  const client = await db.connect()

  try {
    await client.query('BEGIN')

    // Serialize administrative permission changes

    await client.query(
      'SELECT pg_advisory_xact_lock(815421)'
    )

    // Recheck the acting administrator's permissions

    const adminResult = await client.query(
      `SELECT id, role, active
       FROM users
       WHERE id = $1
       FOR UPDATE`,
      [adminId]
    )

    const administrator = adminResult.rows[0]

    if (
      !administrator ||
      !administrator.active ||
      administrator.role !== 'admin'
    ) {
      await client.query('ROLLBACK')

      return {
        error: 'ADMIN_ACCESS_REQUIRED'
      }
    }

    // Prevent administrators from locking themselves out

    if (adminId === targetUserId) {
      await client.query('ROLLBACK')

      return {
        error: 'SELF_MODIFICATION'
      }
    }

    const existingResult = await client.query(
      `SELECT id, role, active
       FROM users
       WHERE id = $1
       FOR UPDATE`,
      [targetUserId]
    )

    const existingUser = existingResult.rows[0]

    if (!existingUser) {
      await client.query('ROLLBACK')

      return {
        error: 'USER_NOT_FOUND'
      }
    }

    const nextRole =
      data.role ?? existingUser.role

    const nextActive =
      data.active ?? existingUser.active

    // Protect the last active administrator

    if (
      existingUser.role === 'admin' &&
      existingUser.active &&
      (nextRole !== 'admin' || !nextActive)
    ) {
      const countResult = await client.query(`
        SELECT COUNT(*) AS total
        FROM users
        WHERE role = 'admin'
          AND active = true
      `)

      if (Number(countResult.rows[0].total) <= 1) {
        await client.query('ROLLBACK')

        return {
          error: 'LAST_ADMIN'
        }
      }
    }

    const result = await client.query(
      `UPDATE users
       SET role = $1,
           active = $2
       WHERE id = $3

       RETURNING
         id,
         email,
         role,
         active,
         created_at AS "createdAt"`,
      [
        nextRole,
        nextActive,
        targetUserId
      ]
    )

    await client.query('COMMIT')

    return {
      user: result.rows[0]
    }

  } catch (error) {

    await client.query('ROLLBACK')

    throw error

  } finally {

    client.release()
  }
}