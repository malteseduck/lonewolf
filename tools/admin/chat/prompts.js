/* After SunDog `dash/src/lib/chat/prompts.ts` (ADR 0048). Types stripped. Swaps: SunDog's own templates (plan step,
   failed job, debug note, task review) are not copied; the Lone Wolf dashboard's prompts are in
   tools/admin/prompts.js and the map editor's own code, and reach the drawer through `data-chat-prompt` buttons.

   A prompt that names a record is only ever placed in the box; the person reads it and presses Send (rule 7,
   `promptAction`). Only a bare slash command whose button also carries `data-chat-send="1"` sends at once, and
   `COMMANDS` is empty: nothing is sent unread. */

/** Templates that name a record, `{key}` filled by `chatPrompt`. None are shared across pages yet. */
export const PROMPTS = {};

/** Slash commands with nothing to add. Empty on purpose (see the header). */
export const COMMANDS = {};

/**
 * A template with each `{key}` replaced by that value from the record. One pass, so a value that itself holds
 * `{id}` stays as typed; a value is written on one line; a placeholder with no value throws, so a page cannot put
 * a prompt with a hole in it in front of the person.
 */
export function chatPrompt(template, record) {
  return template.replace(/\{(\w+)\}/g, (_, key) => {
    const value = record[key];
    if (value === undefined) throw new Error(`chatPrompt: no value for {${key}}`);
    return String(value).replace(/\s+/g, ' ').trim();
  });
}
