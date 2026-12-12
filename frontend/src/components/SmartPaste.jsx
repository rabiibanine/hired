import { Check, CircleAlert, ImageDown, LoaderCircle, Mail, Plus, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDate, formatDateTime } from "@/lib/dates";
import { checkImage, readAsBase64 } from "@/lib/images";
import { findStatus } from "@/lib/statuses";
import { changesFrom, toFormValues } from "@/lib/suggestions";
import { cn } from "@/lib/utils";
import { classify } from "@/services/aiService";
import { getApplication, updateFields } from "@/services/applicationService";

// Shorter text is almost never a posting or an email, so pasting a word or a link is left alone.
const MIN_TEXT_LENGTH = 30;
const OTHER_CLOSE_DELAY_MS = 5000;

// Pasting into a field (search, a form, notes) must keep working normally.
function isTypingTarget(element) {
  return element instanceof HTMLElement && (element.closest("input, textarea, select") || element.isContentEditable);
}

/**
 * Smart paste, on every logged-in page: Ctrl+V of text or a screenshot, or dropping an image on the page,
 * sends it to the AI, and a panel above the bottom navigation shows what it found. A job posting opens the
 * create form already filled in; an email about one of the user's applications offers its status change.
 * Nothing is saved until the user clicks a button.
 */
export default function SmartPaste() {
  const navigate = useNavigate();
  // null (closed) | { step: "working" } | { step: "result", result, application } | { step: "error", message }
  const [panel, setPanel] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const working = panel?.step === "working";
  // The listeners are added once; the ref lets them see whether a request is already running.
  const busy = useRef(false);

  useEffect(() => {
    async function run(input) {
      if (busy.current) return;
      busy.current = true;
      setPanel({ step: "working" });
      try {
        const result = await classify(input);
        // For an email, load the matched application to show its name and compare the suggested values.
        const application =
          result.kind === "EMAIL" && result.applicationId ? await getApplication(result.applicationId) : null;
        setPanel({ step: "result", result, application });
      } catch (err) {
        setPanel({ step: "error", message: err.message });
      } finally {
        busy.current = false;
      }
    }

    async function runImage(file) {
      const problem = checkImage(file);
      if (problem) {
        setPanel({ step: "error", message: problem });
        return;
      }
      try {
        await run({ imageBase64: await readAsBase64(file), mimeType: file.type });
      } catch (err) {
        setPanel({ step: "error", message: err.message });
      }
    }

    function handlePaste(event) {
      if (isTypingTarget(event.target)) return;
      const file = [...event.clipboardData.files].find((f) => f.type.startsWith("image/"));
      if (file) {
        event.preventDefault();
        runImage(file);
        return;
      }
      const text = event.clipboardData.getData("text/plain").trim();
      if (text.length >= MIN_TEXT_LENGTH) {
        event.preventDefault();
        run({ text });
      }
    }

    // Only files show the drop overlay: dragging a board card or selected text carries no files.
    function hasFiles(event) {
      return [...event.dataTransfer.types].includes("Files");
    }

    // Every element the pointer crosses fires dragenter and dragleave, so a counter tells when the drag has
    // really left the page (it works the same in Chrome and Firefox, unlike checking relatedTarget).
    let depth = 0;

    function handleDragEnter(event) {
      if (!hasFiles(event)) return;
      depth += 1;
      setDragging(true);
    }

    function handleDragOver(event) {
      // preventDefault allows the drop; without it the browser would open the image in the tab.
      if (hasFiles(event)) event.preventDefault();
    }

    function handleDragLeave(event) {
      if (!hasFiles(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDragging(false);
    }

    function handleDrop(event) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth = 0;
      setDragging(false);
      const file = [...event.dataTransfer.files].find((f) => f.type.startsWith("image/"));
      if (file) {
        runImage(file);
      } else {
        setPanel({ step: "error", message: "Drop an image: a screenshot of a job posting or an email." });
      }
    }

    document.addEventListener("paste", handlePaste);
    window.addEventListener("dragenter", handleDragEnter);
    window.addEventListener("dragover", handleDragOver);
    window.addEventListener("dragleave", handleDragLeave);
    window.addEventListener("drop", handleDrop);
    return () => {
      document.removeEventListener("paste", handlePaste);
      window.removeEventListener("dragenter", handleDragEnter);
      window.removeEventListener("dragover", handleDragOver);
      window.removeEventListener("dragleave", handleDragLeave);
      window.removeEventListener("drop", handleDrop);
    };
  }, []);

  // "Not a posting or an email" needs no action, so it closes by itself.
  const isOther = panel?.step === "result" && panel.result.kind === "OTHER";
  useEffect(() => {
    if (!isOther) return;
    const timer = setTimeout(() => setPanel(null), OTHER_CLOSE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isOther]);

  function createFrom(draft) {
    setPanel(null);
    navigate("/applications/new", { state: { draft } });
  }

  async function applyChanges(application, changes) {
    setSaving(true);
    try {
      await updateFields(application, changes);
      setPanel(null);
      // The detail page shows the saved values and the new step in the timeline.
      navigate(`/applications/${application.id}`);
    } catch (err) {
      setPanel({ step: "error", message: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-6">
          <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-coral bg-surface px-10 py-8 text-center shadow-sm">
            <ImageDown className="size-6 text-coral" aria-hidden="true" />
            <p className="font-display text-lg font-semibold">Drop a screenshot to read it</p>
            <p className="text-sm text-text-secondary">A job posting or an email about one of your applications</p>
          </div>
        </div>
      )}

      {panel && (
        <div className="fixed inset-x-0 bottom-[calc(max(1rem,env(safe-area-inset-bottom))+90px)] z-40 flex justify-center px-4">
          <Card className="w-full max-w-md gap-3 px-5 py-4 shadow-lg shadow-charcoal/20" role="status" aria-live="polite">
            <div className="flex items-start gap-3">
              <PanelBody
                panel={panel}
                saving={saving}
                onCreate={createFrom}
                onApply={applyChanges}
                onOpen={(id) => {
                  setPanel(null);
                  navigate(`/applications/${id}`);
                }}
              />
              {!working && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setPanel(null)}
                  aria-label="Close"
                  className="-mt-1 -mr-2 size-8 shrink-0 rounded-lg"
                >
                  <X className="size-4" aria-hidden="true" />
                </Button>
              )}
            </div>
          </Card>
        </div>
      )}
    </>
  );
}

function PanelBody({ panel, saving, onCreate, onApply, onOpen }) {
  if (panel.step === "working") {
    return (
      <Row icon={LoaderCircle} iconClass="animate-spin text-text-subtle" title="Reading what you pasted..." />
    );
  }
  if (panel.step === "error") {
    return <Row icon={CircleAlert} iconClass="text-error" title="Smart paste did not work" text={panel.message} />;
  }

  const { result, application } = panel;

  if (result.kind === "POSTING") {
    const [first] = result.drafts;
    if (result.drafts.length === 1) {
      return (
        <Row icon={Sparkles} iconClass="text-coral" title="Looks like a job posting" text={draftName(first)}>
          <Button onClick={() => onCreate(first)} className="h-10 w-fit gap-2 rounded-lg px-4">
            <Plus className="size-5" aria-hidden="true" />
            Create application
          </Button>
        </Row>
      );
    }
    return (
      <Row
        icon={Sparkles}
        iconClass="text-coral"
        title={`Found ${result.drafts.length} jobs`}
        text="Pick one to add. The form opens filled in."
      >
        <ul className="flex max-h-56 flex-col gap-1 overflow-y-auto">
          {result.drafts.map((draft, index) => (
            <li key={index}>
              <Button
                variant="outline"
                onClick={() => onCreate(draft)}
                className="h-auto min-h-10 w-full justify-start gap-2 rounded-lg px-3 py-2 text-left whitespace-normal"
              >
                <Plus className="size-4 shrink-0" aria-hidden="true" />
                {draftName(draft)}
              </Button>
            </li>
          ))}
        </ul>
      </Row>
    );
  }

  if (result.kind === "EMAIL") {
    const reason = result.suggestion?.reason;
    if (!application) {
      return (
        <Row
          icon={Mail}
          iconClass="text-text-subtle"
          title="This email does not match any of your applications"
          text={reason ? `${reason} Add the application first, then paste the email again.` : undefined}
        />
      );
    }
    const changes = result.suggestion ? changesFrom(result.suggestion, toFormValues(application)) : {};
    const hasChanges = Object.keys(changes).length > 0;
    return (
      <Row icon={Mail} iconClass="text-coral" title={`Email about ${application.company}`} text={reason}>
        {hasChanges ? (
          <ul className="flex flex-col gap-1 text-sm">
            {changes.status && (
              <li>
                <span className="text-text-secondary">Status: </span>
                {findStatus(application.status).label} → <strong>{findStatus(changes.status).label}</strong>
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
          <p className="text-sm text-text-secondary">Nothing to change for this application.</p>
        )}
        <div className="flex flex-wrap gap-2">
          {hasChanges && (
            <Button onClick={() => onApply(application, changes)} disabled={saving} className="h-10 gap-2 rounded-lg px-4">
              <Check className="size-5" aria-hidden="true" />
              {saving ? "Saving..." : "Apply"}
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpen(application.id)} className="h-10 rounded-lg px-4">
            Open application
          </Button>
        </div>
      </Row>
    );
  }

  return (
    <Row
      icon={Sparkles}
      iconClass="text-text-subtle"
      title="Nothing to do with this"
      text="It does not look like a job posting or an email about one of your applications."
    />
  );
}

function Row({ icon: Icon, iconClass, title, text, children }) {
  return (
    <div className="flex min-w-0 flex-1 gap-3">
      <Icon className={cn("mt-0.5 size-5 shrink-0", iconClass)} aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div>
          <p className="font-semibold">{title}</p>
          {text && <p className="text-sm text-text-secondary">{text}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}

function draftName(draft) {
  if (draft.position && draft.company) return `${draft.position} at ${draft.company}`;
  return draft.position || draft.company;
}
