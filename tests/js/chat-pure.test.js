// The drawer's pure modules (tools/admin/chat/, ADR 0048), ported from SunDog's tests: frames, queue, resume,
// options, ask, prompts, input and the page line. Stand-in text only.
import { describe, expect, it } from 'vitest';
import { parseFrames } from '../../tools/admin/chat/frames.js';
import { QUEUE_CAP, enqueue, putBack, removeQueued, restoreQueue, saveQueue, takeNext } from '../../tools/admin/chat/queue.js';
import { MESSAGE_LIMIT, PAGE_LIMIT, VIEW_LIMIT, pageLine } from '../../tools/admin/chat/limits.js';
import { viewLine } from '../../tools/admin/chat/where.js';
import { readLiveRun, writeLiveRun } from '../../tools/admin/chat/resume.js';
import { answerText, draftText, isMultiPick, isOther, isQuestionTable, parseOptions } from '../../tools/admin/chat/options.js';
import { ASK_LIMIT, askText, cleanSelection, worthAsking } from '../../tools/admin/chat/ask.js';
import { chatPrompt } from '../../tools/admin/chat/prompts.js';
import { isTapAway, promptAction, shouldSend } from '../../tools/admin/chat/input.js';
import { imageLine, splitImages } from '../../tools/admin/chat/image-line.js';

describe('parseFrames', () => {
  it('reads the run frame and a data frame with its id', () => {
    expect(parseFrames('event: run\ndata: {"id":"abc"}\n\nid: 12\ndata: {"kind":"text"}\n\n')).toEqual({
      frames: [{ event: 'run', data: '{"id":"abc"}' }, { event: null, id: '12', data: '{"kind":"text"}' }],
      rest: '',
    });
  });
  it('keeps a frame split across chunks until its blank line arrives', () => {
    const first = parseFrames('data: {"kind":"te');
    expect(first).toEqual({ frames: [], rest: 'data: {"kind":"te' });
    expect(parseFrames(`${first.rest}xt"}\n\n`).frames).toEqual([{ event: null, data: '{"kind":"text"}' }]);
  });
  it('drops comments and frames with no data, joins data lines, reads CRLF', () => {
    expect(parseFrames(': keep-alive\n\nevent: run\n\ndata: one\ndata: two\n\n').frames).toEqual([{ event: null, data: 'one\ntwo' }]);
    expect(parseFrames('data: a\r\n\r\ndata: b').frames).toEqual([{ event: null, data: 'a' }]);
  });
});

describe('the message queue', () => {
  const three = () => enqueue(enqueue(enqueue([], 'one', 'a'), 'two', 'b'), 'three', 'c');
  it('adds at the end, trimmed, and takes from the front', () => {
    expect(three().map((q) => q.text)).toEqual(['one', 'two', 'three']);
    expect(takeNext(three()).next).toEqual({ id: 'a', text: 'one' });
    expect(enqueue([], '  padded \n', 'x')).toEqual([{ id: 'x', text: 'padded' }]);
  });
  it('refuses an empty message, one past the limit, and a full queue', () => {
    expect(enqueue([], '   ', 'x')).toEqual([]);
    expect(enqueue([], 'x'.repeat(MESSAGE_LIMIT + 1), 'x')).toEqual([]);
    let full = [];
    for (let n = 0; n < QUEUE_CAP; n++) full = enqueue(full, `m${n}`, `id${n}`);
    expect(enqueue(full, 'more', 'z')).toBe(full);
    // A message taken to be sent and refused goes back first, over the cap.
    expect(putBack(full, { id: 'first', text: 'first' })).toHaveLength(QUEUE_CAP + 1);
  });
  it('removes one message by id', () => {
    expect(removeQueued(three(), 'b').map((q) => q.text)).toEqual(['one', 'three']);
  });
  it('keeps the agent only when it is agy, through save and restore', () => {
    const q = enqueue(enqueue([], 'a', '1', 'agy'), 'b', '2', 'claude');
    expect(q).toEqual([{ id: '1', text: 'a', agent: 'agy' }, { id: '2', text: 'b' }]);
    expect(restoreQueue(saveQueue(q))).toEqual(q);
  });
  it('reads what is not a saved queue as empty and drops bad rows', () => {
    for (const raw of [null, '', 'nope', '{}', '42']) expect(restoreQueue(raw)).toEqual([]);
    const mixed = JSON.stringify([{ id: 'a', text: 'kept' }, { id: 'b' }, { id: 3, text: 'n' }, { id: 'a', text: 'twice' }, 'str', null]);
    expect(restoreQueue(mixed)).toEqual([{ id: 'a', text: 'kept' }]);
  });
});

describe('the live run a page keeps for the next page', () => {
  const ID = '22222222-2222-4222-8222-222222222222';
  it('reads back what it wrote and asks for the event after the last one', () => {
    expect(readLiveRun(writeLiveRun({ id: ID, seq: 41 }))).toEqual({ id: ID, seq: 41, from: 42 });
    expect(readLiveRun(writeLiveRun({ id: ID, seq: -1 })).from).toBe(0);
  });
  it('reads anything else as no run', () => {
    for (const raw of [null, '', 'nope', '[]', JSON.stringify({ id: ID }), JSON.stringify({ id: 'x', seq: 1 }), JSON.stringify({ id: ID, seq: -2 }), JSON.stringify({ id: ID, seq: '3' })]) {
      expect(readLiveRun(raw)).toBeNull();
    }
  });
});

describe('option tables', () => {
  it('knows the questions header only', () => {
    expect(isQuestionTable([' # ', 'question', 'OPTIONS'])).toBe(true);
    expect(isQuestionTable(['Item', 'Status'])).toBe(false);
  });
  it('reads lettered options and a bare closing other', () => {
    expect(parseOptions('A) yes · B) no · other: say what')).toEqual([
      { letter: 'A', label: 'yes' }, { letter: 'B', label: 'no' }, { letter: 'C', label: 'other: say what' },
    ]);
    expect(parseOptions('A) yes · maybe')).toEqual([]);
    expect(parseOptions('')).toEqual([]);
  });
  it('writes answers, and puts an other pick in the box for its words', () => {
    expect(answerText([{ n: '1', letter: 'A', label: 'x' }, { n: '2', letter: 'B', label: 'y' }])).toBe('1A (x), 2B (y)');
    expect(draftText([{ n: '1', letter: 'A', label: 'x' }])).toBeNull();
    expect(draftText([{ n: '1', letter: 'A', label: 'x' }, { n: '2', letter: 'C', label: 'other: say what' }])).toBe('1A (x)\n2C (other): ');
    expect(isOther('others can wait')).toBe(false);
    expect(isMultiPick('Which? (pick any)')).toBe(true);
  });
});

describe('Ask about this', () => {
  it('quotes a selection, blank lines included, with a line left for the question', () => {
    expect(askText('a\n\nb', 'page')).toBe('About this on the page:\n> a\n>\n> b\n\n');
    expect(askText('x y', 'chat')).toBe('About this part of your reply:\n> x y\n\n');
  });
  it('cuts a very long selection and ignores a stray one', () => {
    expect(cleanSelection('x'.repeat(ASK_LIMIT + 50)).endsWith('[…cut]')).toBe(true);
    expect(worthAsking(' a ')).toBe(false);
    expect(worthAsking('ok')).toBe(true);
  });
});

describe('chatPrompt', () => {
  it('fills each placeholder in one pass and writes a value on one line', () => {
    expect(chatPrompt('Look at {a} then {b}.', { a: 'x\n  y', b: '{a}' })).toBe('Look at x y then {a}.');
  });
  it('refuses a template with a missing value', () => {
    expect(() => chatPrompt('Do {thing}', {})).toThrow(/thing/);
  });
});

describe('input', () => {
  it('sends on Enter, not on Shift+Enter or while composing', () => {
    expect(shouldSend({ key: 'Enter', shiftKey: false })).toBe(true);
    expect(shouldSend({ key: 'Enter', shiftKey: true })).toBe(false);
    expect(shouldSend({ key: 'Enter', shiftKey: false, isComposing: true })).toBe(false);
    expect(shouldSend({ key: 'Enter', shiftKey: false, keyCode: 229 })).toBe(false);
  });
  it('places a prompt that names a record and never sends it (rule 7)', () => {
    expect(promptAction('Repaint round 3 of book 5.', { send: '1' }).send).toBe(false);
    expect(promptAction('/stuck', { send: '1' }).send).toBe(true);
    expect(promptAction('/stuck', {}).send).toBe(false);
    expect(promptAction('/revive a b', { send: '1' }).send).toBe(false);
  });
  it('reads data-chat-agent: agy only when it says agy', () => {
    expect(promptAction('x', { agent: 'agy' }).agent).toBe('agy');
    expect(promptAction('x', { agent: 'other' }).agent).toBe('claude');
    expect(promptAction('x', {}).agent).toBe('claude');
  });
});

describe('a tap away from the open drawer', () => {
  const down = { pointerType: 'touch', x: 100, y: 100, t: 0 };
  const up = (more = {}) => ({ x: 102, y: 101, t: 200, away: true, ...more });
  it('closes it for a short touch outside the drawer', () => {
    expect(isTapAway(down, up())).toBe(true);
    expect(isTapAway({ ...down, pointerType: 'pen' }, up())).toBe(true);
  });
  it('leaves it for the mouse, a swipe, a long press (selecting text) or a touch on the drawer or its buttons', () => {
    expect(isTapAway({ ...down, pointerType: 'mouse' }, up())).toBe(false);
    expect(isTapAway(down, up({ y: 140 }))).toBe(false);
    expect(isTapAway(down, up({ t: 900 }))).toBe(false);
    expect(isTapAway(down, up({ away: false }))).toBe(false);
    expect(isTapAway(null, up())).toBe(false);
  });
});

describe('the page line and the image line', () => {
  it('is the title and the path, at most the limit, with no control characters', () => {
    expect(pageLine('Import dashboard', '/tools/admin/')).toBe('Import dashboard (/tools/admin/)');
    const long = pageLine('T'.repeat(500) + '\n\u0001x', '/tools/admin/');
    expect(long.length).toBeLessThanOrEqual(PAGE_LIMIT);
    expect(long.endsWith('(/tools/admin/)')).toBe(true);
    expect(/[\u0000-\u001f]/.test(long)).toBe(false);
  });
  it('is what each page and its open sheets say is in view, outer first, hidden frames left out', () => {
    // stand-in windows: a page with a visible sheet (which has its own frame) and a hidden one
    const frame = (win, hidden = false) => ({ closest: () => (hidden ? {} : null), contentWindow: win });
    const page = (where, frames = [], dialogs = []) => ({
      lwWhere: where,
      document: { querySelectorAll: (sel) => (sel === 'iframe' ? frames : sel === 'dialog[open]' ? dialogs : []) },
    });
    const inner = page(() => 'step 5 · label 3');
    const sheet = page(() => 'Map editor', [frame(inner)]);
    const top = page(() => 'Book 01xx\n step maps', [frame(sheet), frame(page(() => 'old sheet'), true)]);
    expect(viewLine(top)).toBe('Book 01xx step maps › Map editor › step 5 · label 3');
  });
  it('names an open dialog by its heading, on a page that sets no line of its own', () => {
    const heading = (text) => ({ querySelector: () => ({ textContent: text }) });
    const sheet = {
      document: { querySelectorAll: (sel) => (sel === 'dialog[open]' ? [heading('Foe A: adjust'), heading('')] : []) },
    };
    const top = { lwWhere: () => 'Book 01xx', document: { querySelectorAll: (sel) => (sel === 'iframe' ? [{ closest: () => null, contentWindow: sheet }] : []) } };
    expect(viewLine(top)).toBe('Book 01xx › dialog open: Foe A: adjust');
  });
  it('skips a page that says nothing or throws, and keeps to the limit', () => {
    const broken = { lwWhere: () => { throw new Error('x'); }, get document() { throw new Error('cross-origin'); } };
    const top = { lwWhere: () => '', document: { querySelectorAll: () => [{ closest: () => null, contentWindow: broken }] } };
    expect(viewLine(top)).toBe('');
    const long = viewLine({ lwWhere: () => 'w'.repeat(1000), document: { querySelectorAll: () => [] } });
    expect(long.length).toBeLessThanOrEqual(VIEW_LIMIT);
    expect(viewLine(null)).toBe('');
  });
  it('reads a pasted image back out of a message', () => {
    expect(splitImages(`hello\n${imageLine('C:/x/a.png')}`)).toEqual({ text: 'hello', paths: ['C:/x/a.png'] });
  });
});
