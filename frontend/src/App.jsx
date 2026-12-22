import { lazy, Suspense } from 'react'

import {
  Routes,
  Route,
  Navigate
} from 'react-router-dom'

import { LoaderCircle } from 'lucide-react'

import ProtectedRoute from './components/ProtectedRoute'
import { useAuth } from './context/AuthContext'

// Lazy-loaded pages

const Login = lazy(() => import('./pages/Login'))

const Register = lazy(() => import('./pages/Register'))

const Dashboard = lazy(() => import('./pages/Dashboard'))

// Loading screen

function LoadingScreen() {
  return (
    <div
      className="flex min-h-screen flex-col
      items-center justify-center gap-4 bg-surface"
      role="status"
    >
      <LoaderCircle
        size={36}
        className="animate-spin text-brand"
      />

      <p className="text-sm font-medium text-muted">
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
              to={isAuthenticated ? '/dashboard' : '/login'}
              replace
            />
          }
        />

        {/* Login */}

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

        {/* Registration */}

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

        {/* Protected dashboard */}

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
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