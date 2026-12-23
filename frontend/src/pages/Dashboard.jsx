import ExpenseReview from '../components/dashboard/ExpenseReview'
import FinancialInsights from
  '../components/dashboard/FinancialInsights'

import {
  getPreviousMonth
} from '../utils/financialInsights'
import {
  lazy,
  Suspense,
  useState,
  useEffect,
  useMemo,
  useCallback
} from 'react'

import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Percent,
  RefreshCw,
  CalendarDays,
  CircleAlert,
  ShieldCheck
} from 'lucide-react'

import DashboardLayout from '../layouts/DashboardLayout'

import StatCard from '../components/dashboard/StatCard'


import RecentTransactions from
  '../components/dashboard/RecentTransactions'

import { useAuth } from '../context/AuthContext'

import { formatCurrency } from '../utils/formatCurrency'

const FinancialCharts = lazy(() => import('../components/dashboard/FinancialCharts'))

const MONTHS = [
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

function getPeriodDates(year, month, period) {
  if (period === 'year') {
    return {
      from: `${year}-01-01`,
      to: `${year}-12-31`
    }
  }

  const monthString = String(month).padStart(2, '0')

  const lastDay = new Date(
    Date.UTC(year, month, 0)
  ).getUTCDate()

  return {
    from: `${year}-${monthString}-01`,
    to: `${year}-${monthString}-${lastDay}`
  }
}

function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-6">

      <div
        className="grid grid-cols-1 gap-5
        sm:grid-cols-2 xl:grid-cols-4"
      >
        {[1, 2, 3, 4].map(item => (
          <div
            key={item}
            className="h-40 rounded-2xl
            bg-slate-200 dark:bg-white/10"
          />
        ))}
      </div>

      <div
        className="h-96 rounded-2xl
        bg-slate-200 dark:bg-white/10"
      />

      <div
        className="h-64 rounded-2xl
        bg-slate-200 dark:bg-white/10"
      />

    </div>
  )
}

export default function Dashboard() {
  const { user, request, isReadOnly, activeAccount, isManagingOtherAccount } = useAuth()

  const currentDate = new Date()

  const [period, setPeriod] = useState('month')

  const [year, setYear] = useState(
    currentDate.getFullYear()
  )

  const [month, setMonth] = useState(
    currentDate.getMonth() + 1
  )

  const [analytics, setAnalytics] = useState(null)
  const [previousAnalytics, setPreviousAnalytics] =
  useState(null)

const [insightsError, setInsightsError] =
  useState('')

  const [transactions, setTransactions] = useState([])

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')

  const [refreshKey, setRefreshKey] = useState(0)

  const displayName = user?.email?.split('@')[0]

  const availableYears = useMemo(() => {
    const yearNow = new Date().getFullYear()

    const years = Array.from(
      { length: 7 },
      (_, index) => yearNow - index
    )

    return [...new Set([2026, ...years])]
      .sort((a, b) => b - a)
  }, [])

  const refreshDashboard = useCallback(() => {
    setRefreshKey(previous => previous + 1)
  }, [])

  useEffect(() => {
  let active = true

  async function loadDashboard() {
    setLoading(true)
    setError('')
    setInsightsError('')
    setPreviousAnalytics(null)

    try {
      const analyticsParams = new URLSearchParams({
        period,
        year: String(year)
      })

      if (period === 'month') {
        analyticsParams.set('month', String(month))
      }

      const { from, to } = getPeriodDates(
        year,
        month,
        period
      )

      const transactionParams = new URLSearchParams({
        page: '1',
        pageSize: '5',
        from,
        to
      })

      const previousMonth = getPreviousMonth(
        year,
        month
      )

      const previousParams = new URLSearchParams({
        period: 'month',
        year: String(previousMonth.year),
        month: String(previousMonth.month)
      })

      const [
        analyticsResponse,
        transactionResponse,
        previousResponse
      ] = await Promise.all([

        request(`/analytics?${analyticsParams}`),

        request(`/transactions?${transactionParams}`),

        period === 'month'
          ? request(`/analytics?${previousParams}`)
              .catch(() => null)
          : Promise.resolve(null)

      ])

      if (!active) return

      setAnalytics(analyticsResponse.analytics)

      setTransactions(
        transactionResponse.transactions
      )

      if (period === 'month') {
        if (previousResponse?.analytics) {
          setPreviousAnalytics(
            previousResponse.analytics
          )
        } else {
          setInsightsError(
            'Previous month comparison is temporarily unavailable.'
          )
        }
      }

    } catch (err) {
      if (!active) return

      setError(
        err.message || 'Unable to load dashboard data'
      )
    } finally {
      if (active) {
        setLoading(false)
      }
    }
  }

  loadDashboard()

  return () => {
    active = false
  }

}, [
  year,
  month,
  period,
  request,
  refreshKey
])

  const summary = analytics?.summary

  const periodLabel = period === 'month'
    ? `${MONTHS[month - 1]} ${year}`
    : `Year ${year}`

  const cards = useMemo(() => {
    if (!summary) return []

    return [
      {
        title: 'Net savings',
        value: formatCurrency(summary.netSavings),
        icon: Wallet,
        description: 'Income minus expenses',
        variant: 'primary'
      },

      {
        title: 'Total income',
        value: formatCurrency(summary.totalIncome),
        icon: ArrowDownLeft,
        description: periodLabel,
        variant: 'income'
      },

      {
        title: 'Total expenses',
        value: formatCurrency(summary.totalExpenses),
        icon: ArrowUpRight,
        description: periodLabel,
        variant: 'expense'
      },

      {
        title: 'Savings rate',
        value: summary.savingsRate === null
          ? 'N/A'
          : `${summary.savingsRate.toFixed(2)}%`,
        icon: Percent,
        description: 'Share of income saved',
        variant: 'default'
      }
    ]
  }, [summary, periodLabel])

  useEffect(() => {
  if (
    analytics &&
    !loading &&
    window.location.hash === '#analytics'
  ) {
    document.getElementById('analytics')?.scrollIntoView({
      behavior: 'smooth'
    })
  }
}, [analytics, loading])
  return (
    <DashboardLayout>

      <div id="overview" className="space-y-7 scroll-mt-8">

        {/* Header */}

        <div
          className="flex flex-col justify-between gap-5
          xl:flex-row xl:items-center"
        >

          <div>

            <p
              className="mb-2 text-sm font-medium
              text-muted dark:text-slate-400"
            >
              {isManagingOtherAccount ? `Viewing ${activeAccount.email}` : `Welcome back, ${displayName}`}
            </p>

            <h1
              className="text-3xl font-bold
              tracking-tight sm:text-4xl"
            >
              Financial overview
            </h1>

          </div>

          {/* Filters */}

          <div className="flex flex-wrap items-center gap-3">

            <div
              className="flex rounded-xl border
              border-slate-200 bg-white p-1
              dark:border-white/10 dark:bg-[#14251F]"
            >

              {['month', 'year'].map(option => (

                <button
                  key={option}
                  type="button"
                  aria-pressed={period === option}
                  onClick={() => setPeriod(option)}
                  className={`rounded-lg px-4 py-2
                  text-sm font-medium transition-colors ${
                    period === option
                      ? 'bg-brand text-white dark:bg-emerald-700'
                      : 'text-muted dark:text-slate-300'
                  }`}
                >
                  {option === 'month'
                    ? 'Monthly'
                    : 'Yearly'}
                </button>

              ))}

            </div>

            {period === 'month' && (
              <select
                value={month}
                aria-label="Select month"
                onChange={event =>
                  setMonth(Number(event.target.value))
                }
                className="rounded-xl border border-slate-200
                bg-white px-3 py-3 text-sm
                dark:border-white/10 dark:bg-[#14251F]"
              >
                {MONTHS.map((name, index) => (
                  <option key={name} value={index + 1}>
                    {name}
                  </option>
                ))}
              </select>
            )}

            <select
              value={year}
              aria-label="Select year"
              onChange={event =>
                setYear(Number(event.target.value))
              }
              className="rounded-xl border border-slate-200
              bg-white px-3 py-3 text-sm
              dark:border-white/10 dark:bg-[#14251F]"
            >
              {availableYears.map(option => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={loading}
              onClick={refreshDashboard}
              aria-label="Refresh dashboard"
              className="rounded-xl border border-slate-200
              bg-white p-3 transition-colors
              hover:bg-emerald-50 dark:border-white/10
              dark:bg-[#14251F] dark:hover:bg-[#213C32]"
            >
              <RefreshCw
                size={18}
                className={loading ? 'animate-spin' : ''}
              />
            </button>

          </div>

        </div>

        {/* Selected period */}

        <div className="flex flex-wrap items-center gap-3">

          <span
            className="flex items-center gap-2 text-sm
            text-muted dark:text-slate-300"
          >
            <CalendarDays size={17} />

            {periodLabel}
          </span>

          {isReadOnly && (
            <span
              className="flex items-center gap-1.5
              rounded-full bg-amber-100 px-3 py-1.5
              text-xs font-semibold text-amber-800"
            >
              <ShieldCheck size={14} />

              Read-only access
            </span>
          )}

        </div>

        {/* Loading state */}

        {loading && <DashboardSkeleton />}

        {/* Error state */}

        {!loading && error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200
            bg-red-50 p-6 text-red-800"
          >

            <div className="flex items-center gap-2">
              <CircleAlert size={20} />

              <p className="font-semibold">
                Unable to load dashboard
              </p>
            </div>

            <p className="mt-2 text-sm">
              {error}
            </p>

            <button
              type="button"
              onClick={refreshDashboard}
              className="mt-4 rounded-lg bg-red-700
              px-4 py-2 text-sm text-white"
            >
              Try again
            </button>

          </div>
        )}

        {/* Dashboard data */}

        {!loading && !error && analytics && (
          <>

            {/* Financial summary cards */}

            <div
              className="grid grid-cols-1 gap-5
              sm:grid-cols-2 xl:grid-cols-4"
            >

              {cards.map(card => (
                <StatCard
                  key={card.title}
                  {...card}
                />
              ))}

            </div>

            {/* Empty state */}

            {summary.transactionCount === 0 && (
              <div
                className="rounded-2xl border
                border-emerald-200 bg-emerald-50
                p-5 text-sm text-emerald-900
                dark:border-emerald-900
                dark:bg-emerald-950
                dark:text-emerald-200"
              >
                No transactions recorded for this period.
                Select another month or year to explore
                your financial history.
              </div>
            )}

            <ExpenseReview review={analytics.review} />

           {/* Financial intelligence */}

{period === 'month' && previousAnalytics && (

  <FinancialInsights
    key={`${year}-${month}`}
    currentAnalytics={analytics}
    previousAnalytics={previousAnalytics}
    year={year}
    month={month}
  />

)}

{period === 'month' && insightsError && (

  <div
    className="rounded-xl border border-amber-200
    bg-amber-50 p-4 text-sm text-amber-800"
  >
    {insightsError}
  </div>

)}

{/* Charts */}

<Suspense fallback={<p role="status">Loading charts…</p>}>
  <FinancialCharts analytics={analytics} />
</Suspense>

            {/* Transactions */}

            <RecentTransactions
              transactions={transactions}
            />

          </>
        )}

      </div>

    </DashboardLayout>
  )
}