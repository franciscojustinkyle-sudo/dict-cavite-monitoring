import { useState } from 'react'
import Icon from './Icon.jsx'
import dictLogo from '../assets/dictlogo.png'

export const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'projects', label: 'Projects', icon: 'projects' },
  { id: 'map', label: 'Map', icon: 'map' },
  { id: 'reports', label: 'Reports', icon: 'reports' },
  { id: 'notifications', label: 'Alerts', icon: 'bell' },
  { id: 'users', label: 'Users', icon: 'users', perm: 'users' },
]

export default function Sidebar({ items, page, onNavigate, unread, onLogout }) {
  const [expanded, setExpanded] = useState(false)

  const navigate = (id) => {
    onNavigate(id)
    setExpanded(false)
  }

  const handleBrandClick = () => {
    if (window.matchMedia('(max-width: 900px)').matches) {
      setExpanded((current) => !current)
      return
    }
    onNavigate('dashboard')
  }

  return (
    <>
      <aside className={`sidebar ${expanded ? 'is-expanded' : ''}`} aria-label="Main navigation">
        <button
          type="button"
          className="brand brand__button"
          aria-label="Go to Dashboard or toggle mobile navigation"
          aria-expanded={expanded}
          title="Dashboard / toggle navigation"
          onClick={handleBrandClick}
        >
          <img
            src={dictLogo}
            alt="DICT Logo"
            className="brand_mark"
          />
          <div className="brand_text">
            <strong>DICT Cavite</strong>
            <span>Monitoring System</span>
          </div>
        </button>

        <nav>
          <ul>
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={`nav-link ${page === item.id ? 'is-active' : ''}`}
                  aria-label={item.label}
                  aria-current={page === item.id ? 'page' : undefined}
                  onClick={() => navigate(item.id)}
                >
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                  {item.id === 'notifications' && unread > 0 && (
                    <span className="count" aria-label={`${unread} unread`}>{unread}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="sidebar__bottom">
          <p className="sidebar__foot">Department of Information and Communications Technology Cavite</p>
          <button type="button" className="sidebar__logout" onClick={onLogout} aria-label="Sign out" title="Sign out">
            <Icon name="logout" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
      {expanded && (
        <button
          type="button"
          className="sidebar__scrim"
          aria-label="Close expanded navigation"
          onClick={() => setExpanded(false)}
        />
      )}
    </>
  )
}