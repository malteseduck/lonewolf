Libraries the agent drawer (tools/admin/chat/, ADR 0048) loads, copied whole from npm so the dashboard
needs no node_modules served and no build step. Each keeps its licence header; the licence files are beside it.

marked.esm.js    marked 16.4.2 (lib/marked.esm.js), MIT licence: marked-LICENSE.md. https://github.com/markedjs/marked
purify.es.mjs    DOMPurify 3.5.0 (dist/purify.es.mjs), Apache 2.0 or MPL 2.0: dompurify-LICENSE.txt. https://github.com/cure53/DOMPurify

To update one, copy the same file from a newer npm release and change its version here.
