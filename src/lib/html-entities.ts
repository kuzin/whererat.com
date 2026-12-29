const HTML_ENTITIES: Record<string, string> = {
  "&quot;": '"',
  "&apos;": "'",
  "&#39;": "'",
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&nbsp;": " ",
  "&mdash;": "—",
  "&ndash;": "–",
  "&lsquo;": "\u2018",
  "&rsquo;": "\u2019",
  "&ldquo;": "\u201c",
  "&rdquo;": "\u201d",
};

function decodeCodePoint(code: number, fallback: string): string {
  // Reject out-of-range values and lone surrogates rather than emitting garbage.
  if (!Number.isInteger(code) || code < 1 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) return fallback;
  return String.fromCodePoint(code);
}

/** Turns HTML entities in third-party text ("O&apos;Brien") back into characters. */
export function decodeEntities(s: string): string {
  return s.replace(/&#x([0-9a-f]+);|&#(\d+);|&[a-z]+;/gi, (entity, hex?: string, dec?: string) => {
    if (hex !== undefined) return decodeCodePoint(Number.parseInt(hex, 16), entity);
    if (dec !== undefined) return decodeCodePoint(Number.parseInt(dec, 10), entity);
    return HTML_ENTITIES[entity] ?? entity;
  });
}
