import { useState } from "react";
import Icon from "../components/Icon.jsx";
import Modal from "../components/Modal.jsx";
import UserForm from "../components/UserForm.jsx";
import { PageHeader, EmptyState } from "../components/ui.jsx";
import { ROLES, can } from "../lib/rules.js";

export default function Users({ users = [], me, onSave, onDelete, onReset }) {
  const allowed = me?.role ? can(me.role, "users") : false;
  const [editing, setEditing] = useState(null);

  const handleSaveUser = async (data) => {
    if (!onSave) {
      setEditing(null);
      return;
    }
    const isCreating = editing === "new";
    const baseUser =
      !isCreating && editing && typeof editing === "object" ? editing : {};
    await onSave({
      ...baseUser,
      ...data,
      id: data.id || baseUser.id || `u-${Date.now()}`,
    });
    setEditing(null);
  };

  if (!allowed) {
    return (
      <>
        <PageHeader title="Users" subtitle="Accounts and access roles." />
        <EmptyState
          title="Restricted"
          text="Only administrators can view and manage user accounts."
        />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Users" subtitle="Accounts and access roles.">
        <button type="button" className="btn" onClick={onReset}>
          Reset data
        </button>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => setEditing("new")}
        >
          <Icon name="plus" /> Add user
        </button>
      </PageHeader>
      {users.length === 0 ? (
        <EmptyState
          title="No users"
          text="Restore sample data or add a new user."
        />
      ) : (
        <div className="panel panel--flush">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Employee ID</th>
                  <th>Role</th>
                  <th>Office</th>
                  <th>Status</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{u.employeeId}</td>
                    <td>{ROLES[u.role]?.label || u.role}</td>
                    <td>{u.office}</td>
                    <td>{u.active ? "Active" : "Inactive"}</td>
                    <td className="actions">
                      <button
                        type="button"
                        className="icon-btn"
                        title="Edit user"
                        aria-label={`Edit ${u.name}`}
                        onClick={() => setEditing(u)}
                      >
                        <Icon name="edit" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn icon-btn--danger"
                        title="Delete user"
                        aria-label={`Delete ${u.name}`}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Delete "${u.name}"? This cannot be undone.`,
                            )
                          )
                            onDelete?.(u.id);
                        }}
                      >
                        <Icon name="trash" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editing && (
        <Modal
          title={editing === "new" ? "Add user" : "Edit user"}
          onClose={() => setEditing(null)}
        >
          <UserForm
            user={editing === "new" ? null : editing}
            existingUsers={users}
            onCancel={() => setEditing(null)}
            onSubmit={handleSaveUser}
          />
        </Modal>
      )}
    </>
  );
}
