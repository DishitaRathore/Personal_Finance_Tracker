import {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo
} from 'react'

import { apiRequest } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)

  const login = useCallback(async (email, password) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password }
    })

    setUser(data.user)
    setToken(data.token)

    return data.user
  }, [])

  const register = useCallback(async (email, password) => {
    return apiRequest('/auth/register', {
      method: 'POST',
      body: { email, password }
    })
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    setToken(null)
  }, [])

  const request = useCallback(async (endpoint, options = {}) => {
    try {
      return await apiRequest(endpoint, {
        ...options,
        token
      })
    } catch (error) {
      if (error.status === 401) {
        logout()
      }

      throw error
    }
  }, [token, logout])

  const value = useMemo(() => ({
    user,
    login,
    register,
    logout,
    request,
    isAuthenticated: Boolean(user && token),
    isAdmin: user?.role === 'admin',
    isReadOnly: user?.role === 'read-only'
  }), [user, token, login, register, logout, request])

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