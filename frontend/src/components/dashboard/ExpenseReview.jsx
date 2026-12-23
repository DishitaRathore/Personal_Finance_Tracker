import { useTheme } from '../../context/ThemeContext'
import { formatCurrency } from '../../utils/formatCurrency'

export default function ExpenseReview({ review }) {
  const { privacyMode } = useTheme()
  if (privacyMode || !review?.total) return null
  const { checked, total, flagged, items } = review
  return (
    <section className="dashboard-card space-y-4 p-6" aria-labelledby="review-title">
      <h2 id="review-title" className="text-xl font-bold">Unusual expenses</h2>
      <p className="text-sm">
        {checked === 0
          ? 'There isn’t enough history to compare these expenses yet.'
          : `Checked ${checked} of ${total} expenses. ${flagged} above the usual range.`}
        {flagged > 5 && ' Showing the five furthest above their thresholds.'}
      </p>
      {items.map(item => (
        <details key={item.id} className="rounded-xl bg-emerald-50 p-4 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100">
          <summary className="cursor-pointer font-semibold">
            {item.category} · {formatCurrency(item.amount)} · {item.date}
            <span className="ml-3 text-sm font-normal underline">Why this stands out</span>
          </summary>
          <p className="mt-3 text-sm leading-6">
            The middle half of {item.samples} earlier expenses in this category fell
            between {formatCurrency(Math.round(item.q1))} and {formatCurrency(Math.round(item.q3))}.
            This payment exceeded the review threshold of {formatCurrency(item.threshold)}.
          </p>
        </details>
      ))}
      <details className="text-sm leading-6">
        <summary className="cursor-pointer font-medium">How the comparison works</summary>
        <p className="mt-2">Each month uses at least eight expenses in the same category
          from the previous six full months. The threshold is the upper quartile plus
          1.5 times the interquartile range. An unusual payment can be intentional.</p>
      </details>
    </section>
  )
}
