import { apiRequest } from "@/services/api";

// Paths and bodies follow docs/API.md. The backend only ever returns the logged-in user's applications.

export function listApplications() {
  return apiRequest("/applications");
}

export function getApplication(id) {
  return apiRequest(`/applications/${encodeURIComponent(id)}`);
}

export function createApplication(application) {
  return apiRequest("/applications", { method: "POST", body: application });
}

// PUT is a full replacement: send every field, not only the changed ones.
export function updateApplication(id, application) {
  return apiRequest(`/applications/${encodeURIComponent(id)}`, { method: "PUT", body: application });
}

export function deleteApplication(id) {
  return apiRequest(`/applications/${encodeURIComponent(id)}`, { method: "DELETE" });
}
