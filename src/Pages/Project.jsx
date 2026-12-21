import { useEffect, useMemo, useState } from "react";
import Icon from "../components/Icon.jsx";
import Modal from "../components/Modal.jsx";
import ProjectForm from "../components/ProjectForm.jsx";
import {
  EmptyState,
  PageHeader,
  ProgressBar,
  StatusBadge,
} from "../components/ui.jsx";
import { CATEGORIES, STATUSES, can } from "../lib/rules.js";
import { daysFromToday, fmtDate, peso } from "../lib/format.js";
import { MUNICIPALITIES, muniName } from "../data/municipalities.js";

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
  users = [],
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

  const handleSaveProject = (data) => {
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

    onSave(payload);
    setEditing(null);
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
        >
          <ProjectForm
            project={editing === "new" ? null : editing}
            restricted={editing !== "new" && !canEdit}
            staffOptions={users || []}
            onCancel={() => setEditing(null)}
            onSubmit={handleSaveProject}
          />
        </Modal>
      )}
    </>
  );
}
