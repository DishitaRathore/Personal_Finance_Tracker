import {
  ArrowDownLeft,
  ArrowUpRight,
  ReceiptText
} from 'lucide-react'

import { useTheme } from '../../context/ThemeContext'
import { formatCurrency } from '../../utils/formatCurrency'

function formatDate(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString(
    'en-IN',
    {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }
  )
}

export default function RecentTransactions({
  transactions
}) {
  const { privacyMode } = useTheme()

  return (
    <section
      id="transactions"
      className="scroll-mt-8 rounded-2xl border
      border-black/5 bg-white p-6 shadow-sm
      dark:border-white/10 dark:bg-[#14251F]"
    >

      <h3 className="text-lg font-bold">
        Recent transactions
      </h3>

      <p className="mt-1 text-sm text-muted dark:text-slate-400">
        Latest five transactions in the selected period
      </p>

      {transactions.length === 0 ? (

        <div
          className="flex flex-col items-center
          justify-center gap-3 py-14 text-muted"
        >
          <ReceiptText size={36} />

          <p className="text-sm">
            No transactions recorded yet.
          </p>

        </div>

      ) : (

        <div className="mt-5 divide-y divide-slate-100
          dark:divide-white/10">

          {transactions.map(transaction => {

            const isIncome = transaction.kind === 'income'

            return (
              <div
                key={transaction.id}
                className="flex items-center
                justify-between gap-4 py-4"
              >

                <div className="flex min-w-0 items-center gap-4">

                  <div
                    className={`flex h-11 w-11 shrink-0
                    items-center justify-center rounded-xl ${
                      isIncome
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-rose-100 text-rose-600'
                    }`}
                  >
                    {isIncome
                      ? <ArrowDownLeft size={21} />
                      : <ArrowUpRight size={21} />}
                  </div>

                  <div className="min-w-0">

                    <p className="truncate text-sm font-semibold">
                      {privacyMode
                        ? 'Transaction'
                        : transaction.note ||
                          transaction.categoryName}
                    </p>

                    <p
                      className="mt-1 truncate text-xs
                      text-muted dark:text-slate-400"
                    >
                      {privacyMode
                        ? 'Private'
                        : transaction.categoryName}

                      {' · '}

                      {formatDate(transaction.occurredOn)}
                    </p>

                  </div>

                </div>

                <span
                  className={`shrink-0 text-sm font-bold
                  tabular-nums ${
                    isIncome
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >

                  {privacyMode
                    ? '••••••'
                    : `${isIncome ? '+' : '−'}${formatCurrency(
                        transaction.amountPaise
                      )}`}

                </span>

              </div>
            )
          })}

        </div>

      )}

    </section>
  )
}