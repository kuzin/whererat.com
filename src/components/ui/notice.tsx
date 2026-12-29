import type { ReactNode } from "react";
import { WarningIcon } from "@/components/ui/icons";

/** A problem that affects a whole form or search: what went wrong and what to do next. */
export function ErrorNotice({
  title,
  children,
  action,
  className = "",
}: {
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={`flex gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-950 dark:bg-red-950/40 dark:text-red-100 ${className}`}
    >
      <WarningIcon size={20} className="shrink-0 text-red-700 dark:text-red-300" />
      <div className="min-w-0 flex-1">
        <p className="font-bold">{title}</p>
        {children ? <div className="mt-1 leading-relaxed">{children}</div> : null}
        {action ? <div className="mt-3">{action}</div> : null}
      </div>
    </div>
  );
}

/** The message under a single field. Give the input `aria-describedby={id}`. */
export function FieldError({ id, children }: { id?: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <span
      id={id}
      className="flex items-start gap-1.5 text-sm font-semibold text-red-700 dark:text-red-300"
    >
      <WarningIcon size={16} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </span>
  );
}
