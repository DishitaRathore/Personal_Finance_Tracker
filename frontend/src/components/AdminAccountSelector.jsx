import {
  useState,
  useEffect,
  useCallback
} from 'react'

import {
  ShieldCheck,
  Search,
  UserRound,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  CircleAlert,
  Check,
  X
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'

import { useTheme } from '../context/ThemeContext'

export default function AdminAccountSelector() {

  const {
    user,
    request,
    isAdmin,
    activeAccount,
    isManagingOtherAccount,
    selectAccount,
    resetAccount
  } = useAuth()

  const { privacyMode } = useTheme()

  const [accounts, setAccounts] = useState([])

  const [search, setSearch] = useState('')

  const [debouncedSearch, setDebouncedSearch] =
    useState('')

  const [page, setPage] = useState(1)

  const [totalPages, setTotalPages] = useState(1)

  const [loading, setLoading] = useState(false)

  const [error, setError] = useState('')

  const [open, setOpen] = useState(false)

  const [refreshKey, setRefreshKey] = useState(0)

  // Debounced account search

  useEffect(() => {

    const timer = setTimeout(() => {

      setDebouncedSearch(search.trim())

      setPage(1)

    }, 350)

    return () => clearTimeout(timer)

  }, [search])

  // Close account selector in privacy mode

  useEffect(() => {

    if (privacyMode) {
      setOpen(false)
      setSearch('')
    }

  }, [privacyMode])

  // Fetch user directory

  useEffect(() => {

    if (!isAdmin || !open || privacyMode) {
      return
    }

    let active = true

    async function loadAccounts() {

      setLoading(true)
      setError('')

      try {

        const params = new URLSearchParams({
          page: String(page),
          pageSize: '10'
        })

        if (debouncedSearch) {
          params.set('q', debouncedSearch)
        }

        const response = await request(
          `/users?${params.toString()}`
        )

        if (!active) return

        setAccounts(response.users)

        setTotalPages(
          Math.max(1, response.pagination.totalPages)
        )

      } catch (err) {

        if (active) {
          setError(
            err.message || 'Unable to retrieve accounts'
          )
        }

      } finally {

        if (active) {
          setLoading(false)
        }

      }
    }

    loadAccounts()

    return () => {
      active = false
    }

  }, [
    isAdmin,
    open,
    privacyMode,
    debouncedSearch,
    page,
    request,
    refreshKey
  ])

  // Select financial account

  const handleSelect = useCallback(account => {

    selectAccount(account)

    setOpen(false)

    setSearch('')

    setDebouncedSearch('')

    setPage(1)

  }, [selectAccount])

  // Return to administrator's own account

  const handleReset = useCallback(() => {

    resetAccount()

    setOpen(false)

    setSearch('')

    setDebouncedSearch('')

    setPage(1)

  }, [resetAccount])

  if (!isAdmin) {
    return null
  }

  return (
    <div
      className="bg-[#F5F7F5] px-5 pt-5
      dark:bg-[#0C1714] lg:ml-64
      sm:px-8 xl:px-10"
    >

      <section
        className={`mx-auto max-w-[1520px]
        rounded-2xl border p-5 ${
          isManagingOtherAccount
            ? 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40'
            : 'border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-[#143C30]'
        }`}
      >

        {/* Account header */}

        <div
          className="flex flex-col justify-between
          gap-4 xl:flex-row xl:items-center"
        >

          <div className="flex items-start gap-3">

            <div
              className={`rounded-xl p-3 ${
                isManagingOtherAccount
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >

              <ShieldCheck size={22} />

            </div>

            <div className="min-w-0">

              <p
                className="text-xs font-bold uppercase
                tracking-wider text-slate-500
                dark:text-slate-300"
              >
                Administrator workspace
              </p>

              <h2
                className="mt-1 break-all text-lg
                font-bold text-ink dark:text-white"
              >
                {privacyMode
                  ? 'Private account'
                  : activeAccount?.email}
              </h2>

              <p
                className="mt-1 text-sm text-slate-600
                dark:text-slate-300"
              >

                {isManagingOtherAccount
                  ? 'Managing another user’s financial records'
                  : 'Viewing your personal financial records'}

              </p>

            </div>

          </div>

          {/* Account actions */}

          <div className="flex flex-wrap gap-3">

            {!privacyMode && (

              <button
                type="button"
                onClick={() =>
                  setOpen(previous => !previous)
                }
                aria-expanded={open}
                className="primary-btn flex
                items-center justify-center gap-2"
              >

                {open
                  ? <X size={17} />
                  : <UserRound size={17} />}

                {open ? 'Close selector' : 'Switch account'}

              </button>

            )}

            {isManagingOtherAccount && (

              <button
                type="button"
                onClick={handleReset}
                className="secondary-btn flex
                items-center justify-center gap-2"
              >

                <RotateCcw size={16} />

                Return to my account

              </button>

            )}

          </div>

        </div>

        {/* Warning for another user's data */}

        {isManagingOtherAccount && (

          <div
            role="status"
            className="mt-4 flex items-start gap-2
            rounded-xl bg-amber-100/80 p-3
            text-sm text-amber-900
            dark:bg-amber-900/40 dark:text-amber-200"
          >

            <CircleAlert
              size={18}
              className="mt-0.5 shrink-0"
            />

            <span>

              Changes to transactions will affect the
              selected account.

              {!privacyMode && (
                <>
                  {' '}Current account ID:
                  {' '}#{activeAccount.id}.
                </>
              )}

            </span>

          </div>

        )}

        {/* Privacy warning */}

        {privacyMode && (

          <p
            className="mt-3 text-sm text-slate-600
            dark:text-slate-300"
          >
            Turn off privacy mode to select or identify accounts.
          </p>

        )}

        {/* Account directory */}

        {open && !privacyMode && (

          <div
            className="mt-5 rounded-2xl border
            border-black/5 bg-white p-4
            dark:border-white/10 dark:bg-[#14251F]
            dark:text-white"
          >

            <div className="relative">

              <Search
                size={18}
                className="pointer-events-none absolute
                left-4 top-1/2 -translate-y-1/2
                text-slate-400"
              />

              <input
                type="search"
                placeholder="Search accounts by email..."
                aria-label="Search accounts"
                value={search}
                maxLength={100}
                onChange={event =>
                  setSearch(event.target.value)
                }
                className="dashboard-input pl-11"
              />

            </div>

            {/* Loading state */}

            {loading ? (

              <div className="flex justify-center py-8">

                <LoaderCircle
                  size={25}
                  className="animate-spin text-emerald-600"
                />

              </div>

            ) : error ? (

              <div
                role="alert"
                className="py-6 text-center"
              >

                <p className="text-sm text-red-600">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={() =>
                    setRefreshKey(previous => previous + 1)
                  }
                  className="secondary-btn mt-3"
                >
                  Retry
                </button>

              </div>

            ) : accounts.length === 0 ? (

              <p className="muted-text py-8 text-center">
                No matching accounts found.
              </p>

            ) : (

              <div
                className="mt-4 max-h-72
                divide-y divide-slate-100
                overflow-y-auto dark:divide-white/10"
              >

                {accounts.map(account => {

                  const selected =
                    account.id === activeAccount?.id

                  return (
                    <button
                      key={account.id}
                      type="button"
                      onClick={() => handleSelect(account)}
                      className={`flex w-full items-center
                      justify-between gap-4 rounded-xl
                      p-3 text-left transition-colors ${
                        selected
                          ? 'bg-emerald-50 dark:bg-emerald-950'
                          : 'hover:bg-slate-50 dark:hover:bg-white/5'
                      }`}
                    >

                      <div className="flex min-w-0 items-center gap-3">

                        <div
                          className="flex h-10 w-10
                          shrink-0 items-center justify-center
                          rounded-full bg-mint font-bold
                          text-brand"
                        >
                          {account.email.charAt(0).toUpperCase()}
                        </div>

                        <div className="min-w-0">

                          <p className="truncate text-sm font-semibold">

                            {account.email}

                            {account.id === user.id && (
                              <span className="ml-2 text-emerald-600">
                                (You)
                              </span>
                            )}

                          </p>

                          <p
                            className="mt-1 text-xs
                            text-slate-500 dark:text-slate-400"
                          >

                            {account.role}

                            {' · '}

                            {account.transactionCount} transactions

                            {' · '}

                            {account.active
                              ? 'Active'
                              : 'Inactive'}

                          </p>

                        </div>

                      </div>

                      {selected && (
                        <Check
                          size={20}
                          className="shrink-0 text-emerald-600"
                        />
                      )}

                    </button>
                  )
                })}

              </div>

            )}

            {/* Pagination */}

            {totalPages > 1 && (

              <div
                className="mt-4 flex items-center
                justify-between gap-3 border-t
                border-slate-100 pt-4 dark:border-white/10"
              >

                <button
                  type="button"
                  disabled={page <= 1 || loading}
                  onClick={() =>
                    setPage(previous => previous - 1)
                  }
                  className="secondary-btn flex
                  items-center gap-1"
                >

                  <ChevronLeft size={16} />

                  Previous

                </button>

                <span className="text-sm font-semibold">
                  {page} / {totalPages}
                </span>

                <button
                  type="button"
                  disabled={page >= totalPages || loading}
                  onClick={() =>
                    setPage(previous => previous + 1)
                  }
                  className="secondary-btn flex
                  items-center gap-1"
                >

                  Next

                  <ChevronRight size={16} />

                </button>

              </div>

            )}

          </div>

        )}

      </section>

    </div>
  )
}