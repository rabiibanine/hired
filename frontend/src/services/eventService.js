import { apiRequest } from "@/services/api";

// Status history, see docs/API.md. Read-only: the backend records events when applications change.

export function listEvents() {
  return apiRequest("/events");
}

export function listApplicationEvents(applicationId) {
  return apiRequest(`/events?applicationId=${encodeURIComponent(applicationId)}`);
}
