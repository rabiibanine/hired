import { useEffect, useState } from "react";
import { AuthContext } from "@/hooks/useAuth";
import { setUnauthorizedHandler } from "@/services/api";
import * as authService from "@/services/authService";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // True until we know whether a session already exists, so pages do not flash the login form.
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // A 401 anywhere means the session is gone. Clearing the user is enough:
    // ProtectedRoute then redirects to /login.
    setUnauthorizedHandler(() => setUser(null));

    authService
      .getCurrentUser()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    setUser(await authService.login(email, password));
  }

  async function register(email, password, fullName) {
    setUser(await authService.register(email, password, fullName));
  }

  async function logout() {
    try {
      await authService.logout();
    } catch {
      // Ignored: the session may already be gone, and the user asked to leave either way.
    }
    setUser(null);
  }

  // Throws (wrong password, network) without logging out, so the page can show the message.
  async function deleteAccount(password) {
    await authService.deleteAccount(password);
    setUser(null);
  }

  // The backend answers with the updated user, so every page sees the new setting at once.
  async function updateSharing(shareApplications) {
    setUser(await authService.updateSharing(shareApplications));
  }

  // Reloads the user after a change made through another service (the calendar link).
  async function refreshUser() {
    setUser(await authService.getCurrentUser());
  }

  async function updateJobInterests(jobInterests) {
    setUser(await authService.updateJobInterests(jobInterests));
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, deleteAccount, updateSharing, updateJobInterests, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}
