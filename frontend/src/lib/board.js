import { sortApplications } from "@/lib/sorting";
import { STATUSES } from "@/lib/statuses";

/** One column per status, in pipeline order; each column keeps the dashboard's sort order. */
export function buildColumns(applications, sort) {
  const sorted = sortApplications(applications, sort);
  return STATUSES.map((status) => ({
    ...status,
    applications: sorted.filter((app) => app.status === status.value),
  }));
}
