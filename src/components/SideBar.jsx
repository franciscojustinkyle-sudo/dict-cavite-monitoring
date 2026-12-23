import Icon from './Icon.jsx'
import dictLogo from '../assets/dictlogo.png'

export const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  
  { id: 'projects', label: 'Projects', icon: 'projects' },
  { id: 'map', label: 'Map', icon: 'map' },
  { id: 'analytics', label: 'Analytics & Reports', icon: 'analytics' },
  { id: 'users', label: 'Users', icon: 'users', perm: 'users' },
]

export default function Sidebar({ items, page, onNavigate, open, onLogout }) {
  return (
    <aside
      className={`sidebar ${open ? 'is-open' : ''}`}
      aria-label="Main navigation"
      role="navigation"
    >
      <div className="brand">
        <img
          src={dictLogo}
          alt="DICT Logo"
          className="brand_mark"
        />
        <div className="brand_text">
          <strong>DICT Cavite</strong>
          <span>Monitoring System</span>
        </div>
      </div>

      <nav>
        <ul>
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className={`nav-link ${page === item.id ? 'is-active' : ''}`}
                aria-current={page === item.id ? 'page' : undefined}
                onClick={() => onNavigate(item.id)}
              >
                <Icon name={item.icon} />
                <span>{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="sidebar__bottom">
        <button
          type="button"
          className="nav-link nav-link--signout"
          onClick={onLogout}
        >
          <Icon name="logout" />
          <span>Sign out</span>
        </button>
        <p className="sidebar_foot">Department of Information and Communications Technology Cavite</p>
      </div>
    </aside>
  )
}