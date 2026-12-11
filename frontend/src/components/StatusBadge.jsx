import { Badge } from "@/components/ui/badge";
import { findStatus } from "@/lib/statuses";
import { cn } from "@/lib/utils";

/** Status shown as icon + label + color, never color alone (BRAND.md section 3.5). */
export default function StatusBadge({ status }) {
  const config = findStatus(status);
  if (!config) {
    return null;
  }
  const Icon = config.icon;

  return (
    <Badge variant="outline" className={cn("h-6 px-2 font-accent font-medium", config.badgeClass)}>
      <Icon className={config.iconClass} aria-hidden="true" />
      {config.label}
    </Badge>
  );
}
