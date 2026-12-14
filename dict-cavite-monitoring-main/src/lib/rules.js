import { daysFromToday, fmtDate, peso } from './format.js'

export const STATUS = ['Planning', 'Ongoing', 'Completed', 'Delayed', 'On hold']
export const STATUSES = STATUS
export const CATEGORIES = [
  'Free WIFI',
  'Connectivity',
  'Digital Skills',
  'E- Governance',
  'Cybersecurity',
  'Infrastructure',
]

export const ROLES = {
  admin: {
    label: 'Administrator',
    blurb: 'Manages Project results, User and Exports',
    can: ['create', 'edit', 'delete', 'updateProgress', 'export', 'users'],
  },
  officer: {
    label: 'Project Officer',
    blurb: 'Creates and edits objective projects, updates project progress, and exports reports.',
    can: ['create', 'edit', 'updateProgress', 'export'],
  },
  user: {
    label: 'Field Staff',
    blurb: 'Views assigned information and updates permitted project fields.',
    can: [],
  },
  viewer: {
    label: 'Viewer',
    blurb: 'Has read-only access to monitoring information.',
    can: [],
  },
}

export const can = (role, action) => ROLES[role]?.can.includes(action) ?? false

const sum = (list, key) => list.reduce((t, x) => t + (x[key] || 0), 0)

export function summarize(projects) {
  const byStatus = Object.fromEntries(STATUS.map((s) => [s, 0]))
  for (const p of projects) byStatus[p.status] = (byStatus[p.status] || 0) + 1

  const byCategory = CATEGORIES.map((name) => {
    const list = projects.filter((p) => p.category === name)
    return {
      name,
      count: list.length,
      budget: sum(list, 'budget'),
      spent: sum(list, 'spent'),
      avg: list.length ? Math.round(sum(list, 'progress') / list.length) : 0,
    }
  }).filter((c) => c.count > 0)

  return {
    total: projects.length,
    byStatus,
    byCategory,
    budget: sum(projects, 'budget'),
    spent: sum(projects, 'spent'),
    avgProgress: projects.length ? Math.round(sum(projects, 'progress') / projects.length) : 0,
  }
}

const RANK = { critical: 0, warning: 1, info: 2 }

export function buildAlerts(projects) {
  const out = []
  for (const p of projects) {
    if (p.status === 'Completed') continue
    const left = daysFromToday(p.end)
    const base = { projectId: p.id, projectName: p.name }

    if (left < 0) {
      out.push({
        ...base,
        id: `late:${p.id}`,
        severity: 'critical',
        title: 'Past deadline',
        detail: `Due ${fmtDate(p.end)}, ${-left} ${-left === 1 ? 'day' : 'days'} ago, at ${p.progress}% progress.`,
      })
    } else if (p.status === 'Delayed') {
      out.push({
        ...base,
        id: `delayed:${p.id}`,
        severity: 'critical',
        title: 'Marked as delayed',
        detail: `Deadline is ${fmtDate(p.end)}. Review the schedule with the project lead.`,
      })
    } else if (p.status === 'Ongoing' && left <= 30) {
      out.push({
        ...base,
        id: `soon:${p.id}`,
        severity: 'warning',
        title: 'Due soon',
        detail: `Due ${fmtDate(p.end)} (${left === 0 ? 'today' : `in ${left} days`}) at ${p.progress}% progress.`,
      })
    }

    if (p.spent > p.budget) {
      out.push({
        ...base,
        id: `over:${p.id}`,
        severity: 'critical',
        title: 'Over budget',
        detail: `Spent ${peso(p.spent)} against a budget of ${peso(p.budget)}.`,
      })
    } else if (p.budget > 0 && p.spent / p.budget - p.progress / 100 > 0.15) {
      out.push({
        ...base,
        id: `pace:${p.id}`,
        severity: 'warning',
        title: 'Spending ahead of progress',
        detail: `${Math.round((p.spent / p.budget) * 100)}% of the budget is spent at ${p.progress}% progress.`,
      })
    }

    if (p.status === 'On hold') {
      out.push({
        ...base,
        id: `hold:${p.id}`,
        severity: 'info',
        title: 'On hold',
        detail: 'Work is paused. Confirm when it can resume.',
      })
    }
  }
  return out.sort((a, b) => RANK[a.severity] - RANK[b.severity])
}

export function projectsToCSV(rows, muniName) {
  const head = [
    'ID', 'Project', 'Category', 'Municipality', 'Status', 'Progress (%)',
    'Budget (PHP)', 'Spent (PHP)', 'Start', 'End', 'Lead', 'Notes',
  ]
  const esc = (value) => {
    const text = String(value ?? '')
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
  }
  const lines = [head.map(esc).join(',')]
  for (const p of rows) {
    const locationId = p.municipalityId || p.muniId || p.municipality
    const municipality = locationId ? muniName(locationId) : ''
    const numeric = (value) => {
      const number = Number(value)
      return Number.isFinite(number) ? number : 0
    }

    lines.push(
      [
        p.id,
        p.name || p.title || 'Untitled Project',
        p.category,
        municipality === 'Unknown' ? locationId : municipality,
        p.status,
        numeric(p.progress ?? p.completion ?? 0),
        numeric(p.budget ?? p.allocation ?? 0),
        numeric(p.spent ?? p.disbursed ?? 0),
        p.start,
        p.end,
        p.lead,
        p.notes,
      ].map(esc).join(','),
    )
  }
  return '\uFEFF' + lines.join('\r\n')
}

export function downloadFile(name, text, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}