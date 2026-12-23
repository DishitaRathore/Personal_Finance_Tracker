import {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useRef
} from 'react'

import { apiRequest } from '../services/api'

const AuthContext = createContext(null)

// Apply an administrator-selected account only
// to financial endpoints.

function buildFinancialEndpoint(endpoint, accountId) {
  const url = new URL(endpoint, 'http://localhost')

  const isTransactionEndpoint =
    url.pathname === '/transactions' ||
    /^\/transactions\/\d+$/.test(url.pathname)

  const isAnalyticsEndpoint =
    url.pathname === '/analytics'

  if (!isTransactionEndpoint && !isAnalyticsEndpoint) {
    return endpoint
  }

  // Rebuild ownership from trusted application state.

  url.searchParams.delete('userId')

  if (accountId !== null) {
    url.searchParams.set(
      'userId',
      String(accountId)
    )
  }

  return `${url.pathname}${url.search}`
}

export function AuthProvider({ children }) {

  // Authentication state

  const [user, setUser] = useState(null)

  const [token, setToken] = useState(null)

  // Administrator account selection

  const [selectedAccount, setSelectedAccount] =
    useState(null)

  // Prevent old requests from logging out a newer session.

  const sessionVersion = useRef(0)

  // Login

  const login = useCallback(async (email, password) => {

    const data = await apiRequest('/auth/login', {
      method: 'POST',

      body: {
        email,
        password
      }
    })

    sessionVersion.current += 1

    setSelectedAccount(null)

    setUser(data.user)

    setToken(data.token)

    return data.user

  }, [])

  // Registration

  const register = useCallback(async (email, password) => {

    return apiRequest('/auth/register', {
      method: 'POST',

      body: {
        email,
        password
      }
    })

  }, [])

  // Logout

  const logout = useCallback(() => {

    sessionVersion.current += 1

    setUser(null)

    setToken(null)

    setSelectedAccount(null)

  }, [])

  // Role information

  const isAdmin = user?.role === 'admin'

  const isReadOnly = user?.role === 'read-only'

  const isAuthenticated = Boolean(user && token)

  // Administrator-selected account

  const selectAccount = useCallback(account => {

    if (user?.role !== 'admin') {
      return
    }

    if (!account || account.id === user.id) {
      setSelectedAccount(null)
      return
    }

    if (
      !Number.isSafeInteger(account.id) ||
      account.id <= 0
    ) {
      return
    }

    setSelectedAccount({
      id: account.id,
      email: account.email,
      role: account.role,
      active: account.active
    })

  }, [user])

  // Return to personal account

  const resetAccount = useCallback(() => {

    setSelectedAccount(null)

  }, [])

  // Determine the financial account being viewed

  const activeAccount =
    isAdmin && selectedAccount
      ? selectedAccount
      : user

  const isManagingOtherAccount = Boolean(
    isAdmin &&
    selectedAccount &&
    selectedAccount.id !== user?.id
  )

  const selectedAccountId =
    isManagingOtherAccount
      ? selectedAccount.id
      : null

  // Authenticated API requests

  const request = useCallback(
    async (endpoint, options = {}) => {

      const currentSession = sessionVersion.current

      const finalEndpoint = buildFinancialEndpoint(
        endpoint,
        selectedAccountId
      )

      try {

        return await apiRequest(finalEndpoint, {
          ...options,
          token
        })

      } catch (error) {

        if (
          error.status === 401 &&
          currentSession === sessionVersion.current
        ) {
          logout()
        }

        throw error
      }
    },
    [token, selectedAccountId, logout]
  )

  // Shared authentication context

  const value = useMemo(() => ({

    user,

    login,

    register,

    logout,

    request,

    isAuthenticated,

    isAdmin,

    isReadOnly,

    selectedAccount,

    activeAccount,

    selectedAccountId,

    isManagingOtherAccount,

    selectAccount,

    resetAccount

  }), [
    user,
    login,
    register,
    logout,
    request,
    isAuthenticated,
    isAdmin,
    isReadOnly,
    selectedAccount,
    activeAccount,
    selectedAccountId,
    isManagingOtherAccount,
    selectAccount,
    resetAccount
  ])

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {

  const context = useContext(AuthContext)

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider'
    )
  }

  return context
}