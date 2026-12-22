import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react'

const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('finsight-theme') === 'dark'
  })

  const [privacyMode, setPrivacyMode] = useState(() => {
    return localStorage.getItem('finsight-privacy') === 'true'
  })

  useEffect(() => {
    document.documentElement.classList.toggle(
      'dark',
      darkMode
    )

    localStorage.setItem(
      'finsight-theme',
      darkMode ? 'dark' : 'light'
    )
  }, [darkMode])

  useEffect(() => {
    localStorage.setItem(
      'finsight-privacy',
      String(privacyMode)
    )
  }, [privacyMode])

  const toggleTheme = useCallback(() => {
    setDarkMode(previous => !previous)
  }, [])

  const togglePrivacy = useCallback(() => {
    setPrivacyMode(previous => !previous)
  }, [])

  const value = useMemo(() => ({
    darkMode,
    privacyMode,
    toggleTheme,
    togglePrivacy
  }), [
    darkMode,
    privacyMode,
    toggleTheme,
    togglePrivacy
  ])

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)

  if (!context) {
    throw new Error(
      'useTheme must be used inside ThemeProvider'
    )
  }

  return context
}