import { useMemo, useState } from "react";
import Icon from "../components/Icon.jsx";
import { PageHeader } from "../components/ui.jsx";
import { can, projectsToCSV, downloadFile } from "../lib/rules.js";
import { muniName } from "../data/municipalities.js";
import { fmtDate, statusKey, toISO } from "../lib/format.js";
import "./Reports.css";

const STATUS_LABELS = {
  planning: "Planning",
  ongoing: "Ongoing",
  completed: "Completed",
  delayed: "Delayed",
  "on-hold": "On Hold",
};

const formatMoney = (amount) => {
  const num = Number(amount) || 0;
  return `₱${num.toLocaleString("en-PH", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
};

const getProgress = (p) => {
  const val = Number(p?.progress ?? p?.completion ?? 0);
  return Number.isFinite(val) ? Math.max(0, Math.min(100, val)) : 0;
};

const getBudget = (p) => {
  const val = Number(p?.budget ?? p?.allocation ?? 0);
  return Number.isFinite(val) ? val : 0;
};

const getSpent = (p) => {
  const val = Number(p?.spent ?? p?.disbursed ?? 0);
  return Number.isFinite(val) ? val : 0;
};

const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );

function getProjectMunicipality(project) {
  const id = project.municipalityId || project.muniId || project.municipality;
  if (!id) return "";
  const name = muniName(id);
  return name === "Unknown" ? id : name;
}

function buildPrintableReport({
  projects,
  municipality,
  status,
  summary,
  generatedAt,
}) {
  const money = (amount) =>
    Number(amount || 0).toLocaleString("en-PH", { maximumFractionDigits: 2 });
  const rows = projects
    .map((project) => {
      const projectStatusKey = statusKey(project.status || "Planning");
      return `<tr>
      <td>${escapeHtml(project.id || "")}</td>
      <td>${escapeHtml(project.name || project.title || "Untitled Project")}</td>
      <td>${escapeHtml(getProjectMunicipality(project))}</td>
      <td>${escapeHtml(project.category || "")}</td>
      <td>${escapeHtml(STATUS_LABELS[projectStatusKey] || project.status || "Planning")}</td>
      <td class="numeric">${getProgress(project)}%</td>
      <td class="numeric">${money(getBudget(project))}</td>
      <td class="numeric">${money(getSpent(project))}</td>
      <td>${escapeHtml(fmtDate(project.start))}</td>
      <td>${escapeHtml(fmtDate(project.end))}</td>
      <td>${escapeHtml(project.lead || "")}</td>
      <td>${escapeHtml(project.notes || "")}</td>
    </tr>`;
    })
    .join("");

  const municipalityLabel =
    municipality === "all" ? "All Cavite LGUs" : muniName(municipality);
  const statusLabel =
    status === "all" ? "All statuses" : STATUS_LABELS[status] || status;

  return `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8">
        <title>project-report-${generatedAt}</title>
        <style>
          @page { margin: 8mm; }
          * { box-sizing: border-box; }
          body { margin: 0; color: #172033; font: 7px Arial, sans-serif; }
          header { margin-bottom: 16px; border-bottom: 2px solid #123b7a; padding-bottom: 10px; }
          h1 { margin: 0 0 5px; color: #123b7a; font-size: 20px; }
          .meta { display: flex; flex-wrap: wrap; gap: 5px 18px; color: #46546b; font-size: 10px; }
          .summary { display: flex; gap: 24px; margin: 12px 0; padding: 9px 11px; background: #f1f5fa; }
          .summary span { color: #46546b; }
          table { width: 100%; border-collapse: collapse; table-layout: fixed; }
          thead { display: table-header-group; }
          tr { break-inside: avoid; page-break-inside: avoid; }
          th, td { padding: 4px 3px; border: 1px solid #cbd3df; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
          th { background: #eaf0f8; color: #173c73; font-weight: 700; }
          .numeric { text-align: right; }
          th:nth-child(1) { width: 5%; }
          th:nth-child(2) { width: 15%; }
          th:nth-child(3) { width: 9%; }
          th:nth-child(4) { width: 7%; }
          th:nth-child(5) { width: 7%; }
          th:nth-child(6) { width: 5%; }
          th:nth-child(7), th:nth-child(8) { width: 10%; }
          th:nth-child(9), th:nth-child(10) { width: 7%; }
          th:nth-child(11) { width: 8%; }
          th:nth-child(12) { width: 10%; }
          @media screen { body { padding: 24px; } }
        </style>
      </head>
      <body>
        <header>
          <h1>DICT Cavite Project Report</h1>
          <div class="meta">
            <span>Generated: ${escapeHtml(generatedAt)}</span>
            <span>Municipality: ${escapeHtml(municipalityLabel)}</span>
            <span>Status: ${escapeHtml(statusLabel)}</span>
          </div>
        </header>
        <section class="summary">
          <span><strong>Projects:</strong> ${summary.count}</span>
          <span><strong>Average completion:</strong> ${summary.avgProgress}%</span>
          <span><strong>Total budget:</strong> ₱${money(summary.totalBudget)}</span>
          <span><strong>Total spent:</strong> ₱${money(summary.totalSpent)}</span>
          <span><strong>Active alerts:</strong> ${summary.alertCount}</span>
        </section>
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Project</th><th>Municipality</th><th>Category</th>
              <th>Status</th><th>Progress</th><th>Budget (PHP)</th><th>Spent (PHP)</th>
              <th>Start</th><th>End</th><th>Lead</th><th>Notes</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </body>
    </html>`;
}

export default function Reports({
  projects = [],
  alerts = [],
  me,
  onExported,
}) {
  const allowed = me?.role ? can(me.role, "export") : false;

  const [statusFilter, setStatusFilter] = useState("all");
  const [muniFilter, setMuniFilter] = useState("all");
  const [lastExportedAt, setLastExportedAt] = useState(null);
  const [exportError, setExportError] = useState("");

  const municipalities = useMemo(() => {
    const map = new Map();
    for (const p of projects) {
      const id = p.municipalityId || p.muniId || p.municipality || "";
      if (!id) continue;
      const label = muniName(id) || id;
      if (!map.has(id)) map.set(id, label);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [projects]);

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const pStatus = statusKey(p.status || "planning");
      const pMuni = p.municipalityId || p.muniId || p.municipality || "";
      if (statusFilter !== "all" && pStatus !== statusFilter) return false;
      if (muniFilter !== "all" && pMuni !== muniFilter) return false;
      return true;
    });
  }, [projects, statusFilter, muniFilter]);

  const filteredAlerts = useMemo(() => {
    const projectIds = new Set(filteredProjects.map((project) => project.id));
    return alerts.filter((alert) => projectIds.has(alert.projectId));
  }, [alerts, filteredProjects]);

  const summary = useMemo(() => {
    const totalBudget = filteredProjects.reduce(
      (sum, p) => sum + getBudget(p),
      0,
    );
    const totalSpent = filteredProjects.reduce(
      (sum, p) => sum + getSpent(p),
      0,
    );
    const avgProgress =
      filteredProjects.length > 0
        ? Math.round(
            filteredProjects.reduce((sum, p) => sum + getProgress(p), 0) /
              filteredProjects.length,
          )
        : 0;

    const byStatus = {
      planning: 0,
      ongoing: 0,
      completed: 0,
      delayed: 0,
      "on-hold": 0,
    };

    for (const p of filteredProjects) {
      const key = statusKey(p.status || "planning");
      if (key in byStatus) byStatus[key] += 1;
      else byStatus.planning += 1;
    }

    return {
      count: filteredProjects.length,
      alertCount: filteredAlerts.length,
      totalBudget,
      totalSpent,
      avgProgress,
      byStatus,
    };
  }, [filteredProjects, filteredAlerts]);

  const handleExportCsv = () => {
    if (!allowed || filteredProjects.length === 0) return;

    setExportError("");
    const dateStamp = toISO(new Date());
    const fileSegment = (value) =>
      String(value)
        .trim()
        .replace(/[<>:"/\\|?*]/g, "-")
        .replace(/\s+/g, "-");
    const scopePart = muniFilter !== "all" ? `-${fileSegment(muniFilter)}` : "";
    const statusPart =
      statusFilter !== "all" ? `-${fileSegment(statusFilter)}` : "";
    const filename = `dict-cavite-projects${scopePart}${statusPart}-${dateStamp}.csv`;

    downloadFile(
      filename,
      projectsToCSV(filteredProjects, muniName),
      "text/csv;charset=utf-8",
    );

    setLastExportedAt(new Date());
    onExported?.();
  };

  const handlePrintReport = () => {
    if (!allowed || filteredProjects.length === 0) return;

    setExportError("");
    const dateStamp = toISO(new Date());
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      setExportError("Allow pop-ups to open the print-ready PDF report.");
      return;
    }

    try {
      printWindow.document.open();
      printWindow.document.write(
        buildPrintableReport({
          projects: filteredProjects,
          municipality: muniFilter,
          status: statusFilter,
          summary,
          generatedAt: new Date().toLocaleDateString("en-PH", {
            year: "numeric",
            month: "long",
            day: "numeric",
          }),
        }),
      );
      printWindow.document.close();
      printWindow.document.title = `project-report-${dateStamp}`;
      printWindow.onafterprint = () => printWindow.close();
      printWindow.requestAnimationFrame(() => {
        printWindow.focus();
        printWindow.print();
      });
    } catch (error) {
      printWindow.close();
      setExportError(`Could not prepare the PDF report: ${error.message}`);
    }
  };

  const clearFilters = () => {
    setStatusFilter("all");
    setMuniFilter("all");
  };

  const hasFilters = statusFilter !== "all" || muniFilter !== "all";

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Project exports, budget utilization, and monitoring summaries."
      />

      <section className="panel report-toolbar no-print">
        <div className="report-toolbar__filters">
          <label className="field">
            <span className="field__label">Municipality / City</span>
            <select
              value={muniFilter}
              onChange={(e) => setMuniFilter(e.target.value)}
            >
              <option value="all">All Cavite LGUs</option>
              {municipalities.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span className="field_label">Project Status</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              {Object.entries(STATUS_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          {hasFilters && (
            <button
              type="button"
              className="btn btn--ghost btn--small report-toolbar_clear"
              onClick={clearFilters}
            >
              Reset filters
            </button>
          )}
        </div>

        <div className="report-toolbar_actions">
          <button
            type="button"
            className="btn"
            onClick={handlePrintReport}
            disabled={!allowed || filteredProjects.length === 0}
          >
            <Icon name="printer" /> Print / Save PDF
          </button>

          <button
            type="button"
            className="btn btn--primary"
            disabled={!allowed || filteredProjects.length === 0}
            onClick={handleExportCsv}
          >
            <Icon name="download" /> Export CSV ({filteredProjects.length})
          </button>
        </div>
      </section>

      {!allowed && (
        <div className="report-notice" role="status">
          Your current role (<strong>{me?.role || "Guest"}</strong>) does not
          have permission to export reports. Contact the administrator if you
          need to report access.
        </div>
      )}
      {exportError && (
        <p className="report-notice" role="alert">
          {exportError}
        </p>
      )}

      <section
        className="figures figures--report"
        aria-label="Report summary metrics"
      >
        <div className="figure">
          <span className="figure__value">{summary.count}</span>
          <span className="figure__label">Projects in Report</span>
          <span className="figure__note">
            {hasFilters
              ? `Filtered from ${projects.length} total`
              : "All tracked projects"}
          </span>
        </div>

        <div className="figure">
          <span className="figure__value">{summary.avgProgress}%</span>
          <span className="figure__label">Average Completion</span>
          <span className="figure__note">Across selected projects</span>
        </div>

        <div className="figure">
          <span className="figure__value">
            {formatMoney(summary.totalSpent)}
          </span>
          <span className="figure__label">Disbursed / Spent</span>
          <span className="figure__note">
            of {formatMoney(summary.totalBudget)} allocated
          </span>
        </div>

        <div
          className={`figure ${summary.alertCount > 0 ? "figure--alert" : ""}`}
        >
          <span className="figure__value">{summary.alertCount}</span>
          <span className="figure__label">Active Alerts</span>
          <span className="figure__note">
            {lastExportedAt
              ? `Last CSV: ${lastExportedAt.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}`
              : "Ready for export"}
          </span>
        </div>
      </section>

      <section className="panel report-section">
        <div className="panel__head">
          <h2>Status Breakdown</h2>
          <span className="muted small">
            {muniFilter === "all" ? "Province of Cavite" : muniName(muniFilter)}
          </span>
        </div>

        <div className="report-status-grid">
          {Object.entries(STATUS_LABELS).map(([key, label]) => (
            <div key={key} className="report-status-card">
              <span className={`badge badge--${key}`}>{label}</span>
              <strong>{summary.byStatus[key]}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="panel panel--flush report-section">
        <div className="panel__head panel__head--pad">
          <h2>Project Report Preview</h2>
          <span className="muted small">
            Showing {filteredProjects.length}{" "}
            {filteredProjects.length === 1 ? "record" : "records"}
          </span>
        </div>

        {filteredProjects.length === 0 ? (
          <div className="empty">
            <strong>No matching projects</strong>
            <p>
              Adjust or clear the municipality and status filters to view
              records.
            </p>
            {hasFilters && (
              <button
                type="button"
                className="btn btn--small"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Municipality</th>
                  <th>Status</th>
                  <th className="right">Progress</th>
                  <th className="right">Budget</th>
                </tr>
              </thead>
              <tbody>
                {filteredProjects.map((p) => {
                  const projectStatusKey = statusKey(p.status || "planning");
                  const progress = getProgress(p);
                  const budget = getBudget(p);
                  const locId = p.municipalityId || p.muniId || p.municipality;

                  return (
                    <tr key={p.id || p.name}>
                      <td className="table__name">
                        {p.name || p.title || "Untitled Project"}
                        {p.id && <small className="muted">{p.id}</small>}
                      </td>
                      <td>{locId ? muniName(locId) || locId : "—"}</td>
                      <td>
                        <span className={`badge badge--${projectStatusKey}`}>
                          {STATUS_LABELS[projectStatusKey] ||
                            p.status ||
                            "Planning"}
                        </span>
                      </td>
                      <td className="right">
                        <div className="progress-cell">
                          <div className="progress">
                            <span style={{ width: `${progress}%` }} />
                          </div>
                          <span className="progress__num">{progress}%</span>
                        </div>
                      </td>
                      <td className="right num">{formatMoney(budget)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
