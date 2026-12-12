import { STATUSES } from "@/lib/statuses";

// Sort options for the dashboard. "value" is what goes in the URL (?sort=company).
export const SORTS = [
  { value: "applied", label: "Applied date" },
  { value: "updated", label: "Last status change" },
  { value: "company", label: "Company (A to Z)" },
  { value: "status", label: "Status" },
];

export const DEFAULT_SORT = "applied";

// Newest applied date first; applications without a date go last. Then newest added first.
function byAppliedDate(a, b) {
  if (a.appliedDate !== b.appliedDate) {
    if (!a.appliedDate) return 1;
    if (!b.appliedDate) return -1;
    return b.appliedDate.localeCompare(a.appliedDate);
  }
  return b.createdAt.localeCompare(a.createdAt);
}

const COMPARE = {
  applied: byAppliedDate,
  // Most recent status change first (ISO timestamps sort correctly as text).
  updated: (a, b) => (b.statusChangedAt ?? b.updatedAt).localeCompare(a.statusChangedAt ?? a.updatedAt),
  // "base" sensitivity: "acme" and "Acme" sort together, accents are ignored.
  company: (a, b) => a.company.localeCompare(b.company, "en", { sensitivity: "base" }) || byAppliedDate(a, b),
  // Pipeline order (Applied, Interview, Offer, Rejected), then by applied date.
  status: (a, b) =>
    STATUSES.findIndex((s) => s.value === a.status) - STATUSES.findIndex((s) => s.value === b.status) ||
    byAppliedDate(a, b),
};

/** Returns a sorted copy; an unknown sort value falls back to the default. */
export function sortApplications(applications, sort) {
  return [...applications].sort(COMPARE[sort] ?? COMPARE[DEFAULT_SORT]);
}
