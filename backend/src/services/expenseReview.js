// Each month uses only the six complete calendar months before it.
// The annual view therefore agrees with each individual monthly view.
export async function expenseReview(db, userId, start, end) {
  const { rows } = await db.query(`
    WITH months AS (
      SELECT generate_series($2::date::timestamp,
        $3::date - interval '1 month', interval '1 month') AS m
      LIMIT 12 -- API ranges are one month or one year. Bound the planner estimate.
    ), history AS (
      SELECT m, category_id, count(*) AS samples,
        percentile_cont(0.25) WITHIN GROUP (ORDER BY amount_paise) AS q1,
        percentile_cont(0.75) WITHIN GROUP (ORDER BY amount_paise) AS q3
      FROM months JOIN transactions ON occurred_on >= m - interval '6 months'
        AND occurred_on < m
      WHERE user_id = $1 AND kind = 'expense'
      GROUP BY m, category_id HAVING count(*) >= 8
    ), scored AS (
      SELECT t.id, c.name AS category, t.occurred_on::text AS date,
        t.amount_paise AS amount, h.samples, h.q1, h.q3,
        floor(h.q3 + 1.5 * (h.q3 - h.q1)) AS threshold
      FROM transactions t JOIN categories c ON c.id = t.category_id
      LEFT JOIN history h ON h.category_id = t.category_id
        AND h.m = date_trunc('month', t.occurred_on::timestamp)
      WHERE t.user_id = $1 AND t.kind = 'expense'
        AND t.occurred_on >= $2::date AND t.occurred_on < $3::date
    )
    SELECT count(*) AS total, count(threshold) AS checked,
      count(*) FILTER (WHERE amount > threshold) AS flagged,
      (SELECT json_agg(item) FROM (
        SELECT * FROM scored WHERE amount > threshold
        ORDER BY amount - threshold DESC, id DESC LIMIT 5
      ) item) AS items
    FROM scored
  `, [userId, start, end])
  const { total, checked, flagged, items } = rows[0]
  return { total: Number(total), checked: Number(checked), flagged: Number(flagged), items: items ?? [] }
}
