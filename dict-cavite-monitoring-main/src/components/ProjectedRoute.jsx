import { Navigate, Outlet, useLocation } from "react-router-dom";
import { AUTH_STORAGE_KEY } from "../Pages/Login.jsx";

function getStoredUser() {
  try {
    const raw =
      localStorage.getItem(AUTH_STORAGE_KEY) ||
      sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function normalizeRole(role) {
  const raw = String(role || "")
    .trim()
    .toLowerCase();
  if (raw === "administrator" || raw === "admin") return "admin";
  if (raw === "project officer" || raw === "officer") return "officer";
  if (raw === "field staff" || raw === "user") return "user";
  if (raw === "viewer" || raw === "guest") return "viewer";
  return raw;
}

export default function ProjectedRoute({
  user,
  allowedRoles,
  redirectTo = "/",
  unauthorizedTo = "/dashboard",
  children,
}) {
  const location = useLocation();
  const currentUser = user ?? getStoredUser();

  const isAuthenticated =
    Boolean(currentUser && currentUser.active !== false) ||
    sessionStorage.getItem("isAuthenticated") === "true";

  if (!isAuthenticated) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    const userRole = normalizeRole(currentUser?.role);
    const permitted = allowedRoles.map(normalizeRole).includes(userRole);
    if (!permitted) {
      return <Navigate to={unauthorizedTo} replace />;
    }
  }

  return children ? children : <Outlet />;
}

//DEC 10//
