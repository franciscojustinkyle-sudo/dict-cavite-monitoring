import { daysFromToday, fmtDate, isoToday, peso } from "./format.js";

export const STATUS = [
  "Planning",
  "Ongoing",
  "Completed",
  "Delayed",
  "On hold",
];
export const STATUSES = STATUS;
export const CATEGORIES = [
  "Free Wi-Fi",
  "Connectivity",
  "Digital Skills",
  "eGovernance",
  "Cybersecurity",
  "Infrastructure",
];

export const ROLES = {
  admin: {
    label: "Administrator",
    blurb: "Manages Project results, User and Exports",
    can: ["create", "edit", "delete", "updateProgress", "export", "users"],
  },
  officer: {
    label: "Project Officer",
    blurb:
      "Creates and edits objective projects, updates project progress, and exports reports.",
    can: ["create", "edit", "updateProgress", "export"],
  },
  user: {
    label: "Field Staff",
    blurb: "Views assigned information and updates permitted project fields.",
    can: [],
  },
  viewer: {
    label: "Viewer",
    blurb: "Has read-only access to monitoring information.",
    can: [],
  },
};

export const can = (role, action) => ROLES[role]?.can.includes(action) ?? false;

const sum = (list, key) => list.reduce((t, x) => t + (x[key] || 0), 0);

export function summarize(projects) {
  const byStatus = Object.fromEntries(STATUS.map((s) => [s, 0]));
  for (const p of projects) byStatus[p.status] = (byStatus[p.status] || 0) + 1;

  const byCategory = CATEGORIES.map((name) => {
    const list = projects.filter((p) => p.category === name);
    return {
      name,
      count: list.length,
      budget: sum(list, "budget"),
      spent: sum(list, "spent"),
      avg: list.length ? Math.round(sum(list, "progress") / list.length) : 0,
    };
  }).filter((c) => c.count > 0);

  return {
    total: projects.length,
    byStatus,
    byCategory,
    budget: sum(projects, "budget"),
    spent: sum(projects, "spent"),
    avgProgress: projects.length
      ? Math.round(sum(projects, "progress") / projects.length)
      : 0,
  };
}

function dateValue(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return null;
  const timestamp = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(timestamp)) return null;
  return new Date(timestamp).toISOString().slice(0, 10) === value
    ? timestamp
    : null;
}

export function buildAlerts(projects) {
  const out = [];
  for (const p of projects) {
    const status = String(p.status || "")
      .trim()
      .toLowerCase();
    const completed = status === "completed";
    const progressValue = Number(p.progress);
    const progress = Number.isFinite(progressValue)
      ? Math.min(100, Math.max(0, progressValue))
      : 0;
    const budgetValue = Number(p.budget);
    const spentValue = Number(p.spent);
    const budget = Number.isFinite(budgetValue) ? Math.max(0, budgetValue) : 0;
    const spent = Number.isFinite(spentValue) ? Math.max(0, spentValue) : 0;
    const end = p.end || p.end_date || "";
    const start = p.start || p.start_date || "";
    const left = end ? daysFromToday(end) : Number.NaN;
    const hasDeadline = Number.isFinite(left) && dateValue(end) !== null;
    const base = { projectId: p.id, projectName: p.name };

    if (!completed) {
      if (hasDeadline && left < 0) {
        out.push({
          ...base,
          id: `late:${p.id}`,
          severity: "critical",
          title: "Past deadline",
          detail: `Due ${fmtDate(end)}, ${-left} ${-left === 1 ? "day" : "days"} ago, at ${progress}% progress.`,
        });
      } else if (status === "delayed") {
        out.push({
          ...base,
          id: `delayed:${p.id}`,
          severity: "critical",
          title: "Marked as delayed",
          detail: `Deadline is ${fmtDate(end)}. Review the schedule with the project lead.`,
        });
      } else if (hasDeadline && left <= 7 && progress < 80) {
        out.push({
          ...base,
          id: `deadline-critical:${p.id}`,
          severity: "critical",
          title: "Deadline at risk",
          detail: `Due ${left === 0 ? "today" : `in ${left} days`} with only ${progress}% progress.`,
        });
      } else if (hasDeadline && left <= 30) {
        out.push({
          ...base,
          id: `soon:${p.id}`,
          severity: "warning",
          title: "Due soon",
          detail: `Due ${left === 0 ? "today" : `in ${left} days`} at ${progress}% progress.`,
        });
      }

      const startTimestamp = dateValue(start);
      const endTimestamp = dateValue(end);
      if (
        status === "ongoing" &&
        startTimestamp !== null &&
        endTimestamp !== null &&
        endTimestamp > startTimestamp &&
        hasDeadline &&
        left > 7
      ) {
        const today = dateValue(isoToday());
        const elapsed = Math.max(
          0,
          Math.min(endTimestamp - startTimestamp, today - startTimestamp),
        );
        const expectedProgress =
          (elapsed / (endTimestamp - startTimestamp)) * 100;
        const progressGap = expectedProgress - progress;
        if (progressGap >= 40) {
          out.push({
            ...base,
            id: `schedule-critical:${p.id}`,
            severity: "critical",
            title: "Project significantly behind schedule",
            detail: `Expected progress is ${Math.round(expectedProgress)}%, but current progress is ${progress}%.`,
          });
        } else if (progressGap >= 20) {
          out.push({
            ...base,
            id: `schedule-warning:${p.id}`,
            severity: "warning",
            title: "Project behind schedule",
            detail: `Expected progress is ${Math.round(expectedProgress)}%, but current progress is ${progress}%.`,
          });
        }
      }
    }

    if (spent > budget) {
      out.push({
        ...base,
        id: `over:${p.id}`,
        severity: "critical",
        title: "Over budget",
        detail: `Spent ${peso(spent)} against a budget of ${peso(budget)}.`,
      });
    } else if (budget > 0 && spent / budget - progress / 100 >= 0.15) {
      out.push({
        ...base,
        id: `pace:${p.id}`,
        severity: "warning",
        title: "Spending ahead of progress",
        detail: `${Math.round((spent / budget) * 100)}% of the budget is spent at ${progress}% progress.`,
      });
    }

    if (status === "on hold" && !completed) {
      out.push({
        ...base,
        id: `hold:${p.id}`,
        severity: "info",
        title: "On hold",
        detail: "Work is paused. Confirm when it can resume.",
      });
    }
  }
  return out;
}

export function orderAlertsByCreatedAt(alerts, createdAtById) {
  const now = Date.now();
  return alerts
    .map((alert) => {
      const timestamp = Number(createdAtById?.[alert.id]);
      const timestampIsValid =
        Number.isFinite(timestamp) &&
        timestamp > 0 &&
        Number.isFinite(new Date(timestamp).getTime());
      return {
        ...alert,
        createdAt: timestampIsValid ? timestamp : now,
      };
    })
    .sort(
      (a, b) =>
        b.createdAt - a.createdAt || String(a.id).localeCompare(String(b.id)),
    );
}

export function projectsToCSV(rows, muniName) {
  const head = [
    "ID",
    "Project",
    "Category",
    "Municipality",
    "Status",
    "Progress (%)",
    "Budget (PHP)",
    "Spent (PHP)",
    "Start",
    "End",
    "Lead",
    "Notes",
  ];
  const esc = (value) => {
    const text = String(value ?? "");
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  const lines = [head.map(esc).join(",")];
  for (const p of rows) {
    const locationId = p.municipalityId || p.muniId || p.municipality;
    const municipality = locationId ? muniName(locationId) : "";
    const numeric = (value) => {
      const number = Number(value);
      return Number.isFinite(number) ? number : 0;
    };

    lines.push(
      [
        p.id,
        p.name || p.title || "Untitled Project",
        p.category,
        municipality === "Unknown" ? locationId : municipality,
        p.status,
        numeric(p.progress ?? p.completion ?? 0),
        numeric(p.budget ?? p.allocation ?? 0),
        numeric(p.spent ?? p.disbursed ?? 0),
        p.start,
        p.end,
        p.lead,
        p.notes,
      ]
        .map(esc)
        .join(","),
    );
  }
  return "\uFEFF" + lines.join("\r\n");
}

export function downloadFile(name, text, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
