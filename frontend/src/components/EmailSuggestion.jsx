import { Check, CircleAlert, LoaderCircle, Mail, Sparkles } from "lucide-react";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import CollapsibleCard from "@/components/CollapsibleCard";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, formatDateTime } from "@/lib/dates";
import { findStatus } from "@/lib/statuses";
import { suggestStatus } from "@/services/aiService";

// The suggested values that differ from the form, as form fields (the date-and-time input has no seconds).
function changesFrom(suggestion, form) {
  const changes = {};
  if (suggestion.status && suggestion.status !== form.status) {
    changes.status = suggestion.status;
  }
  const interviewAt = suggestion.interviewAt?.slice(0, 16);
  if (interviewAt && interviewAt !== form.interviewAt) {
    changes.interviewAt = interviewAt;
  }
  if (suggestion.followUpDate && suggestion.followUpDate !== form.followUpDate) {
    changes.followUpDate = suggestion.followUpDate;
  }
  return changes;
}

/**
 * "Update from email" on the edit form: paste an email from the company and get a suggested status,
 * interview time or follow-up date. Apply only changes the form; the user still clicks "Save changes".
 */
export default function EmailSuggestion({ applicationId, form, onApply }) {
  // Closed by default, so the normal form stays the focus of the page.
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [suggestion, setSuggestion] = useState(null);
  const [applied, setApplied] = useState(false);
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);

  async function handleSuggest() {
    setError("");
    setApplied(false);
    setSuggestion(null);
    setWorking(true);
    try {
      setSuggestion(await suggestStatus(applicationId, text));
    } catch (err) {
      setError(err.message);
    } finally {
      setWorking(false);
    }
  }

  function handleApply() {
    onApply(changesFrom(suggestion, form));
    setApplied(true);
    setSuggestion(null);
    setText("");
  }

  const changes = suggestion ? changesFrom(suggestion, form) : {};
  const hasChanges = Object.keys(changes).length > 0;

  return (
    <CollapsibleCard
      icon={Mail}
      title="Update from email"
      description="Suggest a status, interview time or follow-up date from an email."
      open={open}
      onToggle={() => setOpen((current) => !current)}
    >
        {error && (
          <Alert variant="destructive" className="border-error-border bg-error-bg">
            <CircleAlert aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {applied && (
          <Alert className="border-success-text/30 bg-success-bg" role="status">
            <Check className="text-success-text" aria-hidden="true" />
            <AlertDescription className="text-foreground">
              Applied to the form below. Click "Save changes" to keep it.
            </AlertDescription>
          </Alert>
        )}

        {suggestion && (
          <div className="flex flex-col gap-3 rounded-lg border border-coral-tint-border bg-coral-tint p-4" role="status">
            <p className="text-sm">{suggestion.reason}</p>
            {hasChanges ? (
              <ul className="flex flex-col gap-1 text-sm">
                {changes.status && (
                  <li>
                    <span className="text-text-secondary">Status: </span>
                    {findStatus(form.status).label} → <strong>{findStatus(changes.status).label}</strong>
                  </li>
                )}
                {changes.interviewAt && (
                  <li>
                    <span className="text-text-secondary">Next interview: </span>
                    <strong>{formatDateTime(changes.interviewAt)}</strong>
                  </li>
                )}
                {changes.followUpDate && (
                  <li>
                    <span className="text-text-secondary">Follow up on: </span>
                    <strong>{formatDate(changes.followUpDate)}</strong>
                  </li>
                )}
              </ul>
            ) : (
              <p className="text-sm text-text-secondary">No changes to suggest for this application.</p>
            )}
            <div className="flex flex-wrap gap-2">
              {hasChanges && (
                <Button type="button" onClick={handleApply} className="h-10 gap-2 rounded-lg px-4">
                  <Check className="size-5" aria-hidden="true" />
                  Apply
                </Button>
              )}
              <Button type="button" variant="outline" onClick={() => setSuggestion(null)} className="h-10 rounded-lg px-4">
                Dismiss
              </Button>
            </div>
          </div>
        )}

        {!suggestion && (
          <>
            <div className="flex flex-col gap-2">
              <Label htmlFor="emailText">Email</Label>
              <Textarea
                id="emailText"
                rows={4}
                maxLength={20000}
                placeholder="Paste the email text here"
                value={text}
                onChange={(event) => setText(event.target.value)}
                className="min-h-24 rounded-lg"
              />
            </div>
            <div>
              <Button
                type="button"
                variant="outline"
                onClick={handleSuggest}
                disabled={working || text.trim() === ""}
                className="h-10 gap-2 rounded-lg px-4"
              >
                {working ? (
                  <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="size-5" aria-hidden="true" />
                )}
                {working ? "Reading..." : "Suggest changes"}
              </Button>
            </div>
          </>
        )}

        <p className="text-xs text-text-subtle">
          Sent to Google Gemini. Its free tier may use what you send to improve Google products, so remove
          private details first.
        </p>
    </CollapsibleCard>
  );
}
