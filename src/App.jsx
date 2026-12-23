import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import useLocalStorage from './hooks/useLocalStorage.js'
import { makeSeedProjects, makeSeedUsers } from './data/seed.js'
import { buildAlerts, can } from './lib/rules.js'
import {
  isSupabaseConfigured,
  fetchProjects,
  upsertProject,
  removeProject,
  fetchUsers,
  upsertUser,
  removeUser,
  fetchMapRecords,
  supabase,
} from './lib/supabase.js'
import Sidebar, { NAV } from './components/SideBar.jsx'
import Topbar from './components/TopBar.jsx'
import Login from './Pages/Login.jsx'
import Dashboard from './Pages/Dashboard.jsx'
import Project from './Pages/Project.jsx'
import MapView from './Pages/MapView.jsx'
import Analytics from './Pages/Analytics.jsx'
import Reports from './Pages/Reports.jsx'
import Notifications from './Pages/Notifications.jsx'
import Users from './Pages/Users.jsx'
import Profile from './Pages/Profile.jsx'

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
  const [infrastructure, setInfrastructure] = useState([])
  const [activities, setActivities] = useState([])
  const [dataSync, setDataSync] = useState({
    status: isSupabaseConfigured ? 'loading' : 'local',
    error: '',
  })

  const [page, setPage] = useState(readHash)
  const [muniFilter, setMuniFilter] = useState('')
  const [selectedMuni, setSelectedMuni] = useState(null)
  const [navOpen, setNavOpen] = useState(false)
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)

  const me = useMemo(() => {
    if (authUser?.id) {
      const matched = users.find((u) => u.id === authUser.id)
      if (matched) {
        return matched.active === false ? null : matched
      }
      return authUser.active === false ? null : authUser
    }
    return (
      users.find((u) => u.id === userId && u.active !== false) ||
      users.find((u) => u.active !== false) ||
      users[0] ||
      null
    )
  }, [authUser, users, userId])

  const alerts = useMemo(() => buildAlerts(projects, users), [projects, users])
  const canViewSystemWide = me?.role ? can(me.role, 'export') : false
  const visibleProjects = useMemo(() => {
    if (canViewSystemWide) return projects
    const ownLead = String(me?.name || '').trim().toLowerCase()
    return ownLead
      ? projects.filter((project) => String(project.lead || '').trim().toLowerCase() === ownLead)
      : []
  }, [canViewSystemWide, me?.name, projects])
  const visibleProjectIds = useMemo(
    () => new Set(visibleProjects.map((project) => String(project.id))),
    [visibleProjects],
  )
  const visibleAlerts = useMemo(
    () => alerts.filter((alert) =>
      visibleProjectIds.has(String(alert.projectId)) &&
      (canViewSystemWide || !['Over budget', 'Spending ahead of progress'].includes(alert.title)),
    ),
    [alerts, canViewSystemWide, visibleProjectIds],
  )
  const unread = visibleAlerts.filter((alert) => !read.includes(alert.id)).length

  // Sync projects & users with Supabase on startup
  useEffect(() => {
    if (!isSupabaseConfigured) return
    let cancelled = false

    async function syncFromSupabase() {
      try {
        const [remoteProjects, remoteUsers] = await Promise.all([
          fetchProjects(),
          fetchUsers(),
        ])
        if (cancelled) return

        if (remoteProjects && remoteProjects.length > 0) {
          setProjects(remoteProjects)
        } else {
          const seeded = makeSeedProjects()
          let cachedProjects = []
          try {
            cachedProjects = JSON.parse(window.localStorage.getItem('dict.projects') || '[]')
          } catch {
            cachedProjects = []
          }
          const combinedProjects = [...seeded]
          for (const cachedProject of cachedProjects) {
            if (!combinedProjects.some((project) => project.id === cachedProject.id)) {
              combinedProjects.push(cachedProject)
            } else {
              const index = combinedProjects.findIndex((project) => project.id === cachedProject.id)
              combinedProjects[index] = { ...combinedProjects[index], ...cachedProject }
            }
          }
          await Promise.all(combinedProjects.map((p) => upsertProject(p)))
          if (!cancelled) setProjects(combinedProjects)
        }

        if (remoteUsers && remoteUsers.length > 0) {
          setUsers(remoteUsers)
        } else {
          const seededUsers = makeSeedUsers()
          await Promise.all(seededUsers.map((u) => upsertUser(u)))
          if (!cancelled) setUsers(seededUsers)
        }

        try {
          const mapRecords = await fetchMapRecords()
          if (cancelled) return
          setInfrastructure(mapRecords.infrastructure)
          setActivities(mapRecords.activities)
          if (mapRecords.errors.length) {
            const error = mapRecords.errors.join('; ')
            console.error('Supabase map data sync was partial:', error)
            setDataSync({ status: 'partial', error })
          } else {
            setDataSync({ status: 'connected', error: '' })
          }
        } catch (err) {
          console.error('Supabase map data sync failed:', err)
          if (!cancelled) {
            setDataSync({ status: 'partial', error: err.message })
          }
        }
      } catch (err) {
        console.error('Supabase sync failed, using local cache:', err)
        if (!cancelled) {
          setDataSync({ status: 'error', error: err.message })
        }
      }
    }

    syncFromSupabase()
    return () => {
      cancelled = true
    }
  }, [setProjects, setUsers])

  useEffect(() => {
    if (!supabase) return

    let refreshTimer
    const refreshMapRecords = async () => {
      clearTimeout(refreshTimer)
      refreshTimer = setTimeout(async () => {
        try {
          const records = await fetchMapRecords()
          setInfrastructure(records.infrastructure)
          setActivities(records.activities)
          if (records.errors.length) {
            const error = records.errors.join('; ')
            console.error('Supabase map data refresh was partial:', error)
            setDataSync({ status: 'partial', error })
          } else {
            setDataSync({ status: 'connected', error: '' })
          }
        } catch (err) {
          console.error('Failed to refresh map records:', err)
          setDataSync({ status: 'partial', error: err.message })
        }
      }, 300)
    }

    const channel = supabase
      .channel('map-records')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, async () => {
        try {
          const remoteProjects = await fetchProjects()
          if (remoteProjects) setProjects(remoteProjects)
        } catch (err) {
          console.error('Failed to refresh project markers:', err)
          setDataSync({ status: 'error', error: err.message })
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_users' }, async () => {
        try {
          const remoteUsers = await fetchUsers()
          if (remoteUsers) setUsers(remoteUsers)
        } catch (err) {
          console.error('Failed to refresh analytics user counts:', err)
          setDataSync({ status: 'partial', error: err.message })
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'infrastructure' }, refreshMapRecords)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'activities' }, refreshMapRecords)
      .subscribe()

    return () => {
      clearTimeout(refreshTimer)
      supabase.removeChannel(channel)
    }
  }, [setProjects, setUsers])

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
    async (newUser) => {
      if (!newUser) return
      const normalized = {
        ...newUser,
        id: newUser.id || `u-${Date.now()}`,
        role: newUser.role || 'user',
        active: newUser.active !== false,
      }

      setUsers((list) => {
        const exists = list.some(
          (u) =>
            u.id === normalized.id ||
            (normalized.username &&
              u.username?.toLowerCase() === normalized.username.toLowerCase()) ||
            (normalized.email &&
              u.email?.toLowerCase() === normalized.email.toLowerCase())
        )
        return exists ? list : [...list, normalized]
      })

      try {
        await upsertUser(normalized)
      } catch (err) {
        console.error('Failed to register user in Supabase:', err)
      }
    },
    [setUsers]
  )

  const handleLoginSuccess = useCallback(
    async (loggedInUser) => {
      if (!loggedInUser) return

      let resolvedUser = null

      setUsers((list) => {
        const matched =
          (loggedInUser.id && list.find((u) => u.id === loggedInUser.id)) ||
          (loggedInUser.username &&
            list.find(
              (u) => u.username?.toLowerCase() === loggedInUser.username.toLowerCase()
            )) ||
          (loggedInUser.email &&
            list.find(
              (u) => u.email?.toLowerCase() === loggedInUser.email.toLowerCase()
            ))

        resolvedUser = matched || {
          ...loggedInUser,
          id: loggedInUser.id || `u-${Date.now()}`,
          role: loggedInUser.role || 'user',
          active: loggedInUser.active !== false,
        }

        const exists = list.some((u) => u.id === resolvedUser.id)
        return exists ? list : [...list, resolvedUser]
      })

      const finalUser = resolvedUser || {
        ...loggedInUser,
        id: loggedInUser.id || `u-${Date.now()}`,
        role: loggedInUser.role || 'user',
        active: loggedInUser.active !== false,
      }

      if (finalUser.active === false) {
        notify('This account is inactive')
        return
      }

      try {
        await upsertUser(finalUser)
      } catch (err) {
        console.error('Failed to sync logged-in user to Supabase:', err)
      }

      setAuthUser(finalUser)
      if (finalUser.id) setUserId(finalUser.id)
      setPage('profile')
      window.location.hash = 'profile'
      notify(`Welcome${finalUser.name ? `, ${finalUser.name}` : ''}`)
    },
    [notify, setAuthUser, setUserId, setUsers]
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
      if (found) {
        setAuthUser(found.active === false ? null : found)
      }
    },
    [setAuthUser, setUserId, users]
  )

  const saveProject = async (data) => {
    const nextNum =
      projects.reduce(
        (max, p) => Math.max(max, Number(String(p.id || '').replace(/\D/g, '')) || 0),
        0
      ) + 1

    const normalized = {
      ...data,
      id: data.id || `P-${String(nextNum).padStart(3, '0')}`,
      progress: Number(data.progress) || 0,
      budget: Number(data.budget) || 0,
      spent: Number(data.spent) || 0,
    }

    setProjects((list) => {
      const exists = list.some((p) => p.id === normalized.id)
      return exists
        ? list.map((p) => (p.id === normalized.id ? normalized : p))
        : [...list, normalized]
    })

    try {
      await upsertProject(normalized)
      notify(isSupabaseConfigured ? 'Project saved to Supabase' : 'Project saved')
    } catch (err) {
      console.error('Supabase project save error:', err)
      notify('Saved locally (Supabase error)')
    }
  }

  const deleteProject = async (id) => {
    setProjects((list) => list.filter((p) => p.id !== id))
    try {
      await removeProject(id)
      notify('Project deleted')
    } catch (err) {
      console.error('Supabase project delete error:', err)
      notify('Deleted locally (Supabase error)')
    }
  }

  const saveUser = async (data) => {
    const normalized = {
      ...data,
      id: data.id || `u-${Date.now()}`,
    }

    setUsers((list) => {
      const exists = list.some((u) => u.id === normalized.id)
      return exists
        ? list.map((u) => (u.id === normalized.id ? normalized : u))
        : [...list, normalized]
    })

    if (authUser?.id === normalized.id) {
      setAuthUser(normalized.active === false ? null : normalized)
    }

    try {
      await upsertUser(normalized)
      notify(isSupabaseConfigured ? 'User saved to Supabase' : 'User saved')
    } catch (err) {
      console.error('Supabase user save error:', err)
      notify('Saved locally (Supabase error)')
    }
  }

  const deleteUser = async (id) => {
    setUsers((list) => list.filter((u) => u.id !== id))
    if (authUser?.id === id) {
      setAuthUser(null)
    }
    try {
      await removeUser(id)
      notify('User deleted')
    } catch (err) {
      console.error('Supabase user delete error:', err)
      notify('Deleted locally (Supabase error)')
    }
  }

  const resetData = async () => {
    const seededProjects = makeSeedProjects()
    const seededUsers = makeSeedUsers()
    const seedProjectIds = new Set(seededProjects.map((p) => p.id))
    const seedUserIds = new Set(seededUsers.map((u) => u.id))

    const extraProjectIds = projects
      .map((p) => p.id)
      .filter((id) => id && !seedProjectIds.has(id))
    const extraUserIds = users
      .map((u) => u.id)
      .filter((id) => id && !seedUserIds.has(id))

    setProjects(seededProjects)
    setUsers(seededUsers)
    setUserId('u-1')
    setAuthUser(null)
    setRead([])

    if (isSupabaseConfigured) {
      try {
        await Promise.all([
          ...seededProjects.map((p) => upsertProject(p)),
          ...seededUsers.map((u) => upsertUser(u)),
          ...extraProjectIds.map((id) => removeProject(id)),
          ...extraUserIds.map((id) => removeUser(id)),
        ])
        notify('Sample data restored to Supabase')
        return
      } catch (err) {
        console.error('Supabase reset error:', err)
      }
    }

    notify('Sample data restored')
  }

  const toggleRead = (id) =>
    setRead((r) => (r.includes(id) ? r.filter((x) => x !== id) : [...r, id]))
  const readAll = () => setRead(visibleAlerts.map((alert) => alert.id))

  const pickMuni = (id) => {
    setSelectedMuni(id)
    go('map')
  }

  if (!authUser || !me) {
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
        <Project
          key={muniFilter}
          projects={visibleProjects}
          users={users}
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
          projects={visibleProjects}
          infrastructure={canViewSystemWide ? infrastructure : []}
          activities={canViewSystemWide ? activities : []}
          alerts={visibleAlerts}
          selectedId={selectedMuni}
          onSelect={setSelectedMuni}
          onOpenProjects={(id) => go('projects', id)}
        />
      )
      break
    case 'reports':
      content = (
        <Reports
          projects={visibleProjects}
          alerts={visibleAlerts}
          me={me}
          onExported={() => notify('Report exported')}
        />
      )
      break
    case 'analytics':
      content = (
        <Analytics
          projects={visibleProjects}
          alerts={visibleAlerts}
          infrastructure={infrastructure}
          activities={activities}
          users={users}
          me={me}
          dataSync={dataSync}
          onExported={() => notify('Analytics exported')}
          onOpenProjects={() => go('projects')}
          onOpenMap={() => go('map')}
        />
      )
      break
    case 'notifications':
      content = (
        <Notifications
          alerts={visibleAlerts}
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
    case 'profile':
      content = (
        <Profile
          me={me}
          users={users}
          onLogout={handleLogout}
          onNavigate={go}
        />
      )
      break
  default:
    content = (
      <Dashboard
        projects={visibleProjects}
        alerts={visibleAlerts}
        go={go}
        onPickMuni={pickMuni}
        me={me}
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
          onNavigate={(id) => go(id)}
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