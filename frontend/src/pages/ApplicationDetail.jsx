import { Archive, ArchiveRestore, ArrowLeft, BellRing, CalendarCheck, CalendarClock, CalendarDays, CircleAlert, ExternalLink, LoaderCircle, Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AddToCalendarLink from "@/components/AddToCalendarLink";
import DeleteApplicationButton from "@/components/DeleteApplicationButton";
import FollowUpDraft from "@/components/FollowUpDraft";
import StatusBadge from "@/components/StatusBadge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { addDays, daysFromToday, formatDate, formatDateTime, relativeDays, todayIso, utcToLocalDate } from "@/lib/dates";
import { findStatus } from "@/lib/statuses";
import { buildTimeline, interviewAwaitsUpdate } from "@/lib/timeline";
import { cn } from "@/lib/utils";
import {
  archiveApplication,
  changeStatus,
  deleteApplication,
  getApplication,
  restoreApplication,
  updateFields,
} from "@/services/applicationService";
import { listApplicationEvents } from "@/services/eventService";

/** /applications/:id: everything about one application, with its status timeline. */
export default function ApplicationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let ignore = false;
    Promise.all([getApplication(id), listApplicationEvents(id)])
      .then(([app, appEvents]) => {
        if (!ignore) {
          setApplication(app);
          setEvents(appEvents);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setLoadError(err.status === 404 ? "This application does not exist or was deleted." : err.message);
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false);
        }
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  async function handleDelete(appId) {
    setActionError("");
    try {
      await deleteApplication(appId);
      navigate("/", { replace: true });
    } catch (err) {
      setActionError(err.message);
    }
  }

  async function handleArchive() {
    setActionError("");
    try {
      const archive = !application.archivedAt;
      setApplication(archive ? await archiveApplication(application.id) : await restoreApplication(application.id));
    } catch (err) {
      setActionError(err.message);
    }
  }

  const interviewPassed = Boolean(application?.interviewAt) && new Date(application.interviewAt) < new Date();

  // The answers to "How did the interview go?". A status change adds a timeline step, so the history is reloaded.
  async function answerInterview(update) {
    setActionError("");
    try {
      setApplication(await update(application));
      setEvents(await listApplicationEvents(application.id));
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Button
        variant="ghost"
        render={<Link to="/" />}
        nativeButton={false}
        className="h-10 w-fit gap-2 rounded-lg px-3 text-text-secondary"
      >
        <ArrowLeft className="size-5" aria-hidden="true" />
        Back to applications
      </Button>

      {loading && (
        <div className="flex justify-center py-16" role="status">
          <LoaderCircle className="size-6 animate-spin text-text-subtle" aria-hidden="true" />
          <span className="sr-only">Loading application</span>
        </div>
      )}

      {!loading && loadError && (
        <Alert variant="destructive" className="border-error-border bg-error-bg">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
      )}

      {!loading && application && (
        <>
          {application.archivedAt && (
            <p className="flex items-center gap-2 rounded-lg border border-border bg-surface-muted px-4 py-3 text-sm">
              <Archive className="size-4 text-text-subtle" aria-hidden="true" />
              Archived on {formatDate(utcToLocalDate(application.archivedAt))}. Hidden from your list, still counted in
              Insights.
            </p>
          )}
          {interviewAwaitsUpdate(application) && (
            <InterviewCheckIn
              application={application}
              onOffer={() => answerInterview((app) => changeStatus(app, "OFFER"))}
              onRejected={() => answerInterview((app) => changeStatus(app, "REJECTED"))}
              onNoNews={() => answerInterview((app) => updateFields(app, { status: "INTERVIEW", followUpDate: addDays(todayIso(), 7) }))}
            />
          )}
          <Card className="gap-5 py-6 shadow-sm">
            <CardContent className="flex flex-col gap-5 px-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="font-display text-2xl font-bold break-words">{application.company}</h1>
                  <p className="break-words text-text-secondary">{application.position}</p>
                </div>
                <StatusBadge status={application.status} />
              </div>

              <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                <Fact icon={CalendarDays} label="Applied">
                  {application.appliedDate ? formatDate(application.appliedDate) : "Not set"}
                </Fact>
                <Fact icon={ExternalLink} label="Job posting">
                  {application.jobUrl ? (
                    <a
                      href={application.jobUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-sm font-medium break-all text-coral-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      Open posting<span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  ) : (
                    "No link"
                  )}
                </Fact>
                <Fact icon={CalendarClock} label={interviewPassed ? "Last interview" : "Next interview"}>
                  {application.interviewAt ? (
                    <span className="flex flex-col gap-1">
                      {formatDateTime(application.interviewAt)}
                      {!interviewPassed && <AddToCalendarLink application={application} />}
                    </span>
                  ) : (
                    "None planned"
                  )}
                </Fact>
                <Fact icon={BellRing} label="Follow up on">
                  {application.followUpDate ? formatDate(application.followUpDate) : "Not set"}
                </Fact>
              </dl>

              {application.notes && (
                <div className="flex flex-col gap-1">
                  <h2 className="text-sm font-medium text-text-secondary">Notes</h2>
                  <p className="text-sm break-words whitespace-pre-line">{application.notes}</p>
                </div>
              )}

              {actionError && (
                <Alert variant="destructive" className="border-error-border bg-error-bg">
                  <CircleAlert aria-hidden="true" />
                  <AlertDescription>{actionError}</AlertDescription>
                </Alert>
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
                </Button>
                <Button variant="ghost" onClick={handleArchive} className="h-10 gap-2 rounded-lg px-3 text-text-secondary">
                  {application.archivedAt ? (
                    <ArchiveRestore className="size-5" aria-hidden="true" />
                  ) : (
                    <Archive className="size-5" aria-hidden="true" />
                  )}
                  {application.archivedAt ? "Restore" : "Archive"}
                </Button>
                <DeleteApplicationButton application={application} onDelete={handleDelete} />
              </div>
            </CardContent>
          </Card>

          <FollowUpDraft application={application} />

          <Timeline steps={buildTimeline(application, events)} />
        </>
      )}
    </div>
  );
}

function Fact({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-2">
      <Icon className="mt-0.5 size-4 shrink-0 text-text-subtle" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-text-secondary">{label}</dt>
        <dd className="font-medium">{children}</dd>
      </div>
    </div>
  );
}

// Vertical list, oldest at the top. Each step: status icon on a line, its name, the date and how long after the
// previous step it came. The last step is the current status and says how long it has lasted.
function Timeline({ steps }) {
  return (
    <Card className="gap-4 py-6 shadow-sm">
      <CardContent className="flex flex-col gap-4 px-6">
        <h2 className="font-display text-lg font-semibold">Timeline</h2>
        {steps.length === 0 ? (
          <p className="text-sm text-text-secondary">No status history yet.</p>
        ) : (
          <ol className="flex flex-col">
            {steps.map((step, index) => {
              const status = findStatus(step.status);
              const Icon = status.icon;
              const isLast = index === steps.length - 1;
              return (
                <li key={`${step.status}-${index}`} className="relative flex gap-4 pb-6 last:pb-0">
                  {/* The connecting line runs from this icon down to the next one. */}
                  {!isLast && (
                    <span className="absolute top-9 bottom-0 left-[17px] w-0.5 bg-border" aria-hidden="true" />
                  )}
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-full border",
                      status.badgeClass,
                    )}
                    aria-hidden="true"
                  >
                    <Icon className={cn("size-4", status.iconClass)} />
                  </span>
                  <div className="flex min-w-0 flex-col pt-1.5">
                    <p className="font-medium">
                      {status.label}
                      {step.daysAfter !== null && (
                        <span className="font-normal text-text-secondary">
                          {" "}
                          · {step.daysAfter === 0 ? "same day" : `${step.daysAfter} ${step.daysAfter === 1 ? "day" : "days"} later`}
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-text-secondary">
                      {formatDate(step.date)}
                      {isLast && ` · current status, set ${relativeDays(daysFromToday(step.date))}`}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}

// Shown once an interview has passed and the application was not updated since. Each answer saves at once;
// "Next round" opens the form, where the next interview date goes.
function InterviewCheckIn({ application, onOffer, onRejected, onNoNews }) {
  const [saving, setSaving] = useState(false);

  async function run(action) {
    setSaving(true);
    await action();
    setSaving(false);
  }

  return (
    <section aria-labelledby="interview-check-in" className="flex flex-col gap-3 rounded-xl border border-coral-tint-border bg-coral-tint px-5 py-4">
      <div className="flex items-start gap-3">
        <CalendarCheck className="mt-0.5 size-5 shrink-0 text-coral-text" aria-hidden="true" />
        <div>
          <h2 id="interview-check-in" className="font-display font-semibold">
            How did the interview go?
          </h2>
          <p className="text-sm text-text-secondary">
            Your interview was {relativeDays(daysFromToday(application.interviewAt))} (
            {formatDateTime(application.interviewAt)}). Keep this application up to date:
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 sm:pl-8">
        <Button variant="outline" disabled={saving} onClick={() => run(onOffer)} className="h-10 rounded-lg bg-surface">
          Got an offer
        </Button>
        <Button
          variant="outline"
          render={<Link to={`/applications/${application.id}/edit`} />}
          nativeButton={false}
          className="h-10 rounded-lg bg-surface"
        >
          Next round
        </Button>
        <Button variant="outline" disabled={saving} onClick={() => run(onNoNews)} className="h-10 rounded-lg bg-surface">
          No news yet
        </Button>
        <Button variant="outline" disabled={saving} onClick={() => run(onRejected)} className="h-10 rounded-lg bg-surface">
          Rejected
        </Button>
      </div>
      <p className="text-xs text-text-secondary sm:pl-8">"No news yet" sets a follow-up reminder in a week.</p>
    </section>
  );
}
