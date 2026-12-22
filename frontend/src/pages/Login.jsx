import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-hot-toast'

import {
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  ArrowRight,
  LoaderCircle,
  ChartNoAxesCombined,
  CircleAlert
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import AuthBranding from '../components/ui/AuthBranding'

export default function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()

    if (loading) return

    setError('')

    if (!email.trim() || !password) {
      setError('Please enter your email and password.')
      return
    }

    setLoading(true)

    try {
      await login(email.trim().toLowerCase(), password)

      toast.success('Welcome back to FinSight!')

      navigate('/dashboard', {
        replace: true
      })
    } catch (err) {
      if (err.status === 401) {
        setError('Invalid email or password.')
      } else if (err.status === 429) {
        setError(
          'Too many login attempts. Please try again later.'
        )
      } else if (err instanceof TypeError) {
        setError(
          'Unable to connect to the server. Please try again.'
        )
      } else {
        setError(
          err.message || 'Something went wrong. Please try again.'
        )
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen grid lg:grid-cols-2">

      {/* Left branding panel */}

      <AuthBranding />

      {/* Right login panel */}

      <section
        className="flex items-center justify-center
        bg-surface px-6 py-12 sm:px-12"
      >
        <div className="w-full max-w-md">

          {/* Mobile logo */}

          <div
            className="mb-12 flex items-center
            gap-3 text-brand lg:hidden"
          >
            <div className="rounded-xl bg-mint p-2">
              <ChartNoAxesCombined size={26} />
            </div>

            <span className="text-2xl font-bold">
              FinSight
            </span>
          </div>

          {/* Heading */}

          <h2
            className="text-3xl sm:text-4xl
            font-bold tracking-tight text-ink"
          >
            Welcome back
          </h2>

          <p className="mt-3 text-muted">
            Sign in to manage your finances.
          </p>

          {/* Login form */}

          <form
            onSubmit={handleSubmit}
            className="mt-10 space-y-6"
          >

            {/* Email address */}

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm
                font-semibold text-ink"
              >
                Email address
              </label>

              <div className="relative">
                <Mail
                  size={19}
                  className="pointer-events-none absolute
                  left-4 top-1/2 -translate-y-1/2
                  text-slate-400"
                />

                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  disabled={loading}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setError('')
                  }}
                  className="input-field pl-12"
                />
              </div>
            </div>

            {/* Password */}

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm
                font-semibold text-ink"
              >
                Password
              </label>

              <div className="relative">
                <LockKeyhole
                  size={19}
                  className="pointer-events-none absolute
                  left-4 top-1/2 -translate-y-1/2
                  text-slate-400"
                />

                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  maxLength={128}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  disabled={loading}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setError('')
                  }}
                  className="input-field pl-12 pr-12"
                />

                <button
                  type="button"
                  onClick={() => {
                    setShowPassword((previous) => !previous)
                  }}
                  aria-label={
                    showPassword
                      ? 'Hide password'
                      : 'Show password'
                  }
                  aria-pressed={showPassword}
                  className="absolute right-4 top-1/2
                  -translate-y-1/2 text-slate-400
                  transition-colors hover:text-brand"
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            {/* Error message */}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2
                rounded-xl border border-red-200
                bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                <CircleAlert
                  size={18}
                  className="mt-0.5 shrink-0"
                />

                <span>{error}</span>
              </div>
            )}

            {/* Login button */}

            <button
              type="submit"
              disabled={loading}
              className="primary-btn flex w-full
              items-center justify-center gap-2 py-4"
            >
              {loading ? (
                <>
                  <LoaderCircle
                    size={20}
                    className="animate-spin"
                  />

                  Signing in...
                </>
              ) : (
                <>
                  Sign in

                  <ArrowRight size={19} />
                </>
              )}
            </button>
          </form>

          {/* Registration link */}

          <p className="mt-7 text-center text-sm text-muted">
            Don't have an account?{' '}

            <Link
              to="/register"
              className="font-semibold text-brand
              transition-colors hover:text-brand-light
              hover:underline"
            >
              Create an account
            </Link>
          </p>

          {/* Footer */}

          <p className="mt-10 text-center text-xs text-muted">
            FinSight · Personal Finance Tracker
          </p>

        </div>
      </section>
    </main>
  )
}