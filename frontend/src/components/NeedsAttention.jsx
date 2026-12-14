import { BellRing, CalendarCheck, CalendarClock, ChevronRight, Hourglass } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { daysFromToday, formatDateTime, relativeDays, utcToLocalDate } from "@/lib/dates";
import { interviewAwaitsUpdate } from "@/lib/timeline";

const UPCOMING_INTERVIEW_DAYS = 7;
const NO_REPLY_DAYS = 14;

// Start of the wait for an answer. Normally the applied date. But when the status was changed back to
// "Applied" later (its last change is not the one made when the application was added), the wait starts then.
function noReplySince(app) {
  const addedOn = utcToLocalDate(app.createdAt);
  const statusOn = app.statusChangedAt ? utcToLocalDate(app.statusChangedAt) : addedOn;
  if (statusOn !== addedOn) {
    return statusOn;
  }
  return app.appliedDate ?? statusOn;
}

// The four kinds of "what should I do now?" items. Rejected applications never need attention.
function findItems(applications) {
  const active = applications.filter((app) => app.status !== "REJECTED");

  // First, because the status is probably out of date: the interview happened and Hired does not know how it went.
  const pastInterviews = active
    .filter((app) => interviewAwaitsUpdate(app))
    .map((app) => ({ app, days: daysFromToday(app.interviewAt) }))
    .sort((a, b) => a.days - b.days)
    .map(({ app, days }) => ({
      app,
      icon: CalendarCheck,
      text: "How did the interview go?",
      detail: `Interview was ${relativeDays(days)}`,
    }));

  const interviews = active
    .filter((app) => app.interviewAt && !interviewAwaitsUpdate(app))
    .map((app) => ({ app, days: daysFromToday(app.interviewAt) }))
    .filter((item) => item.days >= 0 && item.days <= UPCOMING_INTERVIEW_DAYS)
    .sort((a, b) => a.app.interviewAt.localeCompare(b.app.interviewAt))
    .map(({ app, days }) => ({
      app,
      icon: CalendarClock,
      text: `Interview ${relativeDays(days)}`,
      detail: formatDateTime(app.interviewAt),
    }));

  const followUps = active
    .filter((app) => app.followUpDate)
    .map((app) => ({ app, days: daysFromToday(app.followUpDate) }))
    .filter((item) => item.days <= 0)
    .sort((a, b) => a.days - b.days)
    .map(({ app, days }) => ({
      app,
      icon: BellRing,
      text: days === 0 ? "Follow up today" : `Follow-up was due ${relativeDays(days)}`,
    }));

  // Still waiting for an answer after two weeks, and no follow-up planned yet.
  const noReply = active
    .filter((app) => app.status === "APPLIED" && !app.followUpDate)
    .map((app) => ({ app, days: daysFromToday(noReplySince(app)) }))
    .filter((item) => item.days <= -NO_REPLY_DAYS)
    .sort((a, b) => a.days - b.days)
    .map(({ app, days }) => ({
      app,
      icon: Hourglass,
      text: `No reply since ${relativeDays(days)}`,
    }));

  return [...pastInterviews, ...interviews, ...followUps, ...noReply];
}

/** Interviews waiting for an update, upcoming interviews, due follow-ups and applications without a reply. Hidden when there are none. */
export default function NeedsAttention({ applications }) {
  const items = findItems(applications);
  if (items.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="needs-attention-title">
      <Card className="gap-0 py-0 shadow-sm">
        <CardContent className="px-0">
          <div className="flex items-center justify-between gap-4 px-5 pt-4 pb-2">
            <h2 id="needs-attention-title" className="font-display text-lg font-semibold">
              Needs attention
            </h2>
            <Link
              to="/upcoming"
              className="rounded-sm text-sm font-medium text-coral-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              See all upcoming
            </Link>
          </div>
          <ul className="divide-y divide-border">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={`${item.text}-${item.app.id}`}>
                  <Link
                    to={`/applications/${item.app.id}`}
                    className="flex min-h-12 items-center gap-3 px-5 py-3 text-sm hover:bg-surface-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                  >
                    <Icon className="size-5 shrink-0 text-text-subtle" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="font-medium">{item.text}</span>
                      <span className="text-text-secondary">
                        {" · "}
                        {item.app.position} at {item.app.company}
                        {item.detail && ` · ${item.detail}`}
                      </span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-text-subtle" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    </section>
  );
}
