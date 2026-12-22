import { useRef } from 'react'

import { useVirtualizer } from '@tanstack/react-virtual'

import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  ReceiptText
} from 'lucide-react'

import { useTheme } from '../../context/ThemeContext'

import {
  formatCurrency
} from '../../utils/formatCurrency'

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

export default function TransactionTable({
  transactions,
  onSelect
}) {
  const scrollRef = useRef(null)

  const { privacyMode } = useTheme()

  const virtualizer = useVirtualizer({
    count: transactions.length,

    getScrollElement: () => scrollRef.current,

    estimateSize: () => 80,

    getItemKey: index => transactions[index].id,

    overscan: 4
  })

  if (transactions.length === 0) {
    return (
      <div
        className="flex flex-col items-center
        justify-center gap-3 py-20 text-center"
      >

        <div
          className="rounded-2xl bg-emerald-50
          p-4 text-emerald-700"
        >
          <ReceiptText size={32} />
        </div>

        <h3 className="text-lg font-semibold">
          No transactions found
        </h3>

        <p className="muted-text">
          Try changing your filters or selecting another date.
        </p>

      </div>
    )
  }

  return (
    <div>

      {/* Column headings */}

      <div
        className="hidden grid-cols-12 gap-3
        border-b border-slate-100 px-5 py-4
        text-xs font-semibold uppercase tracking-wider
        text-slate-500 dark:border-white/10
        dark:text-slate-400 md:grid"
      >

        <span className="col-span-4">
          Description
        </span>

        <span className="col-span-3">
          Category
        </span>

        <span className="col-span-2">
          Date
        </span>

        <span className="col-span-3 text-right">
          Amount
        </span>

      </div>

      {/* Virtualized transaction list */}

      <div
        ref={scrollRef}
        className="max-h-[560px] overflow-y-auto"
      >

        <div
          style={{
            height: `${virtualizer.getTotalSize()}px`,
            position: 'relative',
            width: '100%'
          }}
        >

          {virtualizer.getVirtualItems().map(virtualRow => {

            const transaction = transactions[virtualRow.index]

            const isIncome = transaction.kind === 'income'

            return (
              <button
                type="button"
                key={virtualRow.key}
                onClick={() => onSelect(transaction)}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`
                }}
                className="grid grid-cols-12 items-center
                gap-3 border-b border-slate-100
                px-4 text-left transition-colors
                hover:bg-slate-50 dark:border-white/10
                dark:hover:bg-white/5 md:px-5"
              >

                {/* Description */}

                <div
                  className="col-span-7 flex min-w-0
                  items-center gap-3 md:col-span-4"
                >

                  <div
                    className={`flex h-10 w-10 shrink-0
                    items-center justify-center rounded-xl ${
                      isIncome
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-rose-100 text-rose-600'
                    }`}
                  >

                    {isIncome
                      ? <ArrowDownLeft size={19} />
                      : <ArrowUpRight size={19} />}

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
                      text-slate-500 dark:text-slate-400"
                    >

                      {privacyMode
                        ? 'Private'
                        : transaction.kind === 'income'
                          ? 'Income'
                          : 'Expense'}

                      <span className="md:hidden">
                        {' · '}
                        {formatDate(transaction.occurredOn)}
                      </span>

                    </p>

                  </div>

                </div>

                {/* Category */}

                <div className="col-span-3 hidden md:block">

                  <span
                    className="rounded-full bg-slate-100
                    px-3 py-1.5 text-xs font-medium
                    text-slate-600 dark:bg-white/10
                    dark:text-slate-300"
                  >
                    {privacyMode
                      ? 'Private'
                      : transaction.categoryName}
                  </span>

                </div>

                {/* Date */}

                <div
                  className="col-span-2 hidden text-sm
                  text-slate-500 dark:text-slate-400 md:block"
                >
                  {formatDate(transaction.occurredOn)}
                </div>

                {/* Amount */}

                <div
                  className="col-span-5 flex items-center
                  justify-end gap-2 md:col-span-3"
                >

                  <span
                    className={`text-right text-xs font-bold
                    tabular-nums sm:text-sm ${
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

                  <ChevronRight
                    size={16}
                    className="hidden shrink-0
                    text-slate-400 sm:block"
                  />

                </div>

              </button>
            )
          })}

        </div>

      </div>

    </div>
  )
}