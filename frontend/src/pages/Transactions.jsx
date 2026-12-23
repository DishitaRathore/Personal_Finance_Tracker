import {
  useState,
  useEffect,
  useCallback,
  useMemo
} from 'react'

import { useSearchParams } from 'react-router-dom'

import {
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  LoaderCircle,
  ShieldCheck,
  SlidersHorizontal,
  CircleAlert,
  RefreshCw,
  Sparkles
} from 'lucide-react'

import DashboardLayout from '../layouts/DashboardLayout'

import TransactionForm from
  '../components/transactions/TransactionForm'

import TransactionTable from
  '../components/transactions/TransactionTable'

import TransactionDetails from
  '../components/transactions/TransactionDetails'

import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

export default function Transactions() {

  // Authentication and theme

  const { request, isReadOnly } = useAuth()

  const { privacyMode } = useTheme()

  // URL-based filters

  const [searchParams, setSearchParams] = useSearchParams()

  const kind = searchParams.get('kind') || ''

  const categoryId = searchParams.get('categoryId') || ''

  const from = searchParams.get('from') || ''

  const to = searchParams.get('to') || ''

  const debouncedSearch = searchParams.get('q') || ''

  const pageParam = Number(searchParams.get('page'))

  const page =
    Number.isInteger(pageParam) && pageParam > 0
      ? pageParam
      : 1

  const pageSizeParam = Number(
    searchParams.get('pageSize')
  )

  const pageSize = [10, 20, 50, 100].includes(pageSizeParam)
    ? pageSizeParam
    : 20

  // Transaction data

  const [transactions, setTransactions] = useState([])

  const [categories, setCategories] = useState([])

  // Search input

  const [search, setSearch] = useState(debouncedSearch)

  // Pagination

  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 0,
    page: 1,
    pageSize: 20
  })

  // Loading and errors

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')

  const [categoryError, setCategoryError] = useState('')

  const [categoryLoading, setCategoryLoading] =
    useState(true)

  // Modal states

  const [showForm, setShowForm] = useState(false)

  const [editingTransaction, setEditingTransaction] =
    useState(null)

  const [selectedTransaction, setSelectedTransaction] =
    useState(null)

  // Refresh states

  const [refreshKey, setRefreshKey] = useState(0)

  const [categoryRefreshKey, setCategoryRefreshKey] =
    useState(0)

  // Update filters and keep URL synchronized

  const updateFilter = useCallback(
    (key, value) => {
      setSearchParams(
        previous => {
          const params = new URLSearchParams(previous)

          if (value !== '' && value !== null) {
            params.set(key, String(value))
          } else {
            params.delete(key)
          }

          if (key !== 'page') {
            params.delete('page')
          }

          return params
        },
        {
          replace: key === 'q'
        }
      )
    },
    [setSearchParams]
  )

  // Keep search input synchronized with browser navigation

  useEffect(() => {
    setSearch(debouncedSearch)
  }, [debouncedSearch])

  // Debounced search

  useEffect(() => {
    const trimmedSearch = search.trim()

    if (trimmedSearch === debouncedSearch) {
      return
    }

    const timer = setTimeout(() => {
      updateFilter('q', trimmedSearch)
    }, 400)

    return () => clearTimeout(timer)

  }, [
    search,
    debouncedSearch,
    updateFilter
  ])

  // Retrieve categories

  useEffect(() => {
    let active = true

    async function loadCategories() {
      setCategoryLoading(true)
      setCategoryError('')

      try {
        const response = await request('/categories')

        if (!active) return

        setCategories(response.categories)

      } catch (err) {
        if (!active) return

        setCategoryError(
          err.message || 'Unable to load categories'
        )
      } finally {
        if (active) {
          setCategoryLoading(false)
        }
      }
    }

    loadCategories()

    return () => {
      active = false
    }

  }, [request, categoryRefreshKey])

  // Retrieve transactions

  useEffect(() => {
    let active = true

    async function loadTransactions() {
      if (from && to && from > to) {
        setError(
          'Start date cannot be after the end date.'
        )

        setLoading(false)

        return
      }

      setLoading(true)
      setError('')

      try {
        const params = new URLSearchParams({
          page: String(page),
          pageSize: String(pageSize)
        })

        if (debouncedSearch) {
          params.set('q', debouncedSearch)
        }

        if (kind) {
          params.set('kind', kind)
        }

        if (categoryId) {
          params.set('categoryId', categoryId)
        }

        if (from) {
          params.set('from', from)
        }

        if (to) {
          params.set('to', to)
        }

        const response = await request(
          `/transactions?${params.toString()}`
        )

        if (!active) return

        const maximumPage = Math.max(
          1,
          response.pagination.totalPages
        )

        // Handle deleted records on the last page

        if (page > maximumPage) {
          setSearchParams(
            previous => {
              const next = new URLSearchParams(previous)

              if (maximumPage === 1) {
                next.delete('page')
              } else {
                next.set('page', String(maximumPage))
              }

              return next
            },
            { replace: true }
          )

          return
        }

        setTransactions(response.transactions)

        setPagination(response.pagination)

      } catch (err) {
        if (!active) return

        if (err.status === 429) {
          setError(
            'Too many requests. Please try again later.'
          )
        } else {
          setError(
            err.message || 'Unable to retrieve transactions.'
          )
        }

      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadTransactions()

    return () => {
      active = false
    }

  }, [
    request,
    page,
    pageSize,
    debouncedSearch,
    kind,
    categoryId,
    from,
    to,
    refreshKey,
    setSearchParams
  ])

  // Identify the selected category

  const selectedCategory = useMemo(() => {
    return categories.find(
      category => String(category.id) === categoryId
    )
  }, [categories, categoryId])

  // Check whether filters are applied

  const hasActiveFilters = Boolean(
    debouncedSearch ||
    search ||
    kind ||
    categoryId ||
    from ||
    to
  )

  // Detect a category and date-specific view

  const hasCategoryComparison = Boolean(
    categoryId &&
    from &&
    to &&
    kind === 'expense'
  )

  // Calculate amounts for the currently displayed page

  const pageSummary = useMemo(() => {
    return transactions.reduce(
      (summary, transaction) => {
        const amount = Number(transaction.amountPaise)

        if (transaction.kind === 'income') {
          summary.income += amount
        } else {
          summary.expenses += amount
        }

        return summary
      },
      {
        income: 0,
        expenses: 0
      }
    )
  }, [transactions])

  // Currency formatting

  const formatAmount = useCallback(amountPaise => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amountPaise / 100)
  }, [])

  // Clear all filters

  const clearFilters = useCallback(() => {
    setSearch('')

    setSearchParams({}, {
      replace: true
    })

    setError('')
  }, [setSearchParams])

  // Refresh transactions

  const refreshTransactions = useCallback(() => {
    setRefreshKey(previous => previous + 1)
  }, [])

  // Open add transaction modal

  const handleAdd = useCallback(() => {
    if (isReadOnly) return

    setEditingTransaction(null)

    setShowForm(true)
  }, [isReadOnly])

  // Close transaction modal

  const handleCloseForm = useCallback(() => {
    setShowForm(false)

    setEditingTransaction(null)
  }, [])

  // Successful creation or update

  const handleSuccess = useCallback(() => {
    setShowForm(false)

    setEditingTransaction(null)

    setSelectedTransaction(null)

    if (page !== 1) {
      updateFilter('page', 1)
    } else {
      setRefreshKey(previous => previous + 1)
    }

  }, [page, updateFilter])

  // Open edit transaction modal

  const handleEdit = useCallback(() => {
    if (isReadOnly || !selectedTransaction) return

    setEditingTransaction(selectedTransaction)

    setSelectedTransaction(null)

    setShowForm(true)

  }, [selectedTransaction, isReadOnly])

  // Successful deletion

  const handleDelete = useCallback(() => {
    setSelectedTransaction(null)

    setRefreshKey(previous => previous + 1)
  }, [])

  // Close transaction details

  const handleCloseDetails = useCallback(() => {
    setSelectedTransaction(null)
  }, [])

  // Pagination controls

  const handlePreviousPage = useCallback(() => {
    if (page > 1) {
      updateFilter('page', page - 1)
    }
  }, [page, updateFilter])

  const handleNextPage = useCallback(() => {
    if (page < pagination.totalPages) {
      updateFilter('page', page + 1)
    }
  }, [page, pagination.totalPages, updateFilter])

  return (
    <DashboardLayout>

      <div className="space-y-7">

        {/* Page header */}

        <div
          className="flex flex-col gap-4
          sm:flex-row sm:items-center
          sm:justify-between"
        >

          <div>

            <h1
              className="text-3xl font-bold
              tracking-tight sm:text-4xl"
            >
              Transactions
            </h1>

            <p className="muted-text mt-2">
              Track and manage your financial activity.
            </p>

          </div>

          <div className="flex flex-wrap items-center gap-3">

            {/* Refresh button */}

            <button
              type="button"
              onClick={refreshTransactions}
              disabled={loading}
              aria-label="Refresh transactions"
              className="secondary-btn flex items-center
              justify-center gap-2"
            >
              <RefreshCw
                size={18}
                className={loading ? 'animate-spin' : ''}
              />
            </button>

            {/* Add transaction button */}

            {!isReadOnly ? (

              <button
                type="button"
                onClick={handleAdd}
                disabled={
                  categoryLoading ||
                  categories.length === 0
                }
                className="primary-btn flex items-center
                justify-center gap-2"
              >

                <Plus size={19} />

                Add transaction

              </button>

            ) : (

              <span
                className="flex w-fit items-center gap-2
                rounded-full bg-amber-100 px-4 py-2
                text-sm font-semibold text-amber-800"
              >

                <ShieldCheck size={17} />

                Read-only access

              </span>

            )}

          </div>

        </div>

        {/* Category drill-down banner */}

        {hasCategoryComparison && selectedCategory && (
          <div
            className="flex flex-col gap-4 rounded-2xl
            border border-emerald-200 bg-emerald-50
            p-5 dark:border-emerald-900
            dark:bg-emerald-950/50
            sm:flex-row sm:items-center
            sm:justify-between"
          >

            <div className="flex items-start gap-3">

              <div
                className="rounded-xl bg-emerald-100
                p-2.5 text-emerald-700"
              >
                <Sparkles size={21} />
              </div>

              <div>

                <h3
                  className="font-semibold text-emerald-900
                  dark:text-emerald-200"
                >
                  {privacyMode
                    ? 'Filtered financial records'
                    : `${selectedCategory.name} spending`}
                </h3>

                <p
                  className="mt-1 text-sm text-emerald-700
                  dark:text-emerald-300"
                >
                  Showing expenses from {from} to {to}.
                </p>

              </div>

            </div>

            <button
              type="button"
              onClick={clearFilters}
              className="text-sm font-semibold
              text-emerald-800 hover:underline
              dark:text-emerald-200"
            >
              View all transactions
            </button>

          </div>
        )}

        {/* Category loading error */}

        {categoryError && (

          <div
            role="alert"
            className="flex flex-wrap items-center
            justify-between gap-3 rounded-xl
            border border-amber-200 bg-amber-50
            p-4 text-sm text-amber-800"
          >

            <div className="flex items-center gap-2">

              <CircleAlert size={18} />

              {categoryError}

            </div>

            <button
              type="button"
              onClick={() =>
                setCategoryRefreshKey(previous => previous + 1)
              }
              className="font-semibold underline"
            >
              Retry
            </button>

          </div>

        )}

        {/* Filters section */}

        <section className="dashboard-card space-y-5 p-5">

          <div className="flex items-center justify-between">

            <div className="flex items-center gap-2">

              <SlidersHorizontal
                size={18}
                className="text-emerald-600"
              />

              <h2 className="font-semibold">
                Search and filters
              </h2>

            </div>

            {hasActiveFilters && (

              <button
                type="button"
                onClick={clearFilters}
                className="flex items-center gap-1.5
                text-sm font-semibold text-emerald-700
                hover:underline dark:text-emerald-400"
              >
                <RotateCcw size={15} />

                Clear all
              </button>

            )}

          </div>

          {/* Search and transaction filters */}

          <div
            className="grid grid-cols-1 gap-4
            md:grid-cols-2 xl:grid-cols-4"
          >

            {/* Search */}

            <div className="relative md:col-span-2">

              <Search
                size={18}
                className="pointer-events-none absolute
                left-4 top-1/2 -translate-y-1/2
                text-slate-400"
              />

              <input
                type="search"
                aria-label="Search transactions"
                placeholder="Search descriptions or categories..."
                value={search}
                maxLength={100}
                onChange={event =>
                  setSearch(event.target.value)
                }
                className="dashboard-input pl-11"
              />

            </div>

            {/* Transaction type */}

            <select
              aria-label="Filter transaction type"
              value={kind}
              onChange={event =>
                updateFilter('kind', event.target.value)
              }
              className="dashboard-input"
            >

              <option value="">
                All types
              </option>

              <option value="income">
                Income
              </option>

              <option value="expense">
                Expense
              </option>

            </select>

            {/* Category */}

            <select
              aria-label="Filter category"
              value={categoryId}
              disabled={categoryLoading}
              onChange={event =>
                updateFilter('categoryId', event.target.value)
              }
              className="dashboard-input"
            >

              <option value="">
                {categoryLoading
                  ? 'Loading categories...'
                  : 'All categories'}
              </option>

              {categories.map(category => (

                <option
                  key={category.id}
                  value={category.id}
                >
                  {category.name}
                </option>

              ))}

            </select>

          </div>

          {/* Date filters */}

          <div
            className="grid grid-cols-1 gap-4
            md:grid-cols-2"
          >

            <div>

              <label
                htmlFor="from-date"
                className="field-label"
              >
                From date
              </label>

              <input
                id="from-date"
                type="date"
                value={from}
                max={to || undefined}
                onChange={event =>
                  updateFilter('from', event.target.value)
                }
                className="dashboard-input"
              />

            </div>

            <div>

              <label
                htmlFor="to-date"
                className="field-label"
              >
                To date
              </label>

              <input
                id="to-date"
                type="date"
                value={to}
                min={from || undefined}
                onChange={event =>
                  updateFilter('to', event.target.value)
                }
                className="dashboard-input"
              />

            </div>

          </div>

        </section>

        {/* Current page summary */}

        {!loading &&
          !error &&
          transactions.length > 0 && (

            <div
              className="grid grid-cols-1 gap-4
              sm:grid-cols-3"
            >

              {/* Income */}

              <div className="dashboard-card p-5">

                <p className="muted-text">
                  Income on this page
                </p>

                <p
                  className="mt-2 text-xl font-bold
                  tabular-nums text-emerald-600
                  dark:text-emerald-400"
                >
                  {privacyMode
                    ? '••••••'
                    : formatAmount(pageSummary.income)}
                </p>

              </div>

              {/* Expenses */}

              <div className="dashboard-card p-5">

                <p className="muted-text">
                  Expenses on this page
                </p>

                <p
                  className="mt-2 text-xl font-bold
                  tabular-nums text-rose-600
                  dark:text-rose-400"
                >
                  {privacyMode
                    ? '••••••'
                    : formatAmount(pageSummary.expenses)}
                </p>

              </div>

              {/* Net amount */}

              <div className="dashboard-card p-5">

                <p className="muted-text">
                  Net amount on this page
                </p>

                <p
                  className="mt-2 text-xl font-bold
                  tabular-nums"
                >
                  {privacyMode
                    ? '••••••'
                    : formatAmount(
                        pageSummary.income -
                        pageSummary.expenses
                      )}
                </p>

              </div>

            </div>

          )}

        {/* Transaction history */}

        <section className="dashboard-card overflow-hidden">

          {/* Table header */}

          <div
            className="flex flex-wrap items-center
            justify-between gap-3 border-b
            border-slate-100 p-5 dark:border-white/10"
          >

            <div>

              <h2 className="text-lg font-bold">
                Transaction history
              </h2>

              <p className="muted-text mt-1">

                {loading
                  ? 'Loading transactions...'
                  : privacyMode
                    ? 'Private financial records'
                    : `${pagination.total} matching transactions`}

              </p>

            </div>

            {/* Page size */}

            <div className="flex items-center gap-3">

              <span
                className="hidden text-sm text-slate-500
                dark:text-slate-400 sm:inline"
              >
                Show
              </span>

              <select
                aria-label="Transactions per page"
                value={pageSize}
                onChange={event =>
                  updateFilter(
                    'pageSize',
                    event.target.value
                  )
                }
                className="dashboard-input w-auto"
              >

                <option value={10}>
                  10 per page
                </option>

                <option value={20}>
                  20 per page
                </option>

                <option value={50}>
                  50 per page
                </option>

                <option value={100}>
                  100 per page
                </option>

              </select>

            </div>

          </div>

          {/* Loading state */}

          {loading ? (

            <div
              role="status"
              className="flex flex-col items-center
              justify-center gap-4 py-20"
            >

              <LoaderCircle
                size={32}
                className="animate-spin text-emerald-600"
              />

              <p className="muted-text">
                Retrieving transactions...
              </p>

            </div>

          ) : error ? (

            /* Error state */

            <div
              role="alert"
              className="flex flex-col items-center
              justify-center gap-4 p-10 text-center"
            >

              <div
                className="rounded-2xl bg-red-50
                p-4 text-red-600"
              >
                <CircleAlert size={28} />
              </div>

              <h3 className="font-semibold">
                Unable to load transactions
              </h3>

              <p className="text-sm text-red-600">
                {error}
              </p>

              <div className="flex flex-wrap gap-3">

                <button
                  type="button"
                  onClick={refreshTransactions}
                  className="secondary-btn"
                >
                  Try again
                </button>

                {hasActiveFilters && (

                  <button
                    type="button"
                    onClick={clearFilters}
                    className="primary-btn"
                  >
                    Clear filters
                  </button>

                )}

              </div>

            </div>

          ) : (

            /* Virtualized transaction table */

            <TransactionTable
              key={`${page}-${pageSize}-${refreshKey}`}
              transactions={transactions}
              onSelect={setSelectedTransaction}
            />

          )}

          {/* Pagination */}

          {!loading &&
            !error &&
            pagination.total > 0 && (

              <div
                className="flex flex-wrap items-center
                justify-between gap-4 border-t
                border-slate-100 p-5 dark:border-white/10"
              >

                <div className="muted-text">

                  {privacyMode ? (

                    <span>
                      Page {page}
                    </span>

                  ) : (

                    <span>
                      Showing{' '}
                      <strong>
                        {(page - 1) * pageSize + 1}
                      </strong>

                      {' '}–{' '}

                      <strong>
                        {Math.min(
                          page * pageSize,
                          pagination.total
                        )}
                      </strong>

                      {' '}of{' '}

                      <strong>
                        {pagination.total}
                      </strong>

                    </span>

                  )}

                </div>

                <div className="flex items-center gap-3">

                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={handlePreviousPage}
                    className="secondary-btn flex
                    items-center gap-1"
                  >

                    <ChevronLeft size={16} />

                    <span className="hidden sm:inline">
                      Previous
                    </span>

                    <span className="sr-only sm:hidden">
                      Previous page
                    </span>

                  </button>

                  <span
                    className="text-sm font-semibold
                    tabular-nums"
                  >
                    {page} / {pagination.totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={handleNextPage}
                    className="secondary-btn flex
                    items-center gap-1"
                  >

                    <span className="hidden sm:inline">
                      Next
                    </span>

                    <span className="sr-only sm:hidden">
                      Next page
                    </span>

                    <ChevronRight size={16} />

                  </button>

                </div>

              </div>

            )}

        </section>

        {/* Read-only information */}

        {isReadOnly && (

          <div
            className="flex items-start gap-3
            rounded-2xl border border-amber-200
            bg-amber-50 p-5 text-sm text-amber-800
            dark:border-amber-900
            dark:bg-amber-950/40 dark:text-amber-200"
          >

            <ShieldCheck
              size={20}
              className="shrink-0"
            />

            <div>

              <p className="font-semibold">
                Read-only account
              </p>

              <p className="mt-1 leading-6">
                You can view, search and filter your transactions.
                Adding, editing and deleting financial records
                is restricted for this account.
              </p>

            </div>

          </div>

        )}

      </div>

      {/* Add and edit transaction modal */}

      {showForm && !isReadOnly && (

        <TransactionForm
          transaction={editingTransaction}
          categories={categories}
          onClose={handleCloseForm}
          onSuccess={handleSuccess}
        />

      )}

      {/* Transaction details and deletion modal */}

      {selectedTransaction && (

        <TransactionDetails
          transaction={selectedTransaction}
          onClose={handleCloseDetails}
          onEdit={handleEdit}
          onDeleted={handleDelete}
        />

      )}

    </DashboardLayout>
  )
}