// @vitest-environment jsdom
// The agent drawer on a page (tools/admin/chat/drawer.js + client.js, ADR 0048): the agent choice per message, the
// page API on window.lwAgent, an agy conversation never resumed, and a page in an iframe adding no drawer of its
// own, and a tap away closing it. fetch is stubbed: no request leaves the test, no agent runs.
import { describe, it, expect, beforeEach, vi } from 'vitest';

const RUN = '11111111-1111-4111-8111-111111111111';
const SESS = '22222222-2222-4222-8222-222222222222';

/** A reply as the server writes it: the run frame, a session event, then done (or an error). */
function reply(model, { ok = true, sess = SESS } = {}) {
  const frames = [
    `event: run\ndata: ${JSON.stringify({ id: RUN })}\n\n`,
    `id: 0\ndata: ${JSON.stringify({ kind: 'session', id: sess, model })}\n\n`,
    ok
      ? `id: 1\ndata: ${JSON.stringify({ kind: 'done', ok: true, text: '', turns: 1, ms: 5, denied: [] })}\n\n`
      : `id: 1\ndata: ${JSON.stringify({ kind: 'error', message: 'Nope.' })}\n\n`,
  ].join('');
  let sent = false;
  const bytes = new TextEncoder().encode(frames);
  return {
    ok: true,
    status: 200,
    text: async () => '',
    body: { getReader: () => ({ read: async () => (sent ? { done: true } : ((sent = true), { done: false, value: bytes })) }) },
  };
}

let fetchMock;
let bodies;

async function boot(replies) {
  vi.resetModules();
  document.head.innerHTML = '';
  document.title = 'Import dashboard';
  document.body.innerHTML = '<p>page</p>';
  localStorage.clear();
  sessionStorage.clear();
  delete window.lwAgent;
  bodies = [];
  const queue = [...replies];
  fetchMock = vi.fn(async (url, init) => {
    if (url === '/api/chat') {
      bodies.push(JSON.parse(init.body));
      return queue.shift() ?? reply('claude-x');
    }
    return { ok: false, status: 404, text: async () => '' };
  });
  vi.stubGlobal('fetch', fetchMock);
  await import('../../tools/admin/chat/drawer.js');
  return window.lwAgent;
}

const $ = (id) => document.getElementById(id);
const idle = () => vi.waitFor(() => expect($('chat-stop').disabled).toBe(true));
async function send() {
  $('chat-send').click();
  await vi.waitFor(() => expect($('chat-stop').disabled).toBe(false));
  await idle();
}

describe('the drawer on a page', () => {
  beforeEach(() => {});

  it('adds its markup once, labelled Agent, and sends the page with a message', async () => {
    await boot([reply('claude-x')]);
    expect(document.querySelectorAll('#chat-drawer')).toHaveLength(1);
    expect($('chat-drawer').getAttribute('aria-label')).toBe('Agent');
    expect($('chat-open').title).toBe('Open the agent (Ctrl+K)');
    expect($('chat-drawer').textContent).not.toMatch(/\bchat\b/i);
    $('chat-text').value = 'hello';
    await send();
    expect(bodies[0]).toMatchObject({ message: 'hello', agent: 'claude', page: expect.stringMatching(/^Import dashboard \(\/.*\)$/) });
    expect(bodies[0].page.length).toBeLessThanOrEqual(200);
  });

  it('sends the agent choice as `agent`, shows a chip, and goes back to Claude after a send', async () => {
    const lw = await boot([reply('agy'), reply('claude-x')]);
    lw.put('repaint it', { agent: 'agy' });
    expect($('chat-agent-chip').hidden).toBe(false);
    expect($('chat-agent-chip').textContent).toContain('on agy');
    await send();
    expect(bodies[0]).toMatchObject({ message: 'repaint it', agent: 'agy' });
    expect($('chat-agent-chip').hidden).toBe(true);
    $('chat-text').value = 'next';
    await send();
    expect(bodies[1].agent).toBe('claude');
  });

  it('removes the chip with its x, and a data-chat-agent button sets agy without sending', async () => {
    await boot([]);
    document.body.insertAdjacentHTML('beforeend', '<button type="button" id="b" data-chat-prompt="paint step 7" data-chat-agent="agy">Send to agent</button>');
    $('b').click();
    expect($('chat-agent-chip').hidden).toBe(false);
    expect($('chat-text').value).toBe('paint step 7');
    expect(fetchMock.mock.calls.filter(([url]) => url === '/api/chat')).toEqual([]);  // the usage chips' GET aside
    $('chat-agent-off').click();
    expect($('chat-agent-chip').hidden).toBe(true);
  });

  it('lwAgent.put places text without sending, and appends after a blank line to a box with words', async () => {
    const lw = await boot([]);
    lw.put('first');
    expect($('chat-drawer').hidden).toBe(false);
    expect($('chat-text').value).toBe('first');
    lw.put('second');
    expect($('chat-text').value).toBe('first\n\nsecond');
    expect(fetchMock.mock.calls.filter(([url]) => url === '/api/chat')).toEqual([]);  // the usage chips' GET aside
  });

  it('calls onEnd once with {ok} when the run of the next Send ends, and onRunEnd for every run', async () => {
    const lw = await boot([reply('claude-x'), reply('claude-x', { ok: false }), reply('claude-x')]);
    const onEnd = vi.fn();
    const every = vi.fn();
    lw.onRunEnd(every);
    lw.put('go', { onEnd });
    expect(onEnd).not.toHaveBeenCalled();
    await send();
    await vi.waitFor(() => expect(onEnd).toHaveBeenCalledTimes(1));
    expect(onEnd).toHaveBeenCalledWith({ ok: true });
    $('chat-text').value = 'again';
    await send();
    await vi.waitFor(() => expect(every).toHaveBeenCalledTimes(2));
    expect(every).toHaveBeenLastCalledWith({ ok: false });
    $('chat-text').value = 'third';
    await send();
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('reports a stop as {ok: false}', async () => {
    const lw = await boot([]);
    // A reply that never finishes on its own; the stop aborts it.
    fetchMock.mockImplementationOnce(async (url, init) => ({
      ok: true,
      status: 200,
      text: async () => '',
      body: {
        getReader: () => ({
          read: () => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(new Error('aborted')))),
        }),
      },
    }));
    const onEnd = vi.fn();
    lw.put('long job', { onEnd });
    $('chat-send').click();
    await vi.waitFor(() => expect($('chat-stop').disabled).toBe(false));
    $('chat-stop').click();
    await vi.waitFor(() => expect(onEnd).toHaveBeenCalledWith({ ok: false }));
  });

  it('never resumes an agy conversation, but resumes a Claude one', async () => {
    await boot([reply('agy', { sess: SESS }), reply('claude-x', { sess: SESS }), reply('claude-x')]);
    $('chat-text').value = 'one';
    await send();
    $('chat-text').value = 'two';
    await send();
    expect(bodies[1]).not.toHaveProperty('sessionId');
    $('chat-text').value = 'three';
    await send();
    expect(bodies[2].sessionId).toBe(SESS);
  });

  it('adds nothing in an iframe whose parent page has the drawer, and reuses the parent\'s', async () => {
    await boot([]);
    const { mount, inheritedAgent } = await import('../../tools/admin/chat/drawer.js');
    const stub = { open() {}, put() {}, onRunEnd() {} };
    const frame = document.createElement('iframe');
    document.body.append(frame);
    const child = frame.contentWindow;
    child.parent.lwAgent = stub; // the jsdom window the child sees as its parent
    expect(inheritedAgent(child)).toBe(stub);
    expect(mount(child)).toBe(stub);
    expect(child.lwAgent).toBe(stub);
    expect(child.document.getElementById('chat-drawer')).toBeNull();
    expect(child.document.getElementById('chat-style')).toBeNull();
    expect(child.document.body.children).toHaveLength(0);
  });

  it('closes on a tap away from it on a touch screen, in the page or in a page framed in it', async () => {
    const lw = await boot([]);
    /** A touch (or a mouse press) that lifts after `ms` at most `drift` px from where it went down. */
    const press = (target, { pointerType = 'touch', drift = 0, ms = 0 } = {}) => {
      const at = (type, x, t) => {
        const event = new Event(type, { bubbles: true });
        Object.assign(event, { pointerType, isPrimary: true, clientX: x, clientY: 10 });
        Object.defineProperty(event, 'timeStamp', { value: t });
        target.dispatchEvent(event);
      };
      at('pointerdown', 10, 1000);
      at('pointerup', 10 + drift, 1000 + ms);
    };
    const page = document.querySelector('p');
    lw.open();
    press($('chat-text'));
    press(page, { pointerType: 'mouse' });
    press(page, { drift: 40 });
    press(page, { ms: 900 });
    expect(lw.isOpen()).toBe(true);
    press(page, { ms: 120 });
    expect(lw.isOpen()).toBe(false);

    const { mount } = await import('../../tools/admin/chat/drawer.js');
    const frame = document.createElement('iframe');
    document.body.append(frame);
    const child = frame.contentWindow;
    child.parent.lwAgent = lw;
    mount(child);
    child.document.body.innerHTML = '<p>map</p>';
    lw.open();
    press(child.document.querySelector('p'));
    expect(lw.isOpen()).toBe(false);
  });

  it('mounts its own drawer on a page opened on its own', async () => {
    await boot([]);
    const { inheritedAgent } = await import('../../tools/admin/chat/drawer.js');
    expect(inheritedAgent(window)).toBeNull();
    expect($('chat-drawer')).not.toBeNull();
  });
});
