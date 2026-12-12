import { CircleAlert, ImagePlus, LoaderCircle, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import CollapsibleCard from "@/components/CollapsibleCard";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { parsePosting } from "@/services/aiService";

// Same limits as the backend (docs/API.md), checked here first for a quicker message.
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

// File -> plain Base64 (without the "data:image/png;base64," prefix that readAsDataURL adds).
function readAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.slice(reader.result.indexOf(",") + 1));
    reader.onerror = () => reject(new Error("Could not read the image."));
    reader.readAsDataURL(file);
  });
}

/**
 * "Import with AI" on the create form: paste a job posting, or paste or choose a screenshot,
 * and the fields the AI finds are handed to onDraft. Nothing is saved until the user submits the form.
 */
export default function AiImport({ onDraft }) {
  // Closed by default, so the normal form stays the focus of the page.
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [image, setImage] = useState(null); // { file, previewUrl }
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const fileInput = useRef(null);

  // Free the preview's object URL when the image changes or the form closes.
  useEffect(() => {
    return () => {
      if (image) {
        URL.revokeObjectURL(image.previewUrl);
      }
    };
  }, [image]);

  function pickImage(file) {
    setError("");
    if (!IMAGE_TYPES.includes(file.type)) {
      setError("Use a PNG, JPEG or WebP image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("The image must be at most 4 MB.");
      return;
    }
    setImage({ file, previewUrl: URL.createObjectURL(file) });
  }

  // Ctrl+V of a screenshot in the text box: use the image instead of pasting nothing.
  function handlePaste(event) {
    const file = [...event.clipboardData.files].find((f) => f.type.startsWith("image/"));
    if (file) {
      event.preventDefault();
      pickImage(file);
    }
  }

  function handleFileChange(event) {
    const file = event.target.files[0];
    if (file) {
      pickImage(file);
    }
    // Reset so choosing the same file again still triggers a change.
    event.target.value = "";
  }

  async function handleImport() {
    setError("");
    setWorking(true);
    try {
      const input = image
        ? { imageBase64: await readAsBase64(image.file), mimeType: image.file.type }
        : { text };
      const draft = await parsePosting(input);
      onDraft(draft);
      setText("");
      setImage(null);
      // Done: fold the box away so the filled form is what the user sees.
      setOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setWorking(false);
    }
  }

  const canImport = !working && (image !== null || text.trim() !== "");

  return (
    <CollapsibleCard
      icon={Sparkles}
      title="Import with AI"
      description="Fill the form from a job posting or a screenshot."
      open={open}
      onToggle={() => setOpen((current) => !current)}
    >
        {error && (
          <Alert variant="destructive" className="border-error-border bg-error-bg">
            <CircleAlert aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {image ? (
          <div className="flex items-center gap-3 rounded-lg border border-border p-2">
            <img src={image.previewUrl} alt="Screenshot to import" className="h-16 w-24 rounded-md object-cover" />
            <span className="min-w-0 flex-1 truncate text-sm text-text-secondary">{image.file.name || "Pasted image"}</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setImage(null)}
              aria-label="Remove screenshot"
              className="size-10 rounded-lg"
            >
              <X className="size-5" aria-hidden="true" />
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <Label htmlFor="aiText">Job posting</Label>
            <Textarea
              id="aiText"
              rows={4}
              maxLength={20000}
              placeholder="Paste the posting text here, or press Ctrl+V with a screenshot copied"
              value={text}
              onChange={(event) => setText(event.target.value)}
              onPaste={handlePaste}
              className="min-h-24 rounded-lg"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={handleImport} disabled={!canImport} variant="outline" className="h-10 gap-2 rounded-lg px-4">
            {working ? (
              <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="size-5" aria-hidden="true" />
            )}
            {working ? "Reading..." : "Fill the form"}
          </Button>
          {!image && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => fileInput.current.click()}
              className="h-10 gap-2 rounded-lg px-3 text-text-secondary"
            >
              <ImagePlus className="size-5" aria-hidden="true" />
              Choose screenshot
            </Button>
          )}
          <input
            ref={fileInput}
            type="file"
            accept={IMAGE_TYPES.join(",")}
            onChange={handleFileChange}
            className="hidden"
            tabIndex={-1}
            aria-hidden="true"
          />
        </div>

        <p className="text-xs text-text-subtle">
          Sent to Google Gemini. Its free tier may use what you send to improve Google products, so do not
          paste private information.
        </p>
    </CollapsibleCard>
  );
}
