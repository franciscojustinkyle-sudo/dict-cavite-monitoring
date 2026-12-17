//DEC 2///

import { useMemo } from "react";
import CaviteMap from "../components/CaviteMap.jsx";
import { PageHeader, SeverityTag, StatusBadge } from "../components/ui.jsx";
import { STATUSES, summarize } from "../lib/rules.js";
import {
  daysFromToday,
  fmtDate,
  fmtDateTime,
  pesoShort,
  statusKey,
} from "../lib/format.js";
import { muniName } from "../data/municipalities.js";

function Figure({ value, label, note, tone }) {
  return (
    <div className={`figure ${tone ? `figure--${tone}` : ""}`}>
      <span className="figure__value">{value}</span>
      <span className="figure__label">{label}</span>
      <span className="figure__note">{note}</span>
    </div>
  );
}

export default function Dashboard({ projects, alerts, go, onPickMuni }) {
  const s = useMemo(() => summarize(projects), [projects]);
  const urgent = alerts.filter((a) => a.severity !== "info");
  const usedPct = s.budget ? Math.round((s.spent / s.budget) * 100) : 0;
  const maxBudget = Math.max(...s.byCategory.map((c) => c.budget), 1);

  const upcoming = useMemo(
    () =>
      projects
        .filter((p) => p.status !== "Completed")
        .sort((a, b) => a.end.localeCompare(b.end))
        .slice(0, 6),
    [projects],
  );

  const today = new Date().toLocaleDateString("en-PH", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <>
      <PageHeader title="Dashboard" subtitle={today} />

      <section className="figures" aria-label="Summary">
        <Figure
          value={s.total}
          label="Projects"
          note={`${s.byStatus.Completed} completed`}
        />
        <Figure
          value={s.byStatus.Ongoing}
          label="Ongoing"
          note={`${s.byStatus.Planning} in planning`}
        />
        <Figure
          value={urgent.length}
          label="Need attention"
          note={`${alerts.filter((a) => a.severity === "critical").length} critical`}
          tone={urgent.length ? "alert" : undefined}
        />
        <Figure
          value={`${usedPct}%`}
          label="Budget used"
          note={`${pesoShort(s.spent)} of ${pesoShort(s.budget)}`}
        />
      </section>

      <div className="dash">
        <section className="panel dash__map" aria-labelledby="h-map">
          <div className="panel__head">
            <h2 id="h-map">Projects across Cavite</h2>
            <button type="button" className="link" onClick={() => go("map")}>
              Open full map
            </button>
          </div>
          <CaviteMap
            projects={projects}
            alerts={alerts}
            selectedId={null}
            onSelect={onPickMuni}
          />
        </section>

        <section className="panel dash__alerts" aria-labelledby="h-alerts">
          <div className="panel__head">
            <h2 id="h-alerts">Needs attention</h2>
            <button
              type="button"
              className="link"
              onClick={() => go("notifications")}
            >
              All alerts
            </button>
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
                    <span>
                      {a.title}. {a.detail}
                    </span>
                    <time dateTime={new Date(a.createdAt).toISOString()}>
                      {fmtDateTime(a.createdAt)}
                    </time>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel dash__status" aria-labelledby="h-status">
          <div className="panel__head">
            <h2 id="h-status">Projects by status</h2>
          </div>
          <div
            className="stack"
            role="img"
            aria-label={STATUSES.map((st) => `${st}: ${s.byStatus[st]}`).join(
              ", ",
            )}
          >
            {STATUSES.filter((st) => s.byStatus[st] > 0).map((st) => (
              <span
                key={st}
                className={`stack__seg seg--${statusKey(st)}`}
                style={{ flexGrow: s.byStatus[st] }}
              >
                {s.byStatus[st]}
              </span>
            ))}
          </div>
          <ul className="key">
            {STATUSES.map((st) => (
              <li key={st}>
                <i className={`key__dot seg--${statusKey(st)}`} />
                {st}
                <b>{s.byStatus[st]}</b>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel dash__budget" aria-labelledby="h-budget">
          <div className="panel__head">
            <h2 id="h-budget">Budget by category</h2>
          </div>
          <ul className="spend-list">
            {s.byCategory.map((c) => {
              const over = c.spent > c.budget;
              const fill = c.budget
                ? Math.min(100, (c.spent / c.budget) * 100)
                : 0;
              return (
                <li key={c.name} className="spend">
                  <div className="spend__head">
                    <span>{c.name}</span>
                    <span className="num">
                      {pesoShort(c.spent)} of {pesoShort(c.budget)}
                    </span>
                  </div>
                  <div
                    className="spend__track"
                    style={{ width: `${(c.budget / maxBudget) * 100}%` }}
                  >
                    <span
                      className={over ? "is-over" : ""}
                      style={{ width: `${fill}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="panel dash__due" aria-labelledby="h-due">
          <div className="panel__head">
            <h2 id="h-due">Next deadlines</h2>
            <button
              type="button"
              className="link"
              onClick={() => go("projects")}
            >
              All projects
            </button>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Location</th>
                  <th>Deadline</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {upcoming.map((p) => {
                  const d = daysFromToday(p.end);
                  return (
                    <tr key={p.id}>
                      <td className="table__name">{p.name}</td>
                      <td>{muniName(p.municipalityId)}</td>
                      <td>
                        {fmtDate(p.end)}
                        <small className={d < 0 ? "is-late" : "muted"}>
                          {d < 0
                            ? `${-d}d overdue`
                            : d === 0
                              ? "Today"
                              : `${d}d left`}
                        </small>
                      </td>
                      <td>
                        <StatusBadge status={p.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
