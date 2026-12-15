# Plan

Work not yet done that is not a book step. Rough; to be refined with the owner. Last updated
2026-11-21. What the player does now is in `docs/reference/`, what it is meant to do in
`docs/spec.md`, and the owner's decisions in `docs/adr/`; finished work leaves this file for those.

Where each book stands, step by step, is not kept here: the import dashboard
(`http://localhost:8766/tools/admin/`, `docs/reference/dashboard.md`) works it out from the files and
the hand marks, and `docs/book-checklist.md` holds the same table. Work found here that belongs to
every book can become a step or a check there.

## Next steps

In order of importance. The owner picks what is done, and when. Books 1-29 are downloaded and
imported.

### The other sheets into the dashboard's page

ADR 0021 (2026-11-30): every sheet is a module mounted in a shadow root in the dashboard's page, not
a page in a frame. The map editor is done (`tools/admin/sheets/map-editor.js`, the pattern to copy).
One sheet per piece of work, smallest first, each checked in the browser before the next. Tick an
item here when its page is gone.

- [ ] **Map list** (`maps.html`, ~90 lines). A card opens a book's map editor: its
  `postMessage({mapIndex: 'open'})` becomes an `opts.openMap(code)` call.
- [ ] **Lone Wolf's pictures** (`hero.html`, ~90 lines). Imports `plates.js` and `shared/ink.js`.
- [ ] **Picture sources** (`sources.html`, ~100 lines).
- [ ] **Illustration sheet** (`ills.html`, ~140 lines). Has a keydown handler: gate it with `keys.owns(e)`.
- [ ] **Item sheet** (`items.html`, ~160 lines). Shares `iconpicker.js`, `itemsheet.js` and
  `icons.css` with the icon sheet: load `icons.css` into its shadow root, and check the picker's
  dialog opens inside the root. Its `postMessage({itemSheet: 'changed'})` becomes `opts.changed()`.
- [ ] **Icon sheet** (`icons.html`, ~170 lines). As the item sheet; it spans the books (no book given).
- [ ] **Proposal sheet** (`proposals.html`, ~430 lines). Paste handlers: gate them with `keys.owns(e)`.
  Imports `platepick.js`, `plates.js`, `plateprompt.js`.
- [ ] **Fight list** (`fightlist.html`, ~520 lines). Keydown handler; `localStorage` (fine as is);
  `fightlab.js` (has its own tests: they must still pass).
- [ ] **Picture sheet** (`fights.html`, ~700 lines). Keydown and paste handlers; the `#ed` picture
  dialog `leaveMap()` looks for in the frame becomes part of its `dirty()`; its
  `postMessage({fightSheet: 'changed'})` becomes `opts.changed()`.
- [ ] **Then the frame goes**: `#mapframe` in `index.html` and its CSS, the frame branch in
  `showSheet()`, `dropSheet()`, `leaveMap()` and the `message` listener in `admin.js`; the drawer
  stops looking into frames (`chat/where.js`, `chat/input.js`, `chat/drawer.js` and their tests);
  `dashboard.md` loses the `?embed=1` wording.

**How to move one sheet** (as was done for the map editor):

1. Read the page whole. List every use of `document`, `window`, `location`, `parent`,
   `postMessage`, `?embed`, `@font-face`, relative URLs, timers, and key or paste handlers.
2. Write `tools/admin/sheets/<name>.css`: the page's `<style>`, with `:root` and `html, body` as
   `:host`, `body.x` as `:host(.x)`. A shared stylesheet (`admin.css`, `icons.css`) is loaded into
   the shadow root with a `<link>`; `@font-face` does not work there, so a font is added to the document
   with `FontFace`.
3. Write `tools/admin/sheets/<name>.js` exporting `mount(host, opts)`, which returns
   `{ dirty(), where(), owns(e), unmount() }`. Inside: the page's markup into a shadow root, then its
   script, with these changes:
   - `document.getElementById` and `querySelector` → the root's; `document.activeElement` → `root.activeElement`;
   - `location.search` → `opts` (`book`, `step`); `location.reload()` → read the data again;
   - `postMessage` to the parent → `opts.changed()` (or another call the dashboard passes in);
   - every `window` or `document` listener added with an `AbortController` signal, which `unmount()` aborts;
     key and paste handlers return early unless `keys.owns(e)` (`keyScope` in `sheets/mount.js`);
   - `e.target` in a window-level listener → `e.composedPath()[0]` (the window sees the host);
   - relative URLs made absolute; timers cleared in `unmount()`;
   - `window.lwWhere` → the returned `where()`; the not-embedded guard deleted.
4. In `admin.js`: add the page to `MODULES` and, for a step's sheet, to `SHEET_STEP` (without
   `.html`); its open function passes `<name>?book=<code>` with no `&embed=1`.
5. Fix the docs naming the page first (`docs/reference/dashboard.md`, `architecture.md`, the area's
   reference doc, any folder `AGENTS.md`): the commit hook's `docs_check.py` also blocks every shell
   command while a doc names a file that is gone. Then delete the page.
6. Tests: in `tests/js/admin.test.js`, a stand-in `mount` (jsdom has no canvas or layout) checking
   the dashboard mounts it, Close unmounts it, and unsaved work asks first; plus a test of the
   sheet's own main path where it has one. Both suites, then `docs_check.py`.
7. In the browser: open the sheet from the dashboard, use its main controls, its keys (after a click
   on it, and the dashboard's after a click on the rail), Close, and look at the console. On the
   iPad, a tap and the drawer closing on a tap off it.

### Classify the AI fight pictures

Every AI-made picture is in git-ignored `art/plates/` (ADR 0042). The owner goes through them on the
Picture sources sheet and marks "Made with AI" each one made from the prompt alone, which moves it to
its book's folder of `assets/plates/` (git-ignored too) and credits it there.

### The New Order series (Books 21 on)

The series is in the engine, the importer and the page (ADR 0047; `docs/reference/rules-books.md`).
Book 21 (`21votm`) goes through its steps as usual (`docs/book-checklist.md`). What is left:

1. Each of Books 22-29 adds its kit to `LW.KITS` at its step 4, and until then a hero begins it
   without one. A later book that gates on a Kai Weapon by name would need a Condition for it (Book 21
   has none).
2. **Each of Books 22-29 to "human ready"** (ruling R32): every step an agent can do, done and
   marked, so that what is left is the owner's alone (step 7's proposals settled and marked; the
   map's Labels checked, Gemini rounds and Finish). A book is run when the owner asks, in book
   order, one at a time (the importer, `rules-books.md`, `LW.KITS` and `main.js` are shared, and
   each book's rules diff and carried items build on the one before). Each agent step goes to a
   fresh subagent on the main model with the dashboard's prompt for it (`tools/admin/prompts.js`):
   1. Step 3, phrasings; `check_all.py` after any importer change.
   2. The reading copy made again (`reading_copy.py`, `item_sections.py`).
   3. Step 4, the rules addendum, and the book's kit in `LW.KITS`.
   4. Step 5, the item table from the script's draft: its todos read, icons fetched, checker clean,
      registered.
   5. Step 6, test play: the walk, then the book played in Node; misreadings fixed in the importer
      or the table, what stays left to the player listed under "Engine work found in play".
   6. Step 9, illustrations upscaled 2x, then re-imported through `check_all.py` (Book 29 has none).
   7. Step 7 rechecked: an enemy renamed or read afresh by steps 3 or 6 has its `plates.json` entry
      or proposal row redone. The first round of proposals and the maps' first pass were done
      2026-11-01 (notes for the owner in git-ignored `data/projectaon/first-pass-notes.md`).
   8. `book_status.py show` confirms every mark; the book's line in those notes is brought up to date.

   Any engine change beyond the kit is asked of the owner first and the run stops there. The agent
   never commits: the owner checks the book, then asks for its commit, one a book. Where each book
   stands is in `docs/book-checklist.md`; the next is Book 26, from its step 6.

### Fight balance

The owner's to decide later: fights feel too easy, and lesser enemies and bosses could be ruled apart. The findings
and options are in `docs/reference/fight-balance.md`.

### Engine work found in play

What a book's play-through left to the player that the engine could take over:

- **A trader who buys any Special Item at one price** (Book 8's 139: 8 Gold Crowns each, the Ring
  just bought excepted). `sell` takes item ids only; a `special: price` with an `except` list would
  do it.
- **A flag that came after the hero passed its section** (Book 9's 142 and 323: "visited Varetta or
  a hut on the Ruanon Pike" before). The hut is Book 4's `visitedStargazer` (84); Varetta would be a
  flag set at Book 6's 158, Gwynian's cellar, on every way to its end. A hero made since 2026-10-12
  has `flagsRead` and is never backfilled, so one who played Book 6 before the new flag would find the
  gate shut wrongly. With the backfill run once per flag (`flagsRead` a list of the flags read), both
  sections could be gated. Book 10 asks the same of lands: Talestria (6, 179) and the Danarg (80,
  142, 219, 328), both crossed in Book 8, and the Stornlands (200, 306), where which books count is
  the owner's reading; flags set on Book 8's way through each would gate them. Book 13's 285 asks
  for the town of Quarlen or the ruins of Maaken in an earlier book: Maaken is Book 4's
  `visitedMaakenTemple`, Quarlen would be a flag set at Book 6's 332 (the town reached), which the
  backfill would also need. Book 14's 186 asks for Mogaruith, reached in Book 13: a flag set where
  Book 13 enters it would gate it. Book 16 asks the same three times: Varetta, Tahou or the
  Ruanon Pike hut (12, 279), Aarnak (105), and Kaag or Mogaruith (250). Book 17 asks for the Battle of
  Cetza or Darke (22), the Isle of Ghosts (149, 160, 349) and the Plane of Darkness (150). Book 18
  asks for Varetta (56), a hut on Raider's Road, Tahou or Lake Vorndarol (90, 112, 194, 308),
  Stonewatch (121), Garthen or Torgar (175), Quarlen or the Isle of Ghosts (240), and Ixia or Lake
  Vorndarol (280). Book 23's 1 asks whether he visited Caeno in an earlier New Order book (165 or
  299, both left open): a flag set where Book 22 reaches the city would gate it. Book 25's 49, 67, 132,
  294 and 325 ask the same of Duadon (255 or 136, both left open), where Book 24 is played: a flag set
  where Book 24 reaches the city would gate them. Book 29's 300 asks whether he visited Gazad Helkona in an
  earlier New Order book (273 or 69, both left open): Book 25 is played there, so a flag set on its way in would gate it; its
  318 asks the same of the town of Javai in any earlier Lone Wolf book (44 or 195).
- **The weapon he fights with, chosen in the fight.** The engine fights with the weapon that adds
  most, so a choice the text leaves to him is not his: Book 12's Helshezag, which costs 1 ENDURANCE
  for good a round, is taken up only where a fight names it (133, 230, 88), so "if you wish to use
  it" at 104 and 342 (and in later books) cannot be taken; and the best weapon is picked before a
  fight's penalty on its kind is counted (Book 12's 68: -2 with any weapon but a broadsword, spear or
  quarterstaff, so a mastered spear can lose to a sword it ties with). Book 16's 345 leads on by
  whether the Deathstaff was used, and the page takes it only when it adds most; Book 17's 35 and 281
  (173 or 293) and 96 and 287 (238, else by the rounds) by whether the Sommerswerd was. Book 17's 220
  sets the Dessi Stone in the weapon he hands over, which then doubles an undead foe's losses: a mark
  on the weapon chosen would carry it. A weapon picker on the fight's panel would do all of these.
- **Things kept from one place** (Book 9's 154: "if you kept any of the items you found in the hut",
  190 or 265). The hut's Rope and Lantern are found elsewhere too, so holding them proves nothing; a
  mark set when a loot entry is taken (`loot: [{ item, mark }]`) would do it.
- **A draw that asks whether the number is even or odd** (Book 14's 177 and 232, Book 15's 105, Book 16's
  285, Book 27's 64 and 293, where the Claw notches the Kai Weapon by 2 or by 1). `ranges` takes intervals only, so both ways stay open after the draw; an `even` / `odd`
  range would gate them.
- **A gate on a rank not yet reached** (Book 17's 254 and 300: "if you have Kai-surge (Kai-screen) but
  have yet to reach" Sun Lord (Sun Thane)). The engine can gate it already, `any: [{ disc, not: { rank } }]`,
  as Book 19's table does (270 from 36, 47, 108 and 317; 208 from 128; 146 from 334) and Book 20's; the
  importer leaves "have yet to" open, so Book 17's 216 and 131 stay open beside 123 and 223 for one who
  has the rank, and Book 18's 301 (52, Kai-alchemy below Sun Thane, beside 273 and 137) the same. The
  importer reading it, or those tables writing it, would shut them. The walk's two stand-ins never
  hold such a Discipline below its rank, so it lists these ways as never opened (Book 19's 36 -> 270
  and 128 -> 208).
- **A duel at a fixed Combat Ratio** (Book 19's 304: -4 whatever his bonuses, the foe's ENDURANCE his
  own at the start, 4 less with the Bronze Disc, stopped when the foe's falls to 10). A fight field for
  a set ratio and a foe's ENDURANCE taken from his would do it; it is the table's todo there.
- **A share of the Backpack, his choice** (Book 18's 317: short of 20 Gold Crowns, half the Backpack
  Items as well as a Special Item). `pick` takes a count only; `n: 'half'` (rounded as the owner
  rules) would take it. It is the table's todo there.
- **The last places of the Backpack** (Book 20's 330: the items in the last three places lost; 8 takes
  the first three, `at: [1, 2, 3]`). `at` counts from the front only; places counted from the end
  (with how empty places count left to the owner) would take it. It is the table's todo there.
- **ENDURANCE given up to raise a draw** (Book 21's 51 and 197: 1 added to the number for each point
  he chooses to lose). Both are free draws with a todo; an `rntMod` paid in ENDURANCE, the points set
  before the draw, would take them. Book 23's bribes ask the same of Gold Crowns: 1 added for each
  Crown offered past the first 2 (112, 209); the stake takes the Crowns, and an `rntMod` counted from
  the stake would add the points. Book 24's 328 adds every Crown offered (8 or less to 32, 9 or more to
  234), its todo there.
- **A Discipline lost for the rest of the book** (Book 24's 61, 289 and 334, Book 25's 185 and 296: one
  Grand Master Discipline of his choice, given back after the book). The player keeps it unused by hand; a `pick`
  of a Discipline that the gates and bonuses then leave out until the book ends would take it. It is
  the table's todo there.
- **A money changer** (Book 23's 37: 5 Lune for each Gold Crown; 74: 4 Torqs for each, which 161's
  gate then asks for). A loot entry buys an item in any coin but cannot buy a coin with Gold Crowns, as
  its `coin` names the price's coin; a buy of so many of a coin for one Crown, as often as he likes,
  would take both. They are the table's todos there; the walk lists 161 -> 236 as never opened.
- **A fee or, short of it, an item** (Book 23's 32: 8 Lune or 2 Gold Crowns, else 1 Weapon or 1
  Backpack Item of his choice). The section has one way on, so no gate can split it; a `take` that
  asks the price first and a `pick` only when he is short would take it. It is the table's todo there.
  Book 27's 45 and 83 ask a price in kinds (a Weapon, 3 or 4 Gold Crowns and a Backpack Item, what he
  lacks paid in other things of like worth): a `take` of the Crowns and a `pick` of each kind would
  take it where he holds them all. Their todos there.
- **Offerings that give back ENDURANCE** (Book 21's festival: 182, 1 for each Gold Crown laid down; 277,
  3 for each Backpack Item; 103, 6 for each Special Item but the Moonstone and the Iron Skull). 182's
  stake takes the Crowns but not the points; a stake or a pick that restores so much a unit would take
  all three. They are the table's todos there.
- **A fixed total off a fight's ENDURANCE losses** (Book 25's zombie fights, 140, 172, 187 and 222:
  the Platinum Amulet takes 5 off what their three rounds cost him in all). The rounds take each loss
  in full; a fight field for a total spared, given back when the fight ends, would take it. It is the
  table's todo there.
- **A healing item eaten with a Meal** (Book 25's Obhanthor and Venell: 5 ENDURANCE a dose, with a
  Meal). `heal` restores the points but leaves the Meal, which the player crosses off (none with Grand
  Huntmastery where it finds food); an item flag that eats a Meal with each dose would take it.
- **A Special Item that heals when used** (Book 22's Pouch of Seota Dust, given at 167: 10 ENDURANCE,
  once). `heal` and the Laumspur button take Backpack Items only, so the player drops it and adds the
  points by hand; `heal` read on a Special Item too would take it.
- **A Kai Weapon notched for good** (Book 27's 46 and 323: its bonus 2 less; 122 and 248: 1 less). The
  bonus is the item's `cs` and `more`, the same for every hero; a hero field taken off both, kept from book
  to book, would take it. It is the table's todo there, the player taking it off by hand in each fight.
- **A potion that heals only beside another** (Book 26's Ashexa, 206: 5 ENDURANCE a dose when swallowed
  with a dose of Laumspur, besides the Laumspur's; from 77 on, 5 alone). `heal` restores its points
  whenever drunk; a `heal` that needs a Laumspur dose used with it, lifted by a mark set at 77, would
  take it. The player adds the points by hand (the item's note, and the table's todo at 77).
- **A bag that holds more Backpack Items** (Book 26's Drodarin Bag of Holding, 330: five more, taking one
  place). `LW.backpackMax` is the series' ten; an item field adding to it while carried would take it.
  The player keeps the five past ten in mind (the item's note).
- **Half the Arrows lost** (Book 27's 131, rounded up). `take` halves gold, Meals and coins (`'half'`,
  `round`) but not `arrows`; the same for Arrows would take it. It is the table's todo there.
- **A bundle price, or the lot for one Special Item** (Book 28's 192: three Backpack Items at 4 Gold
  Crowns each, all three for 10, or all three for one Special Item of his choice). `loot` prices each
  entry alone; a price for the whole lot, and a `pick` of a Special Item that hands over every entry,
  would take it. It is the table's todo there.
- **A foe who fights with the hero's own Kai Weapon** (Book 28's 71, 136 and 254, footnotes 7-9: if the
  player allows its magic to work for him, the robber's COMBAT SKILL rises by 2 for Illuminatus
  underground, 3 for Valiance against a hero with Kai-alchemy or Magi-magic, 2 for Kaistar at night, and
  falls by a notch from Book 27). The panel shows the printed figure; a control on the fight's panel that
  adds the right number for the stolen weapon would take it.
- **The Sun Lord improvements with numbers** (rules-books.md, Book 28's addendum: Grand Weaponmastery's
  burning edge, 1 ENDURANCE more lost by the foe in each round he wins, not with an all-wooden weapon;
  Kai-surge's Kai-blast, two Random Numbers added, a 0 as 1, lost by the foe at a cost of 4 ENDURANCE to
  him, with no other psychic attack). The player changes the ENDURANCE by hand; a round option for each
  on the fight's panel, at Sun Lord with the Discipline, would take them.
- **A round's change that gives back, read as a loss** (Book 29's 100: in round 7 Zashnor gains 5
  ENDURANCE, `foeEach: -5`; 70, Kai-surge at no cost, written as a fixed +8 with no mind attack offered).
  The numbers come out right, but a negative `heroEach` or `foeEach` would log "loses -5"; words for a
  gain would take it. Zashnor's partial resistance (Kai-surge +4 for 1 a round) and 116's Psi-surge (+6
  for 2) are given whoever has them, as the engine cannot offer a mind attack with a fight's own numbers;
  a fight field for the surge's bonus and cost would leave the choice to him.
- **A loss dealt that grows past a threshold** (Book 29's 342: each round he takes more than 3 ENDURANCE
  from Klüz, it loses 1 more). The rounds multiply or add every round alike; a `foeEach` that holds only
  when the round's loss passes a number would take it. It is the table's todo there.
- **A weapon's power that grows, or costs once** (Book 29's Anseng's Kirusami: 3 ENDURANCE in the first
  round of the first fight it is used in, and from 119 the undead's losses tripled, 4 the first time).
  `undead` doubles only and `wieldCost` costs every fight; a multiplier and a one-time cost would take it.
  The table's todos at 119 and 125.
- **A drain an item may lessen by a draw** (Book 29's Kenga's Ring: each time the Eye of Agarash drains
  him, a number drawn, 6-9 sparing 1). The drains are `when`s on arrival; a `lessen` for them, held by the
  ring, would take it. The player draws by hand (the item's note).
- **A loss that carries what goes with it** (Book 29's 101: the first Weapon lost, and if it is the Bow, every Arrow
  too). `take` by place cannot look at what it took; an `also` on the taken item's kind would take it. The table's todo.
- **A way that opens once he has traded here** (Book 29's 105: Pau Ping tells the way, 180, only to one who bought or sold
  a potion in his shop). A `need` on a trade made in this section would take it. The table's todo.
- **Money lent to stake** (Book 29's 114: with no Gold Crowns, Quang lends 3 for the wager). A stake with a loan when the
  purse is empty would take it; the player adds the 3 by hand. The table's todo.
- **A Quiver that holds more** (Book 29's 344: the Imperial Armoury's Quiver holds 12 Arrows, the page's 6). A Quiver item
  with its own capacity would take it. The table's todo.

### Book notes outside the steps

Things to check while a book goes through its steps, which no step asks for:

- Book 3's sledge food is left to the text.
- Book 3: what its 2026-10-09 play-through left to the player is now applied (Sixth Sense below
  Guardian, the Effigy or the Sommerswerd at 173, 108's two ways out in mid-fight); check it in the
  next play.
- Book 13's 16 asks for Baylon's Bough Fungi, found in Book 11 (146), a Backpack Item: Book 12's
  rules carry only Weapons and Special Items, so no character can bring them to Book 13 and 277
  never opens (ruling R18 keeps them after 277). The owner's reading: leave it, or carry Book 11's
  Backpack Items through Book 12 (as the Grand Master series carries them in).
- Book 2's `labels.json` is still a copy of Book 1's, kept apart so Book 2 can gain its own city
  maps. Its `style.txt` is its own (written for a repaint never made), not the one the map was
  painted with.

### Pictures in hand for later fights

For step 7 in the books still open (all git-ignored, personal use):

- The owner's drawings in `art/plates/` not yet used: an elf swordsman, two swordswomen (Book 4's
  hooded bandit leader, section 233, may suit the hooded swordsman too) and two painted peasants.
- `art/plates/bestiary-gourgaz-zlanbeast-vordak-doomwolf.webp`: the owner's photo of a printed
  bestiary spread. Its Vordak and Doomwolf are used; the Gourgaz and the Zlanbeast or Kraan need a
  careful crop (photographed at an angle, text wrapped round) and a levels setting.
- Citadel's Dec 1984 Lone Wolf miniatures flyer (`art/plates/citadel-c41-flyer-1984.jpg`; personal
  use, the site says not to copy): line drawings, eight crops used in Books 1-2; more may suit.
- The illustration index (`data/projectaon/ill-index.json`, `about/ill-notes.json`) notes all 405 pictures
  of Books 1-20, for borrowing another book's picture (items.md, "Fight pictures").
- **What each picture and enemy is** (`about` and `foes`, ADR 0008), left for the owner: reading
  them on the sheets and correcting any; about 110 pictures, mostly small, say the text does not say
  what they show. The stand-ins' entries still describe the picture itself (owner to decide). The
  small pictures have no `shows` note (`--missing`, "no note").

### Rules sweep once the series is done (after Book 20)

Book addenda are written per book and checked by the rules diff, so they need no re-read. What can
fall behind is the rest:

- **Engine features reaching back.** A mechanic added for a later book (as `grandBow`, `wieldCost`,
  coin purses and stakes were) may cover a spot an earlier book left to the player or as a `todo`.
  Each time one is added, grep the earlier addenda in `rules-books.md` and the item tables for "left
  to the player", "by hand" and `todo` that it now covers (mechanical: a Sonnet subagent's job).
- **The series sections.** After Book 20, read the common, Kai, Magnakai and Grand Master sections
  of `rules-books.md` once against what the engine does then, and bring every Engine column and
  "Book N lists ..." line into line.

### Oddities the unit tests noticed

Maybe deliberate, so left: `plates_file.put()` drops an entry's earlier crop or levels when saved
without them; the importer marks the highest section `victory` even when it is a dead end;
`map_labels.py` defines `norm` twice.

### Not yet checked

- Magnakai rules in play: Books 6-12 played through with the engine in Node from 2026-10-21 to
  2026-10-23; not yet on the iPad.
- The baked 4K map on the iPad: its load time, fit, pinch zoom and long-press.
