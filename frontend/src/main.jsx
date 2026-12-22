import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import './style.css'

function App() {
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/health', { signal: controller.signal })
      .then(response => response.json())
      .then(setResult)
      .catch(() => {
        if (!controller.signal.aborted) setResult({ ok: false })
      })
    return () => controller.abort()
  }, [attempt])

  return (
    <main>
      <header><strong>Finance tracker</strong><span>LOCAL SETUP</span></header>
      <h1 role="status">{!result ? 'Checking services…' : result.ok ? 'Ready to build.' : 'Check your services.'}</h1>
      <p>React calls Express through Vite. The API reads the categories table and sends Redis a ping.</p>
      <dl>
        {['postgres', 'redis'].map(key => (
          <div key={key}>
            <dt>{key === 'postgres' ? 'PostgreSQL' : 'Redis'}</dt>
            <dd data-status={result?.[key]}>{!result ? 'checking' : result[key] || 'API unreachable'}</dd>
          </div>
        ))}
      </dl>
      <button disabled={!result} onClick={() => {
        setResult(null)
        setAttempt(n => n + 1)
      }}>Check again</button>
      <footer>{result?.ok ? 'Next step · Register a user and verify a JWT.' :
        'Run npm run db:up and npm run db:migrate from the project root. Check the API terminal.'}</footer>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<App />)
