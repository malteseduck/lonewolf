# Architecture

How the code is laid out today. Intent lives in `docs/spec.md`.

## File map

```
index.html                  the player: markup, all CSS, script tags
main.js                     ES module: state, rendering, input, combat on the page, title page (no rules: ADR 0022)
adventures.js               ES module: adventures and backups in storage (load, migrate, back up, restore, pending)
plates.js                   ES module: ink creatures, inkPlate (restyles an illustration), figure, frame, gear
maps.js                     ES module: printedCanvas, a book's scanned map repainted in sepia (a finished map is baked: tools/map_sepia.py)
platepick.js                ES module: which picture a fight shows (pins, plates.json, the book's own); also used
                            by the picture sheet and tools/plates_pin.mjs
choicetext.js               ES module: shown, a choice's label without its "turn to" (Continue when nothing is left)
itemglyphs.js               ES module: ITEM_GLYPH, the engine's items' icons, and glyphName (an item's icon);
                            also used by the item and icon sheets, which rewrite it (ADR 0021)
glyphs.js                   ES module: every other icon the player draws (DISC_GLYPH, UI_GLYPH and what each
                            is for in WHERE, KIND_GLYPH an item's default by kind); the icon sheet rewrites it
items/items-<code>.js       ES modules, one per book (items-01fftd.js for Book 1): its items and what each
                            section gives, takes or gates, by hand (docs/reference/book-format.md, "Item
                            tables"; kept out of the root: ruling R14)
sw.js                       service worker: the offline copy (docs/reference/offline.md)
manifest.webmanifest        the Home Screen app: name, colours, icons (assets/app/)
art/plates/<code>/          git-ignored. Fight pictures the owner gave on the picture sheet (WebP)
art/sources.json            committed: where each picture in art/ came from, its link or none (ADR 0038;
                            tools/art_sources.py), so a fresh checkout can fetch them again
art/manifest.json           optional pictures in art/: enemy sprites
assets/icons/               discipline glyphs from game-icons.net (CC BY 3.0, credited in README.txt)
assets/fonts/               the page's three fonts and fonts.css, from Google Fonts (SIL OFL, licences beside them)
assets/app/                 the Home Screen icon (README.txt says how it was made)
assets/hero/                the owner's own pictures: Lone Wolf, the burning monastery, and the two baked from them that the player shows (title page, Kai panel); ruling R26
assets/plates/              plates.json: pictures for enemies their book does not picture; free pictures,
                            mostly engravings from Wikimedia Commons (credited in README.txt)
  upscaled/<code>.json      the book's fight pictures with a 2x copy beside them (ill_upscale.py --fights), shown from it
  approved/<code>.json      the fight pictures the owner approved (step 7 marked done), pinned per fight:
                            section/enemy number -> picture; no book text (ADR 0008)
CLAUDE.md, README.md
docs/                       spec, plan, reference
demo/99ember/               the made-up demo book (ADR 0046): pages in Project Aon's layout, pictures, map.png and its finished map-4k.webp, items.js; tools/demo_book.py
                            installs it into data/projectaon/; PC only, never released
  showcase/                 the public showcase (README with images, Gemini prompts, the stand-in book and map maker); stand-in content only, ADR 0046
  book-status.json          the book steps no file can show (checklist 3, 4, 6, 7), with the date each was
                            marked done; written by tools/book_status.py (docs/reference/dashboard.md)
shared/                     used by the player and the prototypes (classic scripts on a global LW)
  core.js                   rules data (Combat Results Table, Kai disciplines, items) and LW.Game, the book runner
  rules-series.js           per-series rules (Kai/Magnakai), Lore-circles, ranks, carried character, setting out (HeroSetup, KitSetup), starting kits
  fight.js                  LW.Fight: a fight's set-up, rounds and end (the player only; docs/reference/rules-engine.md)
  book-demo.js              LW.BOOK_DEMO: the original 20-section demo chapter, with map locations (prototypes only)
  ui.js                     LW.UI helpers: el, esc, wait, toast, createHero (Kai only), pickRandom, chart; LW.sfx (blips, prototypes only)
  ink.js                    ES module: procedural parchment, leather, wood, ink-wash scenes
  art.js, battle.js, flow.js, shared.css   pixel sprites, Dragon Quest battle, shared flow: prototypes A and B only
tests/                      unit tests (ADR 0022), stand-in data only
  js/                       Vitest (npm test; vitest.config.mjs, package.json): files run in parallel worker
                            threads, each isolated (its own globals and modules); helpers.js loads shared/ into a
                            test; parse.test.js parses every script; the main functionality, by module
  py/                       pytest (pytest.ini; conftest.py puts tools/ on the path), in parallel with pytest-xdist
                            (up to 6 workers; -n 0 runs in one process), so test ids must not change between
                            runs; test_parse.py compiles every
                            script; the main functionality, by tool. Tools that run on import are copied into
                            tmp_path and run with runpy
prototypes/                 historical, for reference only: not run, tested or changed (ADR 0002)
  index.html                chooser page for the three
  a-book/, b-map/, c-3d/    load ../../shared
tools/
  serve.py                  the local server: static files, backups/ (api/backups), the offline list (api/offline),
                            the map editor's steps (api/map, api/maplabels), the dashboard's jobs (api/admin)
                            and the agent drawer (api/chat); the map's and the jobs' answer this PC only
  admin/                    the import dashboard, /tools/admin/ (docs/reference/dashboard.md): index.html,
                            admin.js, admin.css, prompts.js (the agent steps' prompts), chat/ (the agent drawer's client and its usage
                            chips, usage.js, on every tool page: ADR 0048) and vendor/ (marked, DOMPurify), fights.html (one
                            book's fight pictures on a sheet, where the owner drops, crops and removes
                            pictures), proposals.html (the agent's candidate fight pictures with the
                            book's text about each enemy and an image-generator prompt, where the owner picks or pastes an AI picture:
                            ADR 0008; plateprompt.js, that prompt's house style, shared with fights.html), ills.html
                            (one book's illustrations, each original beside its
                            2x upscale), fightlist.html and fightlab.js (every fight of every book, and trials of
                            one on LW.Fight under rules of the owner's, ADR 0021), maps.html (every book's map and how far it
                            has got; a card opens its editor), items.html and itemsheet.js (one book's items and their icons, which
                            the owner changes: ADR 0021), icons.html (the player's other icons, for
                            every book), sources.html (every picture in art/: its link, none, or made
                            with AI: ADR 0038, 0042), iconpicker.js and icons.css (both sheets' icon picker), parchment.js (the tool pages' parchment and charred-rim filter, from
                            shared/ink.js: ADR 0021), sheets/ (the sheets mounted into the dashboard's page, each in
                            a shadow root, ADR 0021: map-editor.js and map-editor.css, the map steps' editor,
                            docs/reference/map-upscale.md; mount.js, whose keys they are)
  map-touch.js              the map editor's touch screen: one finger as the mouse, two to pinch and pan; + / − zoom
  chat/                     the agent drawer's server half (ADR 0048, api/chat): the route guard, the argv for
                            claude and agy, the runs (cap, queue, stop, timeout, agy on Claude's usage limit),
                            their events as server-sent events, pasted images, plan usage for the chips
                            (usage.py: .chat-usage.json, .chat-agy-usage.json); copied from SunDog's dashboard
  plates_file.py            reads and writes assets/plates/plates.json in its layout; the owner's pictures from the
                            picture sheet (api/admin/plate)
  art_sources.py            art/sources.json: each art/ picture's link (ADR 0038); what is here, what can be
                            fetched again, and the fetch (Setup's gated setup-art); a page link is followed to
                            the picture it names (og:image); `ai` moves a fight picture made with AI into
                            the git-ignored assets/plates/<code>/ (ADR 0042)
  plates_proposals.py       checks data/projectaon/<code>/plate-proposals.json, the agent's step 7 candidates
                            for the proposal sheet (ADR 0008); `gather` one enemy's files and text; `scenes`
                            every kind's into data/projectaon/<code>/scene-gather/ and `digest-check` the
                            Sonnet scene digest (scene-digest.json) against the book
  scene-digest.md           the Sonnet subagent's brief for step 7's scene digest (ADR 0008)
  ill_index.py              writes git-ignored data/projectaon/ill-index.json: every book's illustrations, the
                            fights near each, and the committed hand notes of what each shows
                            (about/ill-notes.json) and what it is (about/ill-about.json), also for the
                            stand-ins fights use, and what each enemy is by the book (about/foe-about.json)
                            (docs/reference/items.md, Fight pictures)
  about_check.py            no description in about/ shares a run of 8 words with its book (ADR 0042),
                            and every enemy kind has a valid setting and figures in foe-scene.json, and a valid
                            prompt, beyond, refs and sections where it keeps them (ADR 0008);
                            check_all.py runs it
  docs_check.py             the docs agree: ruling ids, the ADR index's dates, citations, named paths (READMEs too),
                            every asset credited in its folder's README.txt, AGENTS.md's
                            sections (ADR 0044), each folder's AGENTS.md imported by its CLAUDE.md
                            (ADR 0044), docs/reference/harness.md naming every part of the harness
                            (ADR 0044); the commit hook, check_all.py and the repo-maintenance skill run it
  setup.py                  what the tools need on this PC and installing it (the dashboard's Setup; standard
                            library only, run with --no-project); pyproject.toml and uv.lock: the tools as a uv project, its
                            packages and their exact versions, venv tools/.venv (ADR 0037)
  book_status.py            every book's checklist steps, from the files and docs/book-status.json; marks steps
                            done; writes the table in docs/book-checklist.md
  reimport_all.py           re-imports every imported book and compares each import-report.json with the last
  check_all.py              checks everything: the real books through every script, then both test suites
  offline_check.py          prints the offline list without a server: size per group, largest, missing
                            (docs/reference/offline.md)
  release.py                copies a commit's files (and the git-ignored books and art) into release/, which
                            serve.py --release serves to the iPad (docs/reference/offline.md, Releasing)
  quickstart.py             a fresh checkout to playable books in one command: the packages, then each book's
                            fetch and import (docs/reference/importer.md)
  fetch_projectaon.py       downloads one book into data/projectaon/<code>/
  import_projectaon.py      converts it to data/projectaon/<code>/book.js (and import-report.json, its report's
                            figures) and rewrites data/projectaon/index.js
  reading_copy.py           writes data/projectaon/<code>/reading.txt, the book as text to read
  item_sections.py          lists the sections that may give, take or need items; writes them to read
  check_items.mjs           checks items-<code>.js against the book (node)
  plates_pin.mjs            pins a book's approved fight pictures, and lists what would now differ (node)
  fetch_icons.py            fetches game-icons.net glyphs into assets/icons/, background removed
  item_icons.py             the item and icon sheets' icons: README credits, game-icons.net's list and previews (kept in
                            data/reference/game-icons/), a fetch, an item's glyph rewritten where it is named, and
                            one of glyphs.js's
                            (the four above: docs/reference/items.md)
  map_upscale.py            Real-ESRGAN upscale of a printed map to a set width, saved as WebP or PNG
  ill_upscale.py            Real-ESRGAN upscale of a book's illustrations to 2x, each saved as <name>-2x.webp beside it
  map_sepia.py              bakes a book's map-4k.webp into map-sepia.webp, the sepia the player shows; run by the importer
  map_check.py              aligns a repainted map to the faithful one, flags colour and shape changes
  map_review.py             cleans a map's OCR draft and makes the sheets the agent reads the labels from
  map_example.py            lightens Book 1's round 8 for the example pair shown to Gemini; run by the prompt step
  map_fit.py                lays each place name's type over the scan's printed letters; scores it against hand placements
                            (the four: docs/reference/map-upscale.md; Python in tools/.venv)
  realesrgan/               git-ignored. Real-ESRGAN's Windows build, used by map_upscale.py and ill_upscale.py
                            (setup.py install realesrgan fetches it)
about/                      committed: what each picture and enemy is, in our own words (foe-about.json,
                            ill-about.json, ill-notes.json; ADR 0042, tools/about_check.py), and where each
                            enemy kind is drawn, how many, and the rest of its picture record: prompt,
                            beyond, refs, sections (foe-scene.json; ADR 0008)
maps/<code>/                the owner's work on each book's printed map, committed: labels.json (the label
                            list), style.txt (the repaint's look), labels-checked.txt (step 3 done),
                            rounds/prompt-<n>.txt (each Gemini round's prompt, ADR 0042);
                            labels.json.bak is git-ignored (docs/reference/map-upscale.md)
data/projectaon/            git-ignored. Downloaded pages and images, generated book.js files, index.js;
                            maps/: sheets 1-2 of Project Aon's Maps of Magnamund (reference only)
  <code>/                   one book: the pages the importer reads, book.js, the images it names (map.png,
                            the scan; map-4k.webp in colour and map-sepia.webp, the one shown, once made), reading copies (reading.txt, items-reading.txt),
                            import-report.json and check-items.json (figures and ids, for book_status.py)
  <code>/work/              the map steps' files (map-2k*, map-gemini-*, map-check-<n>/, sheets, prompts;
                            docs/reference/map-upscale.md). Never in the offline copy
data/reference/             git-ignored. Reference images fetched for the owner: a fan-made world map of
                            Magnamund (4658x5234, World Anvil); SOURCES.txt says where each came from;
                            symbol-packs/: downloaded engraved symbol packs (Hogenburg, Donia, Walser; unused)
art/reference/map-symbols/  git-ignored. Map symbols kept from the dropped custom maps; from-game/ holds
                            the Widman sheet and Hogenburg symbols the game used, with their READMEs
.claude/launch.json         local servers: lone-wolf (tools/serve.py on 8766), lone-wolf-lan (the same on the
                            network), lone-wolf-release (serve.py --release on 8765)
.claude/skills/repo-maintenance/  the periodic docs pass: drift between AGENTS.md, the spec, the records and the code
release/                    git-ignored. The releases the iPad is served (tools/release.py): the last two
                            folders, CURRENT naming the one in use, server.log
```

## Load order

```
shared/core.js              defines LW, LW.Game, Kai rules
data/projectaon/index.js    document.writes a <script> for each imported book -> LW.BOOKS[code]
shared/ui.js                LW.UI (LW.sfx blips: prototypes only)
shared/rules-series.js      adds Magnakai, overrides LW.has and LW.heroCS, adds LW.Character, LW.HeroSetup, LW.KitSetup, LW.KITS
shared/fight.js             LW.Fight, LW.ROMAN, LW.RATIO_CAP
main.js (module)            imports ./shared/ink.js, ./plates.js, ./maps.js, ./platepick.js, ./adventures.js, ./itemglyphs.js, ./choicetext.js, ./glyphs.js
```

Order matters: `rules-series.js` overrides functions defined in `core.js` and needs `LW.UI`.
If `data/projectaon/index.js` is missing the page still loads (one 404), with nothing to play.

Paths to imported books (`index.js`'s script tags, each book's `assets`) are written by the
importer relative to the project root, where `index.html` sits. Move the page and the importer
must change with it.

## Runtime state

`LW.Game` (in `core.js`) owns play state in `game.s`:

| Field | Meaning |
|---|---|
| `hero` | the character (see `rules-engine.md`) |
| `at` | current section id (string) |
| `trail` | `[{id, via}]`: every section visited, with the choice text that led there |
| `events` | strings describing what happened on arrival (meal eaten, healing) |
| `rolled` | the Random Number drawn in this section, or null |
| `fought` | `{sectionId: true}` for combats already won |
| `looted` | `{sectionId:index: true}` for demo loot already taken |

`game.history` is an array of JSON snapshots of `s`, one per step, used by `rewind(n)` (prototype B)
and `back(k)` (the player, which keeps only the last `REWIND` = 3: `game.keep`).

The player keeps its own view state in module variables in `main.js`:
`mode` (`title` | `story` | `battle`), `panel` (`kai` | `pack` | `map`), `sel` (selected item or
discipline), `B` (the fight in progress, an `LW.Fight` with the page's drawing state added, or null), `busy` (input lock during animations),
`shelf` (the title page shows the open
adventure's books rather than the list of adventures), `shelfSeries` (the series the shelf shows, chosen
by its tabs; null: the adventure's own), `forgetting` (the adventure whose "forget" is
asking to be confirmed), `renaming` (the adventure whose name box is open), `restoring` (the restore row open on a plaque: `{id, files, chosen}`), `adv` (the adventures, as stored in `lw-adventures`).

`book` and `game` are null until a book is opened.

Rendering is whole-page: `render()` rebuilds the left page (`leftHTML`) and the right page
(`renderRight`) from state. The fight node is built once and re-attached.
All clicks are handled by one delegated listener on `#book` reading `data-*` attributes.

## Storage

All in `localStorage`, every access wrapped in try/catch.

Play is kept in **adventures**: separate games, each with its own save for every book and its own
carried character. `<n>` below is the adventure's id, `1`, `2`, ...; a new one takes the highest id
plus one. Forgetting an adventure removes every `lw-a<n>-*` key.

**Backups.** An adventure's "backup" button (`backupAdventure` in `main.js`; the file made by
`backupOf` and named by `backupName` in `adventures.js`) writes its whole state
as JSON: `{kind: 'lone-wolf adventure backup', version: 1, made, adventure: {id, book, name?}, keys:
{<every lw-a<n>-* key>: its parsed value}}`, named `<name>.<yyyy>.<mm>.<dd>.<hh>.<mm>.json` (the adventure's
name, or "Adventure II"; local time, 24-hour; a second backup in the same minute replaces the first). A page cannot write to
disk, so `tools/serve.py` does it: the page POSTs to `api/backups/<name>` and the server writes
`backups/<name>` in the project (git-ignored), with no dialog. Served any other way (plain
`http.server`, which answers a POST with 501), the file is downloaded instead. With the PC out of
reach (no answer within 20 s) the backup waits in `lw-pending-backups`, and `flushBackups` sends it
when the PC answers again (a sync reaching it, or the device coming online).

The offline copy keeps its files in the Cache API, not localStorage: see
`docs/reference/offline.md`.

**Restore** (`openRestore`) lists the backups from `GET api/backups` (newest first) in a drop-down on
the plaque, with "replace it" (or "restore it"), "other file" (a file input, for a backup kept
elsewhere; asks "Replace it with <file>?") and "cancel". With no server list, or none kept, it goes
straight to the file input. An adventure's own "restore" replaces it: `putBackup` removes that
adventure's `lw-a<n>-*` keys and writes the backup's in their place. The "restore" under "A new
adventure" makes it a new adventure with the next id instead, so nothing already kept is
overwritten. Either way each `lw-a<old>-*` key is written as `lw-a<n>-*` (a value kept as a string
goes back as it is, anything else as JSON), the last book comes from the backup, and its name too
when it has one. A file that is not a version-1 backup, or that holds another adventure's keys, is
refused with a toast.

| Key | Holds |
|---|---|
| `lw-adventures` | `{list: [{id, book, name?}], at}`: the adventures, the last book each had open, the name the owner gave it (optional), and the one open now (resumed on load) |
| `lw-a<n>-save-<code>` | adventure n's save for a book: `{s, history}`, e.g. `lw-a1-save-01fftd` |
| `lw-a<n>-character` | adventure n's carried character: `{hero, from, fromTitle, completed: [codes]}` |
| `lw-pending-backups` | backups made with the PC out of reach, waiting to be sent: `[{name, text}]` |
| `lw-proto-book`, `lw-proto-map`, `lw-proto-3d` | saves for prototypes A, B, C |

Before adventures, saves were `lw-save-<code>`, `lw-character` and `lw-book` (and `lw-save` for the
demo chapter). On the first load without `lw-adventures`, `loadAdventures()` in `adventures.js` moves
the first three into adventure 1. An old `lw-save` is left where it is, unused.

The tool pages keep their own: the map editor's agy watch (`lw-agy-watch`, sessionStorage) and the agent drawer's
`lw.chat.*` keys (the conversation, the run being read, the queue, the model; `tools/admin/chat/client.js`, ADR 0048).

Every page is the same origin on localhost, so they share this storage. Each device and browser
has its own: a game on the iPad is not the one on the PC.

## Console hook

`window.__lw = { game, render(), BOOKS, begin(id, fresh, anew), plates }`, defined at the end of
`main.js`, for driving the page while testing.
