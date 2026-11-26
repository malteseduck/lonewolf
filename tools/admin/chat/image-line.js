/* Copied from SunDog `dash/src/lib/chat/image-line.ts` (ADR 0048). Types stripped; no other change.

   The `[Pasted image: <path>]` line a message carries for each pasted image, and the reading of it back out
   (tools/chat/image.py saves the file). The drawer's client uses this to show thumbnails instead of the path. */

/** The line the client puts in the message for one saved image. */
export function imageLine(path) {
  return `[Pasted image: ${path}]`;
}

const LINE = /^\[Pasted image: (.+)\]$/;

/** A saved image's file name: `<stamp>-<8 hex>.<ext>` (tools/chat/image.py). */
export const IMAGE_NAME = /^\d{8}T\d{6}-[0-9a-f]{8}\.(png|jpg|gif|webp)$/;

/** The message's text without its image lines, and the image paths in order: { text, paths }. */
export function splitImages(message) {
  const paths = [];
  const kept = [];
  for (const line of message.split('\n')) {
    const hit = LINE.exec(line.trim());
    if (hit) paths.push(hit[1]);
    else kept.push(line);
  }
  return { text: kept.join('\n').trim(), paths };
}

/** Where the drawer loads a saved image from (GET /api/chat/image). */
export function imageUrl(path) {
  return `/api/chat/image?path=${encodeURIComponent(path)}`;
}
