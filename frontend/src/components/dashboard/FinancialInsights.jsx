import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  Sparkles,
  TrendingUp,
  TrendingDown,
  Minus,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  CalendarDays,
  Info
} from 'lucide-react'

import { useTheme } from '../../context/ThemeContext'

import {
  generateFinancialInsights,
  getPreviousMonth
} from '../../utils/financialInsights'

import {
  formatCurrency
} from '../../utils/formatCurrency'

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
]

function getMonthRange(year, month) {
  const formattedMonth = String(month).padStart(2, '0')

  const lastDay = new Date(
    Date.UTC(year, month, 0)
  ).getUTCDate()

  return {
    from: `${year}-${formattedMonth}-01`,
    to: `${year}-${formattedMonth}-${lastDay}`
  }
}

export default function FinancialInsights({
  currentAnalytics,
  previousAnalytics,
  year,
  month
}) {
  const navigate = useNavigate()

  const { privacyMode } = useTheme()

  const [expanded, setExpanded] = useState(false)

  const insights = useMemo(() => {
    return generateFinancialInsights(
      currentAnalytics,
      previousAnalytics
    )
  }, [currentAnalytics, previousAnalytics])

  const previousMonth = getPreviousMonth(year, month)

  const currentMonthName = MONTH_NAMES[month - 1]

  const previousMonthName =
    MONTH_NAMES[previousMonth.month - 1]

  const now = new Date()

  const isCurrentMonth =
    year === now.getFullYear() &&
    month === now.getMonth() + 1

  const isFutureMonth =
    year > now.getFullYear() ||
    (
      year === now.getFullYear() &&
      month > now.getMonth() + 1
    )

  function exploreCategory(category) {
    const usePreviousMonth = category.current === 0

    const selectedYear = usePreviousMonth
      ? previousMonth.year
      : year

    const selectedMonth = usePreviousMonth
      ? previousMonth.month
      : month

    const { from, to } = getMonthRange(
      selectedYear,
      selectedMonth
    )

    const params = new URLSearchParams({
      kind: 'expense',
      categoryId: String(category.categoryId),
      from,
      to
    })

    navigate(`/transactions?${params}`)
  }

  if (privacyMode) {
    return (
      <section
        className="flex items-center gap-4 rounded-2xl
        border border-emerald-200 bg-emerald-50 p-6
        text-emerald-900 dark:border-emerald-900
        dark:bg-emerald-950 dark:text-emerald-200"
      >
        <ShieldCheck size={24} />

        <div>
          <h3 className="font-semibold">
            Financial insights hidden
          </h3>

          <p className="mt-1 text-sm">
            Turn off privacy mode to view your insights.
          </p>
        </div>
      </section>
    )
  }

  if (!insights) {
    return null
  }

  if (insights.insufficientData || isFutureMonth) {
    return (
      <section className="dashboard-card p-6">

        <div className="flex items-center gap-3">

          <div
            className="rounded-xl bg-emerald-100
            p-3 text-emerald-700"
          >
            <Sparkles size={22} />
          </div>

          <div>

            <h3 className="font-bold">
              FinSight Intelligence
            </h3>

            <p className="muted-text mt-1">
              {isFutureMonth
                ? 'Choose a current or previous month to compare spending.'
                : 'Record transactions across two consecutive months to unlock comparisons.'}
            </p>

          </div>
        </div>

      </section>
    )
  }

  if (!insights.isBalanced) {
    return (
      <section className="dashboard-card p-6">

        <p className="text-sm text-amber-700 dark:text-amber-300">
          Category totals could not be reconciled.
          Refresh your financial data to try again.
        </p>

      </section>
    )
  }

  const {
    currentExpenses,
    previousExpenses,
    expenseDifference,
    percentageChange,
    savingsDifference,
    categoryChanges,
    largestIncrease,
    largestDecrease
  } = insights

  const spendingIncreased = expenseDifference > 0

  const spendingDecreased = expenseDifference < 0

  const changedCategories = categoryChanges.filter(
    category => category.difference !== 0
  )

  const visibleCategories = expanded
    ? changedCategories
    : changedCategories.slice(0, 4)

  const maximumChange = Math.max(
    ...changedCategories.map(category =>
      Math.abs(category.difference)
    ),
    1
  )

  const changeColor = spendingIncreased
    ? 'text-rose-600 dark:text-rose-400'
    : spendingDecreased
      ? 'text-emerald-700 dark:text-emerald-400'
      : 'text-slate-500'

  return (
    <section
      className="overflow-hidden rounded-3xl
      border border-emerald-200/80 bg-gradient-to-br
      from-emerald-50 via-white to-white
      shadow-sm dark:border-emerald-900
      dark:from-[#143C30] dark:via-[#14251F]
      dark:to-[#14251F]"
    >

      <div className="p-6 sm:p-8">

        {/* Header */}

        <div
          className="flex flex-wrap items-center
          justify-between gap-4"
        >

          <div className="flex items-center gap-3">

            <div
              className="rounded-xl bg-brand
              p-3 text-mint"
            >
              <Sparkles size={23} />
            </div>

            <div>

              <h3 className="text-lg font-bold">
                FinSight Intelligence
              </h3>

              <p className="muted-text mt-0.5">
                Explain my month
              </p>

            </div>

          </div>

          <div
            className="flex items-center gap-2
            rounded-full border border-emerald-200
            bg-white px-4 py-2 text-xs font-semibold
            text-brand dark:border-white/10
            dark:bg-white/10 dark:text-mint"
          >
            <CalendarDays size={15} />

            {currentMonthName} {year}

            <span className="text-slate-400">
              vs
            </span>

            {previousMonthName} {previousMonth.year}
          </div>

        </div>

        {/* Main insight */}

        <div className="mt-8">

          <h2
            className="text-2xl font-bold
            leading-snug tracking-tight sm:text-3xl"
          >

            {spendingIncreased && (
              <>
                Recorded spending increased by{' '}

                <span className={changeColor}>
                  {formatCurrency(expenseDifference)}
                </span>
                .
              </>
            )}

            {spendingDecreased && (
              <>
                Recorded spending decreased by{' '}

                <span className={changeColor}>
                  {formatCurrency(
                    Math.abs(expenseDifference)
                  )}
                </span>
                .
              </>
            )}

            {!spendingIncreased && !spendingDecreased && (
              <>Your recorded spending stayed the same.</>
            )}

          </h2>

          <p
            className="mt-3 max-w-3xl text-sm
            leading-7 text-slate-600 dark:text-slate-300"
          >

            {spendingIncreased && largestIncrease && (
              <>
                {largestIncrease.name} contributed the largest
                increase of{' '}
                <strong>
                  {formatCurrency(largestIncrease.difference)}
                </strong>.
              </>
            )}

            {spendingDecreased && largestDecrease && (
              <>
                Your biggest reduction was in{' '}
                {largestDecrease.name}, where you spent{' '}
                <strong>
                  {formatCurrency(
                    Math.abs(largestDecrease.difference)
                  )}
                </strong>{' '}
                less.
              </>
            )}

            {spendingIncreased && largestDecrease && (
              <>
                {' '}Lower spending on {largestDecrease.name}
                offset this by{' '}
                <strong>
                  {formatCurrency(
                    Math.abs(largestDecrease.difference)
                  )}
                </strong>.
              </>
            )}

            {!spendingIncreased &&
              !spendingDecreased &&
              'Your total spending matches the previous month.'}

          </p>

          {isCurrentMonth && (
            <div
              className="mt-4 flex items-start gap-2
              rounded-xl bg-amber-50 p-3 text-xs
              leading-5 text-amber-800
              dark:bg-amber-950/50 dark:text-amber-200"
            >
              <Info size={16} className="mt-0.5 shrink-0" />

              This month is still in progress. The comparison
              includes all recorded entries for this month
              against the previous full month.
            </div>
          )}

        </div>

        {/* Financial comparison */}

        <div
          className="mt-7 grid grid-cols-1
          gap-4 sm:grid-cols-3"
        >

          <div
            className="rounded-2xl border border-black/5
            bg-white/80 p-5 dark:border-white/10
            dark:bg-white/5"
          >
            <p className="muted-text">
              {previousMonthName} expenses
            </p>

            <p className="mt-2 text-xl font-bold tabular-nums">
              {formatCurrency(previousExpenses)}
            </p>
          </div>

          <div
            className="rounded-2xl border border-black/5
            bg-white/80 p-5 dark:border-white/10
            dark:bg-white/5"
          >
            <p className="muted-text">
              {currentMonthName} expenses
            </p>

            <p className="mt-2 text-xl font-bold tabular-nums">
              {formatCurrency(currentExpenses)}
            </p>
          </div>

          <div
            className="rounded-2xl border border-black/5
            bg-white/80 p-5 dark:border-white/10
            dark:bg-white/5"
          >
            <p className="muted-text">
              Spending change
            </p>

            <div
              className={`mt-2 flex items-center
              gap-2 text-xl font-bold ${changeColor}`}
            >

              {spendingIncreased ? (
                <TrendingUp size={22} />
              ) : spendingDecreased ? (
                <TrendingDown size={22} />
              ) : (
                <Minus size={22} />
              )}

              {percentageChange === null
                ? 'No baseline'
                : `${percentageChange > 0 ? '+' : ''}${percentageChange.toFixed(2)}%`}

            </div>

          </div>

        </div>

        {/* Category contribution analysis */}

        {changedCategories.length > 0 && (

          <div className="mt-8">

            <h4 className="font-bold">
              What changed?
            </h4>

            <p className="muted-text mt-1">
              Select a category to explore its transactions.
            </p>

            <div className="mt-5 space-y-4">

              {visibleCategories.map(category => {

                const increased = category.difference > 0

                const barWidth =
                  (Math.abs(category.difference) /
                    maximumChange) * 100

                return (
                  <button
                    type="button"
                    key={category.categoryId}
                    onClick={() => exploreCategory(category)}
                    className="group block w-full
                    rounded-xl p-2 text-left
                    transition-colors hover:bg-black/5
                    dark:hover:bg-white/5"
                  >

                    <div
                      className="mb-2 flex items-center
                      justify-between gap-4"
                    >

                      <div
                        className="flex items-center
                        gap-2 text-sm font-semibold"
                      >
                        {category.name}

                        <ArrowRight
                          size={14}
                          className="text-slate-400
                          transition-transform
                          group-hover:translate-x-1"
                        />
                      </div>

                      <span
                        className={`text-sm font-bold tabular-nums ${
                          increased
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {increased ? '+' : '−'}

                        {formatCurrency(
                          Math.abs(category.difference)
                        )}
                      </span>

                    </div>

                    <div
                      className="h-2 overflow-hidden
                      rounded-full bg-slate-100
                      dark:bg-white/10"
                    >

                      <div
                        className={`h-full rounded-full
                        transition-all duration-500 ${
                          increased
                            ? 'bg-rose-400'
                            : 'bg-emerald-500'
                        }`}
                        style={{
                          width: `${barWidth}%`
                        }}
                      />

                    </div>

                  </button>
                )
              })}

            </div>

            {changedCategories.length > 4 && (
              <button
                type="button"
                onClick={() => setExpanded(!expanded)}
                className="mt-4 flex items-center
                gap-2 text-sm font-semibold
                text-emerald-700 dark:text-emerald-400"
              >

                {expanded
                  ? 'Show fewer categories'
                  : 'Show all categories'}

                {expanded
                  ? <ChevronUp size={16} />
                  : <ChevronDown size={16} />}

              </button>
            )}

          </div>

        )}

        {/* Savings insight */}

        <div
          className="mt-7 flex items-start gap-3
          rounded-2xl bg-brand p-5 text-white"
        >

          <Sparkles
            size={20}
            className="mt-0.5 shrink-0 text-gold"
          />

          <div>

            <p className="text-sm font-semibold">
              Savings insight
            </p>

            <p className="mt-1 text-sm leading-6 text-white/80">

              {savingsDifference > 0 && (
                <>
                  Your net savings increased by{' '}
                  {formatCurrency(savingsDifference)}
                  {' '}compared with the previous month.
                </>
              )}

              {savingsDifference < 0 && (
                <>
                  Your net savings decreased by{' '}
                  {formatCurrency(Math.abs(savingsDifference))}
                  {' '}compared with the previous month.
                </>
              )}

              {savingsDifference === 0 && (
                <>
                  Your net savings were unchanged
                  compared with the previous month.
                </>
              )}

            </p>

          </div>

        </div>

        <p
          className="mt-4 text-xs leading-5
          text-slate-500 dark:text-slate-400"
        >
          Calculated from your recorded transactions.
          Category changes are ranked by their absolute
          contribution to the spending difference.
        </p>

      </div>

    </section>
  )
}