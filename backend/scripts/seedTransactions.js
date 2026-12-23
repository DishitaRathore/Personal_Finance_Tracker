import pg from 'pg'

const { Pool } = pg

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is missing')
}

if (process.env.NODE_ENV === 'production' && process.env.SEED_DEMO !== '1') {
  throw new Error(
    'Local demo seeding is disabled in production'
  )
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
})

const DEMO_EMAIL = 'viewer@finsight.test'

const YEAR = 2026

const DATASET_NAME = `finsight-demo-${YEAR}-v1`

// Deterministic random number generator.
// The same seed produces the same financial dataset.

let seed = 20261222

function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0

  return seed / 4294967296
}

function randomInt(min, max) {
  return Math.floor(
    random() * (max - min + 1)
  ) + min
}

function pick(items) {
  return items[randomInt(0, items.length - 1)]
}

function formatDate(year, month, day) {
  return [
    year,
    String(month).padStart(2, '0'),
    String(day).padStart(2, '0')
  ].join('-')
}

function generateTransactions() {
  const transactions = []

  function add(month, day, category, kind, amount, note) {
    transactions.push({
      category,
      kind,
      amountPaise: amount * 100,
      occurredOn: formatDate(YEAR, month, day),
      note
    })
  }

  for (let month = 1; month <= 12; month++) {

    const daysInMonth = new Date(
      Date.UTC(YEAR, month, 0)
    ).getUTCDate()

    // Monthly salary with increments

    const salary =
      month <= 4
        ? 50000
        : month <= 8
          ? 54000
          : 58000

    add(
      month,
      1,
      'Salary',
      'income',
      salary,
      'Monthly salary'
    )

    // Occasional freelance income

    if (random() > 0.35) {
      add(
        month,
        randomInt(10, 25),
        'Freelance',
        'income',
        randomInt(2500, 8000),
        pick([
          'Freelance dashboard project',
          'Data analysis assignment',
          'Website development',
          'Python automation project'
        ])
      )
    }

    // Rent

    add(
      month,
      3,
      'Housing',
      'expense',
      month <= 6 ? 12000 : 13500,
      'Monthly apartment rent'
    )

    // Utility bills

    add(
      month,
      7,
      'Utilities',
      'expense',
      month >= 4 && month <= 8
        ? randomInt(1500, 2500)
        : randomInt(700, 1300),
      'Electricity bill'
    )

    add(
      month,
      8,
      'Utilities',
      'expense',
      699,
      'Broadband connection'
    )

    // Subscriptions

    add(
      month,
      5,
      'Subscriptions',
      'expense',
      199,
      'Music subscription'
    )

    add(
      month,
      12,
      'Subscriptions',
      'expense',
      499,
      'Streaming subscription'
    )

    // Food and transport activity

    for (let day = 1; day <= daysInMonth; day++) {

      const weekday = new Date(
        Date.UTC(YEAR, month - 1, day)
      ).getUTCDay()

      const isWeekend =
        weekday === 0 || weekday === 6

      if (random() < 0.72) {
        add(
          month,
          day,
          'Food',
          'expense',
          isWeekend
            ? randomInt(250, 650)
            : randomInt(80, 240),
          isWeekend
            ? pick([
                'Weekend brunch',
                'Dinner with friends',
                'Restaurant visit',
                'Food delivery'
              ])
            : pick([
                'Office lunch',
                'Coffee and snacks',
                'Breakfast',
                'Evening snacks'
              ])
        )
      }

      if (!isWeekend && random() < 0.85) {
        add(
          month,
          day,
          'Transport',
          'expense',
          randomInt(50, 150),
          pick([
            'Metro commute',
            'Auto rickshaw',
            'Office cab',
            'Metro recharge'
          ])
        )
      }
    }

    // Groceries

    for (const day of [6, 16, 26]) {
      add(
        month,
        day,
        'Food',
        'expense',
        randomInt(500, 1200),
        'Weekly groceries'
      )
    }

    // Entertainment

    for (let i = 0; i < 2; i++) {
      add(
        month,
        randomInt(1, daysInMonth),
        'Entertainment',
        'expense',
        randomInt(350, 1200),
        pick([
          'Movie tickets',
          'Weekend outing',
          'Live performance',
          'Bowling with friends'
        ])
      )
    }

    // Shopping

    add(
      month,
      randomInt(10, 25),
      'Shopping',
      'expense',
      randomInt(1000, 3500),
      'Clothing and accessories'
    )

    // Festival-related shopping

    if (month === 10 || month === 11) {
      add(
        month,
        18,
        'Shopping',
        'expense',
        randomInt(4500, 8000),
        'Festival shopping and gifts'
      )
    }

    // Healthcare

    if (random() > 0.5) {
      add(
        month,
        randomInt(5, 24),
        'Healthcare',
        'expense',
        randomInt(400, 2200),
        'Pharmacy and health checkup'
      )
    }

    // Personal care

    add(
      month,
      randomInt(5, 25),
      'Personal Care',
      'expense',
      randomInt(300, 1200),
      'Personal care essentials'
    )

    // Education

    if ([2, 5, 8, 11].includes(month)) {
      add(
        month,
        14,
        'Education',
        'expense',
        randomInt(999, 2999),
        'Online professional course'
      )
    }

    // Travel

    if ([3, 6, 12].includes(month)) {
      add(
        month,
        20,
        'Travel',
        'expense',
        randomInt(4500, 9500),
        'Weekend trip'
      )
    }

    // Deliberate unusual expense for future analytics

    if (month === 9) {
      add(
        month,
        15,
        'Entertainment',
        'expense',
        6500,
        'Special concert tickets'
      )
    }
  }

  return transactions
}

async function seedTransactions() {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const userResult = await client.query(
      `SELECT id, email, role
       FROM users
       WHERE email = $1
       FOR UPDATE`,
      [DEMO_EMAIL]
    )

    if (userResult.rows.length === 0) {
      throw new Error(
        'Demo viewer account missing. Run npm run db:seed first.'
      )
    }

    const user = userResult.rows[0]

    if (user.role !== 'read-only') {
      throw new Error(
        'Expected a read-only demo account'
      )
    }

    const datasetResult = await client.query(
      `INSERT INTO demo_datasets (
        user_id,
        dataset_name
      )
      VALUES ($1, $2)
      ON CONFLICT (user_id, dataset_name)
      DO NOTHING
      RETURNING id`,
      [user.id, DATASET_NAME]
    )

    if (datasetResult.rowCount === 0) {
      await client.query('ROLLBACK')

      console.log('Demo dataset already exists.')
      console.log('No duplicate transactions created.')

      return
    }

    const categoriesResult = await client.query(
      'SELECT id, name FROM categories'
    )

    const categoryMap = new Map(
      categoriesResult.rows.map(category => [
        category.name,
        category.id
      ])
    )

    const transactions = generateTransactions()

    for (const transaction of transactions) {

      const categoryId = categoryMap.get(
        transaction.category
      )

      if (!categoryId) {
        throw new Error(
          `Missing category: ${transaction.category}`
        )
      }

      await client.query(
        `INSERT INTO transactions (
          user_id,
          category_id,
          kind,
          amount_paise,
          occurred_on,
          note
        )
        VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          user.id,
          categoryId,
          transaction.kind,
          transaction.amountPaise,
          transaction.occurredOn,
          transaction.note
        ]
      )
    }

    await client.query('COMMIT')

    const income = transactions
      .filter(transaction => transaction.kind === 'income')
      .reduce(
        (sum, transaction) =>
          sum + transaction.amountPaise,
        0
      )

    const expenses = transactions
      .filter(transaction => transaction.kind === 'expense')
      .reduce(
        (sum, transaction) =>
          sum + transaction.amountPaise,
        0
      )

    const formatCurrency = amount =>
      new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR'
      }).format(amount / 100)

    console.log('----------------------------------')
    console.log('FinSight demo dataset generated')
    console.log('----------------------------------')
    console.log('Account:', DEMO_EMAIL)
    console.log('Year:', YEAR)
    console.log('Transactions:', transactions.length)
    console.log('Income:', formatCurrency(income))
    console.log('Expenses:', formatCurrency(expenses))
    console.log('Savings:', formatCurrency(income - expenses))
    console.log('----------------------------------')

  } catch (error) {
    await client.query('ROLLBACK')

    console.error(
      'Transaction seeding failed:',
      error.message
    )

    process.exitCode = 1
  } finally {
    client.release()
  }
}

seedTransactions()
  .catch(error => {
    console.error('Database connection failed:', error.message)
    process.exitCode = 1
  })
  .finally(() => pool.end())
  