"use client";

/**
 * Shared rich field components used by both the public Submit form and the
 * moderator Edit Sighting modal. Any visual change here applies to both.
 */

import { useState, useId, useRef, useCallback } from "react";
import { MarkdownToolbar, applyAction } from "@/components/forms/markdown-toolbar";
import type { ToolAction } from "@/components/forms/markdown-toolbar";
import { SightingMarkdown } from "@/components/ui/sighting-markdown";
import { RodentTypeIcon } from "@/components/ui/rodent-type-icon";
import { CONTENT_WARNING_OPTIONS, RODENT_TYPE_OPTIONS, MAX_OTHER_RODENT_LABEL_LENGTH, OTHER_RODENT_ID, formatContentWarningLabel, formatPercentAsTimestamp } from "@/lib/whererat";
import { RatMark } from "@/components/ui/rat-mark";
import { PencilIcon } from "@/components/ui/icons";
import { FieldError } from "@/components/ui/notice";
import { SwitchRow } from "@/components/ui/switch";

// ─── Swarm signal ────────────────────────────────────────────────────────────

function swarmLabel(count: number, noun = "Rat"): { label: string; sublabel: string; fill: number } {
  if (count === 1) return { label: "Lone scout", sublabel: "A solitary one. Brave.", fill: 1 };
  if (count <= 3) return { label: "Small pack", sublabel: "A cozy little crew.", fill: 2 };
  if (count <= 6) return { label: "Merry mischief", sublabel: "The proper collective noun.", fill: 3 };
  if (count <= 15) return { label: "Growing colony", sublabel: "Now we're talking.", fill: 4 };
  if (count <= 40) return { label: `${noun} Swarm`, sublabel: "A glorious gathering.", fill: 5 };
  return { label: `${noun} apocalypse`, sublabel: "We bow to our new overlords.", fill: 6 };
}

/** How big that number looks on screen, in the same rats as the public sighting cards. */
export function SwarmSignal({ count, openmojiCode = "1F400", rodentId, noun = "Rat" }: { count: number; openmojiCode?: string; rodentId?: string; noun?: string }) {
  const { label, sublabel, fill } = swarmLabel(count, noun);
  const isRat = !rodentId || rodentId === "rat";

  return (
    <>
      <p className="min-w-40 flex-1 text-sm font-medium leading-snug text-stone-600 dark:text-stone-300">
        <span className="block text-base font-bold text-stone-900 dark:text-stone-50">{label}</span>
        {sublabel}
      </p>
      {isRat ? (
        <div className="flex shrink-0 items-end gap-1.5" aria-hidden>
          {Array.from({ length: 6 }).map((_, i) => (
            <span
              key={i}
              className={`transition-opacity duration-200 ${i < fill ? "opacity-100" : "opacity-20 [--wr-brand-mark:currentColor]"}`}
            >
              <RatMark pose={i % 2 ? "stand" : "sit"} size={24} facing={i % 4 > 1 ? "left" : "right"} />
            </span>
          ))}
        </div>
      ) : (
        <RodentTypeIcon openmojiCode={openmojiCode} label="" rodentId={rodentId} size={40} />
      )}
    </>
  );
}

// ─── Timestamp slider ────────────────────────────────────────────────────────

export function SightingTimestampField({
  defaultValue,
  label = "Approx. point in movie",
  errorMessage,
  runtimeMinutes,
  required = false,
}: {
  /** Leave out to start unset, so nobody sends a time they never chose. */
  defaultValue?: number;
  label?: string;
  errorMessage?: string;
  runtimeMinutes?: number;
  required?: boolean;
}) {
  const [chosen, setChosen] = useState(defaultValue);
  const errorId = useId();
  const isSet = chosen !== undefined;
  const percent = chosen ?? 0;
  /** Picking the very start doesn't move the slider, so it fires no change event. */
  const keepStart = () => setChosen((current) => current ?? 0);
  const calculatedTimestamp = isSet && runtimeMinutes ? formatPercentAsTimestamp(`${percent}%`, runtimeMinutes) : null;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <p className="text-sm font-bold text-stone-700 dark:text-stone-200">
          {label}
          {required ? <span aria-hidden className="ml-1 text-red-600 dark:text-red-400">*</span> : null}
        </p>
        {isSet ? (
          <p className="text-base font-bold tabular-nums text-stone-950 dark:text-stone-50">
            {percent}%
            {calculatedTimestamp ? (
              <span className="ml-2 text-sm font-medium text-stone-600 dark:text-stone-400">
                {calculatedTimestamp}
              </span>
            ) : null}
          </p>
        ) : (
          <p className="text-sm font-medium text-stone-600 dark:text-stone-400">Drag to roughly where it happens</p>
        )}
      </div>
      <div className="py-1">
        <div className="relative">
          <div className="h-5 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
            <div
              className="h-full rounded-full bg-[var(--wr-cheese)] transition-all duration-100"
              style={{ width: `${percent}%` }}
            />
          </div>
          <input
            data-field="timestamp"
            name={isSet ? "timestamp" : undefined}
            type="range"
            min={0}
            max={100}
            step={1}
            value={percent}
            onChange={(e) => setChosen(Number.parseInt(e.currentTarget.value, 10) || 0)}
            onClick={keepStart}
            onKeyDown={(e) => {
              if (["Home", "ArrowLeft", "ArrowDown"].includes(e.key)) keepStart();
            }}
            aria-label={label}
            aria-valuetext={isSet ? [`${percent}%`, calculatedTimestamp].filter(Boolean).join(", ") : "Not set"}
            aria-describedby={errorMessage ? errorId : undefined}
            className="peer absolute inset-0 z-10 h-full w-full cursor-grab opacity-0 active:cursor-grabbing"
          />
          {/* thumb */}
          <div
            className={`pointer-events-none absolute top-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-[3px] rounded-full border-2 bg-white shadow-md transition-all duration-100 peer-focus-visible:ring-4 peer-focus-visible:ring-orange-500/50 dark:bg-stone-100 ${errorMessage ? "border-red-700 dark:border-red-400" : "border-orange-600 dark:border-orange-500"}`}
            style={{ left: `${percent}%` }}
          >
            <span className="block h-3 w-px rounded-full bg-orange-600 dark:bg-orange-500" />
            <span className="block h-3 w-px rounded-full bg-orange-600 dark:bg-orange-500" />
            <span className="block h-3 w-px rounded-full bg-orange-600 dark:bg-orange-500" />
          </div>
        </div>
      </div>
      <FieldError id={errorId}>{errorMessage}</FieldError>
    </div>
  );
}

// ─── Rat count stepper ───────────────────────────────────────────────────────

/** The database's own limit, so nobody types a number that is silently cut down later. */
const MAX_RAT_COUNT = 9999;
const clampRatCount = (value: number) => Math.min(MAX_RAT_COUNT, Math.max(1, value));

export function SightingRatCountField({
  defaultValue = 1,
  label,
  openmojiCode,
  rodentId,
  noun,
  required = false,
}: {
  defaultValue?: number;
  label?: string;
  openmojiCode?: string;
  rodentId?: string;
  noun?: string;
  required?: boolean;
}) {
  // Kept as typed, so the box can be cleared on the way to a new number.
  const [draft, setDraft] = useState(() => String(clampRatCount(defaultValue)));
  const count = clampRatCount(Number.parseInt(draft, 10) || 1);

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="text-sm font-bold text-stone-700 dark:text-stone-200">
        {label ?? "Rats on screen"}
        {required ? <span aria-hidden className="ml-1 text-red-600 dark:text-red-400">*</span> : null}
      </p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4 rounded-xl bg-[var(--wr-inset-bg)] p-4">
        <div className="flex shrink-0 items-center rounded-xl border border-[var(--wr-input-border)] bg-[var(--wr-input-bg)] focus-within:border-[var(--wr-input-border-focus)] focus-within:shadow-[0_0_0_3px_var(--wr-shadow-input-focus)]">
          <button
            type="button"
            onClick={() => setDraft(String(clampRatCount(count - 1)))}
            aria-label="Decrease rat count"
            className="flex h-10 w-10 items-center justify-center rounded-l-[10px] text-xl font-bold text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
          >
            −
          </button>
          <input
            name="approximateRatCount"
            type="number"
            min={1}
            max={MAX_RAT_COUNT}
            inputMode="numeric"
            aria-label={label ?? "Rats on screen"}
            value={draft}
            onChange={(e) => {
              const typed = Number.parseInt(e.currentTarget.value, 10);
              setDraft(Number.isFinite(typed) ? String(clampRatCount(typed)) : "");
            }}
            onBlur={() => setDraft(String(count))}
            style={{ width: `calc(${draft.length || 1}ch + 2rem)` }}
            className="min-w-12 border-x border-[var(--wr-input-border)] bg-transparent py-2 text-center text-base font-bold tabular-nums text-stone-900 outline-none transition-[width] dark:text-stone-50 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <button
            type="button"
            onClick={() => setDraft(String(clampRatCount(count + 1)))}
            aria-label="Increase rat count"
            className="flex h-10 w-10 items-center justify-center rounded-r-[10px] text-xl font-bold text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
          >
            +
          </button>
        </div>
        <SwarmSignal count={count} openmojiCode={openmojiCode} rodentId={rodentId} noun={noun} />
      </div>
    </div>
  );
}

// ─── Description + markdown preview ─────────────────────────────────────────

export function SightingDescriptionField({
  defaultValue = "",
  required = false,
  errorMessage,
  minRows = 6,
  maxLength,
  simple = false,
}: {
  defaultValue?: string;
  required?: boolean;
  errorMessage?: string;
  minRows?: number;
  maxLength?: number;
  /** The public form's version: a few formatting buttons and the site's own typeface. */
  simple?: boolean;
}) {
  const [draft, setDraft] = useState(defaultValue);
  const [activeTab, setActiveTab] = useState<"write" | "preview">("write");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const writeAreaRef = useRef<HTMLDivElement>(null);
  const [capturedHeight, setCapturedHeight] = useState<number | null>(null);
  const labelId = useId();

  const handleTool = useCallback((action: ToolAction) => {
    if (!textareaRef.current) return;
    applyAction(textareaRef.current, action);
    setDraft(textareaRef.current.value);
  }, []);

  const handleTabSwitch = useCallback((tab: "write" | "preview") => {
    if (tab === "preview" && writeAreaRef.current) {
      setCapturedHeight(writeAreaRef.current.offsetHeight);
    }
    setActiveTab(tab);
  }, []);

  const borderError = "border-red-700/70 dark:border-red-400/65";
  const borderNormal =
    "border-[var(--wr-input-border)] focus-within:border-[var(--wr-input-border-focus)] focus-within:shadow-[0_0_0_3px_var(--wr-shadow-input-focus)]";
  const tabBase =
    "px-4 py-2 text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500";
  const tabActive =
    "border-b-2 border-orange-500 -mb-px text-stone-900 dark:text-stone-100";
  const tabInactive =
    "text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200";

  return (
    <div className="flex flex-col gap-2">
      <span id={labelId} className="text-sm font-bold text-stone-700 dark:text-stone-200">
        Description{required ? <span aria-hidden className="ml-1 text-red-600 dark:text-red-400">*</span> : null}
      </span>

      <div
        className={`overflow-hidden rounded-xl border bg-[var(--wr-input-bg)] transition-colors ${errorMessage ? borderError : borderNormal}`}
        role="group"
        aria-labelledby={labelId}
      >
        {/* Tab row */}
        <div className="flex border-b border-[var(--wr-input-border)] bg-stone-50 dark:bg-stone-900/50">
          <button
            type="button"
            onClick={() => handleTabSwitch("write")}
            className={`${tabBase} ${activeTab === "write" ? tabActive : tabInactive}`}
          >
            Write
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch("preview")}
            className={`${tabBase} ${activeTab === "preview" ? tabActive : tabInactive}`}
          >
            Preview
          </button>
        </div>

        {/* Toolbar row — separate row so it wraps cleanly on narrow screens */}
        {activeTab === "write" && (
          <div className="flex flex-wrap items-center gap-0.5 border-b border-[var(--wr-input-border)] bg-stone-50 px-2 py-1.5 dark:bg-stone-900/50">
            <MarkdownToolbar onAction={handleTool} simple={simple} />
          </div>
        )}

        {/* Textarea — always mounted so form values survive tab switches */}
        <div ref={writeAreaRef} style={{ display: activeTab === "write" ? undefined : "none" }}>
          <textarea
            ref={textareaRef}
            name="description"
            required={required}
            rows={minRows}
            maxLength={maxLength}
            defaultValue={defaultValue}
            onChange={(e) => setDraft(e.currentTarget.value)}
            placeholder="Describe exactly where the rat appears and what it is doing."
            aria-invalid={Boolean(errorMessage)}
            aria-describedby={errorMessage ? `${labelId}-error` : undefined}
            aria-labelledby={labelId}
            className={`h-auto w-full resize-y bg-transparent px-4 py-3 leading-relaxed text-[var(--wr-input-text)] outline-none placeholder:text-[var(--wr-input-placeholder)] ${simple ? "text-base sm:text-sm" : "font-mono text-sm"}`}
            style={{ minHeight: `${minRows * 1.6}rem` }}
          />
        </div>

        {/* Preview panel — locked to the write area's captured height so no jump on switch */}
        {activeTab === "preview" && (
          <div
            role="region"
            aria-label="Markdown preview"
            className="overflow-y-auto px-4 py-3"
            style={{
              height: capturedHeight !== null ? `${capturedHeight}px` : `${minRows * 1.6}rem`,
            }}
          >
            {draft.trim() ? (
              <SightingMarkdown markdown={draft} />
            ) : (
              <p className="text-sm italic text-stone-600 dark:text-stone-400">
                Nothing to preview yet. Write something first.
              </p>
            )}
          </div>
        )}
      </div>

      <FieldError id={`${labelId}-error`}>{errorMessage}</FieldError>
    </div>
  );
}

// ─── Content warnings ─────────────────────────────────────────────────────────

/**
 * Toggle-gated content warning picker shared by the Submit form and Edit Sighting modal.
 *
 * - Off by default; checkboxes are hidden until the toggle is switched on.
 * - Predefined options render as pill-style toggle chips.
 * - "Other" chip reveals a text input for a custom warning string.
 */
export function SightingContentWarningsField({
  initialWarnings,
  embedded = false,
  rodentTypes,
}: {
  initialWarnings?: string[];
  /**
   * When true, renders without the outer rounded-border wrapper so the field
   * can be embedded inside an existing card (e.g. the spoiler toggle card).
   * The toggle row gets a top border to visually separate from the row above.
   */
  embedded?: boolean;
  /** Selected rodent types — used to localise warning labels (e.g. "Mouse dies" instead of "Rat dies"). */
  rodentTypes?: string[];
}) {
  const knownIds = CONTENT_WARNING_OPTIONS.map((o) => o.id) as string[];
  const initialKnown = (initialWarnings ?? []).filter((w) => knownIds.includes(w));
  const initialOther = (initialWarnings ?? []).find((w) => !knownIds.includes(w)) ?? "";

  const hasInitial = (initialWarnings?.length ?? 0) > 0;
  const [enabled, setEnabled] = useState(hasInitial);
  const [checked, setChecked] = useState<Set<string>>(new Set(initialKnown));
  const [otherOn, setOtherOn] = useState(Boolean(initialOther));
  const [otherText, setOtherText] = useState(initialOther);
  const otherTextareaRef = useRef<HTMLTextAreaElement>(null);

  function toggleChip(id: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleToggleOther() {
    setOtherOn((v) => {
      if (!v) requestAnimationFrame(() => otherTextareaRef.current?.focus());
      return !v;
    });
  }

  const pillBase =
    "inline-flex cursor-pointer select-none items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-orange-500 has-[:focus-visible]:ring-offset-2 dark:has-[:focus-visible]:ring-offset-stone-900";
  const pillOff =
    "border-stone-300/80 bg-white text-stone-600 hover:border-stone-400 hover:text-stone-800 dark:border-white/12 dark:bg-stone-800/60 dark:text-stone-400 dark:hover:border-white/25 dark:hover:text-stone-200";
  const pillOn =
    "wr-selected";

  const toggleRow = (
    <SwitchRow
      label="Contains content warnings"
      hint="e.g. rat dies, harmed, or other disturbing content"
      className={embedded ? "border-t border-stone-900/8 dark:border-white/8" : ""}
      checked={enabled}
      onChange={(e) => {
        setEnabled(e.target.checked);
        if (!e.target.checked) {
          setChecked(new Set());
          setOtherOn(false);
          setOtherText("");
        }
      }}
    />
  );

  const picker = enabled ? (
    <div className="border-t border-stone-900/8 px-4 pb-4 pt-3 dark:border-white/8">
      <p className="mb-3 text-xs font-bold text-stone-600 dark:text-stone-400">
        Select all that apply
      </p>
      <div className="flex flex-wrap gap-2">
        {CONTENT_WARNING_OPTIONS.map((option) => {
          const isOn = checked.has(option.id);
          return (
            <label key={option.id} className={`${pillBase} ${isOn ? pillOn : pillOff}`}>
              <input
                type="checkbox"
                name="contentWarnings"
                value={option.id}
                checked={isOn}
                onChange={() => toggleChip(option.id)}
                className="sr-only"
              />
              <img
                src={`/openmoji/color/svg/${option.openmojiCode}.svg`}
                alt=""
                width={16}
                height={16}
                aria-hidden
              />
              {formatContentWarningLabel(option.id, rodentTypes)}
            </label>
          );
        })}

        {/* Other chip */}
        <label className={`${pillBase} ${otherOn ? pillOn : pillOff}`}>
          <input
            type="checkbox"
            checked={otherOn}
            onChange={handleToggleOther}
            className="sr-only"
          />
          <PencilIcon size={16} />
          Other
        </label>
      </div>

      {otherOn ? (
        <div className="mt-3">
          <textarea
            ref={otherTextareaRef}
            name="contentWarningOther"
            value={otherText}
            onChange={(e) => setOtherText(e.target.value)}
            placeholder="Describe the content warning…"
            maxLength={200}
            rows={2}
            className="wr-input h-auto w-full resize-none py-2.5 text-sm leading-relaxed"
          />
        </div>
      ) : null}
    </div>
  ) : null;

  const hiddenInput = (
    <input type="hidden" name="contentWarningEnabled" value={enabled ? "1" : "0"} />
  );

  if (embedded) {
    return (
      <>
        {toggleRow}
        {picker}
        {hiddenInput}
      </>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl wr-inset">
      {toggleRow}
      {picker}
      {hiddenInput}
    </div>
  );
}

// ─── Rodent type picker ───────────────────────────────────────────────────────

/**
 * Multi-select pill chips for the type(s) of rodent in the sighting.
 * "Rat" is selected by default.
 */
export function SightingRodentTypesField({
  initialTypes,
  initialOtherLabel,
  onTypesChange,
  errorMessage,
  required = false,
}: {
  initialTypes?: string[];
  initialOtherLabel?: string;
  onTypesChange?: (types: string[]) => void;
  /** Shown under the species box that "Other" opens. */
  errorMessage?: string;
  required?: boolean;
}) {
  const [selected, setSelected] = useState<string>(
    initialTypes?.[0] ?? "rat",
  );
  const [otherLabel, setOtherLabel] = useState<string>(initialOtherLabel ?? "");
  const otherInputRef = useRef<HTMLInputElement | null>(null);

  function select(id: string) {
    setSelected(id);
    onTypesChange?.([id]);
    if (id === OTHER_RODENT_ID) {
      requestAnimationFrame(() => otherInputRef.current?.focus());
    }
  }

  const pillBase =
    "inline-flex cursor-pointer select-none items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-orange-500 has-[:focus-visible]:ring-offset-2 dark:has-[:focus-visible]:ring-offset-stone-900";
  const pillOff =
    "border-stone-300/80 bg-white text-stone-600 hover:border-stone-400 hover:text-stone-800 dark:border-white/12 dark:bg-stone-800/60 dark:text-stone-400 dark:hover:border-white/25 dark:hover:text-stone-200";
  const pillOn =
    "wr-selected";

  const otherOn = selected === OTHER_RODENT_ID;

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-bold text-stone-700 dark:text-stone-200">
        Rodent type
        {required ? <span aria-hidden className="ml-1 text-red-600 dark:text-red-400">*</span> : null}
      </p>
      <div role="radiogroup" aria-label="Rodent type" className="flex flex-wrap gap-2">
        {RODENT_TYPE_OPTIONS.map((option) => {
          const isOn = selected === option.id;
          return (
            <label key={option.id} className={`${pillBase} ${isOn ? pillOn : pillOff}`}>
              <input
                type="radio"
                name="rodentTypes"
                value={option.id}
                checked={isOn}
                onChange={() => select(option.id)}
                className="sr-only"
              />
              <RodentTypeIcon
                openmojiCode={option.openmojiCode}
                label={option.label}
                rodentId={option.id}
                size={24}
              />
              {option.label}
            </label>
          );
        })}
        <label className={`${pillBase} ${otherOn ? pillOn : pillOff}`}>
          <input
            type="radio"
            name="rodentTypes"
            value={OTHER_RODENT_ID}
            checked={otherOn}
            onChange={() => select(OTHER_RODENT_ID)}
            className="sr-only"
          />
          <PencilIcon size={16} />
          Other
        </label>
      </div>
      {otherOn ? (
        <div className="mt-1 flex flex-col gap-1">
          <input
            ref={otherInputRef}
            type="text"
            name="otherRodentLabel"
            value={otherLabel}
            onChange={(e) => setOtherLabel(e.target.value)}
            placeholder="e.g., capybara, porcupine, vole…"
            maxLength={MAX_OTHER_RODENT_LABEL_LENGTH}
            required
            aria-label="Which rodent?"
            aria-invalid={Boolean(errorMessage)}
            aria-describedby={errorMessage ? "error-otherRodentLabel" : undefined}
            className={`wr-input w-full text-sm ${errorMessage ? "border-red-700/70 dark:border-red-400/65" : ""}`}
          />
          <FieldError id="error-otherRodentLabel">{errorMessage}</FieldError>
          <p className="text-xs font-medium text-stone-600 dark:text-stone-400">
            Will display as &ldquo;Rodent&rdquo; on the public site. Helps moderators verify the species.
          </p>
        </div>
      ) : null}
    </div>
  );
}
