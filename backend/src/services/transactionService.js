const transactionFields = `
  t.id,
  t.user_id AS "userId",
  t.category_id AS "categoryId",
  c.name AS "categoryName",
  t.kind,
  t.amount_paise::text AS "amountPaise",
  TO_CHAR(t.occurred_on, 'YYYY-MM-DD') AS "occurredOn",
  t.note,
  t.created_at AS "createdAt"
`

// Create a transaction

export async function createTransaction(db, userId, data) {
  const query = `
    INSERT INTO transactions (
      user_id,
      category_id,
      kind,
      amount_paise,
      occurred_on,
      note
    )
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING
      id,
      user_id AS "userId",
      category_id AS "categoryId",
      kind,
      amount_paise::text AS "amountPaise",
      TO_CHAR(occurred_on, 'YYYY-MM-DD') AS "occurredOn",
      note,
      created_at AS "createdAt"
  `

  const values = [
    userId,
    data.categoryId,
    data.kind,
    data.amountPaise,
    data.occurredOn,
    data.note
  ]

  const result = await db.query(query, values)

  return result.rows[0]
}

// Retrieve transactions with filtering and pagination

export async function getTransactions(db, userId, filters) {
  const {
    page,
    pageSize,
    kind,
    categoryId,
    q,
    from,
    to
  } = filters

  const conditions = ['t.user_id = $1']
  const values = [userId]

  if (kind) {
    values.push(kind)
    conditions.push(`t.kind = $${values.length}`)
  }

  if (categoryId) {
    values.push(categoryId)
    conditions.push(`t.category_id = $${values.length}`)
  }

  if (q) {
    values.push(`%${q}%`)

    conditions.push(`
      (
        t.note ILIKE $${values.length}
        OR c.name ILIKE $${values.length}
      )
    `)
  }

  if (from) {
    values.push(from)
    conditions.push(`t.occurred_on >= $${values.length}`)
  }

  if (to) {
    values.push(to)
    conditions.push(`t.occurred_on <= $${values.length}`)
  }

  const whereClause = conditions.join(' AND ')

  const countQuery = `
    SELECT COUNT(*) AS total
    FROM transactions t
    JOIN categories c ON c.id = t.category_id
    WHERE ${whereClause}
  `

  const countResult = await db.query(countQuery, values)

  const total = Number(countResult.rows[0].total)

  const offset = (page - 1) * pageSize

  const dataQuery = `
    SELECT ${transactionFields}
    FROM transactions t
    JOIN categories c ON c.id = t.category_id
    WHERE ${whereClause}
    ORDER BY t.occurred_on DESC, t.id DESC
    LIMIT $${values.length + 1}
    OFFSET $${values.length + 2}
  `

  const result = await db.query(
    dataQuery,
    [...values, pageSize, offset]
  )

  return {
    transactions: result.rows,

    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize)
    }
  }
}

// Retrieve one transaction

export async function getTransactionById(db, userId, id) {
  const query = `
    SELECT ${transactionFields}
    FROM transactions t
    JOIN categories c ON c.id = t.category_id
    WHERE t.id = $1 AND t.user_id = $2
  `

  const result = await db.query(query, [id, userId])

  return result.rows[0] ?? null
}

// Update a transaction

export async function updateTransaction(
  db,
  userId,
  id,
  data
) {
  const query = `
    UPDATE transactions
    SET
      category_id = $1,
      kind = $2,
      amount_paise = $3,
      occurred_on = $4,
      note = $5
    WHERE id = $6 AND user_id = $7
    RETURNING
      id,
      user_id AS "userId",
      category_id AS "categoryId",
      kind,
      amount_paise::text AS "amountPaise",
      TO_CHAR(occurred_on, 'YYYY-MM-DD') AS "occurredOn",
      note
  `

  const values = [
    data.categoryId,
    data.kind,
    data.amountPaise,
    data.occurredOn,
    data.note,
    id,
    userId
  ]

  const result = await db.query(query, values)

  return result.rows[0] ?? null
}

// Delete a transaction

export async function deleteTransaction(db, userId, id) {
  const query = `
    DELETE FROM transactions
    WHERE id = $1 AND user_id = $2
    RETURNING id
  `

  const result = await db.query(query, [id, userId])

  return result.rowCount > 0
}