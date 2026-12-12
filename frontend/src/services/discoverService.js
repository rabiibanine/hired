import { apiRequest } from "@/services/api";

// Jobs other users track, ranked for the logged-in user (docs/API.md, GET /api/discover). With a search,
// only the matching jobs, best match first.
export function getDiscoverFeed(query = "") {
  return apiRequest(query ? `/discover?q=${encodeURIComponent(query)}` : "/discover");
}
