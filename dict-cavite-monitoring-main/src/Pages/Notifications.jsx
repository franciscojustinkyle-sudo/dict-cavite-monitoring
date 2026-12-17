import { useState } from "react";
import Icon from "../components/Icon.jsx";
import { EmptyState, PageHeader, SeverityTag } from "../components/ui.jsx";
import { fmtDateTime } from "../lib/format.js";

export default function Notifications({
  alerts,
  read,
  onToggle,
  onReadAll,
  onOpenProject,
}) {
  const [filter, setFilter] = useState("all");
  const unread = alerts.filter((a) => !read.includes(a.id));
  const shown = filter === "unread" ? unread : alerts;

  return (
    <>
      <PageHeader
        title="Alerts"
        subtitle="Deadlines, budget and status issues found in project data."
      >
        <button
          type="button"
          className="btn"
          onClick={onReadAll}
          disabled={unread.length === 0}
        >
          <Icon name="check" /> Mark all as read
        </button>
      </PageHeader>

      <div className="tabs" role="group" aria-label="Filter alerts">
        <button
          type="button"
          className={filter === "all" ? "is-active" : ""}
          aria-pressed={filter === "all"}
          onClick={() => setFilter("all")}
        >
          All ({alerts.length})
        </button>
        <button
          type="button"
          className={filter === "unread" ? "is-active" : ""}
          aria-pressed={filter === "unread"}
          onClick={() => setFilter("unread")}
        >
          Unread ({unread.length})
        </button>
      </div>

      {shown.length === 0 ? (
        <EmptyState
          title={filter === "unread" ? "You are all caught up" : "No alerts"}
          text={
            filter === "unread"
              ? "New alerts appear here when project data changes."
              : "Every project is on schedule and within budget."
          }
        />
      ) : (
        <ul className="notice-list">
          {shown.map((a) => {
            const isRead = read.includes(a.id);
            return (
              <li
                key={a.id}
                className={`notice notice--${a.severity} ${isRead ? "is-read" : ""}`}
              >
                <SeverityTag severity={a.severity} />
                <div className="notice__body">
                  <strong>
                    {a.title}: {a.projectName}
                  </strong>
                  <time
                    className="notice__date"
                    dateTime={new Date(a.createdAt).toISOString()}
                  >
                    Received {fmtDateTime(a.createdAt)}
                  </time>
                  <p>{a.detail}</p>
                </div>
                <div className="notice__actions">
                  <button
                    type="button"
                    className="btn btn--small"
                    onClick={() => onOpenProject(a.projectId)}
                  >
                    View project
                  </button>
                  <button
                    type="button"
                    className="btn btn--small btn--ghost"
                    onClick={() => onToggle(a.id)}
                  >
                    {isRead ? "Mark as unread" : "Mark as read"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
