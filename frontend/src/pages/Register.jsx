import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-hot-toast'

import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  CircleCheck,
  Circle,
  ChartNoAxesCombined,
  CircleAlert
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import AuthBranding from '../components/ui/AuthBranding'

export default function Register() {
  const navigate = useNavigate()
  const { register } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Password validation rules

  const requirements = [
    {
      label: '8–128 characters',
      valid: password.length >= 8 && password.length <= 128
    },
    {
      label: 'One uppercase letter',
      valid: /[A-Z]/.test(password)
    },
    {
      label: 'One lowercase letter',
      valid: /[a-z]/.test(password)
    },
    {
      label: 'One number',
      valid: /[0-9]/.test(password)
    }
  ]

  const isPasswordValid = requirements.every(
    (requirement) => requirement.valid
  )

  const passwordsMatch =
    confirmPassword.length > 0 &&
    password === confirmPassword

  const completedRequirements = requirements.filter(
    (requirement) => requirement.valid
  ).length

  // Registration handler

  async function handleSubmit(event) {
    event.preventDefault()

    if (loading) return

    setError('')

    if (!email.trim()) {
      setError('Please enter your email address.')
      return
    }

    if (!isPasswordValid) {
      setError('Please meet all password requirements.')
      return
    }

    if (!passwordsMatch) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      await register(
        email.trim().toLowerCase(),
        password
      )

      toast.success('Account created successfully! Please sign in.')

      navigate('/login', {
        replace: true
      })
    } catch (err) {
      if (err.status === 409) {
        setError(
          'This email is already registered. Please sign in.'
        )
      } else if (err.status === 429) {
        setError(
          'Too many registration attempts. Please try again later.'
        )
      } else if (err instanceof TypeError) {
        setError(
          'Unable to connect to the server. Please try again.'
        )
      } else {
        setError(
          err.errors?.[0]?.message ||
          err.message ||
          'Registration failed. Please try again.'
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

      {/* Right registration panel */}

      <section
        className="flex items-center justify-center
        bg-surface px-6 py-10 sm:px-12"
      >
        <div className="w-full max-w-md">

          {/* Mobile logo */}

          <div
            className="mb-10 flex items-center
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
            Create your account
          </h2>

          <p className="mt-3 text-muted">
            Start tracking your finances in one place.
          </p>

          {/* Registration form */}

          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-5"
          >

            {/* Email */}

            <div>
              <label
                htmlFor="register-email"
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
                  id="register-email"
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
                htmlFor="register-password"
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
                  id="register-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  maxLength={128}
                  autoComplete="new-password"
                  placeholder="Create a password"
                  value={password}
                  disabled={loading}
                  aria-describedby="password-requirements"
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

            {/* Live password validation */}

            <div
              id="password-requirements"
              className="rounded-xl border border-slate-200
              bg-white p-4"
            >
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-semibold text-ink">
                  Password requirements
                </p>

                <span
                  className="text-xs font-medium text-muted"
                  aria-live="polite"
                >
                  {completedRequirements} of 4 met
                </span>
              </div>

              {/* Progress indicator */}

              <div className="mb-4 flex gap-1.5">
                {[1, 2, 3, 4].map((step) => (
                  <div
                    key={step}
                    className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                      step <= completedRequirements
                        ? 'bg-emerald-500'
                        : 'bg-slate-200'
                    }`}
                  />
                ))}
              </div>

              {/* Individual validation indicators */}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {requirements.map((requirement) => (
                  <div
                    key={requirement.label}
                    className={`flex items-center gap-2 text-xs font-medium ${
                      requirement.valid
                        ? 'text-emerald-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {requirement.valid ? (
                      <CircleCheck
                        size={15}
                        className="shrink-0"
                      />
                    ) : (
                      <Circle
                        size={15}
                        className="shrink-0"
                      />
                    )}

                    <span>{requirement.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Confirm password */}

            <div>
              <label
                htmlFor="confirm-password"
                className="mb-2 block text-sm
                font-semibold text-ink"
              >
                Confirm password
              </label>

              <div className="relative">
                <LockKeyhole
                  size={19}
                  className="pointer-events-none absolute
                  left-4 top-1/2 -translate-y-1/2
                  text-slate-400"
                />

                <input
                  id="confirm-password"
                  name="confirmPassword"
                  type={
                    showConfirmPassword
                      ? 'text'
                      : 'password'
                  }
                  required
                  maxLength={128}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  disabled={loading}
                  aria-describedby="password-match"
                  aria-invalid={
                    confirmPassword.length > 0 &&
                    !passwordsMatch
                  }
                  onChange={(event) => {
                    setConfirmPassword(event.target.value)
                    setError('')
                  }}
                  className="input-field pl-12 pr-12"
                />

                <button
                  type="button"
                  onClick={() => {
                    setShowConfirmPassword(
                      (previous) => !previous
                    )
                  }}
                  aria-label={
                    showConfirmPassword
                      ? 'Hide confirmation password'
                      : 'Show confirmation password'
                  }
                  aria-pressed={showConfirmPassword}
                  className="absolute right-4 top-1/2
                  -translate-y-1/2 text-slate-400
                  transition-colors hover:text-brand"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>

              {/* Password matching feedback */}

              <div id="password-match" aria-live="polite">
                {confirmPassword.length > 0 && (
                  <p
                    className={`mt-2 flex items-center gap-1.5 text-xs font-medium ${
                      passwordsMatch
                        ? 'text-emerald-700'
                        : 'text-red-600'
                    }`}
                  >
                    {passwordsMatch ? (
                      <>
                        <CircleCheck size={14} />
                        Passwords match
                      </>
                    ) : (
                      <>
                        <CircleAlert size={14} />
                        Passwords do not match
                      </>
                    )}
                  </p>
                )}
              </div>
            </div>

            {/* Registration errors */}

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

            {/* Submit button */}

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

                  Creating account...
                </>
              ) : (
                <>
                  Create account

                  <ArrowRight size={19} />
                </>
              )}
            </button>
          </form>

          {/* Login link */}

          <p className="mt-7 text-center text-sm text-muted">
            Already have an account?{' '}

            <Link
              to="/login"
              className="font-semibold text-brand
              transition-colors hover:text-brand-light
              hover:underline"
            >
              Sign in
            </Link>
          </p>

          {/* Footer */}

          <p className="mt-8 text-center text-xs text-muted">
            FinSight · Personal Finance Tracker
          </p>

        </div>
      </section>
    </main>
  )
}