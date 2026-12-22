import { lazy, Suspense } from 'react'

import {
  Routes,
  Route,
  Navigate
} from 'react-router-dom'

import { LoaderCircle } from 'lucide-react'

import ProtectedRoute from './components/ProtectedRoute'

import { useAuth } from './context/AuthContext'

const Login = lazy(() => import('./pages/Login'))

const Register = lazy(() => import('./pages/Register'))

const Dashboard = lazy(() => import('./pages/Dashboard'))

const Transactions = lazy(
  () => import('./pages/Transactions')
)

function LoadingScreen() {
  return (
    <div
      className="flex min-h-screen flex-col
      items-center justify-center gap-4
      bg-surface dark:bg-[#0C1714]"
      role="status"
    >

      <LoaderCircle
        size={36}
        className="animate-spin text-emerald-600"
      />

      <p className="text-sm font-medium text-muted">
        Loading FinSight...
      </p>

    </div>
  )
}

export default function App() {
  const { isAuthenticated } = useAuth()

  return (
    <Suspense fallback={<LoadingScreen />}>

      <Routes>

        <Route
          path="/"
          element={
            <Navigate
              to={isAuthenticated ? '/dashboard' : '/login'}
              replace
            />
          }
        />

        <Route
          path="/login"
          element={
            isAuthenticated
              ? <Navigate to="/dashboard" replace />
              : <Login />
          }
        />

        <Route
          path="/register"
          element={
            isAuthenticated
              ? <Navigate to="/dashboard" replace />
              : <Register />
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/transactions"
          element={
            <ProtectedRoute>
              <Transactions />
            </ProtectedRoute>
          }
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>

    </Suspense>
  )
}