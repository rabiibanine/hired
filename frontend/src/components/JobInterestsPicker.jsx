import { Check, Plus, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// Common kinds of jobs, offered as one-tap choices. Anything else can be typed in.
const SUGGESTIONS = [
  "Backend",
  "Frontend",
  "Full stack",
  "Java",
  "JavaScript",
  "Python",
  "Data",
  "DevOps",
  "Mobile",
  "Design",
  "Internship",
  "Junior",
];

// Same limits as the backend (AuthService.cleanInterests), so the user hears about them before saving.
const MAX_INTERESTS = 10;
const MAX_LENGTH = 50;

const sameText = (a, b) => a.toLowerCase() === b.toLowerCase();

/**
 * Chooses the kinds of jobs the user is looking for: tap a suggestion or type your own. Controlled: the parent
 * keeps the list (value) and saves it. Used on the welcome page and in Account settings.
 */
export default function JobInterestsPicker({ value, onChange, id = "jobInterest" }) {
  const [custom, setCustom] = useState("");
  const full = value.length >= MAX_INTERESTS;

  function toggle(interest) {
    if (value.some((item) => sameText(item, interest))) {
      onChange(value.filter((item) => !sameText(item, interest)));
    } else if (!full) {
      onChange([...value, interest]);
    }
  }

  function addCustom(event) {
    event.preventDefault();
    const interest = custom.trim().replaceAll(",", " ").replace(/\s+/g, " ");
    if (interest && !full && !value.some((item) => sameText(item, interest))) {
      onChange([...value, interest]);
    }
    setCustom("");
  }

  const ownInterests = value.filter((item) => !SUGGESTIONS.some((suggestion) => sameText(suggestion, item)));

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-wrap gap-2" aria-label="Suggestions">
        {SUGGESTIONS.map((suggestion) => {
          const selected = value.some((item) => sameText(item, suggestion));
          return (
            <li key={suggestion}>
              <Button
                type="button"
                variant="outline"
                aria-pressed={selected}
                disabled={!selected && full}
                onClick={() => toggle(suggestion)}
                className={cn(
                  "h-9 gap-1.5 rounded-full px-3",
                  selected && "border-charcoal bg-charcoal text-surface hover:bg-charcoal-hover hover:text-surface",
                )}
              >
                {selected && <Check className="size-4" aria-hidden="true" />}
                {suggestion}
              </Button>
            </li>
          );
        })}
        {ownInterests.map((interest) => (
          <li key={interest}>
            <Button
              type="button"
              variant="outline"
              aria-label={`Remove ${interest}`}
              onClick={() => toggle(interest)}
              className="h-9 gap-1.5 rounded-full border-charcoal bg-charcoal px-3 text-surface hover:bg-charcoal-hover hover:text-surface"
            >
              {interest}
              <X className="size-4" aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>

      {/* A div, not a nested form: this picker sits inside other forms. Enter in the field adds the interest. */}
      <div className="flex flex-col gap-2">
        <label htmlFor={id} className="text-sm font-medium">
          Something else?
        </label>
        <div className="flex gap-2">
          <Input
            id={id}
            value={custom}
            maxLength={MAX_LENGTH}
            disabled={full}
            placeholder="For example: Cloud, Cybersecurity, Game development"
            onChange={(event) => setCustom(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && addCustom(event)}
            className="h-10 rounded-lg"
          />
          <Button
            type="button"
            variant="outline"
            onClick={addCustom}
            disabled={full || !custom.trim()}
            className="h-10 gap-2 rounded-lg"
          >
            <Plus className="size-5" aria-hidden="true" />
            Add
          </Button>
        </div>
        <p className="text-sm text-text-secondary">
          {full ? `That's the maximum of ${MAX_INTERESTS}.` : `Pick up to ${MAX_INTERESTS}.`}
        </p>
      </div>
    </div>
  );
}
