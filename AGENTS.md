# Lone Wolf player

A personal-use player for the Lone Wolf gamebooks, styled after *Lone Wolf HD Remastered*.
Plain HTML/CSS/JS, no build step, no dependencies to install for the player.

Before changing behaviour, art, or a tool's output, read `docs/spec.md` (intent), the index in
`docs/adr/README.md` and the rulings in `docs/adr/rulings.md` for the area you touch (a book's
readings before working on that book). ADRs and rulings are the owner's decisions and binding: never
reverse or work around one without the owner's say-so in chat. Cite them as "ADR NNNN" or "ruling Rn".
`docs/reference/` describes the code as it is. In a new session, read `docs/plan.md` first.

**The spec, the ADRs and the rulings change only on the owner's approval of the diff.**

- **Warn first.** When a request goes against `docs/spec.md`, an ADR or a ruling, say so before doing
  any of the work: name the record, say what it decides and how the request differs, and ask whether
  the owner really wants it changed. Do nothing that depends on the change until they answer.
- **Show the diff, then wait.** Before writing to `docs/spec.md` or anything in `docs/adr/` (the
  index included), show the owner the exact diff in chat as a ```` ```diff ```` block (the question
  tool shows no colour), with the answers listed under it as text (for example: **Yes, write it** /
  **Change it**), and end the reply there; wait for an explicit yes to that diff. In the agent
  drawer the answers are the closing `# | Question | Options` table (below), so they show as buttons
  under the diff, for example `A) Yes, write it · B) Change it`. Do not use the
  question tool for it: its box appears before the reply's text and hides the diff.
  Talk about the idea, agreement in passing, or "sounds good" to something else is not approval. A
  diff changed after approval is shown again.
- **Ask with the question tool.** Any other question the owner must answer before work goes on (a
  choice, a go-ahead, a warning) is asked with `AskUserQuestion`, so it stands out, not left in prose.
  In the dashboard's agent drawer that tool is off: the reply ends instead with a Markdown table
  `# | Question | Options`, each option short and written `A) words · B) words` (`(pick any)` in the
  question for several picks), which the drawer turns into buttons (`tools/admin/chat/options.js`).
- This holds for every agent and every pass, the `repo-maintenance` skill and subagents included: a
  fix it finds in these files is proposed as a diff, never applied unasked.

## What is live

The player is the page at the project root: `index.html`, `main.js`, `plates.js`, `maps.js` and their
modules. `prototypes/` and the `shared/` files only they use (`art.js`, `battle.js`, `flow.js`,
`book-demo.js`) are historical (ADR 0002): do not read, mention, run, check or change them. A change
to `shared/` is checked against the player only. The devices are the iPad, mainly, and the PC;
phones are not supported (ruling R12).

## How to run

**Every Python run goes through uv** (ADR 0037), tools and one-off scripts alike, never plain
`python` or the venv's exe: `python tools/x.py` in this file means
`uv run --project tools python tools/x.py`, from the project root. Tell subagents the same. Add a
package with `uv add --project tools <name>`, never `uv pip install`.

- A fresh checkout: `uv run --no-project python tools/setup.py install all` (the venv and npm
  packages; `setup.py` alone runs with `--no-project`).
- `python tools/serve.py` serves http://localhost:8766/. The page must be served, as `main.js` is an
  ES module. The owner keeps it running for the dashboard: if port 8766 is already listening, use it.
  Otherwise start `uv run --project tools python tools/serve.py 8766 --bind 127.0.0.1` in a Terminal
  panel tab (`run_in_terminal`), never with `preview_start` (the app stops those with the session), and
  never stop it yourself; open the browser pane at the URL.
- The import dashboard is http://localhost:8766/tools/admin/ (`docs/reference/dashboard.md`). Never
  press its gated buttons (download, import, re-import all, approve picture changes, release): those
  are the owner's go-ahead.
- Run `python tools/offline_check.py` after adding or moving a file the page loads.

## How to test

```sh
npm test
uv run --project tools python -m pytest
```

- Run both before committing. Each takes seconds (ADR 0022).
- **Test first**: a new rule or behaviour starts with the failing test that states it, a bug fix with
  a test that shows the bug. New main functionality (an engine rule, an importer reading, a tool or
  dashboard job, an item-table field) gets tests in the same piece of work; say in the report which.
  Test the main paths as the player or owner would see them, not every helper.
- Tests use stand-in data of their own, never book text, and need neither `data/projectaon/` nor the
  network nor a server.
- `python tools/check_all.py` (the dashboard's "Check everything") puts the real books through every
  script and both suites: run it after changing the importer, an item table, `about/`, or anything the
  books' data goes through.

**Verify in the browser**: drive the page and look at it. The console hook reaches a state:

```js
__lw.game            // the LW.Game in play: .hero, .s (state), .book, .go(id)
__lw.render()        // redraw after changing state by hand
__lw.BOOKS           // add a stand-in book here to test rules without real text
__lw.begin(id, fresh, anew)
```

`__lw.game.go('17'); __lw.render()` jumps to a section. The PC's browser saves are test data and may
be overwritten; never touch `backups/` or the backups API. A book's test play is driven in Node, the
page only spot-checks (ADR 0036).

## Hard rules

- **No book content in the repository or in your output.** Project Aon's text and images live in
  `data/projectaon/` (git-ignored) and nowhere else. Do not paste section text into code, comments,
  docs, commit messages or chat. When inspecting imported data, print counts and ids, not prose.
- **What of a book is committed** (ADR 0042): our item tables (`items/`), map label lists, styles and
  repaint prompts (`maps/<code>/`), every prompt our art is made from, descriptions (`about/`, never 8 of the book's words in a row:
  `tools/about_check.py`). AI-made pictures are not committed
  (`assets/plates/<code>/` is git-ignored). Anything copied or made from
  Project Aon's text or images stays in `data/projectaon/<code>/`. Borrowed art stays in git-ignored
  `art/` (links in `art/sources.json`, ADR 0038), reference images in git-ignored `data/reference/`.
- **Downloading a book needs the owner's go-ahead for that download**, naming the books and rough
  size; importing one is a separate ask. Which books stand where is in `docs/book-checklist.md`.
- **Automate only what is certain.** A rule that cannot be read reliably from the text stays text,
  with the by-hand controls (spec principles 2 and 3).
- **The books' rules** are in `docs/reference/rules-books.md`. Check a rule there before implementing
  it, and keep its Engine column true when the engine changes.
- **Mark a finished book step** with `python tools/book_status.py done <book> <step>` and report what
  it prints; it says NOT done, and why, if the files disagree.
- **No commit, push or release unasked.** Commit only when the owner asks; never push or run
  `tools/release.py` (ADR 0045).
- **Look**: no real-time 3D, no pixel art, no bright flat colour, no plain geometric shapes (spec 6.6).
  Images in the repo must be free to redistribute, with their source noted (as
  `assets/icons/README.txt` does); a new asset pack or font needs the owner's go-ahead.

## Conventions

- Code in `shared/` is classic scripts hanging functions on a global `LW` (except `ink.js`); the
  player's code at the root is ES modules. No bundler, no framework.
- Everything inside `.book` is sized in `em` off `--bw`, never px. All colour comes from the CSS
  custom properties at the top of `index.html`.
- HTML is built as template strings. Pass every piece of book or user text through `esc()`.
- Comments say why, briefly. Match the density of the file you are in.

## Subagents and sessions (ADR 0041)

The owner pays for every token. Hand work to a Sonnet subagent (`model: "sonnet"`) when it is
mechanical and big enough that it costs less there: running the importer or a checker and reporting
figures, re-imports, copying files, approved downloads, applying an edit already decided, broad
searches whose answer is a list. Give it exact commands, paths, what to report (figures and ids, not
dumps) and the hard rules that touch it. Keep on the main model: deciding what to change, reading the
books' rules, design, judging pictures, and anything the owner is waiting to discuss.

Work on a different topic, or independent of this session's, goes to a new session with a brief that
stands on its own, Sonnet or Opus by the work as above. It runs in its own worktree and branch,
commits only when the owner asks, then merges into `main` itself (conflicts resolved keeping both
sides, both suites run again).

## Maintaining the repository

- **A decision of the owner's** is recorded in the same piece of work, as `docs/adr/README.md` says
  (amend the topic's ADR, or add a ruling with the next free id), and any sentence of the spec it
  contradicts is brought into line: each as a diff the owner approves first (above).
- **Before committing**, search `docs/spec.md` for the subject of every ADR or ruling this work
  adds or amends, and for each behaviour it changes; propose a diff for any sentence it contradicts. A
  hook runs `tools/docs_check.py` on every `git commit` and blocks it on a problem (ADR 0044).
- **When the owner is about to release**, ask whether to run the `repo-maintenance` skill first,
  saying roughly what changed since the last pass; never run it unasked (ADR 0044).
- **A change to behaviour** updates the matching file in `docs/reference/`, and any README that
  describes it, in the same piece of work. A new asset is credited in its folder's `README.txt`.
  Finished work leaves `docs/plan.md`.
- **This file holds instructions only**, never state (what is imported, timings, dates) and never
  intent or decisions: those go in the files below (ADR 0044). Add a line here only if every agent
  needs it to work safely.
- **A folder's own `AGENTS.md`** (`tools/`, `items/`, `maps/`, `assets/plates/`) holds the rules
  for work inside that folder only, under the same rule (ADR 0044). Never add a `CLAUDE.md`
  anywhere: it stops Claude Code from reading `AGENTS.md`. A rule needed before any file there is read, such as one for the browser, stays here.
- **Drift**: the `repo-maintenance` skill (`.claude/skills/repo-maintenance/`) checks these docs
  against each other and the code, fixes what is plainly stale, and lists what needs the owner.

| File | Holds |
|---|---|
| `docs/plan.md` | Work not yet done outside the book steps, in order |
| `docs/book-checklist.md` | Every step each book goes through; generated, never edited by hand |
| `docs/spec.md` | Intent: purpose, principles, game rules, presentation |
| `docs/adr/` | The owner's decisions: an ADR per topic (index in `README.md`), small ones in `rulings.md` |
| `docs/reference/architecture.md` | File map, load order, state, storage keys |
| `docs/reference/book-format.md` | The book data model, field by field |
| `docs/reference/rules-engine.md` | How the rules are implemented and where |
| `docs/reference/rules-books.md` | The books' rules, per series and per book; what the engine applies |
| `docs/reference/importer.md` | The downloader and importer |
| `docs/reference/interface.md` | The interface: pages, panels, map, combat, art pipeline |
| `docs/reference/items.md` | A book's item table and its fight pictures (and the fan wiki, for lore) |
| `docs/reference/map-upscale.md` | Upscaling the printed maps |
| `docs/reference/dashboard.md` | The import dashboard, `book_status.py`, the jobs, the prompts |
| `docs/reference/offline.md` | Playing offline on the iPad |
| `docs/reference/harness.md` | How the agent harness works: the docs, instructions, hook, skill, checks, steps |

## Things that will bite you

- **Shell heredocs have silently truncated files here.** Write files with the Write tool, or write a
  patch script to the scratchpad and run it.
- Plain `python -m http.server` cuts files over ~510 KB short on Windows; `tools/serve.py` (HTTP/1.1)
  does not.
- The iPad is served the last *release* (port 8765, ADR 0045), not the working copy. Over HTTPS or
  with `?offline` the service worker's copy is served (`docs/reference/offline.md`); localhost:8766
  has none.
- The browser console keeps errors from earlier page loads. Confirm an error is current first.
