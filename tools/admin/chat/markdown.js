/* Copied from SunDog `dash/src/lib/chat/markdown.ts` (ADR 0048). Types stripped. Swaps: `marked` and DOMPurify come
   from tools/admin/vendor/ (copied there with their licences); SunDog's `reference/` pictures through
   /api/ref-image become this server's own `data/` pictures, served as they are (localPicture).

   A reply turned into HTML the drawer can show (rule 8).

   The text comes from a model that has just read this person's files and, often enough, a page on the internet. It
   is not trusted, whatever it says about itself, so it goes through `marked` and then through DOMPurify before it
   reaches the page, and this module is the only place that turn happens.

   What is taken out, and why:

   - `script`, `iframe`, `object`, `embed`, `form`, `input`, `style`, and every event handler attribute: a reply may
     not run code or ask this person to type into it.
   - every image but a picture under this server's own `data/`: a model supplied image URL is a request to
     somebody else's server that says when this page was open, so the alt text is shown in brackets instead.
   - a link that is not http or https: the href goes and the words stay, so `javascript:` and `data:` cannot be
     clicked.
   - `class`, `id`, `name`, `style`, `src` (but on nothing a reply can use), `srcset`, `background`, `formaction`,
     `ping`, and every data attribute, so a reply cannot draw itself a refusal box or take over an id the drawer
     uses.

   Tool output and error text never come through here. Those are written with `textContent`, which cannot be
   markup at all. */
import DOMPurify from '../vendor/purify.es.mjs';
import { Marked } from '../vendor/marked.esm.js';

/** Text going into HTML as text. The sanitizer would drop the markup; this keeps the characters. */
function escape(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// A picture under the repo's data/: a Windows or repo path, or this server's address. Nothing up a folder.
const LOCAL = /^(?:[a-zA-Z]:[\\/](?:.*?[\\/])?|\/|\.\/)?(data[\\/].+\.(?:png|jpe?g|webp|gif))$/i;

/** The same-origin src for a reply's picture, or null when it may not be shown. */
export function localPicture(href) {
  let h = (href || '').trim();
  try {
    const u = new URL(h, document.baseURI);
    if (/^https?:$/.test(u.protocol) && /^https?:/i.test(h)) {
      if (u.origin !== new URL(document.baseURI).origin) return null;
      h = decodeURIComponent(u.pathname);
    }
  } catch { /* a Windows path is no URL */ }
  const m = LOCAL.exec(h);
  if (!m || m[1].split(/[\\/]/).includes('..')) return null;
  return '/' + m[1].replace(/\\/g, '/').split('/').map(encodeURIComponent).join('/');
}

/** An <img> src the sanitizer keeps: a data/ picture as above, or one pasted into the drawer. */
function keptSrc(src) {
  try {
    const u = new URL(src, document.baseURI);
    return u.origin === new URL(document.baseURI).origin && (u.pathname.startsWith('/data/') || u.pathname === '/api/chat/image');
  } catch {
    return false;
  }
}

const marked = new Marked({
  gfm: true,
  // A reply is written the way a person types, so one newline is one line break.
  breaks: true,
  renderer: {
    image({ href, text }) {
      const src = localPicture(href);
      return src ? `<a href="${escape(src)}"><img src="${escape(src)}" alt="${escape(text || 'image')}"></a>`
        : escape(`[${text || 'image'}]`);
    },
  },
});

const CLEAN = {
  USE_PROFILES: { html: true },
  FORBID_TAGS: [
    'style', 'script', 'iframe', 'form', 'input', 'object', 'embed', 'picture', 'source',
    'video', 'audio', 'canvas', 'textarea', 'button', 'select', 'option', 'link', 'meta', 'base',
  ],
  // class, id, and name go because the drawer's own look is class driven: with them a reply can draw itself a
  // refusal box, an error box, or a bubble that reads as the person's own words, and can take over an id this
  // script looks up.
  FORBID_ATTR: ['style', 'class', 'id', 'name', 'srcset', 'background', 'formaction', 'ping'],
  ALLOW_DATA_ATTR: false,
};

let hooked = false;

/**
 * Link handling, run after DOMPurify has finished with the attributes.
 *
 * It reads the href that survived and decides from the resolved protocol, rather than from how the text begins,
 * because `java\tscript:` and a stack of slashes are both ways to write something that looks relative and is not.
 */
function addLinkHook() {
  if (hooked) return;
  hooked = true;
  DOMPurify.addHook('uponSanitizeElement', (node, data) => {
    // Only a local picture stays (the renderer's own); raw html's others go.
    if (data.tagName === 'img' && node instanceof Element && !keptSrc(node.getAttribute('src') ?? '')) node.remove();
  });
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (!(node instanceof Element)) return;
    if (node.tagName !== 'IMG') node.removeAttribute('src');
    if (node.tagName !== 'A') return;
    const href = node.getAttribute('href');
    if (href === null) {
      // DOMPurify already took an href it recognized as unsafe; the words stay, and nothing about where the link
      // would have opened stays with them.
      node.removeAttribute('target');
      node.removeAttribute('rel');
      return;
    }
    let protocol = '';
    try {
      protocol = new URL(href, document.baseURI).protocol;
    } catch {
      protocol = '';
    }
    if (protocol === 'http:' || protocol === 'https:') {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    } else {
      // Words with no link, so nothing about where it would have opened stays either.
      node.removeAttribute('href');
      node.removeAttribute('target');
      node.removeAttribute('rel');
    }
  });
}

/** One reply, as HTML that is safe to put in the page. */
export function renderMarkdown(source) {
  if (!source) return '';
  addLinkHook();
  const html = marked.parse(source, { async: false });
  return DOMPurify.sanitize(html, CLEAN);
}
