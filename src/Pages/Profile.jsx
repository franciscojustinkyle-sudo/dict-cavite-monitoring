import { useMemo } from 'react'
import { ROLES, can } from '../lib/rules.js'
import { fmtDate } from '../lib/format.js'

export default function Profile({ me, users, onLogout, onNavigate }) {
  const roleLabel = ROLES[me?.role]?.label || me?.role || 'User'

  return (
    <div className="profile-screen">
      <div className="profile-header">
        <div className="profile-avatar">
          <div className="dict-logo">
            <img src="/assets/dictlogo.png" alt="DICT Logo" />
          </div>
          <h1>DICT Cavite Monitoring</h1>
        </div>
        <div className="profile-info">
          <strong>{me?.name || me?.username}</strong>
          <span>{roleLabel}</span>
        </div>
      </div>

      <div className="profile-content">
        <dl>
          <div>
            <dt>Username</dt>
            <dd>{me?.username}</dd>
          </div>
          {me?.email && (
            <div>
              <dt>Email</dt>
              <dd>{me?.email}</dd>
            </div>
          )}
          <div>
            <dt>Account Status</dt>
            <dd>{me?.active !== false ? 'Active' : 'Inactive'}</dd>
          </div>
        </dl>
      </div>

      <div className="profile-actions">
        <button
          className="btn btn--primary"
          onClick={() => onNavigate('dashboard')}
        >
          View Dashboard
        </button>
        <button
          className="btn btn--secondary"
          onClick={onLogout}
        >
          Log Out
        </button>
      </div>
    </div>
  )
}