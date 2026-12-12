import { apiRequest } from "@/services/api";
import { todayIso } from "@/lib/dates";

// Paths and bodies follow docs/API.md. Both calls only return suggestions; nothing is saved.
// "today" is the user's own date, so the AI can resolve words like "yesterday" or "Monday".

// Pass either { text } or { imageBase64, mimeType }.
export function parsePosting(input) {
  return apiRequest("/ai/parse-posting", { method: "POST", body: { ...input, today: todayIso() } });
}

export function suggestStatus(applicationId, text) {
  return apiRequest("/ai/suggest-status", {
    method: "POST",
    body: { applicationId: Number(applicationId), text, today: todayIso() },
  });
}

// Smart paste: pass either { text } or { imageBase64, mimeType }. The answer says what it is (docs/API.md).
export function classify(input) {
  return apiRequest("/ai/classify", { method: "POST", body: { ...input, today: todayIso() } });
}

export function draftFollowUp(applicationId) {
  return apiRequest("/ai/draft-follow-up", {
    method: "POST",
    body: { applicationId: Number(applicationId), today: todayIso() },
  });
}
