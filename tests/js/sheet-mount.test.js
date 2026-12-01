// @vitest-environment jsdom
/* tools/admin/sheets/mount.js: whose keys they are once a sheet is part of the dashboard's page (ADR 0021). A frame
   gave each sheet its own keys; keyScope keeps that: the sheet's after a press on it or with the focus in it, while
   it is in view, else the dashboard's. */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { keyScope } from '../../tools/admin/sheets/mount.js';

let host, outside, abort, keys;
const press = (el) => el.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
// whether the sheet owns a key pressed with the focus on `el`, asked while the key is dispatched, as the handlers do
const keyOn = (el) => {
  let owned = null;
  window.addEventListener('keydown', (e) => { owned = keys.owns(e); }, { once: true });
  el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, composed: true }));
  return owned;
};

beforeEach(() => {
  document.body.innerHTML = '<button id="rail">rail</button><div id="host"></div>';
  host = document.getElementById('host');
  outside = document.getElementById('rail');
  host.getClientRects = () => [{}];  // in view (jsdom lays nothing out)
  host.attachShadow({ mode: 'open' }).innerHTML = '<canvas id="cv"></canvas><input id="field">';
  abort = new AbortController();
  keys = keyScope(host, abort.signal);
});
afterEach(() => abort.abort());

describe('keyScope', () => {
  it('gives the keys to the sheet after a press on it, and back after a press outside', () => {
    expect(keyOn(document.body)).toBe(false);
    press(host.shadowRoot.getElementById('cv'));
    expect(keyOn(document.body)).toBe(true);
    press(outside);
    expect(keyOn(document.body)).toBe(false);
  });

  it('gives them to the sheet while the focus is in it', () => {
    expect(keyOn(host.shadowRoot.getElementById('field'))).toBe(true);
  });

  it('not to a field outside it, though the sheet was pressed last', () => {
    press(host.shadowRoot.getElementById('cv'));
    outside.focus();
    expect(keyOn(outside)).toBe(false);
  });

  it('never while the sheet is out of view or gone', () => {
    press(host.shadowRoot.getElementById('cv'));
    host.getClientRects = () => [];
    expect(keyOn(document.body)).toBe(false);
    host.getClientRects = () => [{}];
    host.remove();
    expect(keyOn(document.body)).toBe(false);
  });

  it('stops watching the presses when the sheet is unmounted', () => {
    abort.abort();
    press(host.shadowRoot.getElementById('cv'));
    expect(keyOn(document.body)).toBe(false);
  });
});
