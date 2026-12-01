# Tools and the dashboard

Rules for work on the importer, the checkers and the dashboard. The root `AGENTS.md` applies as well
(every run through uv, ADR 0037). `docs/reference/importer.md` is the importer,
`docs/reference/dashboard.md` the dashboard, its jobs and endpoints.

- **After changing the importer**, re-run `tools/import_projectaon.py <book>` (the page loads the
  generated `book.js`), then `tools/check_all.py`.
- **A tool prints counts and ids, never the book's text**, and writes what it makes from the book
  under `data/projectaon/`.
- **A new tool or dashboard job** gets its tests in `tests/py/` (or `tests/` for Node), with stand-in
  data, and its line in `docs/reference/architecture.md` and the reference doc of its area.
- **Dashboard pages** (`admin/`): every colour comes from the custom properties at the top of
  `admin/admin.css`. Never use `window.prompt`: the owner runs the dashboard in the desktop app's
  browser pane, where it shows nothing; ask with an in-page `<dialog>`, as `ask()` in
  `admin/fights.html` does.
- A Python package is added with `uv add --project tools <name>`; this PC's TLS needs `--system-certs`.

## Agent drawer (hard rules)

`POST /api/chat` (`chat/`, `admin/chat/`, ADR 0048) starts a process that can edit this repository, so these
hold. The numbers are SunDog's, whose drawer this is copied from; a copied file's header names its source.

1. **Only the drawer's own pages start, stop or read a run.** `chat/guard.py` refuses (403, nothing started)
   unless `Host` is this machine (loopback, its name, its `.ts.net` name, or `LW_EXTRA_HOSTS`) on the server's
   port, `Origin` (when sent) is http:// on one of those, `Sec-Fetch-Site` (when sent) is same-origin or none,
   and `X-LoneWolf-Chat: 1` is present. These routes are not `LOCAL`-only: the iPad may use them.
2. **No shell.** An argv list only, the repository root as the working directory, `LW_WEB_CHAT=1` added; the
   message last, after `--` (Claude) or as one `-p=` element (agy). A `.cmd`/`.bat` program is refused.
3. **`--permission-mode auto --permission-prompts none`, always.** Never `bypassPermissions` or
   `--dangerously-skip-permissions`; the message never changes the mode. The agent is `claude` or `agy`, from a
   fixed list.
4. **Only sessions this server started are resumed** (`.chat-sessions.json`, git-ignored).
5. **One live run per conversation, `LW_MAX_RUNS` (2) across the server**, then a queue (429 when full). A run
   ends only on Stop, after 30 minutes, or with the server; a page going away stops nothing.
6. **Error text to the page is fixed wording**; the detail goes to the server log on a `[lw-chat]` line.
7. **A prompt from a button is placed in the box and waits for Send** (`data-chat-prompt`, `lwAgent.put`).
8. **Reply text is sanitized** (DOMPurify, in the client's markdown module) before it enters the page.
9. (SunDog's response-header rule: the dashboard sends no policy of its own.)
10. **The page goes in the system prompt** (`--append-system-prompt`), never inside the message, and so does
    what is in view (`window.lwWhere`, `admin/chat/where.js`): ids and short names, never the book's text.
11. **Tests never start the real `claude` or `agy`**: `tests/py/fixtures/fake_claude.py` and `fake_agy.py`
    through `LW_CLAUDE` and `LW_AGY`. A real run spends the owner's quota.
12. **A reply outlives the page**: a numbered event log per run, read again through `/api/chat/attach`.

Everything a run writes stays in the repository: the sessions file, `.chat-images/`, Claude's usage-limit
pause (`.chat-claude-limited.json`) and the usage chips' snapshots (`.chat-usage.json`, `.chat-agy-usage.json`),
never the user's profile. When Claude refuses for its usage limit the run
goes on with agy, never on any other failure (`chat/fallback.py`).
