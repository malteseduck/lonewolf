# Putting a book's items and fight pictures in

Two jobs done by hand for each imported book, after importing it and writing its reading copy
(`tools/reading_copy.py`): the **item table**, so the engine gives, offers, takes and gates what the
text says (spec 4.5a), and the **fight pictures**, so every fight has a plate (spec 6.5). Book 1
has both (2026-10-01); Book 2 has both (table 2026-10-01, pictures 2026-10-02). Books 3-22 have
their tables (Book 3 2026-10-03, 4-12 2026-10-05, 13 and 14 2026-10-17, 15, 16, 17 and 18 2026-10-25, 19 and 20 2026-10-26, 21 2026-10-31, 22 2026-11-02, 23 2026-11-03, 24 and 25 2026-11-13, 27 2026-11-16, 26 2026-12-02, 28 and 29 2026-12-13). The field reference is in `book-format.md` ("Section", "Item tables").

Never put the book's text anywhere but `data/projectaon/`: tools print section numbers and
counts, the table holds only the book's short item names, and everything else is in our words.

## The item table

| Step | What | Tool | Kind of work |
|---|---|---|---|
| 1 | Import, and write the reading copy | `tools/import_projectaon.py`, `tools/reading_copy.py` | certain |
| 2 | List the sections to read | `tools/item_sections.py <book>` | certain |
| 2b | Draft the table from the plain readings | `node tools/items_draft.mjs <book>` | certain |
| 3 | Read them and finish `items-<book>.js` from the draft | by hand | judgement |
| 4 | Icons for the book's new items | `tools/fetch_icons.py` | choice |
| 5 | Check the table | `node tools/check_items.mjs <book> --json` | certain |
| 6 | Try it in the page | the console hook, storage off | certain |
| 7 | Register the table | `ITEM_TABLES` in `main.js` | certain |

### 2. The reading list

Lists in a section (what a shop sells, what a body carries) come through as lines starting with a
dash. Book 2's first import dropped them; check a new book's shops show their wares.

`python tools/item_sections.py <book>` scans every section for item, gold, Meal, Endurance and
Combat Skill wording and writes those sections, from the reading copy, to
`data/projectaon/<book>/items-reading.txt`, each with its choice lines under it (`  > `). It casts
wide (Book 1: 176 of 350, of which 65 needed an entry). Read all of it: the item's name is often
in one sentence and the instruction in the next. Choice lines like "If you have a Golden Key" or
"If you wish to pay 10 Gold Crowns" are the gates (`need`).

Besides the item words, it takes general signs (ADR 0036, never one book's phrase): a gate on
anything carried, held or worn, whatever the book calls it ("if you possess / are carrying / do not
have a ..."; not one on a discipline, a skill or a rank), a choice to use, give, offer, pay or trade,
gold however it is named, eating or food, and a fight's rule for some rounds. On 2026-10-17, against
Books 1-13's tables, that cut the table sections it left off the list from 50 to 24 (per book: 1, 1,
9, 2, 1, 0, 2, 2, 2, 2, 1, 1, 0), for 94 more sections listed that have no entry (1628 to 1722; 3095
of 4600 listed, from 2975). Those left are mostly gates on a book's own thing named in lower case,
fights whose correction the text gives no sign of, and a few marks: the agent's reading finds them.

### 2b. The draft

`node tools/items_draft.mjs <book>` (the dashboard's **Draft table** at step 5; ADR 0036) reads the
imported sections a sentence at a time and writes `items/items-<book>.js` with only what a sentence says
outright, in no condition: Gold Crowns and Meals found (`give` when pocketed or handed over, `loot` when
offered; Meals found are `loot`), known items found, offered or erased, `{arrows: n}` where the text says
to deduct them, `{weapons: 'all'}` and the like, Gold Crowns erased (`{gold}`, unless every way in paid them
at its gate), a thing lost by its place on the list (`{at}`) or of the player's choice (`{pick, n}`), Endurance
lost or restored on arrival (a wound in brackets counts, and a restoration told as an event, "(restore 3
ENDURANCE points)"; one that describes a thing, "restores 3", happens nowhere), and the gates on a choice: a known item
(`{item}`, `not` for "if you do not have"; one of a list, `item: [...]`), a weapon by its kind
(`{any: [{weapon: ['sword']}]}`, so a weapon-like item such as the Sommerswerd or the Silver Bow counts; a Bow
with its Arrow, `arrows: 1`), a fee (`{gold, spend: true}`), a sum held (`{gold}`, or its other side with `not`; `spend`
when the section it leads to hands it over), or his Endurance (`{ep}`). It also reads a shot's ranges from its
choices (`bowShot`, where the text adds a bow skill; the bonus stays a todo), and a fight's plain rules (`undead`,
a first round's change, a win within so many rounds). Endurance written on a choice goes where the tables put it: a Random
Number's range is a `rolls` entry, a lone way on is taken here, otherwise on the section it leads to (on
arrival when nothing else leads there, else `when: [{came}]`).

A known item is one id with that name in `LW.ITEMS` or another book's table. Left out: a name two ids
share, an id with a book's number (`skeletonKey7`: another book's key is another key), a name inside a
longer one ("Magic Spear", "Jar of Laumspur"), and a place a thing is kept ("in your Quiver"). What a
sentence says under a condition (if, unless, a Discipline named in the paragraph, a Random Number, what
someone says), a shop or a list of wares, an Arrow shot (none where every way in or every way on is itself a
shot, which spends it), or an item no table knows yet, becomes a `todo` naming it ("Gold Crowns and Endurance: as the text says").

A sentence those readings leave silent still gets a todo when it shows a sign (ADR 0036: a todo over
a miss, from general wording only, never one book's phrase): Action Chart, Special or Backpack Item
wording (also in brackets, which are otherwise dropped; not right after the sentence it belongs to,
nor about a number to note); a capitalised Arrow, or in a Random Number section a Bow, bow-skill or
missile bonus (`a bow shot`); ENDURANCE with a loss or gain word (not "if your ENDURANCE score is",
nor an enemy's); Crowns or gold with a loss, paying or pocketing word; Meals; "your Backpack /
Weapons / equipment" or a known item with a loss word (`items lost`); a known item given or offered,
"you may take it", or a thing taken "from your Backpack" or pocket; and in a Random Number section, an
item or the weapon in use changing the number. A choice line it cannot read gets `a gate` when it is
open only to who holds something ("If you still have the...", not a Discipline or rank), can pay, or
names a known item, or hands over or uses something ("If you wish to show him your Pass"), or goes by the weapon in hand, or a rank
the importer did not read ("but have yet to reach"), or several Disciplines it read as one (what an earlier adventure did is the player's: no todo). A
free draw the importer could not settle gets `a draw`. A fight gets `a fight` where a sentence names rounds, doubled or halved losses, or a COMBAT
SKILL change the importer did not take up; in a series with a Kai Weapon, every fight (ADR 0047).

The
file's first line (`// DRAFT by tools/items_draft.mjs`) marks it unread: step 5 is not done while it is
there, and the items-tables test leaves such a file out. The draft writes no book items, marks or stakes: those,
and the reading list's other sections, are step 3's.

The made-up demo book's table (ADR 0046) is `demo/<code>/items.js`; the draft and `check_items.mjs` read it
there, so it counts as a table already there.

With a table already there the draft never touches it: it goes to `data/projectaon/<book>/items-draft.js`
and is compared with the table, reading by reading. On Books 1-12 (2026-10-14) the tables agree with 457
of its 473 readings (Endurance 220 of 226, gates 194 of 202, finds 38 of 40, losses 5 of 5); most of the
rest are gates the tables leave open. With the signs (2026-10-17, Books 1-13): 4,600 sections, 1,171
with a todo (889 before), 913 of them sections the table has an entry for; 258 false alarms (187
before). It leaves 187 of the tables' 1,397 sections untouched (384 before): 114 fights, and 73 others,
chiefly Discipline gates, marks, a book's own item named in lower case, forced Meals (the importer's)
and number changes by a Discipline. Books 1-12 alone: 1,070 todos, 231 false alarms, 177 untouched
(104 fights, 73 others).

On Books 1-21, each book's own table left out of the names it may use (2026-10-31): sections with a todo 1,950 to 1,921; false
alarms, a todo where the table has nothing, 416 to 241; table sections neither filled nor flagged 371 to 166 (fights alone 221 to 53). Of the readings
it newly fills, the tables agree with 26 of 29 shots, 55 of 57 first rounds, 33 of 35 wins within, 45 of 46 undead. What is left unflagged is chiefly marks,
Hunting barred by a ruling, things used with no item wording and `when`s: the agent's reading finds them.

How far each reading can be trusted (2026-10-17, Books 1-13, against the tables' 73 untouched
sections other than fights):

| Read | Sections (of 4,600) | Table entries missed |
|---|---|---|
| the draft's todos | 1,171 (25%) | 73 (about 6 a book) |
| the todos and the reading list (step 2) | 3,124 (68%) | 12 |
| both, and a search for each of the book's own item names | the same, and the hits | 7 |

The 7: two Fireseeds used but only described, never named (Book 7's 157, Book 9's 106), a Backpack
lost with no loss word (Book 9's 346), a gate on a Discipline or rank (Book 3's 289), one on a mark
(Book 8's 31), a mark (Book 1's 284) and a forced Meal, the importer's (Book 4's 13). Of the 114
untouched fights, 112 are on the reading list. So the todos, the list and the name search miss about
one entry in two books, where the todos alone miss about six a book; but the list is two thirds of a
book, so the three together save only about a third of a full read.

### 3. What each section gets

Decide each section by what the text says, outright:

- **give**: he is handed it, or pockets it, with no choice in the text ("you find 3 Gold Crowns and
  pocket them", "he hands you the pendant", "you slip the Gem into your Backpack"). Taken on
  arrival; what does not fit stays on the page with a note.
- **loot**: his to take or leave ("you may take", "if you wish to keep"). A button each. "Either
  the Dagger or a Spear" is two entries with the same `or`.
- **take**: lost outright ("they take your Backpack and Weapons", "erase the Gem"). When the text
  lets him choose what is lost (which weapon breaks), use `weapons: 'one'` (it decides only when
  he has one) or a `todo`.
- **ep**, **cs**: stated changes ("lose 2 ENDURANCE points"; "your COMBAT SKILL is reduced by 1
  for the rest of your life"); `ep: 'full'` for "restore all lost ENDURANCE". Not the Meal rule's
  "or lose 3" (that is `meal`), and not a loss tied to a Random Number (that is `rolls`).
- **rolls**: what a number drawn in the section does, where the text says so in the section itself
  rather than in choices ("if 0-6, the Kraan has ripped away your Backpack").
- **meal**: a forced Meal the importer missed (it reads "must (also) (now) eat a Meal", "1 Meal" or "2 meals", and "Unless you eat a Meal now", "meal" in either case).
- **need**: gates on the choice to a section: `{item}`, `{item, not: true}` ("if you do not
  possess"), `{gold, spend: true}` (paying), `{any: [cond, ...]}` (any one condition, which may be
  `{disc}`, `{rank}` or `{item}`: "Nexus or a Platinum Amulet"). Any other Condition (a `mark`,
  `packItems`, `items`) goes inside `any`, or the page ignores it; `check_items` reports a key it would ignore.
- **fight**: where the importer misread a fight's Combat Skill adjustment: `mindforce` for an
  enemy's mind attack that Mindshield blocks (Book 1's Vordaks), `unless: [items]` for a penalty
  an item spares (the Burrowcrawler's darkness and a Torch with Tinderbox), `unarmed: true` when the
  penalty is the text's "you are unarmed" (the engine already gives -4 with no weapon), `ambush:
  true` when the `csMod` is what a surprise attack or ambush costs (Huntmastery spares it; mark
  these in every Magnakai and Grand Master book). Since 2026-10-03 the importer reads a whole-fight change given or
  spared by a discipline itself (`csIf`, `csUnless`) and leaves as text any for some rounds only,
  "instead of" a normal bonus, or from a weapon's or item's power: check those sections, and give
  the `csMod` here where it is certain, with `csIf` / `csUnless` when a discipline decides it (Book 3's
  137: a foe only partly immune, so Mindblast adds 1, is `{csMod: 1, csIf: {disc: ['mindblast']}}`).
  `evade: {after, to}` where the text allows evasion in its prose rather than in a choice (Book 3's 108).
- **bowShot** (Magnakai and Grand Master books): a Random Number that is a bow shot, `{to: [lo, hi]}` for each
  choice it decides, with the ranges of the total as the text gives them (use 99 for "or
  higher"). Leave out the choice for having no Bow. The engine adds Weaponmastery and spends the
  Arrow. Arrows found or bought are `{arrows: n}` in `loot`; lost ones `{arrows: n | 'all'}` in `take`.
  A discipline's bonus the text gives on the shot, which the importer does not read there, is an
  `rntMod` (Book 6's 170: `[{disc: 'huntmastery', plus: 1}]`). Where a Grand Master shot gives Grand Weaponmastery with Bow its own
  number, that is `grandBow: n`, used in place of the +5 (ruling R10; Book 13's 104, 176, 303: 3).
- **food as a Meal**: an item the text says can be eaten as a Meal gets `meal: true` (Book 1's
  Laumspur).
- **the engine's rules first**: before a `todo`, use what the engine applies (book-format.md):
  `when` for a change under a condition, `take` with `pick` / `at` / `stash` for losses he chooses or
  counts by place, `back`, `mark`, `stake` / `settle` / `sell`, coins, and the fight's `rounds`, `stop`,
  `won`, `wounded`, `mind`, `keep` and the rest. Conditions reach items, weapons in hand, counts and marks.
- **todo**: what is left to the player, in our words, shown as "By hand: ...". Never guess.
  Name only controls the page has: every section has a "By hand: turn to" box under its choices
  (the puzzle box, smaller), and a fight has "By hand: stop the fight" under its log. That stop wins
  nothing unless the fight has `byHand` (why, in our words): give it only where the text ends the fight
  a way the engine cannot apply, and prefer teaching the engine the case (ADR 0027).
- **shops** (Book 2 on): each ware is a `loot` entry with `cost`; "choose any two" is a group with
  `or` and `pick: 2`, "buy one only" a group with `or` (bought wares too), "up to N" is `max: N`.
  A trader who buys is `sell`, Arrows by the number at once `arrows: {n, gold}`. A price that may be
  paid in items is `need.instead` on the choice (`short: true` when only if he cannot pay the gold;
  Book 6's 17 and 132). Gold won or lost by a number is `rolls` with `gold`.
- **book weapons**: a Special Item that fights (the Sommerswerd, the Magic Spear) gets `weapon`,
  and `cs` / `undead` where the text gives them. A fight only one weapon can win is `with`; a
  bare-handed one is `with: 'none'` with the importer's -4 cleared (`csMod: 0`).
- **effects written on a choice** ("restore 2 and turn to 312") go on the section turned to, but
  only when nothing else leads there (check who links to it); otherwise a `todo`.
- **starting equipment** is not in the item table: each book's kit is `LW.KITS` in
  `shared/rules-series.js`, from rules-books.md's addendum. A kit item the engine lacks goes in
  `LW.ITEMS` (core.js) or, if only that book has it, the book's `ITEMS`.

Item ids are one list for every book (an item carried from one book is the same item in the
next). An object met in several books (the Dagger of Vashna, the Silver Bow of Duadon, the Oede
Herb) is defined once, in the first book that has it, and later tables use its id. A new item whose
natural id is taken by a different object, or a generic one (a key, a blanket), gets the book
number as a suffix (`silverKey3`, `blanket9`).

Kinds: the text says "Special Item" or "Backpack Item" for most. Where it does not, keys, papers
and things worn are `special`, other goods `backpack`; say so in the plan when unsure. Give a
book item a `name` (the book's label), `kind`, `glyph`, and where useful `heal`, `ep`, `about`
(our words: what it is for). Standard items (weapons, Laumspur Potion, Helmet...) are in
`LW.ITEMS` already, with the kit items (Shield, Padded Leather Waistcoat, Lantern, Fireseed, Rope,
Tinderbox, Alether, Badge of Rank, each book's map). A potion with a fight effect (Alether) is
described, not applied.

Gold found is a `give` when it is pocketed in the text, a `loot` when it is offered.

### 4. Icons

Each book item gets a glyph from game-icons.net (CC BY 3.0), the set the rest of the page uses.
Find a name on https://game-icons.net, then `python tools/fetch_icons.py author/name ...`; it
saves to `assets/icons/` with the background square removed, and says "not found" for a wrong
guess. Add each to `assets/icons/README.txt` under its author. Book 1's: cut-diamond (Vordak
Gem), gems, key, skeleton-key, scroll-unfurled, scroll-quill, gem-necklace (Crystal Star
Pendant), standing-potion (Alether), soap, torch, flint-spark (Tinderbox), backpack.

Once the table exists, the dashboard's item sheet (step 5, "Open item sheet"; ADR 0021) shows every
item with its icon, and the owner changes one there, from the icons here or from game-icons.net
(fetched and credited the same way).

### 5. Check

`node tools/check_items.mjs <book>`: errors (sections, choices, items or icons that do not exist,
unknown fields), the counts, and the flagged sections the table leaves out. Every left-out
section should be one that was read and judged to need nothing. Book 1: no errors; 12 items, 65
sections; 103 left out (four found on a re-read, 2026-10-09). Book 2: no errors; 13 items, 117 sections; 98 left out (three it first
listed were real misses, so read the list; a full re-read on 2026-10-09 found nothing more). Book 3: no errors; 17 items, 118 sections; 106 left out (a full re-read on 2026-10-09 turned one
todo, 137's partial Mindblast, into a fight change). Book 12: no errors; 16 items, 121 sections; 127
left out (a full re-read on 2026-10-10 found seven misses, among them a Special Item lost in a section
with no item wording, so also search the whole book for each of its item names, and two evasions
the importer read as "at any time"). Book 13 (from the script's draft, 2026-10-17): no errors; 14 items, 105
sections; 153 left out. The draft had 104 sections, 83 with a todo; 18 of the other 21 needed nothing
more. Another 24 sections it did not touch needed an entry: fights, bow shots, Arrows loosed, a Copper
Key found, the disguise given or gated, and four Endurance restorations in brackets (now its todos). Two forced Meals (83, 133)
written "a meal" the importer missed then; it reads them now (Book 10's 186 too, which its table already had). It knows every book's items, as the page does. Book 14 (from the draft,
2026-10-17): no errors; 16 items, 124 sections; 139 left out. Of the draft's 131 sections, 99 with a todo, two readings were
wrong (140's Spear both given and offered; the bow gates without an Arrow) and 23 sections it did not touch needed an entry:
fights (undead Vordaks, won-within rounds, doubled psychic bonuses, the Sommerswerd doubled), Endurance in brackets or in
prose (6, 21, 83, 101, 179, 207, 225), a forced Meal written "consume" (86), the climb's Rope bonus the importer could
not read (164, 277), and the sphere's spells tried once (marks). 128's fight ends when his ENDURANCE falls below 12, which
the engine cannot stop on: `byHand`, with the two ways on gated by his ENDURANCE. Book 16 (from the draft,
2026-10-25): no errors; 20 items, 132 sections; 96 left out. Of the draft's 136 sections, 94 with a todo, 20 needed nothing
(Meals the importer reads, Arrows already spent by a bow shot, gates on earlier adventures) and its 12 bow gates lacked the
Arrow. 16 sections it did not touch needed an entry: the Deathstaff taken (57, 157, 225, 318) and used (65, 345), fights
(rank bonuses, rounds-only penalties, halved psychic bonuses, 39, 97, 132, 257, 284, 306, 336), 174's fee and 236's gate on the
weapon held, and footnote 10's turn (93). Three importer misses came back here and are fixed in the importer: evasion
"after six rounds" read as 0 (39, 52, 268, 304), "immune to Mindblast and Psi-surge, but he is vulnerable to Kai-surge" read
as immune to all (Cadak), and forced Meals written "eat 1 Meal" or "eat 2 meals" (222, 112).
Book 15 (from the draft, 2026-10-25): no errors; 11 items, 86 sections; 161 left out. Of the draft's 98 sections, 73 with a todo,
about 20 needed nothing (Meals the importer reads, Arrows already spent, a coin tossed and put back at 56, which the draft read as
found), and its 9 bow gates lacked the Arrow. Sections it did not touch needed an entry: fights (rounds-only penalties, a first round
without loss, won within or stopped after so many rounds, psychic bonuses doubled, Kai-surge adding only 1: 32, 44, 121, 198, 232, 244,
254, 297, 305, 335), Endurance in prose (145, 190, 312), the Jadin Amulet's bonus on a later draw (81), and two draws the importer left
free (193's Rope bonus, 238's by the weapon in hand). Three engine gaps were filled: `epCap` (156), `wield: ['special']` (238) and a
chosen thing used by one dose (212). No importer miss came back.
Book 17 (from the draft, 2026-10-25): no errors; 9 items, 124 sections; 110 left out. Of the draft's 105 sections, 70 with a todo,
about 15 needed nothing (Meals the importer reads, gates on earlier adventures, Ropes retrieved, not lost) and its bow gates lacked
the Arrow; 68's and 138's "all but spaces 4 and 6" it read as the whole Backpack. Sections it did not touch needed an entry: fights
(undead foes, the Sommerswerd barred or required, psychic bonuses doubled, won within so many rounds, stopped after one or two, Tagazin
stopped at 25, 67's and 137's two-handed weapons; 23, 31, 42, 50, 53, 77, 89, 110, 121, 125, 130, 167, 214, 230, 239, 242, 260, 264, 275,
277, 279, 288, 310, 341), 123's number carried to 45 by marks, and 171's seizure given back at 63. Two importer misses were fixed:
"immune to all forms of psychic attack, except Kai-surge" read as immune to all (25 fights) and "after the third round" read as 0
(89, 110, 275); the engine's `rolls` took `if` / `unless` (75: the loss doubled unless he has Deliverance).
Book 18 (from the draft, 2026-10-25): no errors; 16 items, 104 sections; 126 left out. Of the draft's 113 sections, 87 with a todo,
three readings were wrong (103's and 234's Crowns paid read as found; 188's 40 Lune read as 10 Gold Crowns), 345's loss is 6 with
Kai-screen, 137's two losses it read as one, and its 6 bow gates lacked the Arrow. Sections it did not touch needed an entry: 30's gate on
his ENDURANCE (again by hand, as in Books 1, 7, 14, 15 and 16: the importer reads such a clause in a draw, not in a choice), 33's and 303's
fights (won within three rounds; one round, who lost more), 39's and 253's Jewelled Mace, 98's Sommerswerd, the Sun-crystal given (100)
and erased (64), the monks' gifts and alms (154), the rope and Sabito draws (143, 163), the bow shots (297, 334) and the Arrows loosed
(178, 192, 243, 336, 341), the captures (236, 290, 335) and the saddle-bags that replace them (202). 331's toll, any Special Item but
the Sun-crystal, is a pick's `but`.
Book 19 (from the draft, 2026-10-26): no errors; 9 items, 122 sections; 135 left out. Of the draft's 127 sections, 99 with a todo,
about 20 needed nothing (Meals the importer reads, the enemy's arrows read as Arrows, discipline gates the importer reads), 126's
second loss (Teleport's 4) it missed, and its bow gates lacked the Arrow. Sections it did not touch needed an entry: fights (one round
against the dragonfly, 75, 116, 340; won within three or two rounds, 217, 241; the first two rounds without loss, 194; 237's loss written
"five", which the importer reads only in figures; the door at 283 an obstacle), gates the importer read in part (209 and 138: a Bow,
Magi-magic and a rank; 187: a bladed weapon too), two draws it left free (122's bonus with a cap, 226's "If it is 10 or lower"), the Arrows
loosed (106, 136, 138, 196, 209) and the weapon destroyed unless a Special Item (154, 328). The duel at 304 (a fixed Combat Ratio,
the foe's ENDURANCE his own) the engine cannot fight: a todo.
Book 20 (from the draft, 2026-10-26): no errors; 8 items, 138 sections; 101 left out. Of the draft's 149 sections, 120 with a todo,
27 needed nothing (Meals the importer reads, Arrows already spent by a bow shot, gates on earlier adventures, coins only
described), 317's Arrow loosed it read as a bow shot, and its bow gates lacked the Arrow. 16 sections it did not touch needed an entry
(21, 32, 42, 59, 62, 121, 122, 138, 141, 149, 170, 186, 205, 266, 299, 318), and others more than its todo said: fights (undead foes,
32, 121, 211; Skarn-Ska's and the magic blades' more against some foes, 64, 185, 193, 211; stopped when the Dragonlord is down to 20;
the first two rounds without loss, 282; psychic bonuses doubled, 212, 318; 299's burning edge), four draws left free (42, 62, 149, 205:
by his ENDURANCE), 186's gate on his ENDURANCE, the gates with a top rank or a span of ranks (21, 59, 85, 122, 141, 170, 266, 283),
138's ENDURANCE in prose, and 271's two Arrows loosed before the shot. 297 and 338, a puzzle whose death holds only without the three
keys, the importer reads as deaths: the table takes the ending back (`end: null`) and gives the death by a `when` with `dead`.
Book 21 (from the draft, 2026-10-31): no errors; 17 items, 140 sections; 135 left out. Of the draft's 164 sections, 140 with a todo,
about 40 needed nothing (Meals the importer reads, Arrows already spent by a bow shot, coins only described), three readings were wrong (166's
gift and 219's fee read as found, 208's Crown in a sentence about a Crown not paid), and its bow gates lacked the Arrow. 19 sections it did
not touch needed an entry: every fight the Kai Weapon's mark (ADR 0047; 21, 50, 60, 162, 210, 300, 303, 331), rounds-only changes (5, 44,
94, 192, 230, 257, 261), won within four rounds (31), the gates on a fee and on the three things sold (6, 54), and 251's footnote way on.
The check itself did not know the Kai Weapons, which 155's buyer takes as Special Items: fixed. No importer miss came back.
Book 22 (from the draft, 2026-11-02): no errors; 23 items, 139 sections; 135 left out. Of the draft's
141 sections, 110 with a todo, about 30 needed nothing (enemy arrows read as Arrows, coins only described, the importer's Meals, 219's
and 317's after a shot); its readings were wrong at 83 and 97 (the fee is 3, read as the "1 Noble = 1 Gold Crown" aside), 21 (the doll's
price paid at 126's gate, read as found), 223 and 308 (the Moonstone spared or recovered, read as lost) and 20 (the whole seizure, read as
the Moonstone alone), and its bow gates lacked the Arrow. Sections it did not touch needed an entry: the Arrows loosed (165, 306), the
weapon fallen (31's gate on a normal Weapon), the seizures given back (33, 187, 234, 279, 302, 308), the gaol's at 228 and 345, the fees
at 23, 30, 232 and 300, the finds at 7, 153, 206 and 220, the odd-or-even draws (8, 12, 37, 128, 202, 311) and every fight's Kai Weapon
mark. No importer miss came back. Rewritten 2026-11-03 for the coins (ADR 0047): Nobles are their own coin, found (7, 206), priced
(57, Nobles only; 61, 98, 116, 156 and the fees, each payable in Gold Crowns 1 for 1) and lost with the purse (20, given back at 308; 223).
8's draw wins Nobles, 156's Arrows are priced in them (or Crowns), the traders at 156, 164 and 278 pay in them (`sellCoin`), and the
way for too few at 66, 211 and 341 opens with neither 2 Nobles nor 2 Crowns. A price is paid in one coin, never a mix.
Book 23 (from the draft, 2026-11-03): no errors; 12 items, 131 sections; 133 left out. Of the draft's 147 sections, 120 with a todo,
about 35 needed nothing (the importer's Meals and gates, enemy arrows read as Arrows, coins only described), 36's loss is a death's,
155's way for too little is also the way for refusing (no gate), and its bow gates lacked the Arrow. Sections it did not touch needed an
entry: the Lune and Ren fees and finds (4, 52, 155, 246, 266), 166's shop and 120's buyer in Lune, the draws the importer left free by a
Dagger or a Rope (66, 76, 197), the bribes at 112 and 209 (stakes, settled at 26, 141, 347), 80's gate on having visited the Oridon Stone
(a mark at 104), 335's Flute, the Cavalia and Varedo seizures and their returns, the fights won within some rounds (34, 128, 284),
Karvas joining after three rounds (25), 60's single pass, and the Kai Weapon's marks. Torqs are no coin the page keeps (74, 161: by hand).
No importer miss came back.
Book 24 (from the draft, 2026-11-13): no errors; 23 items, 128 sections; 126 left out. Of the draft's 128 sections, 111 with a todo,
about 20 needed nothing (the importer's Meals and gates, a meal only eaten, 145's draw no shot, the Arrows of 262 and 293 loosed at 56), 267's
bounty read as a find of 0 Crowns and 318's supper as a Meal carried, and its bow gates lacked the Arrow. Sections it did not touch needed
an entry: the Kai Weapon's marks, three-round and one-round fights (75, 136, 154, 182; 80), the dog's first rounds and bare hands (101,
265, 312), 53's halved blows, Meals Grand Huntmastery cannot spare (13, 63, 162, 194), the vials, potions and Chalice gated and used, the
Kai Clothes stowed (156, 348) and spared at 67, and 328's offer, a stake added to the number by hand. 178's bonus for mastering the Kai
Weapon's kind is an `any` of each kind's weapons with its `mastery`. No importer miss came back.
Book 25 (from the draft, 2026-11-13): no errors; 20 items, 140 sections; 102 left out. Of the draft's 159 sections, 135 with a todo,
about 30 needed nothing (fights with no Kai Weapon named, the importer's Meals, draws and gates, shots already spent, a Rope used and kept), its
122 Black Amulet was Book 16's (another object: Chlanzor's is its own id, as is Rimoah's Platinum Amulet) and 12's Gnallia a plain 5 Meals
(Book 12's Meal of Gnallia), and its bow gates at 150 and 42 needed no Arrow. Sections it did not touch needed an entry: the Kai Weapon's marks,
the zombie's three rounds (140, 172, 187, 222; the Platinum Amulet's 5 off in all by hand), 265's first round, the free draws with an item's
bonus (57, 108, 144, 329) and 346's bonus for the Kai Weapon's kind, the odd-or-even losses (128, 151), the Kai Weapon lost at 49 and given
back at 341 with 153's gate on it, the Arrows loosed, 276's gate on another Arrow, and the curatives (Obhanthor and Venell with a Meal the
player crosses off). No importer miss came back.
Book 27 (from the draft, 2026-11-16): no errors; 11 items, 96 sections; 132 left out. Of the draft's 119 sections, 79 with a todo,
about 25 needed nothing (the importer's Meals and draws, the rangers' and the enemy's arrows read as Arrows, 316's Crown already paid at
15's gate, 59's meal only eaten, 166's Red Key used and kept), 325's Axe is the Kai Weapon Magnara, not lost, and its 26, 42, 161, 189, 223,
264 and 321 losses in prose or brackets it left as todos. Sections it did not touch needed an entry: the Kai Weapon's marks (97, 315, 126,
270), the robes' prices in Ren with their worth in Crowns (2, 181, 258, 343) and 159's toll in Ren or Crowns, the Ren found (80, 311),
the Claw and Compass given (103, 228), lost (72) and restored (246), 106's gate on Magnara, the draws by his ENDURANCE the importer left
free (63, 237), the Arrows loosed (6, 23, 173, 253, 312), and the Kai Weapon notched by the Claw (46, 122, 248, 323: by hand, as is
131's half of the Arrows). No importer miss came back.
Book 26 (from the draft, 2026-12-02): no errors; 14 items, 138 sections; 111 left out. Of the draft’s 151 sections, 121 with a todo,
about 30 needed nothing (enemy arrows and crossbow bolts read as Arrows, a Bronze Disc or Sun-crystal only used, draws the importer reads),
its Bronze Disc was Book 19’s (another object: `bronzeDisc26`, as the Sun-crystal is not Book 18’s), and it left as todos the
Endurance at 24, 54, 69, 91, 94, 190, 296, 315 and 333. Sections it did not touch needed an entry: every fight’s Kai Weapon mark (all
come after 318, underground by footnote 8; the wasps winged, the golem and the tomb’s lid stone), the lid fought as an obstacle with
no attack of the mind (27, 299), the gates the importer read in part (32, 228, 243, 251: the Bow and an Arrow besides Magi-magic and
the rank; 194: Bardsmanship besides the rank), 118’s gate on Magnara, the draws it left free (44 the number lost, 48, 158 and 262
odd or even, 180 the Rope, 192 the Kai Weapon’s kind), the first two rounds without loss (146, 215), the Jug of Vinegar thrown (152,
298) and 332’s find, the same as 37’s. No importer miss came back. A re-read on 2026-12-11 (139 sections) added the two ways
the importer left open to every rank, as Book 20's table gates them (`below`): 153's for Assimilance short of Kai Grand Guardian and
206's short of Kai Grand Defender.
Book 28 (from the draft, 2026-12-13): no errors; 9 items, 91 sections; 91 left out. Of the draft's 99 sections, 71 with a todo,
about 20 needed nothing (the importer's Meals and fight bonuses, fights with nothing the Kai Weapon's table names, the Arrow of
Atonement only moved about, 26's Arrow already spent at 73's shot), 233's gate on any spear is on the Kirusami the text names, and
65's shot is the Arrow of Atonement, a Special Item: a `bowShot` there would have wanted and spent a Quiver Arrow, so it is a plain
draw with Grand Weaponmastery with Bow's +5 (`mastery: 'bow'`) and 137's and 173's way there is gated on a Bow and that Arrow. It
left as todos the Endurance at 28, 83 and 241. Sections it did not touch needed an entry: the Kai Weapon's marks where the text
says night, day, underground or names the weapon (17, 18, 50, 54, 76, 148, 200, 243, 262), the Chagarashi's first rounds without
loss (18, 243), the Kai Weapon dropped for a fight (106, 172, 225: `barred`), stolen (139) and given back (12, 128), the trapdoor
fought as an obstacle with no attack of the mind (76), 103's gate the importer read in part (Magi-magic, besides the rank, a Bow and an
Arrow), 36's span of ranks and the ways for who lacks a Discipline at a rank (16, 95, 178, 261, 289), 248's for neither, the
Deliverance-lessened burns (138, 185, 213), 87's potions and 239's Rice Wine. Rakholi's prices are in Ren with their worth in Crowns
(124, `alt`); 234's winnings are Ren by `rolls` `coins`. No importer miss came back.
Book 29 (from the draft, 2026-12-13): no errors; 32 items, 207 sections; 83 left out. Of the draft's 188 sections, 165 with a todo,
about 20 needed nothing (Meals only eaten at someone's table, the Arrows of a volley already spent by its shot, a painting's Arrow, a
Bow only dropped on deck), and 189's bow shot it left as a todo. It left as todos most of the book's Endurance, which is chiefly the Eye
of Agarash's drains (1 with Kai-screen: `when`s), the gates on the book's own items (the Pass, the Samor Queen, Anseng's
Kirusami, Tazheng, the Sabito tincture) and sixteen shop sections priced in Ren. Sections it did not touch needed an entry: every fight's Kai
Weapon mark (day on the roads, night at Vabou's walls and Dwala; Xaol and Zashnor also reptile and magic, as the text names Spawnsmite
and Valiance), the Wardstone's 3 against every undead foe, the psychic fights with no weapon (70, 116, 222) and their surge's own
numbers (100, 121, 256), one-round passes (48, 194, 157, 324), fights won within so many rounds that go on by another section (66,
265, 100), 131's ally from round 2, the ways for who lacks a Discipline at a rank (24 sections, 25's and 269's two ranks
apart), the riddles' stakes and the Ferry House Inn flag (280), the Eye's drain after the garden fights (227) and its return at 350,
the potion-shop draws the importer read into Karmo's description (38, 185, 200, 339; 72's ring), and 55's Meal. Two importer misses:
"if you have also attained the rank" read without the rank (1, 326), and a forced Meal written "Unless you have a Meal" (55); both
are put right in the table. The play-through (step 6) found two more: the draws counted 0 as 10 (57, 75, 323) had their rows for
the numbers 0-9, so a 0 met none of them (`zeroTen` counts the 10 before the rows are read; a test now holds every table to it), and
220's two ways hang on the way he came (108, the eastern tree-line, or 284, the western hills).
`--json` also writes `data/projectaon/<book>/check-items.json`, which `tools/book_status.py` reads
for checklist step 5 (the dashboard's "Check items" runs it so).

### 6. Try it

In a background tab (not the owner's), switch storage writes off first so no save changes:
`Storage.prototype.setItem = () => {}`. Then give `__lw.game` a test hero, `go()` to each kind of
section and read `game.hero`, `game.s.events`, `game.loot()` and `game.choices()`. Book 1 was
checked for gifts, finds and one-of-a-pair, losses and the lost Backpack, gates and paying, a
roll's effect and the permanent Combat Skill loss, and the icons in the inventory.

### 7. Register

Import the table in `main.js` and add it to `ITEM_TABLES`. Its items are then known from the
start, so a Lone Wolf carried from one book to the next keeps showing what he took.

A section's effects apply when he arrives there, once per playthrough. A game already past a
section does not get them retroactively; add the item to that save by hand if the owner asks
(Adventure II's Crystal Star Pendant, 2026-10-01, was added to both its Book 1 save and its
carried character).

## Fight pictures

**Lore.** The Lone Wolf fandom wiki, https://lonewolf.fandom.com/wiki/ (e.g. `/wiki/Zahda`), is good
for what things look like and who they are, when searching for a fight picture or reading an unclear
passage. It is fan-written (CC BY-SA): the book wins where they differ, rules come from
`rules-books.md`, and its text is not copied into the repository.

Once the owner marks step 7 done, each fight's picture is pinned (ADR 0008): an entry added to
`plates.json` later, or a re-import, changes nothing in the player until the owner approves it on the
dashboard. `node tools/plates_pin.mjs <code>` lists what would change. Do not run `--approve` yourself.

The importer gives a fight its section's full-page illustration, or one from another section of
the same book where that enemy is fought and pictured (`PLATE_FIXES`). Its report then counts
the enemies "with none". For each, add an entry to `assets/plates/plates.json` (first match on
the enemy's name wins, so narrower ones first). Give an entry `"book": "<code>"` when it is right
for that book only (its own characters, a generic name such as "Priest" or "guard" given a
stand-in that suits that book), and put book entries first. The sheet labels a book entry whose
`match` is exactly the enemy's anchored name (`^name$`) as the owner's own picture, so an entry you
add is written some other way (`ice barbarian$`, `kalkoth`).

**The owner's own picture** stands whatever the order below (ADR 0008). The owner puts it in on the picture sheet
   (in the dashboard's step 7, "Open picture sheet"): drop a picture file on
   the enemy's card, paste it, or Choose; the page shrinks it to 2000 px on its long side as WebP and
   `POST /api/admin/plate` saves it as git-ignored `art/plates/<code>/<name>.webp` (or, ticked "Made with AI
   from a text prompt", moves it to the git-ignored `assets/plates/<code>/`: `art_sources.make_ai`, ADR 0042)
   and writes the entry
   (`tools/plates_file.py`): `match` the enemy's exact name, escaped and anchored, `book` set, at the top
   of the list so it wins; `over: true` where the book has its own picture, or a broader `over` entry would
   win. A second picture for the same enemy replaces the entry and the file, and drops the old one's
   2x copy and its line in `assets/plates/upscaled/<code>.json` (the player would show that copy), so
   the card is **Not upscaled** until step 7's Upscale runs again. **Adjust** on any card opens
   the same editor on the picture it has (a book's own, a library entry's): a crop box on the original and
   the fight panel as it will look, through `inkPlate`, with a levels control for paintings and a left-to-right flip; saving a re-crop
   writes the owner's entry pointing at that same file. Once step 7's **Upscale 2x** has run, a
   card shows its picture's 2x copy ("upscaled 2x"); one still shown from its original is badged
   **Not upscaled** (step 7 cannot be marked done while any is), and in Adjust **Show original** swaps it for the
   picture it was made from, in the editor and the preview, to compare (only to look: Save keeps the
   entry as it is). **Remove** drops the entry (and its file under `art/plates/<code>/`, and its link). A picture dragged from another site, an
   address pasted, or **By address...** is fetched by the server (`POST /api/admin/picture-url`; a page's address is followed to
   the picture it names, its `og:image`) and taken as a dropped file is. A new picture asks where it came from (ADR 0038): the
   address it was fetched by is filled in; a file dropped or pasted wants its link typed, or **No link** ticked (a screenshot, the
   owner's drawing). The link goes into the committed `art/sources.json` (`tools/art_sources.py`), from which Setup fetches the
   picture again on a fresh checkout. **Link...** on a card whose picture is in `art/` gives or changes the link afterwards. **Stand-in...** on a card opens a picker of every picture already on disk
   (`GET /api/admin/standins`: `assets/plates/`, `art/` including `art/plates/`, `data/reference/`, and every
   imported book's `ill*.png`, each labelled with the enemies it is fought with and, once the index below
   has been built, what it shows); filter by name, enemy, a nearby fight's enemy or a word of the note,
   click one, crop it in the same editor, Save. A picture another entry already uses opens with that entry's
   crop, levels and flip (the topmost, so the one set last), so reusing one as it was set is a click and Save. The entry points `src` at that file (no copy), so a creature
   met in several books needs one picture found once. Older owner pictures sit in `art/` and `art/plates/` (Book 1's Winged Serpent).

**The draft** (ADR 0036): `python tools/plates_draft.py <code>`, the dashboard's **Draft pictures** at step 7
(shown while any enemy has none; it re-runs `ill_index.py` first), gives each enemy with no picture one in the
order below, and each enemy shown only a broad library stand-in (a `soldier|guard|...` entry, no
book's) its own kind's picture where it finds one (a stand-in does not replace a stand-in), and adds its
entry to `plates.json`, written as the owner's would be (the exact name, anchored,
`book` set, at the top) plus `"draft"`, where it came from ("this book", "Book 3", "stand-in", "this book, a
picture 1 link before the fight"). The sheet labels such a card "the script's pick"; Adjust there makes it
the owner's (the entry is rewritten without `draft`), Remove drops it. It matches by name only: numbers,
notes in brackets and group words ("pack", "patrol") dropped, plurals made singular, then one name held in
the other ("Vazhag" in "Fat Vazhag", "Drakkarim" as "Drakkar"); the same kind in this book (an enemy with a
picture now, as shown, crop and all, or an illustration whose note names it), then in another imported book
(nearest first) or a fetched book's index; then a picture of this book with no fight of its own one or two
links before the fight (a guess); then a library or `art/plates/` picture with a word of the name in its file
name (the one this book uses least). A plain human (a person's word last, "guard", "swordsman", with no
creature named before it: "Giak Officer" is a Giak) takes this book's same kind (a note naming it
must hold the whole name, "death knight", not any knight; a lone "guard" by that word), else a
stand-in, else another book's only by the very same name; a very same name of more than the person's
word ("Death Knight", not "Guard") comes before the stand-in (ADR 0008). It never takes another draft as a source. What it
cannot match is listed, for the agent's prompt or the sheet's Stand-in.... `--compare` on Books 2-12 (their
own entries left out) (106 enemies, 2026-10-14) gives the owner's very picture for a third of them and some picture
for two thirds; the rest of the owner's choices were by eye (variety, a better figure), which is what the
sheet is for. The draft matches names, not creatures: the step's agent then judges every enemy's
picture, the draft's and the rest, against what the enemy is (a Death Knight under a picture of some
guard does not match; Book 15's Armoury Guards are Drakkarim), searching by what it is as well as by
name, and shows the owner the candidates rather than describing them, on the **proposal sheet** (ADR 0008):
it writes `data/projectaon/<code>/plate-proposals.json` (git-ignored; format in `tools/plates_proposals.py`,
whose `check <code>` names what the sheet could not show), and the owner opens it from step 7's "Open
proposals". `plates_proposals.py gather <code> "<enemy>" [--also=words] [--text]` gives the agent, in one call,
what a row needs: the enemy's fights and other enemies of its kind in the book, its picture now, what the owner
settled before, the `foe-about.json` entries, index pictures and `plates.json` entries of its kind in every book
(this book first, then the nearest), the sections naming it or the `--also` words and those leading into and out
of its fights, and with `--text` those sections' text for the agent's reading; the step 7 prompts start from it.
Step 7 first gets every kind's scene right (the owner, 2026-11-04): `plates_proposals.py scenes <code>` gathers
every kind of the book (a kind fought only under numbered names, "Soldier 1", under the first) with `--text` into
git-ignored `data/projectaon/<code>/scene-gather/` (`NN.txt` and `index.json`); a Sonnet subagent, briefed by
`tools/scene-digest.md`, reads every section there and writes `data/projectaon/<code>/scene-digest.json`: each
kind's describing sections and exact phrases, its place, count and moment, and what its stored `foe-scene.json`
record gets wrong or lacks; `plates_proposals.py digest-check <code>` names a kind left out, a section the book
lacks, a phrase not word for word in its section or only the enemy's name. The step 7 agent writes each kind's
`foe-scene.json` entry from the digest and the stored record rather than the whole text (about 15 times less
reading), and each row starts from that entry and the digest's sections and phrases. Each enemy there shows what it has now, every candidate inked as in a fight (a web one by its
thumbnail, fetched only when chosen), the agent's note and pick, its `foe-about.json` entry, and the book's
text where it is fought or where the agent marked something describing it or its fight (the owner, 2026-10-28: a
section that only names it, "the guard", is no context; "the burly guard" is; `check` refuses a listed section
with no `describe` phrase, and a phrase of only its name or `words`) (read from `book.js` in the page), each section
folded, with the sentences the agent marked as describing it (`describe`) highlighted whole; Use this saves the choice
as the owner's picture, as the picture sheet's Stand-in... or By address... would. Each row also has a
**prompt** for an image generator: the agent's fullest description of the enemy, gathered from every section
that describes it (where it is first seen, fought, killed or opened, and what is compared to it) and the wiki,
and what it does in the moment it is fought, with the pictures worth attaching shown beneath: the picture it shows now and every candidate on disk,
then the agent's `refs` (`refsOf()` in `tools/admin/proposals.html`). Under the prompt the row shows the agent's `beyond`, each
detail the book's text does not give and where it comes from (a picture, or its guess). The template draws exactly the row's
`figures` (a group as a group, a single enemy as one; with none given, a number the name starts with, else one) and
no other figure, in a simple setting drawn lighter behind it (the row's `setting`, the kind of place; the owner,
2026-11-03), keeps a beast's own posture and stands a part-man creature on two legs (the owner, 2026-10-30); `check`
wants both fields with a prompt, and no colour or run of the book's words in the setting. No prompt names a colour
(a fight picture is an ink drawing; the owner, 2026-10-26): `platePrompt()` takes every colour word out of the
description it is given, foe-about entries included, and the check rejects one in the agent's `prompt`
(the file's `prompt`, our own words, checked against the book's) in the picture sheet's style, asking it to
follow any reference pictures attached (`tools/admin/plateprompt.js`). The picture sheet's **Prompt** button copies that image prompt for any
enemy of any book (the owner, 2026-11-03): from its latest proposal row with a prompt, in `plate-proposals.json`
or the done file (`savedFor()`), with that row's count and setting; else from its kind's stored `prompt` in
`about/foe-scene.json`; else from its `foe-about.json` entry without the brackets saying where it is fought
(`whatOf()`, `lookOf()`; the owner, 2026-11-03). A setting
or count the row lacks comes from `about/foe-scene.json` (`sceneFor()`, its name else its plain kind), and only an
enemy with none there leaves the setting to the generator. The count is the row's, else the stored one, else the
number the name starts with, else one; a plural-looking name ("Ambushers") stored nowhere asks for it (`countOf()`). Its Picture menu's **Ask Claude Code...** copies
the step 7 agent prompt for one enemy (`pictureFor()` in `tools/admin/prompts.js`), to have its row proposed
on this sheet, with a prompt written from the book; its top
bar's "Prompt for N selected" copies one prompt for every card ticked Select, a row for each. A
picture pasted (Ctrl+V) or dropped on a row joins it as "from AI"; Use this saves it, made from the prompt
alone into the committed library (`made: 'ai'`), or, made from reference pictures (the default), into
git-ignored `art/plates/` with no link (ADR 0042). `tools/art_sources.py ai-back` takes every credited AI
picture back to `art/plates/`, for the owner to classify again on the Picture sources sheet. The owner settles each row (Use this, or **Keep as is**;
**Reopen** undoes it), written into the file as `decided`, and **Finish** ends the round: the file is added to
`plate-proposals.done.json` beside it (every round, each with the date it finished) and goes, so the
dashboard's button goes too. The next round's agent reads the done file and does not propose again what
the owner settled. The agent's candidates are the books' own pictures only (the owner, 2026-10-28): no web
search, Wikimedia Commons included, and no library stand-in. An enemy that no book's picture shows well gets
none: the agent names it in its report and lists it on the proposal sheet with no candidates, and the
owner generates its picture from that sheet's prompt (or the picture sheet's **Prompt** button, the same,
drawn in its `foe-scene.json` setting with its count where its row gives none). Its `refs` are a good pick of the books' pictures of it or its surroundings, the one it
shows now first; the sheet adds the candidates after that. The stand-in step below is the owner's own, on the
picture sheet.

Where a fight's picture comes from, first that applies (ADR 0008):

1. **The fight's own picture**, which the importer gives it from its section (above). It is drawn for
   that fight and wins all but very rarely: the agent's check leaves it unless it plainly shows
   something else (the owner, 2026-10-24).
2. **The same creature in the same book**: any of its illustrations, fight pictures included (another
   fight's: Book 9's lone Doomwolf is the front wolf cropped from its Doomwolves and Giak riders), a
   page of portraits, or a creature pictured where it is met but not fought. A `crop` cuts one figure
   out (Book 2's council of travellers, cut from its portrait page). The small ones (`small*.png`) are
   too low to make a plate.

   **The illustration index** saves looking through every book again. `python tools/ill_index.py`
   writes git-ignored `data/projectaon/ill-index.json`: for each `ill*.png` of every downloaded book
   (imported or not), its section, the fight there, the fights an imported book gives it in other
   sections (`fought_at`, read from `book.js`: the importer's `PLATE_FIXES` and name match, such as Book 1's
   Gourgaz, pictured one section from its fight), the sections it links to and from, the fights
   within two links either way (`near`, with `steps`, negative for fights that lead to it), the
   `plates.json` entries already borrowing it, `shows`, a few words of our own on what it shows, and
   `about`, what it is (ADR 0008): who or what, at which moment, as the book has it (read the picture's
   section, and the sections around it: the man at a desk may be the High Priest's clerk, not the
   High Priest), or the wiki where the book does not say; never from looking at the picture. An
   enemy the book says little about is topped up from the wiki, that sentence ending "(wiki)". The notes are kept by hand in committed
   `about/ill-notes.json` and `about/ill-about.json`, in our own words (`tools/about_check.py`: never 8
   of the book's words in a row, ADR 0042), and merged in, so a re-run keeps them;
   `--missing` lists pictures with none. The small pictures (`small*.png`) are in it too, marked
   `small` (described, never a fight picture), and so is every picture from outside the books a
   `plates.json` entry uses, keyed by its path (`book` null), its `about` saying what it stands for
   in each book. `foes` holds what each enemy is by the book, whatever picture stands in for it
   (`about/foe-about.json`, `{book: {enemy name: text}}`; a name's variants, "2 Ruel Giganite" or "Plague
   Hound (wounded)", fall back to the plain kind's), which the picture sheet shows on each card: read
   where the enemy is met and fought. Every kind there also has a scene for its image prompt in
   `about/foe-scene.json` (`{book: {enemy name: {"setting": ..., "figures": n}}}`, the same names, the owner,
   2026-11-03): the kind of place it is fought in, a few plain words in lower case with no colour and nothing
   by its name, and how many the picture shows. An agent writes it at step 7 from the scene digest (above), which
   reads every section that describes the enemy or its fight (a script cannot read the place reliably); a proposal row's `setting` and `figures` say the same.
   Each kind's entry also keeps the rest of its picture record, as a proposal row has it (the owner,
   2026-11-03): `prompt`, `beyond`, `refs` and `sections`, so the picture sheet's Prompt button draws any
   enemy from a full description and a new proposal row starts from it (`gather` prints it as "stored");
   never `describe`, the book's own phrases, which stay in the git-ignored `plate-proposals.json` (ADR 0042).
   `about_check.py` checks the prompt as a setting (no colour, no 8 of the book's words in a row).
   `tools/about_check.py` fails a kind with none, a count under 1, a colour word, a capitalised word or a word
   the book only writes as a name, a figure in the place (a crowd, a guard, a horse: it would be drawn too),
   and 8 of the book's words in a row; `plates_proposals.py check` fails a row's setting alike. Books 1-29 were written on 2026-11-03. All 405 `ill*` pictures of Books 1-20 have a `shows` note (2026-10-11); every picture
   of Books 1-20 (`ill*` and `small*`) and every stand-in a fight uses has an `about`, and every
   enemy kind of those books a `foes` entry (Book 13 on 2026-10-17, the rest on 2026-10-18). When a new book is downloaded, look at its pictures once and add
   both. Search the index for a creature's name (in `fight`, `fought_at`, `shows` and `about`) or a word
   ("hound", "robed", "dwarf"), then look at the few hits. The Stand-in picker searches the same notes
   and nearby fights.
3. **The same creature in another downloaded book**, by path under `data/projectaon/`, found the same
   way in the index: Book 1's Crypt Spawn uses Book 5's, Book 2's Giaks and Szalls (a breed of Giak)
   Book 1's Giak cropped to the one on foot, Book 9's Gourgaz Book 1's. Never another book's
   different creature or set-piece fight. Plain human enemies (soldiers, guards, robbers, bodyguards)
   may take another book's plain humans; for them these and the stand-ins in 4 rank alike, chosen
   for variety (ADR 0008).

**Vary the plain humans.** The broad library entries (`soldier|...|guard`, `robber|...|bandit`) are a
last resort: a book full of guards would show the same picture in every fight (the owner asked for
variety, 2026-10-09). Give each guard, soldier or bandit kind its own book entry: a different
illustration, or a different figure cropped from one, using the book's non-fight pictures and other
books' plain humans (in-fight or not). Book 4 does this for its 19 guards and soldiers, drawing on its
own pictures and Books 5, 6, 8 and 9 (Book 5 is set in Vassagonia, so its guards suit Book 4's).
Book 5 gives its seven guards and sentries crops of its own non-fight pictures, Book 9's palace guards
and the owner's `art/plates/` guards. Its creatures met in other books use those books' pictures of the
same creature: Elix and Itikar from Book 4 (the Itikar is Barraka's mount, not fought there), Drakkarim
from Books 1 and 2 beside its own Drakkar; the Yas, a constrictor, takes the library's snake engraving.
Book 6 pictures most of its unpictured enemies from its own non-fight illustrations, found by following
the section links from each picture to the nearest fight: Roark from the tavern scene before his fight,
the Acolytes of Vashna from the procession that leads to them, the Dakomyd from its death scene, Chanda
from his workshop, the City Watch, Town Sergeant and Mercenaries from its guard and soldier pictures
(two figures cropped from one), the Deldenian pirate from its own pirate. Its thieves, backstabbers and
river pirates take the owner's `art/plates/` rogues and sailor, also used by Book 2. The Yawshath and
the Sewer Door take engravings saved already cropped (the Beast of Gévaudan, a Piranesi prison doorway):
fetch Commons' 1920 px copy rather than the original, and cut it to the part used before saving, so
the offline copy stays small (the owner's request, 2026-10-09).
Book 7 does the same: its Vampire Bats, Hactaraton Brood, Giant Hactaraton and Lekhor take the
non-fight pictures in the sections that lead to their fights; its Beastmen (the Zahda Beastmen, the
Throne-hall Guard and the two numbered gaolers) share the book's only two Beastman pictures, as
whole pictures and as close crops of the heads (Gaoler No. 1 shows the same whole picture as the
Beastman Gaoler, whose fight it illustrates). Its foes the book never pictures were first given
Commons engravings, then the near misses were replaced from a broad image search (Bing; Google
answers a script with a CAPTCHA): Lord Zahda (both fights) an ink evil sorcerer, gaunt and
white-haired as the fandom wiki describes him; the Flame-man an ink fire elemental; the Oudagorg an ink
giant worm with a ringed, toothed mouth (all three in `art/plates/07cd/`); the Tunnel Door
Viollet-le-Duc's portcullis in the Carcassonne gate passage (free, not Book 6's prison door again).
Engravings kept: the Invisible Whipmaster Doré's whipping demons (*Inferno* XVIII), the Trap-webs a 1547
woodcut of a spider on its web, the Black Lakeweed a crop of Haeckel's seaweeds (the search found only
cartoon plants).
Book 8 pictures Rahgu, Anapheg, the Silver Swamp Python and the Taan-spider from the non-fight
pictures one or two links before their fights; the Monks of the Sword and the mounted monks from its
hooded monks at the abbey (whole, and one monk cropped); Boran from the innkeeper his father, the one
dwarf the book pictures, at the same inn (a near miss, flagged to the owner). The Gnaag Helghast, a
Helghast disguised as a monk, takes Book 2's robed Helghast in human form (not the skull-faced one
Books 2 and 3 use); Bourn the Bowyer, Book 6's archer Altan. Foes it never pictures: Kezoor a pen
necromancer, gaunt as the wiki describes him, and the Korkuna an ink alien egg standing in liquid
(both in `art/plates/08tjoh/`); the Hunting Dogs a Wellcome engraving of hounds pouncing on a stag.
An already-downloaded free engraving can serve a second creature by a different crop (Book 4's Tunnel
Fiends are other demons from the Schongauer print that gives Book 3 its Mutant).
Book 9 pictures Zakhan Kimah (all three fights) from its non-fight picture of him walking through the
West Gate, two links before his fights; the Ghoul Pack takes the book's Zaaryx ghoul whole, and the
Psi-ghoul, a less human kind, a close crop of its head (a near miss). The Doomwolf is the front wolf
cropped from the book's Doomwolves and Giak riders, one link before its fight (the owner's choice
over the bestiary page); the Gourgaz Book 1's Gourgaz, the very same creature, leading Giaks with a two-handed
axe as here (Book 1 fights it one section from that picture). Its nine guard and mercenary kinds,
which all fell to the broad `soldier|...` entry, each have a picture of their own: the Senate Guards
the book's courtiers and soldiers on the steps, the Anarian Rangers Book 8's pointing horseman (the
refugees cropped off), the Strongroom Guard Book 8's soldier in a crested surcoat, the Deldenian
Mercenaries Book 2's helmeted soldier, Tower Guards 1 and 2 Book 1's two helmeted soldiers, the
Sergeant and Guard the armoured soldier cropped from Book 10's map table, and the rest the owner's
`art/plates/` guards and rogues.
Book 12 pictures its Darklords from its own non-fight pictures: Gnaag (the fly-headed figure where he
summons the Mind Reaper), Kraagenskûl in all four of his fights (cropped from the throne scene), and the
Xargath from the serpent at the ship's rail. Its Drakkarim Sailors are cropped from the burning-ship
picture one link before their fights, the Gunners from its ironclads (whole, and the near gun deck), and
the Ironclad Bo'sun is the book's whip-carrying Slavemaster (a near miss). The other Drakkarim kinds take
other books' Drakkarim, the same race: the Escorts Book 10's Drakkarim soldiers with captives (not
a fight there), the surprise-attack Drakkar Book 5's Drakkar plunging from above (not a fight there),
the Assault Squad Book 9's Drakkarim Assault-troopers (that book's fight picture, the same kind of troop)
and the Marine Officer its plumed leader cropped from it, the Marine Sergeant Book 2's; the Imperial
Sector Guards, a crop of Book 15's ranks of helmeted spearmen. The Liganim (the Ligan and the Minions
of Taktaal) take Book 14's Ligan with his Ziranakag, whole and cropped: it is that book's fight picture
for the same creature, so the owner will meet it again there. Vladoka, a Nadziran temple guard, takes
Book 14's furry creature in a section about the Nadziranim (a near miss). The Mind Reaper, a parasite
that forms out of a haze, is an ink sketch of a spirit rising from smoke (`art/plates/12tmod/`, with
`levels` to darken the pencil-grey lines); Darklord Taktaal is left to the owner, who is searching for
him. Check a borrowed picture's `fight` in the index first: Book 15's armoured warriors at a wall look
like Drakkarim but are its Tukodak Guardians.
4. **A stand-in**: one of the owner's `art/plates/` pictures or the library's in `assets/plates/`
   (the Stand-in picker shows them all), or else a picture found by searching, anywhere: Wikimedia Commons, a general image search, fan art,
   game art, modern fantasy illustration. Read the enemy's page on the Lone Wolf fandom wiki first
   (see AGENTS.md, Lore) for what it looks like: the book's text at its fight often says little
   (Book 7's Lord Zahda is gaunt and white-haired). The player is for personal use, so a picture need
   not be free (the owner widened the search beyond Commons, 2026-10-10); where it is saved depends
   on its licence:
   - **Free** (public domain, CC0, CC BY): save it to `assets/plates/` (committed, so a fresh clone
     has it) and credit it in `assets/plates/README.txt`. Commons is a good first stop for these:
     search with `filetype:bitmap` (its API answers the browser with `origin=*`).
   - **Anything else**: save it to git-ignored `art/plates/<code>/` and record its link with
     `python tools/art_sources.py link art/plates/<code>/<file> <url>` (the picture's own address, or its page), so
     Setup can fetch it again; say what was done to it by hand (greyscale, trimmed) as the entry's `note` in
     `art/sources.json`. A fresh clone shows the book's own illustration of that enemy until then, or a blank plate.

   Lay the candidates out in the page to compare, and prefer menacing over quaint (the owner
   turned down a cute bear). Prefer line work: tonal prints (aquatints, such as Goya's) come out as a
   dark blot, and paintings need `levels` and may still turn to mud, so judge each on the sheet.
   Pass over small copies and anything watermarked. Fetch a copy about 2000 px on its long side
   (Commons' 1920 px copy rather than a huge original), cut it to the part used and shrink anything
   over about 1 MB before saving, so the offline copy stays small; a `crop` drops captions and plate
   numbers. **Ask the owner before each download**, naming the picture, its source and its size.

Show the owner each new picture as it will look before calling it done: the dashboard's sheet,
opened from step 7 of `http://localhost:8766/tools/admin/`, shows every enemy of the book inked as in a
fight (the owner's half of checklist step 7). The importer's report counts the library entries the book can use;
after adding them, run it again and expect 0 "with none". Plates are drawn whole, cut only by the crop set
by hand (Adjust; use it to leave out a ruled frame), and the edges are not faded (owner's request).
