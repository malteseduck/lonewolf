// @vitest-environment jsdom
// The plan-usage chips (tools/admin/chat/usage.js, ADR 0048): a chip a window with its light and reset tip, agy
// named while it is the source, no windows no chips, and a tap opening a tip. fetch is stubbed.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderUsage, startUsage } from '../../tools/admin/chat/usage.js';

const LATER = new Date(Date.now() + 3600_000).toISOString();
const NOW = new Date().toISOString();

describe('usage chips', () => {
  beforeEach(() => { document.body.innerHTML = '<div class="chat-usage"></div><div class="chat-usage"></div><p id="else">x</p>'; });

  it('shows a chip a window with its light and its reset', () => {
    const box = document.querySelector('.chat-usage');
    renderUsage(box, { agent: 'claude', saved_at: NOW, windows: [
      { label: '5h', pct: 42, light: 'green', resets_at: LATER }, { label: '7d', pct: 95, light: 'red', resets_at: LATER }] });
    const chips = [...box.querySelectorAll('.usage-chip')];
    expect(chips.map((c) => c.firstChild.textContent)).toEqual(['5h 42%', '7d 95%']);
    expect(chips.map((c) => c.className)).toEqual(['usage-chip usage-green', 'usage-chip usage-red']);
    expect(chips[0].querySelector('.usage-tip').textContent).toMatch(/^5-hour resets .+ · as of /);
    expect(box.getAttribute('aria-label')).toBe('Claude plan usage');
  });

  it('names agy while it is the source, and shows nothing without windows', () => {
    const box = document.querySelector('.chat-usage');
    renderUsage(box, { agent: 'agy', saved_at: NOW, windows: [{ label: '7d', pct: 60, light: 'yellow', resets_at: null }] });
    expect(box.querySelector('.usage-agent').textContent).toBe('agy');
    expect(box.querySelector('.usage-tip').textContent).toMatch(/^agy 7-day resets unknown/);
    renderUsage(box, { agent: 'claude', saved_at: null, windows: [] });
    expect(box.children.length).toBe(0);
  });

  it('fills every box from the server, asks fresh when stale, and a tap opens a tip', async () => {
    const asked = [];
    globalThis.fetch = vi.fn(async (url) => {
      asked.push(url);
      return { ok: true, json: async () => ({ agent: 'claude', saved_at: url.includes('fresh') ? NOW : null,
        windows: [{ label: '5h', pct: 10, light: 'green', resets_at: LATER }] }) };
    });
    startUsage(document);
    await vi.waitFor(() => expect(asked).toEqual(['/api/chat/usage', '/api/chat/usage?fresh=1']));
    const boxes = [...document.querySelectorAll('.chat-usage')];
    expect(boxes.map((b) => b.querySelectorAll('.usage-chip').length)).toEqual([1, 1]);
    const chip = boxes[0].querySelector('.usage-chip');
    chip.click();
    expect(chip.classList.contains('open')).toBe(true);
    document.getElementById('else').click();
    expect(chip.classList.contains('open')).toBe(false);
  });
});
