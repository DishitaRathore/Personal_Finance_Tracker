import {
  useState,
  useEffect
} from 'react'

import {
  NavLink,
  useLocation
} from 'react-router-dom'

import {
  ChartNoAxesCombined,
  LayoutDashboard,
  ArrowLeftRight,
  ChartColumn,
  Moon,
  Sun,
  Eye,
  EyeOff,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Users
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'

import { useTheme } from '../context/ThemeContext'

export default function DashboardLayout({ children }) {

  const {
    user,
    logout,
    isAdmin
  } = useAuth()

  const {
    darkMode,
    privacyMode,
    toggleTheme,
    togglePrivacy
  } = useTheme()

  const location = useLocation()

  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {

    setSidebarOpen(false)

    if (!location.hash) {
      window.scrollTo(0, 0)
      return
    }

    const target = document.getElementById(
      location.hash.slice(1)
    )

    target?.scrollIntoView({
      behavior: 'smooth'
    })

  }, [location.pathname, location.hash])

  useEffect(() => {

    function handleEscape(event) {
      if (event.key === 'Escape') {
        setSidebarOpen(false)
      }
    }

    window.addEventListener('keydown', handleEscape)

    return () => {
      window.removeEventListener('keydown', handleEscape)
    }

  }, [])

  const navigation = [
    {
      label: 'Overview',
      icon: LayoutDashboard,
      href: '/dashboard'
    },
    {
      label: 'Transactions',
      icon: ArrowLeftRight,
      href: '/transactions'
    },
    {
      label: 'Analytics',
      icon: ChartColumn,
      href: '/dashboard#analytics'
    }
  ]

  return (
    <div
      className="min-h-screen bg-[#F5F7F5]
      text-ink dark:bg-[#0C1714] dark:text-white"
    >

      {/* Mobile overlay */}

      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40
          bg-black/40 lg:hidden"
        />
      )}

      {/* Sidebar */}

      <aside
        className={`fixed inset-y-0 left-0 z-50
        flex w-64 flex-col overflow-y-auto
        bg-brand px-5 py-7 text-white
        transition-transform duration-300
        dark:bg-[#102C24] lg:translate-x-0 ${
          sidebarOpen
            ? 'translate-x-0'
            : '-translate-x-full'
        }`}
      >

        {/* Logo */}

        <div className="flex items-center justify-between">

          <NavLink
            to="/dashboard"
            className="flex items-center gap-3"
          >

            <div className="rounded-xl bg-mint p-2.5">

              <ChartNoAxesCombined
                size={25}
                className="text-brand"
              />

            </div>

            <span className="text-2xl font-bold tracking-tight">
              FinSight
            </span>

          </NavLink>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden"
          >
            <X size={22} />
          </button>

        </div>

        {/* Main navigation */}

        <nav
          className="mt-12 space-y-2"
          aria-label="Main navigation"
        >

          <p
            className="mb-4 px-4 text-[11px]
            font-semibold uppercase tracking-[0.2em]
            text-white/50"
          >
            Workspace
          </p>

          {navigation.map(item => {

            const Icon = item.icon

            const active =
              location.pathname + location.hash === item.href

            return (
              <NavLink
                key={item.label}
                to={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3
                rounded-xl px-4 py-3.5 text-sm
                font-medium transition-colors ${
                  active
                    ? 'bg-mint text-brand'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >

                <Icon size={19} />

                {item.label}

              </NavLink>
            )
          })}

        </nav>

        {/* Administrator-only navigation */}

        {isAdmin && (

          <nav
            className="mt-8 border-t border-white/10 pt-6"
            aria-label="Administration"
          >

            <p
              className="mb-4 px-4 text-[11px]
              font-semibold uppercase tracking-[0.2em]
              text-white/50"
            >
              Administration
            </p>

            <NavLink
              to="/admin"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl
                px-4 py-3.5 text-sm font-medium
                transition-colors ${
                  isActive
                    ? 'bg-mint text-brand'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`
              }
            >

              <Users size={19} />

              User management

            </NavLink>

          </nav>

        )}

        {/* Preferences */}

        <div
          className="mt-8 space-y-2 border-t
          border-white/10 pt-6"
        >

          <p
            className="mb-4 px-4 text-[11px]
            font-semibold uppercase tracking-[0.2em]
            text-white/50"
          >
            Preferences
          </p>

          {/* Theme switch */}

          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={darkMode}
            className="flex w-full items-center
            gap-3 rounded-xl px-4 py-3 text-sm
            text-white/80 transition-colors
            hover:bg-white/10"
          >

            {darkMode
              ? <Sun size={19} />
              : <Moon size={19} />}

            {darkMode
              ? 'Light mode'
              : 'Dark mode'}

          </button>

          {/* Privacy switch */}

          <button
            type="button"
            onClick={togglePrivacy}
            aria-pressed={privacyMode}
            className="flex w-full items-center
            gap-3 rounded-xl px-4 py-3 text-sm
            text-white/80 transition-colors
            hover:bg-white/10"
          >

            {privacyMode
              ? <Eye size={19} />
              : <EyeOff size={19} />}

            {privacyMode
              ? 'Show amounts'
              : 'Hide amounts'}

          </button>

        </div>

        {/* Account information */}

        <div className="mt-auto pt-8">

          <div className="rounded-2xl bg-white/10 p-4">

            <div className="flex items-center gap-3">

              <div
                className="flex h-10 w-10 shrink-0
                items-center justify-center rounded-full
                bg-mint font-bold text-brand"
              >

                {privacyMode
                  ? '•'
                  : user?.email?.charAt(0).toUpperCase()}

              </div>

              <div className="min-w-0">

                <p className="truncate text-sm font-semibold">

                  {privacyMode
                    ? 'Private account'
                    : user?.email?.split('@')[0]}

                </p>

                <p
                  className="mt-1 flex items-center gap-1
                  text-xs capitalize text-white/65"
                >

                  <ShieldCheck size={13} />

                  {user?.role}

                </p>

              </div>

            </div>

          </div>

          {/* Logout */}

          <button
            type="button"
            onClick={logout}
            className="mt-4 flex w-full items-center
            gap-3 rounded-xl px-4 py-3 text-sm
            text-white/80 transition-colors
            hover:bg-white/10"
          >

            <LogOut size={19} />

            Sign out

          </button>

        </div>

      </aside>

      {/* Main content area */}

      <div className="lg:ml-64">

        {/* Mobile header */}

        <header
          className="flex items-center justify-between
          border-b border-slate-200 bg-white px-5 py-4
          dark:border-white/10 dark:bg-[#14251F]
          lg:hidden"
        >

          <NavLink
            to="/dashboard"
            className="flex items-center gap-2"
          >

            <ChartNoAxesCombined size={24} />

            <span className="text-xl font-bold">
              FinSight
            </span>

          </NavLink>

          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
            aria-expanded={sidebarOpen}
          >
            <Menu size={24} />
          </button>

        </header>

        <main
          className="mx-auto max-w-[1600px]
          p-5 sm:p-8 xl:p-10"
        >
          {children}
        </main>

      </div>

    </div>
  )
}