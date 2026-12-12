import { useState } from "react";
import BoardCard from "@/components/BoardCard";
import { buildColumns } from "@/lib/board";
import { cn } from "@/lib/utils";

/**
 * The dashboard's board view: one column per status. Dropping a card on another column calls
 * onMove(application, status); the dashboard saves the new status with a normal PUT.
 * Uses the browser's own drag and drop (no library); BoardCard's "Move to" menu covers keyboard and touch.
 */
export default function ApplicationBoard({ applications, sort, onMove }) {
  const [draggingId, setDraggingId] = useState(null);
  const [overColumn, setOverColumn] = useState(null);
  const columns = buildColumns(applications, sort);

  function endDrag() {
    setDraggingId(null);
    setOverColumn(null);
  }

  function handleDrop(event, status) {
    event.preventDefault();
    const application = applications.find((app) => app.id === draggingId);
    endDrag();
    if (application && application.status !== status) {
      onMove(application, status);
    }
  }

  return (
    // Phones and tablets scroll the columns sideways, one snap point per column; wide screens show all four.
    <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
      {columns.map((column) => {
        const Icon = column.icon;
        const isTarget = overColumn === column.value && draggingId !== null;
        return (
          <section
            key={column.value}
            aria-labelledby={`column-${column.value}`}
            // preventDefault on dragover is what allows dropping here.
            onDragOver={(event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              if (overColumn !== column.value) setOverColumn(column.value);
            }}
            onDragLeave={(event) => {
              // Leaving for a child element (a card) is not leaving the column.
              if (!event.currentTarget.contains(event.relatedTarget)) setOverColumn(null);
            }}
            onDrop={(event) => handleDrop(event, column.value)}
            className={cn(
              "flex w-[80%] shrink-0 snap-start flex-col gap-2 rounded-lg border border-border bg-surface-muted p-2 sm:w-[45%] lg:w-auto lg:min-w-0",
              isTarget && "border-coral ring-2 ring-coral/40",
            )}
          >
            <h2 id={`column-${column.value}`} className="flex items-center gap-2 px-2 pt-1 text-sm font-semibold">
              <Icon className={cn("size-4", column.iconClass)} aria-hidden="true" />
              {column.label}
              <span className="ml-auto font-accent font-semibold text-text-subtle">{column.applications.length}</span>
            </h2>
            <ul className="flex min-h-24 flex-col gap-2">
              {column.applications.map((application) => (
                <li key={application.id}>
                  <BoardCard
                    application={application}
                    dragging={draggingId === application.id}
                    onDragStart={setDraggingId}
                    onDragEnd={endDrag}
                    onMove={onMove}
                  />
                </li>
              ))}
              {column.applications.length === 0 && (
                <li className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border-strong p-4 text-center text-xs text-text-subtle">
                  Drop an application here
                </li>
              )}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
