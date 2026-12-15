# The books' rules

The rules as Books 1–13 state them, read from each book's rules pages (game rules, disciplines,
equipment, combat, ranks, Lore-circles, improved disciplines, the tables, footnotes), downloaded
2026-10-02 into `data/projectaon/<book>/` (`tools/fetch_projectaon.py <book> --rules`; Book 13's read
2026-10-10 from its full download). Written in
our own words; numbers and lists are the books'. A common rule set first, then what the Magnakai
series changes, then an addendum for each book. **Engine** says where the player implements a rule,
or that it does not (then it is applied by hand, or noted as a gap in docs/plan.md).

The rules pages differ between books mostly in wording; every rule below was compared book by book.
Section-specific rules (a fight's modifier, an item's use) are in each book's text and its item
table, not here.

## Common rules (Books 1–12)

### The character

| Rule | Engine |
|---|---|
| COMBAT SKILL = 10 + a Random Number; ENDURANCE = 20 + a Random Number | `LW.makeHero` |
| ENDURANCE never rises above the score he started with (items and Lore-circles raise the maximum itself) | yes |
| At 0 ENDURANCE or below he is dead and the adventure is over | yes |
| A Random Number is 0–9; 0 counts as zero unless a section says 0 = 10 | yes |

### Carrying

| Rule | Engine |
|---|---|
| At most 2 Weapons; only one is used in a fight | `LW.MAX_WEAPONS`, `LW.armedWith` |
| At most 8 Backpack Items, Meals included (each Meal is one) | `LW.backpackMax` |
| *Owner*: at most 12 Special Items, as from Book 8 (the Kai books set no limit; ruling R2) | `LW.specialLimit` |
| One Backpack only (a footnote, Book 2) | yes (`noPack`) |
| Special Items are not in the Backpack; the text says how each is carried | yes |
| At most 50 Gold Crowns, in the Belt Pouch | yes |
| An item named with capitals in the text can be taken; unless called a Special Item, it is a Backpack Item | item tables |
| Backpack Items may be dropped or swapped at any time except in a fight | by hand |
| Gold may be taken from any enemy killed and searched (when the text says so) | item tables |

### Meals and healing

| Rule | Engine |
|---|---|
| When told to eat, eat a Meal or lose 3 ENDURANCE | `sec.meal` |
| Hunting (Kai) spares the Meal, **except in wasteland and desert**; each book names its own such land | `LW.hunts`; per-section `noHunt` |
| A healing (Laumspur) potion restores 4 ENDURANCE, drunk **after** a fight, never just before one; other potions say their own effect | yes, with our exception below |
| *Our exception, kept by the owner (2026-10-02)*: a healing potion may be drunk during a fight without costing a round. The books allow it only after a fight | the fight's Laumspur medallion (spec 4.3) |
| Food that the text says serves as a Meal is eaten when a Meal is due and he has none | `meal: true` on the item |

### Combat

| Rule | Engine |
|---|---|
| Combat Ratio = his COMBAT SKILL with every bonus, minus the enemy's | `LW.Fight#ratio` (fight.js); house rule: counted as +10 at most (`LW.RATIO_CAP`, ruling R1), so the "+11 or more" column is never used |
| Each round: a Random Number, crossed with the ratio on the Combat Results Table, gives both sides' ENDURANCE loss; K kills outright | `LW.combatRound` |
| The table is the same in every book; the engine's copy was checked cell by cell (2026-10-02) | `CRT_ROWS` in core.js |
| Ratio columns: ≤−11, −10/−9, −8/−7, −6/−5, −4/−3, −2/−1, 0, +1/+2, +3/+4, +5/+6, +7/+8, +9/+10, ≥+11 | `LW.crtColumn` |
| Rounds go on until one side is at 0 or below | yes |
| No weapon: −4 COMBAT SKILL, bare hands | yes (less with Weaponmastery from Tutelary: see the Magnakai series) |
| Evasion only where the text offers it: the round is fought, only his loss counts, and he is away | yes (`evade`) |
| A door fought as an enemy ("RESISTANCE points"): the normal rules, his losses the effort | yes (`kind: 'obstacle'`); leaving it costs no blow and Mindblast does not touch it (ruling R23) |
| Several enemies "one at a time" are fought in turn; "as one enemy" is one combat line | importer |

### Carrying a character on

| Rule | Engine |
|---|---|
| A completed book's COMBAT SKILL, ENDURANCE, disciplines, Weapons and Special Items carry into the next | `LW.Character` |
| Gold carries; each book's starting gold is **added** to it (still at most 50) | yes |
| Backpack Items and Meals do not carry over: the rules pages name only Weapons and Special Items | yes: the Backpack starts empty (`LW.HeroSetup`) |
| A new character may start at any book, with that book's own kit | yes: Book 1 by `makeHero`, later books by `LW.KITS` |

## Kai series (Books 1–5)

### Kai Disciplines

A new character has **five**. A character carried on chooses **one more for each book completed**:
six in Book 2, seven in Book 3, eight in Book 4, nine in Book 5; completing Book 5 with all of
Books 1–4 behind him makes him a Kai Master with all ten. *Engine*: setting out
(`LW.HeroSetup`): new = five, carried = one more.

| Discipline | Effect | Engine |
|---|---|---|
| Camouflage | Hide in the country; pass as a native in towns | gates only |
| Hunting | No Meal needed when told to eat, except in wasteland and desert | yes |
| Sixth Sense | Warns of danger, reads strangers | gates only |
| Tracking | Finds the path and hidden people or things | gates only |
| Healing | +1 ENDURANCE for each section passed without a fight, up to the maximum | yes |
| Weaponskill | +2 COMBAT SKILL in a fight with one weapon, chosen by Random Number: 0 Dagger, 1 Spear, 2 Mace, 3 Short Sword, 4 Warhammer, 5 Sword, 6 Axe, 7 Sword, 8 Quarterstaff, 9 Broadsword | yes (the table, Sword twice) |
| Mindshield | No ENDURANCE lost to an enemy's Mindforce | yes (`shielded`) |
| Mindblast | +2 COMBAT SKILL, used with a weapon, unless the enemy is immune | yes |
| Animal Kinship | Talks with some animals | gates only |
| Mind Over Matter | Moves small objects | gates only |

### Ranks

By the number of Kai Disciplines: 1 Novice, 2 Intuite, 3 Doan, 4 Acolyte, 5 Initiate (where the
books begin), 6 Aspirant, 7 Guardian, 8 Warmarn (or Journeyman), 9 Savant, 10 Master.
*Engine*: `LW.SERIES.kai.ranks`; the importer's rank gates use the same.

## Magnakai series (Books 6–12)

### Entering the series

- A character entering at Book 6 (new or carried) holds all ten Kai Disciplines and chooses
  **three** Magnakai Disciplines (rank Kai Master Superior). With Weaponmastery he masters
  **three** weapons.
- Each Magnakai book completed adds **one** Magnakai Discipline and **one** mastered weapon.
- The Kai effects are restated as Magnakai ones (Book 6's equipment page: Weaponmastery for weapons,
  Huntmastery for Meals), so in a Magnakai book only Magnakai Disciplines act. *Engine*: yes
  (`rules-series.js`); the spec's interpretation is confirmed. *But* the Lone Wolf Club newsletters
  (in the Readers' Handbook, downloaded 2026-10-10) rule that a character who completed Books 1–5
  keeps Healing's +1 a section (not added to Curing's) and Hunting's spared Meals in the Magnakai
  books (Summer Special 1987, 8, 10). The owner adopted that (ADR 0011). *Engine*: yes (`LW.heals`,
  `LW.hunts`); as the Magnakai books do not mark desert and wasteland, Hunting spares the Meal and
  the page reminds him to eat by hand in such a place.
- Gold over 50 may be left in safekeeping at the Kai Monastery. *Engine*: yes: at a book's start
  (the kit step) the excess goes to `hero.storedGold`, and may be drawn on at a later book's start.

### Magnakai Disciplines

| Discipline | Effect | Engine |
|---|---|---|
| Weaponmastery | +3 COMBAT SKILL with a mastered weapon; with the Bow, +3 to the Random Number of a shot | yes (`LW.bowShot` for the Bow) |
| Animal Control | Command and read animals; fight well from the saddle | gates only |
| Curing | +1 ENDURANCE for each section without a fight, up to the maximum; cures disease and wounds, knows herbs and potions | yes (the +1) |
| Invisibility | Hide even in the open; mask heat and scent; pass as a native | gates only |
| Huntmastery | No Meal ever needed, desert and wasteland included; **ignores the extra COMBAT SKILL lost to a surprise attack or ambush** | yes; the ambush where the item table marks a fight `ambush` |
| Pathsmanship | Right path, foreign writing, tracks, traps, always knows north | gates only |
| Psi-surge | +4 COMBAT SKILL at 2 ENDURANCE a round; or Mindblast, +2 at no cost (not both); not at 6 ENDURANCE or less; not on immune enemies | yes (`LW.psi`); a foe the text makes immune to Mindblast "but not Psi-surge" still takes Psi-surge (`immune: 'mindblast'`) |
| Psi-screen | No ENDURANCE lost to Mindforce; resists illusion and hypnosis | yes (`shielded`) |
| Nexus | Withstands heat and cold; moves objects | gates only |
| Divination | Senses danger, hidden enemies, intentions; telepathy | gates only |

The weapons that can be mastered: Spear, Dagger, Mace, Short Sword, Warhammer, Bow, Axe, Sword,
Quarterstaff, Broadsword. *Engine*: `LW.WEAPONS` (the Bow is one).

### Lore-circles

Holding every discipline of a circle adds, for good, to COMBAT SKILL and ENDURANCE:

| Circle | Disciplines | COMBAT SKILL | ENDURANCE |
|---|---|---|---|
| Fire | Weaponmastery, Huntmastery | +1 | +2 |
| Light | Animal Control, Curing | 0 | +3 |
| Solaris | Invisibility, Huntmastery, Pathsmanship | +1 | +3 |
| Spirit | Psi-surge, Psi-screen, Nexus, Divination | +3 | +3 |

*Engine*: `LW.CIRCLES`, checked (2026-10-02).

### Ranks

By the number of Magnakai Disciplines: 1 Kai Master, 2 Kai Master Senior, 3 Kai Master Superior
(where the series begins), 4 Primate, 5 Tutelary, 6 Principalin, 7 Mentora, 8 Scion-kai,
9 Archmaster, 10 Kai Grand Master. *Engine*: `LW.SERIES.magnakai.ranks`.

### Improved Disciplines

From Book 7 each book lists what a rank adds to some disciplines. A rank's improvements are first
printed in the book named, and hold from then on. A carried character reaches each rank in the book
that first prints it, so the engine goes by rank alone (`LW.mkRank`). Those with numbers:

| Rank (first in) | Discipline | Improvement | Engine |
|---|---|---|---|
| Tutelary (Book 8) | Weaponmastery | Unarmed: −2 COMBAT SKILL instead of −4 | yes |
| Mentora (Book 10) | Weaponmastery | +2 to the Random Number with a bow or thrown weapon | yes for the Bow, when the Bow is a mastered weapon (owner's reading, 2026-10-02); a thrown weapon is the text's |
| Scion-kai (Book 11) | Weaponmastery | +4 (not +3) with a mastered weapon; unarmed −1 | yes |
| Archmaster (Book 12) | Curing | Once in 100 days, at 6 ENDURANCE or less in a fight, restore 20 | yes, read as **once a book** (no book spans 100 days of play we can count); a Curing medallion in the fight |
| Archmaster (Book 12) | Psi-surge | +6 at 1 ENDURANCE a round; Mindblast +3; not at 4 ENDURANCE or less | yes (`LW.psi`) |

The others widen what a discipline lets the text offer, and the text gates them:
Primate (Book 7): Animal Control repels an attacking animal; Curing slows poison; Huntmastery climbs
unaided; Psi-surge shakes objects apart; Nexus resists fumes. Tutelary (Book 8): Invisibility
draws attention away; Pathsmanship senses an ambush within 500 yards unless weak; Psi-screen resists
charms and hostile telepathy; Divination recognises magic. Principalin (Book 9): Animal Control
calls a woodland animal; Invisibility silences movement; Huntmastery far sight; Psi-surge sows
doubt; Nexus puts out fires. Mentora (Book 10): Curing neutralises poison; Pathsmanship leaves no
tracks; Psi-screen wards off spirits; Divination sees past events in a place. Scion-kai (Book 11):
Invisibility changes appearance; Pathsmanship speaks with any sentient creature and hides from
magical detection; Psi-screen turns hostile psychic energy; Divination spirit-walks. Archmaster
(Book 12): Animal Control commands most animals; Huntmastery keen hearing, smell and night sight;
Nexus limited immunity to fire, gas and acid.

### Equipment rules new in the series

| Rule | From | Engine |
|---|---|---|
| Bow: used only when the text allows; needs a Quiver and an Arrow, one Arrow a shot; useless hand to hand (armed only with a Bow, fight as unarmed). A Quiver holds six Arrows | Book 6 | yes: `ranged` weapons; `hero.arrows`; a section's `bowShot` |
| Special Items: at most 12 carried; more may be left at the Monastery | Book 8 | yes (`LW.specialLimit`) |
| Special Items may be left in safekeeping at the Monastery between books | Book 5 | yes: `hero.stored`, in the kit step |

## Grand Master series (Books 13–20)

Read from Book 13's rules pages (2026-10-10). **The engine applies it** (Book 13's engine work, G1-G7, done 2026-10-17): the series
itself (`LW.SERIES.grandmaster`, 2026-10-16: its disciplines, ranks, gates, and which earlier numbers
remain), setting out (G2, 2026-10-16: the scores, the disciplines past four, Grand Weaponmastery's
weapons), carrying in (G3), the Grand Master Disciplines' numbers (G5, 2026-10-17) and the Kai sheet (G6); what the engine leaves to the player is said in each row; the owner's readings are ADR 0011.

Book 13's footnote points to Project Aon's Readers' Handbook for what the earlier disciplines still
do. Its rules pages (Kai, Magnakai, Grand Master, New Order, the rules FAQ, the newsletter excerpts,
three Topical Guide pages) were downloaded on 2026-10-10 into git-ignored
`data/projectaon/readers-handbook/`. Its rulings come from the Lone Wolf Club newsletters (marked
**LWCN** below, with the issue); where the Handbook gives only its editors' advice, it says so.

### What the Kai and Magnakai Disciplines still do

| Rule | Engine |
|---|---|
| He holds every Kai and Magnakai Discipline; the text offers the Magnakai ones by name (Book 13: Nexus, Divination, Invisibility, Psi-surge, Animal Control) and assumes those with no number | `LW.has` |
| Only a character who completed Books 1–12 keeps the numbers of his Magnakai Disciplines (LWCN Summer Special 1987, 10, 28). Partly completed: the Handbook leaves it to the reader. *Owner*: any carried character keeps the numbers of those he chose (ADR 0011) | `LW.chose` (`hero.magnakai`) |
| Those numbers: Huntmastery spares Meals unless the text says not; Curing +1 ENDURANCE a section without a fight; Weaponmastery +3 (+4 from Scion-kai) and +2 on bow or thrown shots; Psi-surge +4 at 2 a round, Mindblast +2 (an Archmaster's +6 at 1, +3) | yes, at his Magnakai rank |
| A Grand Master Discipline replaces its Magnakai counterpart's number, never adds to it: Grand Weaponmastery with a weapon he had mastered is +5, not +8 or +9 (LWCN 28) | yes (`LW.grand`): Grand Weaponmastery, Kai-surge, Deliverance, Grand Huntmastery each in place of the Magnakai number |
| The +1 a section without a fight carries on into the series only for a character who played and survived the Magnakai books: a hidden reward for loyal readers (LWCN 28) | yes, with Curing chosen (ADR 0011) |
| Deliverance replaces Archmaster Curing. "Once every 20 days" has no official ruling; the Handbook suggests once an adventure. *Owner*: once a book (ADR 0011) | yes (`LW.cureOf`) |

### Entering the series

| Rule | Engine |
|---|---|
| A new character: COMBAT SKILL = **25** + a Random Number, ENDURANCE = **30** + a Random Number | yes (`LW.SERIES.grandmaster.base`) |
| A carried character (Books 1–12 behind him) keeps his COMBAT SKILL and ENDURANCE, Lore-circle bonuses included in them | yes: circle ENDURANCE stays in his scores; circle COMBAT SKILL, added per fight in a Magnakai book, is folded into his score as he enters (`enterGrand`) |
| Discipline bonuses of the earlier series do not raise his permanent scores; only a character who completed the earlier books benefits from them (above) | yes: nothing adds them to his scores (`LW.chose` gives them in play) |
| Weapons, **Backpack Items** and gold carry over (unlike every earlier book). Whether Meals do is left open: the Handbook calls dropping them optional. *Owner*: Meals do not (ADR 0011) | yes |
| A carried character may instead re-roll: the rules say he "can" carry his scores; the Handbook lists ways to start afresh but gives no ruling. *Owner*: no re-roll; he keeps his scores and bonuses (ADR 0011) | yes (`LW.HeroSetup` draws no scores for him) |
| Only these Special Items carry into the series: Crystal Star Pendant, Sommerswerd, Silver Helm, Dagger of Vashna, Silver Bracers, Jewelled Mace, Silver Bow of Duadon, Helshezag, Kagonite Chainmail, Korlinium Scabbard. A character who begins the series at Book 13 uses this list throughout; later books alter it for one who begins there. *Owner*: the others are dropped (ADR 0011) | yes (`LW.SERIES.grandmaster.keeps`), carried or at the Monastery, on entering the series; between Grand Master books his Special Items all carry, until a later book's rules say otherwise |

### Carrying

| Rule | Engine |
|---|---|
| At most 2 Weapons; at most **10** Backpack Items, Meals included | `LW.backpackMax` (for `series: 'grandmaster'`, which G1 adds) |
| At most 12 Special Items; more may be left at the Monastery | `LW.specialLimit` (12 in every book, ruling R2); the Monastery at a book's start (the kit step: `store`) |
| Gold: at most 50; more may be left at the Monastery | yes, at a book's start (the kit step: `storeGold`) |
| Bow: as in the Magnakai series (a Quiver and an Arrow a shot, useless hand to hand) | yes (`ranged`, `hero.arrows`, `bowShot`) |
| Some sections give Grand Weaponmastery with Bow its own bonus (3 to 5); the Handbook advises using the section's number in place of the +5. *Owner*: the section's number (ruling R10) | yes (an item table's `grandBow`) |

### Grand Master Disciplines

A character begins at rank Kai Grand Defender with **four**; each Grand Master book completed adds
**one**. Each discipline beyond the first four adds **+1 COMBAT SKILL and +2 ENDURANCE** to his
basic scores, for good. *Engine*: yes, the four and one a book (`LW.SERIES.grandmaster.first`), and the
bonus when he sets out (`LW.readyHero`, once each).

| Discipline | Effect | Engine |
|---|---|---|
| Grand Weaponmastery | +5 COMBAT SKILL with a mastered weapon; two weapons at the start, one more for each Grand Master book completed; with the Bow, +5 to the Random Number of a shot | yes (`hero.grandMastery`; `weaponParts`, `weaponBonus`) |
| Animal Mastery | Controls hostile non-sentient creatures; speaks with birds and fish | gates only |
| Deliverance (Advanced Curing) | Once every 20 days, at 8 ENDURANCE or less in a fight, restore 20 | yes, once a book (ruling R9; `LW.cureOf`, the fight's medallion) |
| Assimilance (Advanced Invisibility) | Changes his appearance for days; near undetectable in open land | gates only |
| Grand Huntmastery | No Meal needed when told to eat; sees in total darkness | the Meal (`LW.hunts`); the darkness, gates only |
| Grand Pathsmanship | Resists hostile plants; senses ambush in woods | gates only |
| Kai-surge | +8 COMBAT SKILL at 1 ENDURANCE a round, or Mindblast +4 at no cost; not with Psi-surge or Mindblast at once; not at 6 ENDURANCE or less | yes (`LW.psi`; gets through a foe immune to Mindblast and Psi-surge, `immune: 'psi'`) |
| Kai-screen | Mind fortresses for himself and others, stronger by rank (the text gives it a COMBAT SKILL penalty to spare: 221, 325) | shields from a foe's mind attack (`LW.shielded`), as Psi-screen |
| Grand Nexus | Withstands flame and acid for an hour or more | gates only |
| Telegnosis (Advanced Divination) | Longer, safer spirit-walking | gates only |
| Magi-magic | Old Kingdom battle-spells | gates only |
| Kai-alchemy | Left-handed magic spells | gates only |

The weapons that can be mastered are the same ten as Weaponmastery's.

Footnote rulings (Project Aon's): Grand Weaponmastery's bonus **replaces** Weaponmastery's, it is
not added to it; and the Mentora +2 on bow shots is not added to Grand Weaponmastery's +5. *Engine*: yes.

### Ranks

By the number of Grand Master Disciplines: 1 Kai Grand Master Senior, 2 Kai Grand Master Superior,
3 Kai Grand Sentinel, 4 Kai Grand Defender (where the series begins), 5 Kai Grand Guardian, 6 Sun
Knight, 7 Sun Lord, 8 Sun Thane, 9 Grand Thane, 10 Grand Crown, 11 Sun Prince, 12 Kai Supreme
Master. *Engine*: `LW.SERIES.grandmaster.ranks`.

### Improved Disciplines

Promised by rank in later books; Book 13 lists none, Book 14 those of Kai Grand Guardian, Book 15 those of Sun Knight, Book 16 those of Sun Lord, Book 17 those of Sun Thane, Book 18 those of Grand Thane, Book 19 those of Grand Crown, Book 20 those of Sun Prince (their addenda). The Handbook gathers those of Books 14–20 by
rank; the ones with numbers, for when those books come: Grand Weaponmastery at Sun Knight (6)
wields two-handed weapons one-handed, at Sun Lord (7) sets a non-magical blade alight for +1
enemy loss a winning round, at Grand Crown (10) +3 bare-handed; Kai-surge at Kai Grand Guardian (5)
attacks up to three foes at once, at Sun Lord (7) a Kai-blast (two Random Numbers added, 0 = 1, at
4 ENDURANCE), at Sun Prince (11) a Kai-ray once a fight (15 more damage at 4 ENDURANCE, not at 10 or
less).

## New Order series (Books 21 on)

Read from Book 21's rules pages and the Readers' Handbook's New Order pages (2026-10-31). Where they
differ the book's are followed. **The engine applies it** (`LW.SERIES.neworder`); the owner's readings
are ADR 0047.

### The hero and what carries

| Rule | Engine |
|---|---|
| A hero of the player's own, a Kai Grand Master taught by Lone Wolf. A Kai name, typed or drawn from two tables | yes (`LW.kaiName`, `HeroSetup.setName`, with pronouns) |
| A new character: COMBAT SKILL = **25** + a Random Number, ENDURANCE = **30** + a Random Number | yes (`base`) |
| Books 1-20 are not needed. The Handbook's page lets an earlier character carry in. *Owner*: always a new Kai (ADR 0047) | yes (`fresh`, `LW.Character.apart`) |
| On to the next New Order book: Disciplines and their bonuses, the Kai Weapon, Special Items and Backpack Items (Book 21); Weapons and gold, added to the new pouch, 50 at most (the Handbook). Meals are left open. *Owner*: all but Meals (ADR 0047) | yes (`keepPack`) |
| At most 2 Weapons, **10** Backpack Items with Meals, 12 Special Items, 50 Gold Crowns | yes (`backpack`, `LW.specialLimit`, the purse) |
| Laumspur: 4 ENDURANCE after a fight, never just before one | as in the other series |

### What the Kai and Magnakai Disciplines still do

Every hero holds all of them. Only two carry numbers:

| Rule | Engine |
|---|---|
| Curing: +1 ENDURANCE for each section without a fight, **10 at most in a book** | yes (`healCap`, `LW.healLeft`) |
| Weaponmastery: no COMBAT SKILL lost fighting bare-handed | yes (`bareHanded`) |
| The others name no number here: gates only. Huntmastery does not spare Meals (only Grand Huntmastery does), Psi-screen does not shield (Kai-screen does), Psi-surge gives no attack | yes (`holds`, `hunts`, `shield`, `LW.mindPower`) |

### New Order Disciplines

A hero begins with **five** of the sixteen; each book completed adds **one**. Each past five adds **+1
COMBAT SKILL and +2 ENDURANCE** to the basic scores. *Engine*: yes (`first`, `earn`, `LW.readyHero`).

| Discipline | Effect | Engine |
|---|---|---|
| Grand Weaponmastery | +5 COMBAT SKILL with a mastered weapon; **one** of the ten at the start, one more a book; with the Bow, +5 to a shot's Random Number (the Handbook says +3, and that sections may give their own). *Owner*: +5, a section's own number in its place (ADR 0047) | yes (`arms`, `grandBow`) |
| Animal Mastery | Controls hostile non-sentient creatures; speaks with birds and fish | gates only |
| Deliverance (Advanced Curing) | Once every 20 days, at 8 ENDURANCE or less in a fight, restore 20. *Owner*: once a book (ADR 0047) | yes (`LW.cureOf`) |
| Assimilance | Changes of appearance for one to three days; near undetectable in open land | gates only |
| Grand Huntmastery | No Meal needed when told to eat; sees in total darkness; great speed and agility, keen touch and taste | the Meal (`LW.hunts`); the rest, gates only |
| Grand Pathsmanship | Resists hostile plants; senses ambush in woods | gates only |
| Kai-surge | +8 COMBAT SKILL at 1 ENDURANCE a round, or Mindblast +4 at no cost, never both; not at 6 ENDURANCE or less | yes (`LW.psi`) |
| Kai-screen | Mind fortresses, stronger by rank | shields from a foe's mind attack (`LW.shielded`) |
| Grand Nexus | Withstands flame and acid | gates only |
| Telegnosis | Longer, safer spirit-walking | gates only |
| Magi-magic | Old Kingdom battle-spells | gates only |
| Kai-alchemy | Brotherhood spells | gates only |
| Astrology | Predicts and shapes what is to come from the heavens | gates only |
| Herbmastery | Knows anything organic and draws out its properties | gates only |
| Elementalism | Works earth, air, fire and water | gates only |
| Bardsmanship | Plays any instrument, sings, mimics, stirs feelings | gates only |

### The Kai Weapon

A Special Item, beside the two Weapons, kept for the whole series; chosen, or drawn by a Random Number.
+5 in a fight; the higher bonus in its place where its property holds, not added; Grand Weaponmastery's
+5 besides, when its kind is mastered. *Owner*: the item table marks the fights where the text says so,
and the player may claim it elsewhere (ADR 0047). *Engine*: yes (`LW.KAI_WEAPONS`, `kaiWeapon`).

| No. | Kind | Name | Higher bonus |
|---|---|---|---|
| 0 | Axe | Spawnsmite | +6 against reptiles |
| 1 | Axe | Alema | +7 against the undead |
| 2 | Axe | Magnara | +8 against rock or stone |
| 3 | Sword | Sunstrike | +6 by daylight |
| 4 | Sword | Kaistar | +7 at night |
| 5 | Sword | Valiance | +8 against magicians and what magic made |
| 6 | Sword | Ulnarias | +9 under water |
| 7 | Broadsword | Raumas | +6 against winged foes |
| 8 | Broadsword | Illuminatus | +7 underground |
| 9 | Broadsword | Firefall | +8 against foes that give off fire |

### Ranks

By the number of Disciplines: 5 Kai Grand Master Senior (where the series begins), 6 Kai Grand Master
Superior, 7 Kai Grand Sentinel, 8 Kai Grand Defender, 9 Kai Grand Guardian, 10 Sun Knight, 11 Sun Lord,
12 Sun Thane, 13 Grand Thane, 14 Grand Crown, 15 Sun Prince, 16 Kai Supreme Master. The Handbook counts
from 4. *Owner*: from 5 (ADR 0047). *Engine*: `LW.SERIES.neworder.ranks`.

## Book addenda

What each book adds to the common and series rules above: its starting kit, its own rules, the
improved disciplines it introduces, and its footnote rulings. Each section is complete for its
book without the other books' sections. "Choose N" lists are what the book offers to add to what he
carries. From Book 2 on, starting gold is 10 + a Random Number, added to any he carries.
*Engine*: Book 1's kit is `makeHero`'s; every later book's is `LW.KITS` in rules-series.js, offered
after the disciplines when setting out (gold, given items, the choice, his weapons, the
Monastery). Clothing is named there but not tracked.

### Book 1, Flight from the Dark (Kai)

- **Gold**: a Random Number (0–9).
- **Kit**: Axe; Backpack with 1 Meal; Map of Sommerlund (Special). Then one more thing by Random
  Number: 1 Sword, 2 Helmet (Special, +2 ENDURANCE), 3 two Meals, 4 Chainmail Waistcoat (Special,
  +4 ENDURANCE), 5 Mace, 6 Healing Potion (4 ENDURANCE after a fight, one dose), 7 Quarterstaff,
  8 Spear, 9 12 Gold Crowns, 0 Broadsword. *Engine*: yes (`bonusItem`).
- **Footnotes**: Laumspur gathered as food counts as a Meal when eaten as one, and restores 3
  ENDURANCE as well (113); take as many Torches as will fit, one Backpack space each (347); the
  Crystal Star Pendant may be kept, and later books ask whether he ever had it (349). *Engine*: the
  Laumspur heals 3 and is eaten as a Meal when he has none (`meal: true`); the Torches are one find;
  "ever had" is `hero.had`.

### Book 2, Fire on the Water (Kai)

- **Kit**: a Map and the **Seal of Hammerdal** (Special, a ring). Choose any **2** of: Sword, Short
  Sword, two Meals, Chainmail Waistcoat (Special, +4 ENDURANCE), Mace, Healing Potion (4 after a
  fight, one dose), Quarterstaff, Spear, Shield (Special, +2 COMBAT SKILL in a fight), Broadsword;
  carried Weapons may be exchanged for these. *Engine*: yes (`LW.KITS[2]`; the Shield is `shield`).
- **Meals**: Hunting does not spare a Meal in the Wildlands (Ragadorn, its coast road, the coach
  road east; section 346).
- **The Sommerswerd** (Special, weapon-like): +8 COMBAT SKILL in a fight; Weaponskill with Sword,
  Short Sword or Broadsword adds 2 (+10 in all, not more); fights as a one-handed sword; undead
  enemies lose double ENDURANCE; absorbs magic used against him; loses its power for good if anyone
  but a Kai Lord fights with it. *Engine*: yes.
- **The Magic Spear** (Special, weapon-like): the one weapon that wounds this book's Helghast;
  fights as a spear. *Engine*: yes.
- **Footnotes**: a Backpack from Rhygar if he has none (31); the bridge password works only if
  learned in this reading (47); the Collector's Edition loses only the Seal in the robbery (194, an
  allowed variant); a fresh Meal after refusing the poisoned food (290); without the Seal he leaves
  the alchemist's at once (289); the boy sells the papers for whatever gold he has, and they need no
  Backpack (327). *Engine*: all in its item table.

### Book 3, The Caverns of Kalte (Kai)

- **Kit**: winter clothing; Map of Kalte (Special). Choose any **2** of: Sword, Short Sword, Padded
  Leather Waistcoat (Special, +2 ENDURANCE), Spear, Mace, Warhammer, Axe, Potion of Laumspur (4
  after a fight, one dose), Quarterstaff, Special Rations (one Meal), Broadsword.
- **Meals**: Kalte is icy desert: Hunting never provides a Meal. The mission's food is on his
  sledge; a Meal costs 3 ENDURANCE only when neither the sledge nor a Meal in his Backpack is at
  hand.
- **Footnotes**: one Bone Sword is a Kalkoth rib blade, +1 COMBAT SKILL in Kalte (Collector's
  Edition, 4); section 61 ends the book without his death, and the next book cannot follow it; only
  a red (concentrated) Laumspur potion serves at 139.

### Book 4, The Chasm of Doom (Kai)

- **Kit**: Map of the Southlands and a Badge of Rank (Special). Choose up to **6** of: Warhammer,
  Dagger, two Potions of Laumspur (4 each after a fight), Sword, Spear, five Special Rations (a
  Meal and a Backpack space each), Mace, Chainmail Waistcoat (Special, +4 ENDURANCE), Shield
  (Special, +2 COMBAT SKILL in a fight).
- **Meals**: Hunting fails in the Wildlands south of the Pass of Moytura, until the Ruanon Forest.
- **Footnotes**: a Backpack from Captain D'Val if he has none (12); keep the Tinderbox from 79 or
  123 unless he has another way to relight the torch.

### Book 5, Shadow on the Sand (Kai)

- **Kit**: a map of Vassagonia (Special). Choose up to **4** of: Dagger, Potion of Laumspur (4
  after a fight, one dose), Sword, Spear, two Special Rations (a Meal and a Backpack space each),
  Mace, Shield (Special, +2 COMBAT SKILL in a fight).
- **Safekeeping**: before setting out, Special Items may be left at the Kai Monastery: safe, but
  not usable. *Engine*: yes (the kit step).
- **Meals**: Hunting fails in the desert.
- **Completion**: finishing Books 1–5 makes him a Kai Master, and he goes on to the Magnakai series.
- **Footnotes**: in the fight at 20, half of the ENDURANCE lost (rounded down) comes back after
  winning or evading; the puzzles at 58 and 331 are answered by the sections that say they are.

### Book 6, The Kingdoms of Terror (Magnakai)

- **First Magnakai book**: the Magnakai rules above start here.
- **Gold**: above 50 may be left in safekeeping at the Monastery.
- **Kit**: a map of the Stornlands (Special). Choose any **5** of: Sword, Potion of Laumspur (4
  after a fight, one dose), Warhammer, Bow, Quiver (Special, six Arrows), four Special Rations (a
  Meal and a Backpack space each), Quarterstaff, Padded Leather Waistcoat (Special, +2 ENDURANCE),
  Rope, Dagger, Tinderbox, Axe.
- **Footnotes**: the Sommerswerd and the Dagger of Vashna are Special Items: when told to lose a
  Weapon, he loses an ordinary one if he has one (4); a night's lodging may be paid with a Backpack
  Item or Weapon (17); in the bow fight at 26 only the Bow counts, and Weaponmastery with Bow gives
  +3 COMBAT SKILL there; the shop buys 4 Arrows for 1 Gold Crown (98); the bow at 252 adds 3 more to
  shots, on top of Weaponmastery.
- **The sewer door** (156) is battered down by the normal combat rules, his losses the effort.
  *Engine*: yes, an obstacle (ruling R23).

### Book 7, Castle Death (Magnakai)

- **Kit**: a map of the Magi's land (Special). Choose any **5** of: Sword, Bow, Quiver (Special, six
  Arrows), Rope, Potion of Laumspur (4 after a fight, one dose), Lantern (lights itself), Mace,
  three Meals, Dagger, three Fireseeds (Special; burst into flame when thrown against something
  hard).
- **Improved Disciplines introduced: Primate** (4 disciplines): Animal Control repels an attacking
  animal; Curing slows a poison; Huntmastery climbs without aids; Psi-surge shakes an object apart;
  Nexus resists fumes.
- **Footnotes**: the Jewelled Mace may give +5 COMBAT SKILL at 27; the Silver Helm and a Helmet are
  not worn together (148: *Engine*: yes, the Silver Helm's `apart` refuses either beside the other); any Arrows are lost in the falls at 137 and 301; the Sommerswerd keeps
  its power, as no one but a Kai Lord fought with it (335).
- **The tunnel door** (214) is lifted by the normal combat rules, bare-handed unless he has Nexus, his
  losses the effort. *Engine*: yes, an obstacle (ruling R23).

### Book 8, The Jungle of Horrors (Magnakai)

- **Kit**: a map of the jungle-swamp (Special). Choose any **5** of: Sword, Bow, Quiver (Special,
  six Arrows), Rope, Potion of Laumspur (4 after a fight, one dose), Lantern (lights itself), Mace,
  three Meals, Dagger, three Fireseeds (Special; burst into flame when thrown).
- **Special Items**: at most 12 carried from here on; more may be left at the Monastery.
  *Engine*: yes.
- **Money**: none in the Danarg; in Talestria 4 Lune = 1 Gold Crown.
- **Improved Disciplines introduced: Tutelary** (5): **Weaponmastery: unarmed costs only 2 COMBAT
  SKILL, not 4**; Invisibility draws an enemy's eye elsewhere; Pathsmanship senses an ambush within
  500 yards unless he is weak from wounds or hunger; Psi-screen resists charms and hostile
  telepathy; Divination recognises magical things unless they are shielded. *Engine*: the
  Weaponmastery number, yes.
- **Footnotes**: keep the Pass (1) and the Lodestone (202), which many sections assume; only the
  Sommerswerd serves against the Helghast at 60.

### Book 9, The Cauldron of Fear (Magnakai)

- **Kit**: a map of Anari (Special). Choose any **5** of: Sword, Bow, Quiver (Special, six Arrows),
  Rope, Potion of Laumspur (4 after a fight, one dose), Lantern (lights itself), Mace, three Meals,
  Dagger, three Fireseeds (Special; burst into flame when thrown).
- **Money**: Anari's Lune, 4 to the Gold Crown. Engine: Lune found, paid and lost are counted in their own purse (`hero.coins`, item tables), apart from the Gold Crowns.
- **Improved Disciplines introduced: Principalin** (6): Animal Control calls a woodland animal to
  help; Invisibility makes no sound; Huntmastery sees far at will; Psi-surge sows doubt in an
  enemy; Nexus puts out fires by will.
- **Footnotes**: a Tutelary with Weaponmastery fights unarmed at −2 (316); weapon-like Special
  Items not found at 177 may still be recovered later. *Engine*: kept apart from the rest when he is
  stripped, given back at 54, or at 350 with his Weapons (item table).

### Book 10, The Dungeons of Torgar (Magnakai)

- **Kit**: a map of Ghatan (Special). Choose any **5** of: Sword, Bow, Quiver (Special, six Arrows),
  Rope, Potion of Laumspur (4 after a fight, one dose), Lantern (lights itself), Mace, three Meals,
  Dagger, Potion of Alether (+2 COMBAT SKILL for one fight, drunk just before it).
- **Money**: Eru's Lune, 4 to the Gold Crown.
- **Improved Disciplines introduced: Mentora** (7): **Weaponmastery: +2 to the Random Number with a
  bow or a thrown weapon**; Curing neutralises any poison; Pathsmanship leaves no tracks, even in
  snow; Psi-screen wards off spirits; Divination sees a past event where it happened. *Engine*: the
  Weaponmastery number, yes, for the Bow.
- **Footnotes**: when told to lose a Weapon, a weapon-like Special Item goes only if he has no
  ordinary Weapon (11, 210); the Dagger of Vashna at 142 likewise, or he may keep it; at 203 a 0
  counts as 10, and at least 1 point is lost even with Curing's −3. *Engine*: yes (item table); the
  Dagger of Vashna opens 142 as a Dagger and is kept there (the footnote's alternative).

### Book 11, The Prisoners of Time (Magnakai)

- **Kit**: a carried character takes **no new kit** and no gold, and nothing goes into or out of
  safekeeping at the start. A new character: a Backpack with 2 Meals, gold (10 + a Random Number),
  and any **6** of: Sword, Bow, Quiver (Special, six Arrows), Rope, Potion of Laumspur (4 after a
  fight, one dose), Lantern (lights itself), Mace, three Meals, Dagger.
- **Improved Disciplines introduced: Scion-kai** (8): **Weaponmastery: +4 COMBAT SKILL (not +3)
  with a mastered weapon, and unarmed costs only 1**; Invisibility changes his appearance;
  Pathsmanship speaks with any sentient creature and hides him from magical detection; Psi-screen
  turns hostile psychic energy; Divination spirit-walks (his body lies helpless meanwhile; if
  either dies, both do). *Engine*: the Weaponmastery numbers, yes.
- **Footnote**: the book is very hard for a new or average character.

### Book 12, The Masters of Darkness (Magnakai)

- **Kit**: a map of the Darklands (Special); cold-weather clothing and a waterproof cape. Choose
  any **6** of: Sword, Bow, Quiver (Special, six Arrows), Rope, Potion of Laumspur (4 after a fight,
  one dose), Lantern (lights itself), Mace, four Meals, Dagger, Quarterstaff, Axe.
- **Improved Disciplines introduced: Archmaster** (9): **Curing: once in 100 days, at 6 ENDURANCE
  or less in a fight, restore 20**; **Psi-surge: +6 COMBAT SKILL at 1 ENDURANCE a round, Mindblast
  +3, unusable at 4 ENDURANCE or less**; Animal Control commands most animals; Huntmastery keen
  hearing, smell and night sight; Nexus limited immunity to fire, toxic gas and acid. *Engine*: the
  Curing and Psi-surge numbers, yes (Curing once a book).
- **Footnotes**: his base ENDURANCE itself can be lowered (240, 268), and at 0 he is dead even if
  armour keeps his current score above it; the Dagger of Vashna adds 7 COMBAT SKILL against a
  Darklord of Helgedad (75, 230); at 75 he cannot harm Kraagenskûl for three rounds without it.
  *Engine*: the Dagger's 7 and those three rounds through the item table (`weaponCs`, `rounds`); 268's
  losses off his maximum after a first round he lost (`rounds` `offMax`, `behind`); Helshezag's 1 a
  round from the second, off his base (240; the item's `wieldCost`, taken up only where a fight names
  it or he has no other weapon). Death at a base of 0 under armour, no.
- **Meals**: past 200 Kai Hunting no longer feeds him in the Darklands; Huntmastery still does.
  *Engine*: yes (`noHunt: 'Hunting'` at 36, 144, 338).
- **Armour**: Kagonite Chainmail +3 COMBAT SKILL and +1 ENDURANCE, Bronin Vest +3 and +1 (not with a
  Chainmail Waistcoat), Silver Bracers +2 and +1. *Engine*: yes (`fightCs`, `ep`, `apart`).
- **Money**: Kika, 10 to the Gold Crown (in the text). *Engine*: counted in their own purse
  (`hero.coins`), found, staked, paid and lost through the item table.

### Book 13, The Plague Lords of Ruel (Grand Master)

The first Grand Master book. Read from its own rules pages (game rules, disciplines, equipment, combat,
levels, improved disciplines, wisdom, footnotes; the book has no Lore-circles page). *Engine*: the
series (G1), setting out (G2), carrying into the series (G3), its kit, gold and the Monastery (G4),
the new disciplines' numbers (G5) and the Kai sheet (G6). Also in place:
`LW.backpackMax` (10 for `series: 'grandmaster'`) and `LW.specialLimit` (12).

- **Scores**: a new character: COMBAT SKILL = **25** + a Random Number (0 counts as zero), ENDURANCE =
  **30** + a Random Number. ENDURANCE can never rise above its value at the start of the adventure; at
  zero or below he is dead. One who completed any of Books 1-12 may carry his scores over, Lore-circle
  bonuses included; the Disciplines he mastered then still help in play (Weaponmastery, Curing,
  Psi-surge), but only if he completed those books, and their bonuses do not raise his permanent
  scores. *Engine*: the scores, yes (25 and 30 for a new character; a carried one keeps his); the
  earlier Disciplines' help in play, for the Magnakai ones he chose (`LW.chose`).
- **Carried over**: Weapons (still two at most) and Backpack Items (now up to **ten**); Gold Crowns.
  Of the Special Items only the Crystal Star Pendant, Sommerswerd, Silver Helm, Dagger of Vashna,
  Silver Bracers, Jewelled Mace, Silver Bow of Duadon, Helshezag, Kagonite Chainmail and Korlinium
  Scabbard. *Engine*: yes (G3).
- **Disciplines**: he holds every Kai and Magnakai Discipline (the book summarises them) and chooses
  **four** Grand Master Disciplines as a Kai Grand Defender. From Book 14, each Grand Master
  Discipline past four adds 1 to his basic COMBAT SKILL and 2 to his basic ENDURANCE; completing this
  book earns a further Discipline in Book 14. *Engine*: yes (the four, one a book, the bonus past four).

| Grand Master Discipline | Effect | Engine |
|---|---|---|
| Grand Weaponmastery | +5 COMBAT SKILL with a mastered weapon (two to start, one more for each Grand Master book completed); the weapons are the ten of Weaponmastery (Spear, Dagger, Mace, Short Sword, Warhammer, Bow, Quarterstaff, Broadsword, Axe, Sword); with the Bow, +5 to a Random Number picked for a shot. Replaces Weaponmastery's bonus, not added to it; Mentora's +2 on bow shots is not added to the +5 | yes (`hero.grandMastery`; `weaponParts`, `weaponBonus`) |
| Animal Mastery | Considerable control over hostile non-sentient creatures; talks with birds and fish and uses them as guides | gates only |
| Deliverance (Advanced Curing) | In a fight at 8 ENDURANCE or less, restore 20; once every 20 days (owner: once a book, ruling R9) | yes (`LW.cureOf`) |
| Assimilance (Advanced Invisibility) | Striking changes of appearance lasting a few days; almost undetectable in open country | gates only |
| Grand Huntmastery | Sees in total darkness, keener touch and taste; no Meal ticked off when told to eat | the Meal (`LW.hunts`); the rest, gates only |
| Grand Pathsmanship | Resists entrapment by hostile plants; keen awareness of ambush in woods and dense forest | gates only |
| Kai-surge | Psychic attack: +8 COMBAT SKILL, costing 1 ENDURANCE a round; or Mindblast +4 at no cost. Not together with Psi-surge or Mindblast; not at 6 ENDURANCE or less | yes (`LW.psi`; gets through a foe immune to Mindblast and Psi-surge, `immune: 'psi'`) |
| Kai-screen | Mind fortresses for himself and others in psychic combat, stronger with rank (sections 221 and 325 give a COMBAT SKILL penalty of 3 without it) | shields from a foe's mind attack (`LW.shielded`) |
| Grand Nexus | Withstands flames and acids an hour or more; grows with rank | gates only |
| Telegnosis (Advanced Divination) | Spirit-walks far longer with fewer ill effects; duration and the body's protection grow with rank | gates only |
| Magi-magic | Old Kingdom battle-magic of the Vakeros (Shield, Power Word, Invisible Fist); grows with rank | gates only |
| Kai-alchemy | Left-handed magic (Lightning Hand, Levitation, Mind Charm); grows with rank, and crafts new Kai weapons and artefacts | gates only |

"Gates only" means the importer reads a section's check on the Discipline, which can open once the
hero can hold it; no effect is applied.

- **Gold**: 20 + a Random Number, added to any he carries. At most 50 in the Belt Pouch; the rest may
  be left at the Monastery. *Engine*: yes, `gold: 20` in `LW.KITS[13]`; the purse's 50 and the Monastery for the rest.
- **Kit**: a map of the Dark Realm of Ruel (Special Item). Choose any **5** of: Sword, Bow, Quiver
  (Special Item, six Arrows), Axe, four Meals, Rope, Potion of Laumspur (4 ENDURANCE after a fight,
  one dose, never just before one), Spear, Dagger; added to what he carries. Weapons and Bow are
  carried in the hand, the Quiver over the shoulder, Meals, Rope and Potion in the Backpack.
  *Engine*: yes, `LW.KITS[13]`, with Monastery storage for Special Items.
- **Carrying**: two Weapons; ten Backpack Items, Meals included, one Backpack; twelve Special Items,
  the surplus left at the Monastery; fifty Gold Crowns. No food when told to eat: lose 3 ENDURANCE.
  *Engine*: the ten and the twelve, yes (`LW.backpackMax`, `LW.specialLimit`); the rest as in the
  other books.
- **Bow**: used only when the section allows; needs a Quiver and an Arrow, one Arrow a shot; useless
  hand to hand. *Engine*: yes (`ranged`, `hero.arrows`, `bowShot`).
- **Money**: Palmyrion's Lune, 4 to the Gold Crown. *Engine*: counted in their own purse
  (`hero.coins`) through the item table.
- **Combat**: as before, with the Grand Master bonuses and Special Items added to COMBAT SKILL; Kai-surge
  also costs 1 ENDURANCE each round it is used (the example: the Combat Ratio +5, a roll of 2, he loses 3
  plus 1). Evasion only where the section allows it: that round is fought, the enemy's losses are
  ignored and only he loses ENDURANCE. *Engine*: yes.
- **Ranks**: Kai Grand Master Senior, Superior, Kai Grand Sentinel, Kai Grand Defender (this book's
  start), Kai Grand Guardian, Sun Knight, Sun Lord, Sun Thane, Grand Thane, Grand Crown, Sun Prince,
  Kai Supreme Master: one more with each Grand Master book. *Engine*: yes (`LW.SERIES.grandmaster.ranks`).
- **Improved Disciplines**: none are listed; the page promises them in later books, and gives Grand Nexus
  at Grand Thane (passing freely through Shadow Gates) as the one example.
- **Footnotes**: the riddle at 48 is answered by 146 (26 is a wrong answer); the combination lock
  riddle at 158 and 227 is answered by 15; the other sections are not marked correct. *Engine*: left
  to the player, a puzzle.
- **Wisdom**: choose the four Disciplines with care; completing earlier books is an advantage but not
  needed for this one.

### Book 14, The Captives of Kaag (Grand Master)

Read from its own rules pages against Book 13's (tools/rules_diff.py, 2026-10-17): the combat rules,
levels, combat results and Random Number Table are unchanged; the book has no Lore-circles page.

- **Scores**: a new character: COMBAT SKILL = **25** + a Random Number (0 counts as zero), ENDURANCE =
  **30** + a Random Number. ENDURANCE can never rise above its value at the start of the adventure; at
  zero or below he is dead. One who completed any of Books 1-13 may carry his scores over, including
  the Weaponmastery, Curing and Psi-surge bonuses earned in the Kai (1-5) and Magnakai (6-12) books;
  those bonuses help in play only if he completed those books, and do not raise his permanent scores
  (footnote 1). *Engine*: the scores, yes (25 and 30 for a new character; a carried one keeps his);
  the earlier Disciplines' help in play, for the Magnakai ones he chose (`LW.chose`).
- **Carried over**: Weapons (still two at most) and Backpack Items (up to **ten**); Gold Crowns. A
  character coming from the Kai or Magnakai books keeps only these Special Items: Crystal Star
  Pendant, Sommerswerd, Silver Helm, Dagger of Vashna, Silver Bracers, Jewelled Mace, Silver Bow of
  Duadon, Helshezag, Kagonite Chainmail, Korlinium Scabbard; one coming from Book 13 keeps all his
  Special Items. *Engine*: yes (`LW.SERIES.grandmaster.keeps` on entering the series; between Grand
  Master books everything carries).
- **Disciplines**: he holds every Kai and Magnakai Discipline and four Grand Master Disciplines. One
  who completed Book 13 chooses **one more** Grand Master Discipline and adds **+1** to his basic COMBAT
  SKILL and **+2** to his basic ENDURANCE (footnote 2); in all, each Grand Master Discipline past four
  adds 1 and 2, kept for later books. Completing this book earns a further Discipline in Book 15.
  *Engine*: yes (the four, one a book, the bonus past four: `LW.SERIES.grandmaster.first`,
  `LW.readyHero`).

| Grand Master Discipline | Effect | Engine |
|---|---|---|
| Grand Weaponmastery | +5 COMBAT SKILL with a mastered weapon (two to start, one more for each Grand Master book completed); the weapons are the ten of Weaponmastery (Spear, Dagger, Mace, Short Sword, Warhammer, Bow, Quarterstaff, Broadsword, Axe, Sword); with the Bow, +5 to a Random Number picked for a shot. Replaces Weaponmastery's bonus, not added to it; Mentora's +2 on bow shots is not added to the +5 (footnote 3) | yes (`hero.grandMastery`; `weaponParts`, `weaponBonus`) |
| Animal Mastery | Considerable control over hostile non-sentient creatures; talks with birds and fish and uses them as guides | gates only |
| Deliverance (Advanced Curing) | In a fight at 8 ENDURANCE or less, restore 20; once every 20 days (owner: once a book, ruling R9) | yes (`LW.cureOf`) |
| Assimilance (Advanced Invisibility) | Striking changes of appearance lasting a few days; almost undetectable in open country | gates only |
| Grand Huntmastery | Sees in total darkness, keener touch and taste; no Meal ticked off when told to eat | the Meal (`LW.hunts`); the rest, gates only |
| Grand Pathsmanship | Resists entrapment by hostile plants; keen awareness of ambush in woods and dense forest | gates only |
| Kai-surge | Psychic attack: +8 COMBAT SKILL, costing 1 ENDURANCE a round; or Mindblast +4 at no cost. Not together with Psi-surge or Mindblast; not at 6 ENDURANCE or less | yes (`LW.psi`) |
| Kai-screen | Mind fortresses for himself and others in psychic combat, stronger with rank | shields from a foe's mind attack (`LW.shielded`) |
| Grand Nexus | Withstands flames and acids an hour or more; grows with rank | gates only |
| Telegnosis (Advanced Divination) | Spirit-walks far longer with fewer ill effects; duration and the body's protection grow with rank | gates only |
| Magi-magic | Old Kingdom battle-magic of the Vakeros; grows with rank | gates only |
| Kai-alchemy | Left-handed magic; grows with rank, and crafts new Kai weapons and artefacts | gates only |

"Gates only" means the importer reads a section's check on the Discipline (and on a rank, as at 107),
which opens when the hero holds it; no effect is applied.

- **Gold**: 20 + a Random Number, added to any he carries. At most 50 in the Belt Pouch; the rest may
  be left at the Monastery. No foreign money is named on the rules pages. *Engine*: yes, `gold: 20`
  in `LW.KITS[14]`; the purse's 50 and the Monastery for the rest.
- **Kit**: a map of the Darklands. Choose any **5** of: Sword, Bow, Quiver (Special Item, six
  Arrows), Axe, four Meals (a Backpack space each), Rope, Potion of Laumspur (4 ENDURANCE after a
  fight, one dose, never just before one), Spear, Dagger; added to what he carries. Weapons and Bow
  are carried in the hand, the Quiver over the shoulder, Meals, Rope and Potion in the Backpack.
  *Engine*: yes, `LW.KITS[14]` (the map as a Special Item, `mapDarklands`, not given twice to one who
  kept Book 12's), with Monastery storage for Special Items.
- **Carrying**: two Weapons; ten Backpack Items, Meals included, one Backpack; twelve Special Items,
  the surplus left at the Monastery; fifty Gold Crowns. No food when told to eat: lose 3 ENDURANCE.
  *Engine*: yes (`LW.backpackMax`, `LW.specialLimit`, the Meal rule).
- **Bow**: used only when the section allows; needs a Quiver and an Arrow, one Arrow a shot; useless
  hand to hand. *Engine*: yes (`ranged`, `hero.arrows`, `bowShot`).
- **Combat**: as in Book 13, with the Grand Master bonuses and Special Items added to COMBAT SKILL;
  Kai-surge costs 1 ENDURANCE each round it is used. Evasion only where the section allows it: that
  round is fought, the enemy's losses are ignored and only he loses ENDURANCE. *Engine*: yes.
- **Ranks**: Kai Grand Master Senior, Superior, Kai Grand Sentinel, Kai Grand Defender, Kai Grand
  Guardian, Sun Knight, Sun Lord, Sun Thane, Grand Thane, Grand Crown, Sun Prince, Kai Supreme Master,
  by the number of Grand Master Disciplines. *Engine*: yes (`LW.SERIES.grandmaster.ranks`).
- **Improved Disciplines introduced: Kai Grand Guardian** (5 Disciplines): Animal Mastery summons a
  few forest animals as loyal allies, outdoors only; Assimilance raises a fog within 15 yards that
  blinds normal sight and infravision, lasting longer by rank; Grand Huntmastery moves faster over any
  ground, on foot or mounted, to outrun pursuit; **Kai-surge attacks up to three enemies at once in
  psychic combat**; Kai-screen gives Mindblend, hiding his mind from a hostile probe; Magi-magic gives
  two battle-spells: Splinter (shatters bottles, mirrors, windows and the like; range by rank) and
  Flameshaft (sets an Arrow's tip alight with a flame hard to put out). *Engine*: gates only (a
  section's check on the Discipline and the rank); Kai-surge against several foes at once, no: the
  engine fights one enemy at a time, so it is left to the player.
- **Footnotes**: the locks are puzzles answered by the sections that say so: the Kagonite door lock
  (127, 319) by 3, the torture-chamber exit lock (220) by 8, the steel-sheathed doors (181) by 20;
  the Discipline offered at 23, 131 and 320 may be chosen only if he has not used it already; at 186
  he gets rid of a Drakkarim uniform if he wears one; at 243 a Kai Grand Guardian with Magi-magic may
  cast Flameshaft on the inflammable liquid, spending an Arrow, and turn to 52. *Engine*: the puzzles,
  left to the player; Flameshaft at 243 is a choice the item table adds (`add`), its Arrow taken at 52;
  the rest by hand.
- **Wisdom**: choose the Disciplines with care; completing earlier books is an advantage but not
  needed for this one.

### Book 15, The Darke Crusade (Grand Master)

Read from its own rules pages against Book 14's (tools/rules_diff.py, 2026-10-24): the levels, combat
results and Random Number Table are unchanged; the book has no Lore-circles page.

- **Scores**: a new character: COMBAT SKILL = **25** + a Random Number (0 counts as zero), ENDURANCE =
  **30** + a Random Number. ENDURANCE can never rise above its value at the start of the adventure; at
  zero or below he is dead. One who completed any of Books 1-14 may carry his scores over, including
  the Weaponmastery, Curing and Psi-surge bonuses earned in the Kai (1-5) and Magnakai (6-12) books;
  those bonuses help in play only if he completed those books, and do not raise his permanent scores
  (footnote 2). *Engine*: the scores, yes (25 and 30 for a new character; a carried one keeps his);
  the earlier Disciplines' help in play, for the Magnakai ones he chose (`LW.chose`).
- **Carried over**: Weapons (still two at most) and Backpack Items (up to **ten**); Gold Crowns. A
  character coming from the Kai or Magnakai books keeps only these Special Items: Crystal Star
  Pendant, Sommerswerd, Silver Helm, Dagger of Vashna, Silver Bracers, Jewelled Mace, Silver Bow of
  Duadon, Helshezag, Kagonite Chainmail, Korlinium Scabbard; one coming from Book 13 or 14 keeps all
  his Special Items. *Engine*: yes (`LW.SERIES.grandmaster.keeps` on entering the series; between
  Grand Master books everything carries).
- **Disciplines**: he holds every Kai and Magnakai Discipline and four Grand Master Disciplines. For
  **each** Grand Master book he completed (13, 14), he chooses one more Grand Master Discipline and
  adds **+1** to his basic COMBAT SKILL and **+2** to his basic ENDURANCE (footnote 3); in all, each
  Grand Master Discipline past four adds 1 and 2, kept for later books. Completing this book earns a
  further Discipline in Book 16. *Engine*: yes (the four, one a book, the bonus past four:
  `LW.SERIES.grandmaster.first`, `LW.readyHero`).

| Grand Master Discipline | Effect | Engine |
|---|---|---|
| Grand Weaponmastery | +5 COMBAT SKILL with a mastered weapon (two to start, one more for each Grand Master book completed); the weapons are the ten of Weaponmastery (Spear, Dagger, Mace, Short Sword, Warhammer, Bow, Quarterstaff, Broadsword, Axe, Sword); with the Bow, +5 to a Random Number picked for a shot. Replaces Weaponmastery's bonus, not added to it; Mentora's +2 on bow shots is not added to the +5 (footnote 4) | yes (`hero.grandMastery`; `weaponParts`, `weaponBonus`) |
| Animal Mastery | Considerable control over hostile non-sentient creatures; talks with birds and fish and uses them as guides | gates only |
| Deliverance (Advanced Curing) | In a fight at 8 ENDURANCE or less, restore 20; once every 20 days (owner: once a book, ruling R9) | yes (`LW.cureOf`) |
| Assimilance (Advanced Invisibility) | Striking changes of appearance lasting a few days; almost undetectable in open country | gates only |
| Grand Huntmastery | Sees in total darkness, keener touch and taste; no Meal ticked off when told to eat | the Meal (`LW.hunts`); the rest, gates only |
| Grand Pathsmanship | Resists entrapment by hostile plants; keen awareness of ambush in woods and dense forest | gates only |
| Kai-surge | Psychic attack: +8 COMBAT SKILL, costing 1 ENDURANCE a round; or Mindblast +4 at no cost. Not together with Psi-surge or Mindblast; not at 6 ENDURANCE or less | yes (`LW.psi`) |
| Kai-screen | Mind fortresses for himself and others in psychic combat, stronger with rank | shields from a foe's mind attack (`LW.shielded`) |
| Grand Nexus | Withstands flames and acids an hour or more; grows with rank | gates only |
| Telegnosis (Advanced Divination) | Spirit-walks far longer with fewer ill effects; duration and the body's protection grow with rank | gates only |
| Magi-magic | Old Kingdom battle-magic of the Vakeros; grows with rank | gates only |
| Kai-alchemy | Left-handed magic; grows with rank, and crafts new Kai weapons and artefacts | gates only |

"Gates only" means the importer reads a section's check on the Discipline (and on a rank), which
opens when the hero holds it; no effect is applied.

- **Gold**: 20 + a Random Number, added to any he carries. At most 50 in the Belt Pouch; the rest may
  be left at the Monastery. *Engine*: yes, `gold: 20` in `LW.KITS[15]`; the purse's 50 and the
  Monastery for the rest.
- **Money**: Nyras's Kika, 10 to the Gold Crown. *Engine*: counted in their own purse (`hero.coins`),
  found, staked, paid and lost through the item table.
- **Kit**: a map of the Western Tentarias. Choose any **5** of: Sword, Bow, Quiver (Special Item, six
  Arrows), Axe, four Meals (a Backpack space each), Rope, Potion of Laumspur (4 ENDURANCE after a
  fight, one dose, never just before one), Spear, Dagger; added to what he carries. Weapons and Bow
  are carried in the hand, the Quiver over the shoulder, Meals, Rope and Potion in the Backpack.
  *Engine*: yes, `LW.KITS[15]` (the map as a Special Item, `mapTentarias`), with Monastery storage for
  Special Items.
- **Carrying**: two Weapons; ten Backpack Items, Meals included, one Backpack; twelve Special Items,
  the surplus left at the Monastery; fifty Gold Crowns. No food when told to eat: lose 3 ENDURANCE.
  *Engine*: yes (`LW.backpackMax`, `LW.specialLimit`, the Meal rule).
- **Bow**: used only when the section allows; needs a Quiver and an Arrow, one Arrow a shot; useless
  hand to hand. *Engine*: yes (`ranged`, `hero.arrows`, `bowShot`).
- **Combat**: as in Book 14, with the Grand Master bonuses and Special Items added to COMBAT SKILL;
  Kai-surge costs 1 ENDURANCE each round it is used. Evasion only where the section allows it: that
  round is fought, the enemy's losses are ignored and only he loses ENDURANCE. *Engine*: yes.
- **Ranks**: Kai Grand Master Senior, Superior, Kai Grand Sentinel, Kai Grand Defender, Kai Grand
  Guardian, Sun Knight, Sun Lord, Sun Thane, Grand Thane, Grand Crown, Sun Prince, Kai Supreme Master,
  by the number of Grand Master Disciplines. *Engine*: yes (`LW.SERIES.grandmaster.ranks`).
- **Improved Disciplines, Kai Grand Guardian** (5 Disciplines): Animal Mastery summons a few forest
  animals as loyal allies, outdoors only; Assimilance raises a fog within 15 yards that blinds normal
  sight and infravision, lasting longer by rank; Grand Huntmastery moves faster over any ground, on
  foot or mounted, to outrun pursuit; **Kai-surge attacks up to three enemies at once in psychic
  combat**; Kai-screen gives Mindblend, hiding his mind from a hostile probe; Magi-magic gives two
  battle-spells: Splinter (shatters bottles, mirrors, windows and the like; range by rank) and
  Flameshaft (sets an arrow's tip alight with a flame hard to put out). *Engine*: gates only (a
  section's check on the Discipline and the rank); Kai-surge against several foes at once, no: the
  engine fights one enemy at a time, so it is left to the player.
- **Improved Disciplines introduced: Sun Knight** (6 Disciplines): Grand Weaponmastery wields the
  two-handed weapons (Broadsword, Quarterstaff, Spear) one-handed at full effect; Deliverance heals a
  serious wound in another creature by the laying on of hands, faster by rank; Grand Pathsmanship
  repels normal-sized insects within three yards, range and number growing by rank; Grand Nexus feigns
  death in suspended animation, keeping only his hearing; Telegnosis speaks telepathically over about
  100 miles, farther by rank; Kai-alchemy gives two Brotherhood Spells: Halt Missile (stops one
  missile aimed at his life in mid-air for 2-3 seconds; more missiles by rank) and Strength (greater
  strength for a short time, to move heavy things or raise COMBAT SKILL and ENDURANCE in a fight; the
  page prints no numbers). *Engine*: gates only (a section's check on the Discipline and the rank);
  none has a number to apply: a section that gives Strength a number is read in the item table, else
  it is left to the player.
- **Footnotes**: the locks are puzzles answered by the sections that say so: the dragon door lock
  (221) by 5, the octagonal door lock (89) by 40. At 25 he turns to 315 only if he met Captain Prarg
  at the Battle of Cetza (Book 10); 315's account of that meeting does not match Book 10's. At 190 and
  312 the Kai-surge used costs 1 ENDURANCE. At 290 the use of Kai-alchemy on the lock may be taken as
  optional. 72 and 194 cannot be reached (72 is the same as 349 and 185, 194 a lesser 19). The land
  is spelt Nyras in this book (Nyraz earlier). *Engine*: the puzzles, left to the player; the meeting
  with Prarg is not recorded from Book 10, so the choice at 25 is left to the player; the ENDURANCE
  at 190 and 312, yes (the item table); the choice at 290 is open to all, as imported; 72 and 194, nothing.
- **Wisdom**: choose the Disciplines with care; completing earlier books is an advantage but not
  needed for this one.

### Book 16, The Legacy of Vashna (Grand Master)

Read from its own rules pages against Book 15's (tools/rules_diff.py, 2026-10-24): the combat rules,
levels, combat results and Random Number Table are unchanged; the book has no Lore-circles page.

- **Scores**: a new character: COMBAT SKILL = **25** + a Random Number (0 counts as zero), ENDURANCE =
  **30** + a Random Number. ENDURANCE can never rise above its value at the start of the adventure; at
  zero or below he is dead. One who completed any of Books 1-15 may carry his scores over, including
  the Weaponmastery, Curing and Psi-surge bonuses earned in the Kai (1-5) and Magnakai (6-12) books;
  those bonuses help in play only if he completed those books, and do not raise his permanent scores
  (footnote 1). *Engine*: the scores, yes (25 and 30 for a new character; a carried one keeps his);
  the earlier Disciplines' help in play, for the Magnakai ones he chose (`LW.chose`).
- **Carried over**: Weapons (still two at most) and Backpack Items (up to **ten**); Gold Crowns. A
  character coming from the Kai or Magnakai books keeps only these Special Items: Crystal Star
  Pendant, Sommerswerd, Silver Helm, Dagger of Vashna, Silver Bracers, Jewelled Mace, Silver Bow of
  Duadon, Helshezag, Kagonite Chainmail, Korlinium Scabbard; one coming from Book 13, 14 or 15 keeps
  all his Special Items. *Engine*: yes (`LW.SERIES.grandmaster.keeps` on entering the series; between
  Grand Master books everything carries).
- **Disciplines**: he holds every Kai and Magnakai Discipline and four Grand Master Disciplines. For
  **each** Grand Master book he completed (13, 14, 15), he chooses one more Grand Master Discipline
  and adds **+1** to his basic COMBAT SKILL and **+2** to his basic ENDURANCE (footnote 2); in all,
  each Grand Master Discipline past four adds 1 and 2, kept for later books. Completing this book
  earns a further Discipline in Book 17. *Engine*: yes (the four, one a book, the bonus past four:
  `LW.SERIES.grandmaster.first`, `LW.readyHero`).

| Grand Master Discipline | Effect | Engine |
|---|---|---|
| Grand Weaponmastery | +5 COMBAT SKILL with a mastered weapon (two to start, one more for each Grand Master book completed); the weapons are the ten of Weaponmastery (Spear, Dagger, Mace, Short Sword, Warhammer, Bow, Quarterstaff, Broadsword, Axe, Sword); with the Bow, +5 to a Random Number picked for a shot. Replaces Weaponmastery's bonus, not added to it; Mentora's +2 on bow shots is not added to the +5 (footnote 3) | yes (`hero.grandMastery`; `weaponParts`, `weaponBonus`) |
| Animal Mastery | Considerable control over hostile non-sentient creatures; talks with birds and fish and uses them as guides | gates only |
| Deliverance (Advanced Curing) | In a fight at 8 ENDURANCE or less, restore 20; once every 20 days (owner: once a book, ruling R9) | yes (`LW.cureOf`) |
| Assimilance (Advanced Invisibility) | Striking changes of appearance lasting a few days; almost undetectable in open country | gates only |
| Grand Huntmastery | Sees in total darkness, keener touch and taste; no Meal ticked off when told to eat | the Meal (`LW.hunts`); the rest, gates only |
| Grand Pathsmanship | Resists entrapment by hostile plants; keen awareness of ambush in woods and dense forest | gates only |
| Kai-surge | Psychic attack: +8 COMBAT SKILL, costing 1 ENDURANCE a round; or Mindblast +4 at no cost. Not together with Psi-surge or Mindblast; not at 6 ENDURANCE or less | yes (`LW.psi`) |
| Kai-screen | Mind fortresses for himself and others in psychic combat, stronger with rank | shields from a foe's mind attack (`LW.shielded`) |
| Grand Nexus | Withstands flames and acids an hour or more; grows with rank | gates only |
| Telegnosis (Advanced Divination) | Spirit-walks far longer with fewer ill effects; duration and the body's protection grow with rank | gates only |
| Magi-magic | Old Kingdom battle-magic of the Vakeros; grows with rank | gates only |
| Kai-alchemy | Left-handed magic; grows with rank, and crafts new Kai weapons and artefacts | gates only |

"Gates only" means the importer reads a section's check on the Discipline (and on a rank), which
opens when the hero holds it; no effect is applied.

- **Gold**: 20 + a Random Number, added to any he carries. At most 50 in the Belt Pouch; the rest may
  be left at the Monastery. *Engine*: yes, `gold: 20` in `LW.KITS[16]`; the purse's 50 and the
  Monastery for the rest.
- **Money**: Magador's currency is the Gold Crown; no foreign money is named on the rules pages.
- **Kit**: a map of the Maakengorge and the lands around it. Choose any **4** of: Sword, Bow, Quiver
  (Special Item, six Arrows), Axe, two Meals (a Backpack space each), Rope, Potion of Laumspur (4
  ENDURANCE after a fight, one dose, never just before one), Quarterstaff, Dagger; added to what he
  carries. The page no longer says how each is carried. *Engine*: yes, `LW.KITS[16]` (the map as a
  Special Item, `mapMaakengorge`), with Monastery storage for Special Items.
- **Carrying**: two Weapons; ten Backpack Items, Meals included, one Backpack; a found item named
  with capitals or called a Backpack Item goes in the Backpack unless it is said to be a Special Item;
  twelve Special Items, each carried as or where the text says (this page no longer repeats that the
  surplus may be left at the Monastery; the series rule stands); fifty Gold Crowns. No food when told
  to eat: lose 3 ENDURANCE. *Engine*: yes (`LW.backpackMax`, `LW.specialLimit`, the Meal rule, the
  Monastery at the start).
- **Bow**: used only when the section allows; needs a Quiver and an Arrow, one Arrow a shot; useless
  hand to hand. *Engine*: yes (`ranged`, `hero.arrows`, `bowShot`).
- **Combat**: as in Book 15, with the Grand Master bonuses and Special Items added to COMBAT SKILL;
  Kai-surge costs 1 ENDURANCE each round it is used. Evasion only where the section allows it: that
  round is fought, the enemy's losses are ignored and only he loses ENDURANCE. *Engine*: yes.
- **Ranks**: Kai Grand Master Senior, Superior, Kai Grand Sentinel, Kai Grand Defender, Kai Grand
  Guardian, Sun Knight, Sun Lord, Sun Thane, Grand Thane, Grand Crown, Sun Prince, Kai Supreme Master,
  by the number of Grand Master Disciplines. *Engine*: yes (`LW.SERIES.grandmaster.ranks`).
- **Improved Disciplines, Kai Grand Guardian** (5 Disciplines): Animal Mastery summons a few forest
  animals as loyal allies, outdoors only; Assimilance raises a fog within 15 yards that blinds normal
  sight and infravision, lasting longer by rank; Grand Huntmastery moves faster over any ground, on
  foot or mounted, to outrun pursuit; **Kai-surge attacks up to three enemies at once in psychic
  combat**; Kai-screen gives Mindblend, hiding his mind from a hostile probe; Magi-magic gives two
  battle-spells: Splinter (shatters bottles, mirrors, windows and the like; range by rank) and
  Flameshaft (sets the tip of an Arrow, or anything shot like one, alight with a flame hard to put
  out). *Engine*: gates only (a section's check on the Discipline and the rank); Kai-surge against
  several foes at once, no: the engine fights one enemy at a time, so it is left to the player.
- **Improved Disciplines, Sun Knight** (6 Disciplines): Grand Weaponmastery wields the two-handed
  weapons (Broadsword, Quarterstaff, Spear) one-handed at full effect; Deliverance heals a serious
  wound in another creature by the laying on of hands, faster by rank; Grand Pathsmanship repels
  normal-sized insects within three yards, range and number growing by rank; Grand Nexus feigns death
  in suspended animation, keeping only his hearing; Telegnosis speaks telepathically over about 100
  miles, farther by rank; Kai-alchemy gives two Brotherhood Spells: Halt Missile (stops one missile
  aimed at his life in mid-air for 2-3 seconds; more missiles by rank) and Strength (greater strength
  for a short time, to move heavy things or raise COMBAT SKILL and ENDURANCE in a fight; the page
  prints no numbers). *Engine*: gates only (a section's check on the Discipline and the rank); none
  has a number to apply: a section that gives Strength a number is read in the item table, else it is
  left to the player.
- **Improved Disciplines introduced: Sun Lord** (7 Disciplines): **Grand Weaponmastery sets the metal
  edge of any non-magical weapon alight: the enemy loses 1 ENDURANCE more in every round he wins
  with it; not with an all-wooden weapon such as a Quarterstaff**; Assimilance blurs his outline,
  making missiles, magical or not, far likelier to miss; Grand Huntmastery sees heat patterns
  (infrared) in near or total darkness, and ultraviolet light; **Kai-surge launches a Kai-blast:
  two Random Numbers added (a 0 counts as 1), 2 to 18 ENDURANCE lost by the enemy in one attack, at a
  cost of 4 ENDURANCE to him; not together with any other psychic attack**; Telegnosis changes his
  body weight to walk on water, mud, lava or quicksand, longer and on harder ground by rank;
  Magi-magic gives two battle-spells: Penetrate (an Arrow, or anything shot like one, strikes
  harder) and Energy Grasp (a strong electric discharge into whatever he touches, like Lightning
  Hand but easier to control, and needing touch). *Engine*: gates only (a section's check on the
  Discipline and the rank). The burning edge and the Kai-blast have numbers but are not applied:
  left to the player, the ENDURANCE changed by hand in the fight.
- **Footnotes**: the puzzles are answered by the sections that say so, one guess each: the crystal
  dais grid (164) by 6, a wrong guess to 235; its second sequence (235) by 110, a wrong guess to 141;
  Shamath's riddle (189) by 10, a Magnamund year having twelve months as ours. At 21, with no money
  left, he gives her an item worth as much or more, or ignores the cost. At 57, 92 and 157 he takes
  the Deathstaff (Special), dropping a Special Item if he already has twelve; Helshezag, if he has
  it, is destroyed; and 94 implies he loses 5 ENDURANCE there. At 60 he is on the Plane of Darkness
  (72): the Sommerswerd may add 4 more COMBAT SKILL there, as Book 18's section 98 suggests. At
  93 one who completed the earlier books with Pathsmanship and reached Scion-kai may also turn to
  243 (he speaks with any sentient creature). At 332 the Collector's Edition asks one with no Gold
  Crowns for a Backpack Item of his choice; with neither, ignore the cost. At 345 the Deathstaff is
  no weapon he was trained in, so no Weaponmastery or Grand Weaponmastery bonus; or the player may
  allow Grand Weaponmastery with Quarterstaff or Spear. *Engine*: the puzzles, left to the player;
  the item table (2026-10-25) gives the Deathstaff, takes Helshezag with 5 ENDURANCE at 57, 92 and 157,
  asks a Backpack Item at 332 of one with no Gold Crown, and leaves 21's choice and 93's turn as
  by-hand notes; the Deathstaff fights with no bonus but its +10 at 345 (the footnote's first reading),
  and the Sommerswerd's 4 is not applied (a suggestion), both open to the owner's ruling.
- **Wisdom**: choose the Disciplines with care; northern Magador is wild and its people unfriendly;
  completing earlier books is an advantage but not needed for this one.

### Book 17, The Deathlord of Ixia (Grand Master)

Read from its own rules pages against Book 16's (tools/rules_diff.py, 2026-10-25): the combat rules,
levels, combat results and Random Number Table are unchanged; the book has no Lore-circles page.

- **Scores**: a new character: COMBAT SKILL = **25** + a Random Number (0 counts as zero), ENDURANCE =
  **30** + a Random Number. ENDURANCE can never rise above its value at the start of the adventure; at
  zero or below he is dead. One who completed any of Books 1-16 may carry his scores over, including
  the Weaponmastery, Curing and Psi-surge bonuses earned in the Kai (1-5) and Magnakai (6-12) books;
  those bonuses help in play only if he completed those books, and do not raise his permanent scores
  (footnote 1). *Engine*: the scores, yes (25 and 30 for a new character; a carried one keeps his);
  the earlier Disciplines' help in play, for the Magnakai ones he chose (`LW.chose`).
- **Carried over**: Weapons (still two at most) and Backpack Items (up to **ten**); Gold Crowns. A
  character coming from the Kai or Magnakai books keeps only these Special Items: Crystal Star
  Pendant, Sommerswerd, Silver Helm, Dagger of Vashna, Silver Bracers, Jewelled Mace, Silver Bow of
  Duadon, Helshezag, Kagonite Chainmail, Korlinium Scabbard; one coming from Book 13, 14, 15 or 16
  keeps all his Special Items. *Engine*: yes (`LW.SERIES.grandmaster.keeps` on entering the series;
  between Grand Master books everything carries).
- **Disciplines**: he holds every Kai and Magnakai Discipline and four Grand Master Disciplines. For
  **each** Grand Master book he completed (13, 14, 15, 16), he chooses one more Grand Master Discipline
  and adds **+1** to his basic COMBAT SKILL and **+2** to his basic ENDURANCE (footnote 2); in all,
  each Grand Master Discipline past four adds 1 and 2, kept for later books. Completing this book, the
  fifth of the series, earns a further Discipline in Book 18. *Engine*: yes (the four, one a book, the
  bonus past four: `LW.SERIES.grandmaster.first`, `LW.readyHero`).

| Grand Master Discipline | Effect | Engine |
|---|---|---|
| Grand Weaponmastery | +5 COMBAT SKILL with a mastered weapon (two to start, one more for each Grand Master book completed); the weapons are the ten of Weaponmastery (Spear, Dagger, Mace, Short Sword, Warhammer, Bow, Quarterstaff, Broadsword, Axe, Sword); with the Bow, +5 to a Random Number picked for a shot. Replaces Weaponmastery's bonus, not added to it; Mentora's +2 on bow shots is not added to the +5 (footnote 3) | yes (`hero.grandMastery`; `weaponParts`, `weaponBonus`) |
| Animal Mastery | Considerable control over hostile non-sentient creatures; talks with birds and fish and uses them as guides | gates only |
| Deliverance (Advanced Curing) | In a fight at 8 ENDURANCE or less, restore 20; once every 20 days (owner: once a book, ruling R9) | yes (`LW.cureOf`) |
| Assimilance (Advanced Invisibility) | Striking changes of appearance lasting a few days; almost undetectable in open country | gates only |
| Grand Huntmastery | Sees in total darkness, keener touch and taste; no Meal ticked off when told to eat | the Meal (`LW.hunts`); the rest, gates only |
| Grand Pathsmanship | Resists entrapment by hostile plants; keen awareness of ambush in woods and dense forest | gates only |
| Kai-surge | Psychic attack: +8 COMBAT SKILL, costing 1 ENDURANCE a round; or Mindblast +4 at no cost. Not together with Psi-surge or Mindblast; not at 6 ENDURANCE or less | yes (`LW.psi`) |
| Kai-screen | Mind fortresses for himself and others in psychic combat, stronger with rank | shields from a foe's mind attack (`LW.shielded`) |
| Grand Nexus | Withstands flames and acids an hour or more; grows with rank | gates only |
| Telegnosis (Advanced Divination) | Spirit-walks far longer with fewer ill effects; duration and the body's protection grow with rank | gates only |
| Magi-magic | Old Kingdom battle-magic of the Vakeros; grows with rank | gates only |
| Kai-alchemy | Left-handed magic; grows with rank, and crafts new Kai weapons and artefacts | gates only |

"Gates only" means the importer reads a section's check on the Discipline (and on a rank), which
opens when the hero holds it; no effect is applied.

- **Gold**: 20 + a Random Number, added to any he carries. At most 50 in the Belt Pouch; the rest may
  be left at the Monastery. *Engine*: yes, `gold: 20` in `LW.KITS[17]`; the purse's 50 and the
  Monastery for the rest.
- **Money**: Lencia's Lune, 4 to the Gold Crown. *Engine*: counted in their own purse (`hero.coins`),
  found, paid and lost through the item table.
- **Kit**: a map of Ixia and the Hardlands. Choose any **4** of: Broadsword, Bow, Quiver (Special
  Item, six Arrows), Dagger, Sword, two Meals (a Backpack space each), Rope, Potion of Laumspur (4
  ENDURANCE after a fight, one dose, never just before one), Axe; added to what he carries. The page
  does not say how each is carried. *Engine*: yes, `LW.KITS[17]` (the map as a Special Item,
  `mapIxia`), with Monastery storage for Special Items.
- **Carrying**: two Weapons; ten Backpack Items, Meals included, one Backpack; a found item named
  with capitals or called a Backpack Item goes in the Backpack unless it is said to be a Special Item;
  twelve Special Items, each carried as or where the text says (the page does not repeat that the
  surplus may be left at the Monastery; the series rule stands); fifty Gold Crowns. No food when told
  to eat: lose 3 ENDURANCE. Any other potion found has its effect given where it is found; all potions
  are Backpack Items. *Engine*: yes (`LW.backpackMax`, `LW.specialLimit`, the Meal rule, the Monastery
  at the start).
- **Bow**: used only when the section allows; needs a Quiver and an Arrow, one Arrow a shot; useless
  hand to hand. *Engine*: yes (`ranged`, `hero.arrows`, `bowShot`).
- **Combat**: as in Book 16, with the Grand Master bonuses and Special Items added to COMBAT SKILL;
  Kai-surge costs 1 ENDURANCE each round it is used. Evasion only where the section allows it: that
  round is fought, the enemy's losses are ignored and only he loses ENDURANCE. *Engine*: yes.
- **Ranks**: Kai Grand Master Senior, Superior, Kai Grand Sentinel, Kai Grand Defender, Kai Grand
  Guardian, Sun Knight, Sun Lord, Sun Thane, Grand Thane, Grand Crown, Sun Prince, Kai Supreme Master,
  by the number of Grand Master Disciplines. *Engine*: yes (`LW.SERIES.grandmaster.ranks`).
- **Improved Disciplines, Kai Grand Guardian** (5 Disciplines): Animal Mastery summons a few forest
  animals as loyal allies, outdoors only; Assimilance raises a fog within 15 yards that blinds normal
  sight and infravision, lasting longer by rank; Grand Huntmastery moves faster over any ground, on
  foot or mounted, to outrun pursuit; **Kai-surge attacks up to three enemies at once in psychic
  combat**; Kai-screen gives Mindblend, hiding his mind from a hostile probe; Magi-magic gives two
  battle-spells: Splinter (shatters bottles, mirrors, windows and the like; range by rank) and
  Flameshaft (sets the tip of an Arrow, or anything shot like one, alight with a flame hard to put
  out). *Engine*: gates only (a section's check on the Discipline and the rank); Kai-surge against
  several foes at once, no: the engine fights one enemy at a time, so it is left to the player.
- **Improved Disciplines, Sun Knight** (6 Disciplines): Grand Weaponmastery wields the two-handed
  weapons (Broadsword, Quarterstaff, Spear) one-handed at full effect; Deliverance heals a serious
  wound in another creature by the laying on of hands, faster by rank; Grand Pathsmanship repels
  normal-sized insects within three yards, range and number growing by rank; Grand Nexus feigns death
  in suspended animation, keeping only his hearing; Telegnosis speaks telepathically over about 100
  miles, farther by rank; Kai-alchemy gives two Brotherhood Spells: Halt Missile (stops one missile
  aimed at his life in mid-air for 2-3 seconds; more missiles by rank) and Strength (greater strength
  for a short time, to move heavy things or raise COMBAT SKILL and ENDURANCE in a fight; the page
  prints no numbers). *Engine*: gates only (a section's check on the Discipline and the rank); none
  has a number to apply: a section that gives Strength a number is read in the item table, else it is
  left to the player.
- **Improved Disciplines, Sun Lord** (7 Disciplines): **Grand Weaponmastery sets the metal edge of
  any non-magical weapon alight: the enemy loses 1 ENDURANCE more in every round he wins with it; not
  with an all-wooden weapon such as a Quarterstaff**; Assimilance blurs his outline, making missiles,
  magical or not, far likelier to miss; Grand Huntmastery sees heat patterns (infrared) in near or
  total darkness, and ultraviolet light; **Kai-surge launches a Kai-blast: two Random Numbers added (a
  0 counts as 1), 2 to 18 ENDURANCE lost by the enemy in one attack, at a cost of 4 ENDURANCE to him;
  not together with any other psychic attack**; Telegnosis changes his body weight to walk on water,
  mud, lava or quicksand, longer and on harder ground by rank; Magi-magic gives two battle-spells:
  Penetrate (an Arrow, or anything shot like one, strikes harder) and Energy Grasp (a strong electric
  discharge into whatever he touches, like Lightning Hand but easier to control, and needing touch).
  *Engine*: gates only (a section's check on the Discipline and the rank). The burning edge and the
  Kai-blast have numbers but are not applied: left to the player, the ENDURANCE changed by hand in the
  fight.
- **Improved Disciplines introduced: Sun Thane** (8 Disciplines): Animal Mastery puts an animal to
  sleep at will (some hostile ones may resist, most are affected somehow; how long, and how many at
  once, grow by rank); Deliverance performs a Kai Exorcism, driving out an evil supernatural force
  that has possessed a good creature or object; Grand Huntmastery protects him from natural electric
  discharges such as lightning; Grand Pathsmanship changes the temperature of water he touches,
  freezing it to ice or thawing it (volume and duration by rank); Kai-screen raises a Mindfort, which
  much lessens a psychic shock that would paralyse or weaken another; Kai-alchemy gives two
  Brotherhood Spells: Slow Fall (a fall slowed to three feet a second, landing unhurt while the spell
  lasts; longer by rank) and Breathe Water (ten minutes under water, longer by rank). *Engine*: gates
  only (a section's check on the Discipline and the rank); none has a number to apply.
- **Footnotes**: the locks are puzzles answered by the sections that say so, one guess each: the grid
  lock (69) by 10, a wrong guess to 139; the old green crystal lock (213) by 20, a wrong guess to 199;
  the lockplate of the green crystal door (322) by 100, a wrong guess to 84. At 22, one who has not
  been to Darke (Book 15) turns to 305 only if he met Captain Prarg at the Battle of Cetza (Book 10).
  At 150 the question is whether he ever entered the Demoness Shamath's domain (Book 16). In the fights
  at 23, 50, 239 and 242 he should not use the Sommerswerd, as Banedon warns at 339; 239 cannot be
  reached and is the same as 23 and 242. The Deathlord at 214 is undead (a later role-playing game
  says so), so his losses are doubled as the undead's are. At 234 the Kai-surge used costs 1
  ENDURANCE. At 303 the Sommerswerd may add 4 more COMBAT SKILL on the Plane of Darkness, as Book 18's
  section 98 suggests. *Engine*: the puzzles, left to the player; the meeting with Prarg and the visit
  to Darke or Shamath's domain are not recorded from earlier books, so the choices at 22 and 150 are
  left to the player; the Sommerswerd barred at 23, 50, 239 and 242, the undead Deathlord at 214 and the
  ENDURANCE at 234, yes (the item table); the Sommerswerd's 4 at
  303 is a suggestion, not applied unless the owner rules otherwise.
- **Wisdom**: choose the Disciplines with care; Ixia is cruel and treacherous, and its creatures give
  no help at all; completing earlier books is an advantage but not needed for this one.

### Book 18, Dawn of the Dragons (Grand Master)

Read from its own rules pages against Book 17's (tools/rules_diff.py, 2026-10-25): the combat rules,
levels, combat results summary and table, and Random Number Table are unchanged; the book has no
Lore-circles page.

- **Scores**: a new character: COMBAT SKILL = **25** + a Random Number (0 counts as zero), ENDURANCE =
  **30** + a Random Number. ENDURANCE can never rise above its value at the start of the adventure; at
  zero or below he is dead. One who completed any of Books 1-17 may carry his scores over, including
  the Weaponmastery, Curing and Psi-surge bonuses earned in the Kai (1-5) and Magnakai (6-12) books;
  those bonuses help in play only if he completed those books, and do not raise his permanent scores
  (footnote 1). *Engine*: the scores, yes (25 and 30 for a new character; a carried one keeps his);
  the earlier Disciplines' help in play, for the Magnakai ones he chose (`LW.chose`).
- **Carried over**: Weapons (still two at most) and Backpack Items (up to **ten**); Gold Crowns. A
  character coming from the Kai or Magnakai books keeps only these Special Items: Crystal Star
  Pendant, Sommerswerd, Silver Helm, Dagger of Vashna, Silver Bracers, Jewelled Mace, Silver Bow of
  Duadon, Helshezag, Korlinium Scabbard, Kagonite Chainmail; one coming from Books 13-17 keeps all his
  Special Items. *Engine*: yes (`LW.SERIES.grandmaster.keeps` on entering the series; between Grand
  Master books everything carries).
- **Disciplines**: he holds every Kai and Magnakai Discipline and four Grand Master Disciplines. For
  **each** Grand Master book he completed (13, 14, 15, 16, 17), he chooses one more Grand Master
  Discipline and adds **+1** to his basic COMBAT SKILL and **+2** to his basic ENDURANCE (footnote 2);
  in all, each Grand Master Discipline past four adds 1 and 2, kept for later books. Completing this
  book, the sixth of the series, earns a further Discipline in Book 19. *Engine*: yes (the four, one a
  book, the bonus past four: `LW.SERIES.grandmaster.first`, `LW.readyHero`).

| Grand Master Discipline | Effect | Engine |
|---|---|---|
| Grand Weaponmastery | +5 COMBAT SKILL with a mastered weapon (two to start, one more for each Grand Master book completed); the weapons are the ten of Weaponmastery (Spear, Dagger, Mace, Short Sword, Warhammer, Bow, Quarterstaff, Broadsword, Axe, Sword); with the Bow, +5 to a Random Number picked for a shot. Replaces Weaponmastery's bonus, not added to it; Mentora's +2 on bow shots is not added to the +5 (footnote 3) | yes (`hero.grandMastery`; `weaponParts`, `weaponBonus`) |
| Animal Mastery | Considerable control over hostile non-sentient creatures; talks with birds and fish and uses them as guides | gates only |
| Deliverance (Advanced Curing) | In a fight at 8 ENDURANCE or less, restore 20; once every 20 days (owner: once a book, ruling R9) | yes (`LW.cureOf`) |
| Assimilance (Advanced Invisibility) | Striking changes of appearance lasting a few days; almost undetectable in open country | gates only |
| Grand Huntmastery | Sees in total darkness, keener touch and taste; no Meal ticked off when told to eat | the Meal (`LW.hunts`); the rest, gates only |
| Grand Pathsmanship | Resists entrapment by hostile plants; keen awareness of ambush in woods and dense forest | gates only |
| Kai-surge | Psychic attack: +8 COMBAT SKILL, costing 1 ENDURANCE a round; or Mindblast +4 at no cost. Not together with Psi-surge or Mindblast; not at 6 ENDURANCE or less | yes (`LW.psi`; gets through a foe immune to the other psychic attacks, `immune: 'psi'`) |
| Kai-screen | Mind fortresses for himself and others in psychic combat, stronger with rank | shields from a foe's mind attack (`LW.shielded`) |
| Grand Nexus | Withstands flames and acids an hour or more; grows with rank | gates only |
| Telegnosis (Advanced Divination) | Spirit-walks far longer with fewer ill effects; duration and the body's protection grow with rank | gates only |
| Magi-magic | Old Kingdom battle-magic of the Vakeros; grows with rank | gates only |
| Kai-alchemy | Left-handed magic; grows with rank, and crafts new Kai weapons and artefacts | gates only |

"Gates only" means the importer reads a section's check on the Discipline (and on a rank), which
opens when the hero holds it; no effect is applied.

- **Gold**: 20 + a Random Number, added to any he carries. At most 50 carried; the rest may be left
  at the Monastery. *Engine*: yes, `gold: 20` in `LW.KITS[18]`; the purse's 50 and the Monastery for
  the rest.
- **Money**: the Lune is the coin of central Northern Magnamund, 4 to the Gold Crown, and Gold Crowns
  are readily taken there. *Engine*: Lune, where the text gives or takes them, counted in their own
  purse (`hero.coins`) through the item table; Gold Crowns are spent as Gold Crowns.
- **Kit**: a map of Northern Magnamund. Choose any **4** of: Quarterstaff, Bow, Quiver (Special Item,
  six Arrows), Dagger, Sword, two Meals (a Backpack space each), Rope, Potion of Laumspur (4 ENDURANCE
  after a fight, one dose, never just before one), Axe; added to what he carries. The page marks each
  Weapon, the Quiver as a Special Item, the Meals, and the Rope and Potion as Backpack Items. *Engine*:
  yes, `LW.KITS[18]` (the map as a Special Item, `mapNorthMagnamund`), with Monastery storage for
  Special Items. (The page's Dagger line lacks its opening bracket, so rules_diff.py's draft reads only
  5 of the 9; the kit was written by hand from the page.)
- **Carrying**: two Weapons, one used at a time; ten Backpack Items, Meals included, one Backpack,
  exchanged or dropped at any time outside a fight; a found item named with capitals or called a
  Backpack Item goes in the Backpack unless it is said to be a Special Item; twelve Special Items, each
  carried as or where the text says (the page does not repeat that the surplus may be left at the
  Monastery; the series rule stands); fifty Gold Crowns. No food when told to eat: lose 3 ENDURANCE.
  Any other potion found has its effect given where it is found; all potions are Backpack Items.
  *Engine*: yes (`LW.backpackMax`, `LW.specialLimit`, the Meal rule, the Monastery at the start).
- **Bow**: used only when the section allows; needs a Quiver and an Arrow, one Arrow a shot; useless
  hand to hand, so a close-combat weapon is advised beside it. *Engine*: yes (`ranged`, `hero.arrows`,
  `bowShot`).
- **Combat**: COMBAT SKILL with the Grand Master bonuses and Special Items, against the enemy's, on
  the Combat Results Table; Kai-surge costs 1 ENDURANCE each round it is used. Evasion only where the
  section allows it: that round is fought, the enemy's losses are ignored and only he loses ENDURANCE.
  *Engine*: yes.
- **Ranks**: Kai Grand Master Senior, Superior, Kai Grand Sentinel, Kai Grand Defender, Kai Grand
  Guardian, Sun Knight, Sun Lord, Sun Thane, Grand Thane, Grand Crown, Sun Prince, Kai Supreme Master,
  by the number of Grand Master Disciplines. *Engine*: yes (`LW.SERIES.grandmaster.ranks`).
- **Improved Disciplines, Kai Grand Guardian** (5 Disciplines): Animal Mastery summons a few forest
  animals as loyal allies, outdoors only; Assimilance raises a fog within 15 yards that blinds normal
  sight and infravision, lasting longer by rank; Grand Huntmastery moves faster over any ground, on
  foot or mounted, to outrun pursuit; **Kai-surge attacks up to three enemies at once in psychic
  combat**; Kai-screen gives Mindblend, hiding his mind from a hostile probe; Magi-magic gives two
  battle-spells: Splinter (shatters bottles, mirrors, windows and the like; range by rank) and
  Flameshaft (sets the tip of an Arrow, or anything shot like one, alight with a flame hard to put
  out). *Engine*: gates only (a section's check on the Discipline and the rank); Kai-surge against
  several foes at once, no: the engine fights one enemy at a time, so it is left to the player.
- **Improved Disciplines, Sun Knight** (6 Disciplines): Grand Weaponmastery wields the two-handed
  weapons (Broadsword, Quarterstaff, Spear) one-handed at full effect; Deliverance heals a serious
  wound in another creature by the laying on of hands, faster by rank; Grand Pathsmanship repels
  normal-sized insects within three yards, range and number growing by rank; Grand Nexus feigns death
  in suspended animation, keeping only his hearing; Telegnosis speaks telepathically over about 100
  miles, farther by rank; Kai-alchemy gives two Brotherhood Spells: Halt Missile (stops one missile
  aimed at his life in mid-air for 2-3 seconds; more missiles by rank) and Strength (greater strength
  for a short time, to move heavy things or raise COMBAT SKILL and ENDURANCE in a fight; the page
  prints no numbers). *Engine*: gates only (a section's check on the Discipline and the rank); none
  has a number to apply: a section that gives Strength a number is read in the item table, else it is
  left to the player.
- **Improved Disciplines, Sun Lord** (7 Disciplines): **Grand Weaponmastery sets the metal edge of
  any non-magical weapon alight: the enemy loses 1 ENDURANCE more in every round he wins with it; not
  with an all-wooden weapon such as a Quarterstaff**; Assimilance blurs his outline, making missiles,
  magical or not, far likelier to miss; Grand Huntmastery sees heat patterns (infrared) in near or
  total darkness, and ultraviolet light; **Kai-surge launches a Kai-blast: two Random Numbers added (a
  0 counts as 1), 2 to 18 ENDURANCE lost by the enemy in one attack, at a cost of 4 ENDURANCE to him;
  not together with any other psychic attack**; Telegnosis changes his body weight to walk on water,
  mud, lava or quicksand, longer and on harder ground by rank; Magi-magic gives two battle-spells:
  Penetrate (an Arrow, or anything shot like one, strikes harder) and Energy Grasp (a strong electric
  discharge into whatever he touches, like Lightning Hand but easier to control, and needing touch).
  *Engine*: gates only (a section's check on the Discipline and the rank). The burning edge and the
  Kai-blast have numbers but are not applied: left to the player, the ENDURANCE changed by hand in the
  fight.
- **Improved Disciplines, Sun Thane** (8 Disciplines): Animal Mastery puts an animal to sleep at will
  (some hostile ones may resist, most are affected somehow; how long, and how many at once, grow by
  rank); Deliverance performs a Kai Exorcism, driving out an evil supernatural force that has
  possessed a good creature or object; Grand Huntmastery protects him from natural electric discharges
  such as lightning; Grand Pathsmanship changes the temperature of water he touches, freezing it to
  ice or thawing it (volume and duration by rank); Kai-screen raises a Mindfort, which much lessens a
  psychic shock that would paralyse or weaken another; Kai-alchemy gives two Brotherhood Spells: Slow
  Fall (a fall slowed to three feet a second, landing unhurt while the spell lasts; longer by rank)
  and Breathe Water (ten minutes under water, longer by rank). *Engine*: gates only (a section's check
  on the Discipline and the rank); none has a number to apply.
- **Improved Disciplines introduced: Grand Thane** (9 Disciplines): Deliverance calls on the god Kai
  for a sign to guide a choice, never a rescue from bodily danger, at most once a month (more often by
  rank); Assimilance hides him from creatures that see by infravision (heat) or ultravision; Kai-surge
  makes a breakable object (bottle, window, pottery, urn, jug and the like) burst violently, its
  shards a danger to anyone near; Grand Nexus finds Shadow Gates, the portals to other planes beyond
  Magnamund, and passes through them unharmed (detection range by rank); Telegnosis finds precious
  gems and gold, platinum or silver, in the ground or in a hidden hoard (range by rank); Magi-magic
  gives two battle-spells: Power Glyph (a secret symbol written on a door, archway or closed lid that
  strikes, with deadly effect, whatever opens it) and Hold Enemy (holds one hostile creature within
  twenty feet still, for a time set by its size and strength; range and time by rank). *Engine*: gates
  only (a section's check on the Discipline and the rank); none has a number to apply.
- **Footnotes**: at the armourer's shop (339), a Helmet may add 2 ENDURANCE and a Breastplate, nearest
  to the Chainmail Waistcoat, 4 ENDURANCE, as the Kai books' rules gave; the footnote calls these
  bonuses speculative, outside the official rules, since neither item carries into the series. At
  344 the Sommerswerd may add 4 more COMBAT SKILL on the Plane of Darkness, as section 98 gives for its
  own fight. *Engine*: the shop is the item table's (step 5); the Helmet's and Breastplate's ENDURANCE
  and the Sommerswerd's 4 at 344 are suggestions, not applied unless the owner rules otherwise; the 4
  at 98, which its section states, yes (the item table).
- **Wisdom**: choose the Disciplines with care; the road home from Vadera to the Monastery crosses
  wild, dangerous lands where Naar's agents hunt him; keep only what is worth keeping; completing
  earlier books is an advantage but not needed for this one.

### Book 19, Wolf's Bane (Grand Master)

Read from its own rules pages against Book 18's (tools/rules_diff.py, 2026-10-26): the levels, combat
results table and Random Number Table are unchanged, the combat rules and summary only in their
example's numbers and wording; the book has no Lore-circles page.

- **Scores**: a new character: COMBAT SKILL = **25** + a Random Number (0 counts as zero), ENDURANCE =
  **30** + a Random Number. ENDURANCE can never rise above its value at the start of the adventure; at
  zero or below he is dead. One who completed any of Books 1-18 may carry his scores over, including
  the Weaponmastery, Curing and Psi-surge bonuses earned in the Kai (1-5) and Magnakai (6-12) books;
  those bonuses help in play only if he completed those books, and do not raise his permanent scores
  (footnote 1). *Engine*: the scores, yes (25 and 30 for a new character; a carried one keeps his);
  the earlier Disciplines' help in play, for the Magnakai ones he chose (`LW.chose`).
- **Carried over**: Weapons (still two at most) and Backpack Items (up to **ten**); Gold Crowns. A
  character coming from the Kai or Magnakai books keeps only these Special Items: Crystal Star
  Pendant, Sommerswerd, Silver Helm, Dagger of Vashna, Silver Bracers, Jewelled Mace, Silver Bow of
  Duadon, Helshezag, Korlinium Scabbard, Kagonite Chainmail; one coming from Books 13-18 keeps all his
  Special Items. *Engine*: yes (`LW.SERIES.grandmaster.keeps` on entering the series; between Grand
  Master books everything carries).
- **Disciplines**: he holds every Kai and Magnakai Discipline and four Grand Master Disciplines. For
  **each** Grand Master book he completed (13, 14, 15, 16, 17, 18), he chooses one more Grand Master
  Discipline and adds **+1** to his basic COMBAT SKILL and **+2** to his basic ENDURANCE (footnote 2);
  in all, each Grand Master Discipline past four adds 1 and 2, kept for later books. Completing this
  book earns a further Discipline in Book 20. *Engine*: yes (the four, one a book, the bonus past
  four: `LW.SERIES.grandmaster.first`, `LW.readyHero`).

| Grand Master Discipline | Effect | Engine |
|---|---|---|
| Grand Weaponmastery | +5 COMBAT SKILL with a mastered weapon (two to start, one more for each Grand Master book completed); the weapons are the ten of Weaponmastery (Spear, Dagger, Mace, Short Sword, Warhammer, Bow, Quarterstaff, Broadsword, Axe, Sword); with the Bow, +5 to a Random Number picked for a shot. Replaces Weaponmastery's bonus, not added to it; Mentora's +2 on bow shots is not added to the +5 (footnote 3). The page's summary of the Discipline adds that he is a master of unarmed combat and loses **no** COMBAT SKILL fighting bare-handed (footnote 18 calls this the Grand Master rule) | the +5, yes (`hero.grandMastery`; `weaponParts`, `weaponBonus`); no loss bare-handed, **no**: the engine still takes the unarmed loss (4, or less for a Tutelary or Scion-kai with Weaponmastery); proposed, for the owner |
| Animal Mastery | Considerable control over hostile non-sentient creatures; talks with birds and fish and uses them as guides | gates only |
| Deliverance (Advanced Curing) | In a fight at 8 ENDURANCE or less, restore 20; once every 20 days (owner: once a book, ruling R9) | yes (`LW.cureOf`) |
| Assimilance (Advanced Invisibility) | Striking changes of appearance lasting a few days; almost undetectable in open country | gates only |
| Grand Huntmastery | Sees in total darkness, keener touch and taste; no Meal ticked off when told to eat | the Meal (`LW.hunts`); the rest, gates only |
| Grand Pathsmanship | Resists entrapment by hostile plants; keen awareness of ambush in woods and dense forest | gates only |
| Kai-surge | Psychic attack: +8 COMBAT SKILL, costing 1 ENDURANCE a round, on top of the round's combat loss; or Mindblast +4 at no cost. Not together with Psi-surge or Mindblast; not at 6 ENDURANCE or less | yes (`LW.psi`; gets through a foe immune to the other psychic attacks, `immune: 'psi'`) |
| Kai-screen | Mind fortresses for himself and others in psychic combat, stronger with rank | shields from a foe's mind attack (`LW.shielded`) |
| Grand Nexus | Withstands flames and acids an hour or more; grows with rank | gates only |
| Telegnosis (Advanced Divination) | Spirit-walks far longer with fewer ill effects; duration and the body's protection grow with rank | gates only |
| Magi-magic | Old Kingdom battle-magic of the Vakeros; grows with rank | gates only |
| Kai-alchemy | Left-handed magic (Lightning Hand, Levitation, Mind Charm and the like); grows with rank, in time to craft new Kai weapons and artefacts | gates only |

"Gates only" means the importer reads a section's check on the Discipline (and on a rank), which
opens when the hero holds it; no effect is applied.

- **Gold**: 20 + a Random Number, added to any he carries. At most 50 carried, always in the Belt
  Pouch; the rest may be left at the Monastery. No other coin is named on the rules pages. *Engine*:
  yes, `gold: 20` in `LW.KITS[19]`; the purse's 50 and the Monastery for the rest.
- **Kit**: a map of Sommerlund and the Wildlands, already in his possession. Choose any **4** of:
  Broadsword, Bow, Quiver (Special Item, six Arrows), Dagger, Sword, two Meals (a Backpack space each),
  Rope, Potion of Laumspur (4 ENDURANCE after a fight, one dose, never just before one), Axe; added to
  what he carries. The page marks each Weapon, the Quiver as a Special Item, the Meals, and the Rope
  and Potion as Backpack Items. *Engine*: yes, `LW.KITS[19]` (the map as a Special Item,
  `mapSommerlundWildlands`), with Monastery storage for Special Items. (Checked against the page by
  hand; rules_diff.py's draft read all nine.)
- **Carrying**: two Weapons, one used at a time; ten Backpack Items, Meals included, one Backpack,
  exchanged or dropped at any time outside a fight; a found item named with capitals or called a
  Backpack Item goes in the Backpack unless it is said to be a Special Item; twelve Special Items, each
  carried as or where the text says (the page does not repeat that the surplus may be left at the
  Monastery; the series rule stands); fifty Gold Crowns. No food when told to eat: lose 3 ENDURANCE.
  Any other potion found has its effect given where it is found; all potions are Backpack Items.
  *Engine*: yes (`LW.backpackMax`, `LW.specialLimit`, the Meal rule, the Monastery at the start).
- **Bow**: used only when the section allows; needs a Quiver and an Arrow, one Arrow a shot; useless
  hand to hand, so a close-combat weapon is advised beside it. *Engine*: yes (`ranged`, `hero.arrows`,
  `bowShot`).
- **Combat**: COMBAT SKILL with the Grand Master bonuses and Special Items, against the enemy's, on
  the Combat Results Table; Kai-surge costs 1 ENDURANCE each round it is used, beyond the round's
  loss. Evasion only where the section allows it: that round is fought, the enemy's losses are ignored
  and only he loses ENDURANCE. *Engine*: yes.
- **Ranks**: Kai Grand Master Senior, Superior, Kai Grand Sentinel, Kai Grand Defender, Kai Grand
  Guardian, Sun Knight, Sun Lord, Sun Thane, Grand Thane, Grand Crown, Sun Prince, Kai Supreme Master,
  by the number of Grand Master Disciplines. *Engine*: yes (`LW.SERIES.grandmaster.ranks`).
- **Improved Disciplines, Kai Grand Guardian** (5 Disciplines): Animal Mastery summons a few forest
  animals as loyal allies, outdoors only; Assimilance raises a fog within 15 yards that blinds normal
  sight and infravision, lasting longer by rank; Grand Huntmastery moves faster over any ground, on
  foot or mounted, to outrun pursuit; **Kai-surge attacks up to three enemies at once in psychic
  combat**; Kai-screen gives Mindblend, hiding his mind from a hostile probe; Magi-magic gives two
  battle-spells: Splinter (shatters bottles, mirrors, windows and the like; range by rank) and
  Flameshaft (sets the tip of an Arrow, or anything shot like one, alight with a flame hard to put
  out). *Engine*: gates only (a section's check on the Discipline and the rank); Kai-surge against
  several foes at once, no: the engine fights one enemy at a time, so it is left to the player.
- **Improved Disciplines, Sun Knight** (6 Disciplines): Grand Weaponmastery wields the two-handed
  weapons (Broadsword, Quarterstaff, Spear) one-handed at full effect; Deliverance heals a serious
  wound in another creature by the laying on of hands, faster by rank; Grand Pathsmanship repels
  normal-sized insects within three yards, range and number growing by rank; Grand Nexus feigns death
  in suspended animation, keeping only his hearing; Telegnosis speaks telepathically over about 100
  miles, farther by rank; Kai-alchemy gives two Brotherhood Spells: Halt Missile (stops one missile
  aimed at his life in mid-air for 2-3 seconds; more missiles by rank) and Strength (greater strength
  for a short time, to move heavy things or raise COMBAT SKILL and ENDURANCE in a fight; the page
  prints no numbers). *Engine*: gates only (a section's check on the Discipline and the rank); none
  has a number to apply: a section that gives Strength a number is read in the item table, else it is
  left to the player.
- **Improved Disciplines, Sun Lord** (7 Disciplines): **Grand Weaponmastery sets the metal edge of
  any non-magical weapon alight: the enemy loses 1 ENDURANCE more in every round he wins with it; not
  with an all-wooden weapon such as a Quarterstaff**; Assimilance blurs his outline, making missiles,
  magical or not, far likelier to miss; Grand Huntmastery sees heat patterns (infrared) in near or
  total darkness, and ultraviolet light; **Kai-surge launches a Kai-blast: two Random Numbers added (a
  0 counts as 1), 2 to 18 ENDURANCE lost by the enemy in one attack, at a cost of 4 ENDURANCE to him;
  not together with any other psychic attack**; Telegnosis changes his body weight to walk on water,
  mud, lava or quicksand, longer and on harder ground by rank; Magi-magic gives two battle-spells:
  Penetrate (an Arrow, or anything shot like one, strikes harder) and Energy Grasp (a strong electric
  discharge into whatever he touches, like Lightning Hand but easier to control, and needing touch).
  *Engine*: gates only (a section's check on the Discipline and the rank). The burning edge and the
  Kai-blast have numbers but are not applied: left to the player, the ENDURANCE changed by hand in the
  fight.
- **Improved Disciplines, Sun Thane** (8 Disciplines): Animal Mastery puts an animal to sleep at will
  (some hostile ones may resist, most are affected somehow; how long, and how many at once, grow by
  rank); Deliverance performs a Kai Exorcism, driving out an evil supernatural force that has
  possessed a good creature or object; Grand Huntmastery protects him from natural electric discharges
  such as lightning; Grand Pathsmanship changes the temperature of water he touches, freezing it to
  ice or thawing it (volume and duration by rank); Kai-screen raises a Mindfort, which much lessens a
  psychic shock that would paralyse or weaken another; Kai-alchemy gives two Brotherhood Spells: Slow
  Fall (a fall slowed to three feet a second, landing unhurt while the spell lasts; longer by rank)
  and Breathe Water (ten minutes under water, longer by rank). *Engine*: gates only (a section's check
  on the Discipline and the rank); none has a number to apply.
- **Improved Disciplines, Grand Thane** (9 Disciplines): Deliverance calls on the god Kai for a sign
  to guide a choice, never a rescue from bodily danger, at most once a month (more often by rank);
  Assimilance hides him from creatures that see by infravision (heat) or ultravision; Kai-surge (the
  page heads it Grand Kai-surge here) makes a breakable object (bottle, window, pottery, urn, jug and
  the like) burst violently, its shards a danger to anyone near; Grand Nexus finds Shadow Gates, the
  portals to other planes beyond Magnamund, and passes through them unharmed (detection range by
  rank); Telegnosis finds precious gems and gold, platinum or silver, in the ground or in a hidden
  hoard (range by rank); Magi-magic gives two battle-spells: Power Glyph (a secret symbol written on a
  door, archway or closed lid that strikes, with deadly effect, whatever opens it) and Hold Enemy
  (holds one hostile creature within twenty feet still, for a time set by its size and strength;
  range and time by rank). *Engine*: gates only (a section's check on the Discipline and the rank);
  none has a number to apply.
- **Improved Disciplines introduced: Grand Crown** (10 Disciplines): **Grand Weaponmastery adds 3
  COMBAT SKILL fighting bare-handed, with no weapon at all**; Animal Mastery makes an animal see its
  most feared predator or foe in his place; Grand Pathsmanship opens a clear way through dense
  undergrowth, forest or jungle, closing behind him, and works against magical or hostile plants;
  Kai-screen masks his goodly aura or shows a false one to creatures that sense auras; Grand Nexus
  speaks a Kai Power Word, hurting one creature within thirty feet in body and mind (the damage and its
  ENDURANCE cost to him depend on the case; power and range by rank); Kai-alchemy gives two Brotherhood
  Spells: Teleport (carries him, his equipment and clothes to a place he can see; never another living
  creature; costs **1 to 5 ENDURANCE** a cast, less by rank) and See Illusion (knows an illusion for
  what it is). *Engine*: gates only (a section's check on the Discipline and the rank). The +3
  bare-handed has a number but is not applied (the engine still takes the unarmed loss, above):
  proposed, for the owner; Teleport's cost, which the page leaves open, is left to the player, the
  ENDURANCE changed by hand.
- **Footnotes**: at 3, 162 and 201 (fights on the Plane of Darkness), the Sommerswerd may add 4 more
  COMBAT SKILL, as Book 18's section 98 gives for its own fight, on top of its other bonuses. At 276
  the section's 4 COMBAT SKILL loss for fighting unarmed seems to break the Grand Master rule of no
  loss bare-handed; the footnote cannot say whether it is meant. Five puzzles (the locks at 18 and 320,
  210, 251 and 252, the time bomb at 177) each have one right answer, marked by a footnote at the
  section it leads to (23, 10, 64, 60, 130). At 182 he may have passed the Graveyard of the Ancients
  without meeting any Crypt Spawn. *Engine*: the Sommerswerd's 4 at 3, 162 and 201 are suggestions,
  not applied unless the owner rules otherwise (as Book 18's at 344); the 276 loss is the section's
  own, read in the item table (step 5), the question of the rule for the owner; the puzzles and 182
  need no rule (the sections' choices carry them).
- **Wisdom**: choose the Disciplines with care; he faces a foe whose skills match his own, cunning
  and without mercy, so even home in Sommerlund he must stay on guard; keep only what is worth
  keeping; completing earlier books is an advantage but not needed for this one.

### Book 20, The Curse of Naar (Grand Master)

Read from its own rules pages against Book 19's (tools/rules_diff.py, 2026-10-26): the combat results
table and Random Number Table are unchanged, the combat rules and summary only in their example's
numbers and wording, the levels page only in wording; the book has no Lore-circles page. It is the
last book of the series as published here: its Disciplines page no longer promises a further
Discipline for completing it.

- **Scores**: a new character: COMBAT SKILL = **25** + a Random Number (0 counts as zero), ENDURANCE =
  **30** + a Random Number. ENDURANCE can never rise above its value at the start of the adventure; at
  zero or below he is dead. One who completed any of Books 1-19 may carry his scores over, including
  the Weaponmastery, Curing and Psi-surge bonuses earned in the Kai (1-5) and Magnakai (6-12) books;
  those bonuses help in play only if he completed those books, and do not raise his permanent scores
  (footnote 1). *Engine*: the scores, yes (25 and 30 for a new character; a carried one keeps his);
  the earlier Disciplines' help in play, for the Magnakai ones he chose (`LW.chose`).
- **Carried over**: Weapons (still two at most) and Backpack Items (up to **ten**); Gold Crowns. A
  character coming from the Kai or Magnakai books keeps only these Special Items: Crystal Star
  Pendant, Sommerswerd, Silver Helm, Dagger of Vashna, Silver Bracers, Jewelled Mace, Silver Bow of
  Duadon, Helshezag, Korlinium Scabbard, Kagonite Chainmail; one coming from Books 13-19 keeps all his
  Special Items. *Engine*: yes (`LW.SERIES.grandmaster.keeps` on entering the series; between Grand
  Master books everything carries).
- **Disciplines**: he holds every Kai and Magnakai Discipline and four Grand Master Disciplines. For
  **each** Grand Master book he completed (13 to 19), he chooses one more Grand Master Discipline and
  adds **+1** to his basic COMBAT SKILL and **+2** to his basic ENDURANCE (footnote 2); in all, each
  Grand Master Discipline past four adds 1 and 2. Unlike Books 13-19, the page names no further
  Discipline for completing this book. *Engine*: yes (the four, one a book, the bonus past four:
  `LW.SERIES.grandmaster.first`, `LW.readyHero`).

| Grand Master Discipline | Effect | Engine |
|---|---|---|
| Grand Weaponmastery | +5 COMBAT SKILL with a mastered weapon (two to start, one more for each Grand Master book completed); the weapons are the ten of Weaponmastery (Spear, Dagger, Mace, Short Sword, Warhammer, Bow, Quarterstaff, Broadsword, Axe, Sword); with the Bow, +5 to a Random Number picked for a shot. Replaces Weaponmastery's bonus, not added to it; Mentora's +2 on bow shots is not added to the +5 (footnote 4). The page's summary of the Discipline adds that he is a master of unarmed combat and loses **no** COMBAT SKILL fighting bare-handed | the +5, yes (`hero.grandMastery`; `weaponParts`, `weaponBonus`); no loss bare-handed, **no**: the engine still takes the unarmed loss (4, or less for a Tutelary or Scion-kai with Weaponmastery); proposed, for the owner |
| Animal Mastery | Considerable control over hostile non-sentient creatures; talks with birds and fish and uses them as guides | gates only |
| Deliverance (Advanced Curing) | In a fight at 8 ENDURANCE or less, restore 20; once every 20 days (owner: once a book, ruling R9) | yes (`LW.cureOf`) |
| Assimilance (Advanced Invisibility) | Striking changes of appearance lasting a few days; almost undetectable in open country | gates only |
| Grand Huntmastery | Sees in total darkness, keener touch and taste; no Meal ticked off when told to eat | the Meal (`LW.hunts`); the rest, gates only |
| Grand Pathsmanship | Resists entrapment by hostile plants; keen awareness of ambush in woods and dense forest | gates only |
| Kai-surge | Psychic attack: +8 COMBAT SKILL, costing 1 ENDURANCE a round, on top of the round's combat loss; or Mindblast +4 at no cost. Not together with Psi-surge or Mindblast; not at 6 ENDURANCE or less | yes (`LW.psi`; gets through a foe immune to the other psychic attacks, `immune: 'psi'`) |
| Kai-screen | Mind fortresses for himself and others in psychic combat, stronger with rank | shields from a foe's mind attack (`LW.shielded`) |
| Grand Nexus | Withstands flames and acids an hour or more; grows with rank | gates only |
| Telegnosis (Advanced Divination) | Spirit-walks far longer with fewer ill effects; duration and the body's protection grow with rank | gates only |
| Magi-magic | Old Kingdom battle-magic of the Vakeros (Shield, Power Word, Invisible Fist among the first); grows with rank | gates only |
| Kai-alchemy | Left-handed magic (Lightning Hand, Levitation, Mind Charm and the like); grows with rank, in time to craft new Kai weapons and artefacts | gates only |

"Gates only" means the importer reads a section's check on the Discipline (and on a rank), which
opens when the hero holds it; no effect is applied.

- **Gold**: 20 + a Random Number, added to any he carries. At most 50 carried, always in the Belt
  Pouch; the rest may be left at the Monastery. No other coin is named on the rules pages. *Engine*:
  yes, `gold: 20` in `LW.KITS[20]`; the purse's 50 and the Monastery for the rest.
- **Kit**: a map of the Planes of Existence, taken with him. Choose any **4** of ten: Quarterstaff,
  Broadsword, Bow, Quiver (Special Item, six Arrows), Dagger, Sword, two Meals (a Backpack space
  each), Rope, Potion of Laumspur (4 ENDURANCE after a fight, one dose, never just before one), Axe;
  added to what he carries. The page marks each Weapon, the Quiver as a Special Item, the Meals, and
  the Rope and Potion as Backpack Items. *Engine*: yes, `LW.KITS[20]` (the map as a Special Item,
  `mapPlanes`), with Monastery storage for Special Items. (Checked against the page by hand.)
- **Carrying**: two Weapons, one used at a time; ten Backpack Items, Meals included, one Backpack,
  exchanged or dropped at any time outside a fight; a found item named with capitals or called a
  Backpack Item goes in the Backpack unless it is said to be a Special Item; twelve Special Items, each
  carried as or where the text says (the page does not repeat that the surplus may be left at the
  Monastery; the series rule stands); fifty Gold Crowns. No food when told to eat: lose 3 ENDURANCE.
  Any other potion found has its effect given where it is found; all potions are Backpack Items.
  *Engine*: yes (`LW.backpackMax`, `LW.specialLimit`, the Meal rule, the Monastery at the start).
- **Bow**: used only when the section allows; needs a Quiver and an Arrow, one Arrow a shot; useless
  hand to hand, so a close-combat weapon is advised beside it. *Engine*: yes (`ranged`, `hero.arrows`,
  `bowShot`).
- **Combat**: COMBAT SKILL with the Grand Master bonuses and Special Items, against the enemy's, on
  the Combat Results Table; Kai-surge costs 1 ENDURANCE each round it is used, beyond the round's
  loss. Evasion only where the section allows it: that round is fought, the enemy's losses are ignored
  and only he loses ENDURANCE. *Engine*: yes.
- **Ranks**: Kai Grand Master Senior, Superior, Kai Grand Sentinel, Kai Grand Defender, Kai Grand
  Guardian, Sun Knight, Sun Lord, Sun Thane, Grand Thane, Grand Crown, Sun Prince, Kai Supreme Master,
  by the number of Grand Master Disciplines. *Engine*: yes (`LW.SERIES.grandmaster.ranks`).
- **Improved Disciplines, Kai Grand Guardian** (5 Disciplines): Animal Mastery summons a few forest
  animals as loyal allies, outdoors only; Assimilance raises a fog within 15 yards that blinds normal
  sight and infravision, lasting longer by rank; Grand Huntmastery moves faster over any ground, on
  foot or mounted, to outrun pursuit; **Kai-surge attacks up to three enemies at once in psychic
  combat**; Kai-screen gives Mindblend, hiding his mind from a hostile probe; Magi-magic gives two
  battle-spells: Splinter (shatters bottles, mirrors, windows and the like; range by rank) and
  Flameshaft (sets the tip of an Arrow, or anything shot like one, alight with a flame hard to put
  out). *Engine*: gates only (a section's check on the Discipline and the rank); Kai-surge against
  several foes at once, no: the engine fights one enemy at a time, so it is left to the player.
- **Improved Disciplines, Sun Knight** (6 Disciplines): Grand Weaponmastery wields the two-handed
  weapons (Broadsword, Quarterstaff, Spear) one-handed at full effect; Deliverance heals a serious
  wound in another creature by the laying on of hands, faster by rank; Grand Pathsmanship repels
  normal-sized insects within three yards, range and number growing by rank; Grand Nexus feigns death
  in suspended animation, keeping only his hearing; Telegnosis speaks telepathically over about 100
  miles, farther by rank; Kai-alchemy gives two Brotherhood Spells: Halt Missile (stops one missile
  aimed at his life in mid-air for 2-3 seconds; more missiles by rank) and Strength (greater strength
  for a short time, to move heavy things or raise COMBAT SKILL and ENDURANCE in a fight; the page
  prints no numbers). *Engine*: gates only (a section's check on the Discipline and the rank); none
  has a number to apply: a section that gives Strength a number is read in the item table, else it is
  left to the player.
- **Improved Disciplines, Sun Lord** (7 Disciplines): **Grand Weaponmastery sets the metal edge of
  any non-magical weapon alight: the enemy loses 1 ENDURANCE more in every round he wins with it; not
  with an all-wooden weapon such as a Quarterstaff**; Assimilance blurs his outline, making missiles,
  magical or not, far likelier to miss; Grand Huntmastery sees heat patterns (infrared) in near or
  total darkness, and ultraviolet light; **Kai-surge launches a Kai-blast: two Random Numbers added (a
  0 counts as 1), 2 to 18 ENDURANCE lost by the enemy in one attack, at a cost of 4 ENDURANCE to him;
  not together with any other psychic attack**; Telegnosis changes his body weight to walk on water,
  mud, lava or quicksand, longer and on harder ground by rank; Magi-magic gives two battle-spells:
  Penetrate (an Arrow, or anything shot like one, strikes harder) and Energy Grasp (a strong electric
  discharge into whatever he touches, like Lightning Hand but easier to control, and needing touch).
  *Engine*: gates only (a section's check on the Discipline and the rank). The burning edge and the
  Kai-blast have numbers but are not applied: left to the player, the ENDURANCE changed by hand in the
  fight.
- **Improved Disciplines, Sun Thane** (8 Disciplines): Animal Mastery puts an animal to sleep at will
  (some hostile ones may resist, most are affected somehow; how long, and how many at once, grow by
  rank); Deliverance performs a Kai Exorcism, driving out an evil supernatural force that has
  possessed a good creature or object; Grand Huntmastery protects him from natural electric discharges
  such as lightning; Grand Pathsmanship changes the temperature of water he touches, freezing it to
  ice or thawing it (volume and duration by rank); Kai-screen raises a Mindfort, which much lessens a
  psychic shock that would paralyse or weaken another; Kai-alchemy gives two Brotherhood Spells: Slow
  Fall (a fall slowed to three feet a second, landing unhurt while the spell lasts; longer by rank)
  and Breathe Water (ten minutes under water, longer by rank). *Engine*: gates only (a section's check
  on the Discipline and the rank); none has a number to apply.
- **Improved Disciplines, Grand Thane** (9 Disciplines): Deliverance calls on the god Kai for a sign
  to guide a choice, never a rescue from bodily danger, at most once a month (more often by rank);
  Assimilance hides him from creatures that see by infravision (heat) or ultravision; Kai-surge makes
  a breakable object (bottle, window, pottery, urn, jug and the like) burst violently, its shards a
  danger to anyone near; Grand Nexus finds Shadow Gates, the portals to other planes beyond Magnamund,
  and passes through them unharmed (detection range by rank); Telegnosis finds precious gems and gold,
  platinum or silver, in the ground or in a hidden hoard (range by rank); Magi-magic gives two
  battle-spells: Power Glyph (a secret symbol written on a door, archway or closed lid that strikes,
  with deadly effect, whatever opens it) and Hold Enemy (holds one hostile creature within twenty feet
  still, for a time set by its size and strength; range and time by rank). *Engine*: gates only (a
  section's check on the Discipline and the rank); none has a number to apply.
- **Improved Disciplines, Grand Crown** (10 Disciplines): **Grand Weaponmastery adds 3 COMBAT SKILL
  fighting bare-handed, with no weapon at all**; Animal Mastery makes an animal see its most feared
  predator or foe in his place; Grand Pathsmanship opens a clear way through dense undergrowth, forest
  or jungle, closing behind him, and works against magical or hostile plants; Kai-screen masks his
  goodly aura or shows a false one to creatures that sense auras; Grand Nexus speaks a Kai Power Word,
  hurting one creature within thirty feet in body and mind (the damage and its ENDURANCE cost to him
  depend on the case; power and range by rank); Kai-alchemy gives two Brotherhood Spells: Teleport
  (carries him, his equipment and clothes to a place he can see; never another living creature; costs
  **1 to 5 ENDURANCE** a cast, less by rank) and See Illusion (knows an illusion for what it is).
  *Engine*: gates only (a section's check on the Discipline and the rank). The +3 bare-handed has a
  number but is not applied (the engine still takes the unarmed loss, above): proposed, for the owner;
  Teleport's cost, which the page leaves open, is left to the player, the ENDURANCE changed by hand.
- **Improved Disciplines introduced: Sun Prince** (11 Disciplines): Animal Mastery changes his look,
  clothes and gear included, into any animal he meets, seen so only by that animal; Deliverance
  regrows lost body parts (hands, feet, limbs, eyes, inner organs) in himself or another, the time set
  by the part; Assimilance projects an illusory double of himself up to thirty feet away, which he
  must keep in sight and which no physical, magical or psychic attack can hurt (range much greater at
  Kai Supreme Master); **Kai-surge fires a Kai-ray once in a fight: the enemy loses 15 ENDURANCE, he
  loses 4; not at 10 ENDURANCE or less, not together with any other psychic attack**; Kai-screen
  shelters his mind at once, without thought, whenever he is attacked psychically (stronger at Kai
  Supreme Master); Grand Huntmastery steers his course and speed in strong currents of air or water
  and through non-material planes such as Shadow Gates. *Engine*: gates only (a section's check on the
  Discipline and the rank). The Kai-ray has numbers but is not applied: left to the player, the
  ENDURANCE changed by hand in the fight; a once-a-fight button is proposed, for the owner.
- **Footnotes**: the Sommerswerd may add 4 more COMBAT SKILL on the Plane of Darkness, on top of its
  other bonuses, as Book 18's section 98 suggests: once on the rules page (footnote 3, against the
  carried Sommerswerd) and once at section 90. At 48, Deliverance may not fit if he has already used
  its 20 ENDURANCE this adventure. At 330, the loss of the last three Backpack spaces is unclear when
  some are empty: either the last three items listed go, or empty spaces mean fewer are lost. Puzzles:
  the combination lock at 239, and the total of the three Special Items' numbers that opens Dazganon
  (297 and 338), each have one right answer, marked by a footnote at the section it leads to (10;
  57). At 107 he may have visited the Temple of Maaken without meeting a Daemonak; at 127, Torgar
  without meeting Sebb Jarel or going with Paido into the Danarg. *Engine*: the Sommerswerd's 4 is a
  suggestion, not applied unless the owner rules otherwise (as Book 18's at 344 and Book 19's); 48
  fits the once-a-book Deliverance already applied (ruling R9); 330's reading is for the owner, read
  in the item table (step 5) as a `todo` meanwhile; the puzzles, 107 and 127 need no rule (the
  sections' choices carry them).
- **Wisdom**: the quest for the Moonstone takes him onto the Plane of Darkness, where no creature
  will help him; stay on guard throughout, this being his most dangerous mission; keep only what is
  worth keeping, as some finds are useless.

### Book 21, Voyage of the Moonstone (New Order)

Read from its own rules pages against Book 20's (tools/rules_diff.py, 2026-10-31): the Random Number
Table and the combat results table are unchanged, the combat rules and summary only where noted below.
The first book of the series: the series section above holds its Disciplines, its Kai Weapons and its
ranks.

- **Scores**: a new character: COMBAT SKILL = **25** + a Random Number (0 counts as zero), ENDURANCE =
  **30** + a Random Number. ENDURANCE cannot rise above its value at the start; at zero or below the
  hero is dead. A ten-sided die may stand in for the table. Books 1-20 are not needed. *Engine*: yes
  (`base`, `fresh`); the page draws its own numbers.
- **Kai name**: the player's own, or drawn: a Random Number on each of two tables, the prefix (0-9:
  Swift, Sun, True, Bold, Moon, Sword, Wise, Storm, Rune, Brave) and the suffix (0-9: Blade, Fire, Hawk,
  Heart, Friend, Star, Dancer, Helm, Strider, Shield). *Engine*: yes (`LW.kaiName`, `HeroSetup.setName`).
- **Disciplines**: every Kai and Magnakai Discipline, and **five** of the sixteen New Order Disciplines
  as Kai Grand Master Senior, chosen. Curing gives +1 ENDURANCE for each section with no further fight,
  **10** at most in this book; no COMBAT SKILL is lost bare-handed. The summary gives the other earlier
  Disciplines no number, Psi-surge's attack included. *Engine*: yes (`first`, `healCap`, `bareHanded`);
  the rest, gates only.
- **Completing it**: one more Discipline in Book 22, The Buccaneers of Shadaki; **+1** COMBAT SKILL and
  **+2** ENDURANCE for each Discipline past five; with Grand Weaponmastery, one more weapon. The page
  carries on the Disciplines, the bonuses, the Kai Weapon, Special Items and Backpack Items. *Owner*:
  Weapons and gold too, Meals not (ADR 0047). *Engine*: yes (`earn`, `keepPack`, `LW.readyHero`).
- **Grand Weaponmastery**: +5 with **one** weapon of the ten (Spear, Dagger, Mace, Short Sword,
  Warhammer, Bow, Quarterstaff, Broadsword, Axe, Sword); with the Bow, +5 to a shot's Random Number, as
  all five of this book's shots that name a number say (136, 170, 244, 322, 345). *Engine*: the +5 in a
  fight, yes (`arms`); on a shot, yes (`LW.bowShot`; the item table gives those five `bowShot`).
- **Deliverance**: at 8 ENDURANCE or less in a fight, restore 20; the page says once every 20 days.
  *Owner*: once a book (ADR 0047). *Engine*: yes (`LW.cureOf`).
- **Gold**: 20 + a Random Number; at most 50 in the Belt Pouch, with no Monastery for the rest.
  *Engine*: yes, `gold: 20` in `LW.KITS[21]`, the purse's 50.
- **Kit**: a map of the sea route, of no stated kind. Choose any **5** of ten, at most two of them
  Weapons: Quarterstaff, Bow, Quiver (Special Item, six Arrows), Flute (Backpack Item, named by no
  section), Dagger, Sword, two Meals (one choice, a Backpack space each), Rope (Backpack Item), Potion
  of Laumspur (Backpack Item, 4 ENDURANCE after a fight, one dose, never just before one), Axe.
  *Engine*: yes, `LW.KITS[21]` (the map as a Special Item, `mapSeaRoute`; the two Weapons, `problems`).
  (Checked against the page by hand.)
- **The Kai Weapon**: chosen or drawn by a Random Number from the series section's table. +5 in a fight;
  the higher bonus in its place where its property holds; Grand Weaponmastery's +5 besides when its
  kind is mastered. It is a Special Item, one of the twelve, beside the two Weapons. Five sections name
  it (33, 82, 118, 143, 302): 33 takes only the normal Weapons, 143 sets a price for bringing it in;
  none gates on it or on one by name. *Engine*: yes (`LW.KAI_WEAPONS`, `kaiWeaponNow`, the control on
  the fight's panel); the item table marks each fight's `kaiWeapon` where the text says the time or the foe.
- **Other coins**: smaller coins fill the pouch less. Ren may be taken for Gold Crowns before setting
  out at 10 to 1; to the Gold Crown: 4 Silver Lune, 10 Kika, 1 Noble, 10 Ren, 4 Sheasu Torq, 2 Orla,
  1 Ain. No section names any of them. *Owner*: not tracked (ADR 0047). *Engine*: Gold Crowns only.
- **Carrying**: two Weapons, one used at a time; ten Backpack Items, Meals included, one Backpack,
  exchanged or dropped at any time outside a fight; a found item named with capitals or called a
  Backpack Item goes in the Backpack unless it is said to be a Special Item; twelve Special Items, each
  carried as the text says; fifty Gold Crowns, always in the Belt Pouch. All potions are Backpack Items,
  any other's effect given where it is found. No food when told to eat: lose 3 ENDURANCE; Grand
  Huntmastery ticks off no Meal. *Engine*: yes (`LW.backpackMax`, `LW.specialLimit`, the Meal rule).
- **Bow**: used only when the section allows; needs a Quiver and an Arrow, one Arrow a shot; useless
  hand to hand, so a close-combat weapon is advised beside it. *Engine*: yes (`ranged`, `hero.arrows`,
  `bowShot`).
- **Combat**: COMBAT SKILL with the bonuses of the Kai Weapon, Special Items and Disciplines, against
  the enemy's, on the Combat Results Table, whose column for the hero is headed GM; Kai-surge costs 1
  ENDURANCE each round it is used, beyond the round's loss. Evasion only where the section allows it,
  in the first or any later round unless it says otherwise: that round is fought, the enemy's losses
  are ignored and only the hero loses ENDURANCE. *Engine*: yes (`evade`, `noEvade`).
- **Improved Disciplines**: none; the page leaves them to later books of the series.
- **Footnotes**: the troupe leader's puzzle at 40 and the sealed portal at 174 each have one right
  answer, marked by a footnote at the section it leads to (23; 125). At 251, with nothing to offer,
  leave the festival by 321, which the section's own choices do not list. Footnote 2 only points to the
  Kai Weapon's rules; footnote 1 is the dedication's. *Engine*: the puzzles need no rule (the importer
  drops the marks, and the sections' choices carry them); 251's way to 321 is an `add` in the item table,
  left open, as the player judges what there is to offer.
- **Wisdom**: this is the first stage of carrying the Moonstone back to the Shianti who made it; some
  finds are useless, so keep only what is worth keeping; a wise choice of the five Disciplines matters
  more than high scores.

### Book 22, The Buccaneers of Shadaki (New Order)

Read from its own rules pages against Book 21's (tools/rules_diff.py, 2026-11-02): the combat rules,
the combat summary, the Random Number Table and the combat results table are unchanged. The series
section above holds its Disciplines, its Kai Weapons and its ranks.

- **Scores**: a new character: COMBAT SKILL = **25** + a Random Number (0 counts as zero), ENDURANCE =
  **30** + a Random Number. ENDURANCE cannot rise above its value at the start; at zero or below the
  hero is dead. A ten-sided die may stand in for the table. Books 1-21 help but are not needed.
  *Engine*: yes (`base`, `fresh`); the page draws its own numbers.
- **Kai name**: the player's own, or drawn: a Random Number on each of two tables, the prefix (0-9:
  Swift, Sun, True, Bold, Moon, Sword, Wise, Storm, Rune, Brave) and the suffix (0-9: Blade, Fire, Hawk,
  Heart, Friend, Star, Dancer, Helm, Strider, Shield). *Engine*: yes (`LW.kaiName`, `HeroSetup.setName`).
- **Disciplines**: every Kai and Magnakai Discipline. A new hero, as Kai Grand Master Senior, chooses
  **five** of the sixteen New Order Disciplines; a hero who completed Book 21 chooses **one** more, with
  **+1** COMBAT SKILL and **+2** ENDURANCE for each Discipline past five. Curing gives +1 ENDURANCE for
  each section with no further fight, **10** at most in this book; no COMBAT SKILL is lost bare-handed.
  The summary gives the other earlier Disciplines no number. *Engine*: yes (`first`, `earn`,
  `healCap`, `bareHanded`, `LW.readyHero`); the rest, gates only.
- **Carried from Book 21**: COMBAT SKILL and ENDURANCE, Special Items, the Kai Weapon, Weapons and
  Backpack Items, and gold (below). *Owner*: Meals do not carry (ADR 0047). *Engine*: yes
  (`keepPack`); ENDURANCE starts full, as in every book.
- **Completing it**: one more Discipline in Book 23, Mydnight's Hero, with the same **+1** COMBAT SKILL
  and **+2** ENDURANCE for each past five; the page carries on the Disciplines, the bonuses, the Kai
  Weapon, Special Items and Backpack Items. *Owner*: Weapons and gold too, Meals not (ADR 0047).
  *Engine*: yes (`earn`, `keepPack`).
- **Grand Weaponmastery**: +5 with a mastered weapon of the ten (Spear, Dagger, Mace, Short Sword,
  Warhammer, Bow, Quarterstaff, Broadsword, Axe, Sword); one more mastered for each book completed;
  with the Bow, +5 to a shot's Random Number, as the one shot that names a number says (274).
  *Engine*: the +5 in a fight, yes (`arms`); on a shot, yes (`LW.bowShot`, from the item table's
  `bowShot`).
- **Deliverance**: at 8 ENDURANCE or less in a fight, restore 20; the page says once every 20 days.
  *Owner*: once a book (ADR 0047). *Engine*: yes (`LW.cureOf`).
- **Gold**: 20 + a Random Number, added to any carried from Book 21; at most 50 in the Belt Pouch,
  with no Monastery for the rest. *Engine*: yes, `gold: 20` in `LW.KITS[22]`, the purse's 50.
- **Kit**: a map of southeastern Magnamund, of no stated kind. Choose any **5** of ten, at most two of
  them Weapons: Quarterstaff, Bow, Quiver (Special Item, six Arrows), Flute (Backpack Item), Dagger,
  Sword, two Meals (one choice, a Backpack space each), Rope (Backpack Item), Potion of Laumspur
  (Backpack Item, 4 ENDURANCE after a fight, one dose, never just before one), Axe. The page offers the
  choice to a hero carried from Book 21 as well. Section 1 adds the Moonstone (Special Item) for a hero
  who does not have it yet. *Engine*: yes, `LW.KITS[22]` (the map as a Special Item,
  `mapSoutheastMagnamund`; the Moonstone, skipped when he has it; the two Weapons, `problems`). (Checked against the page by hand.)
- **The Kai Weapon**: a new hero chooses it or draws it by a Random Number from the series section's
  table; a hero from Book 21 already has one. +5 in a fight; the higher bonus in its place where its
  property holds, not added; Grand Weaponmastery's +5 besides when its kind is mastered. It is a
  Special Item, one of the twelve, beside the two Weapons. 50 sections name it. *Engine*: yes
  (`LW.KAI_WEAPONS`, `kaiWeaponNow`, the control on the fight's panel); the item table marks each
  fight's `kaiWeapon` where the text says the time, the place or the foe.
- **Money**: southeastern Magnamund's currency is the Noble, carried in the Belt Pouch, **50** at
  most; a Gold Crown is taken for a Noble, **1** for **1**. The pouch still holds 50 Gold Crowns, and
  the old table of smaller coins stands (to the Gold Crown: 4 Silver Lune, 10 Kika, 1 Noble, 10 Ren,
  4 Sheasu Torq, 2 Orla, 1 Ain; Ren at 10 to 1 before setting out). Sections name Nobles (31) and Gold
  Crowns (14); none names another coin. *Owner*: Nobles kept as their own coin in the shared pouch, a
  Noble price payable in Gold Crowns as the page allows (ADR 0047). *Engine*: yes (`hero.coins.noble`,
  `LW.gainCoin`; the item table gives each Noble price its `alt` in Gold Crowns).
- **Carrying**: two Weapons, one used at a time; ten Backpack Items, Meals included, one Backpack,
  exchanged or dropped at any time outside a fight; a found item named with capitals or called a
  Backpack Item goes in the Backpack unless it is said to be a Special Item; twelve Special Items, each
  carried as the text says; all potions are Backpack Items, any other's effect given where it is found.
  No food when told to eat: lose 3 ENDURANCE; Grand Huntmastery ticks off no Meal. *Engine*: yes
  (`LW.backpackMax`, `LW.specialLimit`, the Meal rule).
- **Bow**: used only when the section allows; needs a Quiver and an Arrow, one Arrow a shot; useless
  hand to hand, so a close-combat weapon is advised beside it. *Engine*: yes (`ranged`, `hero.arrows`,
  `bowShot`).
- **Combat**: COMBAT SKILL with the bonuses of the Kai Weapon, Special Items and Disciplines, against
  the enemy's, on the Combat Results Table, whose column for the hero is headed GM; Kai-surge costs 1
  ENDURANCE each round it is used, beyond the round's loss. Evasion only where the section allows it,
  in the first or any later round unless it says otherwise: that round is fought, the enemy's losses
  are ignored and only the hero loses ENDURANCE. *Engine*: yes (`evade`, `noEvade`).
- **Improved Disciplines** at Kai Grand Master Superior (six Disciplines): Animal Mastery deters a
  predator of a known kind with a scent only it senses; Assimilance throws a thunder-like noise up to
  15 yards to distract, not in a fight; Astrology works sextants, astrolabes, orreries and the like;
  Herbmastery purifies about two pints of foul or salt water a day, more at higher ranks; Elementalism
  draws a large bucketful of fresh water from the air, as spray, deluge or into a vessel; Bardsmanship
  calms an excited or hostile animal with music. *Engine*: gates only; none carries a number for play.
- **Footnotes**: the questions at 2 and 107 each have one right answer, marked by a footnote at the
  section it leads to (80; 120). Footnote 1 only points to the Kai Weapon's rules. *Engine*: the
  importer marks 2 and 107 `puzzle` ("Turn to section") and drops the marks; no rule needed.
- **Wisdom**: this is the last stage of carrying the Moonstone back to the Shianti who made it; some
  finds are useless, so keep only what is worth keeping; a wise choice of the five Disciplines matters
  more than high scores.

### Book 23, Mydnight's Hero (New Order)

Read from its own rules pages against Book 22's (tools/rules_diff.py, 2026-11-02): the combat rules,
the combat summary, the ranks, the Random Number Table and the combat results table are unchanged. The
series section above holds its Disciplines, its Kai Weapons and its ranks.

- **Scores**: a new character: COMBAT SKILL = **25** + a Random Number (0 counts as zero), ENDURANCE =
  **30** + a Random Number. ENDURANCE cannot rise above its value at the start; at zero or below the
  hero is dead. A ten-sided die may stand in for the table. Books 1-22 help but are not needed.
  *Engine*: yes (`base`, `fresh`); the page draws its own numbers.
- **Kai name**: the player's own, or drawn: a Random Number on each of two tables, the prefix (0-9:
  Swift, Sun, True, Bold, Moon, Sword, Wise, Storm, Rune, Brave) and the suffix (0-9: Blade, Fire, Hawk,
  Heart, Friend, Star, Dancer, Helm, Strider, Shield). *Engine*: yes (`LW.kaiName`, `HeroSetup.setName`).
- **Disciplines**: every Kai and Magnakai Discipline. A new hero, as Kai Grand Master Senior, chooses
  **five** of the sixteen New Order Disciplines; a hero who completed Book 21 or 22 chooses **one** more
  for each New Order book completed (footnote 1), with **+1** COMBAT SKILL and **+2** ENDURANCE for each
  Discipline past five. Curing gives +1 ENDURANCE for each section with no further fight, **10** at most
  in this book; no COMBAT SKILL is lost bare-handed. The summary gives the other earlier Disciplines no
  number. *Engine*: yes (`first`, `earn`, `healCap`, `bareHanded`, `LW.readyHero`); the rest, gates only.
- **Carried from Book 21 or 22**: COMBAT SKILL and ENDURANCE, Special Items, the Kai Weapon, Weapons
  and Backpack Items, and gold (below). *Owner*: Meals do not carry (ADR 0047). *Engine*: yes
  (`keepPack`); ENDURANCE starts full, as in every book.
- **Completing it**: one more Discipline in Book 24, Rune War, with the same **+1** COMBAT SKILL and
  **+2** ENDURANCE for each past five; the page carries on the Disciplines, the bonuses, the Kai Weapon,
  Special Items and Backpack Items. *Owner*: Weapons and gold too, Meals not (ADR 0047). *Engine*: yes
  (`earn`, `keepPack`).
- **Grand Weaponmastery**: +5 with a mastered weapon of the ten (Spear, Dagger, Mace, Short Sword,
  Warhammer, Bow, Quarterstaff, Broadsword, Axe, Sword); one more mastered for each book completed;
  with the Bow, +5 to a shot's Random Number. The book has no such shot: at 102 the Arrow hits
  outright and the number drawn is for dodging. *Engine*: the +5 in a fight, yes (`arms`); on a shot,
  yes (`LW.bowShot`), unused here.
- **Deliverance**: at 8 ENDURANCE or less in a fight, restore 20; the page says once every 20 days.
  *Owner*: once a book (ADR 0047). *Engine*: yes (`LW.cureOf`).
- **Gold**: 20 + a Random Number, added to any carried from Book 21 or 22; at most 50 in the Belt
  Pouch, with no Monastery for the rest. *Engine*: yes, `gold: 20` in `LW.KITS[23]`, the purse's 50.
- **Kit**: a map of central Southern Magnamund, of no stated kind. Choose any **5** of ten, at most two
  of them Weapons: Quarterstaff, Bow, Quiver (Special Item, six Arrows), Flute (Backpack Item), Dagger,
  Sword, two Meals (one choice, a Backpack space each), Rope (Backpack Item), Potion of Laumspur
  (Backpack Item, 4 ENDURANCE after a fight, one dose, never just before one), Axe. The page offers the
  choice to a carried hero as well. *Engine*: yes, `LW.KITS[23]` (the map as a Special Item,
  `mapCentralSouthernMagnamund`; the two Weapons, `problems`). (Checked against the page by hand.)
- **The Kai Weapon**: a new hero chooses it or draws it by a Random Number from the series section's
  table; a hero from Book 21 or 22 already has one (footnote 3). +5 in a fight; the higher bonus in its
  place where its property holds, not added; Grand Weaponmastery's +5 besides when its kind is
  mastered. It is a Special Item, one of the twelve, beside the two Weapons. 37 sections name it.
  *Engine*: yes (`LW.KAI_WEAPONS`, `kaiWeaponNow`, the control on the fight's panel); the item table
  marks each fight's `kaiWeapon` where the text says the time, the place or the foe.
- **Money**: Siyen's currency is the Lune, carried in the Belt Pouch, **200** at most (or 50 Gold
  Crowns); a Gold Crown is taken for **4** Lune. Ren are met too, at **10** to the Gold Crown, **500**
  at most in the pouch. The old table of smaller coins stands (to the Gold Crown: 4 Silver Lune, 10
  Kika, 1 Noble, 10 Ren, 4 Sheasu Torq, 2 Orla, 1 Ain). Sections name Lune (8: 32, 37, 52, 113, 120,
  155, 166, 266), Ren (7: 4, 132, 166, 241, 246, 266, 325) and Gold Crowns (19); most prices give both,
  but 120 and 166 price in Lune only. *Owner*: Lune and Ren kept as their own coins in the
  shared pouch (50 Gold Crowns' worth in all), a price paid in the coin it names, or in Gold Crowns
  where the text gives that price too (ADR 0047). *Engine*: yes (`hero.coins`, `LW.gainCoin`; the item
  table's `alt` on a price given in both).
- **Carrying**: two Weapons, one used at a time; ten Backpack Items, Meals included, one Backpack,
  exchanged or dropped at any time outside a fight; a found item named with capitals or called a
  Backpack Item goes in the Backpack unless it is said to be a Special Item; twelve Special Items, each
  carried as the text says; all potions are Backpack Items, any other's effect given where it is found.
  No food when told to eat: lose 3 ENDURANCE; Grand Huntmastery ticks off no Meal. *Engine*: yes
  (`LW.backpackMax`, `LW.specialLimit`, the Meal rule).
- **Bow**: used only when the section allows; needs a Quiver and an Arrow, one Arrow a shot; useless
  hand to hand, so a close-combat weapon is advised beside it. *Engine*: yes (`ranged`, `hero.arrows`,
  `bowShot`).
- **Combat**: COMBAT SKILL with the bonuses of the Kai Weapon, Special Items and Disciplines, against
  the enemy's, on the Combat Results Table, whose column for the hero is headed GM; Kai-surge costs 1
  ENDURANCE each round it is used, beyond the round's loss. Evasion only where the section allows it,
  in the first or any later round unless it says otherwise: that round is fought, the enemy's losses
  are ignored and only the hero loses ENDURANCE. *Engine*: yes (`evade`, `noEvade`).
- **Improved Disciplines** at Kai Grand Master Superior (six Disciplines): Animal Mastery deters a
  predator of a known kind with a scent only it senses; Assimilance throws a thunder-like noise up to
  15 yards to distract, not in a fight; Astrology works sextants, astrolabes, orreries and the like;
  Herbmastery purifies about two pints of foul or salt water a day, more at higher ranks; Elementalism
  draws a large bucketful of fresh water from the air, as spray, deluge or into a vessel; Bardsmanship
  calms an excited or hostile animal with music. New at Kai Grand Sentinel (seven): Grand
  Weaponmastery senses where the Kai Weapon is when parted from it, through anything but lead, further
  and better by rank; Grand Pathsmanship foretells the weather **3** hours ahead within **ten** square
  miles, more by rank; Astrology reads the psychic trace an owner leaves on a treasured object (most
  everyday or shared things keep none); Herbmastery makes spoiled or tainted food safe to eat;
  Elementalism charges the air round an object no bigger than a man, which strikes whoever touches or
  opens it, but not the Kai himself; Bardsmanship counters a hostile sonic attack with song or music,
  better by rank. *Engine*: gates only; none carries a number for play.
- **Footnotes**: the lock puzzles at 113, 178 and 306 each have one right answer, marked by a footnote
  at the section it leads to (240; 75; 211). At 320, the Prince's opening remarks hold only if the hero
  met those men on the way from 256 through 111. At 323 the Prince is unarmed though he carried a short
  sword at 170, with no reason given. Footnotes 1 and 3 are the carrying rules above; footnote 2 only
  points to the Kai Weapon's rules. *Engine*: the importer marks 113, 178 and 306 `puzzle` ("Turn to
  section") and drops the marks; 320 and 323 are the text's to read, no rule needed.
- **Wisdom**: the mission is to save Siyen from Baron Sadanzo and his robber knights; some finds are
  useless, so keep only what is worth keeping; a wise choice of the five Disciplines matters more than
  high scores.

### Book 24, Rune War (New Order)

Read from its own rules pages against Book 23's (tools/rules_diff.py, 2026-11-13): the combat rules,
the combat summary, the ranks, the Random Number Table and the combat results table are unchanged. The
series section above holds its Disciplines, its Kai Weapons and its ranks.

- **Scores**: a new character: COMBAT SKILL = **25** + a Random Number (0 counts as zero), ENDURANCE =
  **30** + a Random Number. ENDURANCE cannot rise above its value at the start; at zero or below the
  hero is dead. A ten-sided die may stand in for the table. Books 1-23 help but are not needed.
  *Engine*: yes (`base`, `fresh`); the page draws its own numbers.
- **Kai name**: the player's own, or drawn: a Random Number on each of two tables, the prefix (0-9:
  Swift, Sun, True, Bold, Moon, Sword, Wise, Storm, Rune, Brave) and the suffix (0-9: Blade, Fire, Hawk,
  Heart, Friend, Star, Dancer, Helm, Strider, Shield). *Engine*: yes (`LW.kaiName`, `HeroSetup.setName`).
- **Disciplines**: every Kai and Magnakai Discipline. A new hero, as Kai Grand Master Senior, chooses
  **five** of the sixteen New Order Disciplines; a hero who completed any of Books 21-23 chooses **one**
  more for each New Order book completed (footnote 1), with **+1** COMBAT SKILL and **+2** ENDURANCE for
  each Discipline past five. Curing gives +1 ENDURANCE for each section with no further fight, **10** at
  most in this book; no COMBAT SKILL is lost bare-handed. The summary gives the other earlier
  Disciplines no number. *Engine*: yes (`first`, `earn`, `healCap`, `bareHanded`, `LW.readyHero`); the
  rest, gates only.
- **Carried from Books 21-23**: COMBAT SKILL and ENDURANCE, Special Items, the Kai Weapon, Weapons and
  Backpack Items, and gold (below). *Owner*: Meals do not carry (ADR 0047). *Engine*: yes
  (`keepPack`); ENDURANCE starts full, as in every book.
- **Completing it**: one more Discipline in Book 25, Trail of the Wolf, with the same **+1** COMBAT
  SKILL and **+2** ENDURANCE for each past five; the page carries on the Disciplines, the bonuses, the
  Kai Weapon, Special Items and Backpack Items. *Owner*: Weapons and gold too, Meals not (ADR 0047).
  *Engine*: yes (`earn`, `keepPack`).
- **Grand Weaponmastery**: +5 with a mastered weapon of the ten (Spear, Dagger, Mace, Short Sword,
  Warhammer, Bow, Quarterstaff, Broadsword, Axe, Sword); one more mastered for each book completed;
  with the Bow, +5 to a shot's Random Number. The book has no such shot: the one section that names the
  Discipline (178) gives a draw its own +2 for mastering the Kai Weapon's kind. *Engine*: the +5 in a
  fight, yes (`arms`); on a shot, yes (`LW.bowShot`), unused here.
- **Deliverance**: at 8 ENDURANCE or less in a fight, restore 20; the page says once every 20 days.
  *Owner*: once a book (ADR 0047). *Engine*: yes (`LW.cureOf`).
- **Gold**: 20 + a Random Number, added to any carried from Books 21-23; at most 50 in the Belt Pouch,
  with no Monastery for the rest. *Engine*: yes, `gold: 20` in `LW.KITS[24]`, the purse's 50.
- **Kit**: a map of the central Stornlands, of no stated kind. Choose any **5** of ten, at most two of
  them Weapons: Axe, Sword, Quiver (Special Item, six Arrows), Lute (Backpack Item, named by no
  section), Dagger, Bow, two Meals (one choice, a Backpack space each), Rope (Backpack Item), Potion of
  Laumspur (Backpack Item, 4 ENDURANCE after a fight, one dose, never just before one), Broadsword. The
  page offers the choice to a carried hero as well. *Engine*: yes, `LW.KITS[24]` (the map as a Special
  Item, `mapCentralStornlands`; the Lute, `lute`; the two Weapons, `problems`). (Checked against the
  page by hand.)
- **The Kai Weapon**: a new hero chooses it or draws it by a Random Number from the series section's
  table; a hero from Books 21-23 already has one (footnote 3). +5 in a fight; the higher bonus in its
  place where its property holds, not added; Grand Weaponmastery's +5 besides when its kind is
  mastered. It is a Special Item, one of the twelve, beside the two Weapons. 43 sections name it.
  *Engine*: yes (`LW.KAI_WEAPONS`, `kaiWeaponNow`, the control on the fight's panel); the item table
  marks each fight's `kaiWeapon` where the text says the time, the place or the foe.
- **Money**: the Stornlands' currency is the Gold Crown, carried in the Belt Pouch, **50** at most. The
  carrying page still names Chai's Ren (**10** to the Gold Crown, exchangeable before setting out) and
  the old table of smaller coins (to the Gold Crown: 4 Silver Lune, 10 Kika, 1 Noble, 10 Ren, 4 Sheasu
  Torq, 2 Orla, 1 Ain). Sections name Gold Crowns (10); no other coin is paid or taken (Lune appear at
  91 and 310 only as loot left behind). *Engine*: yes (the purse); no other coin is needed.
- **Carrying**: two Weapons, one used at a time; ten Backpack Items, Meals included, one Backpack,
  exchanged or dropped at any time outside a fight; a found item named with capitals or called a
  Backpack Item goes in the Backpack unless it is said to be a Special Item; twelve Special Items, each
  carried as the text says; all potions are Backpack Items, any other's effect given where it is found.
  No food when told to eat: lose 3 ENDURANCE; Grand Huntmastery ticks off no Meal. *Engine*: yes
  (`LW.backpackMax`, `LW.specialLimit`, the Meal rule).
- **Bow**: used only when the section allows; needs a Quiver and an Arrow, one Arrow a shot; useless
  hand to hand, so a close-combat weapon is advised beside it. *Engine*: yes (`ranged`, `hero.arrows`,
  `bowShot`).
- **Combat**: COMBAT SKILL with the bonuses of the Kai Weapon, Special Items and Disciplines, against
  the enemy's, on the Combat Results Table, whose column for the hero is headed GM; Kai-surge costs 1
  ENDURANCE each round it is used, beyond the round's loss. Evasion only where the section allows it,
  in the first or any later round unless it says otherwise: that round is fought, the enemy's losses
  are ignored and only the hero loses ENDURANCE. *Engine*: yes (`evade`, `noEvade`).
- **Improved Disciplines** at Kai Grand Master Superior (six Disciplines): Animal Mastery deters a
  predator of a known kind with a scent only it senses; Assimilance throws a thunder-like noise up to
  15 yards to distract, not in a fight; Astrology works sextants, astrolabes, orreries and the like;
  Herbmastery purifies about two pints of foul or salt water a day, more at higher ranks; Elementalism
  draws a large bucketful of fresh water from the air, as spray, deluge or into a vessel; Bardsmanship
  calms an excited or hostile animal with music. At Kai Grand Sentinel (seven): Grand Weaponmastery
  senses where the Kai Weapon is when parted from it, through anything but lead, further and better by
  rank; Grand Pathsmanship foretells the weather **3** hours ahead within **10** square miles, more by
  rank; Astrology reads the psychic trace an owner leaves on a treasured object (most everyday or shared
  things keep none); Herbmastery makes spoiled or tainted food safe to eat; Elementalism charges the air
  round an object no bigger than a man, which strikes whoever touches or opens it, but not the Kai
  himself; Bardsmanship counters a hostile sonic attack with song or music, better by rank. New at Kai
  Grand Defender (eight): Deliverance undoes rot, rust and mould in wood, stone, cloth, metal and the
  like by touch; Telegnosis finds a known or familiar object within **15** feet, further by rank;
  Astrology uses the common devices of fortune-telling, such as cards, dice and crystal spheres;
  Herbmastery draws the poison out of plants, berries and fruit, which may then give ENDURANCE or COMBAT
  SKILL when eaten; Elementalism raises a thick mist within **5** feet that hides him from sight and
  night sight for three to five minutes, more by rank; Bardsmanship calms an intelligent creature within
  hearing, or plants a suggestion in its mind, much as Kai-alchemy's Mind Charm. *Engine*: gates only;
  none carries a number for play (Herbmastery's gains are the sections' to give).
- **Footnotes**: the combination locks at 148, 158 and 297 each have one right answer, marked by a
  footnote at the section it leads to (280; 221; 40). At 39 he must break a hand weapon (not a Bow nor
  the Kai Weapon) that he may not carry; the book leaves the player to settle it. 174 is reached only
  through 149's way for a hero without Assimilance (by 70 and 299), so its Assimilance way to 321, and
  321's to 275 and 306, cannot be taken; the book leaves them in. Footnotes 1 and 3 are the carrying
  rules above; footnote 2 only points to the Kai Weapon's rules. *Engine*: the importer marks 148, 158
  and 297 `puzzle` ("Turn to section") and drops the marks; 39's loss is the item table's, the choice
  of weapon the player's; 149's way to 70 is open to any hero, as every "if you do not possess" way is,
  so 174, 321, 275 and 306 are reached only by a player who takes it against the text.
- **Wisdom**: the crusade is against Lord Vandyan of Eldenora, whose power comes from ancient runes of
  Agarash the Damned that must be destroyed before he enslaves the free kingdoms of Northern
  Magnamund; some finds are useless, so keep only what is worth keeping; a wise choice of the five
  Disciplines matters more than high scores.

### Book 25, Trail of the Wolf (New Order)

Read from its own rules pages against Book 24's (tools/rules_diff.py, 2026-11-13): the combat rules,
the combat summary, the ranks, the Kai name tables, the Random Number Table and the combat results
table are unchanged. The series section above holds its Disciplines, its Kai Weapons and its ranks.

- **Scores**: a new character: COMBAT SKILL = **25** + a Random Number (0 counts as zero), ENDURANCE =
  **30** + a Random Number. ENDURANCE cannot rise above its value at the start; at zero or below the
  hero is dead. A ten-sided die may stand in for the table. Books 1-24 help but are not needed.
  *Engine*: yes (`base`, `fresh`); the page draws its own numbers.
- **Kai name**: the player's own, or drawn: a Random Number on each of two tables, the prefix (0-9:
  Swift, Sun, True, Bold, Moon, Sword, Wise, Storm, Rune, Brave) and the suffix (0-9: Blade, Fire, Hawk,
  Heart, Friend, Star, Dancer, Helm, Strider, Shield). *Engine*: yes (`LW.kaiName`, `HeroSetup.setName`).
- **Disciplines**: every Kai and Magnakai Discipline. A new hero, as Kai Grand Master Senior, chooses
  **five** of the sixteen New Order Disciplines; a hero who completed any of Books 21-24 chooses **one**
  more for each New Order book completed (footnote 1), with **+1** COMBAT SKILL and **+2** ENDURANCE for
  each Discipline past five. Curing gives +1 ENDURANCE for each section with no further fight, **10** at
  most in this book; no COMBAT SKILL is lost bare-handed. The summary gives the other earlier
  Disciplines no number. *Engine*: yes (`first`, `earn`, `healCap`, `bareHanded`, `LW.readyHero`); the
  rest, gates only.
- **Carried from Books 21-24**: COMBAT SKILL and ENDURANCE, Special Items, the Kai Weapon, Weapons and
  Backpack Items, and gold (below). *Owner*: Meals do not carry (ADR 0047). *Engine*: yes
  (`keepPack`); ENDURANCE starts full, as in every book.
- **Completing it**: one more Discipline in Book 26, The Fall of Blood Mountain, with the same **+1**
  COMBAT SKILL and **+2** ENDURANCE for each past five; the page carries on the Disciplines, the
  bonuses, the Kai Weapon, Special Items and Backpack Items. *Owner*: Weapons and gold too, Meals not
  (ADR 0047). *Engine*: yes (`earn`, `keepPack`).
- **Grand Weaponmastery**: +5 with a mastered weapon of the ten (Spear, Dagger, Mace, Short Sword,
  Warhammer, Bow, Quarterstaff, Broadsword, Axe, Sword); one more mastered for each book completed;
  with the Bow, +5 to a shot's Random Number, as the three Bow shots that name it say (161, 198, 272).
  Five other sections that name the Discipline give a draw their own smaller number: +1 for hurling
  the Kai Weapon (92, 148), +2 (208), +1 for mastering the Kai Weapon's kind (346); 238 is a gate at
  Kai Grand Sentinel. *Engine*: the +5 in a fight, yes (`arms`); on a shot, yes (`LW.bowShot`); the
  sections' own numbers are theirs.
- **Deliverance**: at 8 ENDURANCE or less in a fight, restore 20; the page says once every 20 days.
  *Owner*: once a book (ADR 0047). *Engine*: yes (`LW.cureOf`).
- **Gold**: 20 + a Random Number, added to any carried from Books 21-24; at most 50 in the Belt Pouch,
  with no Monastery for the rest. *Engine*: yes, `gold: 20` in `LW.KITS[25]`, the purse's 50.
- **Kit**: a map of Gazad Helkona and the lands round it, of no stated kind. Choose any **5** of ten,
  at most two of them Weapons: Axe, Sword, Quiver (Special Item, six Arrows), Flute (Backpack Item,
  named by no section), Dagger, Bow, two Meals (one choice, a Backpack space each), Rope (Backpack
  Item), Potion of Laumspur (Backpack Item, 4 ENDURANCE after a fight, one dose, never just before
  one), Broadsword. The page offers the choice to a carried hero as well. *Engine*: yes, `LW.KITS[25]`
  (the map as a Special Item, `mapGazadHelkona`; the two Weapons, `problems`). (Checked against the
  page by hand.)
- **The Kai Weapon**: a new hero chooses it or draws it by a Random Number from the series section's
  table; a hero from Books 21-24 already has one (footnote 3). +5 in a fight; the higher bonus in its
  place where its property holds, not added; Grand Weaponmastery's +5 besides when its kind is
  mastered. It is a Special Item, one of the twelve, beside the two Weapons. 43 sections name it.
  *Engine*: yes (`LW.KAI_WEAPONS`, `kaiWeaponNow`, the control on the fight's panel); the item table
  marks each fight's `kaiWeapon` where the text says the time, the place or the foe.
- **Money**: Gazad Helkona's currency is the Gold Crown, carried in the Belt Pouch, **50** at most. The
  carrying page still names Chai's Ren (**10** to the Gold Crown, exchangeable before setting out) and
  the old table of smaller coins (to the Gold Crown: 4 Silver Lune, 10 Kika, 1 Noble, 10 Ren, 4 Sheasu
  Torq, 2 Orla, 1 Ain). Sections name Gold Crowns (2: 101, 330); no other coin is named. *Engine*: yes
  (the purse); no other coin is needed.
- **Carrying**: two Weapons, one used at a time; ten Backpack Items, Meals included, one Backpack,
  exchanged or dropped at any time outside a fight; a found item named with capitals or called a
  Backpack Item goes in the Backpack unless it is said to be a Special Item; twelve Special Items, each
  carried as the text says; all potions are Backpack Items, any other's effect given where it is found.
  No food when told to eat: lose 3 ENDURANCE; Grand Huntmastery ticks off no Meal. *Engine*: yes
  (`LW.backpackMax`, `LW.specialLimit`, the Meal rule).
- **Bow**: used only when the section allows; needs a Quiver and an Arrow, one Arrow a shot; useless
  hand to hand, so a close-combat weapon is advised beside it. *Engine*: yes (`ranged`, `hero.arrows`,
  `bowShot`).
- **Combat**: COMBAT SKILL with the bonuses of the Kai Weapon, Special Items and Disciplines, against
  the enemy's, on the Combat Results Table, whose column for the hero is headed GM; Kai-surge costs 1
  ENDURANCE each round it is used, beyond the round's loss. Evasion only where the section allows it,
  in the first or any later round unless it says otherwise: that round is fought, the enemy's losses
  are ignored and only the hero loses ENDURANCE. *Engine*: yes (`evade`, `noEvade`).
- **Improved Disciplines** at Kai Grand Master Superior (six Disciplines): Animal Mastery deters a
  predator of a known kind with a scent only it senses; Assimilance throws a thunder-like noise up to
  15 yards to distract, not in a fight; Astrology works sextants, astrolabes, orreries and the like;
  Herbmastery purifies about two pints of foul or salt water a day, more at higher ranks; Elementalism
  draws a large bucketful of fresh water from the air, as spray, deluge or into a vessel; Bardsmanship
  calms an excited or hostile animal with music. At Kai Grand Sentinel (seven): Grand Weaponmastery
  senses where the Kai Weapon is when parted from it, through anything but lead, further and better by
  rank; Grand Pathsmanship foretells the weather **3** hours ahead within **10** square miles, more by
  rank; Astrology reads the psychic trace an owner leaves on a treasured object (most everyday or shared
  things keep none); Herbmastery makes spoiled or tainted food safe to eat; Elementalism charges the air
  round an object no bigger than a man, which strikes whoever touches or opens it, but not the Kai
  himself; Bardsmanship counters a hostile sonic attack with song or music, better by rank. At Kai
  Grand Defender (eight): Deliverance undoes rot, rust and mould in wood, stone, cloth, metal and the
  like by touch; Telegnosis finds a known or familiar object within **15** feet, further by rank;
  Astrology uses the common devices of fortune-telling, such as cards, dice and crystal spheres;
  Herbmastery draws the poison out of plants, berries and fruit, which may then give ENDURANCE or COMBAT
  SKILL when eaten; Elementalism raises a thick mist within **5** feet that hides him from sight and
  night sight for three to five minutes, more by rank; Bardsmanship calms an intelligent creature within
  hearing, or plants a suggestion in its mind, much as Kai-alchemy's Mind Charm. New at Kai Grand
  Guardian (nine): Assimilance calls up a fog within **15** yards that blinds sight and night sight,
  longer by rank; Herbmastery makes explosives from plain organic matter; Elementalism keeps a sphere
  of still air round him against storm winds, **one** minute at first, longer by rank; Grand
  Huntmastery moves faster over any ground, on foot or mounted, to outrun pursuit; Kai-surge attacks up
  to **three** foes at once in psychic combat; Kai-screen hides his mind and shields it from a hostile
  probe (Mindblend); Magi-magic adds two battle-spells, Splinter (shatters glass, pottery and other
  breakable things, further by rank) and Flameshaft (sets an Arrow's tip, or the like, on a fire that
  is hard to put out). *Engine*: gates only; none carries a number for play (Herbmastery's gains are
  the sections' to give).
- **Footnotes**: the combination locks have one right answer each, marked by a footnote at the
  section it leads to: 11 and 300 lead to 105; 219 to 12; 39, 256, 293 and 348 to 20. 38 cannot be
  reached and is the same as 301. The healing finds take a Backpack space each (one item of two doses,
  not a space a dose): Obhanthor at 79 and 163 and Venell at 234 restore **5** a dose, eaten with a
  Meal at any time, the Meal his own or one Grand Huntmastery finds; Tortwich at 130 and 234 and
  Satchwort at 163 restore **3** a dose after a fight. Footnotes 1 and 3 are the carrying rules above;
  footnote 2 only points to the Kai Weapon's rules. *Engine*: the importer marks 11, 39, 219, 256,
  293, 300 and 348 `puzzle` ("Turn to section") and drops the marks; no section leads to 38; the
  curatives are the item table's (`heal`, `doses`), and the Meal eaten with Obhanthor or Venell is
  the player's to cross off (none with Grand Huntmastery).
- **Wisdom**: the mission is to find and free Lone Wolf, taken by a powerful foe; the search of Gazad
  Helkona is dangerous throughout, so stay on guard; some finds are useless, so keep only what is
  worth keeping; a wise choice of the five Disciplines matters more than high scores.

### Book 26, The Fall of Blood Mountain (New Order)

Read from its own rules pages against Book 25's (tools/rules_diff.py, 2026-12-02): the combat rules,
the combat summary, the ranks, the Kai name tables, the Random Number Table and the combat results
table are unchanged. The series section above holds its Disciplines, its Kai Weapons and its ranks.

- **Scores**: a new character: COMBAT SKILL = **25** + a Random Number (0 counts as zero), ENDURANCE =
  **30** + a Random Number. ENDURANCE cannot rise above its value at the start; at zero or below the
  hero is dead. A ten-sided die may stand in for the table. Books 1-25 help but are not needed.
  *Engine*: yes (`base`, `fresh`); the page draws its own numbers.
- **Kai name**: the player's own, or drawn: a Random Number on each of two tables, the prefix (0-9:
  Swift, Sun, True, Bold, Moon, Sword, Wise, Storm, Rune, Brave) and the suffix (0-9: Blade, Fire, Hawk,
  Heart, Friend, Star, Dancer, Helm, Strider, Shield). *Engine*: yes (`LW.kaiName`, `HeroSetup.setName`).
- **Disciplines**: every Kai and Magnakai Discipline. A new hero, as Kai Grand Master Senior, chooses
  **five** of the sixteen New Order Disciplines; a hero who completed any of Books 21-25 chooses **one**
  more for each New Order book completed (footnote 4), with **+1** COMBAT SKILL and **+2** ENDURANCE for
  each Discipline past five, so a hero who completed all five reaches Sun Knight (ten). Curing gives
  +1 ENDURANCE for each section with no further fight, **10** at most in this book; no COMBAT SKILL is
  lost bare-handed. The summary gives the other earlier Disciplines no number. *Engine*: yes (`first`,
  `earn`, `healCap`, `bareHanded`, `LW.readyHero`); the rest, gates only.
- **Carried from Books 21-25**: COMBAT SKILL and ENDURANCE, Special Items, the Kai Weapon, Weapons and
  Backpack Items, and gold (below). *Owner*: Meals do not carry (ADR 0047). *Engine*: yes
  (`keepPack`); ENDURANCE starts full, as in every book.
- **Completing it**: one more Discipline in Book 27, Vampirium, with the same **+1** COMBAT SKILL and
  **+2** ENDURANCE for each past five; the page carries on the Disciplines, the bonuses, the Kai
  Weapon, Special Items and Backpack Items. *Owner*: Weapons and gold too, Meals not (ADR 0047).
  *Engine*: yes (`earn`, `keepPack`).
- **Grand Weaponmastery**: +5 with a mastered weapon of the ten (Spear, Dagger, Mace, Short Sword,
  Warhammer, Bow, Quarterstaff, Broadsword, Axe, Sword); one more mastered for each book completed;
  with the Bow, +5 to a shot's Random Number, as the two Bow shots that name it say (164, 259). One
  other section that names the Discipline gives a draw its own +3 for mastering the kind of Kai Weapon
  in hand (192). *Engine*: the +5 in a fight, yes (`arms`); on a shot, yes (`LW.bowShot`); the
  section's own number is its.
- **Deliverance**: at 8 ENDURANCE or less in a fight, restore 20; the page says once every 20 days.
  *Owner*: once a book (ADR 0047). *Engine*: yes (`LW.cureOf`).
- **Gold**: 20 + a Random Number, added to any carried from Books 21-25; at most 50 in the Belt Pouch,
  with no Monastery for the rest. *Engine*: yes, `gold: 20` in `LW.KITS[26]`, the purse's 50.
- **Kit**: a map of Bor and the lands round it, of no stated kind. Choose any **5** of ten, at most two
  of them Weapons: Broadsword, Sword, Quiver (Special Item, six Arrows), Flute (Backpack Item, named by
  no section), Dagger, Axe, Bow, two Meals (one choice, a Backpack space each), Rope (Backpack Item),
  Potion of Laumspur (Backpack Item, 4 ENDURANCE after a fight, one dose, never just before one). The
  page offers the choice to a carried hero as well. *Engine*: yes, `LW.KITS[26]` (the map as a Special
  Item, `mapBor`; the two Weapons, `problems`).
- **The Kai Weapon**: a new hero chooses it or draws it by a Random Number from the series section's
  table; a hero from Books 21-25 already has one (footnote 6). +5 in a fight; the higher bonus in its
  place where its property holds, not added; Grand Weaponmastery's +5 besides when its kind is
  mastered. It is a Special Item, one of the twelve, beside the two Weapons. 60 sections name it.
  *Engine*: yes (`LW.KAI_WEAPONS`, `kaiWeaponNow`, the control on the fight's panel); the item table
  marks each fight's `kaiWeapon` where the text says the time, the place or the foe.
- **Money**: Bor's currency is the Ain, **1** to the Gold Crown, and Crowns are taken there; both are
  carried in the Belt Pouch, **50** at most. The carrying page still names Chai's Ren (**10** to the
  Gold Crown, exchangeable before setting out) and the old table of smaller coins (to the Gold Crown: 4
  Silver Lune, 10 Kika, 1 Noble, 10 Ren, 4 Sheasu Torq, 2 Orla, 1 Ain). No section names Gold Crowns;
  one names the Ain in talk, with no coin changing hands (41). *Engine*: yes (the purse); no other
  coin is needed.
- **Carrying**: two Weapons, one used at a time; ten Backpack Items, Meals included, one Backpack,
  exchanged or dropped at any time outside a fight; a found item named with capitals or called a
  Backpack Item goes in the Backpack unless it is said to be a Special Item; twelve Special Items, each
  carried as the text says; all potions are Backpack Items, any other's effect given where it is found.
  No food when told to eat: lose 3 ENDURANCE; Grand Huntmastery ticks off no Meal. *Engine*: yes
  (`LW.backpackMax`, `LW.specialLimit`, the Meal rule).
- **Bow**: used only when the section allows; needs a Quiver and an Arrow, one Arrow a shot; useless
  hand to hand, so a close-combat weapon is advised beside it. *Engine*: yes (`ranged`, `hero.arrows`,
  `bowShot`).
- **Combat**: COMBAT SKILL with the bonuses of the Kai Weapon, Special Items and Disciplines, against
  the enemy's, on the Combat Results Table, whose column for the hero is headed GM; Kai-surge costs 1
  ENDURANCE each round it is used, beyond the round's loss. Evasion only where the section allows it,
  in the first or any later round unless it says otherwise: that round is fought, the enemy's losses
  are ignored and only the hero loses ENDURANCE. Eleven fights (8, 24, 26, 31, 57, 91, 143, 183, 226,
  244, 298) are against foes immune to Mindblast but not to Kai-surge; six (33, 50, 113, 282, 328,
  340) against foes immune to every psychic attack. *Engine*: yes (`evade`, `noEvade`; `immune:
  'mindblast'` leaves Kai-surge's +8, `immune: true` takes both).
- **Improved Disciplines** at Kai Grand Master Superior (six Disciplines): Animal Mastery deters a
  predator of a known kind with a scent only it senses; Assimilance throws a thunder-like noise up to
  15 yards to distract, not in a fight; Astrology works sextants, astrolabes, orreries and the like;
  Herbmastery purifies about two pints of foul or salt water a day, more at higher ranks; Elementalism
  draws a large bucketful of fresh water from the air, as spray, deluge or into a vessel; Bardsmanship
  calms an excited or hostile animal with music. At Kai Grand Sentinel (seven): Grand Weaponmastery
  senses where the Kai Weapon is when parted from it, through anything but lead, further and better by
  rank; Grand Pathsmanship foretells the weather **3** hours ahead within **10** square miles, more by
  rank; Astrology reads the psychic trace an owner leaves on a treasured object (most everyday or shared
  things keep none); Herbmastery makes spoiled or tainted food safe to eat; Elementalism charges the air
  round an object no bigger than a man, which strikes whoever touches or opens it, but not the Kai
  himself; Bardsmanship counters a hostile sonic attack with song or music, better by rank. At Kai
  Grand Defender (eight): Deliverance undoes rot, rust and mould in wood, stone, cloth, metal and the
  like by touch; Telegnosis finds a known or familiar object within **15** feet, further by rank;
  Astrology uses the common devices of fortune-telling, such as cards, dice and crystal spheres;
  Herbmastery draws the poison out of plants, berries and fruit, which may then give ENDURANCE or COMBAT
  SKILL when eaten; Elementalism raises a thick mist within **5** feet that hides him from sight and
  night sight for three to five minutes, more by rank; Bardsmanship calms an intelligent creature within
  hearing, or plants a suggestion in its mind, much as Kai-alchemy's Mind Charm. At Kai Grand Guardian
  (nine): Assimilance calls up a fog within **15** yards that blinds sight and night sight, longer by
  rank; Herbmastery makes explosives from plain organic matter; Elementalism keeps a sphere of still
  air round him against storm winds, **one** minute at first, longer by rank; Grand Huntmastery moves
  faster over any ground, on foot or mounted, to outrun pursuit; Kai-surge attacks up to **three** foes
  at once in psychic combat; Kai-screen hides his mind and shields it from a hostile probe (Mindblend);
  Magi-magic adds two battle-spells, Splinter (shatters glass, pottery and other breakable things,
  further by rank) and Flameshaft (sets an Arrow's tip, or the like, on a fire that is hard to put
  out). New at Sun Knight (ten): Grand Weaponmastery wields the two-handed weapons (Broadsword,
  Quarterstaff, Spear) to full effect in one hand; Grand Pathsmanship drives off ordinary insects within
  **3** yards at will, more and further by rank; Deliverance mends serious wounds of other creatures by
  laying on hands, faster by rank; Telegnosis speaks mind to mind across about **100** miles, further by
  rank; Grand Nexus feigns death in suspended animation, keeping only his hearing; Astrology reads
  fortunes in the lines of the palm; Bardsmanship makes a sonic attack on anyone within earshot, as
  strong as the target is sensitive to sound; Kai-alchemy adds two Brotherhood Spells, Halt Missile
  (stops a missile threatening his life in the air for **2-3** seconds, one at first, more by rank) and
  Strength (greater strength for a short time, to move heavy things or raise COMBAT SKILL and ENDURANCE
  in a fight; the page prints no numbers). *Engine*: gates only; none carries a number for play
  (Herbmastery's gains are the sections' to give; Strength's rise is unnumbered, so left to the text).
- **Footnotes**: at 25 the Bow is let fall, and whether it is struck off the Action Chart is the
  player's to decide (footnote 7). From 318 on he is underground, so Illuminatus gives its **+7** in
  place of +5 (footnote 8). Footnotes 1, 2 and 3 only name earlier books; 4 and 6 are the carrying
  rules above; 5 only points to the Kai Weapon's rules. *Engine*: at 25, the player's, by hand (the
  item table takes no Bow there); after 318, the item table marks each underground fight's `kaiWeapon`
  `underground` (Illuminatus's `when`).
- **Wisdom**: the mission is to help King Ryvin save his ancient kingdom of Bor from sinister forces;
  strong and cunning foes and danger throughout, so stay on guard; some finds are useless, so keep only
  what is worth keeping; a wise choice of the five Disciplines matters more than high scores.

### Book 27, Vampirium (New Order)

Read from its own rules pages against Book 26's (tools/rules_diff.py, 2026-11-16), and Book 26's
against Book 25's: the combat rules, the combat summary, the ranks, the Kai name tables, the Random
Number Table and the combat results table are unchanged. The series section above holds its
Disciplines, its Kai Weapons and its ranks.

- **Scores**: a new character: COMBAT SKILL = **25** + a Random Number (0 counts as zero), ENDURANCE =
  **30** + a Random Number. ENDURANCE cannot rise above its value at the start; at zero or below the
  hero is dead. A ten-sided die may stand in for the table. Books 1-26 help but are not needed.
  *Engine*: yes (`base`, `fresh`); the page draws its own numbers.
- **Kai name**: the player's own, or drawn: a Random Number on each of two tables, the prefix (0-9:
  Swift, Sun, True, Bold, Moon, Sword, Wise, Storm, Rune, Brave) and the suffix (0-9: Blade, Fire, Hawk,
  Heart, Friend, Star, Dancer, Helm, Strider, Shield). *Engine*: yes (`LW.kaiName`, `HeroSetup.setName`).
- **Disciplines**: every Kai and Magnakai Discipline. A new hero, as Kai Grand Master Senior, chooses
  **five** of the sixteen New Order Disciplines; a hero who completed any of Books 21-26 chooses **one**
  more for each New Order book completed (footnote 3), with **+1** COMBAT SKILL and **+2** ENDURANCE for
  each Discipline past five, so a hero who completed all six reaches Sun Lord (eleven). Curing gives
  +1 ENDURANCE for each section with no further fight, **10** at most in this book; no COMBAT SKILL is
  lost bare-handed. The summary gives the other earlier Disciplines no number. *Engine*: yes (`first`,
  `earn`, `healCap`, `bareHanded`, `LW.readyHero`); the rest, gates only.
- **Carried from Books 21-26**: COMBAT SKILL and ENDURANCE, Special Items, the Kai Weapon, Weapons and
  Backpack Items, and gold (below). *Owner*: Meals do not carry (ADR 0047). *Engine*: yes
  (`keepPack`); ENDURANCE starts full, as in every book.
- **Completing it**: one more Discipline in Book 28, The Hunger of Sejanoz, with the same **+1**
  COMBAT SKILL and **+2** ENDURANCE for each past five; the page carries on the Disciplines, the
  bonuses, the Kai Weapon, Special Items and Backpack Items. *Owner*: Weapons and gold too, Meals not
  (ADR 0047). *Engine*: yes (`earn`, `keepPack`).
- **Grand Weaponmastery**: +5 with a mastered weapon of the ten (Spear, Dagger, Mace, Short Sword,
  Warhammer, Bow, Quarterstaff, Broadsword, Axe, Sword); one more mastered for each book completed;
  with the Bow, +5 to a shot's Random Number, as the one Bow shot that names it says (54). No other
  section names the Discipline. *Engine*: the +5 in a fight, yes (`arms`); on a shot, yes
  (`LW.bowShot`).
- **Deliverance**: at 8 ENDURANCE or less in a fight, restore 20; the page says once every 20 days.
  *Owner*: once a book (ADR 0047). *Engine*: yes (`LW.cureOf`).
- **Gold**: 20 + a Random Number, added to any carried from Books 21-26; at most 50 in the Belt Pouch,
  with no Monastery for the rest. *Engine*: yes, `gold: 20` in `LW.KITS[27]`, the purse's 50.
- **Kit**: a map of Bhanar and the Chai Borderlands, of no stated kind. Choose any **5** of ten, at
  most two of them Weapons: Broadsword, Sword, Quiver (Special Item, six Arrows), Flute (Backpack
  Item, named by no section), Dagger, Axe, Bow, two Meals (one choice, a Backpack space each), Rope
  (Backpack Item), Potion of Laumspur (Backpack Item, 4 ENDURANCE after a fight, one dose, never just
  before one). The page offers the choice to a carried hero as well. *Engine*: yes, `LW.KITS[27]`
  (the map as a Special Item, `mapBhanar`; the two Weapons, `problems`).
- **The Kai Weapon**: a new hero chooses it or draws it by a Random Number from the series section's
  table; a hero from Books 21-26 already has one (footnote 5). +5 in a fight; the higher bonus in its
  place where its property holds, not added; Grand Weaponmastery's +5 besides when its kind is
  mastered. It is a Special Item, one of the twelve, beside the two Weapons. 38 sections name it.
  *Engine*: yes (`LW.KAI_WEAPONS`, `kaiWeaponNow`, the control on the fight's panel); the item table
  marks each fight's `kaiWeapon` where the text says the time, the place or the foe.
- **Money**: the Gold Crown, carried in the Belt Pouch, **50** at most. The page calls Bhanar's
  currency the Ren, **10** to the Gold Crown, the pouch holding **500** Ren; its carrying paragraph
  names the Ren as Chai's, exchangeable before setting out, and the old table of smaller coins (to the
  Gold Crown: 4 Silver Lune, 10 Kika, 1 Noble, 10 Ren, 4 Sheasu Torq, 2 Orla, 1 Ain). Sections name
  Gold Crowns (11) and the Ren: prices given in Ren with their worth in Crowns (2, 181, 258, 343), Ren
  found (80, 311) and a toll in Ren or Crowns (159). *Engine*: yes (the purse, with the Ren as Book 23's
  coin at 10 to the Crown).
- **Carrying**: two Weapons, one used at a time; ten Backpack Items, Meals included, one Backpack,
  exchanged or dropped at any time outside a fight; a found item named with capitals or called a
  Backpack Item goes in the Backpack unless it is said to be a Special Item; twelve Special Items, each
  carried as the text says; all potions are Backpack Items, any other's effect given where it is found.
  No food when told to eat: lose 3 ENDURANCE; Grand Huntmastery ticks off no Meal. *Engine*: yes
  (`LW.backpackMax`, `LW.specialLimit`, the Meal rule).
- **Bow**: used only when the section allows; needs a Quiver and an Arrow, one Arrow a shot; useless
  hand to hand, so a close-combat weapon is advised beside it. *Engine*: yes (`ranged`, `hero.arrows`,
  `bowShot`).
- **Combat**: COMBAT SKILL with the bonuses of the Kai Weapon, Special Items and Disciplines, against
  the enemy's, on the Combat Results Table, whose column for the hero is headed GM; Kai-surge costs 1
  ENDURANCE each round it is used, beyond the round's loss. Evasion only where the section allows it,
  in the first or any later round unless it says otherwise: that round is fought, the enemy's losses
  are ignored and only the hero loses ENDURANCE. Three fights (97, 126, 315) are against foes immune
  to Mindblast but not to Kai-surge or Kai-blast. *Engine*: yes (`evade`, `noEvade`; `immune:
  'mindblast'` leaves Kai-surge's +8).
- **Improved Disciplines** at Kai Grand Master Superior (six Disciplines): Animal Mastery deters a
  predator of a known kind with a scent only it senses; Assimilance throws a thunder-like noise up to
  15 yards to distract, not in a fight; Astrology works sextants, astrolabes, orreries and the like;
  Herbmastery purifies about two pints of foul or salt water a day, more at higher ranks; Elementalism
  draws a large bucketful of fresh water from the air, as spray, deluge or into a vessel; Bardsmanship
  calms an excited or hostile animal with music. At Kai Grand Sentinel (seven): Grand Weaponmastery
  senses where the Kai Weapon is when parted from it, through anything but lead, further and better by
  rank; Grand Pathsmanship foretells the weather **3** hours ahead within **10** square miles, more by
  rank; Astrology reads the psychic trace an owner leaves on a treasured object (most everyday or shared
  things keep none); Herbmastery makes spoiled or tainted food safe to eat; Elementalism charges the air
  round an object no bigger than a man, which strikes whoever touches or opens it, but not the Kai
  himself; Bardsmanship counters a hostile sonic attack with song or music, better by rank. At Kai
  Grand Defender (eight): Deliverance undoes rot, rust and mould in wood, stone, cloth, metal and the
  like by touch; Telegnosis finds a known or familiar object within **15** feet, further by rank;
  Astrology uses the common devices of fortune-telling, such as cards, dice and crystal spheres;
  Herbmastery draws the poison out of plants, berries and fruit, which may then give ENDURANCE or COMBAT
  SKILL when eaten; Elementalism raises a thick mist within **5** feet that hides him from sight and
  night sight for three to five minutes, more by rank; Bardsmanship calms an intelligent creature within
  hearing, or plants a suggestion in its mind, much as Kai-alchemy's Mind Charm. At Kai Grand Guardian
  (nine): Assimilance calls up a fog within **15** yards that blinds sight and night sight, longer by
  rank; Herbmastery makes explosives from plain organic matter; Elementalism keeps a sphere of still
  air round him against storm winds, **one** minute at first, longer by rank; Grand Huntmastery moves
  faster over any ground, on foot or mounted, to outrun pursuit; Kai-surge attacks up to **three** foes
  at once in psychic combat; Kai-screen hides his mind and shields it from a hostile probe (Mindblend);
  Magi-magic adds two battle-spells, Splinter (shatters glass, pottery and other breakable things,
  further by rank) and Flameshaft (sets an Arrow's tip, or the like, on a fire that is hard to put
  out). At Sun Knight (ten): Grand Weaponmastery wields the two-handed weapons (Broadsword,
  Quarterstaff, Spear) to full effect in one hand; Grand Pathsmanship drives off ordinary insects within
  **3** yards at will, more and further by rank; Deliverance mends serious wounds of other creatures by
  laying on hands, faster by rank; Telegnosis speaks mind to mind across about **100** miles, further by
  rank; Grand Nexus feigns death in suspended animation, keeping only his hearing; Astrology reads
  fortunes in the lines of the palm; Bardsmanship makes a sonic attack on anyone within earshot, as
  strong as the target is sensitive to sound; Kai-alchemy adds two Brotherhood Spells, Halt Missile
  (stops a missile threatening his life in the air for **2-3** seconds, one at first, more by rank) and
  Strength (greater strength for a short time, to move heavy things or raise COMBAT SKILL and ENDURANCE
  in a fight; the page prints no numbers). New at Sun Lord (eleven): **Grand Weaponmastery sets the
  metal edge of any non-magical weapon alight: the enemy loses 1 ENDURANCE more in every round he wins
  with it; not with an all-wooden weapon such as a Quarterstaff**; Herbmastery makes living plants bind
  the limbs of **one** hostile creature, one more for each rank above; Assimilance blurs his outline,
  making missiles, magical or not, far likelier to miss; Grand Huntmastery sees heat (infrared) in near
  or total darkness, and ultraviolet light; **Kai-surge launches a Kai-blast: two Random Numbers added
  (a 0 counts as 1), 2 to 18 ENDURANCE lost by the enemy in one attack, at a cost of 4 ENDURANCE to
  him; not together with any other psychic attack**; Telegnosis changes his body weight to walk on
  water, mud, lava or quicksand, longer and on harder ground by rank; Magi-magic adds two
  battle-spells, Penetrate (an Arrow, or anything shot like one, strikes harder) and Energy Grasp (a
  strong electric discharge into whatever he touches, like Lightning Hand but easier to control, and
  needing touch); Bardsmanship shatters breakable things (glass, pottery, urns, flasks) with music,
  the fragments wounding whoever is near. *Engine*: gates only (no section names Sun Knight or Sun
  Lord; Herbmastery's gains are the sections' to give). The burning edge and the Kai-blast have numbers
  but are not applied: left to the player, the ENDURANCE changed by hand in the fight.
- **Footnotes**: the two combination locks have one right answer each, marked by a footnote at the
  section it leads to: 226 is answered by 12, 137 by 246. 5 cannot be reached and is the same as 175;
  60 cannot be reached and is the same as 217. At 45 and 83, the price of the robes (a Weapon, Gold
  Crowns and a Backpack Item: 3 Crowns at 45, 4 at 83), what he lacks is paid with other things of
  the same worth. Footnotes 1 and 2 only name earlier books; 3 and 5 are the carrying rules above; 4
  only points to the Kai Weapon's rules. *Engine*: the importer marks 137 and 226 `puzzle` ("Turn to
  section") and drops the marks; no section leads to 5 or 60; the payment at 45 and 83 is the
  player's, by hand, the substitute's worth being theirs to judge.
- **Wisdom**: the mission is to keep the Claw of Naar, an ancient evil artefact, from Autarch
  Sejanoz, far off in Bhanar; strong and cunning foes and danger throughout, so stay on guard; some
  finds are useless, so keep only what is worth keeping; a wise choice of the five Disciplines
  matters more than high scores.

### Book 28, The Hunger of Sejanoz (New Order)

Read from its own rules pages against Book 27's (tools/rules_diff.py, 2026-12-13), and Book 27's
against Book 26's: the combat rules, the combat summary, the ranks, the Kai name tables, the Random
Number Table and the combat results table are unchanged. The series section above holds its
Disciplines, its Kai Weapons and its ranks.

- **Scores**: a new character: COMBAT SKILL = **25** + a Random Number (0 counts as zero), ENDURANCE =
  **30** + a Random Number. ENDURANCE cannot rise above its value at the start; at zero or below the
  hero is dead. A ten-sided die may stand in for the table. Books 1-27 help but are not needed.
  *Engine*: yes (`base`, `fresh`); the page draws its own numbers.
- **Kai name**: the player's own, or drawn: a Random Number on each of two tables, the prefix (0-9:
  Swift, Sun, True, Bold, Moon, Sword, Wise, Storm, Rune, Brave) and the suffix (0-9: Blade, Fire, Hawk,
  Heart, Friend, Star, Dancer, Helm, Strider, Shield). *Engine*: yes (`LW.kaiName`, `HeroSetup.setName`).
- **Disciplines**: every Kai and Magnakai Discipline. A new hero, as Kai Grand Master Senior, chooses
  **five** of the sixteen New Order Disciplines; a hero who completed any of Books 21-27 chooses **one**
  more for each New Order book completed (footnote 2), with **+1** COMBAT SKILL and **+2** ENDURANCE for
  each Discipline past five, so a hero who completed all seven reaches Sun Thane (twelve). Curing gives
  +1 ENDURANCE for each section with no further fight, **10** at most in this book; no COMBAT SKILL is
  lost bare-handed. The summary gives the other earlier Disciplines no number. Choices gate on a rank
  with a Discipline: Kai Grand Master Superior (147, printed "Kai Master Superior", the Magnakai name,
  which the item table reads as six), Kai Grand Sentinel (16), Kai Grand Defender (178), Kai Grand
  Guardian (38, 103, 209, 287), Sun Knight (36, 95), Sun Lord (155, 261) and Sun Thane (168, 229); and on
  the rank alone, Kai Grand Defender (289, and 248 with the Xi-die) and Sun Knight (248). *Engine*: yes (`first`, `earn`,
  `healCap`, `bareHanded`, `LW.readyHero`; the gates, `need.rank`); the rest, gates only.
- **Carried from Books 21-27**: COMBAT SKILL and ENDURANCE, Special Items, the Kai Weapon, Weapons and
  Backpack Items, and gold (below). *Owner*: Meals do not carry (ADR 0047). *Engine*: yes
  (`keepPack`); ENDURANCE starts full, as in every book.
- **Completing it**: one more Discipline in the next book, The Storms of Chai, with the same **+1**
  COMBAT SKILL and **+2** ENDURANCE for each past five; the page carries on the Disciplines, the
  bonuses, the Kai Weapon, Special Items and Backpack Items. *Owner*: Weapons and gold too, Meals not
  (ADR 0047). *Engine*: yes (`earn`, `keepPack`).
- **Grand Weaponmastery**: +5 with a mastered weapon of the ten (Spear, Dagger, Mace, Short Sword,
  Warhammer, Bow, Quarterstaff, Broadsword, Axe, Sword); one more mastered for each book completed;
  with the Bow, +5 to a shot's Random Number, as the two Bow shots that name it say (65, 73). One
  other section names the Discipline, in a gate with Kai Grand Sentinel (16). *Engine*: the +5 in a
  fight, yes (`arms`); on a shot, yes (`LW.bowShot`); the gate, yes.
- **Deliverance**: at 8 ENDURANCE or less in a fight, restore 20; the page says once every 20 days.
  *Owner*: once a book (ADR 0047). *Engine*: yes (`LW.cureOf`).
- **Gold**: 20 + a Random Number, added to any carried from Books 21-27; at most 50 in the Belt Pouch,
  with no Monastery for the rest. *Engine*: yes, `gold: 20` in `LW.KITS[28]`, the purse's 50.
- **Kit**: a map of the Great Lissan Plain and the lands round it, of no stated kind. Choose any **5**
  of ten, at most two of them Weapons: Broadsword, Sword, Quiver (Special Item, six Arrows), Flute
  (Backpack Item, named by no section), Dagger, Axe, Bow, two Meals (one choice, a Backpack space
  each), Rope (Backpack Item), Potion of Laumspur (Backpack Item, 4 ENDURANCE after a fight, one
  dose, never just before one). The page offers the choice to a carried hero as well. The text takes for granted that he
  has a Bow when he may not; a player who minds the gap should get one (footnote 4). *Engine*: yes,
  `LW.KITS[28]` (the map as a Special Item, `mapLissan`; the two Weapons, `problems`); the Bow is the
  player's choice, as the footnote advises, not forced.
- **The Kai Weapon**: a new hero chooses it or draws it by a Random Number from the series section's
  table; a hero from Books 21-27 already has one (footnote 5). +5 in a fight; the higher bonus in its
  place where its property holds, not added; Grand Weaponmastery's +5 besides when its kind is
  mastered. It is a Special Item, one of the twelve, beside the two Weapons. 35 sections name it.
  *Engine*: yes (`LW.KAI_WEAPONS`, `kaiWeaponNow`, the control on the fight's panel); the item table
  marks each fight's `kaiWeapon` where the text says the time, the place or the foe.
- **Money**: the Gold Crown, carried in the Belt Pouch, **50** at most (or **500** Ren). Chai's
  currency is the Ren, and Gold Crowns are taken readily; the page no longer states the rate, but
  the pouch's figures and a section's prices give **10** Ren to the Crown (124). The carrying
  paragraph still names the Ren as exchangeable before setting out and the old table of smaller coins
  (to the Gold Crown: 4 Silver Lune, 10 Kika, 1 Noble, 10 Ren, 4 Sheasu Torq, 2 Orla, 1 Ain).
  Sections name Gold Crowns (124, 192) and the Ren: prices in Crowns with their worth in Ren (124),
  Ren seen with none to take (109), Ren won at a game (234). *Engine*: yes (the purse, with the Ren as
  Book 23's coin at 10 to the Crown).
- **Carrying**: two Weapons, one used at a time; ten Backpack Items, Meals included, one Backpack,
  exchanged or dropped at any time outside a fight; a found item named with capitals or called a
  Backpack Item goes in the Backpack unless it is said to be a Special Item; twelve Special Items, each
  carried as the text says; all potions are Backpack Items, any other's effect given where it is found.
  No food when told to eat: lose 3 ENDURANCE; Grand Huntmastery ticks off no Meal. *Engine*: yes
  (`LW.backpackMax`, `LW.specialLimit`, the Meal rule).
- **Bow**: used only when the section allows; needs a Quiver and an Arrow, one Arrow a shot; useless
  hand to hand, so a close-combat weapon is advised beside it. *Engine*: yes (`ranged`, `hero.arrows`,
  `bowShot`).
- **Combat**: COMBAT SKILL with the bonuses of the Kai Weapon, Special Items and Disciplines, against
  the enemy's, on the Combat Results Table, whose column for the hero is headed GM; Kai-surge costs 1
  ENDURANCE each round it is used, beyond the round's loss. Evasion only where the section allows it,
  in the first or any later round unless it says otherwise: that round is fought, the enemy's losses
  are ignored and only the hero loses ENDURANCE. No section calls a foe immune to Mindblast or to
  any psychic attack. *Engine*: yes (`evade`, `noEvade`).
- **Improved Disciplines** at Kai Grand Master Superior (six Disciplines): Animal Mastery deters a
  predator of a known kind with a scent only it senses; Assimilance throws a thunder-like noise up to
  15 yards to distract, not in a fight; Astrology works sextants, astrolabes, orreries and the like;
  Herbmastery purifies about two pints of foul or salt water a day, more at higher ranks; Elementalism
  draws a large bucketful of fresh water from the air, as spray, deluge or into a vessel; Bardsmanship
  calms an excited or hostile animal with music. At Kai Grand Sentinel (seven): Grand Weaponmastery
  senses where the Kai Weapon is when parted from it, through anything but lead, further and better by
  rank; Grand Pathsmanship foretells the weather **3** hours ahead within **10** square miles, more by
  rank; Astrology reads the psychic trace an owner leaves on a treasured object (most everyday or shared
  things keep none); Herbmastery makes spoiled or tainted food safe to eat; Elementalism charges the air
  round an object no bigger than a man, which strikes whoever touches or opens it, but not the Kai
  himself; Bardsmanship counters a hostile sonic attack with song or music, better by rank. At Kai
  Grand Defender (eight): Deliverance undoes rot, rust and mould in wood, stone, cloth, metal and the
  like by touch; Telegnosis finds a known or familiar object within **15** feet, further by rank;
  Astrology uses the common devices of fortune-telling, such as cards, dice and crystal spheres;
  Herbmastery draws the poison out of plants, berries and fruit, which may then give ENDURANCE or COMBAT
  SKILL when eaten; Elementalism raises a thick mist within **5** feet that hides him from sight and
  night sight for three to five minutes, more by rank; Bardsmanship calms an intelligent creature within
  hearing, or plants a suggestion in its mind, much as Kai-alchemy's Mind Charm. At Kai Grand Guardian
  (nine): Assimilance calls up a fog within **15** yards that blinds sight and night sight, longer by
  rank; Herbmastery makes explosives from plain organic matter; Elementalism keeps a sphere of still
  air round him against storm winds, **one** minute at first, longer by rank; Grand Huntmastery moves
  faster over any ground, on foot or mounted, to outrun pursuit; Kai-surge attacks up to **three** foes
  at once in psychic combat; Kai-screen hides his mind and shields it from a hostile probe (Mindblend);
  Magi-magic adds two battle-spells, Splinter (shatters glass, pottery and other breakable things,
  further by rank) and Flameshaft (sets an Arrow's tip, or the like, on a fire that is hard to put
  out). At Sun Knight (ten): Grand Weaponmastery wields the two-handed weapons (Broadsword,
  Quarterstaff, Spear) to full effect in one hand; Grand Pathsmanship drives off ordinary insects within
  **3** yards at will, more and further by rank; Deliverance mends serious wounds of other creatures by
  laying on hands, faster by rank; Telegnosis speaks mind to mind across about **100** miles, further by
  rank; Grand Nexus feigns death in suspended animation, keeping only his hearing; Astrology reads
  fortunes in the lines of the palm; Bardsmanship makes a sonic attack on anyone within earshot, as
  strong as the target is sensitive to sound; Kai-alchemy adds two Brotherhood Spells, Halt Missile
  (stops a missile threatening his life in the air for **2-3** seconds, one at first, more by rank) and
  Strength (greater strength for a short time, to move heavy things or raise COMBAT SKILL and ENDURANCE
  in a fight; the page prints no numbers). At Sun Lord (eleven): Grand Weaponmastery sets the metal
  edge of any non-magical weapon alight: the enemy loses 1 ENDURANCE more in every round he wins with
  it; not with an all-wooden weapon such as a Quarterstaff; Herbmastery makes living plants bind the
  limbs of **one** hostile creature, one more for each rank above; Assimilance blurs his outline,
  making missiles, magical or not, far likelier to miss; Grand Huntmastery sees heat (infrared) in near
  or total darkness, and ultraviolet light; Kai-surge launches a Kai-blast: two Random Numbers added
  (a 0 counts as 1), 2 to 18 ENDURANCE lost by the enemy in one attack, at a cost of 4 ENDURANCE to
  him; not together with any other psychic attack; Telegnosis changes his body weight to walk on
  water, mud, lava or quicksand, longer and on harder ground by rank; Magi-magic adds two
  battle-spells, Penetrate (an Arrow, or anything shot like one, strikes harder) and Energy Grasp (a
  strong electric discharge into whatever he touches, like Lightning Hand but easier to control, and
  needing touch); Bardsmanship shatters breakable things (glass, pottery, urns, flasks) with music,
  the fragments wounding whoever is near. **New at Sun Thane (twelve)**: Astrology hypnotises
  susceptible creatures with a stare into obeying him, up to **three** at once, more and longer by
  rank; Animal Mastery orders an animal to sleep, some hostile ones resisting in part, more and
  longer by rank; Grand Huntmastery guards him against natural lightning; Deliverance performs a Kai
  Exorcism, driving out an evil supernatural force that has taken hold of a good creature or object;
  Elementalism rusts iron and steel fast by touch, worse the longer he holds it; Grand Pathsmanship
  turns water to ice and back by touch, more and longer by rank; Kai-screen raises Mindfort, a defence
  that greatly lessens a psychic shock meant to paralyse or weaken; Kai-alchemy adds two Brotherhood
  Spells, Slow Fall (falling at **three** feet a second, landing unhurt while it lasts, longer by rank)
  and Breathe Water (**ten** minutes under water, longer by rank). *Engine*: gates only (sections
  gate on Sun Knight, Sun Lord and Sun Thane, above; Herbmastery's gains are the sections' to give).
  The burning edge and the Kai-blast have numbers but are not applied: left to the player, the
  ENDURANCE changed by hand in the fight.
- **Footnotes**: at 6, without a Bow, the Arrow of Atonement is the player's call: say a Bow was found
  after the Arrow (mark it, dropping another Weapon if need be), shoot the Arrow without one, or take
  it as the mission failed (footnote 6). At 71, 136 and 254 a Tomb Robber fights with the hero's own
  Kai Weapon, and whether its magic works for him is the player's to decide (footnotes 7-9); if it
  does, his COMBAT SKILL rises by **2** for Illuminatus (underground), **3** for Valiance when the
  hero has Kai-alchemy or Magi-magic (against a magician), **2** for Kaistar (at night), and falls
  by the penalty of a Kai Weapon damaged in Book 27. Footnote 1 only names an earlier book; 2 and 5
  are the carrying rules above; 3 only points to the Kai Weapon's rules; 4 is the Bow under the kit.
  *Engine*: at 6, the player's, by hand (the item table forces no Bow); at 71, 136 and 254, not
  applied: the fight's panel shows the enemy's COMBAT SKILL as printed, and a bonus the player
  grants is theirs to allow for.
- **Wisdom**: the mission is to escort the aged, frail Khea-khan of Chai, Sommerlund's old ally,
  swiftly and safely to Tazhan, where only he can rally the New Kingdoms against the armies of Autarch
  Sejanoz; strong and wily foes and danger throughout the crossing of the Great Lissan Plain, so stay
  on guard; some finds are useless, so keep only what is worth keeping; a wise choice of the five
  Disciplines matters more than high scores.

### Book 29, The Storms of Chai (New Order)

Read from its own rules pages against Book 28's (tools/rules_diff.py, 2026-12-13): the combat rules,
the combat summary, the ranks, the Random Number Table and the combat results table are unchanged.
The series section above holds its Disciplines, its Kai Weapons and its ranks.

- **Scores**: a new character: COMBAT SKILL = **25** + a Random Number (0 counts as zero), ENDURANCE =
  **30** + a Random Number. ENDURANCE cannot rise above its value at the start; at zero or below the
  hero is dead. A ten-sided die may stand in for the table. Books 1-28 help but are not needed.
  *Engine*: yes (`base`, `fresh`); the page draws its own numbers.
- **Kai name**: the player's own, or drawn: a Random Number on each of two tables, the prefix (0-9:
  Swift, Sun, True, Bold, Moon, Sword, Wise, Storm, Rune, Brave) and the suffix (0-9: Blade, Fire, Hawk,
  Heart, Friend, Star, Dancer, Helm, Strider, Shield). *Engine*: yes (`LW.kaiName`, `HeroSetup.setName`).
- **Disciplines**: every Kai and Magnakai Discipline. A new hero, as Kai Grand Master Senior, chooses
  **five** of the sixteen New Order Disciplines; a hero who completed any of Books 21-28 chooses **one**
  more for each New Order book completed (footnote 1), with **+1** COMBAT SKILL and **+2** ENDURANCE for
  each Discipline past five, so a hero who completed all eight reaches Grand Thane (thirteen). Curing
  gives +1 ENDURANCE for each section with no further fight, **10** at most in this book; no COMBAT
  SKILL is lost bare-handed. The summary gives the other earlier Disciplines no number; one section
  gives Psi-surge its own (116, below). Choices gate on a rank with a Discipline: Kai Grand Sentinel
  (326), Kai Grand Guardian (1, 165, 196, 261), Sun Knight (16, 181, 238, 252, 264, 295), Sun Lord
  (302), Sun Thane (56, 137, 144, 166, 272, 334) and Grand Thane (3, 85, 90, 103, 243, 250, 293, 313);
  and on the rank alone, Sun Lord (298), Sun Thane (25, 269) and Grand Thane (25, 269). Two bow shots
  add **2** more from a rank (below). *Engine*: yes (`first`, `earn`, `healCap`, `bareHanded`,
  `LW.readyHero`; the gates, `need.rank`); the rest, gates only.
- **Carried from Books 21-28**: COMBAT SKILL and ENDURANCE, Special Items, the Kai Weapon, Weapons and
  Backpack Items, and gold (below). *Owner*: Meals do not carry (ADR 0047). *Engine*: yes
  (`keepPack`); ENDURANCE starts full, as in every book.
- **Completing it**: one more Discipline in the next book, Dead in the Deep, with the same **+1**
  COMBAT SKILL and **+2** ENDURANCE for each past five; the page carries on the Disciplines, the
  bonuses, the Kai Weapon (footnote 2 points to its rules), Special Items and Backpack Items.
  *Owner*: Weapons and gold too, Meals not (ADR 0047). *Engine*: yes (`earn`, `keepPack`).
- **Grand Weaponmastery**: +5 with a mastered weapon of the ten (Spear, Dagger, Mace, Short Sword,
  Warhammer, Bow, Quarterstaff, Broadsword, Axe, Sword); one more mastered for each book completed.
  With the Bow, seven shots name it: +5 to the Random Number at 189, 211 and 333; in its place **3**
  at 18 and 91, and **2** at 159 and 234, where a rank adds **2** more (Sun Knight at 159, Kai Grand
  Defender at 234). Three psychic fights forbid its bonus and the Kai Weapon's (70, 116, 222).
  *Engine*: the +5 in a fight, yes (`arms`); on a shot, yes (`LW.bowShot`), a section's own number
  by the item table's `grandBow` (ruling R10) and the rank's 2 by its `rntMod` (with the mastery, as
  "another 2" reads); the psychic fights, by the item table (`with: 'none'`).
- **Deliverance**: at 8 ENDURANCE or less in a fight, restore 20; the page says once every 20 days.
  *Owner*: once a book (ADR 0047). *Engine*: yes (`LW.cureOf`).
- **Gold**: 20 + a Random Number, added to any carried from Books 21-28; at most 50 in the Belt Pouch,
  with no Monastery for the rest. *Engine*: yes, `gold: 20` in `LW.KITS[29]`, the purse's 50.
- **Kit**: a map of the Khea-Khanate of Chai, showing parts of Bhanar and the Great Lissan Plain
  beside it, of no stated kind. Choose any **5** of ten, at most two of them Weapons: Broadsword,
  Sword, Quiver (Special Item, six Arrows), Flute (Backpack Item), Dagger, Axe, Bow, two Meals (one
  choice, a Backpack space each), Rope (Backpack Item), Potion of Laumspur (Backpack Item, 4 ENDURANCE
  after a fight, one dose, never just before one). The page offers the choice to a carried hero as
  well. The text takes for granted that he has a Bow when he may not; a player who minds the gap
  should get one (footnote 3). *Engine*: yes, `LW.KITS[29]` (the map as a Special Item, `mapChai`;
  the two Weapons, `problems`); the Bow is the player's choice, as the footnote advises, not forced.
- **The Kai Weapon**: a new hero chooses it or draws it by a Random Number from the series section's
  table; a hero from Books 21-28 already has one (footnote 4). +5 in a fight; the higher bonus in its
  place where its property holds, not added (the page's worked example: Alema, +7 against the undead,
  +5 against the living); Grand Weaponmastery's +5 besides when its kind is mastered. It is a Special
  Item, one of the twelve, beside the two Weapons. 47 sections name it. *Engine*: yes
  (`LW.KAI_WEAPONS`, `kaiWeaponNow`, the control on the fight's panel); the item table marks each
  fight's `kaiWeapon` where the text says the time, the place or the foe.
- **Money**: the Gold Crown, carried in the Belt Pouch, **50** at most (or **500** Ren). Chai's
  currency is the Ren, and Gold Crowns are taken readily alongside it in its larger towns; Crowns may
  be changed for Ren before setting out at **10** Ren to the Crown, and the pouch holds more of the
  smaller coins, by the table (to the Gold Crown: 4 Silver Lune, 10 Kika, 1 Noble, 10 Ren, 4 Sheasu
  Torq, 2 Orla, 1 Ain). 42 sections name Gold Crowns and 38 the Ren. *Engine*: yes (the purse, with
  the Ren as Book 23's coin at 10 to the Crown).
- **Carrying**: two Weapons, one used at a time; ten Backpack Items, Meals included, one Backpack,
  exchanged or dropped at any time outside a fight; a found item named with capitals or called a
  Backpack Item goes in the Backpack unless it is said to be a Special Item; twelve Special Items, each
  carried as the text says; all potions are Backpack Items, any other's effect given where it is found.
  No food when told to eat: lose 3 ENDURANCE; Grand Huntmastery ticks off no Meal. *Engine*: yes
  (`LW.backpackMax`, `LW.specialLimit`, the Meal rule).
- **Bow**: used only when the section allows; needs a Quiver and an Arrow, one Arrow a shot; useless
  hand to hand, so a close-combat weapon is advised beside it. *Engine*: yes (`ranged`, `hero.arrows`,
  `bowShot`).
- **Combat**: COMBAT SKILL with the bonuses of the Kai Weapon, Special Items and Disciplines, against
  the enemy's, on the Combat Results Table, whose column for the hero is headed GM; Kai-surge costs 1
  ENDURANCE each round it is used, beyond the round's loss. Evasion only where the section allows it,
  in the first or any later round unless it says otherwise: that round is fought, the enemy's losses
  are ignored and only the hero loses ENDURANCE; no fight in this book offers it. Three fights set
  their own psychic terms: at 100 the foe is immune to Mindblast and partly resists Kai-surge (**+4**,
  1 ENDURANCE a round) and the Kai-blast (one Random Number, not two), and a Special Item there drains
  **1** ENDURANCE a round; at 121 and 256 the foe is immune to every psychic attack but Kai-surge, at
  **+3**. Psychic fights with no physical contact (70, 116, 222) allow no Kai Weapon or Grand
  Weaponmastery bonus; Kai-surge gives **+8** at 70 with no cost and at 222 for 1 ENDURANCE a round,
  and Psi-surge **+6** at 116 for 2 a round.
  *Engine*: yes (`evade`, `noEvade`; `immune: 'psi'` at 121 and 256 leaves Kai-surge); the reduced
  bonuses, the drain and the psychic fights' terms by the item table: `psi` for Kai-surge's 3 at 121
  and 256; at 100, which the importer marks `immune: true`, Kai-surge's 4 and its cost and the drain as
  round changes, given whoever has Kai-surge; at 70 and 116 the surge as a fixed bonus with no mind
  attack offered, no weapon at all (`with: 'none'`) in all three. The Kai-blast is the player's.
- **Improved Disciplines** at Kai Grand Master Superior (six Disciplines): Animal Mastery deters a
  predator of a known kind with a scent only it senses; Assimilance throws a thunder-like noise up to
  15 yards to distract, not in a fight; Astrology works sextants, astrolabes, orreries and the like;
  Herbmastery purifies about two pints of foul or salt water a day, more at higher ranks; Elementalism
  draws a large bucketful of fresh water from the air, as spray, deluge or into a vessel; Bardsmanship
  calms an excited or hostile animal with music. At Kai Grand Sentinel (seven): Grand Weaponmastery
  senses where the Kai Weapon is when parted from it, through anything but lead, further and better by
  rank; Grand Pathsmanship foretells the weather **3** hours ahead within **10** square miles, more by
  rank; Astrology reads the psychic trace an owner leaves on a treasured object (most everyday or shared
  things keep none); Herbmastery makes spoiled or tainted food safe to eat; Elementalism charges the air
  round an object no bigger than a man, which strikes whoever touches or opens it, but not the Kai
  himself; Bardsmanship counters a hostile sonic attack with song or music, better by rank. At Kai
  Grand Defender (eight): Deliverance undoes rot, rust and mould in wood, stone, cloth, metal and the
  like by touch; Telegnosis finds a known or familiar object within **15** feet, further by rank;
  Astrology uses the common devices of fortune-telling, such as cards, dice and crystal spheres;
  Herbmastery draws the poison out of plants, berries and fruit, which may then give ENDURANCE or COMBAT
  SKILL when eaten; Elementalism raises a thick mist within **5** feet that hides him from sight and
  night sight for three to five minutes, more by rank; Bardsmanship calms an intelligent creature within
  hearing, or plants a suggestion in its mind, much as Kai-alchemy's Mind Charm. At Kai Grand Guardian
  (nine): Assimilance calls up a fog within **15** yards that blinds sight and night sight, longer by
  rank; Herbmastery makes explosives from plain organic matter; Elementalism keeps a sphere of still
  air round him against storm winds, **one** minute at first, longer by rank; Grand Huntmastery moves
  faster over any ground, on foot or mounted, to outrun pursuit; Kai-surge attacks up to **three** foes
  at once in psychic combat; Kai-screen hides his mind and shields it from a hostile probe (Mindblend);
  Magi-magic adds two battle-spells, Splinter (shatters glass, pottery and other breakable things,
  further by rank) and Flameshaft (sets an Arrow's tip, or the like, on a fire that is hard to put
  out). At Sun Knight (ten): Grand Weaponmastery wields the two-handed weapons (Broadsword,
  Quarterstaff, Spear) to full effect in one hand; Grand Pathsmanship drives off ordinary insects within
  **3** yards at will, more and further by rank; Deliverance mends serious wounds of other creatures by
  laying on hands, faster by rank; Telegnosis speaks mind to mind across about **100** miles, further by
  rank; Grand Nexus feigns death in suspended animation, keeping only his hearing; Astrology reads
  fortunes in the lines of the palm; Bardsmanship makes a sonic attack on anyone within earshot, as
  strong as the target is sensitive to sound; Kai-alchemy adds two Brotherhood Spells, Halt Missile
  (stops a missile threatening his life in the air for **2-3** seconds, one at first, more by rank) and
  Strength (greater strength for a short time, to move heavy things or raise COMBAT SKILL and ENDURANCE
  in a fight; the page prints no numbers). At Sun Lord (eleven): Grand Weaponmastery sets the metal
  edge of any non-magical weapon alight: the enemy loses 1 ENDURANCE more in every round he wins with
  it; not with an all-wooden weapon such as a Quarterstaff; Herbmastery makes living plants bind the
  limbs of **one** hostile creature, one more for each rank above; Assimilance blurs his outline,
  making missiles, magical or not, far likelier to miss; Grand Huntmastery sees heat (infrared) in near
  or total darkness, and ultraviolet light; Kai-surge launches a Kai-blast: two Random Numbers added
  (a 0 counts as 1), 2 to 18 ENDURANCE lost by the enemy in one attack, at a cost of 4 ENDURANCE to
  him; not together with any other psychic attack; Telegnosis changes his body weight to walk on
  water, mud, lava or quicksand, longer and on harder ground by rank; Magi-magic adds two
  battle-spells, Penetrate (an Arrow, or anything shot like one, strikes harder) and Energy Grasp (a
  strong electric discharge into whatever he touches, like Lightning Hand but easier to control, and
  needing touch); Bardsmanship shatters breakable things (glass, pottery, urns, flasks) with music,
  the fragments wounding whoever is near. At Sun Thane (twelve): Astrology hypnotises susceptible
  creatures with a stare into obeying him, up to **three** at once, more and longer by rank; Animal
  Mastery orders an animal to sleep, some hostile ones resisting in part, more and longer by rank;
  Grand Huntmastery guards him against natural lightning; Deliverance performs a Kai Exorcism, driving
  out an evil supernatural force that has taken hold of a good creature or object; Elementalism rusts
  iron and steel fast by touch, worse the longer he holds it; Grand Pathsmanship turns water to ice
  and back by touch, more and longer by rank; Kai-screen raises Mindfort, a defence that greatly
  lessens a psychic shock meant to paralyse or weaken; Kai-alchemy adds two Brotherhood Spells, Slow
  Fall (falling at **three** feet a second, landing unhurt while it lasts, longer by rank) and Breathe
  Water (**ten** minutes under water, longer by rank). **New at Grand Thane (thirteen)**: Grand
  Weaponmastery draws a weapon, or changes between hand weapon and bow, in an instant; Animal Mastery
  freezes **one** animal in place for about a minute, few resisting; Assimilance makes him and willing
  creatures near him look like trees, rocks, bushes and the like while they keep still, about **10**
  minutes within **30** feet, broken at once by a move or an attack, unwilling creatures untouched;
  Kai-surge attacks up to **10** foes at once in psychic combat; Kai-screen turns a hostile psychic
  attack into ENDURANCE regained, by an amount the page leaves to the attack and his state; Grand
  Nexus speaks the Kai Word of Power, which repels and harms sworn followers of Naar's lesser gods and
  champions, and does nothing to the mindless or to those who never served Naar; Telegnosis digs
  earth by will alone, more, deeper and faster by rank; Magi-magic adds two Old Kingdom spells, Speed
  (triples the movement of himself or a creature within **10** feet for about **5** minutes, longer by
  rank) and Power Strike (cast just before a fight, for **3** ENDURANCE: **+1** COMBAT SKILL, and the
  enemy loses **1** ENDURANCE more each time he wounds it, until the fight ends); Kai-alchemy adds two
  Brotherhood Spells, Illumination (a floating sphere of white light within **10** feet, steered at
  will, up to **1** hour, once a day) and Bridge (a solid milky-white bridge across an obstacle or up
  or down to another level, about **20** feet for exactly **1** minute, more by rank). *Engine*: gates
  only (sections gate on Sun Knight, Sun Lord, Sun Thane and Grand Thane, above; Herbmastery's gains
  are the sections' to give). The burning edge, the Kai-blast and Power Strike have numbers but are
  not applied: left to the player, the ENDURANCE and COMBAT SKILL changed by hand in the fight; no
  section names Power Strike.
- **Footnotes**: none in the sections. Footnote 1 is the carrying rule above (a Discipline and the
  bonuses for each New Order book completed); 2 only points to the Kai Weapon's rules; 3 is the Bow
  under the kit; 4 the Kai Weapon a carried hero already has.
- **Wisdom**: seventeen years after the hero banished the Autarch and saved the old Khea-khan from the
  Bhanarians, Chai is ruled by his grandson, who owes the hero that debt; the mission is to go to the
  palace in Pensei, take from his throne, with his consent, the Eye of Agarash, and bring it
  straight back to the Kai Monastery; hostile and wily foes and danger all the way back from
  Pensei, so stay on guard; some finds are useless, so keep only what is worth keeping; a wise choice
  of the five Disciplines matters more than high scores.
