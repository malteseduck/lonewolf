/* The two limits the server enforces (tools/chat/guard.py), written here so the client never imports a server
   file. Made for the Lone Wolf dashboard from SunDog `dash/src/lib/chat/guard.ts` (ADR 0048): only the numbers. */

/** Longest message the server takes, counted in characters after trimming (a longer one is refused with 400). */
export const MESSAGE_LIMIT = 20000;

/** Longest `page` line the server keeps; a longer one is dropped by the guard, so the client cuts it first (rule 10). */
export const PAGE_LIMIT = 200;

/** Longest `view` line (what is in view, where.js) the server keeps; the client cuts it first. */
export const VIEW_LIMIT = 300;

/** The agents a run can be on, and the models the picker offers (fixed lists, never free text). */
export const AGENTS = ['claude', 'agy'];
export const MODELS = ['fable', 'opus', 'sonnet', 'haiku'];

/** `s` as plain text on one line: control and line-separator characters become spaces, runs of space one. */
export const clean = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * The page line sent with each message (rule 10): the document title and the path, plain text of at most
 * PAGE_LIMIT characters with no control characters, so the guard keeps it. The path is kept whole; the title
 * gives way.
 */
export function pageLine(title, path) {
  const where = ` (${clean(path).slice(0, 90)})`;
  const name = clean(title);
  const room = Math.max(0, PAGE_LIMIT - where.length);
  const cut = name.length > room ? `${name.slice(0, Math.max(0, room - 1)).trimEnd()}…` : name;
  return `${cut}${where}`.slice(0, PAGE_LIMIT);
}
