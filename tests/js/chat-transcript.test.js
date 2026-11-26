// The drawer's transcript reducer (tools/admin/chat/transcript.js, ADR 0048), ported from SunDog's test.
import { describe, expect, it } from 'vitest';
import {
  ITEM_CAP, addUser, applyEvent, dropUser, errorText, finishTurn, keyOf, newTranscript, resendOffer, statusOf, validItems,
} from '../../tools/admin/chat/transcript.js';

const run = (events) => events.reduce(applyEvent, newTranscript());
const tool = (id, name, summary, writes = false) => ({ kind: 'tool', id, name, summary, writes });
const result = (id, ok, text) => ({ kind: 'tool_result', id, ok, text });
const done = (ok, denied = []) => ({ kind: 'done', ok, text: '', turns: 1, ms: 10, denied });

describe('applyEvent', () => {
  it('keeps the session id and model and adds no item for it', () => {
    const state = run([{ kind: 'session', id: 'abc', model: 'agy' }]);
    expect([state.sessionId, state.model, state.items]).toEqual(['abc', 'agy', []]);
  });
  it('gathers text deltas into one block, and starts a new one after a tool line', () => {
    const state = run([{ kind: 'text', delta: 'one ' }, { kind: 'text', delta: 'two' }, tool('t1', 'Bash', 'ls'), { kind: 'text', delta: 'after' }]);
    expect(state.items.map((i) => i.kind)).toEqual(['assistant', 'tool', 'assistant']);
    expect(state.items[0].text).toBe('one two');
  });
  it('finishes each tool line on its own result, and holds a result that arrives first', () => {
    const state = run([tool('t1', 'Bash', 'a'), tool('t2', 'Read', 'b'), result('t2', false, 'no'), result('t1', true, 'yes')]);
    expect(state.items.map((i) => [i.status, i.result])).toEqual([['ok', 'yes'], ['failed', 'no']]);
    const early = run([result('t1', true, 'yes'), tool('t1', 'Bash', 'a')]);
    expect(early.items[0]).toMatchObject({ status: 'ok', result: 'yes' });
    expect(early.waiting).toEqual({});
  });
  it('marks a refused call refused, and lists the refusals once', () => {
    const state = run([tool('t1', 'Bash', 'x'), result('t1', false, 'denied'), done(true, [{ id: 't1', tool: 'Bash', summary: 'x' }])]);
    expect(state.items[0].status).toBe('refused');
    expect(state.items.filter((i) => i.kind === 'refusals')).toHaveLength(1);
  });
  it('says changed only when a tool that writes ran and worked, in this turn', () => {
    expect(run([tool('t1', 'Edit', 'f', true), result('t1', true, ''), done(true)]).items.at(-1).changed).toBe(true);
    expect(run([tool('t1', 'Edit', 'f', true), result('t1', false, ''), done(true)]).items.at(-1).changed).toBe(false);
    expect(run([tool('t1', 'Read', 'f'), result('t1', true, ''), done(true)]).items.at(-1).changed).toBe(false);
  });
  it('shows a result with no call as a line of its own when the turn ends', () => {
    const state = run([result('gone', false, 'nope'), done(true)]);
    expect(state.items[0]).toMatchObject({ kind: 'tool', id: 'gone', name: '', status: 'failed' });
  });
  it('never changes the state it was given', () => {
    const first = addUser(newTranscript(), 'hello');
    applyEvent(first, { kind: 'text', delta: 'hi' });
    expect(first.items).toHaveLength(1);
  });
});

describe('finishTurn', () => {
  it('says so when the stream ended with no done, and keeps a real ending', () => {
    expect(finishTurn(run([{ kind: 'text', delta: 'half' }]), 'ended').items[1]).toEqual({ kind: 'error', text: 'The reply ended unexpectedly.' });
    const ended = run([{ kind: 'text', delta: 'all' }, done(true)]);
    expect(finishTurn(ended, 'ended').items).toEqual(ended.items);
  });
  it('names the stop', () => {
    expect(finishTurn(run([{ kind: 'text', delta: 'p' }]), 'stopped').items.at(-1)).toMatchObject({ kind: 'note', stopped: true });
  });
});

describe('statusOf', () => {
  it('reads Ready, Thinking and Running', () => {
    expect(statusOf(newTranscript(), { live: false })).toEqual({ text: 'Ready', tone: 'ready' });
    expect(statusOf(run([]), { live: true }).text).toBe('Thinking...');
    expect(statusOf(run([tool('t1', 'Bash', 'x')]), { live: true }).text).toBe('Running: Bash');
  });
  it('counts refusals, reads Stopped, and Not sent for a message the server refused', () => {
    expect(statusOf(run([done(true, [{ id: 'a', tool: 'B', summary: 's' }])]), { live: false }).text).toBe('Refused 1 action');
    expect(statusOf(finishTurn(run([{ kind: 'text', delta: 'p' }]), 'stopped'), { live: false }).text).toBe('Stopped');
    expect(statusOf(newTranscript(), { live: false, notSent: true }).text).toBe('Not sent');
    expect(statusOf(run([{ kind: 'error', message: 'x' }]), { live: false }).tone).toBe('error');
  });
});

describe('the item cap, resend and stored items', () => {
  it('keeps the newest items and counts what it dropped so every item keeps its key', () => {
    let state = newTranscript();
    for (let n = 0; n < ITEM_CAP + 5; n++) state = addUser(state, `m${n}`);
    expect(state.items).toHaveLength(ITEM_CAP);
    expect(state.base).toBe(5);
    expect(keyOf(state, 0)).toBe(5);
  });
  it('offers to send again only the message of a turn that never finished', () => {
    const state = addUser(newTranscript(), 'ask');
    expect(resendOffer(state, 'ask')).toBe('ask');
    expect(resendOffer(state, 'other')).toBeNull();
    expect(resendOffer(applyEvent(state, done(true)), 'ask')).toBeNull();
    expect(resendOffer(state, null)).toBeNull();
  });
  it('takes back a message the server never accepted, only when it is the last line', () => {
    const state = addUser(newTranscript(), 'ask');
    expect(dropUser(state, 'ask').items).toEqual([]);
    expect(dropUser(applyEvent(state, { kind: 'text', delta: 'x' }), 'ask').items).toHaveLength(2);
  });
  it('reads stored items back, dropping what is not one', () => {
    const kept = validItems([{ kind: 'user', text: 'a' }, { kind: 'tool', id: 'i', name: 'n', summary: 's', status: 'ok', result: 'r' }, { kind: 'bogus' }, { kind: 'user', text: 5 }, 'x', null]);
    expect(kept.map((i) => i.kind)).toEqual(['user', 'tool']);
    expect(kept[1].writes).toBe(false);
    expect(validItems('nope')).toEqual([]);
  });
  it('names where the server log is when an error points at it', () => {
    expect(errorText('Broke. The server log has the details.')).toContain('[lw-chat]');
    expect(errorText('Plain.')).toBe('Plain.');
  });
});
