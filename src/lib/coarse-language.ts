/**
 * Swearing and slurs, also with letters masked ("f**k"). Used to leave out reviews written by
 * strangers, so a rare false alarm costs one review. Mild words ("damn", "crap") are fine.
 */
const COARSE_RE = new RegExp(
  [
    String.raw`\b\w*(?:fuck|shit(?!ake|tim)|cunt(?!hor))\w*`,
    String.raw`\b(?:bitch|asshole|arsehole|dickhead|wank|whore|slut|faggot|nigg(?!l)|retard(?!an))\w*`,
    String.raw`\b(?:fags?|homos?|trann(?:y|ies)|kikes?|spics?|chinks?|pakis?|dykes?|cocksuck\w*|pussy|pussies|twats?)\b`,
    String.raw`\b(?:f[*@#$]+c?k|s(?:h[*@#$]+|[*@#$]{2,})t|b[*@#$]+t?ch|c[*@#$]+nt)`,
  ].join("|"),
  "i",
);

export const hasCoarseLanguage = (text: string): boolean => COARSE_RE.test(text);
