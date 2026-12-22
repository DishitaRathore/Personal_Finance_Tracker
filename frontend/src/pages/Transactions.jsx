import {
  useState,
  useEffect,
  useCallback
} from 'react'

import {
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  LoaderCircle,
  ShieldCheck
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
  const { request, isReadOnly } = useAuth()

  const { privacyMode } = useTheme()

  const [transactions, setTransactions] = useState([])
  const [categories, setCategories] = useState([])

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  const [kind, setKind] = useState('')
  const [categoryId, setCategoryId] = useState('')

  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 0
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showForm, setShowForm] = useState(false)

  const [editingTransaction, setEditingTransaction] =
    useState(null)

  const [selectedTransaction, setSelectedTransaction] =
    useState(null)

  const [refreshKey, setRefreshKey] = useState(0)

  // Retrieve available categories

  useEffect(() => {
    let active = true

    async function loadCategories() {
      try {
        const response = await request('/categories')

        if (active) {
          setCategories(response.categories)
        }
      } catch (err) {
        if (active) {
          setError(err.message)
        }
      }
    }

    loadCategories()

    return () => {
      active = false
    }
  }, [request, refreshKey])

  // Debounced search

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, 400)

    return () => clearTimeout(timer)
  }, [search])

  // Retrieve transactions

  useEffect(() => {
    let active = true

    async function loadTransactions() {
      if (from && to && from > to) {
        setError('Start date cannot be after end date.')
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
          `/transactions?${params}`
        )

        if (!active) return

        if (
          response.pagination.totalPages > 0 &&
          page > response.pagination.totalPages
        ) {
          setPage(response.pagination.totalPages)
          return
        }

        setTransactions(response.transactions)

        setPagination(response.pagination)

      } catch (err) {
        if (active) {
          setError(err.message)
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
    refreshKey
  ])

  const clearFilters = useCallback(() => {
    setSearch('')
    setDebouncedSearch('')
    setKind('')
    setCategoryId('')
    setFrom('')
    setTo('')
    setPage(1)
  }, [])

  const handleAdd = useCallback(() => {
    setEditingTransaction(null)
    setShowForm(true)
  }, [])

  const handleCloseForm = useCallback(() => {
    setShowForm(false)
    setEditingTransaction(null)
  }, [])

  const handleSuccess = useCallback(() => {
    setShowForm(false)
    setEditingTransaction(null)
    setSelectedTransaction(null)

    setPage(1)

    setRefreshKey(previous => previous + 1)
  }, [])

  const handleEdit = useCallback(() => {
    setEditingTransaction(selectedTransaction)

    setSelectedTransaction(null)

    setShowForm(true)
  }, [selectedTransaction])

  const handleDelete = useCallback(() => {
    setSelectedTransaction(null)

    setRefreshKey(previous => previous + 1)
  }, [])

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

            <h1 className="text-3xl font-bold tracking-tight">
              Transactions
            </h1>

            <p className="muted-text mt-2">
              Manage your income and expenses.
            </p>

          </div>

          {!isReadOnly ? (

            <button
              type="button"
              onClick={handleAdd}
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

        {/* Filters */}

        <section className="dashboard-card space-y-4 p-5">

          <div
            className="grid grid-cols-1 gap-4
            md:grid-cols-2 xl:grid-cols-4"
          >

            {/* Search */}

            <div className="relative md:col-span-2">

              <Search
                size={18}
                className="absolute left-4 top-1/2
                -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                aria-label="Search transactions"
                placeholder="Search descriptions or categories..."
                value={search}
                maxLength={100}
                onChange={event => setSearch(event.target.value)}
                className="dashboard-input pl-11"
              />

            </div>

            {/* Transaction type */}

            <select
              aria-label="Filter transaction type"
              value={kind}
              onChange={event => {
                setKind(event.target.value)
                setPage(1)
              }}
              className="dashboard-input"
            >

              <option value="">All types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>

            </select>

            {/* Category */}

            <select
              aria-label="Filter category"
              value={categoryId}
              onChange={event => {
                setCategoryId(event.target.value)
                setPage(1)
              }}
              className="dashboard-input"
            >

              <option value="">All categories</option>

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

          {/* Date range */}

          <div
            className="flex flex-col gap-4
            md:flex-row md:items-end"
          >

            <div className="flex-1">

              <label htmlFor="from-date" className="field-label">
                From
              </label>

              <input
                id="from-date"
                type="date"
                value={from}
                onChange={event => {
                  setFrom(event.target.value)
                  setPage(1)
                }}
                className="dashboard-input"
              />

            </div>

            <div className="flex-1">

              <label htmlFor="to-date" className="field-label">
                To
              </label>

              <input
                id="to-date"
                type="date"
                value={to}
                onChange={event => {
                  setTo(event.target.value)
                  setPage(1)
                }}
                className="dashboard-input"
              />

            </div>

            <button
              type="button"
              onClick={clearFilters}
              className="secondary-btn flex items-center
              justify-center gap-2"
            >

              <RotateCcw size={16} />

              Clear filters

            </button>

          </div>

        </section>

        {/* Transaction history */}

        <section className="dashboard-card overflow-hidden">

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
                {privacyMode
                  ? 'Private financial records'
                  : `${pagination.total} matching transactions`}
              </p>
            </div>

            <select
              aria-label="Transactions per page"
              value={pageSize}
              onChange={event => {
                setPageSize(Number(event.target.value))
                setPage(1)
              }}
              className="dashboard-input w-auto"
            >

              <option value={10}>10 per page</option>
              <option value={20}>20 per page</option>
              <option value={50}>50 per page</option>
              <option value={100}>100 per page</option>

            </select>

          </div>

          {loading ? (

            <div className="flex justify-center py-20">

              <LoaderCircle
                size={32}
                className="animate-spin text-emerald-600"
              />

            </div>

          ) : error ? (

            <div className="p-8 text-center">

              <p role="alert" className="text-red-600">
                {error}
              </p>

              <button
                type="button"
                onClick={() => {
                  setRefreshKey(previous => previous + 1)
                }}
                className="secondary-btn mt-4"
              >
                Retry
              </button>

            </div>

          ) : (

            <TransactionTable
              key={`${page}-${pageSize}-${refreshKey}`}
              transactions={transactions}
              onSelect={setSelectedTransaction}
            />

          )}

          {/* Pagination */}

          {!loading && !error && pagination.total > 0 && (

            <div
              className="flex flex-wrap items-center
              justify-between gap-3 border-t
              border-slate-100 p-5 dark:border-white/10"
            >

              <button
                type="button"
                disabled={page <= 1}
                onClick={() =>
                  setPage(previous => previous - 1)
                }
                className="secondary-btn flex items-center gap-1"
              >
                <ChevronLeft size={16} />

                Previous
              </button>

              <span className="muted-text">
                Page {page} of {pagination.totalPages}
              </span>

              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() =>
                  setPage(previous => previous + 1)
                }
                className="secondary-btn flex items-center gap-1"
              >
                Next

                <ChevronRight size={16} />
              </button>

            </div>

          )}

        </section>

      </div>

      {/* Add and edit modal */}

      {showForm && !isReadOnly && (

        <TransactionForm
          transaction={editingTransaction}
          categories={categories}
          onClose={handleCloseForm}
          onSuccess={handleSuccess}
        />

      )}

      {/* Details and delete modal */}

      {selectedTransaction && (

        <TransactionDetails
          transaction={selectedTransaction}
          onClose={() => setSelectedTransaction(null)}
          onEdit={handleEdit}
          onDeleted={handleDelete}
        />

      )}

    </DashboardLayout>
  )
}