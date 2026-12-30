import type { ComponentProps, ReactNode } from "react";

type InputProps = Omit<ComponentProps<"input">, "type" | "role" | "className" | "children">;

/** The input covers the track, so it takes the clicks and shows the focus ring itself. */
function Switch(props: InputProps) {
  return (
    <span className="relative inline-flex h-7 w-12 shrink-0">
      <input
        {...props}
        type="checkbox"
        role="switch"
        className="peer absolute inset-0 z-10 m-0 size-full cursor-pointer opacity-0"
      />
      <span
        aria-hidden
        className="size-full rounded-full bg-stone-500 transition-colors duration-200 peer-checked:bg-[var(--wr-selected-bg)] peer-focus-visible:ring-2 peer-focus-visible:ring-orange-500 peer-focus-visible:ring-offset-2 dark:bg-stone-600 dark:peer-checked:bg-[var(--wr-selected-bg)] dark:peer-focus-visible:ring-offset-stone-900"
      />
      <span
        aria-hidden
        className="absolute left-1 top-1 size-5 rounded-full bg-white shadow-sm transition-transform duration-200 peer-checked:translate-x-5 motion-reduce:transition-none"
      />
    </span>
  );
}

/** A form setting: label and optional hint on the left, switch on the right. */
export function SwitchRow({
  label,
  hint,
  className = "",
  ...input
}: InputProps & { label: ReactNode; hint?: ReactNode; className?: string }) {
  return (
    <label
      className={`flex cursor-pointer items-center justify-between gap-4 px-4 py-3 text-sm font-semibold text-stone-800 transition-colors hover:bg-stone-100 dark:text-stone-100 dark:hover:bg-white/5 ${className}`}
    >
      <span className="min-w-0">
        <span className="block">{label}</span>
        {hint ? (
          <span className="mt-0.5 block text-xs font-medium text-stone-600 dark:text-stone-400">{hint}</span>
        ) : null}
      </span>
      <Switch {...input} />
    </label>
  );
}

/** A list filter: switch first, then its label and how many items it affects. */
export function SwitchFilter({ label, count, ...input }: InputProps & { label: ReactNode; count: number }) {
  return (
    <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-sm font-bold text-stone-800 dark:text-stone-200">
      <Switch {...input} />
      <span>
        {label} <span className="font-medium tabular-nums text-stone-600 dark:text-stone-400">({count})</span>
      </span>
    </label>
  );
}
