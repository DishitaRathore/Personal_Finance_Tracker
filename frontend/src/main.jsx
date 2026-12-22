import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'

import App from './App'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'

import './style.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>

    <BrowserRouter>

      <ThemeProvider>

        <AuthProvider>

          <App />

          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3000,
              style: {
                borderRadius: '14px',
                background: '#103D32',
                color: '#ffffff',
                padding: '16px'
              }
            }}
          />

        </AuthProvider>

      </ThemeProvider>

    </BrowserRouter>

  </StrictMode>
)
