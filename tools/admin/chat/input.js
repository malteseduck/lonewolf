/* Copied from SunDog `dash/src/lib/chat/input.ts` (ADR 0048). Types stripped. Swaps: `skillAction` and `SkillChoice`
   left out (the skills list is not copied); `promptAction` also reads a button's `data-chat-agent`.

   What a keystroke in the message box means, and what a page's prompt button does. Separate from the drawer so
   the decisions that have bitten can be tested without a keyboard. */

/**
 * Whether this keystroke sends the message.
 *
 * Enter sends and Shift with Enter makes a new line, except while text is being composed. Dictation and every
 * non-Latin keyboard end a composition with Enter, and treating that one as Send cuts the sentence off mid word.
 * Browsers say so in two ways, `isComposing` and the key code 229, and old ones only set the second.
 * `event` is { key, shiftKey, isComposing?, keyCode? }.
 */
export function shouldSend(event) {
  if (event.isComposing || event.keyCode === 229) return false;
  return event.key === 'Enter' && !event.shiftKey;
}

/**
 * The element a click hands the drawer a prompt from, or nothing (rule 7).
 *
 * The page's `data-chat-prompt` hook acts only for a button, or something that says it is one with
 * `role="button"`. The attribute will sit on buttons inside table rows that also hold links, so a click that
 * landed on a link is always the link's, and a link that carries the attribute itself is still a link.
 */
export function promptSource(target) {
  if (typeof Element === 'undefined' || !(target instanceof Element)) return null;
  if (target.closest('a')) return null;
  const source = target.closest('[data-chat-prompt]');
  if (!(source instanceof HTMLElement)) return null;
  const isButton = source.tagName === 'BUTTON' || source.getAttribute('role') === 'button';
  return isButton ? source : null;
}

/** A slash command with nothing after it: `/stuck`, never `/revive Web UI`. */
const BARE_COMMAND = /^\/[a-z0-9-]+$/;

/**
 * Whether a button's prompt is sent at once or only placed in the box (rule 7). Returns { text, send, agent }.
 *
 * `options.send` is the button's `data-chat-send`. Only a bare slash command that asks for it
 * (`data-chat-send="1"`) sends: it names no record, so there is nothing for the person to check first. Anything
 * that names a record and anything with words after the command is placed in the box and waits for Send.
 * `options.agent` is the button's `data-chat-agent`: 'agy' picks agy for the next Send, anything else is Claude.
 */
export function promptAction(prompt, options = {}) {
  const text = prompt.trim();
  return { text, send: options.send === '1' && BARE_COMMAND.test(text), agent: options.agent === 'agy' ? 'agy' : 'claude' };
}
