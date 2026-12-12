import { CalendarPlus } from "lucide-react";

/**
 * Downloads the interview as a .ics file. A plain link, not a fetch: the browser saves the file and
 * the session cookie goes along, like with any other /api request.
 */
export default function AddToCalendarLink({ application }) {
  return (
    <a
      href={`/api/applications/${application.id}/interview.ics`}
      download
      className="inline-flex items-center gap-1.5 rounded-sm font-medium text-coral-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <CalendarPlus className="size-4" aria-hidden="true" />
      Add to calendar
      <span className="sr-only">
        : interview for {application.position} at {application.company}
      </span>
    </a>
  );
}
