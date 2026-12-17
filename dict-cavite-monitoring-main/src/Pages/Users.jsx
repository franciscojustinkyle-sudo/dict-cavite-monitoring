import { useMemo, useState } from "react";
import Icon from "../components/Icon.jsx";
import Modal from "../components/Modal.jsx";
import { PageHeader, EmptyState } from "../components/ui.jsx";
import { ROLES, can } from "../lib/rules.js";

export default function Users({ users = [], me, onSave, onDelete, onReset }) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [formError, setFormError] = useState("");
  const allowed = me?.role
    ? me.role === "admin" || can(me.role, "users")
    : false;

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return users.filter(
      (user) =>
        !term ||
        [
          user.name,
          user.username,
          user.email,
          user.office,
          ROLES[user.role]?.label,
          user.role,
        ].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(term),
        ),
    );
  }, [query, users]);

  const openCreate = () => {
    setFormError("");
    setEditing({
      id: "",
      username: "",
      password: "",
      name: "",
      email: "",
      role: "user",
      office: "",
      active: true,
    });
  };

  const openEdit = (user) => {
    setFormError("");
    setEditing({ ...user, password: "" });
  };

  const saveUser = (event) => {
    event.preventDefault();
    if (!editing) return;

    const existingUser = users.find((user) => user.id === editing.id);

    const normalized = {
      ...editing,
      name: editing.name.trim(),
      username: editing.username.trim(),
      email: editing.email.trim(),
      office: editing.office.trim(),
      password: editing.password || existingUser?.password || "",
    };

    if (
      !normalized.name ||
      !normalized.username ||
      !normalized.email ||
      !normalized.role
    ) {
      setFormError("Name, username, email, and role are required.");
      return;
    }

    const duplicate = users.some(
      (user) =>
        user.id !== normalized.id &&
        (user.username?.toLowerCase() === normalized.username.toLowerCase() ||
          user.email?.toLowerCase() === normalized.email.toLowerCase()),
    );
    if (duplicate) {
      setFormError("A user with that username or email already exists.");
      return;
    }

    onSave?.({
      ...normalized,
      id: editing.id || undefined,
      active: Boolean(editing.active),
    });
    setEditing(null);
  };

  return (
    <>
      <PageHeader title="Users" subtitle="Accounts and access roles.">
        {allowed && (
          <>
            <button type="button" className="btn" onClick={onReset}>
              Reset data
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={openCreate}
            >
              <Icon name="plus" /> Add user
            </button>
          </>
        )}
      </PageHeader>

      {allowed && (
        <div className="toolbar">
          <label className="search">
            <Icon name="search" />
            <input
              type="search"
              placeholder="Search users"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search users"
            />
          </label>
        </div>
      )}

      {users.length === 0 ? (
        <EmptyState title="No users" text="Restore sample data to add users." />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No users match"
          text="Try a different search term."
        />
      ) : (
        <div className="panel panel--flush">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Office</th>
                  <th>Status</th>
                  {allowed && <th className="right">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((u) => (
                  <tr key={u.id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{ROLES[u.role]?.label || u.role}</td>
                    <td>{u.office}</td>
                    <td>{u.active ? "Active" : "Inactive"}</td>
                    {allowed && (
                      <td className="actions">
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => openEdit(u)}
                          aria-label={`Edit ${u.name}`}
                          title="Edit user"
                        >
                          <Icon name="edit" size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          onClick={() => setDeleteTarget(u)}
                          aria-label={`Delete ${u.name}`}
                          title="Delete user"
                          disabled={u.id === me?.id}
                        >
                          <Icon name="trash" size={16} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editing && (
        <Modal
          title={editing.id ? "Edit user" : "Add user"}
          subtitle="Manage account details and access role."
          onClose={() => setEditing(null)}
          bodyClassName="modal__body--form"
        >
          <form className="form" onSubmit={saveUser}>
            <div className="form__fields">
              <div className="form__row">
                <label className="field">
                  <span className="field__label">Full name</span>
                  <input
                    value={editing.name}
                    onChange={(event) =>
                      setEditing({ ...editing, name: event.target.value })
                    }
                    required
                  />
                </label>
                <label className="field">
                  <span className="field__label">Username</span>
                  <input
                    value={editing.username}
                    onChange={(event) =>
                      setEditing({ ...editing, username: event.target.value })
                    }
                    required
                  />
                </label>
              </div>
              <div className="form__row">
                <label className="field">
                  <span className="field__label">Email</span>
                  <input
                    type="email"
                    value={editing.email}
                    onChange={(event) =>
                      setEditing({ ...editing, email: event.target.value })
                    }
                    required
                  />
                </label>
                <label className="field">
                  <span className="field__label">Password</span>
                  <input
                    type="password"
                    value={editing.password || ""}
                    onChange={(event) =>
                      setEditing({ ...editing, password: event.target.value })
                    }
                    placeholder={
                      editing.id ? "Leave blank to keep current password" : ""
                    }
                    required={!editing.id}
                  />
                </label>
              </div>
              <div className="form__row">
                <label className="field">
                  <span className="field__label">Role</span>
                  <select
                    value={editing.role}
                    onChange={(event) =>
                      setEditing({ ...editing, role: event.target.value })
                    }
                  >
                    {Object.entries(ROLES).map(([key, role]) => (
                      <option key={key} value={key}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="field__label">Office</span>
                  <input
                    value={editing.office}
                    onChange={(event) =>
                      setEditing({ ...editing, office: event.target.value })
                    }
                  />
                </label>
              </div>
              <label className="check">
                <input
                  type="checkbox"
                  checked={Boolean(editing.active)}
                  onChange={(event) =>
                    setEditing({ ...editing, active: event.target.checked })
                  }
                />
                Active account
              </label>
              {formError && <p className="field__error">{formError}</p>}
            </div>
            <div className="form__actions">
              <button
                type="button"
                className="btn"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn--primary">
                {editing.id ? "Save changes" : "Add user"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <Modal
          title="Delete user"
          subtitle={`Remove ${deleteTarget.name}? This action cannot be undone.`}
          onClose={() => setDeleteTarget(null)}
        >
          <div className="form__actions">
            <button
              type="button"
              className="btn"
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                onDelete?.(deleteTarget.id);
                setDeleteTarget(null);
              }}
            >
              Delete user
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
