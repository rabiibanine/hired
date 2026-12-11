import { CalendarClock, CircleCheck, CircleX, Send } from "lucide-react";

// The four statuses in pipeline order, with the badge look from BRAND.md section 3.5.
// "value" must match the backend JobStatus enum.
export const STATUSES = [
  {
    value: "APPLIED",
    label: "Applied",
    icon: Send,
    badgeClass: "border-border-strong bg-surface text-charcoal-hover",
    iconClass: "text-text-subtle",
  },
  {
    value: "INTERVIEW",
    label: "Interview",
    icon: CalendarClock,
    badgeClass: "border-transparent bg-coral-tint text-coral-text",
    iconClass: "text-coral",
  },
  {
    value: "OFFER",
    label: "Offer",
    icon: CircleCheck,
    badgeClass: "border-transparent bg-success-bg text-success-text",
    iconClass: "text-success",
  },
  {
    value: "REJECTED",
    label: "Rejected",
    icon: CircleX,
    badgeClass: "border-transparent bg-surface-muted text-text-secondary",
    iconClass: "text-text-disabled",
  },
];

export function findStatus(value) {
  return STATUSES.find((status) => status.value === value);
}
