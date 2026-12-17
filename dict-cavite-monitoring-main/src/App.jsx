import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useLocalStorage from "./hooks/useLocalStorage.js";
import { makeSeedProjects, makeSeedUsers } from "./data/seed.js";
import { buildAlerts, can, orderAlertsByCreatedAt } from "./lib/rules.js";
import Sidebar, { NAV } from "./components/SideBar.jsx";
import Topbar from "./components/TopBar.jsx";
import Login from "./Pages/Login.jsx";
import Dashboard from "./Pages/Dashboard.jsx";
import Projects from "./components/ProjectForm.jsx";
import MapView from "./Pages/MapView.jsx";
import Reports from "./Pages/Reports.jsx";
import Notifications from "./Pages/Notifications.jsx";
import Users from "./Pages/Users.jsx";
import { fmtDateTime } from "./lib/format.js";
import {
  fetchAppUsers,
  fetchMapRecords,
  fetchProjects,
  removeAppUser,
  removeProject as removeProjectFromSupabase,
  supabase,
  upsertAppUser,
  upsertProject,
} from "./lib/supabase.js";
import "leaflet/dist/leaflet.css";

const PAGE_IDS = [...NAV.map((n) => n.id), "notifications"];
const readHash = () => {
  const h = window.location.hash.replace("#", "");
  return PAGE_IDS.includes(h) ? h : "dashboard";
};

export default function App() {
  const [projects, setProjects] = useLocalStorage(
    "dict.projects",
    makeSeedProjects,
  );
  const [users, setUsers] = useLocalStorage("dict.users", makeSeedUsers);
  const [userId, setUserId] = useLocalStorage("dict.userId", "u-1");
  const [authUser, setAuthUser] = useLocalStorage("dict.authUser", null);
  const [read, setRead] = useLocalStorage("dict.readAlerts", []);
  const [alertCreatedAt, setAlertCreatedAt] = useLocalStorage(
    "dict.alertCreatedAt",
    {},
  );
  const [infrastructure, setInfrastructure] = useState([]);
  const [activities, setActivities] = useState([]);

  const [page, setPage] = useState(readHash);
  const [muniFilter, setMuniFilter] = useState("");
  const [selectedMuni, setSelectedMuni] = useState(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);
  const previousUrgentAlertIds = useRef(new Set());
  const hasAlertBaseline = useRef(false);

  const me = useMemo(() => {
    if (authUser?.id) {
      return (
        users.find((u) => u.id === authUser.id && u.active !== false) ||
        authUser
      );
    }
    return (
      users.find((u) => u.id === userId && u.active !== false) ||
      users.find((u) => u.active !== false) ||
      users[0] ||
      null
    );
  }, [authUser, users, userId]);

  const activeAlerts = useMemo(
    () => buildAlerts(projects, users),
    [projects, users],
  );
  const alerts = useMemo(
    () => orderAlertsByCreatedAt(activeAlerts, alertCreatedAt),
    [activeAlerts, alertCreatedAt],
  );
  const unread = alerts.filter((a) => !read.includes(a.id)).length;

  useEffect(() => {
    setAlertCreatedAt((current) => {
      const previous =
        current && typeof current === "object" && !Array.isArray(current)
          ? current
          : {};
      const next = Object.fromEntries(
        alerts.map((alert) => {
          const previousTimestamp = Number(previous[alert.id]);
          const previousTimestampIsValid =
            Number.isFinite(previousTimestamp) &&
            previousTimestamp > 0 &&
            Number.isFinite(new Date(previousTimestamp).getTime());
          return [
            alert.id,
            previousTimestampIsValid ? previousTimestamp : alert.createdAt,
          ];
        }),
      );
      const previousIds = Object.keys(previous);
      const nextIds = Object.keys(next);
      if (
        previousIds.length === nextIds.length &&
        nextIds.every((id) => Number(previous[id]) === next[id])
      ) {
        return current;
      }
      return next;
    });
  }, [alerts, setAlertCreatedAt]);

  useEffect(() => {
    const activeAlertIds = new Set(alerts.map((alert) => alert.id));
    setRead((current) => {
      const activeReadAlerts = current.filter((id) => activeAlertIds.has(id));
      return activeReadAlerts.length === current.length
        ? current
        : activeReadAlerts;
    });
  }, [alerts, setRead]);

  useEffect(() => {
    const onHash = () => setPage(readHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  useEffect(() => {
    return () => clearTimeout(toastTimer.current);
  }, []);

  const go = useCallback((target, muni = "") => {
    setMuniFilter(muni);
    if (window.location.hash.replace("#", "") === target) setPage(target);
    else window.location.hash = target;
  }, []);

  const notify = useCallback((message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3000);
  }, []);

  useEffect(() => {
    const urgentAlerts = alerts.filter(
      (alert) => alert.severity === "critical" || alert.severity === "warning",
    );
    const currentIds = new Set(urgentAlerts.map((alert) => alert.id));
    if (!hasAlertBaseline.current) {
      hasAlertBaseline.current = true;
      previousUrgentAlertIds.current = currentIds;
      return;
    }

    const newAlerts = urgentAlerts.filter(
      (alert) => !previousUrgentAlertIds.current.has(alert.id),
    );
    previousUrgentAlertIds.current = currentIds;
    if (newAlerts.length === 0) return;

    const alert =
      newAlerts.find((item) => item.severity === "critical") || newAlerts[0];
    const label = alert.severity === "critical" ? "Critical" : "Warning";
    notify(
      `${label}: ${alert.title} — ${alert.projectName} (${fmtDateTime(alert.createdAt)})`,
    );
  }, [alerts, notify]);

  useEffect(() => {
    let cancelled = false;

    async function syncProjects() {
      try {
        const remoteProjects = await fetchProjects();
        if (cancelled) return;

        let cachedProjects = makeSeedProjects();
        try {
          const stored = JSON.parse(
            window.localStorage.getItem("dict.projects") || "null",
          );
          if (Array.isArray(stored)) cachedProjects = stored;
        } catch (error) {
          console.warn(
            "Could not read cached projects for Supabase sync:",
            error,
          );
        }

        const remoteIds = new Set(
          remoteProjects.map((project) => String(project.id)),
        );
        const projectsNeedingSync = cachedProjects.filter(
          (project) =>
            !remoteIds.has(String(project.id)) || project.syncPending,
        );
        const syncedLocalProjects = await Promise.all(
          projectsNeedingSync.map((project) => upsertProject(project)),
        );
        if (!cancelled) {
          const syncedIds = new Set(
            syncedLocalProjects.map((project) => String(project.id)),
          );
          setProjects([
            ...remoteProjects.filter(
              (project) => !syncedIds.has(String(project.id)),
            ),
            ...syncedLocalProjects,
          ]);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Project sync with Supabase failed:", error);
          notify(`Supabase project sync failed: ${error.message}`);
        }
      }
    }

    syncProjects();
    return () => {
      cancelled = true;
    };
  }, [setProjects, notify]);

  useEffect(() => {
    let cancelled = false;

    async function syncUsers() {
      try {
        const remoteUsers = await fetchAppUsers();
        if (cancelled) return;

        let cachedUsers = [];
        try {
          const stored = JSON.parse(
            window.localStorage.getItem("dict.users") || "[]",
          );
          if (Array.isArray(stored)) cachedUsers = stored;
        } catch (error) {
          console.warn("Could not read cached users for Supabase sync:", error);
        }
        const pendingUsers = cachedUsers.filter((user) => user.syncPending);
        const syncedPendingUsers = await Promise.all(
          pendingUsers.map((user) => upsertAppUser(user)),
        );
        if (cancelled) return;

        setUsers((currentUsers) => {
          const localById = new Map(
            [...currentUsers, ...syncedPendingUsers].map((user) => [
              String(user.id),
              user,
            ]),
          );
          const synchronizedById = new Map(
            remoteUsers.map((user) => [
              String(user.id),
              {
                ...localById.get(String(user.id)),
                ...user,
                password: localById.get(String(user.id))?.password || "",
                syncPending: false,
              },
            ]),
          );
          for (const user of syncedPendingUsers) {
            synchronizedById.set(String(user.id), {
              ...user,
              syncPending: false,
            });
          }
          const localOnlyUsers = currentUsers.filter(
            (user) => !synchronizedById.has(String(user.id)),
          );
          return [...synchronizedById.values(), ...localOnlyUsers];
        });
      } catch (error) {
        if (!cancelled) {
          console.error("User sync with Supabase failed:", error);
          notify(`Supabase user sync failed: ${error.message}`);
        }
      }
    }

    syncUsers();
    return () => {
      cancelled = true;
    };
  }, [setUsers, notify]);

  useEffect(() => {
    if (page !== "map") return undefined;

    let cancelled = false;
    fetchMapRecords()
      .then((records) => {
        if (cancelled) return;
        setInfrastructure(records.infrastructure);
        setActivities(records.activities);
        if (records.errors.length) {
          const message = `Supabase map data sync failed: ${records.errors.join("; ")}`;
          console.error(message);
          notify(message);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          console.error("Map data sync with Supabase failed:", error);
          notify(`Supabase map data sync failed: ${error.message}`);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [page, notify]);

  const handleRegisterUser = useCallback(
    (newUser) => {
      if (!newUser) return;
      const normalized = {
        ...newUser,
        id: newUser.id || `u-${Date.now()}`,
        role: newUser.role || "User",
        active: newUser.active !== false,
      };
      setUsers((list) => {
        const exists = list.some(
          (u) =>
            u.id === normalized.id ||
            u.username?.toLowerCase() === normalized.username?.toLowerCase() ||
            (normalized.email &&
              u.email?.toLowerCase() === normalized.email.toLowerCase()),
        );
        return exists ? list : [...list, normalized];
      });
    },
    [setUsers],
  );

  const handleLoginSuccess = useCallback(
    (loggedInUser) => {
      if (!loggedInUser) return;

      const matched = (loggedInUser.id &&
        users.find((u) => u.id === loggedInUser.id)) ||
        (loggedInUser.username &&
          users.find(
            (u) =>
              u.username?.toLowerCase() === loggedInUser.username.toLowerCase(),
          )) ||
        (loggedInUser.email &&
          users.find(
            (u) => u.email?.toLowerCase() === loggedInUser.email.toLowerCase(),
          )) || {
          ...loggedInUser,
          id: loggedInUser.id || `u-${Date.now()}`,
          role: loggedInUser.role || "User",
          active: loggedInUser.active !== false,
        };

      setUsers((list) => {
        const exists = list.some((u) => u.id === matched.id);
        return exists ? list : [...list, matched];
      });

      setAuthUser(matched);
      if (matched.id) setUserId(matched.id);
      setPage("dashboard");
      window.location.hash = "dashboard";
      notify(`Welcome${matched.name ? `, ${matched.name}` : ""}`);
    },
    [notify, setAuthUser, setUserId, setUsers, users],
  );

  const handleLogout = useCallback(async () => {
    if (supabase) {
      try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      } catch (signOutFailure) {
        notify(`Could not sign out from Supabase: ${signOutFailure.message}`);
        return;
      }
    }
    setAuthUser(null);
    setPage("dashboard");
    notify("Signed out");
  }, [notify, setAuthUser]);

  const handleSwitchUser = useCallback(
    (nextId) => {
      setUserId(nextId);
      const found = users.find((u) => u.id === nextId);
      if (found) setAuthUser(found);
    },
    [setAuthUser, setUserId, users],
  );

  const saveProject = async (data, options = {}) => {
    const next =
      projects.reduce(
        (max, project) =>
          Math.max(
            max,
            Number(String(project.id || "").replace(/\D/g, "")) || 0,
          ),
        0,
      ) + 1;
    const savedProject = options.isNew
      ? {
          ...data,
          id: data.id || `P-${String(next).padStart(3, "0")}`,
          syncPending: true,
        }
      : { ...data, syncPending: true };
    setProjects((list) =>
      options.isNew
        ? [...list, savedProject]
        : list.map((project) =>
            project.id === savedProject.id ? savedProject : project,
          ),
    );
    try {
      const syncedProject = await upsertProject(savedProject);
      setProjects((list) =>
        list.map((project) =>
          project.id === syncedProject.id ? syncedProject : project,
        ),
      );
      return true;
    } catch (error) {
      console.error("Supabase project save failed:", error);
      notify(`Project saved locally only: ${error.message}`);
      return false;
    }
  };

  const deleteProject = async (id) => {
    const deletedProject = projects.find(
      (project) => String(project.id) === String(id),
    );
    setProjects((list) => list.filter((p) => p.id !== id));
    try {
      await removeProjectFromSupabase(id);
      notify("Project deleted from Supabase");
    } catch (error) {
      console.error("Supabase project delete failed:", error);
      if (deletedProject) setProjects((list) => [...list, deletedProject]);
      notify(`Could not delete project from Supabase: ${error.message}`);
    }
  };

  const saveUser = async (data) => {
    const savedUser = {
      ...data,
      id: data.id || `u-${Date.now()}`,
      username: data.username.trim(),
      name: data.name.trim(),
      email: data.email.trim(),
      role: data.role || "user",
      office: data.office?.trim() || "",
      active: data.active !== false,
      syncPending: true,
    };

    setUsers((list) => {
      const exists = list.some(
        (user) => String(user.id) === String(savedUser.id),
      );
      return exists
        ? list.map((user) =>
            String(user.id) === String(savedUser.id)
              ? { ...user, ...savedUser }
              : user,
          )
        : [...list, savedUser];
    });

    try {
      const syncedUser = await upsertAppUser(savedUser);
      setUsers((list) =>
        list.map((user) =>
          String(user.id) === String(syncedUser.id)
            ? { ...user, ...syncedUser, syncPending: false }
            : user,
        ),
      );
      notify("User saved to Supabase");
    } catch (error) {
      console.error("Supabase user save failed:", error);
      notify(`Could not save user to Supabase: ${error.message}`);
    }
  };

  const deleteUser = async (id) => {
    const deletedUser = users.find((user) => String(user.id) === String(id));
    setUsers((list) => list.filter((u) => u.id !== id));
    try {
      await removeAppUser(id);
      notify("User deleted from Supabase");
    } catch (error) {
      console.error("Supabase user delete failed:", error);
      if (deletedUser) setUsers((list) => [...list, deletedUser]);
      notify(`Could not delete user from Supabase: ${error.message}`);
    }
  };

  const resetData = () => {
    setProjects(makeSeedProjects());
    setUsers(makeSeedUsers());
    setUserId("u-1");
    setAuthUser(null);
    setRead([]);
    notify("Sample data restored");
  };

  const toggleRead = (id) =>
    setRead((r) => (r.includes(id) ? r.filter((x) => x !== id) : [...r, id]));
  const readAll = () => setRead(alerts.map((a) => a.id));

  const pickMuni = (id) => {
    setSelectedMuni(id);
    go("map");
  };

  if (!authUser) {
    return (
      <>
        <Login
          users={users}
          onLogin={handleLoginSuccess}
          onSuccess={handleLoginSuccess}
          onLogout={handleLogout}
          onRegister={handleRegisterUser}
          onNotify={notify}
        />
        <div className="toast-region" aria-live="polite">
          {toast && <div className="toast">{toast}</div>}
        </div>
      </>
    );
  }

  const role = me?.role;
  const navItems = NAV.filter((n) => !n.perm || (role && can(role, n.perm)));
  const view =
    page === "users" && (!role || !can(role, "users")) ? "dashboard" : page;

  let content;
  switch (view) {
    case "projects":
      content = (
        <Projects
          key={muniFilter}
          projects={projects}
          me={me}
          initialMuni={muniFilter}
          onSave={saveProject}
          onDelete={deleteProject}
        />
      );
      break;
    case "map":
      content = (
        <MapView
          projects={projects}
          infrastructure={infrastructure}
          activities={activities}
          alerts={alerts}
          selectedId={selectedMuni}
          onSelect={setSelectedMuni}
          onOpenProjects={(id) => go("projects", id)}
        />
      );
      break;
    case "reports":
      content = (
        <Reports
          projects={projects}
          alerts={alerts}
          me={me}
          onExported={() => notify("Report exported")}
        />
      );
      break;
    case "notifications":
      content = (
        <Notifications
          alerts={alerts}
          read={read}
          onToggle={toggleRead}
          onReadAll={readAll}
          onOpenProject={() => go("projects")}
        />
      );
      break;
    case "users":
      content = (
        <Users
          users={users}
          me={me}
          onSave={saveUser}
          onDelete={deleteUser}
          onReset={resetData}
        />
      );
      break;
    default:
      content = (
        <Dashboard
          projects={projects}
          alerts={alerts}
          go={go}
          onPickMuni={pickMuni}
        />
      );
  }

  return (
    <div className="shell">
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Skip to content
      </a>

      <Sidebar
        items={navItems}
        page={view}
        onNavigate={(id) => go(id)}
        onLogout={handleLogout}
      />

      <div className="shell__main">
        <Topbar
          me={me}
          users={users}
          onSwitch={handleSwitchUser}
          unread={unread}
          onBell={() => go("notifications")}
        />
        <main id="main" tabIndex={-1} className="content">
          {content}
        </main>
      </div>

      <div className="toast-region" aria-live="polite">
        {toast && <div className="toast">{toast}</div>}
      </div>
    </div>
  );
}
