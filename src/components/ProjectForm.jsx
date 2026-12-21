import { useState } from "react";
import { CATEGORIES, STATUSES } from "../lib/rules.js";
import { MUNICIPALITIES } from "../data/municipalities.js";

const PRIORITIES = ["Low", "Medium", "High", "Critical"];

function genCode() {
  return `PRJ-${Date.now().toString(36).toUpperCase()}`;
}

export default function ProjectForm({
  project,
  restricted = false,
  staffOptions = [],
  onCancel,
  onSubmit,
}) {
  const [form, setForm] = useState(() => ({
    id: project?.id || "",
    code: project?.code || (project ? "" : genCode()),
    name: project?.name || "",
    description: project?.description || project?.notes || "",
    category: project?.category || CATEGORIES[0],
    type: project?.type || "",
    location: project?.location || "",
    municipalityId: project?.municipalityId || MUNICIPALITIES[0]?.id || "",
    barangay: project?.barangay || "",
    latitude: project?.latitude ?? "",
    longitude: project?.longitude ?? "",
    managerId: project?.managerId || "",
    assignedStaff: project?.assignedStaff || [],
    status: project?.status || STATUSES[0],
    priority: project?.priority || "Medium",
    progress: project?.progress ?? 0,
    budget: project?.budget ?? 0,
    spent: project?.spent ?? 0,
    fundingSource: project?.fundingSource || "",
    start: project?.start || "",
    end: project?.end || "",
    lead: project?.lead || "",
    notes: project?.notes || "",
  }));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const update = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const toggleStaff = (id) => {
    setForm((f) => ({
      ...f,
      assignedStaff: f.assignedStaff.includes(id)
        ? f.assignedStaff.filter((x) => x !== id)
        : [...f.assignedStaff, id],
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const progress = Number(form.progress);
    const budget = Number(form.budget);
    const latitude = form.latitude === "" ? null : Number(form.latitude);
    const longitude = form.longitude === "" ? null : Number(form.longitude);

    if (
      !restricted &&
      (!form.name.trim() || !form.municipalityId || !form.category)
    ) {
      setError("Project title, category, and municipality are required.");
      return;
    }
    if (!restricted && form.start && form.end && form.start > form.end) {
      setError("Start date must be before the expected completion date.");
      return;
    }
    if (!restricted && (!Number.isFinite(budget) || budget < 0)) {
      setError("Enter a valid, positive project budget.");
      return;
    }
    if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
      setError("Progress must be between 0 and 100.");
      return;
    }
    if (
      (latitude != null && (latitude < -90 || latitude > 90)) ||
      (longitude != null && (longitude < -180 || longitude > 180))
    ) {
      setError("Enter valid latitude and longitude coordinates.");
      return;
    }

    setSaving(true);
    try {
      await onSubmit?.({
        ...form,
        code: form.code.trim() || genCode(),
        name: form.name.trim(),
        description: form.description.trim(),
        lead: form.lead.trim(),
        notes: form.notes.trim(),
        location: form.location.trim(),
        barangay: form.barangay.trim(),
        fundingSource: form.fundingSource.trim(),
        progress,
        budget,
        latitude,
        longitude,
      });
    } catch (err) {
      setError(err?.message || "Something went wrong while saving.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      {restricted && (
        <p className="form__note">
          Your account can update status and progress only.
        </p>
      )}

      <label className="field">
        <span className="field__label">Project title *</span>
        <input
          value={form.name}
          onChange={update("name")}
          required={!restricted}
          disabled={restricted}
        />
      </label>
      <div className="form__row">
        <label className="field">
          <span className="field__label">Project code</span>
          <input
            value={form.code}
            onChange={update("code")}
            disabled={restricted}
            placeholder="Auto-generated if left blank"
          />
        </label>
        <label className="field">
          <span className="field__label">Project type</span>
          <input
            value={form.type}
            onChange={update("type")}
            disabled={restricted}
          />
        </label>
      </div>
      <label className="field">
        <span className="field__label">Description</span>
        <textarea
          rows="3"
          value={form.description}
          onChange={update("description")}
          disabled={restricted}
        />
      </label>

      <div className="form__row">
        <label className="field">
          <span className="field__label">Category *</span>
          <select
            value={form.category}
            onChange={update("category")}
            disabled={restricted}
          >
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field__label">Municipality / City *</span>
          <select
            value={form.municipalityId}
            onChange={update("municipalityId")}
            disabled={restricted}
          >
            {MUNICIPALITIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="form__row">
        <label className="field">
          <span className="field__label">Barangay</span>
          <input
            value={form.barangay}
            onChange={update("barangay")}
            disabled={restricted}
          />
        </label>
        <label className="field">
          <span className="field__label">Location</span>
          <input
            value={form.location}
            onChange={update("location")}
            disabled={restricted}
            placeholder="Exact address"
          />
        </label>
      </div>
      <div className="form__row">
        <label className="field">
          <span className="field__label">Latitude</span>
          <input
            type="number"
            min="-90"
            max="90"
            step="any"
            value={form.latitude}
            onChange={update("latitude")}
            disabled={restricted}
          />
        </label>
        <label className="field">
          <span className="field__label">Longitude</span>
          <input
            type="number"
            min="-180"
            max="180"
            step="any"
            value={form.longitude}
            onChange={update("longitude")}
            disabled={restricted}
          />
        </label>
      </div>

      <label className="field">
        <span className="field__label">Project manager</span>
        <select
          value={form.managerId}
          onChange={update("managerId")}
          disabled={restricted}
        >
          <option value="">Unassigned</option>
          {staffOptions.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
      </label>
      <div className="field">
        <span className="field__label">Assigned staff</span>
        <div className="form__note" style={{ display: "grid", gap: 6 }}>
          {staffOptions.length === 0 && (
            <span className="muted">No staff available.</span>
          )}
          {staffOptions.map((u) => (
            <label className="check" key={u.id}>
              <input
                type="checkbox"
                checked={form.assignedStaff.includes(u.id)}
                onChange={() => toggleStaff(u.id)}
                disabled={restricted}
              />
              <span>{u.name}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="form__row">
        <label className="field">
          <span className="field__label">Start date</span>
          <input
            type="date"
            value={form.start}
            onChange={update("start")}
            disabled={restricted}
          />
        </label>
        <label className="field">
          <span className="field__label">Expected completion date</span>
          <input
            type="date"
            value={form.end}
            onChange={update("end")}
            disabled={restricted}
          />
        </label>
      </div>

      <div className="form__row">
        <label className="field">
          <span className="field__label">Project budget (PHP) *</span>
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.budget}
            onChange={update("budget")}
            disabled={restricted}
            required={!restricted}
          />
        </label>
        <label className="field">
          <span className="field__label">Funding source</span>
          <input
            value={form.fundingSource}
            onChange={update("fundingSource")}
            disabled={restricted}
          />
        </label>
      </div>
      <label className="field">
        <span className="field__label">Spent (PHP)</span>
        <input
          type="number"
          min="0"
          step="0.01"
          value={form.spent}
          onChange={update("spent")}
          disabled={restricted}
        />
      </label>

      <div className="form__row">
        <label className="field">
          <span className="field__label">Status</span>
          <select value={form.status} onChange={update("status")}>
            {STATUSES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field__label">Priority</span>
          <select
            value={form.priority}
            onChange={update("priority")}
            disabled={restricted}
          >
            {PRIORITIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="field">
        <span className="field__label">Progress (%)</span>
        <input
          type="number"
          min="0"
          max="100"
          value={form.progress}
          onChange={update("progress")}
        />
      </label>

      <label className="field">
        <span className="field__label">Project lead</span>
        <input
          value={form.lead}
          onChange={update("lead")}
          disabled={restricted}
        />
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
          {saving ? "Creating…" : project ? "Save changes" : "Create Project"}
        </button>
      </div>
    </form>
  );
}
