import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts'

import { useMemo } from 'react'

import { useTheme } from '../../context/ThemeContext'
import { formatCurrency } from '../../utils/formatCurrency'

const COLORS = [
  '#16845B',
  '#E5B85C',
  '#6889D7',
  '#E88172',
  '#9674D8',
  '#42B8B0',
  '#D579A0',
  '#82AD52',
  '#DA935A',
  '#678A99',
  '#BC9C72',
  '#5FA476'
]

const compactCurrency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  notation: 'compact',
  maximumFractionDigits: 1
})

function formatAxis(value) {
  return compactCurrency.format(Number(value) / 100)
}

export default function FinancialCharts({ analytics }) {
  const { darkMode, privacyMode } = useTheme()

  const monthlyData = analytics.monthlyTrends

  const categoryData = analytics.categoryBreakdown

  const comparisonData = useMemo(() => {
    return analytics.period === 'month'
      ? analytics.dailyTrends
      : analytics.monthlyTrends
  }, [analytics])

  const textColor = darkMode ? '#B6C9C1' : '#64756E'

  const gridColor = darkMode ? '#30443C' : '#E9EEEB'

  const tooltipStyle = {
    backgroundColor: darkMode ? '#14251F' : '#FFFFFF',
    color: darkMode ? '#FFFFFF' : '#182823',
    border: '1px solid rgba(120,140,130,0.2)',
    borderRadius: '14px',
    fontSize: '13px',
    padding: '12px'
  }

  if (privacyMode) {
    return (
      <section
        id="analytics"
        className="rounded-2xl border border-slate-200
        bg-white p-10 text-center dark:border-white/10
        dark:bg-[#14251F]"
      >
        <h3 className="font-semibold">
          Financial charts are hidden
        </h3>

        <p className="mt-2 text-sm text-muted dark:text-slate-300">
          Turn off privacy mode to view your analytics.
        </p>
      </section>
    )
  }

  return (
    <section id="analytics" className="space-y-6 scroll-mt-8">

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">

        {/* Monthly line chart */}

        <article
          className="min-w-0 rounded-2xl border
          border-black/5 bg-white p-6 shadow-sm
          dark:border-white/10 dark:bg-[#14251F]
          xl:col-span-3"
        >

          <h3 className="text-lg font-bold">
            Spending trends
          </h3>

          <p className="mt-1 text-sm text-muted dark:text-slate-400">
            Monthly expenses throughout {analytics.year}
          </p>

          <div className="mt-7 h-72">

            <ResponsiveContainer width="100%" height="100%">

              <LineChart
                data={monthlyData}
                margin={{ top: 10, right: 15, bottom: 0, left: 0 }}
              >

                <CartesianGrid
                  strokeDasharray="4 4"
                  vertical={false}
                  stroke={gridColor}
                />

                <XAxis
                  dataKey="month"
                  tick={{ fill: textColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />

                <YAxis
                  tickFormatter={formatAxis}
                  tick={{ fill: textColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={65}
                />

                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={value => [
                    formatCurrency(Number(value)),
                    'Expenses'
                  ]}
                />

                <Line
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="#16845B"
                  strokeWidth={3}
                  dot={{
                    r: 3,
                    fill: '#16845B'
                  }}
                  activeDot={{ r: 6 }}
                />

              </LineChart>

            </ResponsiveContainer>

          </div>

        </article>

        {/* Category pie chart */}

        <article
          className="min-w-0 rounded-2xl border
          border-black/5 bg-white p-6 shadow-sm
          dark:border-white/10 dark:bg-[#14251F]
          xl:col-span-2"
        >

          <h3 className="text-lg font-bold">
            Expense breakdown
          </h3>

          <p className="mt-1 text-sm text-muted dark:text-slate-400">
            Where your money goes
          </p>

          {categoryData.length === 0 ? (

            <div
              className="flex h-64 items-center
              justify-center text-sm text-muted"
            >
              No expenses recorded for this period.
            </div>

          ) : (

            <>
              <div className="relative mt-3 h-56">

                <ResponsiveContainer width="100%" height="100%">

                  <PieChart>

                    <Pie
                      data={categoryData}
                      dataKey="amount"
                      nameKey="categoryName"
                      cx="50%"
                      cy="50%"
                      innerRadius="58%"
                      outerRadius="88%"
                      paddingAngle={2}
                      stroke="none"
                    >

                      {categoryData.map((category, index) => (
                        <Cell
                          key={category.categoryId}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}

                    </Pie>

                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={value =>
                        formatCurrency(Number(value))
                      }
                    />

                  </PieChart>

                </ResponsiveContainer>

              </div>

              <div className="mt-3 max-h-44 space-y-3 overflow-y-auto">

                {categoryData.map((category, index) => (

                  <div
                    key={category.categoryId}
                    className="flex items-center justify-between
                    gap-3 text-sm"
                  >

                    <div className="flex items-center gap-2">

                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            COLORS[index % COLORS.length]
                        }}
                      />

                      <span>{category.categoryName}</span>

                    </div>

                    <span className="font-semibold tabular-nums">
                      {category.percentage}%
                    </span>

                  </div>

                ))}

              </div>
            </>

          )}

        </article>

      </div>

      {/* Income versus expenses bar chart */}

      <article
        className="min-w-0 rounded-2xl border
        border-black/5 bg-white p-6 shadow-sm
        dark:border-white/10 dark:bg-[#14251F]"
      >

        <h3 className="text-lg font-bold">
          Income vs expenses
        </h3>

        <p className="mt-1 text-sm text-muted dark:text-slate-400">
          {analytics.period === 'month'
            ? 'Daily comparison for the selected month'
            : 'Monthly comparison for the selected year'}
        </p>

        <div className="mt-7 h-80">

          <ResponsiveContainer width="100%" height="100%">

            <BarChart
              data={comparisonData}
              margin={{ top: 10, right: 15, bottom: 0, left: 0 }}
            >

              <CartesianGrid
                strokeDasharray="4 4"
                vertical={false}
                stroke={gridColor}
              />

              <XAxis
                dataKey={
                  analytics.period === 'month'
                    ? 'day'
                    : 'month'
                }
                tick={{ fill: textColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                tickFormatter={formatAxis}
                tick={{ fill: textColor, fontSize: 11 }}
                width={65}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip
                contentStyle={tooltipStyle}
                formatter={value =>
                  formatCurrency(Number(value))
                }
              />

              <Legend
                wrapperStyle={{ fontSize: '13px' }}
              />

              <Bar
                dataKey="income"
                name="Income"
                fill="#16845B"
                radius={[5, 5, 0, 0]}
              />

              <Bar
                dataKey="expenses"
                name="Expenses"
                fill="#E88172"
                radius={[5, 5, 0, 0]}
              />

            </BarChart>

          </ResponsiveContainer>

        </div>

      </article>

    </section>
  )
}