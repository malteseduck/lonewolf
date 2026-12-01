# 0048. The dashboard's agent drawer: Claude runs from the dashboard's own pages, agy as its fallback, in place of Herdr

- Status: Accepted
- Date: 2026-11-26
- Amended: 2026-11-30

## Context

The two servers (8765 release, 8766 working copy) are moving to their own limited Windows user,
`svc-lonewolf`, which may change only `C:\Projects\lone-wolf`. Send to Herdr cannot work there: it
opens tabs in Herdr Desktop, in the owner's own signed-in desktop, which a background user cannot
reach. SunDog's dashboard already runs an agent drawer as its own limited user (`svc-sundog`), with
a fallback to agy when Claude hits its usage limit. The owner chose to copy it (2026-11-26).
The drawer sent only the page's title and path, so the agent could not tell which book, step, sheet
or label the owner meant by "this" (2026-11-30).

## Decision

- **The agent drawer** is a window on the dashboard for working with the agent, opened by an
  **Agent** button; it is called the agent, never "chat", wherever the owner reads it.
- **Every Send to Herdr button becomes Send to agent**, the map's step 7 repaint included; nothing
  opens Herdr afterwards. A button's prompt is placed in the drawer's box and waits for Send.
- **Copied from SunDog's drawer** (`C:\Projects\sundog\dash`), its hard rules kept with their
  numbers (`X-LoneWolf-Chat`, `LW_*`, `lw.chat.*`, `[lw-chat]`; code names keep SunDog's "chat");
  its tasks, initiatives, jobs page, game lock and `--chrome` option left out.
- **The server half is Python inside `tools/serve.py`** (`tools/chat/`, stdlib only), as
  `/api/chat/...`: one server, one scheduled job. The client is plain ES modules under
  `tools/admin/chat/`, with no build step; `marked` and `DOMPurify` are copied into
  `tools/admin/vendor/` with their licences.
- **On the dashboard** (`tools/admin/`), its sheets included, never on the player.
- **This machine and the iPad over Tailscale** may use it: its routes take SunDog's checks (the host
  one of this machine's names or `LW_EXTRA_HOSTS` on the server's port, the origin the same,
  `Sec-Fetch-Site` same-origin, the `X-LoneWolf-Chat: 1` header), not the `LOCAL` test of the other
  `/api/admin/` and `/api/map/` routes.
- **A run is Claude, or agy where a button asks for it** (step 7), picked from a fixed list, never
  free text. Claude always runs `--permission-mode auto --permission-prompts none`; argv only, the
  message last after `--`. **When Claude refuses for its usage limit, the run continues on agy**;
  never on any other failure.
- **Each message says where the owner is looking**: beside the page's title and path, a line of
  what is in view, which the dashboard and the sheet mounted in it report (the book and step, the sheet
  or dialog open, the step, round and label in the map editor, the enemy pointed at), in ids and
  short names, never the book's text, in the system prompt like the page (owner, 2026-11-30).
- One live run per conversation, two across the server (`LW_MAX_RUNS`), then a queue. Only sessions
  this server started may be resumed (git-ignored `.chat-sessions.json`). A run outlives the page.
  Everything a run writes stays inside the repository.
- **Plan usage shows in the drawer's header only** (not by the Agent tab), as SunDog's chips: Claude's 5-hour and 7-day windows
  (green to 50%, yellow to 90%, red above, the reset time on hover or tap), agy's while Claude is
  paused for its limit, from `GET /api/chat/usage`. The numbers are saved in the repository
  (git-ignored `.chat-usage.json`, `.chat-agy-usage.json`), not in the user's profile, so PFC does
  not share them. A run's rate-limit lines keep them current; when they are over 10 minutes old, one
  Haiku reply with no tools (or `agy -p /usage`) refreshes them, one at a time (owner, 2026-11-26).

## Consequences

- Send to Herdr's code (herdr.py, the dashboard's herdr.js), its tests and its `/api/admin/herdr` routes are gone.
- Step 7's round still counts as made when its picture `work/agy-<n>.png` appears, not when the
  run ends; Take it stays.
- Tests never start the real `claude` or `agy`: fakes stand in (`LW_CLAUDE`, `LW_AGY`).
- `docs/reference/dashboard.md` describes the drawer; `docs/reference/map-upscale.md` its step 7 run.

## Changes

- 2026-11-30: each message carries what is in view (`window.lwWhere`, `tools/admin/chat/where.js`)
  beside the page line (owner).
- 2026-11-30: the sheets are part of the dashboard's page, not framed pages (ADR 0021), so the
  drawer no longer looks into frames.
