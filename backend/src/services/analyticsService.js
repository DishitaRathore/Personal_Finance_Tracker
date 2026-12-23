import { expenseReview } from './expenseReview.js'

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr',
  'May', 'Jun', 'Jul', 'Aug',
  'Sep', 'Oct', 'Nov', 'Dec'
]

function formatDate(year, month, day = 1) {
  return [
    String(year).padStart(4, '0'),
    String(month).padStart(2, '0'),
    String(day).padStart(2, '0')
  ].join('-')
}

function getDateRange(period, year, month) {
  if (period === 'year') {
    return {
      startDate: formatDate(year, 1),
      endDate: formatDate(year + 1, 1)
    }
  }

  return {
    startDate: formatDate(year, month),

    endDate: month === 12
      ? formatDate(year + 1, 1)
      : formatDate(year, month + 1)
  }
}

function safeAmount(value) {
  const amount = Number(value)

  if (!Number.isSafeInteger(amount)) {
    throw new Error('Financial amount exceeds safe integer range')
  }

  return amount
}

// Summary cards

async function getSummary(
  db,
  userId,
  startDate,
  endDate
) {
  const query = `
    SELECT

      COALESCE(
        SUM(amount_paise)
        FILTER (WHERE kind = 'income'),
        0
      ) AS total_income,

      COALESCE(
        SUM(amount_paise)
        FILTER (WHERE kind = 'expense'),
        0
      ) AS total_expenses,

      COUNT(*) AS transaction_count

    FROM transactions

    WHERE user_id = $1
      AND occurred_on >= $2::date
      AND occurred_on < $3::date
  `

  const result = await db.query(
    query,
    [userId, startDate, endDate]
  )

  const row = result.rows[0]

  const totalIncome = safeAmount(row.total_income)

  const totalExpenses = safeAmount(row.total_expenses)

  const netSavings = totalIncome - totalExpenses

  const savingsRate = totalIncome > 0
    ? Number(
        ((netSavings / totalIncome) * 100).toFixed(2)
      )
    : null

  return {
    totalIncome,
    totalExpenses,
    netSavings,
    savingsRate,
    transactionCount: Number(row.transaction_count)
  }
}

// Expense distribution by category

async function getCategoryBreakdown(
  db,
  userId,
  startDate,
  endDate
) {
  const query = `
    SELECT
      c.id AS category_id,
      c.name AS category_name,

      SUM(t.amount_paise) AS total,

      COUNT(*) AS transaction_count

    FROM transactions t

    JOIN categories c
      ON c.id = t.category_id

    WHERE t.user_id = $1
      AND t.kind = 'expense'
      AND t.occurred_on >= $2::date
      AND t.occurred_on < $3::date

    GROUP BY c.id, c.name

    ORDER BY total DESC, c.id
  `

  const result = await db.query(
    query,
    [userId, startDate, endDate]
  )

  const totalExpenses = result.rows.reduce(
    (sum, row) => safeAmount(sum + safeAmount(row.total)),
    0
  )

  return result.rows.map(row => {
    const amount = safeAmount(row.total)

    return {
      categoryId: row.category_id,
      categoryName: row.category_name,
      amount,

      percentage: totalExpenses > 0
        ? Number(
            ((amount / totalExpenses) * 100).toFixed(2)
          )
        : 0,

      transactionCount: Number(row.transaction_count)
    }
  })
}

// Monthly trends across the selected calendar year

async function getMonthlyTrends(db, userId, year) {
  const query = `
    SELECT

      EXTRACT(MONTH FROM occurred_on)::int
        AS month_number,

      COALESCE(
        SUM(amount_paise)
        FILTER (WHERE kind = 'income'),
        0
      ) AS income,

      COALESCE(
        SUM(amount_paise)
        FILTER (WHERE kind = 'expense'),
        0
      ) AS expenses

    FROM transactions

    WHERE user_id = $1
      AND occurred_on >= $2::date
      AND occurred_on < $3::date

    GROUP BY month_number

    ORDER BY month_number
  `

  const result = await db.query(query, [
    userId,
    formatDate(year, 1),
    formatDate(year + 1, 1)
  ])

  const monthlyData = new Map(
    result.rows.map(row => [
      row.month_number,
      row
    ])
  )

  return MONTH_NAMES.map((month, index) => {
    const row = monthlyData.get(index + 1)

    const income = safeAmount(row?.income ?? 0)
    const expenses = safeAmount(row?.expenses ?? 0)

    return {
      month,
      monthNumber: index + 1,
      income,
      expenses,
      savings: income - expenses
    }
  })
}

// Daily spending for month view

async function getDailyTrends(
  db,
  userId,
  startDate,
  endDate
) {
  const query = `
    SELECT

      EXTRACT(DAY FROM occurred_on)::int AS day,

      COALESCE(
        SUM(amount_paise)
        FILTER (WHERE kind = 'income'),
        0
      ) AS income,

      COALESCE(
        SUM(amount_paise)
        FILTER (WHERE kind = 'expense'),
        0
      ) AS expenses

    FROM transactions

    WHERE user_id = $1
      AND occurred_on >= $2::date
      AND occurred_on < $3::date

    GROUP BY day

    ORDER BY day
  `

  const result = await db.query(query, [
    userId,
    startDate,
    endDate
  ])

  const dailyData = new Map(
    result.rows.map(row => [row.day, row])
  )

  const daysInMonth = Math.round(
    (Date.parse(endDate) - Date.parse(startDate))
    / 86400000
  )

  return Array.from(
    { length: daysInMonth },
    (_, index) => {
      const day = index + 1

      const row = dailyData.get(day)

      return {
        day,
        income: safeAmount(row?.income ?? 0),
        expenses: safeAmount(row?.expenses ?? 0)
      }
    }
  )
}

// Main analytics service

export async function getAnalytics(
  db,
  userId,
  { period, year, month }
) {
  const { startDate, endDate } = getDateRange(
    period,
    year,
    month
  )

  const [
    summary,
    categoryBreakdown,
    monthlyTrends,
    review,
    dailyTrends
  ] = await Promise.all([

    getSummary(
      db,
      userId,
      startDate,
      endDate
    ),

    getCategoryBreakdown(
      db,
      userId,
      startDate,
      endDate
    ),

    getMonthlyTrends(db, userId, year),
    expenseReview(db, userId, startDate, endDate),

    period === 'month'
      ? getDailyTrends(
          db,
          userId,
          startDate,
          endDate
        )
      : Promise.resolve([])
  ])

  return {
    period,
    year,

    month: period === 'month'
      ? month
      : null,

    currency: 'INR',
    unit: 'paise',

    summary,
    categoryBreakdown,
    monthlyTrends,
    review,
    dailyTrends
  }
}