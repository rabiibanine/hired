import { Trash2 } from "lucide-react";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

/** Delete button with a confirmation dialog, used on the dashboard cards and on the detail page. */
export default function DeleteApplicationButton({ application, onDelete }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const name = `${application.position} at ${application.company}`;

  async function handleDelete() {
    setDeleting(true);
    try {
      await onDelete(application.id);
    } finally {
      // When the delete worked the caller removes or leaves this page; when it failed the caller shows the error.
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  return (
    <>
      <Button
        variant="ghost"
        onClick={() => setConfirmOpen(true)}
        className="h-10 gap-2 rounded-lg px-3 text-error hover:bg-error-bg hover:text-error"
      >
        <Trash2 className="size-5" aria-hidden="true" />
        Delete
        <span className="sr-only">{name}</span>
      </Button>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-semibold">Delete this application?</AlertDialogTitle>
            <AlertDialogDescription>
              {name} will be removed for good, with its status history. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-10 rounded-lg" disabled={deleting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="h-10 rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
