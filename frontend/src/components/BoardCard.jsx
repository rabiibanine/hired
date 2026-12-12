import { BellRing, CalendarClock, CalendarDays, EllipsisVertical } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDate, formatDateTime } from "@/lib/dates";
import { STATUSES } from "@/lib/statuses";
import { cn } from "@/lib/utils";

/**
 * One application on the board. It can be dragged to another column; the "Move to" menu does the same
 * for keyboard and touch users, where the browser's drag and drop does not work.
 */
export default function BoardCard({ application, dragging, onDragStart, onDragEnd, onMove }) {
  const name = `${application.position} at ${application.company}`;

  return (
    <Card
      draggable
      onDragStart={(event) => {
        // Firefox only starts a drag when some data is set.
        event.dataTransfer.setData("text/plain", String(application.id));
        event.dataTransfer.effectAllowed = "move";
        onDragStart(application.id);
      }}
      onDragEnd={onDragEnd}
      className={cn(
        "cursor-grab gap-2 px-4 py-3 shadow-sm transition-opacity active:cursor-grabbing",
        dragging && "opacity-40",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-sm font-semibold break-words">
            <Link
              to={`/applications/${application.id}`}
              draggable={false}
              className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {application.company}
              <span className="sr-only">: {application.position}, details</span>
            </Link>
          </h3>
          <p className="text-sm break-words text-text-secondary">{application.position}</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon" className="-mr-2 size-8 shrink-0 rounded-lg" />}
            aria-label={`Move ${name} to another status`}
          >
            <EllipsisVertical className="size-4" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44 rounded-lg">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-xs text-text-secondary">Move to</DropdownMenuLabel>
              {STATUSES.filter((status) => status.value !== application.status).map((status) => {
                const Icon = status.icon;
                return (
                  <DropdownMenuItem
                    key={status.value}
                    onClick={() => onMove(application, status.value)}
                    className="min-h-10 gap-2"
                  >
                    <Icon className={cn("size-4", status.iconClass)} aria-hidden="true" />
                    {status.label}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex flex-col gap-1 text-xs text-text-secondary">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="size-3.5 text-text-subtle" aria-hidden="true" />
          {application.appliedDate ? `Applied ${formatDate(application.appliedDate)}` : "No application date"}
        </span>
        {application.interviewAt && (
          <span className="inline-flex items-center gap-1.5">
            <CalendarClock className="size-3.5 text-text-subtle" aria-hidden="true" />
            Interview {formatDateTime(application.interviewAt)}
          </span>
        )}
        {application.followUpDate && (
          <span className="inline-flex items-center gap-1.5">
            <BellRing className="size-3.5 text-text-subtle" aria-hidden="true" />
            Follow up {formatDate(application.followUpDate)}
          </span>
        )}
      </div>
    </Card>
  );
}
