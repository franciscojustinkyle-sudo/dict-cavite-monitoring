import Icon from '../components/Icon.jsx'
import { PageHeader, EmptyState } from '../components/ui.jsx'
import { ROLES, can } from '../lib/rules.js'

export default function Users({ users = [], me, onSave, onDelete, onReset }) {
  const allowed = me?.role ? can(me.role, 'users') : false

  return (
    <>
      <PageHeader title="Users" subtitle="Accounts and access roles.">
        {allowed && <button type="button" className="btn" onClick={onReset}>Reset data</button>}
      </PageHeader>
      {users.length === 0 ? (
        <EmptyState title="No users" text="Restore sample data to add users." />
      ) : (
        <div className="panel panel--flush">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Office</th><th>Status</th></tr></thead>
              <tbody>{users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{ROLES[u.role]?.label || u.role}</td>
                  <td>{u.office}</td>
                  <td>{u.active ? 'Active' : 'Inactive'}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      )}
    </>
  )
}
