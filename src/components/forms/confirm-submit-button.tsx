"use client";

import { useRef, useState, type ButtonHTMLAttributes, type MouseEvent } from "react";
import { ModalShell } from "@/components/ui/modal-shell";

type ConfirmSubmitButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** The question, shown as the title. */
  confirmMessage: string;
  confirmDetail?: string;
};

export function ConfirmSubmitButton({
  confirmMessage,
  confirmDetail,
  className,
  children,
  onClick,
  ...props
}: ConfirmSubmitButtonProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || isSubmitting) return;
    event.preventDefault();
    event.stopPropagation();
    setOpen(true);
  };

  const handleConfirm = () => {
    const submitter = buttonRef.current;
    const form = submitter?.form;
    if (!submitter || !form) {
      setOpen(false);
      return;
    }
    setOpen(false);
    setIsSubmitting(true);
    form.requestSubmit(submitter);
  };

  return (
    <>
      <button
        {...props}
        ref={buttonRef}
        className={className}
        onClick={handleClick}
      >
        {children}
      </button>
      {open ? (
        <ModalShell
          role="alertdialog"
          title={confirmMessage}
          onClose={() => setOpen(false)}
          containerClassName="max-w-md bg-white text-left dark:border-white/20 dark:bg-stone-900"
          footer={
            <>
              <button type="button" autoFocus onClick={() => setOpen(false)} className="wr-btn-ghost">
                Cancel
              </button>
              <button type="button" onClick={handleConfirm} className="wr-btn-danger">
                Delete
              </button>
            </>
          }
        >
          {confirmDetail ? (
            <p className="py-5 text-sm leading-relaxed text-stone-700 dark:text-stone-300">{confirmDetail}</p>
          ) : null}
        </ModalShell>
      ) : null}
    </>
  );
}
