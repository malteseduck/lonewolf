/* The plan-usage chips in the drawer's header (ADR 0048). Copied from SunDog
   `dash/src/scripts/usage-client.ts`. Types stripped. Swaps: the route is /api/chat/usage; it fills every
   `.chat-usage` box, not one #usage; agy is named in a word, not by its coloured logo.

   Asks the server on load, every CHECK_MS, and when the tab comes back into view. On load it shows the saved numbers
   at once, then, when they are missing or over 10 minutes old, asks again with `?fresh=1`, which waits while the
   server brings a stale snapshot up to date. The percent and the light are the server's; this only prints them. No windows, no chips. Hovering a chip, or a tap
   on a touch screen, shows when that window resets; a tap anywhere else hides it again. */

const CHECK_MS = 60_000;
const STALE_MS = 10 * 60_000;

const clock = (iso) =>
  iso ? new Date(iso).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit', hour12: true }) : 'unknown';

/** The chips for one answer of GET /api/chat/usage, put in `box` in place of what was there. */
export function renderUsage(box, usage) {
  const doc = box.ownerDocument;
  const isAgy = usage.agent === 'agy';
  box.setAttribute('aria-label', isAgy ? 'agy plan usage' : 'Claude plan usage');
  const items = (usage.windows ?? []).map((w) => {
    const chip = doc.createElement('button');
    chip.type = 'button';
    chip.className = `usage-chip usage-${['green', 'yellow', 'red'].includes(w.light) ? w.light : 'green'}`;
    chip.textContent = `${w.label} ${Number(w.pct) || 0}%`;
    const tip = doc.createElement('span');
    tip.className = 'usage-tip';
    tip.setAttribute('role', 'tooltip');
    tip.textContent = `${isAgy ? 'agy ' : ''}${w.label === '5h' ? '5-hour' : '7-day'} resets ${clock(w.resets_at)} · as of ${clock(usage.saved_at)}`;
    chip.setAttribute('aria-label', `${chip.textContent}. ${tip.textContent}`);
    chip.append(tip);
    return chip;
  });
  if (isAgy && items.length) {
    const who = doc.createElement('span');
    who.className = 'usage-agent';
    who.textContent = 'agy';
    items.unshift(who);
  }
  box.replaceChildren(...items);
}

/** Start the chips in every `.chat-usage` box of `doc`. */
export function startUsage(doc = document) {
  const boxes = [...doc.querySelectorAll('.chat-usage')];
  if (!boxes.length) return;

  async function refresh(fresh = false) {
    try {
      const res = await fetch(fresh ? '/api/chat/usage?fresh=1' : '/api/chat/usage', { cache: 'no-store' });
      if (!res.ok) return;
      const usage = await res.json();
      for (const box of boxes) renderUsage(box, usage);
      const old = !usage.saved_at || Date.now() - Date.parse(usage.saved_at) >= STALE_MS;
      if (!fresh && (!(usage.windows ?? []).length || old)) void refresh(true);
    } catch {
      // The server mid-restart: keep what is shown and try again next time.
    }
  }

  const closeAll = (except) => {
    for (const c of doc.querySelectorAll('.usage-chip.open')) if (c !== except) c.classList.remove('open');
  };
  for (const box of boxes) {
    box.addEventListener('click', (e) => {
      const chip = e.target.closest('.usage-chip');
      if (!chip) return;
      e.stopPropagation();
      closeAll(chip);
      chip.classList.toggle('open');
    });
  }
  doc.addEventListener('click', () => closeAll());

  void refresh();  // and a fresh ask straight after when what is saved is stale
  setInterval(() => void refresh(), CHECK_MS);
  doc.addEventListener('visibilitychange', () => { if (doc.visibilityState === 'visible') void refresh(); });
}
