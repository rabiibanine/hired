import { apiRequest } from "@/services/api";

export function register(email, password, fullName) {
  return apiRequest("/auth/register", { method: "POST", body: { email, password, fullName } });
}

export function login(email, password) {
  return apiRequest("/auth/login", { method: "POST", body: { email, password } });
}

export function logout() {
  return apiRequest("/auth/logout", { method: "POST" });
}

export function getCurrentUser() {
  return apiRequest("/auth/me");
}

export function changePassword(currentPassword, newPassword) {
  return apiRequest("/auth/password", { method: "PUT", body: { currentPassword, newPassword } });
}

export function deleteAccount(password) {
  return apiRequest("/auth/me", { method: "DELETE", body: { password } });
}

export function updateSharing(shareApplications) {
  return apiRequest("/auth/sharing", { method: "PUT", body: { shareApplications } });
}

export function updateJobInterests(jobInterests) {
  return apiRequest("/auth/interests", { method: "PUT", body: { jobInterests } });
}

// Saved on the account: { applicationsView: "BOARD" | "LIST" } and/or { upcomingView: "LIST" | "CALENDAR" }.
export function updatePreferences(changes) {
  return apiRequest("/auth/preferences", { method: "PUT", body: changes });
}
