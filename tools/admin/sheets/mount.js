/* What the dashboard's sheets share now they are part of its page, not pages in a frame (ADR 0021). */

/**
 * Whose keys: a sheet's while it was the last thing pressed on, or holds the focus, and is in view; else the
 * dashboard's (and the drawer's). A frame gave each page its own keys; this keeps that, so an arrow nudges a
 * label in the map editor only after a click on it, and picks the next book after a click on the rail.
 * `signal` ends the watch when the sheet is unmounted.
 */
export function keyScope(host, signal) {
  let inside = false;
  document.addEventListener('pointerdown', (e) => { inside = e.composedPath().includes(host); }, { capture: true, signal });
  return {
    owns(e) {
      if (!host.isConnected || !host.getClientRects().length) return false;  // closed, or kept while another step shows
      if (e.composedPath?.().includes(host)) return true;  // the focus is in the sheet
      const a = document.activeElement;
      return inside && (!a || a === document.body);
    },
  };
}
