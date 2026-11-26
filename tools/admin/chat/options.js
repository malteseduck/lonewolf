/* Copied from SunDog `dash/src/lib/chat/options.ts` (ADR 0048). Types stripped. Swaps: `isMergeChoice` and
   `isReviewChoice` left out (they served SunDog's task drawers).

   The closing "Open questions" table of a reply, read as buttons.

   AGENTS.md has every reply that asks something end with a table whose columns are `# | Question | Options`, each
   option written `A) words · B) words`. The drawer turns those options into buttons so an answer is a tap, not
   typed `1A, 2B`. This module is the reading part, kept apart from the page so it can be tested. A choice is
   { letter, label }; a pick is { n, letter, label }. */

/** True for the header row of a questions table: `#`, `Question`, `Options`, in that order. */
export function isQuestionTable(headers) {
  const h = headers.map((one) => one.trim().toLowerCase());
  return h.length === 3 && h[0] === '#' && h[1] === 'question' && h[2] === 'options';
}

/**
 * True when a question takes several picks: its text says `(pick any)`. One tap then toggles one option without
 * clearing the others in the row, and the row is sent with `Send answers` even when it is the table's only
 * question.
 */
export function isMultiPick(question) {
  return /\(pick any\)/i.test(question);
}

/**
 * True for an option that asks for the person's own words: `other: say what`. A button cannot carry those words,
 * so a tap on it fills the box instead of sending.
 */
export function isOther(label) {
  return /^other\b/i.test(label.trim());
}

/**
 * The lettered options in one Options cell; none when the cell is not written that way. A closing
 * `other: say what` written without a letter takes the next one, because replies often leave it bare and one
 * bare part would otherwise drop every button.
 */
export function parseOptions(text) {
  const parts = text.split('·').map((one) => one.trim()).filter(Boolean);
  const choices = [];
  for (const [i, part] of parts.entries()) {
    const match = /^([A-Z])\)\s*(.+)$/.exec(part);
    if (match) {
      choices.push({ letter: match[1], label: match[2].trim() });
      continue;
    }
    const last = choices.at(-1);
    if (i !== parts.length - 1 || !last || !isOther(part) || last.letter === 'Z') return [];
    choices.push({ letter: String.fromCharCode(last.letter.charCodeAt(0) + 1), label: part });
  }
  return choices;
}

/**
 * The message the picks send: `1A (words), 2B (words)`. The words ride along so the answer still reads right if
 * the reply it answers has scrolled out of the agent's view.
 */
export function answerText(picks) {
  return picks.map((p) => `${p.n}${p.letter} (${p.label})`).join(', ');
}

/**
 * The text the picks put in the box when one of them is an `other` option: the ordinary picks first, then each
 * `other` pick as `2D (other): ` on a line of its own, the last one ending the box so the caret lands where the
 * words go. Null when no pick is `other`, so the picks can be sent as they are.
 */
export function draftText(picks) {
  const others = picks.filter((p) => isOther(p.label));
  if (!others.length) return null;
  const plain = picks.filter((p) => !isOther(p.label));
  const lines = others.map((p) => `${p.n}${p.letter} (other): `);
  return (plain.length ? [answerText(plain), ...lines] : lines).join('\n');
}
