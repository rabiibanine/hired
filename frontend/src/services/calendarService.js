import { apiRequest } from "@/services/api";

// Calendar subscription (docs/API.md). The returned URL contains the secret and is only shown once.
export function createCalendarLink() {
  return apiRequest("/calendar/link", { method: "POST" });
}

export function removeCalendarLink() {
  return apiRequest("/calendar/link", { method: "DELETE" });
}
