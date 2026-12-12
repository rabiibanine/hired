/**
 * The values of an AI status suggestion that differ from the current ones, as form fields
 * ("current" uses form values: interviewAt as "YYYY-MM-DDTHH:mm", "" for empty).
 */
export function changesFrom(suggestion, current) {
  const changes = {};
  if (suggestion.status && suggestion.status !== current.status) {
    changes.status = suggestion.status;
  }
  // The date-and-time input has no seconds.
  const interviewAt = suggestion.interviewAt?.slice(0, 16);
  if (interviewAt && interviewAt !== current.interviewAt) {
    changes.interviewAt = interviewAt;
  }
  if (suggestion.followUpDate && suggestion.followUpDate !== current.followUpDate) {
    changes.followUpDate = suggestion.followUpDate;
  }
  return changes;
}

/** An application from the API in the shape of the edit form (what PUT expects). */
export function toFormValues(application) {
  return {
    company: application.company,
    position: application.position,
    jobUrl: application.jobUrl ?? "",
    status: application.status,
    appliedDate: application.appliedDate ?? "",
    interviewAt: application.interviewAt ? application.interviewAt.slice(0, 16) : "",
    followUpDate: application.followUpDate ?? "",
    notes: application.notes ?? "",
  };
}
