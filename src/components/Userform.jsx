import { useState } from "react";

const ROLE_OPTIONS = [
  { key: "superadmin", label: "Super Admin" },
  { key: "admin", label: "Admin" },
  { key: "officer", label: "Staff" },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function UserForm({
  user,
  existingUsers = [],
  onCancel,
  onSubmit,
}) {
  const [form, setForm] = useState(() => ({
    id: user?.id || "",
    firstName: user?.firstName || "",
    middleName: user?.middleName || "",
    lastName: user?.lastName || "",
    email: user?.email || "",
    contactNumber: user?.contactNumber || "",
    employeeId: user?.employeeId || "",
    position: user?.position || "",
    office: user?.office || "",
    role: user?.role || "officer",
    active: user?.active ?? true,
  }));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const update = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));
  const updateChecked = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.checked }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (
      !form.firstName.trim() ||
      !form.lastName.trim() ||
      !form.email.trim() ||
      !form.contactNumber.trim() ||
      !form.employeeId.trim() ||
      !form.position.trim() ||
      !form.office.trim()
    ) {
      setError("Please fill in all required fields.");
      return;
    }
    if (!EMAIL_RE.test(form.email.trim())) {
      setError("Enter a valid email address.");
      return;
    }

    const emailLower = form.email.trim().toLowerCase();
    const empIdLower = form.employeeId.trim().toLowerCase();
    const duplicate = existingUsers.some((u) => {
      if (u.id === form.id) return false;
      return (
        u.email?.toLowerCase() === emailLower ||
        u.employeeId?.toLowerCase() === empIdLower
      );
    });
    if (duplicate) {
      setError("A user with this email or employee ID already exists.");
      return;
    }

    const name = [form.firstName, form.middleName, form.lastName]
      .filter(Boolean)
      .join(" ");

    setSaving(true);
    try {
      await onSubmit?.({
        ...form,
        name,
        firstName: form.firstName.trim(),
        middleName: form.middleName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        contactNumber: form.contactNumber.trim(),
        employeeId: form.employeeId.trim(),
        position: form.position.trim(),
        office: form.office.trim(),
      });
    } catch (err) {
      setError(err?.message || "Something went wrong while saving.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="form__row">
        <label className="field">
          <span className="field__label">First name *</span>
          <input
            value={form.firstName}
            onChange={update("firstName")}
            required
          />
        </label>
        <label className="field">
          <span className="field__label">Middle name</span>
          <input value={form.middleName} onChange={update("middleName")} />
        </label>
      </div>
      <label className="field">
        <span className="field__label">Last name *</span>
        <input value={form.lastName} onChange={update("lastName")} required />
      </label>
      <div className="form__row">
        <label className="field">
          <span className="field__label">Email address *</span>
          <input
            type="email"
            value={form.email}
            onChange={update("email")}
            required
          />
        </label>
        <label className="field">
          <span className="field__label">Contact number *</span>
          <input
            value={form.contactNumber}
            onChange={update("contactNumber")}
            required
          />
        </label>
      </div>
      <div className="form__row">
        <label className="field">
          <span className="field__label">Employee ID *</span>
          <input
            value={form.employeeId}
            onChange={update("employeeId")}
            required
          />
        </label>
        <label className="field">
          <span className="field__label">Position / Designation *</span>
          <input value={form.position} onChange={update("position")} required />
        </label>
      </div>
      <div className="form__row">
        <label className="field">
          <span className="field__label">Office / Department *</span>
          <input value={form.office} onChange={update("office")} required />
        </label>
        <label className="field">
          <span className="field__label">Role *</span>
          <select value={form.role} onChange={update("role")}>
            {ROLE_OPTIONS.map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="field">
        <span className="field__label">Account status</span>
        <select
          value={form.active ? "active" : "inactive"}
          onChange={(e) =>
            setForm((f) => ({ ...f, active: e.target.value === "active" }))
          }
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </label>
      {error && <p className="field__error">{error}</p>}
      <div className="form__actions">
        <button
          type="button"
          className="btn"
          onClick={onCancel}
          disabled={saving}
        >
          Cancel
        </button>
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? "Creating…" : "Create User"}
        </button>
      </div>
    </form>
  );
}
