import { apiRequest } from "@/services/api";

// Email sync (docs/API.md): the connected mailbox and the suggestions from its emails. Nothing changes in an
// application until the user applies a suggestion.
export function getInbox() {
  return apiRequest("/inbox");
}

// Reads new emails now instead of waiting for the next automatic check; answers with the updated inbox.
export function checkInbox() {
  return apiRequest("/inbox/check", { method: "POST" });
}

// Answers with the updated application.
export function applyInboxSuggestion(id) {
  return apiRequest(`/inbox/${id}/apply`, { method: "POST" });
}

export function dismissInboxSuggestion(id) {
  return apiRequest(`/inbox/${id}/dismiss`, { method: "POST" });
}

// The connected mailbox: { mailbox, available, testServer }. mailbox is null when none is connected.
export function getMailbox() {
  return apiRequest("/mailbox");
}

// Tests the login on the server, then stores it; answers with the mailbox (never the password).
export function connectMailbox({ host, port, email, password }) {
  return apiRequest("/mailbox", { method: "PUT", body: { host, port, email, password } });
}

export function disconnectMailbox() {
  return apiRequest("/mailbox", { method: "DELETE" });
}
