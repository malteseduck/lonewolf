/* What the person has in view, sent with each message beside the page line (rule 10). Lone Wolf's own, not
   SunDog's (ADR 0048).

   A page that has more to say than its title sets `window.lwWhere = () => 'short text'`: the book, the step, the
   sheet or dialog open, the thing selected, by id or short name, never the book's text. The drawer asks the top page,
   then every visible iframe in it, outer first (the dashboard shows the sheets not yet mounted in it in one, ADR 0021), and joins
   the answers, with the heading of any dialog open on each. A frame's window is replaced when it loads another page, so a sheet that has gone says nothing. */
import { VIEW_LIMIT, clean } from './limits.js';

function gather(win, depth, out) {
  if (!win || depth > 3) return;
  try {
    const said = typeof win.lwWhere === 'function' ? clean(win.lwWhere()) : '';
    if (said) out.push(said);
  } catch {
    // a page's own mistake costs only its part of the line
  }
  try {
    // an open dialog (a picture being adjusted, a fight, the icon picker) says what it is by its heading
    for (const dialog of win.document.querySelectorAll('dialog[open]')) {
      const head = clean(dialog.querySelector('h1, h2, h3')?.textContent).slice(0, 80);
      if (head) out.push(`dialog open: ${head}`);
    }
  } catch {
    // a frame on another origin cannot be read
  }
  try {
    for (const frame of win.document.querySelectorAll('iframe')) {
      if (frame.closest('[hidden]')) continue;
      gather(frame.contentWindow, depth + 1, out);
    }
  } catch {
    // a frame on another origin cannot be read
  }
}

/** The line for `win` and its visible frames, at most VIEW_LIMIT characters; '' when no page says anything. */
export function viewLine(win) {
  const out = [];
  gather(win, 0, out);
  const line = out.join(' › ');
  return line.length > VIEW_LIMIT ? `${line.slice(0, VIEW_LIMIT - 1).trimEnd()}…` : line;
}
