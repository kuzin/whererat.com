import type { ComponentType, ReactNode } from "react";
import { WarningIcon } from "@/components/ui/icons";

/**
 * The icon at the start of every message box: centered on the box, with a line between it and
 * the text. The parent is a flex row; `className` sets the color, which the line shares.
 */
export function MessageIcon({
  icon: Icon,
  className = "",
}: {
  icon: ComponentType<{ size?: number }>;
  className?: string;
}) {
  return (
    <span className={`flex shrink-0 items-center self-stretch border-r border-current/25 pr-4 ${className}`}>
      <Icon size={20} />
    </span>
  );
}

/** A problem that affects a whole form or search: what went wrong and what to do next. */
export function ErrorNotice({
  title,
  children,
  action,
  actionBeside = false,
  className = "",
}: {
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  /** Puts the action at the end of the row instead of under the text, where there is room. */
  actionBeside?: boolean;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={`flex items-center gap-4 rounded-xl bg-red-50 p-4 text-sm text-red-950 dark:bg-red-950/40 dark:text-red-100 ${className}`}
    >
      <MessageIcon icon={WarningIcon} className="text-red-700 dark:text-red-300" />
      <div className={`min-w-0 flex-1 ${actionBeside ? "sm:flex sm:items-center sm:justify-between sm:gap-6" : ""}`}>
        <div className="min-w-0">
          <p className="font-bold">{title}</p>
          {children ? <div className="mt-1 leading-relaxed">{children}</div> : null}
        </div>
        {action ? <div className={`mt-3 shrink-0 ${actionBeside ? "sm:mt-0" : ""}`}>{action}</div> : null}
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
