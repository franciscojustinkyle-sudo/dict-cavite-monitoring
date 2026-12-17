import Icon from "./Icon.jsx";
import { ROLES } from "../lib/rules.js";
import "./Topbar.css";

export default function Topbar({
  me,
  users = [],
  onSwitch,
  unread = 0,
  onBell,
}) {
  return (
    <div className="topbar">
      <div className="topbar__spacer topbar_space" />

      <label className="switcher">
        <span>Signed in as</span>
        <select
          value={me?.id || ""}
          onChange={(e) => onSwitch && onSwitch(e.target.value)}
        >
          {users
            .filter((u) => u.active !== false)
            .map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({ROLES[u.role]?.label || u.role})
              </option>
            ))}
        </select>
      </label>

      <button
        type="button"
        className="icon-btn bell"
        onClick={onBell}
        aria-label={unread ? `${unread} unread alerts` : "Alerts"}
      >
        <Icon name="bell" size={20} />
        {unread > 0 && (
          <span className="bell__dot">{unread > 9 ? "9+" : unread}</span>
        )}
      </button>
    </div>
  );
}
