import { ArrowLeft, CircleAlert, LoaderCircle, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import AiImport from "@/components/AiImport";
import EmailSuggestion from "@/components/EmailSuggestion";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { todayIso } from "@/lib/dates";
import { STATUSES } from "@/lib/statuses";
import { toFormValues } from "@/lib/suggestions";
import { createApplication, getApplication, updateApplication } from "@/services/applicationService";

const EMPTY_FORM = {
  company: "",
  position: "",
  jobUrl: "",
  status: "APPLIED",
  appliedDate: "",
  interviewAt: "",
  followUpDate: "",
  notes: "",
};

/** Create (/applications/new) and edit (/applications/:id/edit) share this page. */
export default function ApplicationForm() {
  const { id } = useParams();
  const isEdit = id !== undefined;
  const navigate = useNavigate();

  const [form, setForm] = useState(isEdit ? EMPTY_FORM : { ...EMPTY_FORM, appliedDate: todayIso() });
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // Labels of the fields the AI import just filled, so the user knows what to check.
  const [aiFilled, setAiFilled] = useState([]);
  // Where the prefilled fields came from, for the notice: "by AI" or "from Discover".
  const [filledBy, setFilledBy] = useState("by AI");

  useEffect(() => {
    if (!isEdit) {
      return;
    }
    let ignore = false;
    getApplication(id)
      .then((app) => {
        if (!ignore) {
          // The API sends null for empty optional fields and seconds in times; the inputs need "" and no seconds.
          setForm(toFormValues(app));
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
  }, [id, isEdit]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  // Only the fields the AI (or Discover) found are replaced; everything else the user typed stays.
  function applyDraft(draft, source = "by AI") {
    const labels = { company: "Company", position: "Position", jobUrl: "Job posting link", appliedDate: "Applied on", notes: "Notes" };
    const filled = Object.keys(labels).filter((field) => draft[field]);
    setForm((current) => {
      const next = { ...current };
      for (const field of filled) {
        next[field] = draft[field];
      }
      return next;
    });
    setAiFilled(filled.map((field) => labels[field]));
    setFilledBy(source);
  }

  // Smart paste and Discover open this page with a draft in the navigation state. It is applied once per navigation
  // (location.key), during render, the way React recommends adjusting state when the input changes.
  const location = useLocation();
  const [draftKey, setDraftKey] = useState(null);
  if (!isEdit && location.state?.draft && location.key !== draftKey) {
    setDraftKey(location.key);
    applyDraft(location.state.draft, location.state.filledBy);
  }

  function applySuggestion(changes) {
    setForm((current) => ({ ...current, ...changes }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      // Empty optional fields are sent as "" and saved as null by the backend.
      // After editing, go back to the application's page; a new application goes to the list.
      if (isEdit) {
        await updateApplication(id, form);
        navigate(`/applications/${id}`);
      } else {
        await createApplication(form);
        navigate("/");
      }
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  const title = isEdit ? "Edit application" : "Add application";
  // Back and Cancel return to where the user came from: the application page when editing.
  const backTo = isEdit ? `/applications/${id}` : "/";

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Button
        variant="ghost"
        render={<Link to={backTo} />}
        nativeButton={false}
        className="h-10 w-fit gap-2 rounded-lg px-3 text-text-secondary"
      >
        <ArrowLeft className="size-5" aria-hidden="true" />
        {isEdit ? "Back to application" : "Back to applications"}
      </Button>

      {!isEdit && <AiImport onDraft={(draft) => applyDraft(draft)} />}
      {isEdit && !loading && !loadError && <EmailSuggestion applicationId={id} form={form} onApply={applySuggestion} />}

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="font-display text-2xl font-bold">
            <h1>{title}</h1>
          </CardTitle>
          <CardDescription>
            {isEdit ? "Update the details of this application." : "Save a job you applied for."} Fields
            marked * are required.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading && (
            <div className="flex justify-center py-12" role="status">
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

          {!loading && !loadError && (
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              {error && (
                <Alert variant="destructive" className="border-error-border bg-error-bg">
                  <CircleAlert aria-hidden="true" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {aiFilled.length > 0 && (
                <Alert className="border-coral-tint-border bg-coral-tint" role="status">
                  <Sparkles className="text-coral-text" aria-hidden="true" />
                  <AlertDescription className="text-foreground">
                    Filled in {filledBy}: {aiFilled.join(", ")}. Check them before saving.
                  </AlertDescription>
                </Alert>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="company">Company *</Label>
                  <Input
                    id="company"
                    name="company"
                    required
                    maxLength={150}
                    value={form.company}
                    onChange={updateField}
                    className="h-10 rounded-lg"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="position">Position *</Label>
                  <Input
                    id="position"
                    name="position"
                    required
                    maxLength={150}
                    value={form.position}
                    onChange={updateField}
                    className="h-10 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="jobUrl">Job posting link</Label>
                <Input
                  id="jobUrl"
                  name="jobUrl"
                  type="url"
                  placeholder="https://"
                  maxLength={500}
                  value={form.jobUrl}
                  onChange={updateField}
                  className="h-10 rounded-lg"
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="status">Status</Label>
                  <NativeSelect
                    id="status"
                    name="status"
                    value={form.status}
                    onChange={updateField}
                    className="w-full [&_select]:h-10 [&_select]:rounded-lg"
                  >
                    {STATUSES.map((status) => (
                      <NativeSelectOption key={status.value} value={status.value}>
                        {status.label}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="appliedDate">Applied on</Label>
                  <Input
                    id="appliedDate"
                    name="appliedDate"
                    type="date"
                    value={form.appliedDate}
                    onChange={updateField}
                    className="h-10 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="interviewAt">Next interview</Label>
                  <Input
                    id="interviewAt"
                    name="interviewAt"
                    type="datetime-local"
                    value={form.interviewAt}
                    onChange={updateField}
                    className="h-10 rounded-lg"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="followUpDate">Follow up on</Label>
                  <Input
                    id="followUpDate"
                    name="followUpDate"
                    type="date"
                    value={form.followUpDate}
                    onChange={updateField}
                    className="h-10 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  name="notes"
                  rows={4}
                  maxLength={5000}
                  value={form.notes}
                  onChange={updateField}
                  className="min-h-24 rounded-lg"
                />
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button
                  variant="outline"
                  render={<Link to={backTo} />}
                  nativeButton={false}
                  className="h-10 rounded-lg px-4"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting} className="h-10 rounded-lg px-4">
                  {submitting ? "Saving..." : isEdit ? "Save changes" : "Add application"}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
