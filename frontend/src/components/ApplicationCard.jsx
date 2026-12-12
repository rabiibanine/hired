import { Archive, ArchiveRestore, BellRing, CalendarClock, CalendarDays, ExternalLink, Pencil } from "lucide-react";
import { Link } from "react-router-dom";
import AddToCalendarLink from "@/components/AddToCalendarLink";
import DeleteApplicationButton from "@/components/DeleteApplicationButton";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate, formatDateTime } from "@/lib/dates";

const LINK_CLASS =
  "inline-flex items-center gap-1.5 rounded-sm font-medium text-coral-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** One application in the dashboard list. The name opens the detail page; edit and delete (after confirmation). */
export default function ApplicationCard({ application, onDelete, onArchive }) {
  const isArchived = Boolean(application.archivedAt);
  const name = `${application.position} at ${application.company}`;

  return (
    <Card className="gap-3 py-5 shadow-sm">
      <CardContent className="flex flex-col gap-3 px-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold break-words">
              <Link
                to={`/applications/${application.id}`}
                className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {application.company}
                <span className="sr-only">: {application.position}, details</span>
              </Link>
            </h2>
            <p className="text-sm break-words text-text-secondary">{application.position}</p>
          </div>
          <StatusBadge status={application.status} />
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4 text-text-subtle" aria-hidden="true" />
            {application.appliedDate ? `Applied ${formatDate(application.appliedDate)}` : "No application date"}
          </span>
          {application.jobUrl && (
            <a
              href={application.jobUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLASS}
            >
              <ExternalLink className="size-4" aria-hidden="true" />
              Job posting
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
        </div>

        {(application.interviewAt || application.followUpDate) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-text-secondary">
            {application.interviewAt && (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarClock className="size-4 text-text-subtle" aria-hidden="true" />
                  Interview {formatDateTime(application.interviewAt)}
                </span>
                <AddToCalendarLink application={application} />
              </>
            )}
            {application.followUpDate && (
              <span className="inline-flex items-center gap-1.5">
                <BellRing className="size-4 text-text-subtle" aria-hidden="true" />
                Follow up {formatDate(application.followUpDate)}
              </span>
            )}
          </div>
        )}

        {application.notes && (
          <p className="line-clamp-2 text-sm whitespace-pre-line text-text-secondary">{application.notes}</p>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <Button
            variant="outline"
            render={<Link to={`/applications/${application.id}/edit`} />}
            nativeButton={false}
            className="h-10 gap-2 rounded-lg px-3"
          >
            <Pencil className="size-5" aria-hidden="true" />
            Edit
            <span className="sr-only">{name}</span>
          </Button>
          <Button
            variant="ghost"
            onClick={() => onArchive(application.id, !isArchived)}
            className="h-10 gap-2 rounded-lg px-3 text-text-secondary"
          >
            {isArchived ? (
              <ArchiveRestore className="size-5" aria-hidden="true" />
            ) : (
              <Archive className="size-5" aria-hidden="true" />
            )}
            {isArchived ? "Restore" : "Archive"}
            <span className="sr-only">{name}</span>
          </Button>
          <DeleteApplicationButton application={application} onDelete={onDelete} />
        </div>
      </CardContent>
    </Card>
  );
}
