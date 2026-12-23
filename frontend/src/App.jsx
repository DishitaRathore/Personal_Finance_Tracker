import { lazy, Suspense } from 'react'

import {
  Routes,
  Route,
  Navigate
} from 'react-router-dom'

import { LoaderCircle } from 'lucide-react'

import ProtectedRoute from './components/ProtectedRoute'

import { useAuth } from './context/AuthContext'

// Lazy-loaded application pages

const Login = lazy(
  () => import('./pages/Login')
)

const Register = lazy(
  () => import('./pages/Register')
)

const Dashboard = lazy(
  () => import('./pages/Dashboard')
)

const Transactions = lazy(
  () => import('./pages/Transactions')
)

const Admin = lazy(
  () => import('./pages/Admin')
)

// Loading fallback

function LoadingScreen() {
  return (
    <div
      role="status"
      className="flex min-h-screen flex-col
      items-center justify-center gap-4
      bg-surface dark:bg-[#0C1714]"
    >

      <LoaderCircle
        size={36}
        className="animate-spin text-emerald-600"
      />

      <p
        className="text-sm font-medium
        text-muted dark:text-slate-300"
      >
        Loading FinSight...
      </p>

    </div>
  )
}

// Main application

export default function App() {
  const { isAuthenticated } = useAuth()

  return (
    <Suspense fallback={<LoadingScreen />}>

      <Routes>

        {/* Default route */}

        <Route
          path="/"
          element={
            <Navigate
              to={
                isAuthenticated
                  ? '/dashboard'
                  : '/login'
              }
              replace
            />
          }
        />

        {/* Login page */}

        <Route
          path="/login"
          element={
            isAuthenticated ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Login />
            )
          }
        />

        {/* Registration page */}

        <Route
          path="/register"
          element={
            isAuthenticated ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Register />
            )
          }
        />

        {/* Personal dashboard */}

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* Transactions */}

        <Route
          path="/transactions"
          element={
            <ProtectedRoute>
              <Transactions />
            </ProtectedRoute>
          }
        />

        {/* Administrator-only dashboard */}

        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Admin />
            </ProtectedRoute>
          }
        />

        {/* Unknown routes */}

        <Route
          path="*"
          element={
            <Navigate to="/" replace />
          }
        />

      </Routes>

    </Suspense>
  )
}