import { BellRing, CalendarClock, CalendarDays, CalendarPlus, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import StatusBadge from "@/components/StatusBadge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import { formatDate, formatDateTime } from "@/lib/dates";

const LINK_CLASS =
  "inline-flex items-center gap-1.5 rounded-sm font-medium text-coral-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** One application in the dashboard list, with edit and delete (after confirmation). */
export default function ApplicationCard({ application, onDelete }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const name = `${application.position} at ${application.company}`;

  async function handleDelete() {
    setDeleting(true);
    try {
      await onDelete(application.id);
    } finally {
      // When the delete worked this card disappears; when it failed the dashboard shows the error.
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  return (
    <Card className="gap-3 py-5 shadow-sm">
      <CardContent className="flex flex-col gap-3 px-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold break-words">{application.company}</h2>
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
                {/* A plain download link, not a fetch: the browser saves the .ics file and the session
                    cookie goes along, like with any other /api request. */}
                <a href={`/api/applications/${application.id}/interview.ics`} download className={LINK_CLASS}>
                  <CalendarPlus className="size-4" aria-hidden="true" />
                  Add to calendar
                  <span className="sr-only">: interview for {name}</span>
                </a>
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

        <div className="flex justify-end gap-2">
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
            onClick={() => setConfirmOpen(true)}
            className="h-10 gap-2 rounded-lg px-3 text-error hover:bg-error-bg hover:text-error"
          >
            <Trash2 className="size-5" aria-hidden="true" />
            Delete
            <span className="sr-only">{name}</span>
          </Button>
        </div>
      </CardContent>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-semibold">Delete this application?</AlertDialogTitle>
            <AlertDialogDescription>
              {name} will be removed for good. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-10 rounded-lg" disabled={deleting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="h-10 rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
