/**
 * Any [bracketed] token marks a fact the hotel or its counsel still has to supply in the privacy
 * notice (the convention is UPPER-CASE, but the check does not depend on it). A Markdown link's
 * text ([Contact](/en/contact/)) is not one: the lookahead skips it. Used by the page at build
 * time and by privacy.test.ts.
 */
const pattern = /\[[^\]\n]+\](?!\()/g;

export function findPlaceholders(text: string): string[] {
  return [...text.matchAll(pattern)].map((m) => m[0]);
}
