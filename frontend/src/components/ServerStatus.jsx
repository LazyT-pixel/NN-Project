import { useEffect, useState } from 'react'
import { getModelStatus } from '../api/predictionApi'

// Small badge showing whether the backend is up and which model it serves.
export default function ServerStatus() {
  const [status, setStatus] = useState({ state: 'checking' })

  useEffect(() => {
    let alive = true
    const check = () =>
      getModelStatus()
        .then((s) => alive && setStatus({ state: s.mode === 'keras' ? 'online' : 'mock', error: s.load_error }))
        .catch(() => alive && setStatus({ state: 'offline' }))
    check()
    const timer = setInterval(check, 15000)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [])

  const text = {
    checking: 'Checking server…',
    online: 'Model online',
    mock: 'Mock model',
    offline: 'Server offline',
  }[status.state]

  return (
    <span className={`status-pill status-${status.state}`} title={status.error || ''}>
      <span className="dot" />
      {text}
    </span>
  )
}
