"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";

export type SelectMenuOption = {
  value: string;
  label: string;
  /** Small picture before the label. */
  icon?: ReactNode;
};

type SelectMenuProps = {
  options: SelectMenuOption[];
  /** Accessible name. Give it even when the menu also sits inside a visible `<label>`. */
  label: string;
  /** Controlled value. Leave out (and use `defaultValue`) inside a plain form. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Submits the value with the surrounding form. */
  name?: string;
  /** Text shown while the value matches no option. */
  placeholder?: string;
  /** Quiet text before the value that says what the menu does, such as "Sort:". */
  prefix?: ReactNode;
  disabled?: boolean;
  className?: string;
  /** `data-field` on the button, so forms can find and focus the field with an error. */
  field?: string;
};

const GAP = 6;
const EDGE = 8;

/**
 * The site's dropdown. Works like a native select: arrows, Home/End, typing a name, Enter, Escape.
 * The list opens in the browser's top layer, so cards and modals never clip it.
 */
export function SelectMenu({
  options,
  label,
  value,
  defaultValue = "",
  onChange,
  name,
  placeholder,
  prefix,
  disabled = false,
  className = "",
  field,
}: SelectMenuProps) {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  // Undefined until something is picked, so a saved form follows its new `defaultValue`.
  const [picked, setPicked] = useState<string>();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [position, setPosition] = useState<CSSProperties>();

  const current = value ?? picked ?? defaultValue;
  const selectedIndex = options.findIndex((option) => option.value === current);
  const selected = options[selectedIndex];

  const place = useCallback(() => {
    const button = buttonRef.current?.getBoundingClientRect();
    if (!button) return;
    const below = window.innerHeight - button.bottom - GAP - EDGE;
    const above = button.top - GAP - EDGE;
    const wanted = Math.min(listRef.current?.scrollHeight ?? 0, 320) + 2;
    const flip = below < wanted && above > below;
    const width = Math.max(button.width, 176);
    setPosition({
      left: Math.max(EDGE, Math.min(button.left, document.documentElement.clientWidth - width - EDGE)),
      width,
      maxHeight: Math.min(320, flip ? above : below),
      ...(flip ? { bottom: window.innerHeight - button.top + GAP } : { top: button.bottom + GAP }),
    });
  }, []);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!open || !list) return;
    list.showPopover?.();
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!buttonRef.current?.contains(target) && !listRef.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  useEffect(() => {
    if (open && position) listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active, position]);

  useEffect(() => {
    const form = buttonRef.current?.form;
    const reset = () => setPicked(undefined);
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, []);

  const show = (index = selectedIndex) => {
    setActive(Math.max(0, index));
    setOpen(true);
  };

  const choose = (index: number) => {
    setOpen(false);
    const option = options[index];
    if (!option || option.value === current) return;
    setPicked(option.value);
    onChange?.(option.value);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const { key } = event;
    if (event.metaKey || event.ctrlKey) return;
    const last = options.length - 1;
    const typing = key.length === 1 && (key !== " " || Date.now() - typed.current.at < 600);

    if (typing) {
      event.preventDefault();
      const now = Date.now();
      const text = (now - typed.current.at < 600 ? typed.current.text : "") + key.toLowerCase();
      typed.current = { text, at: now };
      // Repeating one letter steps through the options that start with it.
      const search = [...text].every((char) => char === text[0]) ? text[0] : text;
      const from = search.length === 1 ? (open ? active : selectedIndex) + 1 : open ? active : 0;
      const order = options.map((_, i) => (Math.max(0, from) + i) % options.length);
      const match = order.find((i) => options[i].label.toLowerCase().startsWith(search));
      if (match !== undefined) show(match);
      else if (!open) show();
      return;
    }

    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(key)) {
        event.preventDefault();
        show();
      }
      return;
    }

    if (key === "Tab") {
      choose(active);
      return;
    }
    const next: Record<string, () => void> = {
      ArrowDown: () => setActive(Math.min(last, active + 1)),
      ArrowUp: () => setActive(Math.max(0, active - 1)),
      Home: () => setActive(0),
      End: () => setActive(last),
      Enter: () => choose(active),
      " ": () => choose(active),
      Escape: () => setOpen(false),
    };
    if (!next[key]) return;
    event.preventDefault();
    event.stopPropagation();
    next[key]();
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        data-field={field}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        className={`wr-select flex items-center gap-2 text-left disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      >
        {prefix ? <span className="flex shrink-0 items-center gap-2 text-stone-600 dark:text-stone-400">{prefix}</span> : null}
        {selected?.icon}
        <span className="min-w-0 truncate">{selected?.label ?? placeholder ?? ""}</span>
      </button>
      {name ? <input type="hidden" name={name} value={current} /> : null}
      {open ? (
        // The combobox button keeps focus and handles the keys, so the list only needs the mouse.
        <ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          popover="manual"
          style={{ ...position, visibility: position ? undefined : "hidden" }}
          // Keeps focus on the button, and stops a surrounding <label> from reopening the menu.
          onMouseDown={(event) => event.preventDefault()}
          onClick={(event) => event.preventDefault()}
          className="wr-menu"
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === selectedIndex}
              data-active={index === active || undefined}
              onPointerMove={() => setActive(index)}
              onClick={() => choose(index)}
              className="wr-menu-item"
            >
              {option.icon}
              <span className="min-w-0 flex-1 truncate">{option.label}</span>
              {index === selectedIndex ? (
                <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-[var(--wr-brand-mark)]" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="m5 13 4 4L19 7" />
                </svg>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
