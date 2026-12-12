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

// Archive and restore have their own paths (docs/API.md): PUT replaces every field and does not touch archiving.
export function archiveApplication(id) {
  return apiRequest(`/applications/${encodeURIComponent(id)}/archive`, { method: "POST" });
}

export function restoreApplication(id) {
  return apiRequest(`/applications/${encodeURIComponent(id)}/archive`, { method: "DELETE" });
}

// Used by the board: PUT replaces every field, so the other writable fields are sent back as they are.
export function changeStatus(application, status) {
  return updateApplication(application.id, {
    company: application.company,
    position: application.position,
    jobUrl: application.jobUrl ?? "",
    status,
    appliedDate: application.appliedDate ?? "",
    interviewAt: application.interviewAt ? application.interviewAt.slice(0, 16) : "",
    followUpDate: application.followUpDate ?? "",
    notes: application.notes ?? "",
  });
}
