import { useMemo, useState } from 'react'
import CaviteMap from '../components/CaviteMap.jsx'
import Icon from '../components/Icon.jsx'
import { PageHeader } from '../components/ui.jsx'
import { daysFromToday, fmtDate, peso, pesoShort, statusKey } from '../lib/format.js'
import { MUNICIPALITIES, muniName } from '../data/municipalities.js'
import { can, downloadFile, summarize } from '../lib/rules.js'
import './Analytics.css'

const DATE_FORMAT = new Intl.DateTimeFormat('en-PH', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
})

const STATUS_COLORS = {
  planning: '#6f82a0',
  pending: '#6f82a0',
  ongoing: '#1854e6',
  completed: '#157a4c',
  delayed: '#b42318',
  'on-hold': '#c47f00',
  cancelled: '#6b7280',
}

const normalize = (value) => String(value ?? '').trim().toLowerCase()
const dateOnly = (value) => (value ? String(value).slice(0, 10) : '')
const projectStartDate = (project) => dateOnly(project.start || project.start_date)
const projectCreatedDate = (project) => dateOnly(project.createdAt || project.created_at)
const recordCreatedDate = (record) => dateOnly(record.createdAt || record.created_at)

function isWithinRange(value, from, to) {
  if (!from && !to) return true
  const date = dateOnly(value)
  if (!date) return false
  return (!from || date >= from) && (!to || date <= to)
}

function groupBy(items, getKey) {
  const groups = new Map()
  for (const item of items) {
    const key = getKey(item)
    if (!key) continue
    groups.set(key, (groups.get(key) || 0) + 1)
  }
  return [...groups.entries()].map(([key, count]) => ({ key, count }))
}

function titleCase(value) {
  return String(value || '')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function statusColor(status) {
  return STATUS_COLORS[statusKey(status)] || '#8190a5'
}

function statusMatches(project, filter) {
  if (!filter) return true
  const projectStatus = normalize(project.status)
  if (filter === 'planning-pending') return ['planning', 'pending'].includes(projectStatus)
  return projectStatus === normalize(filter)
}

function statusGroups(projects) {
  const counts = new Map()
  for (const project of projects) {
    const value = String(project.status || 'Planning')
    const key = normalize(value)
    const groupKey = key === 'planning' || key === 'pending' ? 'planning-pending' : key
    const label = groupKey === 'planning-pending' ? 'Planning / Pending' : titleCase(value)
    const current = counts.get(groupKey) || { key: groupKey, label, count: 0 }
    current.count += 1
    counts.set(groupKey, current)
  }
  return [...counts.values()].sort((a, b) => a.label.localeCompare(b.label))
}

function periodKey(value, period) {
  if (!value) return ''
  const date = new Date(`${dateOnly(value)}T00:00:00`)
  if (!Number.isFinite(date.getTime())) return ''
  const year = date.getFullYear()
  if (period === 'year') return String(year)
  if (period === 'quarter') return `${year}-Q${Math.floor(date.getMonth() / 3) + 1}`
  return `${year}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function periodLabel(key, period) {
  if (period === 'year') return key
  if (period === 'quarter') return key.replace('-', ' ')
  const [year, month] = key.split('-')
  return new Date(Number(year), Number(month) - 1, 1).toLocaleDateString('en-PH', {
    month: 'short',
    year: '2-digit',
  })
}

function buildProjectTrends(projects, from, to, period) {
  const buckets = new Map()
  const addEvent = (date, type) => {
    if (!date || !isWithinRange(date, from, to)) return
    const key = periodKey(date, period)
    if (!key) return
    const bucket = buckets.get(key) || { key, created: 0, scheduledStarts: 0 }
    bucket[type] += 1
    buckets.set(key, bucket)
  }

  for (const project of projects) {
    addEvent(projectCreatedDate(project), 'created')
    addEvent(projectStartDate(project), 'scheduledStarts')
  }

  const maxBuckets = period === 'year' ? 8 : period === 'quarter' ? 12 : 18
  return [...buckets.values()]
    .sort((a, b) => a.key.localeCompare(b.key))
    .slice(-maxBuckets)
}

function Metric({ icon, value, label, note, restricted = false, alert = false }) {
  return (
    <article className={`analytics-kpi ${alert ? 'analytics-kpi--alert' : ''}`}>
      <span className="analytics-kpi__icon"><Icon name={icon} size={19} /></span>
      <div className="analytics-kpi__body">
        <span className="analytics-kpi__label">{label}</span>
        <strong className="analytics-kpi__value">{restricted ? 'Restricted' : value}</strong>
        <span className="analytics-kpi__note">{note}</span>
        {!restricted && <span className="analytics-kpi__comparison">Historical comparison unavailable</span>}
      </div>
    </article>
  )
}

function DonutChart({ items, total, onSelect }) {
  const radius = 37
  const circumference = 2 * Math.PI * radius
  const segments = items.reduce((output, item) => {
    const length = total ? (item.count / total) * circumference : 0
    const previousOffset = output.length ? output[output.length - 1].offset + output[output.length - 1].length : 0
    output.push({ item, length, offset: previousOffset })
    return output
  }, [])

  if (!total) {
    return <p className="muted analytics-empty-chart">No project status data matches these filters.</p>
  }

  return (
    <div className="analytics-donut">
      <svg viewBox="0 0 100 100" role="img" aria-label="Project status distribution">
        <circle className="analytics-donut__track" cx="50" cy="50" r={radius} />
        <g transform="rotate(-90 50 50)">
          {segments.map(({ item, length, offset: segmentOffset }) => {
            return (
              <circle
                key={item.key}
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={statusColor(item.key === 'planning-pending' ? 'planning' : item.key)}
                strokeWidth="15"
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={-segmentOffset}
              >
                <title>{`${item.label}: ${item.count}`}</title>
              </circle>
            )
          })}
        </g>
        <text className="analytics-donut__total" x="50" y="48">{total}</text>
        <text className="analytics-donut__caption" x="50" y="60">projects</text>
      </svg>
      <ul className="analytics-legend">
        {items.map((item) => (
          <li key={item.key}>
            <button type="button" onClick={() => onSelect(item.key)}>
              <i style={{ backgroundColor: statusColor(item.key === 'planning-pending' ? 'planning' : item.key) }} />
              <span>{item.label}</span>
              <strong>{item.count}</strong>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function TrendChart({ rows, period }) {
  if (rows.length === 0) {
    return <p className="muted analytics-empty-chart">No dated project creation or start records match these filters.</p>
  }

  const width = 620
  const height = 220
  const left = 34
  const right = 18
  const top = 16
  const bottom = 40
  const max = Math.max(1, ...rows.flatMap((row) => [row.created, row.scheduledStarts]))
  const x = (index) => left + (rows.length === 1 ? (width - left - right) / 2 : (index * (width - left - right)) / (rows.length - 1))
  const y = (value) => height - bottom - (value / max) * (height - top - bottom)
  const series = [
    { key: 'created', label: 'Records created', color: '#1854e6' },
    { key: 'scheduledStarts', label: 'Scheduled start dates', color: '#157a4c' },
  ]

  return (
    <div className="analytics-trend">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${period} project creation and scheduled start trend`}>
        {[0, 0.5, 1].map((fraction) => {
          const value = Math.round(max * fraction)
          const yPosition = y(value)
          return (
            <g key={fraction}>
              <line x1={left} x2={width - right} y1={yPosition} y2={yPosition} className="analytics-trend__grid" />
              <text x="4" y={yPosition + 4} className="analytics-trend__axis">{value}</text>
            </g>
          )
        })}
        {series.map((item) => {
          const points = rows.map((row, index) => `${x(index)},${y(row[item.key])}`).join(' ')
          return (
            <g key={item.key}>
              <polyline points={points} fill="none" stroke={item.color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
              {rows.map((row, index) => (
                <circle key={`${item.key}-${row.key}`} cx={x(index)} cy={y(row[item.key])} r="4" fill={item.color}>
                  <title>{`${periodLabel(row.key, period)} — ${item.label}: ${row[item.key]}`}</title>
                </circle>
              ))}
            </g>
          )
        })}
        {rows.map((row, index) => (
          <text key={row.key} x={x(index)} y={height - 12} textAnchor="middle" className="analytics-trend__axis">
            {periodLabel(row.key, period)}
          </text>
        ))}
      </svg>
      <ul className="analytics-chart-legend">
        {series.map((item) => (
          <li key={item.key}><i style={{ backgroundColor: item.color }} />{item.label}</li>
        ))}
      </ul>
    </div>
  )
}

function BarList({ items, emptyText, valueLabel = (item) => item.count, onSelect }) {
  const max = Math.max(1, ...items.map((item) => item.count))
  if (items.length === 0) return <p className="muted analytics-empty-chart">{emptyText}</p>

  return (
    <ul className="analytics-bars">
      {items.map((item) => (
        <li key={item.key}>
          <div className="analytics-bar__heading">
            {onSelect ? (
              <button type="button" className="link" onClick={() => onSelect(item.key)}>{item.label}</button>
            ) : <span>{item.label}</span>}
            <strong>{valueLabel(item)}</strong>
          </div>
          <div className="analytics-bar__track" aria-hidden="true">
            <span style={{ width: `${Math.min(100, (item.count / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

function TableView({ rows, columns, onOpenProjects }) {
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState(columns[0]?.key || '')
  const [sortDirection, setSortDirection] = useState('asc')
  const [page, setPage] = useState(0)
  const pageSize = 10

  const matchedRows = useMemo(() => {
    const term = search.trim().toLowerCase()
    const filtered = rows.filter((row) =>
      !term || Object.values(row).some((value) => String(value ?? '').toLowerCase().includes(term)),
    )
    const column = columns.find((item) => item.key === sortKey)
    if (!column) return filtered
    return [...filtered].sort((a, b) => {
      const first = column.sortValue ? column.sortValue(a) : a[sortKey]
      const second = column.sortValue ? column.sortValue(b) : b[sortKey]
      const comparison = typeof first === 'number' && typeof second === 'number'
        ? first - second
        : String(first ?? '').localeCompare(String(second ?? ''), undefined, { numeric: true, sensitivity: 'base' })
      return sortDirection === 'asc' ? comparison : -comparison
    })
  }, [columns, rows, search, sortDirection, sortKey])

  const pageCount = Math.max(1, Math.ceil(matchedRows.length / pageSize))
  const currentPage = Math.min(page, pageCount - 1)
  const visibleRows = matchedRows.slice(currentPage * pageSize, (currentPage + 1) * pageSize)

  const changeSort = (key) => {
    if (sortKey === key) setSortDirection((direction) => direction === 'asc' ? 'desc' : 'asc')
    else {
      setSortKey(key)
      setSortDirection('asc')
    }
    setPage(0)
  }

  return (
    <>
      <div className="analytics-table-tools no-print">
        <label className="search analytics-table-search">
          <Icon name="search" />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(0)
            }}
            placeholder="Search these records"
            aria-label="Search table records"
          />
        </label>
        <span className="muted small">{matchedRows.length} records</span>
      </div>
      {visibleRows.length === 0 ? (
        <div className="empty analytics-table-empty">
          <strong>No matching records</strong>
          <p>Try a different search term or adjust the analytics filters.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table analytics-table">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column.key} className={column.numeric ? 'right' : ''}>
                    <button type="button" className="analytics-sort" onClick={() => changeSort(column.key)}>
                      {column.label}
                      <span aria-hidden="true">{sortKey === column.key ? (sortDirection === 'asc' ? ' ↑' : ' ↓') : ' ↕'}</span>
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr key={row.id}>
                  {columns.map((column) => (
                    <td key={column.key} className={column.numeric ? 'right num' : ''}>
                      {column.render
                        ? column.render(row, onOpenProjects)
                        : column.format
                          ? column.format(row[column.key])
                          : row[column.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {matchedRows.length > pageSize && (
        <div className="analytics-pagination no-print">
          <span className="muted small">
            Showing {currentPage * pageSize + 1}–{Math.min((currentPage + 1) * pageSize, matchedRows.length)} of {matchedRows.length}
          </span>
          <div>
            <button type="button" className="btn btn--small" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Previous</button>
            <button type="button" className="btn btn--small" disabled={currentPage >= pageCount - 1} onClick={() => setPage(currentPage + 1)}>Next</button>
          </div>
        </div>
      )}
    </>
  )
}

function PrintTable({ title, rows, columns }) {
  if (rows.length === 0) return null
  return (
    <section className="analytics-print-table">
      <h2>{title}</h2>
      <table>
        <thead><tr>{columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map((column) => (
                <td key={column.key}>
                  {column.exportValue ? column.exportValue(row) : column.format ? column.format(row[column.key]) : row[column.key] ?? '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

function toCsv(rows, columns) {
  const cell = (value) => {
    let text = String(value ?? '')
    if (typeof value === 'string' && /^[\s]*[=+\-@]/.test(text)) text = `'${text}`
    return `"${text.replaceAll('"', '""')}"`
  }
  return `\ufeff${[columns.map((column) => column.label), ...rows.map((row) =>
    columns.map((column) => column.exportValue ? column.exportValue(row) : row[column.key] ?? ''),
  )].map((line) => line.map(cell).join(',')).join('\r\n')}`
}

export default function Analytics({
  projects = [],
  alerts = [],
  infrastructure = [],
  activities = [],
  users = [],
  me,
  dataSync = { status: 'local', error: '' },
  onOpenProjects,
  onOpenMap,
  onExported,
}) {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [municipalityFilter, setMunicipalityFilter] = useState('')
  const [leadFilter, setLeadFilter] = useState('')
  const [period, setPeriod] = useState('month')
  const [activeTable, setActiveTable] = useState('projects')
  const [orientation, setOrientation] = useState('landscape')
  const [exportError, setExportError] = useState('')
  const [printGeneratedAt, setPrintGeneratedAt] = useState('')

  const canSeeSystemWide = me?.role ? can(me.role, 'export') : false
  const canSeePersonnel = me?.role ? can(me.role, 'users') : false
  const canExport = canSeeSystemWide
  const dateRangeValid = !dateFrom || !dateTo || dateFrom <= dateTo

  const scopedProjects = useMemo(() => {
    if (canSeeSystemWide) return projects
    const ownLead = normalize(me?.name)
    return ownLead ? projects.filter((project) => normalize(project.lead) === ownLead) : []
  }, [canSeeSystemWide, me?.name, projects])

  const projectStatuses = useMemo(
    () => [...new Set(scopedProjects.map((project) => project.status).filter(Boolean))].sort(),
    [scopedProjects],
  )
  const projectCategories = useMemo(
    () => [...new Set(scopedProjects.map((project) => project.category).filter(Boolean))].sort(),
    [scopedProjects],
  )
  const projectLeads = useMemo(
    () => [...new Set(scopedProjects.map((project) => project.lead).filter(Boolean))].sort(),
    [scopedProjects],
  )

  const projectsBySelection = useMemo(() => {
    if (!dateRangeValid) return []
    return scopedProjects.filter((project) => {
      const startDate = projectStartDate(project) || projectCreatedDate(project)
      return (
        isWithinRange(startDate, dateFrom, dateTo) &&
        statusMatches(project, statusFilter) &&
        (!categoryFilter || project.category === categoryFilter) &&
        (!municipalityFilter || project.municipalityId === municipalityFilter) &&
        (!leadFilter || project.lead === leadFilter)
      )
    })
  }, [categoryFilter, dateFrom, dateRangeValid, dateTo, leadFilter, municipalityFilter, scopedProjects, statusFilter])

  const projectsForTrends = useMemo(() => {
    return scopedProjects.filter((project) =>
      statusMatches(project, statusFilter) &&
      (!categoryFilter || project.category === categoryFilter) &&
      (!municipalityFilter || project.municipalityId === municipalityFilter) &&
      (!leadFilter || project.lead === leadFilter),
    )
  }, [categoryFilter, leadFilter, municipalityFilter, scopedProjects, statusFilter])

  const filteredInfrastructure = useMemo(() => {
    if (!canSeeSystemWide || !dateRangeValid) return []
    return infrastructure.filter((item) => isWithinRange(recordCreatedDate(item), dateFrom, dateTo))
  }, [canSeeSystemWide, dateFrom, dateRangeValid, dateTo, infrastructure])

  const filteredActivities = useMemo(() => {
    if (!canSeeSystemWide || !dateRangeValid) return []
    return activities.filter((item) => isWithinRange(recordCreatedDate(item), dateFrom, dateTo))
  }, [activities, canSeeSystemWide, dateFrom, dateRangeValid, dateTo])

  const filteredUsers = useMemo(() => {
    if (!canSeePersonnel || !dateRangeValid) return []
    return users.filter((user) => isWithinRange(user.createdAt || user.created_at, dateFrom, dateTo))
  }, [canSeePersonnel, dateFrom, dateRangeValid, dateTo, users])

  const alertsForProjects = useMemo(() => {
    const projectIds = new Set(projectsBySelection.map((project) => String(project.id)))
    return alerts.filter((alert) => projectIds.has(String(alert.projectId)))
  }, [alerts, projectsBySelection])

  const summary = useMemo(() => summarize(projectsBySelection), [projectsBySelection])
  const statusItems = useMemo(() => statusGroups(projectsBySelection), [projectsBySelection])
  const categoryItems = useMemo(
    () => groupBy(projectsBySelection, (project) => project.category)
      .map((item) => ({
        ...item,
        label: item.key,
        budget: projectsBySelection
          .filter((project) => project.category === item.key)
          .reduce((total, project) => total + (Number(project.budget) || 0), 0),
        spent: projectsBySelection
          .filter((project) => project.category === item.key)
          .reduce((total, project) => total + (Number(project.spent) || 0), 0),
      }))
      .sort((a, b) => b.count - a.count),
    [projectsBySelection],
  )
  const municipalityItems = useMemo(
    () => groupBy(projectsBySelection, (project) => project.municipalityId)
      .map((item) => ({ ...item, label: muniName(item.key) || item.key }))
      .sort((a, b) => b.count - a.count),
    [projectsBySelection],
  )
  const leadItems = useMemo(() => {
    const groups = new Map()
    for (const project of projectsBySelection) {
      const name = String(project.lead || '').trim()
      if (!name) continue
      const row = groups.get(name) || { id: name, lead: name, count: 0, progress: 0, budget: 0 }
      row.count += 1
      row.progress += Number(project.progress) || 0
      row.budget += Number(project.budget) || 0
      groups.set(name, row)
    }
    return [...groups.values()]
      .map((row) => ({ ...row, averageProgress: Math.round(row.progress / row.count) }))
      .sort((a, b) => b.count - a.count || a.lead.localeCompare(b.lead))
  }, [projectsBySelection])

  const budgetTotal = summary.budget || 0
  const budgetSpent = summary.spent || 0
  const budgetRemaining = budgetTotal - budgetSpent
  const budgetUtilization = budgetTotal ? Math.round((budgetSpent / budgetTotal) * 100) : 0
  const completedCount = projectsBySelection.filter((project) => normalize(project.status) === 'completed').length
  const ongoingCount = projectsBySelection.filter((project) => normalize(project.status) === 'ongoing').length
  const pendingCount = projectsBySelection.filter((project) => ['planning', 'pending'].includes(normalize(project.status))).length
  const delayedProjects = projectsBySelection.filter((project) => {
    const late = project.end && project.status !== 'Completed' && daysFromToday(project.end) < 0
    return normalize(project.status) === 'delayed' || late
  })
  const overBudgetProjects = projectsBySelection.filter((project) =>
    Number(project.budget) > 0 && Number(project.spent) > Number(project.budget),
  )
  const activeUsers = filteredUsers.filter((user) => user.active !== false)
  const infrastructureWithCoordinates = filteredInfrastructure.filter(
    (item) => item.latitude != null && item.longitude != null,
  )
  const missingInfrastructureDates = dateFrom || dateTo
    ? infrastructure.filter((item) => !recordCreatedDate(item)).length
    : 0
  const missingActivityDates = dateFrom || dateTo
    ? activities.filter((item) => !recordCreatedDate(item)).length
    : 0
  const projectSpecificFiltersActive = Boolean(statusFilter || categoryFilter || municipalityFilter || leadFilter)

  const infrastructureByType = useMemo(
    () => groupBy(filteredInfrastructure, (item) => item.type || 'Unspecified')
      .map((item) => ({ ...item, label: item.key }))
      .sort((a, b) => b.count - a.count),
    [filteredInfrastructure],
  )
  const infrastructureByStatus = useMemo(
    () => groupBy(filteredInfrastructure, (item) => item.status || 'Unspecified')
      .map((item) => ({ ...item, label: titleCase(item.key) }))
      .sort((a, b) => b.count - a.count),
    [filteredInfrastructure],
  )
  const operationalStatuses = new Set(['active', 'operational', 'working', 'functional'])
  const nonOperationalStatuses = new Set([
    'inactive',
    'non-operational',
    'offline',
    'under repair',
    'maintenance',
    'damaged',
    'out of service',
  ])
  const operationalCount = filteredInfrastructure.filter((item) => operationalStatuses.has(normalize(item.status))).length
  const nonOperationalCount = filteredInfrastructure.filter((item) => nonOperationalStatuses.has(normalize(item.status))).length

  const usersByRole = useMemo(
    () => groupBy(activeUsers, (user) => user.role || 'Unspecified')
      .map((item) => ({ ...item, label: titleCase(item.key) }))
      .sort((a, b) => b.count - a.count),
    [activeUsers],
  )
  const usersByOffice = useMemo(
    () => groupBy(activeUsers, (user) => user.office || 'Unspecified')
      .map((item) => ({ ...item, label: item.key }))
      .sort((a, b) => b.count - a.count),
    [activeUsers],
  )
  const trends = useMemo(
    () => buildProjectTrends(projectsForTrends, dateFrom, dateTo, period),
    [dateFrom, dateTo, period, projectsForTrends],
  )
  const infrastructureTrend = useMemo(() => {
    const groups = groupBy(filteredInfrastructure, (item) => periodKey(recordCreatedDate(item), period))
      .map((item) => ({ ...item, label: periodLabel(item.key, period) }))
      .sort((a, b) => a.key.localeCompare(b.key))
    return groups.slice(-12)
  }, [filteredInfrastructure, period])
  const activitiesByType = useMemo(
    () => groupBy(filteredActivities, (item) => item.type || 'Unspecified')
      .map((item) => ({ ...item, label: item.key }))
      .sort((a, b) => b.count - a.count),
    [filteredActivities],
  )

  const projectRows = useMemo(() => projectsBySelection.map((project) => {
    const end = project.end || project.end_date || ''
    return {
      id: String(project.id || project.name),
      projectId: project.id,
      name: project.name || 'Untitled project',
      municipality: muniName(project.municipalityId),
      category: project.category || '—',
      status: project.status || 'Planning',
      progress: Number(project.progress) || 0,
      budget: Number(project.budget) || 0,
      spent: Number(project.spent) || 0,
      endDate: end,
      endDateLabel: fmtDate(end),
      lead: project.lead || 'Unassigned',
    }
  }), [projectsBySelection])

  const infrastructureRows = useMemo(() => filteredInfrastructure.map((item) => ({
    id: String(item.id || item.name),
    name: item.name || 'Unnamed infrastructure',
    type: item.type || 'Unspecified',
    status: item.status || 'Unspecified',
    address: item.address || '—',
    createdDate: recordCreatedDate(item),
    createdDateLabel: recordCreatedDate(item) ? DATE_FORMAT.format(new Date(`${recordCreatedDate(item)}T00:00:00`)) : '—',
    hasCoordinates: item.latitude != null && item.longitude != null,
  })), [filteredInfrastructure])

  const activityRows = useMemo(() => filteredActivities.map((item) => ({
    id: String(item.id || item.name),
    name: item.name || 'Unnamed activity',
    type: item.type || 'Unspecified',
    status: item.status || 'Unspecified',
    venue: item.venue || '—',
    createdDate: recordCreatedDate(item),
    createdDateLabel: recordCreatedDate(item) ? DATE_FORMAT.format(new Date(`${recordCreatedDate(item)}T00:00:00`)) : '—',
  })), [filteredActivities])

  const personnelRows = useMemo(
    () => canSeePersonnel ? leadItems : [],
    [canSeePersonnel, leadItems],
  )
  const projectColumns = useMemo(() => [
    { key: 'name', label: 'Project', render: (row, open) => open ? <button type="button" className="link" onClick={open}>{row.name}</button> : row.name, exportValue: (row) => row.name },
    { key: 'municipality', label: 'Municipality' },
    { key: 'category', label: 'Category' },
    { key: 'status', label: 'Status', render: (row) => <span className={`badge badge--${statusKey(row.status)}`}>{row.status}</span> },
    { key: 'progress', label: 'Progress', numeric: true, render: (row) => <span>{row.progress}%</span> },
    ...(canSeeSystemWide ? [
      { key: 'budget', label: 'Allocated budget', numeric: true, format: peso },
      { key: 'spent', label: 'Utilized', numeric: true, format: peso },
    ] : []),
    { key: 'endDateLabel', label: 'Deadline', sortValue: (row) => row.endDate, exportValue: (row) => row.endDate },
  ], [canSeeSystemWide])
  const budgetColumns = useMemo(() => [
    { key: 'name', label: 'Project' },
    { key: 'municipality', label: 'Municipality' },
    { key: 'budget', label: 'Allocated', numeric: true, format: peso },
    { key: 'spent', label: 'Utilized', numeric: true, format: peso },
    { key: 'remaining', label: 'Remaining / over budget', numeric: true, format: (value) => peso(value) },
    { key: 'utilization', label: 'Utilization', numeric: true, format: (value) => `${value}%` },
  ], [])
  const infrastructureColumns = useMemo(() => [
    { key: 'name', label: 'Infrastructure' },
    { key: 'type', label: 'Type' },
    { key: 'status', label: 'Status' },
    { key: 'address', label: 'Address / location' },
    { key: 'createdDateLabel', label: 'Registered', sortValue: (row) => row.createdDate, exportValue: (row) => row.createdDate },
    { key: 'hasCoordinates', label: 'Map location', format: (value) => value ? 'Available' : 'Not recorded' },
  ], [])
  const activityColumns = useMemo(() => [
    { key: 'name', label: 'Activity' },
    { key: 'type', label: 'Type' },
    { key: 'status', label: 'Status' },
    { key: 'venue', label: 'Venue' },
    { key: 'createdDateLabel', label: 'Registered', sortValue: (row) => row.createdDate, exportValue: (row) => row.createdDate },
  ], [])
  const personnelColumns = useMemo(() => [
    { key: 'lead', label: 'Recorded project lead' },
    { key: 'count', label: 'Projects', numeric: true },
    { key: 'averageProgress', label: 'Average progress', numeric: true, format: (value) => `${value}%` },
    { key: 'budget', label: 'Allocated budget', numeric: true, format: peso },
  ], [])

  const budgetRows = useMemo(() => projectRows
    .map((row) => ({
      ...row,
      remaining: row.budget - row.spent,
      utilization: row.budget ? Math.round((row.spent / row.budget) * 100) : 0,
    }))
    .sort((a, b) => b.budget - a.budget), [projectRows])
  const delayedRows = useMemo(
    () => projectRows.filter((row) => normalize(row.status) === 'delayed' || (row.endDate && normalize(row.status) !== 'completed' && daysFromToday(row.endDate) < 0)),
    [projectRows],
  )
  const tableDefinitions = useMemo(() => {
    const definitions = [
      { id: 'projects', label: 'Project performance', rows: projectRows, columns: projectColumns },
    ]
    if (canSeeSystemWide) {
      definitions.push(
        { id: 'budget', label: 'Budget utilization', rows: budgetRows, columns: budgetColumns },
        { id: 'infrastructure', label: 'Infrastructure', rows: infrastructureRows, columns: infrastructureColumns },
        { id: 'activities', label: 'Activities', rows: activityRows, columns: activityColumns },
      )
    }
    definitions.push({ id: 'delayed', label: 'Delayed projects', rows: delayedRows, columns: projectColumns })
    if (canSeePersonnel) {
      definitions.push({ id: 'personnel', label: 'Project lead summary', rows: personnelRows, columns: personnelColumns })
    }
    return definitions
  }, [
    activityColumns, activityRows, budgetColumns, budgetRows, canSeePersonnel,
    canSeeSystemWide, delayedRows, infrastructureColumns, infrastructureRows,
    personnelColumns, personnelRows, projectColumns, projectRows,
  ])
  const selectedTable = tableDefinitions.find((table) => table.id === activeTable) || tableDefinitions[0]

  const activeFilters = [
    dateFrom || dateTo ? `Project start date: ${dateFrom || 'any'} to ${dateTo || 'any'}` : 'All dates',
    period === 'month' ? 'Monthly trend' : period === 'quarter' ? 'Quarterly trend' : 'Yearly trend',
    statusFilter ? `Status: ${statusFilter === 'planning-pending' ? 'Planning / Pending' : statusFilter}` : '',
    categoryFilter ? `Category: ${categoryFilter}` : '',
    municipalityFilter ? `Municipality: ${muniName(municipalityFilter)}` : '',
    leadFilter ? `Recorded lead: ${leadFilter}` : '',
  ].filter(Boolean).join(' | ')
  const filtersChanged = Boolean(dateFrom || dateTo || statusFilter || categoryFilter || municipalityFilter || leadFilter || period !== 'month')

  const insightItems = useMemo(() => {
    if (projectsBySelection.length === 0) return []
    const sortedByProgress = [...projectsBySelection].sort((a, b) => (Number(b.progress) || 0) - (Number(a.progress) || 0))
    const highest = sortedByProgress[0]
    const lowest = sortedByProgress[sortedByProgress.length - 1]
    const mostProjects = municipalityItems[0]
    const mostCommonCategory = categoryItems[0]
    const highBudgetUtilization = projectsBySelection.filter((project) =>
      Number(project.budget) > 0 && Number(project.spent) / Number(project.budget) >= 0.9,
    )
    const items = [
      {
        title: 'Highest current completion',
        detail: `${highest.name} is recorded at ${Number(highest.progress) || 0}% completion.`,
      },
      {
        title: 'Lowest current completion',
        detail: `${lowest.name} is recorded at ${Number(lowest.progress) || 0}% completion.`,
      },
      {
        title: 'Schedule attention',
        detail: `${delayedProjects.length} project${delayedProjects.length === 1 ? '' : 's'} ${delayedProjects.length === 1 ? 'is' : 'are'} marked delayed or have passed their deadline without a completed status.`,
      },
    ]
    if (canSeeSystemWide) {
      items.push({
        title: 'Budget attention',
        detail: `${overBudgetProjects.length} project${overBudgetProjects.length === 1 ? '' : 's'} with a recorded budget ${overBudgetProjects.length === 1 ? 'has' : 'have'} spent more than allocated.`,
      })
      items.push({
        title: 'High budget utilization',
        detail: `${highBudgetUtilization.length} project${highBudgetUtilization.length === 1 ? '' : 's'} have utilized at least 90% of their recorded budget.`,
      })
    }
    if (mostProjects) {
      items.push({
        title: 'Most projects',
        detail: `${mostProjects.label} has the most projects in this selection (${mostProjects.count}).`,
      })
    }
    if (mostCommonCategory) {
      items.push({
        title: 'Most common category',
        detail: `${mostCommonCategory.label} is the largest category in this selection (${mostCommonCategory.count} project${mostCommonCategory.count === 1 ? '' : 's'}).`,
      })
    }
    if (canSeeSystemWide && infrastructureByType[0]) {
      items.push({
        title: 'Most recorded infrastructure',
        detail: `${infrastructureByType[0].label} is the most common infrastructure type (${infrastructureByType[0].count} records).`,
      })
    }
    return items
  }, [
    canSeeSystemWide, categoryItems, delayedProjects.length, infrastructureByType,
    municipalityItems, overBudgetProjects.length, projectsBySelection,
  ])

  const kpis = [
    { icon: 'projects', label: 'Total ICT projects', value: projectsBySelection.length, note: canSeeSystemWide ? 'All projects matching current filters' : 'Projects matching your recorded lead name' },
    { icon: 'clock', label: 'Ongoing projects', value: ongoingCount, note: 'Current project status' },
    { icon: 'checkCircle', label: 'Completed projects', value: completedCount, note: 'Current project status' },
    { icon: 'alert', label: 'Delayed projects', value: delayedProjects.length, note: 'Marked delayed or past deadline', alert: delayedProjects.length > 0 },
    { icon: 'pending', label: 'Pending projects', value: pendingCount, note: 'Planning or pending status' },
    { icon: 'map', label: 'ICT infrastructure', value: filteredInfrastructure.length, note: canSeeSystemWide ? 'Registered records in current date range' : 'Restricted to operational roles', restricted: !canSeeSystemWide },
    { icon: 'users', label: 'Active system accounts', value: activeUsers.length, note: 'Account count; not a personnel roster', restricted: !canSeePersonnel },
    { icon: 'budget', label: 'Total project budget', value: pesoShort(budgetTotal), note: 'Allocated budget in matching projects', restricted: !canSeeSystemWide },
    { icon: 'budget', label: 'Total budget utilized', value: pesoShort(budgetSpent), note: `${budgetUtilization}% of allocated amount`, restricted: !canSeeSystemWide },
    { icon: 'completion', label: 'Overall completion rate', value: summary.total ? `${summary.avgProgress}%` : '—', note: 'Average current project progress' },
    { icon: 'bell', label: 'Active project alerts', value: alertsForProjects.length, note: 'Alerts for projects matching the filters', alert: alertsForProjects.length > 0 },
  ]

  const clearFilters = () => {
    setDateFrom('')
    setDateTo('')
    setStatusFilter('')
    setCategoryFilter('')
    setMunicipalityFilter('')
    setLeadFilter('')
    setPeriod('month')
  }

  const handleCsvExport = () => {
    if (!canExport || !selectedTable) return
    try {
      setExportError('')
      const fileName = `dict-cavite-${selectedTable.id}-${new Date().toISOString().slice(0, 10)}.csv`
      downloadFile(fileName, toCsv(selectedTable.rows, selectedTable.columns), 'text/csv;charset=utf-8')
      onExported?.()
    } catch (error) {
      console.error('Analytics CSV export failed:', error)
      setExportError(`CSV export failed: ${error.message}`)
    }
  }

  const handleXlsxExport = async () => {
    if (!canExport) return
    try {
      setExportError('')
      const { createXlsxBytes } = await import('../lib/xlsxExport.js')
      const makeSheet = (name, rows, columns) => ({
        name,
        rows: [
          columns.map((column) => column.label),
          ...rows.map((row) => columns.map((column) =>
            column.exportValue ? column.exportValue(row) : row[column.key] ?? '',
          )),
        ],
      })
      const summaryRows = [
        ['Generated at', new Date().toISOString()],
        ['Applied filters', activeFilters],
        ['Total projects', projectsBySelection.length],
        ['Ongoing projects', ongoingCount],
        ['Completed projects', completedCount],
        ['Delayed or overdue projects', delayedProjects.length],
        ['Pending projects', pendingCount],
        ['Allocated budget (PHP)', budgetTotal],
        ['Utilized budget (PHP)', budgetSpent],
        ['Remaining budget (PHP)', budgetRemaining],
        ['Budget utilization (%)', budgetUtilization],
        ['Average current progress (%)', summary.avgProgress],
        ['Infrastructure records', filteredInfrastructure.length],
        ['Activity records', filteredActivities.length],
        ...(canSeePersonnel ? [['Active system accounts', activeUsers.length]] : []),
        ['Completion-history limitation', 'Completion dates and status-change history are not stored.'],
      ]
      const sheets = [
        { name: 'Analytics Summary', rows: [['Metric', 'Value'], ...summaryRows] },
        makeSheet('Project Performance', projectRows, projectColumns),
        makeSheet('Budget Utilization', budgetRows, budgetColumns),
        makeSheet('Delayed Projects', delayedRows, projectColumns),
        makeSheet('Infrastructure', infrastructureRows, infrastructureColumns),
        makeSheet('Activities', activityRows, activityColumns),
      ]
      if (canSeePersonnel) {
        sheets.push(makeSheet('Project Lead Summary', personnelRows, personnelColumns))
        sheets.push({
          name: 'Account Distribution',
          rows: [
            ['Role', 'Active accounts'],
            ...usersByRole.map((item) => [item.label, item.count]),
            [],
            ['Office', 'Active accounts'],
            ...usersByOffice.map((item) => [item.label, item.count]),
          ],
        })
      }
      const fileName = `dict-cavite-analytics-${new Date().toISOString().slice(0, 10)}.xlsx`
      const content = createXlsxBytes(sheets)
      downloadFile(fileName, content, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      onExported?.()
    } catch (error) {
      console.error('Analytics XLSX export failed:', error)
      setExportError(`Excel export failed: ${error.message}`)
    }
  }

  const handlePrint = () => {
    let style = document.getElementById('analytics-print-page-style')
    if (!style) {
      style = document.createElement('style')
      style.id = 'analytics-print-page-style'
      document.head.appendChild(style)
    }
    style.textContent = `@media print { @page { size: A4 ${orientation}; margin: 14mm; } }`
    setPrintGeneratedAt(new Date().toLocaleString('en-PH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }))
    window.setTimeout(() => window.print(), 0)
  }

  const dataSyncText = dataSync.status === 'local'
    ? 'Supabase is not configured; values use the app’s local cache.'
    : dataSync.status === 'loading'
      ? 'Loading current records from Supabase…'
      : dataSync.status === 'partial'
        ? `Some records could not be refreshed: ${dataSync.error || 'unknown sync error'}`
        : dataSync.status === 'error'
          ? `Supabase sync failed; values may be cached: ${dataSync.error || 'unknown sync error'}`
          : 'Connected to current Supabase records.'

  if (dataSync.status === 'loading') {
    return (
      <>
        <PageHeader title="Analytics" subtitle="Loading current DICT Cavite records." />
        <div className="analytics-skeleton" aria-label="Loading analytics" aria-busy="true">
          <div className="analytics-skeleton__kpis">{Array.from({ length: 10 }, (_, index) => <span key={index} />)}</div>
          <div className="analytics-skeleton__charts"><span /><span /></div>
        </div>
      </>
    )
  }

  const insightsAvailable = insightItems.length > 0
  const projectStatusColors = statusItems.map((item) => ({
    ...item,
    color: statusColor(item.key === 'planning-pending' ? 'planning' : item.key),
  }))

  return (
    <div className="analytics-page">
      <div className="analytics-interactive">
        <PageHeader title="Analytics" subtitle="Project delivery, budget utilization, infrastructure, and activity insights.">
          <div className="analytics-actions no-print">
            <label className="analytics-orientation">
              <span className="sr-only">PDF orientation</span>
              <select value={orientation} onChange={(event) => setOrientation(event.target.value)} aria-label="PDF orientation">
                <option value="landscape">Landscape PDF</option>
                <option value="portrait">Portrait PDF</option>
              </select>
            </label>
            <button type="button" className="btn" onClick={handlePrint}><Icon name="print" /> Print / Save PDF</button>
            {canExport && (
              <>
                <button type="button" className="btn" onClick={handleCsvExport}><Icon name="download" /> Export current table CSV</button>
                <button type="button" className="btn btn--primary" onClick={handleXlsxExport}><Icon name="download" /> Export workbook XLSX</button>
              </>
            )}
          </div>
        </PageHeader>

        <div className={`analytics-source analytics-source--${dataSync.status}`} role="status">
          <span className="analytics-source__dot" />
          <span>{dataSyncText}</span>
        </div>
        {!canExport && (
          <div className="analytics-notice" role="note">
            Project metrics are limited to records whose text-based lead exactly matches your account name. Budgets, infrastructure, activities, personnel summaries, and exports require existing operational permissions.
          </div>
        )}
        {exportError && <div className="analytics-notice analytics-notice--error" role="alert">{exportError}</div>}

        <section className="panel analytics-filters no-print" aria-label="Analytics filters">
          <div className="analytics-filters__heading">
            <div>
              <h2>Report filters</h2>
              <p className="muted small">Project filters affect project and budget analysis. Other records use date filters only where their schema provides a record date.</p>
            </div>
            {filtersChanged && <button type="button" className="btn btn--ghost btn--small" onClick={clearFilters}>Reset filters</button>}
          </div>
          <div className="analytics-filter-grid">
            <label className="field">
              <span className="field__label">Project start date from</span>
              <input type="date" value={dateFrom} max={dateTo || undefined} onChange={(event) => setDateFrom(event.target.value)} />
            </label>
            <label className="field">
              <span className="field__label">Project start date to</span>
              <input type="date" value={dateTo} min={dateFrom || undefined} onChange={(event) => setDateTo(event.target.value)} />
            </label>
            <label className="field">
              <span className="field__label">Trend grouping</span>
              <select value={period} onChange={(event) => setPeriod(event.target.value)}>
                <option value="month">Monthly</option>
                <option value="quarter">Quarterly</option>
                <option value="year">Yearly</option>
              </select>
            </label>
            <label className="field">
              <span className="field__label">Project status</span>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="">All statuses</option>
                {projectStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                <option value="planning-pending">Planning / Pending</option>
              </select>
            </label>
            <label className="field">
              <span className="field__label">Project category</span>
              <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                <option value="">All categories</option>
                {projectCategories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </label>
            <label className="field">
              <span className="field__label">Municipality / city</span>
              <select value={municipalityFilter} onChange={(event) => setMunicipalityFilter(event.target.value)}>
                <option value="">All Cavite LGUs</option>
                {MUNICIPALITIES.map((municipality) => <option key={municipality.id} value={municipality.id}>{municipality.name}</option>)}
              </select>
            </label>
            <label className="field">
              <span className="field__label">Recorded project lead</span>
              <select value={leadFilter} onChange={(event) => setLeadFilter(event.target.value)}>
                <option value="">All recorded leads</option>
                {projectLeads.map((lead) => <option key={lead} value={lead}>{canSeeSystemWide ? lead : 'My assigned record'}</option>)}
              </select>
            </label>
          </div>
          {!dateRangeValid && <p className="field__error">The start date must be on or before the end date.</p>}
          <p className="analytics-filter-hint">
            Project date filters use the recorded start date (creation date only when no start date exists). Infrastructure, activities, and accounts use created_at when available. Project lead is plain text, not a personnel assignment relationship.
          </p>
        </section>

        <section className="analytics-kpis" aria-label="Analytics summary">
          {kpis.map((item) => (
            <Metric key={item.label} {...item} />
          ))}
        </section>

        <section className="panel analytics-availability">
          <h2>Data coverage</h2>
          <ul>
            <li>Completion cards use the current progress value; historical status changes and actual completion dates are not stored.</li>
            <li>Planned progress, budget transactions, and month-by-month budget utilization are not stored; financial results use each project’s current budget and spent fields.</li>
            <li>Infrastructure has no municipality foreign key; the map uses recorded coordinates and municipality totals are not inferred from addresses.</li>
            <li>Personnel data is limited to application accounts. Project lead is free text and activities have no personnel or project assignment foreign key.</li>
            <li>Cancelled projects are included in status distribution only if a record actually uses that status. The current schema’s standard statuses do not define cancelled.</li>
          </ul>
        </section>

        <div className="analytics-grid">
          <section className="panel" aria-labelledby="analytics-status-title">
            <div className="panel__head">
              <h2 id="analytics-status-title">Project status distribution</h2>
              <span className="muted small">{projectsBySelection.length} projects</span>
            </div>
            <DonutChart
              items={statusItems}
              total={projectsBySelection.length}
              onSelect={(key) => setStatusFilter(
                key === 'planning-pending'
                  ? 'planning-pending'
                  : projectStatuses.find((status) => normalize(status) === key) || '',
              )}
            />
            {statusFilter && <button type="button" className="link analytics-clear-chart-filter" onClick={() => setStatusFilter('')}>Clear status filter</button>}
          </section>

          <section className="panel" aria-labelledby="analytics-category-title">
            <div className="panel__head">
              <h2 id="analytics-category-title">Project categories</h2>
              <span className="muted small">Current selected projects</span>
            </div>
            <BarList
              items={categoryItems}
              emptyText="No category data matches these filters."
              valueLabel={(item) => `${item.count} · ${pesoShort(item.budget)}`}
              onSelect={(category) => setCategoryFilter(categoryFilter === category ? '' : category)}
            />
          </section>

          <section className="panel" aria-labelledby="analytics-municipality-title">
            <div className="panel__head">
              <h2 id="analytics-municipality-title">Projects by municipality</h2>
              <span className="muted small">Top recorded project counts</span>
            </div>
            <BarList
              items={municipalityItems}
              emptyText="No municipality data matches these filters."
              valueLabel={(item) => item.count}
              onSelect={(municipality) => setMunicipalityFilter(municipalityFilter === municipality ? '' : municipality)}
            />
          </section>

          <section className="panel" aria-labelledby="analytics-trend-title">
            <div className="panel__head">
              <h2 id="analytics-trend-title">Projects over time</h2>
              <span className="muted small">{period === 'month' ? 'Monthly' : period === 'quarter' ? 'Quarterly' : 'Yearly'}</span>
            </div>
            <TrendChart rows={trends} period={period} />
            <p className="analytics-data-note">Created counts use database created_at. Start counts use the stored scheduled start_date. Completion events are unavailable.</p>
          </section>

          <section className="panel" aria-labelledby="analytics-completion-title">
            <div className="panel__head">
              <h2 id="analytics-completion-title">Current project completion</h2>
              <span className="muted small">Actual progress recorded</span>
            </div>
            {projectsBySelection.length === 0 ? (
              <p className="muted analytics-empty-chart">No project progress data matches these filters.</p>
            ) : (
              <ul className="analytics-progress-list">
                {[...projectsBySelection]
                  .sort((a, b) => (Number(b.progress) || 0) - (Number(a.progress) || 0))
                  .slice(0, 8)
                  .map((project) => {
                    const progress = Math.max(0, Math.min(100, Number(project.progress) || 0))
                    const overdue = project.end && project.status !== 'Completed' && daysFromToday(project.end) < 0
                    return (
                      <li key={project.id}>
                        <div className="analytics-progress-list__heading">
                          <span>{project.name}</span>
                          <strong>{progress}%</strong>
                        </div>
                        <div className="analytics-progress-track" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${project.name} actual progress`}>
                          <span style={{ width: `${progress}%` }} />
                        </div>
                        <small className={overdue ? 'is-late' : 'muted'}>
                          {overdue ? `Deadline passed ${Math.abs(daysFromToday(project.end))} days ago` : `Status: ${project.status || 'Unspecified'}`}
                        </small>
                      </li>
                    )
                  })}
              </ul>
            )}
            <p className="analytics-data-note">Planned-versus-actual progress cannot be calculated because planned progress snapshots are not stored.</p>
          </section>

          {canSeeSystemWide && (
            <>
              <section className="panel" aria-labelledby="analytics-budget-title">
                <div className="panel__head">
                  <h2 id="analytics-budget-title">Budget performance</h2>
                  <span className="muted small">Current project totals</span>
                </div>
                <div className="analytics-budget-summary">
                  <div><span>Allocated</span><strong>{peso(budgetTotal)}</strong></div>
                  <div><span>Utilized</span><strong>{peso(budgetSpent)}</strong></div>
                  <div><span>{budgetRemaining < 0 ? 'Over budget' : 'Remaining'}</span><strong>{peso(Math.abs(budgetRemaining))}</strong></div>
                  <div><span>Utilization</span><strong>{budgetUtilization}%</strong></div>
                </div>
                <div className="analytics-budget-track" role="progressbar" aria-valuenow={Math.min(100, budgetUtilization)} aria-valuemin={0} aria-valuemax={100} aria-label="Overall budget utilization">
                  <span className={budgetUtilization > 100 ? 'is-over' : ''} style={{ width: `${Math.min(100, budgetUtilization)}%` }} />
                </div>
                <p className="analytics-data-note">Budget trends by month or year require expenditure transactions, which are not present in the current schema.</p>
              </section>

              <section className="panel" aria-labelledby="analytics-infra-title">
                <div className="panel__head">
                  <h2 id="analytics-infra-title">Infrastructure by type</h2>
                  <span className="muted small">{filteredInfrastructure.length} records</span>
                </div>
                {projectSpecificFiltersActive && <p className="analytics-data-note">Project status, category, municipality, and lead filters cannot be applied to infrastructure records because the schema has no corresponding relationship.</p>}
                <BarList items={infrastructureByType} emptyText="No infrastructure records match the selected date range." />
              </section>

              <section className="panel" aria-labelledby="analytics-infra-status-title">
                <div className="panel__head">
                  <h2 id="analytics-infra-status-title">Infrastructure status</h2>
                  <span className="muted small">Recorded status values</span>
                </div>
                <div className="analytics-operational">
                  <div><strong>{operationalCount}</strong><span>Known operational</span></div>
                  <div><strong>{nonOperationalCount}</strong><span>Known non-operational</span></div>
                  <div><strong>{Math.max(0, filteredInfrastructure.length - operationalCount - nonOperationalCount)}</strong><span>Unclassified / unspecified</span></div>
                </div>
                <BarList items={infrastructureByStatus} emptyText="No infrastructure status data is available." />
                <p className="analytics-data-note">Operational counts only include explicit recognized status labels; other values are not guessed.</p>
              </section>

              <section className="panel" aria-labelledby="analytics-infra-trend-title">
                <div className="panel__head">
                  <h2 id="analytics-infra-trend-title">Infrastructure added</h2>
                  <span className="muted small">{period === 'month' ? 'Monthly' : period === 'quarter' ? 'Quarterly' : 'Yearly'}</span>
                </div>
                <BarList items={infrastructureTrend} emptyText="No infrastructure created_at records are available for this range." valueLabel={(item) => item.count} />
                <p className="analytics-data-note">Only infrastructure records with created_at are included in this timeline.</p>
              </section>

              <section className="panel analytics-map-panel" aria-labelledby="analytics-map-title">
                <div className="panel__head">
                  <h2 id="analytics-map-title">Infrastructure locations</h2>
                  {onOpenMap && <button type="button" className="link no-print" onClick={onOpenMap}>Open full map</button>}
                </div>
                {projectSpecificFiltersActive && <p className="analytics-data-note">The displayed map uses the date range only; project filters cannot be joined to infrastructure records.</p>}
                <p className="analytics-data-note">
                  {infrastructureWithCoordinates.length} of {filteredInfrastructure.length} records have coordinates.
                  {missingInfrastructureDates > 0 && dateRangeValid ? ` ${missingInfrastructureDates} records without dates are omitted by the active date range.` : ''}
                </p>
                {infrastructureWithCoordinates.length === 0 ? (
                  <div className="empty analytics-map-empty">
                    <strong>No mapped infrastructure</strong>
                    <p>Infrastructure records need latitude and longitude to appear here.</p>
                  </div>
                ) : (
                  <CaviteMap projects={[]} infrastructure={filteredInfrastructure} activities={[]} selectedId={null} />
                )}
                <p className="analytics-data-note">The database does not store a municipality_id for infrastructure, so municipality distribution is unavailable.</p>
              </section>

              <section className="panel" aria-labelledby="analytics-activities-title">
                <div className="panel__head">
                  <h2 id="analytics-activities-title">Activity records</h2>
                  <span className="muted small">{filteredActivities.length} records</span>
                </div>
                {projectSpecificFiltersActive && <p className="analytics-data-note">Project filters cannot be applied to activities; there is no project, municipality, or personnel foreign key.</p>}
                <BarList items={activitiesByType} emptyText="No activity records match the selected date range." />
                {missingActivityDates > 0 && dateRangeValid && <p className="analytics-data-note">{missingActivityDates} activity records without created_at are omitted by the active date range.</p>}
              </section>
            </>
          )}

          {canSeePersonnel && (
            <section className="panel" aria-labelledby="analytics-personnel-title">
              <div className="panel__head">
                <h2 id="analytics-personnel-title">Personnel account overview</h2>
                <span className="muted small">Aggregated; names and contact details are not shown</span>
              </div>
              <div className="analytics-personnel-grid">
                <div>
                  <h3>Accounts by application role</h3>
                  <BarList items={usersByRole} emptyText="No account role data matches the selected date range." />
                </div>
                <div>
                  <h3>Accounts by office</h3>
                  <BarList items={usersByOffice} emptyText="No office data matches the selected date range." />
                </div>
              </div>
              <p className="analytics-data-note">The app_users table contains account role and office, not personnel position. Project leads are free-text values and cannot be reliably joined to accounts; activity records have no personnel identifier.</p>
            </section>
          )}
        </div>

        <section className="panel analytics-insights" aria-labelledby="analytics-insights-title">
          <div className="panel__head">
            <h2 id="analytics-insights-title">Data-backed insights</h2>
            <span className="muted small">Based on current filtered records</span>
          </div>
          {!insightsAvailable ? (
            <p className="muted">No project records match the current filters, so no project insights are available.</p>
          ) : (
            <ul className="analytics-insight-list">
              {insightItems.map((item) => (
                <li key={item.title}>
                  <span className="analytics-insight-list__icon"><Icon name="analytics" size={17} /></span>
                  <div><strong>{item.title}</strong><p>{item.detail}</p></div>
                </li>
              ))}
            </ul>
          )}
          <p className="analytics-data-note">Completion insights describe current progress only; no previous-period project snapshots exist to support a trend comparison.</p>
        </section>

        <section className="panel analytics-table-panel" aria-labelledby="analytics-data-table-title">
          <div className="panel__head">
            <div>
              <h2 id="analytics-data-table-title">Analytics data tables</h2>
              <p className="muted small">Search, sort by a column heading, or move through pages of filtered records.</p>
            </div>
          </div>
          <div className="analytics-table-tabs no-print" role="tablist" aria-label="Analytics data sets">
            {tableDefinitions.map((table) => (
              <button
                type="button"
                key={table.id}
                role="tab"
                aria-selected={selectedTable?.id === table.id}
                className={selectedTable?.id === table.id ? 'is-active' : ''}
                onClick={() => setActiveTable(table.id)}
              >
                {table.label}
              </button>
            ))}
          </div>
          {selectedTable && (
            <TableView
              key={selectedTable.id}
              rows={selectedTable.rows}
              columns={selectedTable.columns}
              onOpenProjects={selectedTable.id === 'projects' || selectedTable.id === 'delayed' ? onOpenProjects : null}
            />
          )}
          {selectedTable?.id === 'personnel' && (
            <p className="analytics-data-note">This is a summary of lead text recorded on project rows, not a verified personnel assignment table.</p>
          )}
          {selectedTable?.id === 'infrastructure' && (
            <p className="analytics-data-note">The schema contains no municipality_id or project foreign key for infrastructure.</p>
          )}
          {selectedTable?.id === 'activities' && (
            <p className="analytics-data-note">Activity records are not linked to personnel or projects by the current schema.</p>
          )}
        </section>

        <p className="analytics-data-note analytics-data-note--foot">
          Date-filter note: {missingInfrastructureDates} infrastructure and {missingActivityDates} activity records have no created_at date and cannot be included in a bounded date selection.
        </p>
      </div>

      <article className="analytics-print-report">
        <header className="analytics-print-header">
          <p className="analytics-print-org">DICT Cavite Monitoring System</p>
          <h1>ICT Projects Analytics and Report</h1>
          <p>Generated {printGeneratedAt || 'at time of printing'}</p>
          <p><strong>Applied filters:</strong> {activeFilters}</p>
        </header>
        <section className="analytics-print-summary">
          <h2>Summary</h2>
          <table>
            <tbody>
              <tr><th>Total ICT projects</th><td>{projectsBySelection.length}</td><th>Ongoing</th><td>{ongoingCount}</td></tr>
              <tr><th>Completed</th><td>{completedCount}</td><th>Delayed / overdue</th><td>{delayedProjects.length}</td></tr>
              <tr><th>Planning / pending</th><td>{pendingCount}</td><th>Average completion</th><td>{summary.total ? `${summary.avgProgress}%` : '—'}</td></tr>
              {canSeeSystemWide && <tr><th>Total allocated budget</th><td>{peso(budgetTotal)}</td><th>Total utilized</th><td>{peso(budgetSpent)}</td></tr>}
              {canSeeSystemWide && <tr><th>Remaining / over budget</th><td>{peso(budgetRemaining)}</td><th>Infrastructure records</th><td>{filteredInfrastructure.length}</td></tr>}
              {canSeePersonnel && <tr><th>Active system accounts</th><td>{activeUsers.length}</td><th>Activity records</th><td>{filteredActivities.length}</td></tr>}
            </tbody>
          </table>
        </section>
        <section className="analytics-print-status">
          <h2>Project status distribution</h2>
          <DonutChart items={projectStatusColors} total={projectsBySelection.length} onSelect={() => {}} />
        </section>
        <section className="analytics-print-chart">
          <h2>Project category distribution</h2>
          <BarList items={categoryItems} emptyText="No category data matches the applied filters." />
        </section>
        <section className="analytics-print-chart">
          <h2>Project creation and scheduled start trend</h2>
          <TrendChart rows={trends} period={period} />
        </section>
        {canSeeSystemWide && (
          <>
            <section className="analytics-print-chart">
              <h2>Budget distribution by category</h2>
              <BarList
                items={categoryItems.map((item) => ({ ...item, count: item.budget }))}
                emptyText="No budget data matches the applied filters."
                valueLabel={(item) => `${pesoShort(item.spent)} of ${pesoShort(item.budget)}`}
              />
            </section>
            <section className="analytics-print-chart">
              <h2>Infrastructure distribution by type</h2>
              <BarList items={infrastructureByType} emptyText="No infrastructure type data is available." />
            </section>
          </>
        )}
        <PrintTable title="Project performance summary" rows={projectRows} columns={projectColumns} />
        {canSeeSystemWide && <PrintTable title="Budget utilization summary" rows={budgetRows} columns={budgetColumns} />}
        <PrintTable title="Delayed projects summary" rows={delayedRows} columns={projectColumns} />
        {canSeeSystemWide && (
          <>
            <PrintTable title="Infrastructure summary" rows={infrastructureRows} columns={infrastructureColumns} />
            <PrintTable title="Activity records" rows={activityRows} columns={activityColumns} />
          </>
        )}
        {canSeePersonnel && <PrintTable title="Project lead summary (free-text project field)" rows={personnelRows} columns={personnelColumns} />}
        <footer className="analytics-print-footer">
          <p>Data source: {dataSyncText}</p>
          <p>Completion event history, budget transactions, infrastructure municipality IDs, and personnel assignment relations are not stored in the current schema.</p>
        </footer>
      </article>
    </div>
  )
}
