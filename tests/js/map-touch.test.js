// @vitest-environment jsdom
/* tools/map-touch.js: the map editor's touch screen. One finger acts as the mouse's left button, two pinch
   (zoom about the fingers, and pan as they move), and + / − zoom about a point. */
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { ROOT } from './helpers.js';

let MT;
beforeEach(() => {
  const file = path.join(ROOT, 'tools', 'map-touch.js');
  vm.runInThisContext(fs.readFileSync(file, 'utf8'), { filename: file });
  MT = window.MapTouch;
});

const toMap = (v, x, y) => [(x - v.x) / v.s, (y - v.y) / v.s];

describe('zoomAt', () => {
  it('zooms in about a point, which stays where it was on the screen', () => {
    const v = { x: 10, y: 20, s: 1 };
    const out = MT.zoomAt(v, 100, 50, 2);
    expect(out.s).toBe(2);
    expect(toMap(out, 100, 50)).toEqual(toMap(v, 100, 50));
  });
  it('keeps the scale between the editor’s limits', () => {
    expect(MT.zoomAt({ x: 0, y: 0, s: 20 }, 0, 0, 4).s).toBe(30);
    expect(MT.zoomAt({ x: 0, y: 0, s: 0.1 }, 0, 0, 0.1).s).toBe(0.05);
  });
});

describe('pinch', () => {
  const start = { view: { x: 0, y: 0, s: 1 }, a: [100, 100], b: [200, 100] };
  it('fingers spread twice as far apart: twice the scale, the point between them held', () => {
    const out = MT.pinch(start, [50, 100], [250, 100]);
    expect(out.s).toBe(2);
    expect(toMap(out, 150, 100)).toEqual([150, 100]);
  });
  it('fingers moving together pan the map with them', () => {
    const out = MT.pinch(start, [130, 140], [230, 140]);
    expect(out.s).toBe(1);
    expect([out.x, out.y]).toEqual([30, 40]);
  });
});

describe('wire', () => {
  const touchEvent = (type, pts) => {
    const e = new Event(type, { bubbles: true, cancelable: true });
    const list = pts.map(([clientX, clientY], identifier) => ({ clientX, clientY, identifier }));
    Object.defineProperty(e, 'touches', { value: list });
    return e;
  };
  let el, calls, view;
  beforeEach(() => {
    el = document.createElement('canvas');
    calls = [];
    view = { x: 0, y: 0, s: 1 };
    MT.wire(el, {
      down: (x, y) => calls.push(['down', x, y]),
      move: (x, y) => calls.push(['move', x, y]),
      up: () => calls.push(['up']),
      cancel: () => calls.push(['cancel']),
      getView: () => view,
      setView: v => { view = v; calls.push(['view']); },
    });
  });

  it('one finger presses, drags and lets go like the mouse, and keeps the page still', () => {
    const s = touchEvent('touchstart', [[10, 20]]);
    el.dispatchEvent(s);
    el.dispatchEvent(touchEvent('touchmove', [[15, 25]]));
    el.dispatchEvent(touchEvent('touchend', []));
    expect(calls).toEqual([['down', 10, 20], ['move', 15, 25], ['up']]);
    expect(s.defaultPrevented).toBe(true);
  });

  it('a second finger cancels the one-finger drag and pinches instead', () => {
    el.dispatchEvent(touchEvent('touchstart', [[100, 100]]));
    el.dispatchEvent(touchEvent('touchstart', [[100, 100], [200, 100]]));
    el.dispatchEvent(touchEvent('touchmove', [[50, 100], [250, 100]]));
    expect(calls).toEqual([['down', 100, 100], ['cancel'], ['view']]);
    expect(view.s).toBe(2);
  });

  it('the finger left after a pinch does nothing until all are lifted', () => {
    el.dispatchEvent(touchEvent('touchstart', [[100, 100], [200, 100]]));
    el.dispatchEvent(touchEvent('touchend', [[100, 100]]));
    el.dispatchEvent(touchEvent('touchmove', [[120, 100]]));
    el.dispatchEvent(touchEvent('touchend', []));
    el.dispatchEvent(touchEvent('touchstart', [[5, 5]]));
    expect(calls).toEqual([['down', 5, 5]]);
  });
});
