import { useEffect, useMemo, useState } from "react";
import Icon from "./Icon.jsx";
import Modal from "./Modal.jsx";
import { EmptyState, PageHeader, ProgressBar, StatusBadge } from "./ui.jsx";
import { CATEGORIES, STATUSES, can } from "../lib/rules.js";
import { daysFromToday, fmtDate, peso } from "../lib/format.js";
import { MUNICIPALITIES, muniName } from "../data/municipalities.js";
import ProjectLocationPicker from "./ProjectLocationPicker.jsx";

export function ProjectForm({
  project,
  restricted = false,
  onCancel,
  onSubmit,
}) {
  const [form, setForm] = useState(() => ({
    id: project?.id || "",
    name: project?.name || "",
    category: project?.category || CATEGORIES[0],
    municipalityId:
      project?.municipalityId || project?.muniId || MUNICIPALITIES[0]?.id || "",
    status: project?.status || STATUSES[0],
    progress: project?.progress ?? 0,
    budget: project?.budget ?? 0,
    spent: project?.spent ?? 0,
    start: project?.start || "",
    end: project?.end || "",
    lead: project?.lead || "",
    notes: project?.notes || "",
    location: project?.location || "",
    description: project?.description || project?.notes || "",
    latitude: project?.latitude ?? "",
    longitude: project?.longitude ?? "",
  }));
  const [error, setError] = useState("");

  const update = (field) => (event) => {
    const value = event.target.value;
    setForm((current) =>
      field === "municipalityId"
        ? {
            ...current,
            municipalityId: value,
            location: "",
            latitude: "",
            longitude: "",
          }
        : { ...current, [field]: value },
    );
  };

  const setProjectCoordinates = (latitude, longitude) => {
    setForm((current) => ({
      ...current,
      latitude: latitude.toFixed(6),
      longitude: longitude.toFixed(6),
    }));
  };

  const submit = (event) => {
    event.preventDefault();

    const progress = Number(form.progress);
    const budget = Number(form.budget);
    const spent = Number(form.spent);
    const latitude = form.latitude === "" ? null : Number(form.latitude);
    const longitude = form.longitude === "" ? null : Number(form.longitude);

    if (
      !restricted &&
      (!form.name.trim() || !form.municipalityId || !form.category)
    ) {
      setError("Project name, category, and municipality are required.");
      return;
    }
    if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
      setError("Progress must be between 0 and 100.");
      return;
    }
    if (
      !restricted &&
      (!Number.isFinite(budget) ||
        budget < 0 ||
        !Number.isFinite(spent) ||
        spent < 0)
    ) {
      setError("Budget and spent must be valid non-negative amounts.");
      return;
    }
    if (!restricted && form.start && form.end && form.end < form.start) {
      setError("Deadline cannot be earlier than the start date.");
      return;
    }
    if (
      (latitude != null &&
        (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
      (longitude != null &&
        (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))
    ) {
      setError("Enter valid latitude and longitude coordinates.");
      return;
    }

    onSubmit?.({
      ...form,
      name: form.name.trim(),
      lead: form.lead.trim(),
      notes: form.notes.trim(),
      location: form.location.trim(),
      description: form.description.trim(),
      progress,
      budget,
      spent,
      latitude,
      longitude,
    });
  };

  return (
    <form className="form" onSubmit={submit}>
      <div className="form__fields">
        {restricted && (
          <p className="form__note">
            Your account can update progress and status, but other project
            details are read-only.
          </p>
        )}
        <label className="field">
          <span className="field__label">Project name</span>
          <input
            value={form.name}
            onChange={update("name")}
            required={!restricted}
            disabled={restricted}
          />
        </label>
        <div className="form__row">
          <label className="field">
            <span className="field__label">Category</span>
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
            <span className="field__label">Municipality</span>
            <select
              value={form.municipalityId}
              onChange={update("municipalityId")}
              required={!restricted}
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
            <span className="field__label">Progress (%)</span>
            <input
              type="number"
              min="0"
              max="100"
              value={form.progress}
              onChange={update("progress")}
            />
          </label>
        </div>
        <label className="field">
          <span className="field__label">Barangay / project location</span>
          <input
            value={form.location}
            onChange={update("location")}
            disabled={restricted}
            placeholder="Barangay, address, or site name"
          />
        </label>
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
        <div className="project-location-picker">
          <div>
            <p className="field__label">Pin the project site</p>
            <p className="small muted">
              Click the map at the project’s barangay or site. Enter the
              barangay name above.
            </p>
          </div>
          <ProjectLocationPicker
            municipalityId={form.municipalityId}
            latitude={form.latitude}
            longitude={form.longitude}
            disabled={restricted}
            onChange={setProjectCoordinates}
          />
        </div>
        <div className="form__row">
          <label className="field">
            <span className="field__label">Budget (PHP)</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.budget}
              onChange={update("budget")}
              disabled={restricted}
            />
          </label>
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
            <span className="field__label">Deadline</span>
            <input
              type="date"
              value={form.end}
              onChange={update("end")}
              disabled={restricted}
            />
          </label>
        </div>
        <label className="field">
          <span className="field__label">Project lead</span>
          <input
            value={form.lead}
            onChange={update("lead")}
            disabled={restricted}
          />
        </label>
        <label className="field">
          <span className="field__label">Description</span>
          <textarea
            rows="3"
            value={form.description}
            onChange={update("description")}
            disabled={restricted}
          />
        </label>
        {error && <p className="field__error">{error}</p>}
      </div>
      <div className="form__actions">
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn--primary">
          {project ? "Save changes" : "Add project"}
        </button>
      </div>
    </form>
  );
}

const SORTS = {
  end: {
    label: "Deadline (soonest)",
    fn: (a, b) => (a.end || "").localeCompare(b.end || ""),
  },
  progress: {
    label: "Progress (highest)",
    fn: (a, b) => (b.progress || 0) - (a.progress || 0),
  },
  budget: {
    label: "Budget (largest)",
    fn: (a, b) => (b.budget || 0) - (a.budget || 0),
  },
  name: {
    label: "Name (A to Z)",
    fn: (a, b) => (a.name || "").localeCompare(b.name || ""),
  },
};

function resolveRoleKey(role) {
  const raw = String(role || "")
    .trim()
    .toLowerCase();
  if (raw === "administrator" || raw === "admin") return "admin";
  if (raw === "project officer" || raw === "officer") return "officer";
  if (raw === "field staff" || raw === "user") return "user";
  if (raw === "viewer" || raw === "guest") return "viewer";
  return raw;
}

function nextProjectId(projects = []) {
  const maxNum = projects.reduce((max, p) => {
    const match = String(p?.id || "").match(/(\d+)/);
    const num = match ? Number(match[1]) : 0;
    return Number.isFinite(num) && num > max ? num : max;
  }, 0);
  return `P-${String(maxNum + 1).padStart(3, "0")}`;
}

export default function Projects({
  projects = [],
  me,
  initialMuni = "",
  onSave,
  onDelete,
}) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [muni, setMuni] = useState(initialMuni);
  const [sort, setSort] = useState("end");
  const [editing, setEditing] = useState(null);
  const [savedProjectName, setSavedProjectName] = useState("");

  useEffect(() => {
    setMuni(initialMuni);
  }, [initialMuni]);

  const roleKey = resolveRoleKey(me?.role);
  const isAdmin = roleKey === "admin";
  const canCreate = isAdmin || (roleKey ? can(roleKey, "create") : false);
  const canEdit = isAdmin || (roleKey ? can(roleKey, "edit") : false);
  const canProgress =
    isAdmin || (roleKey ? can(roleKey, "updateProgress") : false);
  const canDelete = isAdmin || (roleKey ? can(roleKey, "delete") : false);
  const hasFilters = Boolean(q || status || category || muni);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return projects
      .filter((p) => !status || p.status === status)
      .filter((p) => !category || p.category === category)
      .filter((p) => !muni || p.municipalityId === muni)
      .filter(
        (p) =>
          !term ||
          [p.name, p.lead, p.category, muniName(p.municipalityId)].some((v) =>
            (v ?? "").toLowerCase().includes(term),
          ),
      )
      .sort(SORTS[sort].fn);
  }, [projects, q, status, category, muni, sort]);

  const clear = () => {
    setQ("");
    setStatus("");
    setCategory("");
    setMuni("");
  };

  const handleSaveProject = async (data) => {
    if (!onSave) {
      setEditing(null);
      return;
    }

    const isCreating = editing === "new";
    const baseProject =
      !isCreating && editing && typeof editing === "object" ? editing : {};

    const payload = {
      ...baseProject,
      ...data,
      id: data?.id || baseProject.id || nextProjectId(projects),
      progress: Number(data?.progress ?? baseProject.progress ?? 0),
      budget: Number(data?.budget ?? baseProject.budget ?? 0),
      spent: Number(data?.spent ?? baseProject.spent ?? 0),
    };

    const saved = await onSave(payload, { isNew: isCreating });
    setEditing(null);
    if (saved) setSavedProjectName(payload.name);
  };

  return (
    <>
      <PageHeader
        title="Projects"
        subtitle="Progress, budget and timeline of every ICT initiative."
      >
        {canCreate && (
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setEditing("new")}
          >
            <Icon name="plus" /> New project
          </button>
        )}
      </PageHeader>

      <div className="toolbar">
        <label className="search">
          <Icon name="search" />
          <input
            type="search"
            placeholder="Search by name, lead, place or category"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search projects"
          />
        </label>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="">All status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={muni}
          onChange={(e) => setMuni(e.target.value)}
          aria-label="Filter by city or municipality"
        >
          <option value="">All of Cavite</option>
          {MUNICIPALITIES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort projects"
        >
          {Object.entries(SORTS).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
      </div>

      <p className="result-count" aria-live="polite">
        {rows.length} of {projects.length} projects
      </p>

      {rows.length === 0 ? (
        <EmptyState
          title="No projects match"
          text="Try different filters or clear them to see every project."
        >
          {hasFilters && (
            <button type="button" className="btn" onClick={clear}>
              Clear filters
            </button>
          )}
        </EmptyState>
      ) : (
        <div className="panel panel--flush">
          <div className="table-wrap">
            <table className="table table--projects">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Progress</th>
                  <th className="right">Spent / budget</th>
                  <th>Deadline</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const d = daysFromToday(p.end);
                  return (
                    <tr key={p.id}>
                      <td className="table__name">
                        {p.name}
                        <small className="muted">
                          {p.id} · {p.category} · {p.lead || "No lead"}
                        </small>
                      </td>
                      <td>{muniName(p.municipalityId)}</td>
                      <td>
                        <StatusBadge status={p.status} />
                      </td>
                      <td>
                        <ProgressBar
                          value={p.progress}
                          label={`${p.name} progress`}
                        />
                      </td>
                      <td className="right num">
                        {peso(p.spent)}
                        <small
                          className={p.spent > p.budget ? "is-late" : "muted"}
                        >
                          of {peso(p.budget)}
                        </small>
                      </td>
                      <td>
                        {fmtDate(p.end)}
                        <small
                          className={
                            p.status !== "Completed" && d < 0
                              ? "is-late"
                              : "muted"
                          }
                        >
                          {p.status === "Completed"
                            ? "Completed"
                            : d < 0
                              ? `${-d} days overdue`
                              : d === 0
                                ? "Due today"
                                : `${d} days left`}
                        </small>
                      </td>
                      <td className="actions">
                        {(canEdit || canProgress) && (
                          <button
                            type="button"
                            className="icon-btn"
                            title={canEdit ? "Edit project" : "Update progress"}
                            aria-label={`${canEdit ? "Edit" : "Update"} ${p.name}`}
                            onClick={() => setEditing(p)}
                          >
                            <Icon name="edit" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            className="icon-btn icon-btn--danger"
                            title="Delete project"
                            aria-label={`Delete ${p.name}`}
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Delete "${p.name}"? This cannot be undone.`,
                                )
                              ) {
                                onDelete?.(p.id);
                              }
                            }}
                          >
                            <Icon name="trash" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editing && (
        <Modal
          title={
            editing === "new"
              ? "New project"
              : canEdit
                ? "Edit project"
                : "Update progress"
          }
          onClose={() => setEditing(null)}
          bodyClassName="modal__body--form"
        >
          <ProjectForm
            project={editing === "new" ? null : editing}
            restricted={editing !== "new" && !canEdit}
            onCancel={() => setEditing(null)}
            onSubmit={handleSaveProject}
          />
        </Modal>
      )}
      {savedProjectName && (
        <Modal title="Project saved" onClose={() => setSavedProjectName("")}>
          <p>{savedProjectName} has been saved successfully.</p>
          <div className="form__actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => setSavedProjectName("")}
            >
              Close
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

//DEC 10//
