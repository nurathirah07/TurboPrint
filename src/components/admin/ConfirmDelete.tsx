"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { deleteStep } from "@/lib/machines";

/**
 * Delete button that asks "Are you sure?" inline before running the action.
 * Steps: idle · asking · deleting (lib/machines.ts, deleteStep), on the page as data-state.
 * Asking puts focus on "Cancel" (the safe choice, so a stray Enter never deletes); Cancel or
 * Escape goes back and returns focus to "Delete".
 */
export function ConfirmDelete({
  action,
  message,
  label = "Delete",
  confirmLabel = "Yes, delete",
  busyLabel = "Deleting…",
}: {
  action: () => Promise<void>;
  message: string;
  /** For other undoable-only-by-hand actions, e.g. "Reset to original" */
  label?: string;
  confirmLabel?: string;
  busyLabel?: string;
}) {
  const [asking, setAsking] = useState(false);
  const [pending, startTransition] = useTransition();
  const step = deleteStep({ asking, pending });
  const deleteRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const answered = useRef(false);

  // Focus follows the step: into "Cancel" when asking, back to "Delete" after cancelling
  useEffect(() => {
    if (step === "asking") cancelRef.current?.focus();
    if (step === "idle" && answered.current) deleteRef.current?.focus();
  }, [step]);

  const cancel = () => {
    answered.current = true;
    setAsking(false);
  };

  if (step === "idle") {
    return (
      <button
        ref={deleteRef}
        type="button"
        data-state={step}
        onClick={() => setAsking(true)}
        className="text-sm font-medium text-red-400 hover:underline"
      >
        {label}
      </button>
    );
  }

  return (
    <span
      data-state={step}
      className="flex items-center gap-2 text-sm"
      onKeyDown={(e) => e.key === "Escape" && step === "asking" && cancel()}
    >
      <span className="hidden max-w-48 truncate text-muted sm:inline" title={message}>{message}</span>
      <button
        type="button"
        disabled={step === "deleting"}
        onClick={() => startTransition(() => action())}
        className="rounded-md bg-red-500 px-2.5 py-1 font-semibold text-white disabled:opacity-60"
      >
        {step === "deleting" ? busyLabel : confirmLabel}
      </button>
      <button ref={cancelRef} type="button" disabled={step === "deleting"} onClick={cancel} className="text-muted hover:text-text disabled:opacity-60">
        Cancel
      </button>
    </span>
  );
}
