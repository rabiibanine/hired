import { Check, CircleAlert, Copy, LoaderCircle, Mail, MailOpen, RefreshCw, Sparkles } from "lucide-react";
import { useState } from "react";
import AiNotice from "@/components/AiNotice";
import CollapsibleCard from "@/components/CollapsibleCard";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { draftFollowUp } from "@/services/aiService";

/**
 * "Follow-up email" on the detail page: the AI writes a short email that fits the application's status
 * (checking in, after an interview, about an offer, asking for feedback). The user edits it, then copies it
 * or opens it in their email app. Nothing is sent from Hired.
 */
export default function FollowUpDraft({ application }) {
  // Closed by default, like the other AI tools.
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(null); // { subject, body }, editable
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleWrite() {
    setError("");
    setCopied(false);
    setWorking(true);
    try {
      setDraft(await draftFollowUp(application.id));
    } catch (err) {
      setError(err.message);
    } finally {
      setWorking(false);
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(`Subject: ${draft.subject}\n\n${draft.body}`);
      setCopied(true);
    } catch {
      setError("Could not copy. Select the text and copy it yourself.");
    }
  }

  // No recipient: Hired does not know the recruiter's address, so the user fills it in their email app.
  const mailto = draft
    ? `mailto:?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`
    : "";

  return (
    <CollapsibleCard
      icon={Mail}
      title="Follow-up email"
      description="Let AI write a short follow-up for this application."
      open={open}
      onToggle={() => setOpen((current) => !current)}
    >
      {error && (
        <Alert variant="destructive" className="border-error-border bg-error-bg">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {draft && (
        <>
          <div className="flex flex-col gap-2">
            <Label htmlFor="followUpSubject">Subject</Label>
            <Input
              id="followUpSubject"
              value={draft.subject}
              onChange={(event) => setDraft({ ...draft, subject: event.target.value })}
              className="h-10 rounded-lg"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="followUpBody">Email</Label>
            <Textarea
              id="followUpBody"
              rows={10}
              value={draft.body}
              onChange={(event) => setDraft({ ...draft, body: event.target.value })}
              className="rounded-lg"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={handleCopy} className="h-10 gap-2 rounded-lg px-4">
              {copied ? <Check className="size-5" aria-hidden="true" /> : <Copy className="size-5" aria-hidden="true" />}
              {copied ? "Copied" : "Copy"}
            </Button>
            <Button
              variant="outline"
              render={<a href={mailto} />}
              nativeButton={false}
              className="h-10 gap-2 rounded-lg px-4"
            >
              <MailOpen className="size-5" aria-hidden="true" />
              Open in email app
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={handleWrite}
              disabled={working}
              className="h-10 gap-2 rounded-lg px-3 text-text-secondary"
            >
              {working ? (
                <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="size-5" aria-hidden="true" />
              )}
              {working ? "Writing..." : "Write another"}
            </Button>
          </div>
        </>
      )}

      {!draft && (
        <div>
          <Button type="button" variant="outline" onClick={handleWrite} disabled={working} className="h-10 gap-2 rounded-lg px-4">
            {working ? (
              <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="size-5" aria-hidden="true" />
            )}
            {working ? "Writing..." : "Write a draft"}
          </Button>
        </div>
      )}

      <AiNotice>. It gets this application's details and notes, and your name.</AiNotice>
    </CollapsibleCard>
  );
}
