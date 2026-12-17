import { useMemo } from "react";
import CaviteMap from "../components/CaviteMap.jsx";
import { MUNICIPALITIES } from "../data/municipalities.js";
import { PageHeader, StatusBadge } from "../components/ui.jsx";
import { pesoShort } from "../lib/format.js";

export default function MapView({
  projects = [],
  infrastructure = [],
  activities = [],
  alerts = [],
  selectedId,
  onSelect,
  onOpenProjects,
}) {
  const selectedMuni = useMemo(
    () => MUNICIPALITIES.find((m) => m.id === selectedId) || null,
    [selectedId],
  );

  const selectedProjects = useMemo(
    () => projects.filter((project) => project.municipalityId === selectedId),
    [projects, selectedId],
  );

  const selectedAlerts = useMemo(
    () =>
      alerts.filter((alert) =>
        selectedProjects.some((project) => project.id === alert.projectId),
      ),
    [alerts, selectedProjects],
  );

  const totals = useMemo(() => {
    if (!selectedProjects.length) return { budget: 0, spent: 0, progress: 0 };
    return {
      budget: selectedProjects.reduce(
        (sum, project) => sum + (Number(project.budget) || 0),
        0,
      ),
      spent: selectedProjects.reduce(
        (sum, project) => sum + (Number(project.spent) || 0),
        0,
      ),
      progress: Math.round(
        selectedProjects.reduce(
          (sum, project) => sum + (Number(project.progress) || 0),
          0,
        ) / selectedProjects.length,
      ),
    };
  }, [selectedProjects]);

  return (
    <>
      <PageHeader
        title="Project Map"
        subtitle="Select a map marker to view projects located in that municipality."
      />

      <div className="map-page">
        <section className="panel panel--flush" aria-label="Cavite project map">
          <CaviteMap
            projects={projects}
            infrastructure={infrastructure}
            activities={activities}
            alerts={alerts}
            selectedId={selectedId}
            onSelect={onSelect}
          />
        </section>

        <aside className="map-page__detail" aria-label="Municipality details">
          <div className="panel">
            <div className="field">
              <label className="field__label" htmlFor="municipality-select">
                Municipality or city
              </label>
              <select
                id="municipality-select"
                value={selectedId || ""}
                onChange={(event) => onSelect(event.target.value || null)}
              >
                <option value="">All Cavite</option>
                {MUNICIPALITIES.map((municipality) => (
                  <option key={municipality.id} value={municipality.id}>
                    {municipality.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedMuni ? (
            <div className="panel detail">
              <div>
                <h2>{selectedMuni.name}</h2>
                <p className="small muted">
                  {selectedMuni.kind} · {selectedMuni.barangays} barangays
                </p>
              </div>

              <dl className="facts">
                <div>
                  <dt>Projects</dt>
                  <dd>{selectedProjects.length}</dd>
                </div>
                <div>
                  <dt>Population</dt>
                  <dd>{selectedMuni.pop.toLocaleString()}</dd>
                </div>
                <div>
                  <dt>Average progress</dt>
                  <dd>{totals.progress}%</dd>
                </div>
                <div>
                  <dt>Budget</dt>
                  <dd>{pesoShort(totals.budget)}</dd>
                </div>
                <div>
                  <dt>Spent</dt>
                  <dd>{pesoShort(totals.spent)}</dd>
                </div>
                <div>
                  <dt>Alerts</dt>
                  <dd>{selectedAlerts.length}</dd>
                </div>
              </dl>

              <h3>Projects</h3>
              {selectedProjects.length ? (
                <ul className="mini-list">
                  {selectedProjects.map((project) => (
                    <li key={project.id}>
                      <div className="mini-list__top">
                        <strong>{project.name}</strong>
                        <StatusBadge status={project.status} />
                      </div>
                      <span className="small muted">
                        {project.progress}% complete · {project.category}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">No projects in this location.</p>
              )}

              <button
                type="button"
                className="btn btn--primary"
                onClick={() => onOpenProjects(selectedMuni.id)}
              >
                View in Projects
              </button>
            </div>
          ) : (
            <div className="panel detail">
              <h2>Cavite Province</h2>
              <dl className="facts">
                <div>
                  <dt>Municipalities and cities</dt>
                  <dd>{MUNICIPALITIES.length}</dd>
                </div>
                <div>
                  <dt>Projects</dt>
                  <dd>{projects.length}</dd>
                </div>
                <div>
                  <dt>Alerts</dt>
                  <dd>{alerts.length}</dd>
                </div>
              </dl>
              <p className="muted">
                Choose a location on the map or from the list above.
              </p>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
