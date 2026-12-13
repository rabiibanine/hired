import { Check, CircleAlert, Inbox, LoaderCircle, Mail, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate, formatDateTime } from "@/lib/dates";
import { findStatus } from "@/lib/statuses";
import {
  applyInboxSuggestion,
  checkInbox,
  dismissInboxSuggestion,
  getInbox,
} from "@/services/inboxService";

// The server checks mailboxes about once an hour; asking every minute shows a new suggestion soon after, without a
// reload.
const REFRESH_MS = 60_000;

const HANDLED_LABELS = { APPLIED: "applied", DISMISSED: "dismissed", IGNORED: "nothing to change" };

/**
 * Dashboard card for email sync: suggestions from emails in the user's connected mailbox, each with Apply and
 * Dismiss. With no mailbox connected, a short invitation to connect one. onApplied gets the updated application.
 */
export default function InboxSuggestions({ onApplied }) {
  const [inbox, setInbox] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [checking, setChecking] = useState(false);
  // Set by Check now when the AI did not answer: the email is not lost, it waits for the next check.
  const [aiBusy, setAiBusy] = useState(false);

  useEffect(() => {
    let ignore = false;
    function load() {
      getInbox()
        .then((data) => {
          if (!ignore) setInbox(data);
        })
        // A failed background refresh is not worth a message; the next one may work.
        .catch(() => {});
    }
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      ignore = true;
      clearInterval(timer);
    };
  }, []);

  async function checkNow() {
    setError("");
    setAiBusy(false);
    setChecking(true);
    try {
      const data = await checkInbox();
      setInbox(data);
      setAiBusy(data.aiBusy);
    } catch (err) {
      setError(err.message);
    } finally {
      setChecking(false);
    }
  }

  async function resolve(email, apply) {
    setError("");
    setBusyId(email.id);
    try {
      if (apply) {
        onApplied(await applyInboxSuggestion(email.id));
      } else {
        await dismissInboxSuggestion(email.id);
      }
      setInbox(await getInbox());
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  if (!inbox) {
    return null;
  }
  if (!inbox.connected) {
    return (
      <section aria-labelledby="inbox-title">
        <Card className="gap-0 py-0 shadow-sm">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="flex items-start gap-2">
              <Inbox className="mt-0.5 size-5 shrink-0 text-text-subtle" aria-hidden="true" />
              <p id="inbox-title" className="text-sm text-text-secondary">
                Connect your mailbox and Hired notices recruiter emails for you.
              </p>
            </div>
            <Button variant="outline" render={<Link to="/account#mailbox" />} nativeButton={false} className="h-9 rounded-lg">
              Connect mailbox
            </Button>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section aria-labelledby="inbox-title">
      <Card className="gap-0 py-0 shadow-sm">
        <CardContent className="flex flex-col gap-3 px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="inbox-title" className="flex items-center gap-2 font-display text-lg font-semibold">
              <Inbox className="size-5 text-text-subtle" aria-hidden="true" />
              From your emails
            </h2>
            <Button variant="ghost" onClick={checkNow} disabled={checking} className="h-9 gap-2 rounded-lg">
              {checking ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="size-4" aria-hidden="true" />
              )}
              Check now
            </Button>
          </div>

          {(error || inbox.lastError) && (
            <Alert variant="destructive" className="border-error-border bg-error-bg">
              <CircleAlert aria-hidden="true" />
              <AlertDescription>
                {error || inbox.lastError}{" "}
                {!error && (
                  <Link to="/account#mailbox" className="underline underline-offset-4">
                    Mailbox settings
                  </Link>
                )}
              </AlertDescription>
            </Alert>
          )}

          {aiBusy && (
            <Alert className="border-warning-text/30 bg-warning-bg" role="status">
              <CircleAlert className="text-warning-text" aria-hidden="true" />
              <AlertDescription className="text-foreground">
                A new email is waiting: the AI is busy right now. Nothing is lost. Click Check now again in a minute.
              </AlertDescription>
            </Alert>
          )}

          {inbox.pending.length === 0 ? (
            <p className="text-sm text-text-secondary">
              No new suggestions. When a recruiter writes about one of your applications, the change it means shows up
              here. {inbox.lastCheckedAt && `Last checked ${formatDateTime(inbox.lastCheckedAt)}.`}
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {inbox.pending.map((email) => (
                <PendingEmail
                  key={email.id}
                  email={email}
                  busy={busyId === email.id}
                  onApply={() => resolve(email, true)}
                  onDismiss={() => resolve(email, false)}
                />
              ))}
            </ul>
          )}

          {inbox.recent.length > 0 && (
            <div className="flex flex-col gap-1 border-t border-border pt-3">
              <h3 className="font-accent text-xs font-semibold tracking-wider text-text-secondary uppercase">
                Recently read
              </h3>
              <ul className="flex flex-col gap-0.5 text-sm text-text-secondary">
                {inbox.recent.map((email) => (
                  <li key={email.id} className="truncate">
                    “{email.subject || "(no subject)"}”: {HANDLED_LABELS[email.state]}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

function PendingEmail({ email, busy, onApply, onDismiss }) {
  const { suggestion } = email;
  return (
    <li className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
      <div className="flex items-start gap-2">
        <Mail className="mt-0.5 size-4 shrink-0 text-coral" aria-hidden="true" />
        <div className="min-w-0">
          <p className="truncate font-medium">“{email.subject || "(no subject)"}”</p>
          <Link
            to={`/applications/${email.applicationId}`}
            className="text-sm text-text-secondary underline-offset-4 hover:underline"
          >
            {email.position} at {email.company}
          </Link>
        </div>
      </div>
      <ul className="flex flex-col gap-1 pl-6 text-sm">
        {suggestion.status && (
          <li>
            <span className="text-text-secondary">Status: </span>
            {findStatus(email.currentStatus).label} → <strong>{findStatus(suggestion.status).label}</strong>
          </li>
        )}
        {suggestion.interviewAt && (
          <li>
            <span className="text-text-secondary">Next interview: </span>
            <strong>{formatDateTime(suggestion.interviewAt)}</strong>
          </li>
        )}
        {suggestion.followUpDate && (
          <li>
            <span className="text-text-secondary">Follow up on: </span>
            <strong>{formatDate(suggestion.followUpDate)}</strong>
          </li>
        )}
        {suggestion.reason && <li className="text-text-secondary">{suggestion.reason}</li>}
      </ul>
      <div className="flex flex-wrap gap-2 pl-6">
        <Button onClick={onApply} disabled={busy} className="h-9 gap-2 rounded-lg px-3">
          <Check className="size-4" aria-hidden="true" />
          {busy ? "Saving..." : "Apply"}
        </Button>
        <Button variant="outline" onClick={onDismiss} disabled={busy} className="h-9 rounded-lg px-3">
          Dismiss
        </Button>
      </div>
    </li>
  );
}
