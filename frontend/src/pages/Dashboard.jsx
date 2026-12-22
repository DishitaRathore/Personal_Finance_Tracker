import { LogOut, ChartNoAxesCombined } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Dashboard() {
  const { user, logout } = useAuth()

  return (
    <main className="min-h-screen bg-surface p-8">

      <div className="mx-auto max-w-6xl">

        <header className="flex flex-wrap items-center
          justify-between gap-4">

          <div className="flex items-center gap-2 text-brand">
            <ChartNoAxesCombined size={30} />

            <h1 className="text-2xl font-bold">
              FinSight
            </h1>
          </div>

          <button
            onClick={logout}
            className="primary-btn flex items-center gap-2"
          >
            <LogOut size={18} />
            Logout
          </button>

        </header>

        <div className="finance-card mt-12">

          <div className="mb-5 inline-block rounded-full
            bg-mint px-4 py-2 text-sm
            font-semibold text-brand">

            Authentication successful
          </div>

          <h2 className="text-3xl font-bold text-ink">
            Welcome to FinSight
          </h2>

          <p className="mt-5 text-muted">
            Email: {user.email}
          </p>

          <p className="mt-2 text-muted">
            Role: {user.role}
          </p>

          <p className="mt-2 text-muted">
            User ID: {user.id}
          </p>

        </div>

      </div>
    </main>
  )
}