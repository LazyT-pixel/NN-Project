import { NavLink } from 'react-router-dom'
import ServerStatus from './ServerStatus'

const links = [
  { to: '/', label: 'Predict', end: true },
  { to: '/admin', label: 'Admin' },
  { to: '/model', label: 'About the model' },
]

export default function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand">
          <span className="brand-logo" aria-hidden="true">
            <svg viewBox="0 0 32 32"><path d="M9 21l5-6 4 3 5-8" /></svg>
          </span>
          <span>
            <strong>PersistAI</strong>
            <small>First-year persistence predictor</small>
          </span>
        </NavLink>
        <nav className="nav-links">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? 'active' : '')}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <ServerStatus />
      </div>
    </header>
  )
}
