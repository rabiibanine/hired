import { ChevronDown } from "lucide-react";
import { useId } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * A card whose body opens and closes from its header, so optional tools (the AI boxes) take one line
 * until the user wants them. The header is a real button with aria-expanded for keyboard and screen readers.
 */
export default function CollapsibleCard({ icon: Icon, title, description, open, onToggle, children }) {
  const bodyId = useId();
  return (
    <Card className="gap-0 py-0 shadow-sm">
      <h2>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={bodyId}
          className="flex w-full items-center gap-3 rounded-xl px-5 py-4 text-left hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Icon className="size-5 shrink-0 text-coral" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block font-display text-lg font-semibold">{title}</span>
            <span className="block text-sm text-text-secondary">{description}</span>
          </span>
          <ChevronDown
            className={cn("size-5 shrink-0 text-text-subtle transition-transform", open && "rotate-180")}
            aria-hidden="true"
          />
        </button>
      </h2>
      {open && (
        <div id={bodyId} className="flex flex-col gap-3 px-5 pb-5">
          {children}
        </div>
      )}
    </Card>
  );
}
