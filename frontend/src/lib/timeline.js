import { daysBetween, utcToLocalDate } from "@/lib/dates";

/**
 * Turns an application's status events into timeline steps: { status, date, daysAfter }.
 * Events are stored in UTC and shown as the user's local date. The first "Applied" step uses the
 * applied date the user typed when it is earlier, because an application is often added to Hired
 * a few days after the user really applied.
 */
export function buildTimeline(application, events) {
  const steps = events.map((event) => ({ status: event.status, date: utcToLocalDate(event.changedAt) }));
  const first = steps[0];
  if (first && first.status === "APPLIED" && application.appliedDate && application.appliedDate < first.date) {
    first.date = application.appliedDate;
  }
  return steps.map((step, index) => ({
    ...step,
    daysAfter: index === 0 ? null : daysBetween(steps[index - 1].date, step.date),
  }));
}

/** Days from applying to the first status other than "Applied", or null when there is no answer yet. */
export function daysToFirstAnswer(application, events) {
  const steps = buildTimeline(application, events);
  const answer = steps.find((step) => step.status !== "APPLIED");
  if (!answer || steps.length === 0) {
    return null;
  }
  const start = application.appliedDate ?? steps[0].date;
  return Math.max(0, daysBetween(start, answer.date));
}
