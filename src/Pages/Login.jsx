// DEC 7
 
import { useState, useCallback } from "react";
import dictLogo from "../assets/dictlogo.png";
import "./Login.css";
 
const DEFAULT_USERS = [
  {
    username: "admin123",
    password: "admin123",
    name: "Admin",
    role: "Administrator",
    active: true,
  },
];
 
export const AUTH_STORAGE_KEY = "dict_cavite_user";
 
export function performLogout({
  storageKey = AUTH_STORAGE_KEY,
  onClearUser,
  onNotify,
  onAfterLogout,
} = {}) {
  try {
    localStorage.removeItem(storageKey);
    sessionStorage.removeItem(storageKey);
  } catch {

  }
 
  if (typeof onClearUser === "function") onClearUser(null);
  if (typeof onNotify === "function") onNotify("You have been signed out.");
  if (typeof onAfterLogout === "function") onAfterLogout();
}
 
export default function Login({
  users = [],
  onLogin,
  onSuccess,
  onLogout,
  onRegister,
  onNotify,
}) {
  const [isSignUp, setIsSignUp] = useState(false);
 
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
 
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
 
  const allUsers = [...users, ...registeredUsers, ...DEFAULT_USERS];
 
  const notify = useCallback(
    (msg) => {
      if (onNotify) onNotify(msg);
    },
    [onNotify]
  );
 
  const resetFormState = useCallback(() => {
    setIsSignUp(false);
    setUsername("");
    setPassword("");
    setFullName("");
    setEmail("");
    setConfirmPassword("");
    setShowPassword(false);
    setError("");
    setInfoMessage("");
  }, []);
 
  const handleLogoutProcess = useCallback(() => {
    performLogout({
      onClearUser: onLogout,
      onNotify: notify,
      onAfterLogout: resetFormState,
    });
  }, [onLogout, notify, resetFormState]);
 
  const completeLogin = (matchedUser) => {
    const normalizedUser = {
      ...matchedUser,
      role: matchedUser.role || "User",
    };
 
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(normalizedUser));
    } catch {

    }
 
    if (onLogin) onLogin(normalizedUser);
    else if (onSuccess) onSuccess(normalizedUser);
 
    notify(`Welcome, ${normalizedUser.name || normalizedUser.username}`);
  };
 
  const switchMode = (nextIsSignUp) => {
    setIsSignUp(nextIsSignUp);
    setError("");
    setInfoMessage("");
    setPassword("");
    setConfirmPassword("");
  };
 
  const handleSignIn = (e) => {
    e.preventDefault();
    setError("");
    setInfoMessage("");
 
    const cleanIdentifier = username.trim().toLowerCase();
 
    const matched = allUsers.find(
      (u) =>
        u.active !== false &&
        (u.username?.toLowerCase() === cleanIdentifier ||
          u.email?.toLowerCase() === cleanIdentifier ||
          u.name?.toLowerCase() === cleanIdentifier) &&
        u.password === password
    );
 
    if (matched) {
      completeLogin(matched);
    } else {
      setError("Invalid username or password.");
      notify("Invalid username or password");
    }
  };
 
  const handleSignUp = (e) => {
    e.preventDefault();
    setError("");
    setInfoMessage("");
 
    const cleanUsername = username.trim();
    const cleanEmail = email.trim();
    const cleanName = fullName.trim();
 
    if (!cleanUsername || !password) {
      setError("Please enter a username and password.");
      return;
    }
 
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
 
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      notify("Passwords do not match");
      return;
    }
 
    const duplicate = allUsers.some(
      (u) =>
        u.username?.toLowerCase() === cleanUsername.toLowerCase() ||
        (cleanEmail && u.email?.toLowerCase() === cleanEmail.toLowerCase())
    );
 
    if (duplicate) {
      setError("That username or email is already taken.");
      notify("Account already exists");
      return;
    }
 
    const newUser = {
      id: Date.now(),
      username: cleanUsername,
      name: cleanName || cleanUsername,
      email: cleanEmail,
      role: "User",
      password,
      active: true,
    };
 
    setRegisteredUsers((prev) => [...prev, newUser]);
    if (onRegister) onRegister(newUser);
 
    setInfoMessage("Account created. Signing you in...");
    notify(`Account created for ${newUser.username}`);
    completeLogin(newUser);
  };
 
  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-brand">
          <div className="dict-logo">
            <img src={dictLogo} alt="DICT Logo" />
          </div>
 
          <h1>DICT Cavite</h1>
          <p>Monitoring System</p>
          <span>
            Department of Information and Communications Technology
          </span>
        </div>
 
        <div className="login-card">
          <div className="login-heading">
            <h2>{isSignUp ? "Create Account" : "Welcome Back!"}</h2>
            <p>
              {isSignUp
                ? "Register to access the monitoring system."
                : "Sign in to access the monitoring system."}
            </p>
          </div>
 
          <form onSubmit={isSignUp ? handleSignUp : handleSignIn}>
            {isSignUp && (
              <div className="form-group">
                <label htmlFor="auth-fullname">Full Name</label>
                <input
                  id="auth-fullname"
                  type="text"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoComplete="name"
                />
              </div>
            )}
 
            <div className="form-group">
              <label htmlFor="auth-username">Username</label>
              <input
                id="auth-username"
                type="text"
                placeholder={
                  isSignUp
                    ? "Choose a username"
                    : "Enter your username or email"
                }
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoComplete="username"
              />
            </div>
 
            {isSignUp && (
              <div className="form-group">
                <label htmlFor="auth-email">Email (Optional)</label>
                <input
                  id="auth-email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
            )}
 
            <div className="form-group">
              <label htmlFor="auth-password">Password</label>
              <div className="password-field">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>
 
            {isSignUp && (
              <div className="form-group">
                <label htmlFor="auth-confirm-password">Confirm Password</label>
                <input
                  id="auth-confirm-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                />
              </div>
            )}
 
            {error && <div className="login-error">{error}</div>}
            {infoMessage && <div className="login-info">{infoMessage}</div>}
 
            <button type="submit" className="login-button">
              {isSignUp ? "Sign Up" : "Sign In"}
            </button>
          </form>
 
          <div className="login-switch">
            {isSignUp ? (
              <p>
                Already have an account?{" "}
                <button
                  type="button"
                  className="switch-link"
                  onClick={() => switchMode(false)}
                >
                  Sign In
                </button>
              </p>
            ) : (
              <p>
                Need an account?{" "}
                <button
                  type="button"
                  className="switch-link"
                  onClick={() => switchMode(true)}
                >
                  Sign Up
                </button>
              </p>
            )}
          </div>
 
          <div className="login-footer">
            <p>Authorized personnel only.</p>
          </div>
        </div>
      </div>
 
      <footer className="page-footer">
        © 2026 Department of Information and Communications Technology - Cavite
      </footer>
    </div>
  );
}