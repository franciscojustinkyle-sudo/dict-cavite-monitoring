//DEC 3.///

import CaviteMap from '../components/CaviteMap.jsx'
import { PageHeader, ProgressBar, StatusBadge } from '../components/ui.jsx'
import { MUNICIPALITIES, PROVINCE, getMuni } from '../data/municipalities.js'
import { num, peso } from '../lib/format.js'

export default function MapView({ projects, infrastructure = [], activities = [], alerts, selectedId, onSelect, onOpenProjects }) {
  const m = getMuni(selectedId)
  const list = projects.filter((p) => p.municipalityId === selectedId)
  const alertCount = alerts.filter((a) => list.some((p) => p.id === a.projectId)).length

  return (
    <>
      <PageHeader title="Map" subtitle="Where ICT projects and infrastructure sit across the province." />

      <div className="map-page">
        <section className="panel map-page__map" aria-label="Map">
          <CaviteMap
            projects={projects}
            infrastructure={infrastructure}
            activities={activities}
            alerts={alerts}
            selectedId={selectedId}
            onSelect={onSelect}
          />
        </section>

        <section className="panel map-page__detail" aria-live="polite">
          <label className="field">
            <span className="field__label">City or municipality</span>
            <select value={selectedId || ''} onChange={(e) => onSelect(e.target.value || null)}>
              <option value="">Select one</option>
              {MUNICIPALITIES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>

          {!m ? (
            <div className="detail">
              <h2>Cavite province</h2>
              <dl className="facts">
                <div><dt>Cities and municipalities</dt><dd>{PROVINCE.count}</dd></div>
                <div><dt>Population (2020)</dt><dd>{num(PROVINCE.population)}</dd></div>
                <div><dt>Barangays</dt><dd>{num(PROVINCE.barangays)}</dd></div>
                <div><dt>Projects tracked</dt><dd>{projects.length}</dd></div>
              </dl>
              <p className="muted">Select a marker to see its profile and projects.</p>
            </div>
          ) : (
            <div className="detail">
              <h2>{m.name}</h2>
              <p className="muted">{m.kind} of Cavite</p>
              <dl className="facts">
                <div><dt>Population (2020)</dt><dd>{num(m.pop)}</dd></div>
                <div><dt>Land area</dt><dd>{m.area} km²</dd></div>
                <div><dt>Density</dt><dd>{num(Math.round(m.pop / m.area))} per km²</dd></div>
                <div><dt>Barangays</dt><dd>{m.barangays}</dd></div>
                <div><dt>Coordinates</dt><dd>{m.lat.toFixed(4)}, {m.lng.toFixed(4)}</dd></div>
                <div><dt>Open alerts</dt><dd>{alertCount}</dd></div>
              </dl>

              <h3>Projects ({list.length})</h3>
              {list.length === 0 ? (
                <p className="muted">No projects added here yet.</p>
              ) : (
                <ul className="mini-list">
                  {list.map((p) => (
                    <li key={p.id}>
                      <div className="mini-list__top">
                        <strong>{p.name}</strong>
                        <StatusBadge status={p.status} />
                      </div>
                      <ProgressBar value={p.progress} label={`${p.name} progress`} />
                      <small className="muted">{peso(p.spent)} of {peso(p.budget)}</small>
                    </li>
                  ))}
                </ul>
              )}
              <button type="button" className="btn" onClick={() => onOpenProjects(m.id)}>
                See Projects
              </button>
            </div>
          )}
        </section>
      </div>
    </>
  )
}
