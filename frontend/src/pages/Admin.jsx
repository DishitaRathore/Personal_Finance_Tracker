import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef
} from 'react'

import {
  Users,
  UserCheck,
  UserX,
  ShieldCheck,
  ReceiptText,
  Search,
  Plus,
  X,
  Pencil,
  RefreshCw,
  LoaderCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  CircleAlert,
  Eye,
  EyeOff,
  LockKeyhole
} from 'lucide-react'

import { toast } from 'react-hot-toast'

import DashboardLayout from '../layouts/DashboardLayout'

import { useAuth } from '../context/AuthContext'

import { useTheme } from '../context/ThemeContext'

// Role badge styles

const ROLE_STYLES = {
  admin:
    'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300',

  user:
    'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',

  'read-only':
    'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
}

function formatDate(date) {
  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

// Reusable administrative statistics card

function AdminStatCard({
  title,
  value,
  icon: Icon,
  color
}) {
  return (
    <article className="dashboard-card p-5">

      <div className="flex items-center justify-between gap-3">

        <p className="muted-text font-medium">
          {title}
        </p>

        <div className={`rounded-xl p-2.5 ${color}`}>
          <Icon size={20} />
        </div>

      </div>

      <h3
        className="mt-5 text-3xl font-bold
        tracking-tight tabular-nums"
      >
        {value}
      </h3>

    </article>
  )
}

// Create user modal

function CreateUserModal({ onClose, onSuccess }) {
  const { request } = useAuth()

  const dialogRef = useRef(null)

  const [email, setEmail] = useState('')

  const [password, setPassword] = useState('')

  const [role, setRole] = useState('user')

  const [showPassword, setShowPassword] = useState(false)

  const [loading, setLoading] = useState(false)

  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current

    dialog.showModal()

    return () => dialog.close()
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()

    if (loading) return

    setError('')

    if (
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      setError(
        'Use at least 8 characters with an uppercase letter, lowercase letter and number.'
      )

      return
    }

    try {
      setLoading(true)

      await request('/users', {
        method: 'POST',

        body: {
          email: email.trim().toLowerCase(),
          password,
          role
        }
      })

      toast.success('User created successfully')

      onSuccess()

    } catch (err) {
      setError(
        err.errors?.[0]?.message ||
        err.message ||
        'Unable to create user'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="create-user-title"
      className="modal-panel max-h-[90vh] overflow-y-auto"
      onCancel={event => {
        event.preventDefault()

        if (!loading) onClose()
      }}
    >

      <div className="mb-6 flex items-center justify-between">

        <div>

          <h2
            id="create-user-title"
            className="text-2xl font-bold"
          >
            Create user
          </h2>

          <p className="muted-text mt-2">
            Add a new FinSight account.
          </p>

        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Close form"
        >
          <X size={22} />
        </button>

      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >

        {/* Email */}

        <div>

          <label
            htmlFor="admin-email"
            className="field-label"
          >
            Email address
          </label>

          <input
            id="admin-email"
            type="email"
            required
            maxLength={254}
            value={email}
            placeholder="user@example.com"
            autoComplete="off"
            onChange={event => {
              setEmail(event.target.value)
              setError('')
            }}
            className="dashboard-input"
          />

        </div>

        {/* Password */}

        <div>

          <label
            htmlFor="admin-password"
            className="field-label"
          >
            Password
          </label>

          <div className="relative">

            <LockKeyhole
              size={18}
              className="absolute left-4 top-1/2
              -translate-y-1/2 text-slate-400"
            />

            <input
              id="admin-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              value={password}
              placeholder="Create a secure password"
              onChange={event => {
                setPassword(event.target.value)
                setError('')
              }}
              className="dashboard-input pl-11 pr-12"
            />

            <button
              type="button"
              aria-label={
                showPassword
                  ? 'Hide password'
                  : 'Show password'
              }
              onClick={() =>
                setShowPassword(previous => !previous)
              }
              className="absolute right-4 top-1/2
              -translate-y-1/2 text-slate-400"
            >
              {showPassword
                ? <EyeOff size={18} />
                : <Eye size={18} />}
            </button>

          </div>

          <p className="mt-2 text-xs text-slate-500">
            Minimum 8 characters with uppercase,
            lowercase and a number.
          </p>

        </div>

        {/* Account role */}

        <div>

          <label
            htmlFor="admin-role"
            className="field-label"
          >
            Account role
          </label>

          <select
            id="admin-role"
            value={role}
            onChange={event => setRole(event.target.value)}
            className="dashboard-input"
          >

            <option value="user">
              User
            </option>

            <option value="read-only">
              Read-only
            </option>

            <option value="admin">
              Administrator
            </option>

          </select>

        </div>

        {role === 'admin' && (
          <div
            className="rounded-xl border border-amber-200
            bg-amber-50 p-4 text-sm text-amber-800"
          >
            Administrators receive full access to user
            management and financial records.
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-red-50
            p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* Buttons */}

        <div className="flex gap-3">

          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="secondary-btn flex-1"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={loading}
            className="primary-btn flex flex-1
            items-center justify-center gap-2"
          >

            {loading && (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            )}

            {loading ? 'Creating...' : 'Create user'}

          </button>

        </div>

      </form>

    </dialog>
  )
}

// Edit user permissions modal

function EditUserModal({
  selectedUser,
  onClose,
  onSuccess
}) {
  const { request } = useAuth()

  const dialogRef = useRef(null)

  const [role, setRole] = useState(selectedUser.role)

  const [active, setActive] = useState(selectedUser.active)

  const [loading, setLoading] = useState(false)

  const [error, setError] = useState('')

  const [confirming, setConfirming] = useState(false)

  const hasChanges =
    role !== selectedUser.role ||
    active !== selectedUser.active

  useEffect(() => {
    const dialog = dialogRef.current

    dialog.showModal()

    return () => dialog.close()
  }, [])

  async function handleUpdate() {
    if (loading || !hasChanges) return

    setLoading(true)
    setError('')

    try {
      const changes = {}

      if (role !== selectedUser.role) {
        changes.role = role
      }

      if (active !== selectedUser.active) {
        changes.active = active
      }

      await request(`/users/${selectedUser.id}`, {
        method: 'PATCH',
        body: changes
      })

      toast.success('User permissions updated')

      onSuccess()

    } catch (err) {
      setError(
        err.message || 'Unable to update account'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="edit-user-title"
      className="modal-panel max-h-[90vh] overflow-y-auto"
      onCancel={event => {
        event.preventDefault()

        if (!loading) onClose()
      }}
    >

      <div className="flex items-center justify-between">

        <h2
          id="edit-user-title"
          className="text-2xl font-bold"
        >
          Manage account
        </h2>

        <button
          type="button"
          disabled={loading}
          onClick={onClose}
          aria-label="Close account settings"
        >
          <X size={22} />
        </button>

      </div>

      {/* Selected user */}

      <div
        className="my-6 flex items-center gap-4
        rounded-2xl bg-slate-50 p-4 dark:bg-white/5"
      >

        <div
          className="flex h-12 w-12 shrink-0
          items-center justify-center rounded-full
          bg-mint text-lg font-bold text-brand"
        >
          {selectedUser.email.charAt(0).toUpperCase()}
        </div>

        <div className="min-w-0">

          <p className="truncate font-semibold">
            {selectedUser.email}
          </p>

          <p className="muted-text mt-1">
            User ID #{selectedUser.id}
          </p>

        </div>

      </div>

      {/* Role selection */}

      <div className="space-y-5">

        <div>

          <label
            htmlFor="edit-role"
            className="field-label"
          >
            Account role
          </label>

          <select
            id="edit-role"
            value={role}
            disabled={loading}
            onChange={event => {
              setRole(event.target.value)
              setConfirming(false)
              setError('')
            }}
            className="dashboard-input"
          >

            <option value="admin">
              Administrator
            </option>

            <option value="user">
              User
            </option>

            <option value="read-only">
              Read-only
            </option>

          </select>

        </div>

        {/* Role descriptions */}

        <div
          className="rounded-xl bg-emerald-50
          p-4 text-sm text-emerald-800
          dark:bg-emerald-950 dark:text-emerald-200"
        >

          {role === 'admin' && (
            <p>
              Full access to user management and
              financial data.
            </p>
          )}

          {role === 'user' && (
            <p>
              Can manage personal transactions
              and view personal analytics.
            </p>
          )}

          {role === 'read-only' && (
            <p>
              Can view personal transactions and
              analytics without modification permissions.
            </p>
          )}

        </div>

        {/* Account status */}

        <div
          className="flex items-center justify-between
          gap-4 rounded-xl border border-slate-200
          p-4 dark:border-white/10"
        >

          <div>

            <p className="font-semibold">
              Account status
            </p>

            <p className="muted-text mt-1">
              {active
                ? 'This account can sign in.'
                : 'This account cannot sign in.'}
            </p>

          </div>

          <button
            type="button"
            role="switch"
            aria-label="Account active"
            aria-checked={active}
            disabled={loading}
            onClick={() => {
              setActive(previous => !previous)
              setConfirming(false)
              setError('')
            }}
            className={`relative h-7 w-12 shrink-0
            rounded-full transition-colors ${
              active
                ? 'bg-emerald-600'
                : 'bg-slate-300'
            }`}
          >

            <span
              className={`absolute left-1 top-1
              h-5 w-5 rounded-full bg-white
              shadow-sm transition-transform ${
                active
                  ? 'translate-x-5'
                  : 'translate-x-0'
              }`}
            />

          </button>

        </div>

        {!active && (
          <div
            className="rounded-xl bg-red-50
            p-4 text-sm text-red-700"
          >
            Deactivation blocks account access while
            preserving existing financial records.
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-red-50
            p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* Confirmation */}

        {confirming && (
          <div
            className="rounded-xl border border-amber-200
            bg-amber-50 p-4 text-sm text-amber-800"
          >

            <p className="font-semibold">
              Confirm permission changes
            </p>

            <p className="mt-2">
              Role: {selectedUser.role} → {role}
            </p>

            <p className="mt-1">
              Status: {selectedUser.active ? 'Active' : 'Inactive'}
              {' → '}
              {active ? 'Active' : 'Inactive'}
            </p>

          </div>
        )}

        <div className="flex gap-3">

          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="secondary-btn flex-1"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={!hasChanges || loading}
            onClick={() => {
              if (confirming) {
                handleUpdate()
              } else {
                setConfirming(true)
              }
            }}
            className="primary-btn flex flex-1
            items-center justify-center gap-2"
          >

            {loading && (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            )}

            {loading
              ? 'Saving...'
              : confirming
                ? 'Confirm changes'
                : 'Save changes'}

          </button>

        </div>

      </div>

    </dialog>
  )
}

// Main administrative dashboard

export default function Admin() {

  const { user, request } = useAuth()

  const { privacyMode } = useTheme()

  const [users, setUsers] = useState([])

  const [statistics, setStatistics] = useState(null)

  const [search, setSearch] = useState('')

  const [debouncedSearch, setDebouncedSearch] =
    useState('')

  const [roleFilter, setRoleFilter] = useState('')

  const [statusFilter, setStatusFilter] = useState('')

  const [page, setPage] = useState(1)

  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 0
  })

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')

  const [showCreateModal, setShowCreateModal] =
    useState(false)

  const [selectedUser, setSelectedUser] = useState(null)

  const [refreshKey, setRefreshKey] = useState(0)

  const pageSize = 10

  // Debounced search

  useEffect(() => {
    const timer = setTimeout(() => {

      setDebouncedSearch(search.trim())

      setPage(1)

    }, 400)

    return () => clearTimeout(timer)

  }, [search])

  // Retrieve administrative data

  useEffect(() => {
    let active = true

    async function loadAdminData() {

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

        if (roleFilter) {
          params.set('role', roleFilter)
        }

        if (statusFilter) {
          params.set('status', statusFilter)
        }

        const [
          usersResponse,
          statisticsResponse
        ] = await Promise.all([

          request(`/users?${params}`),

          request('/admin/statistics')
        ])

        if (!active) return

        const maximumPage = Math.max(
          1,
          usersResponse.pagination.totalPages
        )

        if (page > maximumPage) {
          setPage(maximumPage)
          return
        }

        setUsers(usersResponse.users)

        setPagination(usersResponse.pagination)

        setStatistics(statisticsResponse.statistics)

      } catch (err) {
        if (!active) return

        setError(
          err.message || 'Unable to retrieve admin data'
        )
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadAdminData()

    return () => {
      active = false
    }

  }, [
    page,
    debouncedSearch,
    roleFilter,
    statusFilter,
    request,
    refreshKey
  ])

  // Close sensitive modals when privacy mode is enabled

  useEffect(() => {
    if (privacyMode) {
      setShowCreateModal(false)
      setSelectedUser(null)
    }
  }, [privacyMode])

  // Administrative statistics cards

  const cards = useMemo(() => {
    if (!statistics) return []

    return [
      {
        title: 'Total users',
        value: statistics.totalUsers,
        icon: Users,
        color: 'bg-blue-100 text-blue-700'
      },

      {
        title: 'Active accounts',
        value: statistics.activeUsers,
        icon: UserCheck,
        color: 'bg-emerald-100 text-emerald-700'
      },

      {
        title: 'Inactive accounts',
        value: statistics.inactiveUsers,
        icon: UserX,
        color: 'bg-rose-100 text-rose-700'
      },

      {
        title: 'Total transactions',
        value: statistics.totalTransactions,
        icon: ReceiptText,
        color: 'bg-amber-100 text-amber-700'
      }
    ]
  }, [statistics])

  const refreshData = useCallback(() => {
    setRefreshKey(previous => previous + 1)
  }, [])

  const handleSuccess = useCallback(() => {
    setShowCreateModal(false)

    setSelectedUser(null)

    setRefreshKey(previous => previous + 1)
  }, [])

  const clearFilters = useCallback(() => {
    setSearch('')
    setDebouncedSearch('')
    setRoleFilter('')
    setStatusFilter('')
    setPage(1)
  }, [])

  return (
    <DashboardLayout>

      <div className="space-y-7">

        {/* Header */}

        <div
          className="flex flex-col justify-between
          gap-5 sm:flex-row sm:items-center"
        >

          <div>

            <div
              className="mb-3 flex w-fit items-center
              gap-2 rounded-full bg-purple-100
              px-3 py-1.5 text-xs font-semibold
              text-purple-700"
            >
              <ShieldCheck size={15} />

              Administrator
            </div>

            <h1
              className="text-3xl font-bold
              tracking-tight sm:text-4xl"
            >
              User management
            </h1>

            <p className="muted-text mt-2">
              Manage accounts, roles and access permissions.
            </p>

          </div>

          <div className="flex flex-wrap items-center gap-3">

            <button
              type="button"
              disabled={loading}
              onClick={refreshData}
              aria-label="Refresh user data"
              className="secondary-btn"
            >

              <RefreshCw
                size={18}
                className={loading ? 'animate-spin' : ''}
              />

            </button>

            {!privacyMode && (
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="primary-btn flex items-center gap-2"
              >
                <Plus size={19} />

                Add user
              </button>
            )}

          </div>

        </div>

        {/* Summary cards */}

        {statistics && (

          <div
            className="grid grid-cols-1 gap-5
            sm:grid-cols-2 xl:grid-cols-4"
          >

            {cards.map(card => (
              <AdminStatCard
                key={card.title}
                {...card}
                value={privacyMode ? '•••' : card.value}
              />
            ))}

          </div>

        )}

        {/* Role distribution */}

        {statistics && !privacyMode && (

          <section
            className="rounded-2xl bg-brand p-6
            text-white shadow-sm"
          >

            <h2 className="text-lg font-semibold">
              Account distribution
            </h2>

            <p className="mt-1 text-sm text-white/65">
              Registered accounts grouped by access level.
            </p>

            <div
              className="mt-6 grid grid-cols-1
              gap-5 sm:grid-cols-3"
            >

              {[
                {
                  label: 'Administrators',
                  value: statistics.administrators,
                  color: 'bg-purple-300'
                },
                {
                  label: 'Regular users',
                  value: statistics.regularUsers,
                  color: 'bg-emerald-300'
                },
                {
                  label: 'Read-only users',
                  value: statistics.readOnlyUsers,
                  color: 'bg-amber-300'
                }
              ].map(item => {

                const percentage = statistics.totalUsers
                  ? (item.value / statistics.totalUsers) * 100
                  : 0

                return (
                  <div key={item.label}>

                    <div
                      className="mb-3 flex items-center
                      justify-between text-sm"
                    >

                      <span>{item.label}</span>

                      <span className="font-semibold">
                        {item.value}
                      </span>

                    </div>

                    <div
                      className="h-2 overflow-hidden
                      rounded-full bg-white/15"
                    >

                      <div
                        className={`h-full rounded-full
                        transition-all duration-500 ${item.color}`}
                        style={{
                          width: `${percentage}%`
                        }}
                      />

                    </div>

                    <p className="mt-2 text-xs text-white/65">
                      {percentage.toFixed(1)}%
                    </p>

                  </div>
                )
              })}

            </div>

          </section>

        )}

        {/* Search and filters */}

        <section className="dashboard-card p-5">

          <div
            className="grid grid-cols-1 gap-4
            md:grid-cols-2 xl:grid-cols-5"
          >

            <div className="relative xl:col-span-2">

              <Search
                size={18}
                className="absolute left-4 top-1/2
                -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                aria-label="Search user email"
                maxLength={100}
                placeholder="Search users by email..."
                value={search}
                onChange={event =>
                  setSearch(event.target.value)
                }
                className="dashboard-input pl-11"
              />

            </div>

            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={event => {
                setRoleFilter(event.target.value)
                setPage(1)
              }}
              className="dashboard-input"
            >

              <option value="">All roles</option>

              <option value="admin">
                Administrator
              </option>

              <option value="user">
                User
              </option>

              <option value="read-only">
                Read-only
              </option>

            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={event => {
                setStatusFilter(event.target.value)
                setPage(1)
              }}
              className="dashboard-input"
            >

              <option value="">All statuses</option>

              <option value="active">
                Active
              </option>

              <option value="inactive">
                Inactive
              </option>

            </select>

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

        {/* User directory */}

        <section className="dashboard-card overflow-hidden">

          <div
            className="flex items-center justify-between
            border-b border-slate-100 p-5
            dark:border-white/10"
          >

            <div>

              <h2 className="text-lg font-bold">
                User directory
              </h2>

              <p className="muted-text mt-1">
                {privacyMode
                  ? 'Private account information'
                  : `${pagination.total} matching accounts`}
              </p>

            </div>

          </div>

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
                Loading user accounts...
              </p>

            </div>

          ) : error ? (

            <div
              role="alert"
              className="flex flex-col items-center
              gap-4 p-10 text-center"
            >

              <CircleAlert
                size={32}
                className="text-red-500"
              />

              <p className="text-red-600">
                {error}
              </p>

              <button
                type="button"
                onClick={refreshData}
                className="secondary-btn"
              >
                Try again
              </button>

            </div>

          ) : users.length === 0 ? (

            <div className="py-16 text-center">

              <Users
                size={38}
                className="mx-auto text-slate-400"
              />

              <h3 className="mt-4 font-semibold">
                No users found
              </h3>

              <p className="muted-text mt-2">
                Try changing your search or filters.
              </p>

            </div>

          ) : (

            <div className="overflow-x-auto">

              <table
                className="w-full min-w-[850px]
                text-left text-sm"
              >

                <thead
                  className="bg-slate-50 text-xs
                  uppercase tracking-wider text-slate-500
                  dark:bg-white/5 dark:text-slate-400"
                >

                  <tr>
                    <th className="px-5 py-4">
                      User
                    </th>

                    <th className="px-5 py-4">
                      Role
                    </th>

                    <th className="px-5 py-4">
                      Status
                    </th>

                    <th className="px-5 py-4">
                      Transactions
                    </th>

                    <th className="px-5 py-4">
                      Joined
                    </th>

                    <th className="px-5 py-4">
                      Actions
                    </th>
                  </tr>

                </thead>

                <tbody
                  className="divide-y divide-slate-100
                  dark:divide-white/10"
                >

                  {users.map(account => (

                    <tr
                      key={account.id}
                      className="transition-colors
                      hover:bg-slate-50 dark:hover:bg-white/5"
                    >

                      {/* User information */}

                      <td className="px-5 py-5">

                        <div className="flex items-center gap-3">

                          <div
                            className="flex h-10 w-10
                            shrink-0 items-center justify-center
                            rounded-full bg-mint font-bold
                            text-brand"
                          >
                            {privacyMode
                              ? '•'
                              : account.email
                                  .charAt(0)
                                  .toUpperCase()}
                          </div>

                          <div>

                            <p className="font-semibold">

                              {privacyMode
                                ? '••••••••'
                                : account.email}

                            </p>

                            <p
                              className="mt-1 text-xs
                              text-slate-500 dark:text-slate-400"
                            >
                              {privacyMode
                                ? 'Private'
                                : `ID #${account.id}`}
                            </p>

                          </div>

                        </div>

                      </td>

                      {/* Role */}

                      <td className="px-5 py-5">

                        <span
                          className={`rounded-full
                          px-3 py-1.5 text-xs
                          font-semibold capitalize
                          ${ROLE_STYLES[account.role]}`}
                        >
                          {account.role}
                        </span>

                      </td>

                      {/* Account status */}

                      <td className="px-5 py-5">

                        <div
                          className="flex items-center gap-2"
                        >

                          <span
                            className={`h-2 w-2 rounded-full ${
                              account.active
                                ? 'bg-emerald-500'
                                : 'bg-red-500'
                            }`}
                          />

                          <span>
                            {account.active
                              ? 'Active'
                              : 'Inactive'}
                          </span>

                        </div>

                      </td>

                      {/* Transaction count */}

                      <td className="px-5 py-5 font-medium">

                        {privacyMode
                          ? '•••'
                          : account.transactionCount}

                      </td>

                      {/* Registration date */}

                      <td
                        className="px-5 py-5
                        text-slate-500 dark:text-slate-400"
                      >

                        {privacyMode
                          ? 'Private'
                          : formatDate(account.createdAt)}

                      </td>

                      {/* Actions */}

                      <td className="px-5 py-5">

                        {account.id === user.id ? (

                          <span
                            className="rounded-full
                            bg-slate-100 px-3 py-1.5
                            text-xs font-medium text-slate-600
                            dark:bg-white/10 dark:text-slate-300"
                          >
                            You
                          </span>

                        ) : privacyMode ? (

                          <span className="muted-text">
                            Hidden
                          </span>

                        ) : (

                          <button
                            type="button"
                            onClick={() => setSelectedUser(account)}
                            className="flex items-center gap-2
                            rounded-lg bg-emerald-50 px-3 py-2
                            text-xs font-semibold text-emerald-700
                            transition-colors hover:bg-emerald-100
                            dark:bg-emerald-950
                            dark:text-emerald-300"
                          >

                            <Pencil size={14} />

                            Manage

                          </button>

                        )}

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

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

                <span className="muted-text">
                  Page {page} of {pagination.totalPages}
                </span>

                <div className="flex items-center gap-3">

                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() =>
                      setPage(previous => previous - 1)
                    }
                    className="secondary-btn flex
                    items-center gap-2"
                  >

                    <ChevronLeft size={16} />

                    Previous

                  </button>

                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() =>
                      setPage(previous => previous + 1)
                    }
                    className="secondary-btn flex
                    items-center gap-2"
                  >

                    Next

                    <ChevronRight size={16} />

                  </button>

                </div>

              </div>

            )}

        </section>

        {/* User creation modal */}

        {showCreateModal && !privacyMode && (

          <CreateUserModal
            onClose={() => setShowCreateModal(false)}
            onSuccess={handleSuccess}
          />

        )}

        {/* User editing modal */}

        {selectedUser && !privacyMode && (

          <EditUserModal
            selectedUser={selectedUser}
            onClose={() => setSelectedUser(null)}
            onSuccess={handleSuccess}
          />

        )}

      </div>

    </DashboardLayout>
  )
}