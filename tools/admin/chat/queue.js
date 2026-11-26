/* Copied from SunDog `dash/src/lib/chat/queue.ts` (ADR 0048). Types stripped. Swaps: MESSAGE_LIMIT is read from
   ./limits.js, not a server file; a queued message may carry `agent: 'agy'` (only that one is kept, Claude is the
   default), so a message put in the box for agy and sent while a reply is running still goes to agy.

   Messages waiting for the reply in progress to finish, the way Claude Code queues what is typed while it works.

   Pressing Send while a reply is being written puts the message here instead of refusing it. When the reply ends
   on its own the drawer sends the first one into the same conversation, and the rest wait their turn. The server
   knows nothing of this: it still refuses a second live run in one conversation with 409 (rule 5).

   Nothing here touches the page. Each function takes the queue as it stands and gives back a new one, and the
   drawer keeps it in sessionStorage so moving between pages keeps it too. A row is { id, text, agent? }: `id`
   names the row, so its Remove button removes that one and not its twin. */
import { MESSAGE_LIMIT } from './limits.js';

/** Past this a message stays in the box. Twenty waiting messages is already a plan, not a queue. */
export const QUEUE_CAP = 20;

/** Long enough for any id the drawer makes, short enough that storage cannot bloat it. */
const ID_LIMIT = 64;

/** A message the server would refuse for its length is not worth holding for later. */
const fits = (text) => text !== '' && [...text].length <= MESSAGE_LIMIT;

const row = (id, text, agent) => (agent === 'agy' ? { id, text, agent } : { id, text });

export function enqueue(queue, text, id, agent = 'claude') {
  const message = text.trim();
  if (!fits(message) || queue.length >= QUEUE_CAP) return queue;
  return [...queue, row(id, message, agent)];
}

export function removeQueued(queue, id) {
  return queue.filter((item) => item.id !== id);
}

export function takeNext(queue) {
  const [next, ...rest] = queue;
  return { next: next ?? null, rest };
}

/**
 * A message that was taken to be sent and could not be, back at the front.
 *
 * Over the cap if it has to be: the person already sent it once, and losing it to a limit on what may wait is the
 * one outcome a queue exists to prevent.
 */
export function putBack(queue, item) {
  return [item, ...queue.filter((q) => q.id !== item.id)];
}

export function saveQueue(queue) {
  return JSON.stringify(queue.map(({ id, text, agent }) => row(id, text, agent)));
}

/**
 * A stored queue read back, dropping any row that is not one.
 *
 * Only an id, the text and an agent of 'agy' are kept, and the text is only ever written into the page as text. A
 * repeated id is dropped, because two rows answering to one Remove button would remove both.
 */
export function restoreQueue(raw) {
  if (!raw) return [];
  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];
  const kept = [];
  const seen = new Set();
  for (const one of value) {
    if (kept.length >= QUEUE_CAP) break;
    if (typeof one !== 'object' || one === null || Array.isArray(one)) continue;
    const { id, text, agent } = one;
    if (typeof id !== 'string' || !id || id.length > ID_LIMIT || seen.has(id)) continue;
    if (typeof text !== 'string' || !fits(text.trim())) continue;
    seen.add(id);
    kept.push(row(id, text.trim(), agent));
  }
  return kept;
}
