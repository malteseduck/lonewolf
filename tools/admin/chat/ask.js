/* Copied from SunDog `dash/src/lib/chat/ask.ts` (ADR 0048). Types stripped; no other change.

   "Ask about this": text selected anywhere in the app, handed to the drawer.

   The selection is placed in the box as a quote with the caret after it, so the person types the question and
   presses Send (rule 7: nothing a page hands the drawer is sent by itself). The page's title and path already
   reach the agent through the system prompt (rule 10), so the quote says only where it came from in a word: the
   page, or the agent's own reply. */

/** Longest selection quoted whole; past this the quote is cut and says so. */
export const ASK_LIMIT = 4000;

/** Shortest selection worth a button: a stray double-click on a space is not a question. */
export const ASK_MIN = 2;

/** The selection, tidied: runs of blank lines collapsed, trailing spaces gone, cut at the limit. */
export function cleanSelection(raw) {
  const text = raw
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t ]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (text.length <= ASK_LIMIT) return text;
  return `${text.slice(0, ASK_LIMIT).trimEnd()} […cut]`;
}

/** Whether a selection is worth offering the button for. */
export function worthAsking(raw) {
  return cleanSelection(raw).replace(/\s/g, '').length >= ASK_MIN;
}

/**
 * What goes in the box: where the text came from, the text as a markdown quote, and an empty line for the
 * question. `from` is 'page' or 'chat'.
 */
export function askText(raw, from) {
  const quote = cleanSelection(raw)
    .split('\n')
    .map((line) => (line ? `> ${line}` : '>'))
    .join('\n');
  const lead = from === 'chat' ? 'About this part of your reply:' : 'About this on the page:';
  return `${lead}\n${quote}\n\n`;
}
