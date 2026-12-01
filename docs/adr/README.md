# Decision records

The owner's decisions, each giving the current answer for its topic, so that no agent undoes one by
accident. `docs/spec.md` says what the project is for and the rules it follows; these say what was
chosen where there was a choice, and why. Read this index before changing behaviour, art, or a
tool's output, and the rulings (`rulings.md`) in the area you touch.

## Rules

- **ADRs and rulings are binding.** Do not reverse or work around one without the owner's say-so in
  chat. If a task seems to need it, stop, say which record it goes against, and ask.
- **Nothing here or in `docs/spec.md` changes without the owner's yes to the exact diff**, shown in
  chat with the answers listed under it as text, the reply ending there (the question tool's box
  would hide the diff; in the agent drawer, the closing questions table, shown as buttons under it).
  Agreement in passing is not approval; a diff changed after approval is asked again.
- **When the owner decides something, record it in the same piece of work**, as an approved diff. Change `docs/spec.md`
  too only when the intent itself changes, but always search it for the decision's subject and bring
  any sentence it contradicts into line. The spec keeps to intent; how a thing looks or is laid out
  goes in the ADR.
- **Which record:**
  - **The topic already has an ADR** (look under its group below): amend that ADR in place, whether
    the decision refines, extends or reverses it. Rewrite its Decision and Consequences to the current
    answer, add what prompted it to Context, set `Amended:` to the date, add a dated line to its
    Changes list, and update the index line if the summary changed. One topic, one file.
  - **A small decision** (no alternatives worth recording, nothing beyond the place it names, a
    reading of one book's text): a row in `rulings.md`, in its group, with the next free id. A ruling
    that grows (amended again, or picks up a reason that matters) moves into an ADR; its row then
    points there.
  - **A new topic** no ADR covers: a new ADR, the next number, `NNNN-short-title.md`, from
    `template.md`, and a line under its group below. Before adding one, check whether it belongs in an
    existing ADR instead.
- **No superseded records.** A reversal rewrites the record in place; git keeps the old wording.
  Records merged into another are deleted and their numbers left as gaps. Numbers and ruling ids are
  never reused.
- **Citing**: "ADR NNNN" or "ruling Rn", in code comments and docs alike.
- Write in our own words. No book text, as everywhere (AGENTS.md).
- Keep each index line to one line: what is decided, not why.

## Index

The numbers are gaps where records were merged (2026-10-10, 2026-10-17); each merged record's
Changes list names what it took in.

### How the work is done

| # | Decision | Amended |
|---|---|---|
| [0001](0001-record-decisions-as-adrs.md) | Decisions: an ADR per topic, small ones as rulings, all updated in place, the index grouped | 2026-11-30 |
| [0022](0022-unit-tests.md) | Tests guard the main functionality, written first, seconds a suite run in parallel; `check_all.py` runs the real books; the engine is modular and tested before its rules change | 2026-11-13 |
| [0036](0036-book-steps.md) | The book steps: their order (6 test play, 7-9 pictures), every step offered where it can work, a script for each that drafts leaning to flagging, an agent only refines; test play driven in Node; Send to agent beside Copy prompt | 2026-11-26 |
| [0037](0037-tools-are-a-uv-project.md) | The Python tools are a uv project with a lock file; every run is `uv run --project tools` | |
| [0044](0044-keeping-the-docs-true.md) | Keeping the docs true: AGENTS.md instructions only, folder rules beside their work, `docs_check.py` at every commit, the maintenance pass offered at release, the harness doc checked | 2026-11-26 |
| [0045](0045-releases.md) | The iPad is served the last release, the owner's call; Release runs the offline check, then releases, then pushes `main` | 2026-10-27 |
| [0041](0041-sessions-in-worktrees-merged-to-main.md) | Sonnet subagents for mechanical work where that saves tokens; a new session for a new topic; it works in its own worktree, commits only when asked, then merges into `main` | 2026-10-18 |

### The player's look and layout

| # | Decision | Amended |
|---|---|---|
| [0002](0002-the-tome-direction.md) | The Tome is the player: a flat book after Lone Wolf HD, no 3D, the pages first; prototypes A-C historical | 2026-10-17 |
| [0028](0028-inventory-is-a-ledger.md) | The inventory is a ledger like the Kai panel, the wolf's-head crest between the weapons | 2026-10-17 |
| [0031](0031-illustrations.md) | Full-page plates shown large by their shape; every illustration upscaled 2x as WebP beside its original | 2026-10-17 |
| [0027](0027-by-hand-fallbacks.md) | By hand: a fight stop wins nothing except where the text ends it so; the turn box folded behind a faint link | 2026-10-17 |

### Pictures and maps

| # | Decision | Amended |
|---|---|---|
| [0004](0004-maps.md) | The book's own printed map only, upscaled by a Gemini repaint over names set in type (the map's `font.txt`), shown in sepia; the agent's first pass over the labels, on a budget; names fitted over the printed ones; Book 1's round 8 shown as an example pair; re-set names haloed only on dark ground; a round by hand or sent to agy through the agent drawer | 2026-11-26 |
| [0008](0008-fight-pictures.md) | A fight's picture: its own, the same creature in this book, then another, then a stand-in; a missing file: the book's own, else blank, never drawn; plain humans varied; shown whole; upscaled 2x; pinned once approved; candidates on the proposal sheet | 2026-11-10 |
| [0038](0038-art-keeps-its-source-links.md) | Pictures added to `art/` keep their source link where there is one, so Setup can fetch them again | 2026-10-24 |
| [0042](0042-what-of-a-book-is-committed.md) | The repository is public, with no licensed content; our descriptions (`about/`, never 8 of the book's words in a row) are committed, as is every prompt our art is made from; AI-made pictures and `book.js` are not, nor is it split | 2026-11-06 |
| [0046](0046-stand-in-content-in-public.md) | What the public sees is stand-in content: the showcase, and the made-up demo book `99ember`, played on the PC only | 2026-10-27 |

### The rules engine

| # | Decision | Amended |
|---|---|---|
| [0011](0011-carry-the-character-on.md) | Carrying the character: what carries (Backpack only into Grand Master), which earlier disciplines still count, flags assumed once | 2026-10-21 |
| [0047](0047-new-order-readings.md) | The New Order: always a new Kai, 5 disciplines at first, Bow +5, Deliverance once a book, the Kai Weapon's bonus marked with a by-hand control, all but Meals carried on; other coins share the Belt Pouch | 2026-11-03 |

### The dashboard

| # | Decision | Amended |
|---|---|---|
| [0021](0021-dashboard-pages.md) | The dashboard is the map's burnt parchment; a rail of books, a book's steps as tabs, each sheet a module mounted inside its step, no frames; the item and icon sheets pick icons; the fight list tries rules without touching the engine; the map list opens each book's map editor | 2026-11-30 |
| [0048](0048-the-dashboards-agent-drawer.md) | An agent drawer on every dashboard page, copied from SunDog's, in place of Herdr: Python in `serve.py`, this machine and the iPad, agy on Claude's usage limit and for step 7, plan-usage chips in the drawer's header, what is in view sent with each message | 2026-11-30 |

### Rulings

[`rulings.md`](rulings.md): game and house rules (R1-R3, R23-R24, R31), book readings (R4-R10, R16-R18), presentation
(R11-R12, R19-R20, R22, R26), workflow (R13-R15, R21, R25, R27-R30, R32). The next free id is R33.
