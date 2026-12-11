//DEC 1 Accomplish
 
import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { ROLES, can } from '../lib/rules.js'
import './Topbar.css'
 
export default function Topbar({
  me,
  users = [],
  onSwitch,
  onLogout,
  onNavigate,
  unread = 0,
  onBell,
  onMenu,
  Menu,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
 
  const openMobileNav = onMenu || Menu
  const canManageUsers = me?.role && can(me.role, 'users')
 
  useEffect(() => {
    if (!menuOpen) return
 
    const handleOutsideClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
 
    const handleEscape = (e) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
 
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [menuOpen])
 
  const goTo = (pageId) => {
    setMenuOpen(false)
    if (onNavigate) onNavigate(pageId)
    else window.location.hash = pageId
  }
 
  return (
    <div className="topbar">
      <div className="topbar-menu-wrap" ref={menuRef}>
        <button
          type="button"
          className="icon-btn topbar_menu topbar__menu-btn"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Open settings and menu"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
        >
          <Icon name="menu" size={22} />
        </button>
 
        {menuOpen && (
          <div className="topbar-dropdown" role="menu">
            <div className="topbar-dropdown__user">
              <strong>{me?.name || me?.username}</strong>
              <span>{ROLES[me?.role]?.label || me?.role || 'User'}</span>
            </div>
 
            <div className="topbar-dropdown__divider" role="separator" />
 
            {openMobileNav && (
              <button
                type="button"
                role="menuitem"
                className="topbar-dropdown__item"
                onClick={() => {
                  setMenuOpen(false)
                  openMobileNav()
                }}
              >
                Navigation Menu
              </button>
            )}
 
            {canManageUsers && (
              <button
                type="button"
                role="menuitem"
                className="topbar-dropdown__item"
                onClick={() => goTo('users')}
              >
                Users &amp; Role Settings
              </button>
            )}
 
            <button
              type="button"
              role="menuitem"
              className="topbar-dropdown__item"
              onClick={() => goTo('reports')}
            >
              Reports &amp; Export
            </button>
 
            <button
              type="button"
              role="menuitem"
              className="topbar-dropdown__item"
              onClick={() => {
                setMenuOpen(false)
                if (onBell) onBell()
                else goTo('notifications')
              }}
            >
              Alerts &amp; Notifications
              {unread > 0 && (
                <span className="topbar-dropdown__pill">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </button>
 
            <div className="topbar-dropdown__divider" role="separator" />
 
            <button
              type="button"
              role="menuitem"
              className="topbar-dropdown__item topbar-dropdown__item--danger"
              onClick={() => {
                setMenuOpen(false)
                if (onLogout) onLogout()
              }}
            >
              Log out
            </button>
          </div>
        )}
      </div>
 
      <div className="topbar__spacer topbar_space" />
 
      <label className="switcher">
        <span>Signed in as</span>
        <select
          value={me?.id || ''}
          onChange={(e) => onSwitch && onSwitch(e.target.value)}
        >
          {users
            .filter((u) => u.active !== false)
            .map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({ROLES[u.role]?.label || u.role})
              </option>
            ))}
        </select>
      </label>
 
      <button
        type="button"
        className="icon-btn bell"
        onClick={onBell}
        aria-label={unread ? `${unread} unread alerts` : 'Alerts'}
      >
        <Icon name="bell" size={20} />
        {unread > 0 && (
          <span className="bell__dot">{unread > 9 ? '9+' : unread}</span>
        )}
      </button>
    </div>
  )
}