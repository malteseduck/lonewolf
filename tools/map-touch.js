/* The map editor's touch screen (the iPad). A classic script: map-editor.html's own script is classic too.

   One finger is the mouse's left button: a tap selects, a drag moves what it lands on or pans the empty map.
   Two fingers pinch: the scale follows their distance, the map point between them follows their midpoint.
   A second finger cancels the one-finger drag it interrupts; the finger left after a pinch does nothing until
   every finger is up, so the map does not jump. The scale limits are the wheel's. */
(function () {
  'use strict';
  const MIN = 0.05, MAX = 30;
  const clamp = s => Math.max(MIN, Math.min(MAX, s));

  // screen = map * s + (x, y); the map point under (sx, sy) stays under it
  function zoomAt(view, sx, sy, f) {
    const s = clamp(view.s * f), mx = (sx - view.x) / view.s, my = (sy - view.y) / view.s;
    return { x: sx - mx * s, y: sy - my * s, s };
  }

  // start: { view, a, b } at the pinch's start; a, b: the two fingers now, as [x, y] on the canvas
  function pinch(start, a, b) {
    const d0 = Math.hypot(start.b[0] - start.a[0], start.b[1] - start.a[1]) || 1;
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const v = start.view, s = clamp(v.s * d / d0);
    const mx = ((start.a[0] + start.b[0]) / 2 - v.x) / v.s, my = ((start.a[1] + start.b[1]) / 2 - v.y) / v.s;
    return { x: (a[0] + b[0]) / 2 - mx * s, y: (a[1] + b[1]) / 2 - my * s, s };
  }

  // h: down(x, y), move(x, y), up(), cancel(): the one-finger drag, in client coordinates;
  // getView(), setView(view): the pinch, in the element's own coordinates
  function wire(el, h) {
    let one = false, two = null, wait = false;
    const local = t => { const r = el.getBoundingClientRect(); return [t.clientX - r.left, t.clientY - r.top]; };
    el.addEventListener('touchstart', e => {
      e.preventDefault();  // no page scroll or zoom, and no mouse events made up from the touch
      const t = e.touches;
      if (t.length >= 2) {
        if (one) { one = false; h.cancel(); }
        two = { view: h.getView(), a: local(t[0]), b: local(t[1]) };
      } else if (t.length === 1 && !two && !wait) { one = true; h.down(t[0].clientX, t[0].clientY); }
    }, { passive: false });
    el.addEventListener('touchmove', e => {
      e.preventDefault();
      const t = e.touches;
      if (two && t.length >= 2) h.setView(pinch(two, local(t[0]), local(t[1])));
      else if (one && t.length === 1) h.move(t[0].clientX, t[0].clientY);
    }, { passive: false });
    const end = e => {
      const t = e.touches;
      if (two && t.length < 2) { two = null; wait = t.length > 0; }
      else if (one && !t.length) { one = false; h.up(); }
      if (!t.length) wait = false;
    };
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
  }

  window.MapTouch = { zoomAt, pinch, wire };
})();
