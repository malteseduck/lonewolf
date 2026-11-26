# Plan: a chat drawer for the dashboard, in place of Herdr

Written 2026-11-26 from the PFC session that set up the limited Windows users. To run from a Lone
Wolf session: read this, then `AGENTS.md`, `docs/adr/README.md`, ADR 0036, ADR 0004 and ADR 0021.
Delete this file when the work is done (its outcome lives in the ADR and `docs/reference/`).

## Why

Lone Wolf's two servers (8765 release, 8766 dev) are moving to their own limited Windows user,
`svc-lonewolf`, which may change only `C:\Projects\lone-wolf` (PFC's `docs/install/service-users.md`).
**Send to Herdr cannot work there**: it opens tabs in Herdr Desktop, in the owner's own signed-in
desktop, which a background user has no access to. So every button that sends to Herdr sends to a
chat drawer instead, served by `tools/serve.py` itself and running `claude -p` as whichever user runs
the server. SunDog's dashboard already has such a drawer and runs it as `svc-sundog`; copy it.

## What the owner already decided (2026-11-26, in the PFC session)

- **Every Herdr button goes to the drawer.** Nothing still opens Herdr afterwards; `tools/herdr.py`,
  `tools/admin/herdr.js` and their tests are removed.
- **That includes the map's step 7 repaint**, which runs on agy (Antigravity) today: its button sends
  to the drawer too, as a run on agy.
- **The drawer keeps the fallback**: when Claude refuses for its usage limit, the run continues on agy,
  as SunDog's and PFC's drawers do. Never on an ordinary failure.
- **Copy SunDog's drawer**, not PFC's: it is the closest to Lone Wolf (a project dashboard, agy
  fallback, two-run cap, runs as a limited user). **Leave out its tasks and initiatives**: Lone Wolf
  is nearly done and has the book steps for that.

## Decisions still to put to the owner (phase 0)

Ask with `AskUserQuestion`, then record the answers in ADRs as approved diffs (AGENTS.md: show the
diff, then wait). Recommended answer first.

| # | Question | Options |
|---|---|---|
| 1 | Where does the drawer's server half live? | A) Python, inside `tools/serve.py` (one server, one scheduled job for `svc-lonewolf`, stdlib only, as the admin jobs already run scripts) · B) a Node server beside it on its own port, the SunDog files copied nearly as they are (a second process and job, and a build step for its client) |
| 2 | Which pages get the drawer? | A) every dashboard page under `tools/admin/` and `tools/map-editor.html`, not the player · B) the dashboard's home page only |
| 3 | Who may use it? | A) this machine only, like every other `/api/admin/` and `/api/map/` route (`LOCAL` in `tools/serve.py`) · B) also the iPad over Tailscale (8766 is open to it), with SunDog's origin and header checks |
| 4 | Where are the decisions recorded? | A) a new ADR "the dashboard's chat drawer", with ADR 0036 and ADR 0004 amended where they name Herdr · B) amend ADR 0021 (dashboard pages) only |

## What to copy, and what to leave out

The source is `C:\Projects\sundog\dash`: `src/lib/chat/`, `src/lib/fallback.ts`, `src/lib/proc.ts`,
`src/pages/api/chat/`, `src/components/ChatDrawer.astro`, `src/scripts/chat-client.ts`, and the
`chat-*.test.ts` tests. Its `dash/AGENTS.md` "Chat (hard rules)" section lists the rules; keep each
one and its number, with `X-SunDog-Chat` renamed `X-LoneWolf-Chat`, `SUNDOG_*` renamed `LW_*`,
`sundog.chat.*` storage keys renamed `lw.chat.*`, and the `[sundog-chat]` log tag renamed `[lw-chat]`.
Each copied file's header names its SunDog source, as SunDog's name PFC's.

| Keep | Leave out |
|---|---|
| Header and same-origin checks on every chat route (rule 1) | The tasks drawer, task worktrees (`.worktrees/<id>`) and `src/lib/tasks/` |
| argv only, no shell, the message last after `--` (rule 2) | Initiatives, plans and the jobs page (`jobs-client.ts`, `plans*.ts`) |
| `--permission-mode auto --permission-prompts none`, always (rule 3) | The game lock (`canStart`) and the `--chrome` option |
| Only sessions this server started may be resumed: `.chat-sessions.json`, git-ignored (rule 4) | The per-task runs list |
| One live run per conversation, two across the server, then a queue (rule 5, `LW_MAX_RUNS`) | |
| A prompt from a button is placed in the box and waits for Send (rule 7, `data-chat-prompt`) | |
| Sanitized Markdown replies, option-table buttons, Ask about this (selection) | |
| A run outlives the page: numbered event log, server-sent events, attach and resume | |
| Message queue, Stop, pasted images (git-ignored `.chat-images/`) | |
| Usage-limit fallback to agy, and agy's stream-json events (`fallback.ts`, `events.ts`) | |
| Children end with the server; child output to the server log, never the page | |

If phase 0 picks Python (1A), the server half is ported to Python modules under `tools/chat/`
(stdlib: `subprocess`, `threading`, `json`), wired into `Handler.do_GET` and `do_POST` in
`tools/serve.py` as `/api/chat/...`. The client half becomes plain ES modules under
`tools/admin/chat/` with their types stripped (no build step, as for the rest of the dashboard), and
the drawer's markup and styles come from one module that adds them to the page, instead of an Astro
component. `marked` and `DOMPurify` are copied into `tools/admin/vendor/` with their licence headers,
so the dashboard does not depend on `node_modules` being served.

## The Herdr buttons, one by one

| Today | After |
|---|---|
| Dashboard book step: **Send to Herdr** beside Copy prompt (`tools/admin/admin.js`, `PROMPTS` in `prompts.js`) | **Send to chat**: the same prompt in the drawer, waiting for Send |
| When Claude in Herdr finishes, the dashboard reloads the status (`resumeHerdr`, `herdrDone`) | When a drawer run started from that button ends, the page reloads the status (a run-ended hook the page registers) |
| Fight pictures: **Send to Herdr...** on one card and on the ticked cards (`tools/admin/fights.html`) | **Send to chat**, same prompt |
| Map editor: **Send to Herdr** for the Claude request (`copyClaude(true)`) | **Send to chat**, same request |
| Map step 7: **Send to Herdr** opens agy with the example pair, the lettered map and `prompt-<n>.txt`, saving `work/agy-<n>.png`, followed in a panel (`sendAgy`, `followHerdr`) | **Send to chat** on agy: the drawer starts the run on agy instead of Claude (the button sets the agent; the message names the three pictures by path and where to save the result). The round's picture, not the run, still says it is done; **Take it** stays |
| `GET/POST /api/admin/herdr*` and `/api/map/<book>/agy/<n>` (POST) in `tools/serve.py` | Removed. `GET /api/map/<book>/agy/<n>` and `.../take` stay if step 7 still reads `work/agy-<n>.png` |

Picking agy for a run is new: SunDog's drawer reaches agy only through the fallback. Add it as a run
option the server checks against a fixed list (`claude`, `agy`), like the model name, never free
text, and keep rules 2 and 3 for it (agy's own argv built the same way, from `fallback.ts`). Step 7's
run also passes `--add-dir data/projectaon`, as `_map_agy` does today, and its message is
`agy_text()` unchanged.

**Headless agy can make the picture (tested 2026-11-26, from PFC).** `agy --output-format stream-json
-p=<message>`, with no Herdr tab and no interactive session, made a picture with the Gemini image
model and saved it at the path the message named (1024 x 1024). What the test showed:

- agy has no image tool of its own in print mode: it reached the image model through
  `invoke_subagent`. Its stream shows that as a subagent call; the drawer shows it like any tool.
- **It tried to draw the picture with code first** (a PowerShell `System.Drawing` command, which
  failed), although the message said not to. `agy_text()` says so too; keep it. The round's picture
  is still what the owner judges before **Take it**, so a drawn picture is caught there.
- `--mode auto` is refused for this account ("not available ... continuing in the default mode"),
  and the default mode still ran its tools with no prompt. SunDog's fallback passes `--mode auto`;
  copy it as is (harmless), but don't count on it.
- **Not yet tested: pictures as input.** The test made a picture from words alone. Step 7 gives the
  image model three pictures (the example pair and the lettered map). Before step 4, run one real
  round from the command line (`agy --output-format stream-json --add-dir data/projectaon
  -p=<agy_text() for a book whose round has a prompt>`) and check that `work/agy-<n>.png` is a
  repaint of that map. If agy can't pass pictures to the image model headless, ask the owner before
  going on: step 7 would keep only its by-hand Gemini path.

## Steps

Test first throughout (AGENTS.md): each step starts with the failing test that states it. Port
SunDog's `chat-*.test.ts` to pytest for the server half (with a fake `claude` and a fake `agy`, both
small Python scripts that print stream-json) and to vitest for the client half.

0. **Decisions** (owner): the four questions above; then the ADR diffs, approved.
1. **Server, part 1**: the route guard (rule 1, and rule 3 of the questions above), the argv builder
   for Claude and agy (rules 2, 3), the sessions file (rule 4). Tests from `chat-guard`, `chat-args`,
   `chat-sessions`.
2. **Server, part 2**: the runner (cap, queue, timeout, stop, children ended with the server), the
   event parser for both agents, the usage-limit fallback, server-sent events with attach, pasted
   images. Tests from `chat-runner`, `chat-events`, `chat-fallback`, `chat-frames`, `chat-route`,
   `chat-image`.
3. **Client**: the drawer module and the copied client modules (input, queue, resume, markdown,
   options, ask, prompts, transcript), on the pages phase 0 picked. Tests from the matching
   `chat-*.test.ts`. Check it in the browser at `http://localhost:8766/tools/admin/`.
4. **The buttons**: every row of the table above, then remove `tools/herdr.py`, `tools/admin/herdr.js`,
   `tests/py/test_herdr.py` and the Herdr routes. Check each button in the browser: the prompt lands
   in the drawer and waits; Send runs it; step 7 runs on agy and its picture appears.
5. **Per-user paths**: check `tools/serve.py` and the new code for anything tied to the owner's
   profile (`~`, `%TEMP%`, `%LOCALAPPDATA%`, a Herdr or agy path): everything a run writes stays inside
   `C:\Projects\lone-wolf`. `claude` and `agy` are found on PATH (or `LW_CLAUDE`, `LW_AGY`).
6. **Docs**: `docs/reference/dashboard.md` (the Send to Herdr section becomes the drawer's),
   `docs/reference/map-upscale.md`, `docs/reference/architecture.md`, `docs/reference/harness.md`,
   `tools/serve.py`'s docstring, and `.gitignore` for `.chat-sessions.json` and `.chat-images/`.
7. **Checks**: `npm test`, `uv run --project tools python -m pytest`, `python tools/docs_check.py`,
   `python tools/check_all.py`; then the owner's go-ahead to commit and merge (ADR 0041).

## After it lands (PFC side, not this repo)

Tell the owner the drawer is in; the PFC brief `notes/briefs/windows-service-users.md` then runs the
Lone Wolf tier from PFC: a `users.svc-lonewolf` entry in `automations/windows/servers.json`
(`modify: ["C:\\Projects\\lone-wolf"]`, `ghRepo: "malteseduck/lonewolf"`), `runAs` on both Lone
Wolf servers, `setup-service-user.ps1 -User svc-lonewolf`, the sign-ins, then `-Finish`.
