//DEC 2///

import { useMemo } from 'react'
import CaviteMap from '../components/CaviteMap.jsx'
import { PageHeader, SeverityTag, StatusBadge } from '../components/ui.jsx'
import { can, STATUSES, summarize } from '../lib/rules.js'
import { daysFromToday, fmtDate, pesoShort, statusKey } from '../lib/format.js'
import { muniName } from '../data/municipalities.js'

function Figure({ value, label, note, tone, restricted = false }) {
  return (
    <div className={`figure ${tone ? `figure--${tone}` : ''}`}>
      <span className="figure__value">{restricted ? 'Restricted' : value}</span>
      <span className="figure__label">{label}</span>
      <span className="figure__note">{note}</span>
    </div>
  )
}

function StatusBarChart({ byStatus }) {
  const max = Math.max(...STATUSES.map((st) => byStatus[st] || 0), 1)
  return (
    <div className="bar-chart" role="img" aria-label={STATUSES.map((st) => `${st}: ${byStatus[st] || 0}`).join(', ')}>
      {STATUSES.map((st) => {
        const value = byStatus[st] || 0
        const pct = (value / max) * 100
        return (
          <div className="bar-chart__row" key={st}>
            <span className="bar-chart__label">{st}</span>
            <div className="bar-chart__track">
              <span className={`bar-chart__fill seg--${statusKey(st)}`} style={{ width: `${pct}%` }} />
            </div>
            <span className="bar-chart__value">{value}</span>
          </div>
        )
      })}
    </div>
  )
}

function GanttChart({ projects }) {
  const rows = useMemo(() => {
    const valid = projects.filter((p) => p.start && p.end)
    if (valid.length === 0) return { items: [], min: null, max: null }

    const starts = valid.map((p) => new Date(p.start).getTime())
    const ends = valid.map((p) => new Date(p.end).getTime())
    const min = Math.min(...starts)
    const max = Math.max(...ends)
    const span = Math.max(max - min, 1)

    const items = valid
      .slice()
      .sort((a, b) => a.start.localeCompare(b.start))
      .map((p) => {
        const s = new Date(p.start).getTime()
        const e = new Date(p.end).getTime()
        return {
          ...p,
          leftPct: ((s - min) / span) * 100,
          widthPct: Math.max(((e - s) / span) * 100, 1.5),
        }
      })

    return { items, min, max }
  }, [projects])

  if (rows.items.length === 0) {
    return <p className="muted">No projects with scheduled dates yet.</p>
  }

  const monthMarkers = useMemo(() => {
    const marks = []
    const start = new Date(rows.min)
    const end = new Date(rows.max)
    const span = rows.max - rows.min
    const cur = new Date(start.getFullYear(), start.getMonth(), 1)
    while (cur.getTime() <= end.getTime()) {
      marks.push({
        label: cur.toLocaleDateString('en-PH', { month: 'short', year: '2-digit' }),
        leftPct: ((cur.getTime() - rows.min) / span) * 100,
      })
      cur.setMonth(cur.getMonth() + 1)
    }
    return marks
  }, [rows.min, rows.max])

  return (
    <div className="gantt">
      <div className="gantt__scale">
        {monthMarkers.map((m) => (
          <span key={m.label + m.leftPct} className="gantt__mark" style={{ left: `${m.leftPct}%` }}>{m.label}</span>
        ))}
      </div>
      <div className="gantt__rows">
        {rows.items.map((p) => (
          <div className="gantt__row" key={p.id}>
            <span className="gantt__name" title={p.name}>{p.name}</span>
            <div className="gantt__track">
              <span
                className={`gantt__bar seg--${statusKey(p.status)}`}
                style={{ left: `${p.leftPct}%`, width: `${p.widthPct}%` }}
                title={`${fmtDate(p.start)} – ${fmtDate(p.end)}`}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Dashboard({ projects, alerts, go, onPickMuni, me }) {
  const s = useMemo(() => summarize(projects), [projects])
  const canViewFinancials = me?.role ? can(me.role, 'export') : false
  const urgent = alerts.filter((a) => a.severity !== 'info')
  const usedPct = s.budget ? Math.round((s.spent / s.budget) * 100) : 0
  const maxBudget = Math.max(...s.byCategory.map((c) => c.budget), 1)

  const upcoming = useMemo(
    () =>
      projects
        .filter((p) => p.status !== 'Completed')
        .sort((a, b) => a.end.localeCompare(b.end))
        .slice(0, 6),
    [projects],
  )

  const today = new Date().toLocaleDateString('en-PH', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })

  return (
    <>
      <PageHeader title="Dashboard" subtitle={today}>
        <button type="button" className="btn btn--primary" onClick={() => go('analytics')}>
          View analytics
        </button>
      </PageHeader>

      <section className="figures" aria-label="Summary">
        <Figure value={s.total} label="Projects" note={`${s.byStatus.Completed} completed`} />
        <Figure value={s.byStatus.Ongoing} label="Ongoing" note={`${s.byStatus.Planning} in planning`} />
        <Figure
          value={urgent.length}
          label="Need attention"
          note={`${alerts.filter((a) => a.severity === 'critical').length} critical`}
          tone={urgent.length ? 'alert' : undefined}
        />
        <Figure
          value={`${usedPct}%`}
          label="Budget used"
          note={canViewFinancials ? `${pesoShort(s.spent)} of ${pesoShort(s.budget)}` : 'Requires operational permission'}
          restricted={!canViewFinancials}
        />
      </section>

      <div className="dash">
        <section className="panel dash__map" aria-labelledby="h-map">
          <div className="panel__head">
            <h2 id="h-map">Projects across Cavite</h2>
            <button type="button" className="link" onClick={() => go('map')}>Open full map</button>
          </div>
          <CaviteMap projects={projects} alerts={alerts} selectedId={null} onSelect={onPickMuni} />
        </section>

        <section className="panel dash__alerts" aria-labelledby="h-alerts">
          <div className="panel__head">
            <h2 id="h-alerts">Needs attention</h2>
            <button type="button" className="link" onClick={() => go('notifications')}>All alerts</button>
          </div>
          {urgent.length === 0 ? (
            <p className="muted">Nothing needs attention right now.</p>
          ) : (
            <ul className="alert-list">
              {urgent.slice(0, 5).map((a) => (
                <li key={a.id}>
                  <SeverityTag severity={a.severity} />
                  <div>
                    <strong>{a.projectName}</strong>
                    <span>{a.title}. {a.detail}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel dash__status" aria-labelledby="h-status">
          <div className="panel__head">
            <h2 id="h-status">Projects by status</h2>
            <button type="button" className="link" onClick={() => go('analytics')}>Full analytics</button>
          </div>
          <StatusBarChart byStatus={s.byStatus} />
        </section>

        <section className="panel dash__budget" aria-labelledby="h-budget">
          <div className="panel__head"><h2 id="h-budget">Budget by category</h2></div>
          {canViewFinancials ? (
            <ul className="spend-list">
              {s.byCategory.map((c) => {
                const over = c.spent > c.budget
                const fill = c.budget ? Math.min(100, (c.spent / c.budget) * 100) : 0
                return (
                  <li key={c.name} className="spend">
                    <div className="spend__head">
                      <span>{c.name}</span>
                      <span className="num">{pesoShort(c.spent)} of {pesoShort(c.budget)}</span>
                    </div>
                    <div className="spend__track" style={{ width: `${(c.budget / maxBudget) * 100}%` }}>
                      <span className={over ? 'is-over' : ''} style={{ width: `${fill}%` }} />
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="muted">Budget analytics require operational permission.</p>
          )}
        </section>

        <section className="panel dash__gantt" aria-labelledby="h-gantt">
          <div className="panel__head">
            <h2 id="h-gantt">Project timeline</h2>
          </div>
          <GanttChart projects={projects} />
        </section>

        <section className="panel dash__due" aria-labelledby="h-due">
          <div className="panel__head">
            <h2 id="h-due">Next deadlines</h2>
            <button type="button" className="link" onClick={() => go('projects')}>All projects</button>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Project</th><th>Location</th><th>Deadline</th><th>Status</th></tr>
              </thead>
              <tbody>
                {upcoming.map((p) => {
                  const d = daysFromToday(p.end)
                  return (
                    <tr key={p.id}>
                      <td className="table__name">{p.name}</td>
                      <td>{muniName(p.municipalityId)}</td>
                      <td>
                        {fmtDate(p.end)}
                        <small className={d < 0 ? 'is-late' : 'muted'}>
                          {d < 0 ? `${-d}d overdue` : d === 0 ? 'Today' : `${d}d left`}
                        </small>
                      </td>
                      <td><StatusBadge status={p.status} /></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  )
}