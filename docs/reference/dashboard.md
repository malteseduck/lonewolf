# The import dashboard

`http://localhost:8766/tools/admin/`, served by `python tools/serve.py`, on this PC only (its API
refuses other machines, even when the server is bound to the LAN). One page for every book's way from
Project Aon into the player: where each book stands, a button for each step that is a script, the
map editor and the sheets inside the step they belong to, and a ready prompt for each step that needs Claude Code. Built 2026-10-08.

## The page

The window holds a bar, a rail of books and the work area; only the panes inside scroll, so a book,
a step or a sheet is a click away at any width (ADR 0021). Where you are is kept in the address
(`#/<code>/<step>`, `#/<code>/all`, `#/all` for the grid, `#/tool/<page>`), so a reload lands there;
with none, the last book picked (kept in `localStorage`, `lw-admin-layout`), else the first with a
step left.

- **The bar**: the whole-project tools as buttons (below), Setup's seal, the legend of who does a
  step (a cog: a script; a hand: the owner; a quill: Claude Code), the keys (?) and the player.
- **The rail**: every downloaded book under its series (the demo book last), each with its ten steps
  as small seals in the checklist's groups; the books not downloaded are folded under it (download
  only). Each book is offered every step that can work for it (ADR 0036): test play and registering
  the item table need the engine to have the book's series (`book_status.engine_series()`, the keys
  of `LW.SERIES`), so a Grand Master book has neither yet, its item table stopping at "read and
  checked". « narrows it to the books' numbers; it narrows by itself while a sheet or the grid is open.
- **The book's head and its steps**: its title, its counts, and "Next: <step> →", the first step not
  done (an undone one first, then a stale one). Under it the steps as tabs, grouped as in
  `docs/book-checklist.md`, each with its seal (done, not yet, a warning: stale, or the files and the
  marks disagree; failed; not needed), who does it and its checklist number; its tooltip says what is
  left. A book opens at its next step.
- **A step**: its evidence, where it came from (the files, or a hand mark), and its buttons: **Run**
  for a script, **Copy prompt** and **Send to agent** (below) for an agent step, **Mark done** for a hand step, links to the test
  address and the step's sheet. The Map step lists the map's own steps under it, as the map editor's
  rail shows them, each with its Open. "All steps" shows every step of the book in one list.
- **A sheet opens inside its step** (one at a time): the picture sheet in Fights, the item sheet in
  Item table, the illustration sheet in Illustrations, the map editor in Map. The step shrinks to a
  bar over it, keeping its buttons; Full window (F) hides the bar, the rail, the book's head
  and the step tabs, leaving the sheet under its own thin header. Looking at
  another step or book keeps it open: its tab has a dot, and the book's head says it is open, a click
  away. Close asks first if the map editor has unsaved label edits or a picture is being adjusted.
  The sheets that span the books (Player icons, Picture sources, Lone Wolf's pictures) take the work
  area alone; Close goes back to the book.
- **All books** (O): the grid, every book a row and every step a column with its seal, the books not
  downloaded folded below. A cell opens that book at that step.
- **Keys** (outside a sheet): ↑ ↓ a book, ← → a step, 1-9 and 0 a step by its place, N the next
  step, A all steps, O the grid, F a sheet full window, Esc out of full window, the grid or a tool. A
  mounted sheet's keys are its own once it was pressed on or holds the focus, and the dashboard's again
  after a press outside it (`keyScope` in `tools/admin/sheets/mount.js`), as a frame's were.
- **The map editor** (the Map step's "Open map editor", or any map step's Open): a module,
  `tools/admin/sheets/map-editor.js` (its look in `map-editor.css` beside it), that the dashboard mounts
  into a shadow root of its own in the step, not a page in a frame (ADR 0021). It is given the book and
  step and tells the dashboard when the book's files change, so the seals follow; the dashboard asks it
  for unsaved changes before closing it and for its line of what is in view. It has no address of its
  own. The other sheets are still pages in the frame (`?book=<code>&embed=1`) until they are moved the
  same way (`docs/plan.md`).
- **The proposal sheet** ("Open proposals (n)" at step 7, shown while the book has a
  `plate-proposals.json`; ADR 0008): `tools/admin/proposals.html?book=<code>&embed=1`, inside the step like
  the picture sheet and only there. The agent's candidates for the enemies it changed, chose or could not settle
  (`tools/plates_proposals.py`), each row with the picture shown now, the candidates inked as in a fight, the
  agent's note and pick, the enemy's `foe-about.json` entry and the book's text where it is met, fought and
  described, each section folded to a line, the sentences describing it highlighted;
  Use this saves one as the owner's picture through `POST plate` (a web one fetched first by `POST picture-url`).
  Each row's prompt (Copy prompt) is the agent's description in the picture sheet's style (`plateprompt.js`),
  telling the generator to follow any references attached; a picture pasted or dropped on a row becomes a
  "from AI" candidate, saved as made from the prompt alone (committed) or from references (`art/plates/`).
  A row is settled by Use this or Keep as is (`POST proposals`; Reopen undoes it) and folds to one line; the
  button counts the rows left to settle; Finish (`POST proposals/finish`) moves the round to
  `plate-proposals.done.json` and the button goes.
- **The picture sheet** ("Open picture sheet" at step 7), inside the step like the map editor and
  only there (`tools/admin/fights.html` at its own address shows only a line pointing to the dashboard). Every kind of enemy in the book with
  the picture the player would show (the same choice as `nextFoe()` in `main.js`), inked as in a
  fight, the sections it is fought in, where the picture comes from, the file the player loads (the copy
  where there is one): its size in KB and pixels, the crop's width, and a warning where the crop is wider
  than the 1100 px the fight panel inks, which step 7's Upscale reduces, and what the enemy is by the book,
  whatever its picture (`foes` in `data/projectaon/ill-index.json`: its own name, else the name without
  numbers and bracketed notes; "not yet said" in rust where there is none; ADR 0008). The Stand-in
  picker shows and searches each picture's own `about`. Checklist step 7, after the
  agent's work: the owner looks here and marks it. A picture file dropped, pasted or chosen on a card becomes that enemy's
  picture, and so does one by its address (dragged from another site, pasted, or By address...: the server fetches it);
  a new picture asks for its link, or No link (ADR 0038), and Link... gives one to a picture already in `art/`; Adjust crops any card's picture, flips it left to right and sets levels, with the fight panel previewed as it will look (and, for a picture shown from its 2x copy, Show original to compare);
  Remove takes the owner's entry away. A card's buttons are Adjust, Prompt and a Picture menu (Choose file...,
  By address..., Stand-in..., Link..., Ask Claude Code..., Send to agent...); Prompt copies the enemy's image-generator prompt
  (`plateprompt.js`: its proposal row's description, count and setting, else its kind's stored prompt in
  `about/foe-scene.json`, else its `foe-about.json` entry, in its
  `about/foe-scene.json` setting with its count; `docs/reference/items.md`, the owner, 2026-11-03). Ask Claude Code...
  copies the step 7 agent prompt narrowed to that enemy (`pictureFor()` in `tools/admin/prompts.js`; the owner,
  2026-10-26): pasted into Claude Code, it proposes other pictures for it and gathers its description on the
  proposal sheet, keeping any other rows there, where the owner picks one or generates one from the sheet's
  image-generator prompt. A card's Select tick adds it to
  the top bar's "Prompt for N selected", one prompt for all the ticked enemies (cheaper than one each: the
  session reads the procedure once; the owner, 2026-10-26); Clear unticks them. Each save redraws the cards and the "with none" count, and the
  dashboard's seals follow. The rules for the entry: `docs/reference/items.md`, "Fight pictures".
- **The illustration sheet** ("Open illustration sheet" at step 9), inside the step like the
  others and only there (`tools/admin/ills.html`): every `ill*` and `small*` picture of the book on
  a card, with the sections it is in and what it is (its `about` in the index, also in the side-by-side
  view's title), marked "not upscaled" until its `-2x.webp` is made, and the
  sizes before and after in its top line. Clicking a card shows the original and the upscale side
  by side at one size; "1:1" draws both at the upscale's own pixels (the original stretched by the
  browser, as the player would) and the two scroll together; the arrow keys go to the next picture.
  It only looks: nothing on it changes a file.
- **The item sheet** ("Open item sheet" at step 5, once the book has a table; ADR 0021), inside the step like
  the others and only there (`tools/admin/items.html`, its reading of the tables in `itemsheet.js`): the
  book's own items, then those from elsewhere its sections name (the engine's, another book's), each
  with its icon as the inventory draws it and large, its id, kind and other fields, its `about`, the
  sections that offer, give, take or test it (by the section's field), the other books whose tables
  have or name it, and the items sharing its icon; a card showing its kind's default icon is ringed.
  A filter narrows the cards. Change icon... opens a picker: "On this PC" (every icon in
  `assets/icons/`, with how many items show it; the filter also matches those items' names) or
  "game-icons.net" (the repository's whole list, by name and author, previews through the server).
  Use this icon writes the item's `glyph` (`tools/item_icons.py`): in its entry in the book's table,
  in another book's table for an item from there, or in `itemglyphs.js` for the engine's own (every
  book's). One from game-icons.net is first saved to `assets/icons/` (square removed; `name-author`
  if another author's icon has the name) and credited in its README, on its author's "picked on the
  item sheet" line. The picker is `iconpicker.js` (styles in `icons.css`), shared with the icon sheet.
- **The icon sheet** ("Player icons" in the bar; ADR 0021), in the work area and only there
  (`tools/admin/icons.html`): every icon the player draws other than a book's own items, which spans
  the books: the disciplines by series, the title, panels and tabs, the gauges and inventory, the fight's
  medallions (`UI_GLYPH`, grouped and described by `WHERE`), the icons an item gets by its kind
  (`KIND_GLYPH`), all in `glyphs.js`, and the engine's own items. Each card shows the icon as a
  medallion and large, and what else draws the same icon (a book's items too). Change icon... is the
  item sheet's picker; it writes `glyphs.js` (`item_icons.set_ui_glyph()`, only an entry already
  there) or, for an engine item, `itemglyphs.js`. The compass rose and the plates' ornaments are drawn
  in code and not on it.
- **The fight list** ("All fights" in the bar; `tools/admin/fightlist.html`, in the work area only; ADR 0021): every
  fight of every book as a card, its foe's picture (cropped, not inked, so a thousand stay light), name,
  COMBAT SKILL and ENDURANCE, with search, a series and a book filter and sorts. **Trial rules** are a form of
  what can be changed: the Combat Ratio cap (ruling R1), the Sommerswerd's bonus, growth, unleashed rounds and
  doubling, what weapon mastery and the mind's attack add, foes' scores, the table's losses and its outright death;
  with presets from `sommerswerd-options.md`. They apply on this sheet alone (`tools/admin/fightlab.js`, laid over
  the engine only while a trial runs); a rule worth keeping goes into the engine as a ruling. **Run the fights
  shown** plays each under the engine's rules and the trial's with the same numbers drawn, for a stand-in hero
  (novice, typical for the book, master, with or without the Sommerswerd), each fight alone from full ENDURANCE,
  and fills in what share he lived through, a table by book (lives, fights under 50%, ENDURANCE lost, rounds) and
  the Deadliest and Most changed sorts; the whole list at 200 trials takes about 12 s. A card opens the fight's
  window: each foe's whole picture inked as in a fight, what it is (`foes` in the index), what the engine reads of
  the fight, and the section's text (read here from `book.js`, as the proposal sheet does); then the hero to edit
  (scores, weapons, skill, Disciplines, Special Items that tell in a fight, Laumspur), how he fights (mind, drinks
  at, evades at), the rules, and **Run the trial**: each run's results stay above the last, so a change of item or
  Discipline can be read against the run before, and **Show one fight** gives the engine's log. A Discipline ticked
  follows through as at setting out (`setDiscipline`: Weaponskill's weapon, a Lore-circle's ENDURANCE, a Grand Master
  Discipline's scores); a run says when the +10 cap hides his real ratio, or when a fight's own rules bar his weapons. A fight
  that takes only some weapons is reached only with one, so a stand-in is given the first it names (`equipFor`). Edits there are for that window: the
  list's run always uses its stand-in. A trial's charges
  are not counted (each fight has its unleashed rounds in full), nor anything the fights before it cost him.
- **The map list** ("All maps" in the bar; `tools/admin/maps.html`, in the work area only; ADR 0021): every
  downloaded book's map as a card, from `GET /api/map/index` (`serve.map_index()`): the picture the player shows
  (`map-sepia.webp`, else `map-4k.webp`, the lettered 2K or the scan), how far it has got (`map_books()`'s stage),
  how many labels, when they were checked, the font, the Gemini rounds and the finish's round and date. Books with
  no printed map are named in the summary. A card opens that book's map editor in its Map step.
- **The picture-sources sheet** ("Picture sources" in the bar; `tools/admin/sources.html`, in the
  work area only): every picture in `art/` from `GET /api/admin/art-sources` (`art_sources.listing()`), those
  without a link first, each with the books whose fights use it. Save link and No link post to
  `/api/admin/art-link` (ADR 0038); Made with AI, for a fight picture, posts `made: 'ai'`, which moves
  it into the git-ignored `assets/plates/<code>/` (`art_sources.make_ai`, ADR 0042). The picture sheet offers
  the same choice for a new picture and in its Link... dialog.
- **Lone Wolf's pictures** (in the bar; `tools/admin/hero.html`, in the work area only): draws the title
  page's and the Kai panel's Lone Wolf from `assets/hero/lone-wolf.webp` and `monastery.webp` with
  `portraitFromArt` (`plates.js`), at the crops and sizes the page holds, and shows them on the
  player's paper at the iPad's size. Save both posts each, as WebP, to `/api/admin/hero`, which writes
  `assets/hero/frontis.webp` and `likeness.webp`, the files the player loads. Needs Chrome (it saves
  WebP). Run it again after changing a drawing, a crop or the restyle.
- **Setup** (ADR 0036), the bar's Setup, a popover: what the tools need on this PC, from
  `tools/setup.py`; its seal turns amber while any part is missing. A row per part: uv and
  Node (yours to install), the Python packages (`tools/.venv`, from `tools/pyproject.toml` and `uv.lock`), the npm
  packages, Real-ESRGAN and the map OCR (downloads: gated), the books (a count; each downloaded from
  its row) and `art/` (git-ignored: how many pictures are here, with a link, with none, not asked yet; those missing
  that have a link in `art/sources.json` are fetched again by **Download...**, gated; the rest copied from the old checkout). A missing
  part that a script can install has **Install** (or **Download...**, gated).
- **Whole-project tools**: check everything (`check_all.py`), the player icons (the icon sheet, below), the
  release (the offline check, then `release.py`, then `git push origin main`; ADR 0045).
- **The job log** at the foot: a job's output line by line while it runs; Shrink keeps its last lines. A job started in another
  tab, or before a reload, is followed too.

## Status

The made-up demo book `99ember` (ADR 0046) is listed last, as Book 99, once `demo/99ember/` exists. Its steps that need a download, the
rules pages or a play-through show as not applicable, its item table is `demo/99ember/items.js`, it has no download button and is
left out of the checklist table. `tools/demo_book.py` installs it (the server runs it at start).

`tools/book_status.py` works every step out; the page reads it through `GET /api/admin/status`.
It dates each book's files from one listing of its folder (`listing()`), not a stat per file. That
saved half the time, as a book has ~350 pages. Until the status comes back the step area says
"Reading the books on disk...", and the setup list is fetched alongside.

| Step | From | Done when |
|---|---|---|
| 1 Download | files | `sect*.htm` and `gamerulz.htm` in `data/projectaon/<code>/` |
| 2 Import | files | `book.js` there, no broken links, no section without a way on. A warning when it is out of date: the importer or a source page is newer than the last import (`import-report.json`, written every run), or `map-4k.webp` is not baked and named yet |
| 3 Phrasings | hand | marked in `docs/book-status.json`. Until then it shows the leftover scan (`phrasings.json`, from `phrasings_scan.py --json`): not scanned, out of date (older than `book.js` or the importer), N sections to look at (by id), or none left, a warning: the owner's to mark. Once marked, the scan's line is shown beside the mark |
| 4 Rules | both | a `### Book N,` heading in `rules-books.md` and a hand mark. Beside it, the rules diff (`rules-diff.json`, from `rules_diff.py --json`): not diffed, out of date (older than a rules page or the script), or N paragraphs to read against the book before |
| Reading copy | files | `reading.txt` and `items-reading.txt` newer than `book.js` (not a checklist step) |
| 5 Item table | files | `items-<code>.js` registered in `main.js` `ITEM_TABLES`, and `check-items.json` (from `check_items.mjs --json`) clean and newer than the table and `book.js`. A table that still starts with the draft's line (`// DRAFT by tools/items_draft.mjs`) is not done, however clean |
| 6 Test play | hand | marked. Until then it shows the walk (`walk.json`, from `walk_book.mjs --json`): not walked, out of date (older than `book.js`, the item table or the engine), N sections to look at (by id), or nothing to look at with how many sections were reached; the play-through (driven in Node, the browser for spot checks, ADR 0036) and its mark stay the agent's. Once marked, the walk's line is shown beside the mark |
| 7 Fight pictures | both | every enemy in `book.js` has a plate of its own or a `plates.json` match (the importer's "0 with none", worked out afresh, so a new `plates.json` entry counts at once), and the owner's hand mark once they have looked at the sheet. All pictured but not marked is a warning (saying how many are the script's picks, `draft` entries not yet adjusted or removed). Marking it done pins every fight's picture (`assets/plates/approved/<code>.json`, `plates_pin.mjs --approve`); unmarking lets them go. A fight that would now show another picture (a `plates.json` change, a re-import) is a warning naming its sections, with **Approve picture changes...** (gated); until then the player keeps the approved picture. The owner's own change on the sheet re-pins that enemy at once. The sheet says once, in its top line, whether the book is approved ("all approved <date>", "N wait for your approval", "not approved yet"); only a card waiting for approval is marked (a badge, showing the new picture), with "Show only these" to hide the rest |
| 8 Map | files | `map-4k.webp` made, and `map-sepia.webp`, baked from it, named by `book.js` |
| 9 Illustrations | files | every `ill*.png` and `small*.png` has its `-2x.webp` beside it (`ill_upscale.py`), and `book.js` names them (a warning, and the import out of date, until a re-import does) |

`docs/book-status.json` (committed) holds only the hand marks: `{"books": {"<code>": {"<step>":
"<date>"}}}`. The checklist's table is generated from all of this (`book_status.py checklist`, run
by every mark), so there is one source; edit the files or the marks, never the table.

### Marking a step

```sh
python tools/book_status.py done <book> <step>     # book: code or number; step: 1-9
python tools/book_status.py undo <book> <step>     # a hand mark only
python tools/book_status.py show <book>            # every step with its evidence
python tools/book_status.py                        # one line per book
```

For a hand step `done` records today's date (step 4 only once the addendum's heading exists, step 7
only once every enemy has a picture and every picture its fights can show has an up-to-date 2x copy
listed in `assets/plates/upscaled/<code>.json`). For a
step read from the files it checks them instead (step 5 runs `check_items.mjs --json` first) and
exits 1 naming what is missing. Every copy-prompt but step 7's ends with this command, so an agent marks its own
step; step 7 is the owner's to mark, from the page, after looking at the sheet (its prompt has the
agent run `show` instead).

## Server: `/api/admin/*` in `tools/serve.py`

| Request | Does |
|---|---|
| `GET status` | `book_status.all_status()`, and the job running |
| `POST run/<stage>?book=<code or number>` | starts a job; `{"confirm": "<code>"}` in the body for a gated stage (`"all"` for re-import all), else 428 |
| `GET setup` | `setup.status()`: `[{id, label, what, state: ok\|missing\|info, detail, install, gated, size}]` |
| `GET jobs` | the last ten jobs (in memory; gone when the server restarts) |
| `GET jobs/<id>?from=<n>` | a job's state, exit code and lines from n; the page polls it every 0.8 s |
| `POST mark/<book>/<step>` (`?undo=1`) | `book_status.mark()` |
| `POST picture-url` | `{url}`: the picture at an address, or the one its page names (`og:image`), fetched by `tools/art_sources.py`: `{type, data}` (base64); the page shrinks and saves it as a dropped file |
| `POST art-link` | `{src, url}` (`url` null: no link): the link of a picture already in `art/`, into `art/sources.json` |
| `GET ills?book=<code>` | the illustration sheet's list, `ill_upscale.listing()`: `[{name, bytes, big, bigBytes, sections}]`, file names, sizes and section ids only |
| `GET icons` | the item and icon sheets: `{local: [{name, author}], tables: [code]}`, the icons in `assets/icons/` with their authors from its README, and the books with an item table |
| `GET icons/remote` (`?refresh=1`) | every icon at game-icons.net, `{fetched, paths: ['author/name']}`, from the GitHub repository's tree, kept in `data/reference/game-icons/tree.json` after the first ask |
| `GET icons/preview?path=<author/name>` | that icon as SVG, square removed, kept in `data/reference/game-icons/` |
| `POST item-glyph` | `{item, glyph}` or `{item, remote: 'author/name'}` (fetched and credited first): `item_icons.set_glyph()` rewrites the item's glyph where it is named; `{file, glyph, was}` |
| `POST ui-glyph` | the icon sheet: `{list, key, glyph}` or `{list, key, remote}`: `item_icons.set_ui_glyph()` rewrites that entry of `glyphs.js`'s `DISC_GLYPH`, `UI_GLYPH` or `KIND_GLYPH`; `{file, glyph, was}` |
| `POST plate` | the picture sheet: `{book, enemy, image?, link?, crop?, levels?, flip?, remove?}` (`image` base64 WebP, up to 25 MB): the owner's picture for one enemy, saved as `art/plates/<book>/<slug of the name>.webp` (never a path from the request) and entered in `plates.json` by `tools/plates_file.py`, which keeps the file's one-entry-per-line layout; `link` (an address, or null for none) recorded in `art/sources.json` with a new picture |
| `POST proposals` | the proposal sheet: `{book, enemy, how, src?}` (how: chosen, kept, or null to reopen), the owner's decision on one row, written into `plate-proposals.json` (`tools/plates_proposals.py` decide); `POST proposals/finish` `{book}` ends the round, the file added to `plate-proposals.done.json` and removed (ADR 0008) |

The stages are a fixed table, `ADMIN_STAGES`: the command is built from it and a code from
`book_status.CATALOGUE`, never from the request. One job at a time, sharing the map editor's lock,
so a map step and a dashboard job never run together (409 while busy; each side shows what runs).

| Stage | Runs | Gated |
|---|---|---|
| `fetch` | `fetch_projectaon.py <code>` | yes: a download |
| `fetch-rules` | `fetch_projectaon.py <code> --rules` | yes: a download |
| `add-book` | `add_book.py <code>`: a downloaded book the importer does not know gets its `BOOKS` entry ("Add to importer", beside the new-book prompt) | |
| `import` | `import_projectaon.py <code>` (books the importer knows) | yes, every time: it rewrites `book.js` |
| `reading` | `reading_copy.py <code>`, then `item_sections.py <code>` | |
| `map-style` | `map_labels.py style maps/<code>/labels.json`: a first `style.txt` from the label list's title and key (map-upscale.md, step 5), never over the book's own ("Draft style" in the map's steps, once the labels are checked) | |
| `map-review` | `map_review.py prepare <code>`: the labels' first pass, its scripted half (map-upscale.md, "The first pass"): upscale, draft and clean where not done, then measure, erase, letter, the review sheets and the font trial ("Prepare first pass" in the map's steps, until `map-4k.webp` exists; "First pass over the labels" beside it copies the prompt for the rest) | |
| `phrasings-scan` | `phrasings_scan.py <code> --json`: step 3's leftover scan (importer.md, "The leftover scan"), written to `phrasings.json` beside the book ("Scan phrasings", once imported) | |
| `rules-diff` | `rules_diff.py <code> --json`: step 4's diff (below, Scripts), written to `rules-diff.json`, `rules-diff.txt` and `rules-draft.md` beside the book ("Diff rules", once the rules pages are on disk) | |
| `walk` | `node walk_book.mjs <code> --json`: step 6's walk (rules-engine.md, "The walk"), written to `walk.json` beside the book ("Walk the book", once imported) | |
| `items-draft` | `node items_draft.mjs <code>`: step 5's draft (items.md, "The draft"); with a table already there, only `items-draft.js` beside the book and the comparison | |
| `check-items` | `node check_items.mjs <code> --json` | |
| `approve-pictures` | `node plates_pin.mjs <code> --approve` | gated: the owner's approval of changed fight pictures |
| `pictures-draft` | `ill_index.py`, then `plates_draft.py <code>`: step 7's draft (items.md, "The draft"), a `plates.json` entry marked `draft` for each enemy with no picture, or only the library's broad stand-in, that it can match; shown while any has none ("Draft pictures") | |
| `fights-up` | `ill_upscale.py --fights <code>` (step 7's Upscale 2x: every picture the book's fights can show, now or approved, sized for the iPad (ADR 0008); about 5-10 s a picture) | |
| `ills` | `ill_upscale.py <code>` (Real-ESRGAN on this PC; about 3 s a picture) | |
| `check` | `check_all.py` (re-imports every book, ADR 0022) | |
| `release` | `offline_check.py`, then `release.py` (the last commit to the iPad, docs/reference/offline.md): a missing file stops it at the check; files the iPad has already make nothing; then `git push origin main`, only if both went well (ADR 0045) | yes |
| `setup-venv`, `setup-npm` | `setup.py install venv` (`uv sync --project tools`), `install npm` (`npm ci`); through `uv run --no-project`, so that setup.py reports what is missing rather than uv installing it first | |
| `setup-realesrgan` | `setup.py install realesrgan`: the v0.2.5.0 Windows zip from GitHub (about 45 MB); only the program, its DLLs and `models/` are written into `tools/realesrgan/` | yes: a download |
| `setup-art` | `art_sources.py fetch`: every picture in `art/sources.json` with a link and no file here, fetched again and shrunk to 2000 px as the sheet does (through the venv: Pillow) | yes: a download |
| `setup-ocr` | `setup.py install ocr`: `tools/.venv-paddle` (Python 3.12.15, installed by uv into `tools/python/` so the drawer's `svc-lonewolf` can run it, not into the installing user's profile) with PaddleOCR on the GPU build of PaddlePaddle (CUDA 12.6, about 3 GB) | yes: a download |

**Gated stages** open a dialog first: the book, what is fetched or rewritten (about 400 files, 4 MB
for a download), and for an import the dates (when `book.js` was made, the newest source page, when
the importer last changed, `map-4k.webp`) and whether the import is out of date; then a tick "I
approve" before the button works. The release dialog shows, from `GET /api/admin/release`
(`release.py --status`), the commit to release, the one released now, the commits between, how
many files have uncommitted changes (left out) and how many commits on `main` GitHub lacks (as of the last fetch or push), which it pushes. The server refuses the run without the confirmation. This makes
the step deliberate, not secure: **an agent driving the browser never presses a gated button**;
downloads and imports still need the owner's word (AGENTS.md).

## Scripts behind it

- `tools/book_status.py`: above.
- `tools/setup.py`: what a checkout needs (above, Setup); `setup.py` lists it, `--json` as the page
  reads it, `install <part>` installs one, `install all` the venv and the npm packages (a fresh
  checkout's first step, before the server can run from tools/.venv: AGENTS.md, Run it).
- `python tools/add_book.py <code>`: a book the importer does not know is added to its `BOOKS` table, in number order
  (ADR 0036): number, series and title from `book_status.CATALOGUE`, one line before the table's
  closing brace. Writes the importer only, imports nothing; refuses a book already there or not in the
  catalogue. The new-book prompt has the agent check the rules pages for what the entry cannot
  supply (discipline, rank and Lore-circle names).
- `tools/import_projectaon.py` also writes `data/projectaon/<code>/import-report.json`: the figures
  its report prints, counts and ids only.
- `tools/reimport_all.py [book ...]`: re-imports every imported book (or those named) and compares
  the figures before and after (from `book.js` and `import-report.json`): worse is more broken links,
  sections with no way on or enemies with no picture, or fewer sections; anything else that moved is
  listed. Where `book.js` changed, or the reading copy or item check is older than it, it makes the
  reading copy again and re-runs `check_items.mjs --json`; item-check errors count as worse. Exits 1
  if any book got worse. Run after any importer change.
- `python tools/phrasings_scan.py <code>`: step 3's scan of what the importer left as text (ADR 0036;
  `docs/reference/importer.md`, "The leftover scan"); `--json` also writes `phrasings.json` beside the book. Kinds and
  section ids only. Its design list also takes a fight's rules left as text by general signs, for step 5
  (2026-10-17: the tables' fight and draw corrections it was silent on, 134 to 24, for 42 more listed).
- `python tools/rules_diff.py <code>`: step 4's diff (ADR 0036): each rules page against the previous
  book's, paragraph by paragraph (same, changed with the numbers that moved, new, gone; the footnotes
  and errata are the book's own and not compared). `--json` writes beside the book `rules-diff.json`
  (the figures), `rules-diff.txt` (the changed and new paragraphs, old and new, for the agent) and
  `rules-draft.md`, a skeleton addendum: what reads with certainty from its usual shape (the gold, "a
  Random Number" plus N in the Gold Crowns paragraph; the kit, the list above "List the N items you
  choose"; the footnotes' section ids), every other line and every Engine line a todo. Page names,
  paragraph numbers and figures only on the console. Its silence can be trusted (2026-10-17): a paragraph
  is passed over only when it is word for word the previous book's, and what the skeleton fills (the
  gold, how many of how long a kit list) agrees with `LW.KITS` for Books 2-14 (Book 1, against
  nothing, is all todo).
- `node tools/walk_book.mjs <code>`: step 6's walk of the book with the engine, two stand-in characters (ADR 0036;
  `docs/reference/rules-engine.md`, "The walk"); `--json` also writes `walk.json` beside the book. Section ids, counts and
  the engine's own reasons only. It reads no wording, so it has no signs to widen (ADR 0036): what it
  lists is what the engine did.
- `node tools/items_draft.mjs <code>`: step 5's draft of the item table (ADR 0036; `docs/reference/items.md`,
  "The draft"). Writes `items/items-<code>.js` only where there is none, else `items-draft.js` beside the
  book, compared with the table; counts and section ids only.
- `python tools/plates_draft.py <code>`: step 7's draft of the fight pictures (ADRs 0008, 0036; `docs/reference/items.md`,
  "Fight pictures", "The draft"). `--dry` prints only; `--compare` drafts a book whose pictures are set afresh, without
  its own entries, and counts how often it picks the same picture. Names and file names only. Nothing
  it does is silent (ADR 0036): every pick is marked `draft` for the sheet, every enemy it cannot match
  is listed, and its words (groups, plain humans, plurals) are the series' general ones.
- `python tools/map_labels.py retype|style maps/<code>/labels.json`: the map's two drafts (D8, ADR 0036;
  `docs/reference/map-upscale.md`, steps 2 and 5): `retype` unticks what is surely not a place name
  (the map editor's Untick captions, step 3), `style` writes a first `style.txt` marked as a draft,
  which the map's "Style for the prompt" shows as the agent's until its first line is deleted.
  Label numbers and reasons only on the console.
- `node tools/check_items.mjs <code> --json` also writes `check-items.json` beside the book.
- `python tools/offline_check.py --json` prints its figures as one JSON object.
- `tools/check_all.py`: `npm test`, pytest and `docs_check.py` (the docs' records, citations and
  paths agree) beside `reimport_all.py`; once the re-import is done,
  together, `check_items.mjs --json` for every book with an item table, `plates_pin.mjs --all --json`
  (pictures waiting for approval are a note, not a failure), `offline_check.py` and `about_check.py`. A line as each
  step ends, the tail of a failed one's output; exits 1 on any failure. About 11 s. The syntax check
  is now each suite's parse test (ADR 0022).

## The prompts

`tools/admin/prompts.js`, one per agent step: phrasings (3), rules addendum (4), item table (5, and
a fix prompt when `check_items` reports errors), test play-through (6), fight pictures (7), the map's
first pass, style and retype ticks, and a new book the importer does not know; and `pictureFor()`, step 7's
narrowed to one enemy or to the cards selected, which the picture sheet's Ask Claude Code... and Prompt for N selected copy. Each is pasted into a fresh
Claude Code session in the project, which loads AGENTS.md by itself, so a prompt does not repeat its
rules: it gives the book, the figures the dashboard has (counts only, never the books' words), the
procedure's file, and the `book_status.py done` line. Where a step has a script (ADR 0036), its prompt
says the script's output is a head start, not the whole job: the agent judges it, makes its own pass
for what the script cannot know, and fixes what it finds in the importer or the table, never by
widening the script for one book's case. Change a procedure, change its prompt.

### The agent drawer

Every dashboard page and the map editor carry an **Agent** button (Ctrl+K) that opens the agent drawer at the
right edge (ADR 0048): a window for working with Claude Code, run by the server itself (`claude -p`, as whichever
Windows user runs the server), copied from SunDog's dashboard. Its code: `tools/chat/` (the server half, served by
`tools/serve.py` as `/api/chat/...`), `tools/admin/chat/` (the client, ES modules; `drawer.js` adds it to a page),
`tools/admin/vendor/` (marked and DOMPurify). Its hard rules are in `tools/AGENTS.md`.

Escape, Ctrl+K or its Hide button close it; on a touch screen so does a **tap anywhere off it**, in the page or in
the map editor, mounted in the page, or a sheet framed in it (`watchTapsAway` in `tools/admin/chat/input.js`). The tap still does what it
was for. A swipe, a pinch, a long press (selecting text for "Ask about this"), the mouse, and the Agent tab, "Ask
about this" and a prompt button do not close it. Closing only hides it: a reply being written carries on.

Each message goes with the page's title and path and a line of **what is in view** (`tools/admin/chat/where.js`),
both in the system prompt: the drawer asks the page's `window.lwWhere()` (the dashboard's adds the mounted map
editor's line), then each visible iframe's, outer first,
and adds the heading of any open dialog, at most 300 characters. The dashboard says the book and step (or the
grid, or a tool), the sheet open and a job's log; the map editor its step, round and selected label and whether
there are unsaved changes; the fight-picture and proposal sheets the enemy pointed at. Ids and short names only,
never the book's text. A page with nothing to add sets no `lwWhere`.

Beside each agent prompt's copy button (the steps' and the map's rows here, the picture sheet's Ask Claude Code...
and Prompt for N selected, the map editor's Copy request for Claude), **Send to agent** puts the same prompt in the
drawer's box, where it waits for Send. A reply streams in (text, each tool call on a line, the result); Stop ends
it; a message sent while it works waits in a queue above the box. The conversation goes on until New: each message
resumes it (only conversations this server started: `.chat-sessions.json`). A reply outlives the page: leaving
or reloading the page and coming back picks it up where it was. When a run started from a step's Send to agent
ends, the dashboard reloads its status, so a step the agent marked done shows done. Pasted images are saved in
`.chat-images/` and named in the message by path. A reply's Markdown image shows in the drawer, linked to itself,
only when it is a picture (PNG, JPEG, WebP, GIF) under the repository's `data/`, named by path or by this server's
address (`localPicture` in `tools/admin/chat/markdown.js`, after SunDog's `reference/` pictures); any other image
stays its alt text in brackets, so a reply fetches nothing from elsewhere. Selecting text on the page offers **Ask about this**. A table of
options in a reply becomes buttons.

At most two runs go at once across the server (`LW_MAX_RUNS`), then up to eight wait; a run stops after 30 minutes.
Claude runs in auto mode with no permission prompts: what its classifier blocks comes back as a refusal in the
drawer. **When Claude refuses for its usage limit, the run goes on with agy** (Antigravity CLI), and later runs
start on agy until the limit's reset time (`.chat-claude-limited.json`); never on any other failure. The routes
answer this PC and the iPad over Tailscale (this machine's name or its `.ts.net` name, or `LW_EXTRA_HOSTS`), from
the drawer's own pages only (the `X-LoneWolf-Chat` header). `LW_CLAUDE` and `LW_AGY` name the programs when they
are not on the server's PATH; `LW_CHAT_MODEL` pins the model. The release server (8765) has no drawer.

**Plan usage** shows as chips in the drawer's header (`tools/admin/chat/usage.js`, from
`GET /api/chat/usage`): Claude's 5-hour and 7-day windows, green to 50%, ochre to 90%, blood-red above; hover or
tap one for its reset time. While Claude is paused for its limit they show agy's, marked "agy". The numbers come
from the rate-limit lines of the drawer's own Claude runs, saved in `.chat-usage.json` (agy's in
`.chat-agy-usage.json`), never in the user's profile, so PFC does not share them. When they are over 10 minutes old
the page asks with `?fresh=1` and the server runs one Haiku reply with no tools (`agy -p /usage` while Claude is
paused), one at a time, and not again for 10 minutes if it saves nothing (`tools/chat/usage.py`). No numbers, no
chips.

The map editor's step 7 **Send to agent** runs on agy rather than Claude (ADR 0004): `api/map/<book>/agy/<n>`
gives its message (`serve.agy_text`) and the drawer runs it on agy; the round's picture, not the run, says it is
done (`docs/reference/map-upscale.md`).
