import { useMemo, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { PageHeader } from '../components/ui.jsx'
import { can, projectsToCSV, downloadFile } from '../lib/rules.js'
import { muniName } from '../data/municipalities.js'
import './Reports.css'

const STATUS_LABELS = {
  planning: 'Planning',
  ongoing: 'Ongoing',
  completed: 'Completed',
  delayed: 'Delayed',
  'on-hold': 'On Hold',
}

const formatMoney = (amount) => {
  const num = Number(amount) || 0
  return `₱${num.toLocaleString('en-PH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`
}

const getProgress = (p) => {
  const val = Number(p?.progress ?? p?.completion ?? 0)
  return Number.isFinite(val) ? Math.max(0, Math.min(100, val)) : 0
}

const getBudget = (p) => {
  const val = Number(p?.budget ?? p?.allocation ?? 0)
  return Number.isFinite(val) ? val : 0
}

const getSpent = (p) => {
  const val = Number(p?.spent ?? p?.disbursed ?? 0)
  return Number.isFinite(val) ? val : 0
}

export default function Reports({ projects = [], alerts = [], me, onExported }) {
  const allowed = me?.role ? can(me.role, 'export') : false
  const canViewFinancials = allowed

  const [statusFilter, setStatusFilter] = useState('all')
  const [muniFilter, setMuniFilter] = useState('all')
  const [lastExportedAt, setLastExportedAt] = useState(null)

  const municipalities = useMemo(() => {
    const map = new Map()
    for (const p of projects) {
      const id = p.municipalityId || p.muniId || p.municipality || ''
      if (!id) continue
      const label = muniName(id) || id
      if (!map.has(id)) map.set(id, label)
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]))
  }, [projects])

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const pStatus = (p.status || 'planning').toLowerCase()
      const pMuni = p.municipalityId || p.muniId || p.municipality || ''
      if (statusFilter !== 'all' && pStatus !== statusFilter) return false
      if (muniFilter !== 'all' && pMuni !== muniFilter) return false
      return true
    })
  }, [projects, statusFilter, muniFilter])

  const filteredAlerts = useMemo(() => {
    if (muniFilter === 'all') return alerts
    const label = (muniName(muniFilter) || muniFilter).toLowerCase()
    return alerts.filter((a) => {
      const text = `${a.title || ''} ${a.message || ''} ${a.municipality || ''}`.toLowerCase()
      return text.includes(label) || a.municipalityId === muniFilter
    })
  }, [alerts, muniFilter])

  const summary = useMemo(() => {
    const totalBudget = filteredProjects.reduce((sum, p) => sum + getBudget(p), 0)
    const totalSpent = filteredProjects.reduce((sum, p) => sum + getSpent(p), 0)
    const avgProgress =
      filteredProjects.length > 0
        ? Math.round(
            filteredProjects.reduce((sum, p) => sum + getProgress(p), 0) /
              filteredProjects.length
          )
        : 0

    const byStatus = {
      planning: 0,
      ongoing: 0,
      completed: 0,
      delayed: 0,
      'on-hold': 0,
    }

    for (const p of filteredProjects) {
      const key = (p.status || 'planning').toLowerCase()
      if (key in byStatus) byStatus[key] += 1
      else byStatus.planning += 1
    }

    return {
      count: filteredProjects.length,
      alertCount: filteredAlerts.length,
      totalBudget,
      totalSpent,
      avgProgress,
      byStatus,
    }
  }, [filteredProjects, filteredAlerts])

  const handleExportCsv = () => {
    if (!allowed || filteredProjects.length === 0) return

    const dateStamp = new Date().toISOString().slice(0, 10)
    const scopePart = muniFilter !== 'all' ? `-${muniFilter}` : ''
    const statusPart = statusFilter !== 'all' ? `-${statusFilter}` : ''
    const filename = `dict-cavite-projects${scopePart}${statusPart}-${dateStamp}.csv`

    downloadFile(
      filename,
      projectsToCSV(filteredProjects, muniName),
      'text/csv;charset=utf-8'
    )

    setLastExportedAt(new Date())
    onExported?.()
  }

  const handlePrintReport = () => {
    window.print()
  }

  const clearFilters = () => {
    setStatusFilter('all')
    setMuniFilter('all')
  }

  const hasFilters = statusFilter !== 'all' || muniFilter !== 'all'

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
            disabled={filteredProjects.length === 0}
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
          Your current role (<strong>{me?.role || 'Guest'}</strong>) does not have
          permission to export CSV files. Contact the administrator if you need
          to report access.
        </div>
      )}

      <section className="figures figures--report" aria-label="Report summary metrics">
        <div className="figure">
          <span className="figure__value">{summary.count}</span>
          <span className="figure__label">Projects in Report</span>
          <span className="figure__note">
            {hasFilters ? `Filtered from ${projects.length} total` : 'All tracked projects'}
          </span>
        </div>

        <div className="figure">
          <span className="figure__value">{summary.avgProgress}%</span>
          <span className="figure__label">Average Completion</span>
          <span className="figure__note">Across selected projects</span>
        </div>

        <div className="figure">
          <span className="figure__value">{canViewFinancials ? formatMoney(summary.totalSpent) : 'Restricted'}</span>
          <span className="figure__label">{canViewFinancials ? 'Disbursed / Spent' : 'Financial summary'}</span>
          <span className="figure__note">
            {canViewFinancials ? `of ${formatMoney(summary.totalBudget)} allocated` : 'Requires operational permission'}
          </span>
        </div>

        <div className={`figure ${summary.alertCount > 0 ? 'figure--alert' : ''}`}>
          <span className="figure__value">{summary.alertCount}</span>
          <span className="figure__label">Active Alerts</span>
          <span className="figure__note">
            {lastExportedAt
              ? `Last CSV: ${lastExportedAt.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}`
              : 'Ready for export'}
          </span>
        </div>
      </section>

      <section className="panel report-section">
        <div className="panel__head">
          <h2>Status Breakdown</h2>
          <span className="muted small">
            {muniFilter === 'all' ? 'Province of Cavite' : muniName(muniFilter)}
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
            Showing {filteredProjects.length}{' '}
            {filteredProjects.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        {filteredProjects.length === 0 ? (
          <div className="empty">
            <strong>No matching projects</strong>
            <p>Adjust or clear the municipality and status filters to view records.</p>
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
                  {canViewFinancials && <th className="right">Budget</th>}
                </tr>
              </thead>
              <tbody>
                {filteredProjects.map((p) => {
                  const statusKey = (p.status || 'planning').toLowerCase()
                  const progress = getProgress(p)
                  const budget = getBudget(p)
                  const locId = p.municipalityId || p.muniId || p.municipality

                  return (
                    <tr key={p.id || p.name}>
                      <td className="table__name">
                        {p.name || p.title || 'Untitled Project'}
                        {p.id && <small className="muted">{p.id}</small>}
                      </td>
                      <td>{locId ? muniName(locId) || locId : '—'}</td>
                      <td>
                        <span className={`badge badge--${statusKey}`}>
                          {STATUS_LABELS[statusKey] || p.status || 'Planning'}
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
                      {canViewFinancials && <td className="right num">{formatMoney(budget)}</td>}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}