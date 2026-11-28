"use client";

import { useOptimistic, useTransition } from "react";

/** Small on/off switch that saves immediately (used for "Show" and "Featured"). */
export function ToggleSwitch({
  label,
  checked,
  action,
}: {
  label: string;
  checked: boolean;
  action: () => Promise<void>;
}) {
  const [optimistic, setOptimistic] = useOptimistic(checked);
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={optimistic}
      aria-label={label}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          setOptimistic(!optimistic);
          await action();
        })
      }
      className="flex items-center gap-2 text-xs text-muted"
    >
      <span className={`relative h-5 w-9 rounded-full transition ${optimistic ? "bg-blue" : "bg-line"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${optimistic ? "left-[18px]" : "left-0.5"}`} />
      </span>
      {label}
    </button>
  );
}
