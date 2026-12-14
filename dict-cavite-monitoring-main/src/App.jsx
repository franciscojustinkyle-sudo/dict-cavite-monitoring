import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import useLocalStorage from './hooks/useLocalStorage.js'
import { makeSeedProjects, makeSeedUsers } from './data/seed.js'
import { buildAlerts, can } from './lib/rules.js'
import Sidebar, { NAV } from './components/SideBar.jsx'
import Topbar from './components/TopBar.jsx'
import Login from './Pages/Login.jsx'
import Dashboard from './Pages/Dashboard.jsx'
import Projects from './components/ProjectForm.jsx'
import MapView from './Pages/MapView.jsx'
import Reports from './Pages/Reports.jsx'
import Notifications from './Pages/Notifications.jsx'
import Users from './Pages/Users.jsx'
import 'leaflet/dist/leaflet.css'
 
const PAGE_IDS = NAV.map((n) => n.id)
const readHash = () => {
  const h = window.location.hash.replace('#', '')
  return PAGE_IDS.includes(h) ? h : 'dashboard'
}
 
export default function App() {
  const [projects, setProjects] = useLocalStorage('dict.projects', makeSeedProjects)
  const [users, setUsers] = useLocalStorage('dict.users', makeSeedUsers)
  const [userId, setUserId] = useLocalStorage('dict.userId', 'u-1')
  const [authUser, setAuthUser] = useLocalStorage('dict.authUser', null)
  const [read, setRead] = useLocalStorage('dict.readAlerts', [])
 
  const [page, setPage] = useState(readHash)
  const [muniFilter, setMuniFilter] = useState('')
  const [selectedMuni, setSelectedMuni] = useState(null)
  const [navOpen, setNavOpen] = useState(false)
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)
 
  const me = useMemo(() => {
    if (authUser?.id) {
      return users.find((u) => u.id === authUser.id && u.active !== false) || authUser
    }
    return (
      users.find((u) => u.id === userId && u.active !== false) ||
      users.find((u) => u.active !== false) ||
      users[0] ||
      null
    )
  }, [authUser, users, userId])
 
  const alerts = useMemo(() => buildAlerts(projects, users), [projects, users])
  const unread = alerts.filter((a) => !read.includes(a.id)).length

  useEffect(() => {
    const activeAlertIds = new Set(alerts.map((alert) => alert.id))
    setRead((current) => {
      const activeReadAlerts = current.filter((id) => activeAlertIds.has(id))
      return activeReadAlerts.length === current.length ? current : activeReadAlerts
    })
  }, [alerts, setRead])
 
  useEffect(() => {
    const onHash = () => setPage(readHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
 
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [page])
 
  useEffect(() => {
    return () => clearTimeout(toastTimer.current)
  }, [])
 
  const go = useCallback((target, muni = '') => {
    setMuniFilter(muni)
    setNavOpen(false)
    if (window.location.hash.replace('#', '') === target) setPage(target)
    else window.location.hash = target
  }, [])
 
  const notify = useCallback((message) => {
    setToast(message)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 3000)
  }, [])
 
  const handleRegisterUser = useCallback(
    (newUser) => {
      if (!newUser) return
      const normalized = {
        ...newUser,
        id: newUser.id || `u-${Date.now()}`,
        role: newUser.role || 'User',
        active: newUser.active !== false,
      }
      setUsers((list) => {
        const exists = list.some(
          (u) =>
            u.id === normalized.id ||
            u.username?.toLowerCase() === normalized.username?.toLowerCase() ||
            (normalized.email && u.email?.toLowerCase() === normalized.email.toLowerCase())
        )
        return exists ? list : [...list, normalized]
      })
    },
    [setUsers]
  )
 
  const handleLoginSuccess = useCallback(
    (loggedInUser) => {
      if (!loggedInUser) return
 
      const matched =
        (loggedInUser.id && users.find((u) => u.id === loggedInUser.id)) ||
        (loggedInUser.username &&
          users.find((u) => u.username?.toLowerCase() === loggedInUser.username.toLowerCase())) ||
        (loggedInUser.email &&
          users.find((u) => u.email?.toLowerCase() === loggedInUser.email.toLowerCase())) || {
          ...loggedInUser,
          id: loggedInUser.id || `u-${Date.now()}`,
          role: loggedInUser.role || 'User',
          active: loggedInUser.active !== false,
        }
 
      setUsers((list) => {
        const exists = list.some((u) => u.id === matched.id)
        return exists ? list : [...list, matched]
      })
 
      setAuthUser(matched)
      if (matched.id) setUserId(matched.id)
      setPage('dashboard')
      window.location.hash = 'dashboard'
      notify(`Welcome${matched.name ? `, ${matched.name}` : ''}`)
    },
    [notify, setAuthUser, setUserId, setUsers, users]
  )
 
  const handleLogout = useCallback(() => {
    setAuthUser(null)
    setNavOpen(false)
    setPage('dashboard')
    notify('Signed out')
  }, [notify, setAuthUser])
 
  const handleSwitchUser = useCallback(
    (nextId) => {
      setUserId(nextId)
      const found = users.find((u) => u.id === nextId)
      if (found) setAuthUser(found)
    },
    [setAuthUser, setUserId, users]
  )
 
  const saveProject = (data, options = {}) => {
    setProjects((list) => {
      if (options.isNew) {
        const next = list.reduce(
          (max, p) => Math.max(max, Number(String(p.id || '').replace(/\D/g, '')) || 0),
          0,
        ) + 1
        return [
          ...list,
          { ...data, id: data.id || `P-${String(next).padStart(3, '0')}` },
        ]
      }
      return list.map((project) => (project.id === data.id ? data : project))
    })
    notify('Project saved')
  }
 
  const deleteProject = (id) => {
    setProjects((list) => list.filter((p) => p.id !== id))
    notify('Project deleted')
  }
 
  const saveUser = (data) => {
    if (data.id) setUsers((list) => list.map((u) => (u.id === data.id ? data : u)))
    else setUsers((list) => [...list, { ...data, id: `u-${Date.now()}` }])
    notify('User saved')
  }
 
  const deleteUser = (id) => {
    setUsers((list) => list.filter((u) => u.id !== id))
    notify('User deleted')
  }
 
  const resetData = () => {
    setProjects(makeSeedProjects())
    setUsers(makeSeedUsers())
    setUserId('u-1')
    setAuthUser(null)
    setRead([])
    notify('Sample data restored')
  }
 
  const toggleRead = (id) =>
    setRead((r) => (r.includes(id) ? r.filter((x) => x !== id) : [...r, id]))
  const readAll = () => setRead(alerts.map((a) => a.id))
 
  const pickMuni = (id) => {
    setSelectedMuni(id)
    go('map')
  }
 
  if (!authUser) {
    return (
      <>
        <Login
          users={users}
          onLogin={handleLoginSuccess}
          onSuccess={handleLoginSuccess}
          onLogout={handleLogout}
          onRegister={handleRegisterUser}
          onNotify={notify}
        />
        <div className="toast-region" aria-live="polite">
          {toast && <div className="toast">{toast}</div>}
        </div>
      </>
    )
  }
 
  const role = me?.role
  const navItems = NAV.filter((n) => !n.perm || (role && can(role, n.perm)))
  const view = page === 'users' && (!role || !can(role, 'users')) ? 'dashboard' : page
 
  let content
  switch (view) {
    case 'projects':
      content = (
        <Projects
          key={muniFilter}
          projects={projects}
          me={me}
          initialMuni={muniFilter}
          onSave={saveProject}
          onDelete={deleteProject}
        />
      )
      break
    case 'map':
      content = (
        <MapView
          projects={projects}
          alerts={alerts}
          selectedId={selectedMuni}
          onSelect={setSelectedMuni}
          onOpenProjects={(id) => go('projects', id)}
        />
      )
      break
    case 'reports':
      content = (
        <Reports
          projects={projects}
          alerts={alerts}
          me={me}
          onExported={() => notify('Report exported')}
        />
      )
      break
    case 'notifications':
      content = (
        <Notifications
          alerts={alerts}
          read={read}
          onToggle={toggleRead}
          onReadAll={readAll}
          onOpenProject={() => go('projects')}
        />
      )
      break
    case 'users':
      content = (
        <Users
          users={users}
          me={me}
          onSave={saveUser}
          onDelete={deleteUser}
          onReset={resetData}
        />
      )
      break
    default:
      content = (
        <Dashboard
          projects={projects}
          alerts={alerts}
          go={go}
          onPickMuni={pickMuni}
        />
      )
  }
 
  return (
    <div className={`shell ${navOpen ? 'is-nav-open' : ''}`}>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        Skip to content
      </a>
 
      <Sidebar
        items={navItems}
        page={view}
        onNavigate={(id) => go(id)}
        unread={unread}
        open={navOpen}
        onLogout={handleLogout}
      />
      {navOpen && (
        <button
          type="button"
          className="scrim"
          aria-label="Close menu"
          onClick={() => setNavOpen(false)}
        />
      )}
 
      <div className="shell__main">
        <Topbar
          me={me}
          users={users}
          onSwitch={handleSwitchUser}
          onLogout={handleLogout}
          unread={unread}
          onMenu={() => setNavOpen(true)}
          onBell={() => go('notifications')}
        />
        <main id="main" tabIndex={-1} className="content">
          {content}
        </main>
      </div>
 
      <div className="toast-region" aria-live="polite">
        {toast && <div className="toast">{toast}</div>}
      </div>
    </div>
  )
}