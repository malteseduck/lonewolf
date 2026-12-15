/* Book 29's items and the other bookkeeping its text asks of the player, read section by section and
   written down by hand from the script's draft (see items-01fftd.js for the fields, docs/reference/book-format.md
   for the later ones, and docs/reference/items.md for how). Notes on this book:
     - The Eye of Agarash (192) drains him again and again: so many ENDURANCE, or 1 with Kai-screen (20, 42, 86, 134,
       136, 150, 151, 235, 236, 260, 287, 340; after the ghouls' fights, at 227). Kenga's Ring (72) may lessen a drain
       by 1 on a draw of 6-9, and Laumspur gives back no more than a drain took: both by hand, as the items say.
     - The Kai Weapon's higher bonus is marked where the text says the time or the foe: by day on the roads between
       Zang, Vabou, Uzam and the barn (the scouts, ghouls, doomwolves, Skarada, Chagarashi and the Guanza, lizards);
       by night at Vabou's walls, against undead Anseng and all through the last night at Dwala (Klüz, Mooldor, Xaol,
       Zashnor). Xaol and Zashnor also give Spawnsmite's and Valiance's, which the text names; the ghouls, Xaol and
       Anseng are undead. The three psychic fights (70, 116, 222) and the estuary (101) allow no weapon at all.
     - Psychic terms: Kai-surge adds 3 against the wounded Skarad (121, 256), 4 against Zashnor for 1 ENDURANCE a round
       (100, applied for whoever has it), 8 at no cost at 70; Psi-surge 6 for 2 a round at 116.
     - Zashnor's fight goes on past round 6 (to 50, then 276): round 7 is the Zlanbeast's swoop. The Large Chagarashi's
       goes on past round 3 (to 49, then 90).
     - Anseng's Kirusami (125) doubles the undead's losses; its first-use cost, and the tripling after 119, are by hand.
     - The riddles are stakes: the apples (62, 314: doubled at 12), the boxes (114: doubled at 320; Quang lends 3
       Crowns to one who has none) and the ages (291: won twice over at 41); the Samor Queen's wager is paid only if
       lost (33, 172). Visiting the Ferry House Inn (114) is a flag that 280 asks about.
     - Chai's shops price in Ren, with their worth in Gold Crowns; the traders who buy take any Backpack Item.
     - The ways for who lacks a Discipline at a rank, which the importer leaves open to all, are gated, as in Book
       28; 1 and 326 also lacked their rank ("have also attained").
     - Bow gates want an Arrow; the Arrows loosed (74, 115, 301) are taken there. 18, 91, 159, 189, 211, 234 and 333
       are bow shots, four with their own number for Grand Weaponmastery (ruling R10).
   Item names are the book's own labels for them; everything else is in our words. */
export const ITEMS = {
  trackerGem: { name: 'Tracker-Gem', kind: 'special', glyph: 'crystal-shine', about: 'A large amber gem from Sage Chastan, carried in a leather satchel: a beacon Lord Rimoah can find you by.' },
  eyeOfAgarash: { name: 'Eye of Agarash', kind: 'special', glyph: 'crystal-eye', about: 'The evil gem you must bring to the Elder Magi. It drains you now and then, as the text says: with Kai-screen only 1 ENDURANCE each time. Laumspur gives back no more than a drain took. It cannot be dropped for another Special Item.' },
  samorQueen: { name: 'Samor Queen', kind: 'special', glyph: 'chess-queen', about: 'An ivory queen from a samor set, inlaid with gold: the riddler’s prize. Kept in a jacket pocket.' },
  durenesePass: { name: 'Durenese Consulate Pass', kind: 'special', glyph: 'id-card', about: 'A lacquered wooden pass, the consulate’s emblem and silver numerals on it: it may open the Imperial Palace’s gate.' },
  kengasRing: { name: 'Kenga’s Ring', kind: 'special', glyph: 'globe-ring', about: 'A gold signet ring that wards off a little evil: whenever the Eye of Agarash drains you, draw a number; on 6-9 the drain is 1 ENDURANCE less (give it back yourself).' },
  wardstone: { name: 'Wardstone', kind: 'special', glyph: 'gem-pendant', about: 'A small scarlet gem on a gold chain, made by the Elder Magi to weaken the undead: their COMBAT SKILL is 3 less in a fight, which the page counts as +3 to yours.' },
  ansengsKirusami: { name: 'Anseng’s Kirusami', kind: 'weapon', weapon: ['spear'], cs: 1, undead: true, glyph: 'halberd', about: 'Your fallen guide’s polearm, a Special Item carried among your Weapons: +1 COMBAT SKILL, and it doubles what the undead lose. The first fight you use it in costs you 3 ENDURANCE in its first round (by hand).' },
  aletherBerries29: { name: 'Alether Berries', kind: 'special', glyph: 'elderberry', boost: 2, free: true, about: 'One dose, kept in a jacket pocket: swallowed before a fight, +2 COMBAT SKILL for that fight. Takes no room.' },
  tazheng: { name: 'Tazheng', kind: 'backpack', glyph: 'corked-tube', about: 'A strong anti-venom.' },
  karmo: { name: 'Karmo', kind: 'backpack', glyph: 'potion-ball', about: 'Taken before a fight, it doubles your ENDURANCE for that fight; afterwards draw a number and lose that many ENDURANCE (0 is none). Both by hand.' },
  malavan: { name: 'Malavan', kind: 'backpack', glyph: 'fizzing-flask', about: 'For one fight, Mindblast, Psi-surge or Kai-surge adds 2 more COMBAT SKILL (by hand).' },
  sabitoTincture: { name: 'Tincture of Sabito Root', kind: 'backpack', glyph: 'test-tubes', about: 'Swallowed, it lets you take air from water through your skin for a while.' },
  laumwortPotion: { name: 'Potion of Laumwort', kind: 'backpack', glyph: 'health-potion', heal: 2, about: 'Restores 2 ENDURANCE, swallowed at any time.' },
  candles29: { name: '4 Candles', kind: 'backpack', glyph: 'candles' },
  manacles29: { name: 'Manacles', kind: 'backpack', glyph: 'manacles', about: 'With their two keys.' },
  whetstone29: { name: 'Whetstone', kind: 'backpack', glyph: 'rock' },
  compass29: { name: 'Compass', kind: 'backpack', glyph: 'compass' },
  mortar29: { name: 'Mortar & Pestle', kind: 'backpack', glyph: 'mortar' },
  chisel29: { name: 'Chisel', kind: 'backpack', glyph: 'chisel' },
  hammer29: { name: 'Hammer', kind: 'backpack', glyph: 'claw-hammer' },
  telescope29: { name: 'Small Telescope', kind: 'backpack', glyph: 'telescope' },
  blanket29: { name: 'Small Blanket', kind: 'backpack', glyph: 'blanket' },
  crowbar29: { name: 'Crowbar', kind: 'backpack', glyph: 'crowbar' },
  ironPot29: { name: 'Iron Pot', kind: 'backpack', glyph: 'cooking-pot' },
  spyglass29: { name: 'Spyglass', kind: 'backpack', glyph: 'spyglass' },
  // the Imperial Armoury's weapons forged for the Guard's officers (344)
  bow29: { name: 'Bow (+1 CS)', kind: 'weapon', weapon: ['bow'], ranged: true, glyph: 'pocket-bow', about: 'An Imperial Guard officer’s bow. The armoury gives it +1 COMBAT SKILL, which no shot or fight here asks for.' },
  dagger29: { name: 'Dagger (+1 CS)', kind: 'weapon', weapon: ['dagger'], cs: 1, glyph: 'plain-dagger' },
  shortSword29: { name: 'Short Sword (+1 CS)', kind: 'weapon', weapon: ['shortSword'], cs: 1, glyph: 'gladius' },
  broadsword29: { name: 'Broadsword (+1 CS)', kind: 'weapon', weapon: ['broadsword'], cs: 1, glyph: 'broadsword' },
  axe29: { name: 'Axe (+2 CS)', kind: 'weapon', weapon: ['axe'], cs: 2, glyph: 'battle-axe' },
  mace29: { name: 'Mace (+2 CS)', kind: 'weapon', weapon: ['mace'], cs: 2, glyph: 'flanged-mace' },
  warhammer29: { name: 'Warhammer (+2 CS)', kind: 'weapon', weapon: ['warhammer'], cs: 2, glyph: 'warhammer' },
};

// flags a later section tests (core.js, LW.MARKS)
export const MARKS = { ferryHouseInn29: { name: 'having visited the Ferry House Inn at Valus', flag: true } };

const bowArrow = { any: [{ weapon: ['bow'], arrows: 1, label: 'a Bow and an Arrow' }] };
const has = (item) => ({ item });
const hasNot = (item) => ({ item, not: true });
// the way for who does not meet `cond`, which the importer leaves open to all
const lacks = (cond, label) => ({ any: [{ not: cond, label }] });
const arrow = { take: [{ arrows: 1 }] };
const ks = { disc: 'kaiScreen' };
// the Eye of Agarash drains n, or 1 with Kai-screen
const eyeDrain = (n) => [{ unless: ks, ep: -n }, { if: ks, ep: -1 }];
const eye = (n) => ({ when: eyeDrain(n) });
const kai = (...vs) => ({ kaiWeapon: vs });
// the undead: the Wardstone takes 3 off their COMBAT SKILL
const wardstone = { if: { item: 'wardstone' }, csMod: 3, note: 'Wardstone' };
const undead = (...vs) => ({ undead: true, kaiWeapon: ['undead', ...vs], rounds: [wardstone] });
// Xaol: undead, a sorcerer's work, his staff a serpent (the text names Spawnsmite and Valiance), at night
const xaol = { fight: { ...undead('magic', 'reptile', 'night') } };
// the ghouls in Kenga's garden: Quang and the Watchers fight beside him (+6); the Eye drains him after (at 227)
const ghouls = (firstRounds) => ({ fight: { undead: true, kaiWeapon: ['undead', 'day'], csMod: 6, csNote: 'Quang and the Watchers beside you',
  rounds: [wardstone, ...(firstRounds ? [{ upTo: firstRounds, heroLoss: 0, note: 'They are still getting up' }] : [])] } });
// a fight of the mind with no touch: no weapon, Kai Weapon or Grand Weaponmastery counts
const psychic = (more) => ({ with: 'none', ...more });
// the Skarad on the wall: +3 and no loss in the first round, before it clears the parapet
const wall = { fight: { kaiWeapon: ['night'], rounds: [{ upTo: 1, csMod: 3, heroLoss: 0, note: 'It has not cleared the wall' }] } };
// Mooldor surprised behind the wheelhouse: no loss in the first round
const mooldor = { fight: { kaiWeapon: ['night'], rounds: [{ upTo: 1, heroLoss: 0, note: 'The speed and surprise of your attack' }] } };
// one pass at a gallop
const onePass = (win, more, less, even) => ({ fight: { kaiWeapon: ['day'], to: win, stop: { after: 1, by: { hero: more, foe: less, ...(even ? { even } : {}) } } } });
// the scouts in the barn doorway: the frightened horse costs 4 (the importer's csMod), before noon
const barn = { fight: kai('day') };
// the ways on from a rank gate whose text names two ranks: the lower one only, the higher, or neither
const between = (lo, hi, label) => ({ any: [{ rank: lo, not: { rank: hi }, label }] });
// a Random Number from 1 to 10 (0 as 10; the rows are for the number counted) picks the Backpack Item at that place; an empty place, the first
const slot = { zeroTen: true, rolls: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ range: [n, n], take: [{ at: [n], min: n, else: [{ at: [1] }] }] })) };
// the nightmares: a number (0 as 10) lost, 2 fewer with Kai-screen
const nightmare = { rolls: [...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ range: [n, n], if: ks, ep: -Math.max(0, (n || 10) - 2) })), { range: [0, 9], ep: 'drawn' }] };
// the Claw of Naar's lightning: Grand Huntmastery takes 2 off the number
const gh = { disc: 'grandHuntmastery' };
const lightning = { rolls: [{ range: [0, 5], if: gh, ep: -3 }, { range: [6, 8], if: gh, ep: -5 }, { range: [9, 9], if: gh, ep: -7 },
  { range: [0, 3], ep: -3 }, { range: [4, 6], ep: -5 }, { range: [7, 8], ep: -7 }, { range: [9, 9], dead: true }] };
// six or more things in the Backpack, Meals counted
const sixInPack = { any: [0, 1, 2, 3, 4, 5, 6].map((m) => ({ packItems: 6 - m, meals: m })) };
// Chai's prices: so many Ren, or a Gold Crown for every 10
const ren = (n) => ({ cost: n, coin: 'ren', alt: n / 10 });
const ware = (item, n, more) => ({ item, ...ren(n), ...more });
const weaponShop = { loot: [ware('axe', 80), ware('bow', 200), { arrows: 1, ...ren(10) }, ware('dagger', 50), ware('sword', 100), ware('mace', 100)] };
const rakhi = { rnt: null, loot: [ware('potion', 50, { max: 1 }), ware('tazheng', 60, { max: 1 }), ware('sabitoTincture', 80, { max: 1 }), ware('karmo', 120, { max: 1 })] };
// a trader who takes any Backpack Item at one price: this book's and the core's, and those a hero may carry from Books 21-28
const PACK = ['meal', 'potion', 'alether', 'lantern', 'rope', 'tinderbox', 'flute', 'lute', 'oxydine',
  ...Object.keys(ITEMS).filter((id) => ITEMS[id].kind === 'backpack'),
  'cowana', 'mustow', 'sebaris', 'blanket21', 'hourglass21', 'spyglass21', 'scentedOil21', 'candles21', 'slippers21', 'copperCup21', 'lyre', 'chalk21',
  'nhangDoll', 'liera', 'scava', 'hammer22', 'silverMirror22', 'blanket22', 'steelFlask22', 'pewterGoblet22', 'whip22', 'spyglass22', 'quillPen22', 'inkPot22',
  'fishHooks22', 'riceWine22', 'soap22', 'jewelledKnife', 'silverSignetRing', 'ivoryComb', 'riceWine23', 'blanket23', 'goldenHuntingHorn', 'jewelledTankard',
  'sadanzosSeal', 'kaiClothes', 'tekaroChalice', 'graveweed24', 'mokradon', 'volzoc', 'ghilev', 'smallShovel24', 'hammer24', 'pliers24', 'pincers24', 'spike24',
  'plane24', 'saw24', 'bowl24', 'mirror24', 'pitcher24', 'phosphorBomb', 'ironKey25', 'copperKey25', 'kraanPipe', 'dargorseBuds', 'decanter25', 'finglas',
  'obhanthor', 'venell', 'tortwich', 'satchwort', 'leatherTunic25', 'blanket25', 'boneDice25', 'candlestick25', 'pewterGoblet25', 'diningFork25',
  'bottleOfWine25', 'bagOfHolding', 'jugOfVinegar', 'candle26', 'borBrew', 'copperKey26', 'shovel26', 'pick26', 'ashexa', 'poghlam', 'redKey27', 'klorva',
  'omaldro', 'mirror27', 'comb27', 'soap27', 'sabitoRoot', 'anduiFlask', 'ashexaConcentrate', 'riceWine28'];
const buys = (price) => Object.fromEntries(PACK.map((id) => [id, price]));
const POTIONS = ['potion', 'alether', 'malavan', 'oxydine', 'tazheng', 'sabitoTincture', 'laumwortPotion', 'decanter25', 'finglas', 'mokradon', 'volzoc',
  'mustow', 'sebaris', 'liera', 'ashexaConcentrate'];
const toll = { 156: { gold: 2, spend: true } };

export const SECTIONS = {
  1: { give: [{ item: 'trackerGem' }], need: { 166: { disc: 'elementalism', rank: 9 }, 272: lacks({ disc: 'elementalism', rank: 9 }, 'not Elementalism at Kai Grand Guardian') } },
  2: { ep: -1, ...xaol },
  3: { need: { 48: lacks({ disc: 'magiMagic', rank: 13 }, 'not Magi-magic at Grand Thane') } },
  4: { need: { 38: { any: [{ meals: 1 }] } } },
  5: { settle: { boxes29: -1 } },
  10: { take: [{ meals: 1 }] },
  11: { ep: -2 },
  12: { settle: { apples29: 1 } },
  13: { loot: [ware('candles29', 20), ware('lantern', 20), ware('manacles29', 30), ware('whetstone29', 30), ware('rope', 30), ware('potion', 40), ware('compass29', 50)],
    sell: buys(1) },
  15: { give: [{ item: 'samorQueen' }] },
  16: { need: { 279: lacks({ disc: 'telegnosis', rank: 10 }, 'not Telegnosis at Sun Knight') } },
  18: { bowShot: { 219: [7, 99], 235: [-99, 6] }, grandBow: 3 },
  20: eye(3),
  22: { when: [{ unless: ks, ep: -1 }] },
  23: barn,
  24: { when: [{ unless: { disc: 'grandNexus' }, ep: -2 }] },
  25: { need: { 51: between(12, 13, 'Sun Thane, not Grand Thane'), 2: lacks({ rank: 12 }, 'below Sun Thane') } },
  28: ghouls(1),
  29: { ep: -5 },
  32: { take: [{ at: [2, 3] }] },
  33: { take: [{ gold: 10 }] },
  35: { ep: -4, need: { 84: { item: 'tazheng', spend: true }, 253: hasNot('tazheng') } },
  36: { give: [{ item: 'durenesePass' }] },
  37: nightmare,
  38: { take: [{ meals: 1 }], ...rakhi },
  39: { need: toll },
  41: { settle: { ages29: 2 } },
  42: eye(4),
  43: { loot: [ware('potion', 40), ware('alether', 50), ware('malavan', 60), ware('sabitoTincture', 100)] },
  45: { loot: [ware('mortar29', 20), ware('lantern', 20), ware('chisel29', 20), ware('hammer29', 30), ware('rope', 30), ware('potion', 40), ware('telescope29', 60)],
    sell: buys(1) },
  46: { ep: -3 },
  48: onePass('141', '32', '141'),
  51: xaol,
  53: { ep: -3 },
  54: { ep: -2, fight: { undead: true, kaiWeapon: ['undead'], rounds: [wardstone, { upTo: 1, foeLoss: 0, heroEach: 1, note: 'Slammed to the floor: getting up' }] } },
  // "Unless you have a Meal": no foraging from the saddle
  55: { meal: true, noHunt: true },
  56: { need: { 115: bowArrow } },
  57: slot,
  60: { fight: { kaiWeapon: ['night'], rounds: [{ heroEach: 1, note: 'Zukgudrak draws on the Eye' }] } },
  61: { ep: 'full' },
  62: { stake: { key: 'apples29' } },
  66: { fight: { kaiWeapon: ['day'], won: { within: 3, to: '313', else: '49' } } },
  67: { ep: -1 },
  70: { ep: -5, fight: psychic({ noMind: true, rounds: [{ csMod: 8, note: 'Kai-surge, at no cost here' }] }) },
  71: weaponShop,
  72: { rnt: null, loot: [{ item: 'kengasRing' }] },
  73: { loot: [ware('blanket29', 10), { arrows: 1, ...ren(10) }, ware('lantern', 20), ware('rope', 30), ware('potion', 40), ware('compass29', 50)] },
  74: arrow,
  75: slot,
  76: { loot: [{ item: 'rope' }, { item: 'lantern' }] },
  79: { ep: -1, take: [{ item: 'trackerGem' }, { at: [3, 5] }] },
  81: nightmare,
  83: { take: [{ arrows: 2 }], ...wall },
  84: { need: { 333: bowArrow } },
  85: { need: { 102: lacks({ disc: 'kaiScreen', rank: 13 }, 'not Kai-screen at Grand Thane') } },
  86: eye(5),
  88: { ep: -2, rolls: [{ range: [0, 9], ep: 'drawn' }] },
  90: { need: { 102: lacks({ disc: 'kaiScreen', rank: 13 }, 'not Kai-screen at Grand Thane') } },
  91: { bowShot: { 134: [6, 99], 331: [-99, 5] }, grandBow: 3 },
  94: { need: { 190: { gold: 1, spend: true }, 57: { any: [{ not: { gold: 1 }, label: 'no money' }] } } },
  95: { sell: buys(2) },
  99: { need: { 189: bowArrow } },
  // Zashnor: immune to Mindblast; Kai-surge adds 4 for 1 a round; the Eye drains 1 a round; in round 7 the Zlanbeast's
  // swoop gives it 5 COMBAT SKILL and 5 ENDURANCE (both kept); a win in 6 rounds to 312, a longer one by way of 50
  100: { fight: { kaiWeapon: ['magic', 'reptile', 'night'], won: { within: 6, to: '312', else: '50' },
    rounds: [{ heroEach: 1, note: 'The Eye drains you' }, { if: { disc: 'kaiSurge' }, csMod: 4, heroEach: 1, note: 'Kai-surge, partly resisted' },
      { from: 7, upTo: 7, csMod: -5, foeEach: -5, note: 'The Zlanbeast swoops: Zashnor 5 more COMBAT SKILL, and 5 more ENDURANCE' }] } },
  101: { take: [{ at: [1], from: 'weapons' }], fight: psychic({ noMind: true, won: { within: 6, to: '294', else: '136' } }),
    todo: 'If the weapon you lost was your Bow, erase your Arrows too (not the Quiver)' },
  103: { need: { 211: bowArrow, 242: lacks({ disc: 'animalMastery', rank: 13 }, 'not Animal Mastery at Grand Thane') } },
  104: { need: { 83: bowArrow } },
  105: { loot: [ware('oxydine', 40), ware('potion', 50), ware('alether', 60), ware('malavan', 60)],
    sell: { ...Object.fromEntries(POTIONS.map((id) => [id, 2])), karmo: 20 },
    todo: 'Pau Ping tells you the way (180) only if you bought or sold a potion here' },
  109: mooldor,
  110: { need: { 229: { gold: 10 } } },
  114: { mark: 'ferryHouseInn29', stake: { key: 'boxes29', min: 1 },
    todo: 'With no Gold Crowns, Quang lends you 3 (30 Ren) to stake: add them before you set the stake' },
  115: arrow,
  116: { ep: -7, fight: psychic({ noMind: true, rounds: [{ csMod: 6, heroEach: 2, note: 'Psi-surge: +6 for 2 ENDURANCE a round' }] }) },
  117: nightmare,
  118: { fight: kai('day') },
  // Zukgudrak's power passes into the Kirusami: it triples what the undead lose now, and its first use costs 4
  119: { todo: 'Anseng’s Kirusami now triples what the undead lose (the page doubles it), and its first use costs 4 ENDURANCE, not 3: put both right yourself' },
  121: { fight: { kaiWeapon: ['day'], rounds: [{ psi: 0.375, note: 'Kai-surge adds only 3' }] } },
  123: { ep: -3, take: [{ item: 'trackerGem' }, { at: [1, 3, 5] }] },
  124: weaponShop,
  125: { give: [{ item: 'ansengsKirusami' }], todo: 'The first fight you use Anseng’s Kirusami in costs you 3 ENDURANCE in its first round: take them off yourself' },
  128: { take: [{ item: 'samorQueen' }], give: [{ item: 'wardstone' }] },
  129: { ep: -1 },
  130: { need: { 321: has('ansengsKirusami'), 75: hasNot('ansengsKirusami') } },
  // Anseng joins in from the second round
  131: { fight: { kaiWeapon: ['day'], csMod: 0, rounds: [{ from: 2, csMod: 5, note: 'Anseng fights beside you' }] } },
  132: { settle: { apples29: -1 } },
  134: eye(5),
  135: { ep: 'full' },
  136: eye(3),
  137: { need: { 157: lacks({ disc: 'animalMastery', rank: 12 }, 'not Animal Mastery at Sun Thane') } },
  139: { need: { 159: bowArrow } },
  140: { need: { 342: has('ansengsKirusami'), 60: hasNot('ansengsKirusami') } },
  144: { need: { 179: lacks({ disc: 'grandPathsmanship', rank: 12 }, 'not Grand Pathsmanship at Sun Thane') } },
  145: lightning,
  147: { settle: { boxes29: -1 } },
  150: { ...eye(4), fight: undead('night') },
  151: eye(6),
  153: { need: { 74: bowArrow } },
  155: { need: { 231: has('durenesePass'), 82: hasNot('durenesePass') } },
  157: onePass('267', '88', '142', '142'),
  158: mooldor,
  159: { bowShot: { 66: [-99, 5], 234: [6, 99] }, grandBow: 2, rntMod: [{ rank: 10, mastery: 'bow', plus: 2, label: 'Sun Knight' }] },
  160: { need: { 188: has('ansengsKirusami'), 89: hasNot('ansengsKirusami') } },
  161: wall,
  165: { need: { 91: bowArrow } },
  166: { need: { 123: lacks({ disc: 'kaiAlchemy', rank: 12 }, 'not Kai-alchemy at Sun Thane') } },
  171: { loot: [{ arrows: 1, ...ren(10) }, ware('lantern', 20), ware('rope', 30), ware('potion', 40)], sell: buys(2) },
  172: { take: [{ gold: 10 }] },
  174: ghouls(2),
  176: { loot: [{ item: 'potion', or: 'kenga' }, { item: 'tazheng', or: 'kenga' }, { item: 'sabitoTincture', or: 'kenga' }] },
  177: { need: { 328: bowArrow } },
  // Senara tea: 3, or 5 cooled by Grand Pathsmanship (52)
  179: { when: [{ came: ['52'], ep: 5 }, { came: ['144'], ep: 3 }], need: { 128: has('samorQueen'), 225: hasNot('samorQueen') } },
  181: { need: { 165: lacks({ any: [{ disc: 'elementalism' }, { disc: 'kaiAlchemy', rank: 10 }] }, 'neither') } },
  182: { need: { 333: bowArrow } },
  184: { ep: -2 },
  185: { rnt: null, loot: [ware('laumwortPotion', 20), ware('oxydine', 40), ware('potion', 50), ware('alether', 60), ware('malavan', 60), ware('karmo', 100)] },
  186: { ep: 8, loot: [{ item: 'potion' }] },
  187: { settle: { ages29: -1 } },
  188: { take: [{ item: 'ansengsKirusami' }] },
  189: { bowShot: { 121: [-99, 5], 198: [6, 99] } },
  191: { need: toll },
  192: { give: [{ item: 'eyeOfAgarash' }] },
  194: onePass('283', '315', '283'),
  195: { fight: kai('day') },
  196: { need: { 11: lacks({ disc: 'elementalism', rank: 9 }, 'not Elementalism at Kai Grand Guardian') } },
  199: { loot: [{ item: 'laumwortPotion' }, { item: 'laumwortPotion' }, { item: 'potion' }, { item: 'potion' }, { item: 'potion' }, { item: 'oxydine' },
    { item: 'alether' }, { item: 'malavan' }] },
  200: rakhi,
  206: { ep: -3 },
  207: ghouls(1),
  // the blacksmith's 2 Crowns, or a Backpack Item of his choosing when he cannot pay
  209: { when: [{ if: { gold: 2 }, take: [{ gold: 2 }] }, { unless: { gold: 2 }, take: [{ pick: ['backpack'], n: 1, label: 'Pay the blacksmith with a Backpack Item' }] }] },
  210: lightning,
  211: { bowShot: { 23: [6, 99], 307: [-99, 5] } },
  212: { need: { 231: has('durenesePass'), 82: hasNot('durenesePass') } },
  215: { need: toll },
  222: { ep: -5, fight: psychic() },
  // the way he came to the hill: by the eastern tree-line (108) or the western hills (284, after 239)
  220: { need: { 204: { came: ['108'] }, 332: { came: ['284'] } } },
  223: { ep: 3 },
  225: { need: { 241: { gold: 20, spend: true } } },
  226: { give: [{ item: 'aletherBerries29' }] },
  // the Eye's drain after each of the garden fights
  227: { when: [{ came: ['28', '174', '207', '304'], unless: ks, ep: -3 }, { came: ['28', '174', '207', '304'], if: ks, ep: -1 }] },
  230: { ep: -4, ...xaol },
  232: { take: [{ item: 'sabitoTincture' }, { pick: ['backpack'], n: 2 }] },
  234: { bowShot: { 131: [-99, 5], 243: [6, 99] }, grandBow: 2, rntMod: [{ rank: 8, mastery: 'bow', plus: 2, label: 'Kai Grand Defender' }] },
  235: eye(2),
  236: eye(5),
  240: { ep: 1 },
  241: { give: [{ item: 'wardstone' }] },
  242: barn,
  243: { need: { 102: lacks({ disc: 'kaiScreen', rank: 13 }, 'not Kai-screen at Grand Thane') } },
  245: { loot: [ware('crowbar29', 20), ware('lantern', 20), ware('ironPot29', 20), ware('hammer29', 30), ware('rope', 30), ware('potion', 40), ware('spyglass29', 50)],
    sell: buys(1) },
  250: { need: { 18: bowArrow } },
  252: { need: { 165: lacks({ any: [{ disc: 'elementalism' }, { disc: 'kaiAlchemy', rank: 10 }] }, 'neither') } },
  254: { need: { 200: { gold: 3, spend: true }, 339: { any: [{ not: { gold: 3 }, label: 'too few Gold Crowns' }] } } },
  256: { fight: { kaiWeapon: ['day'], rounds: [{ psi: 0.375, note: 'Kai-surge adds only 3' }] } },
  // the Kai Weapon knocked from his hand; stunned for two rounds
  257: { fight: { barred: ['special'], rounds: [{ upTo: 2, foeLoss: 0, note: 'Stunned by the fall' }] } },
  258: { loot: [ware('potion', 40, { max: 2 }), ware('alether', 50, { max: 1 })] },
  260: eye(4),
  261: { need: { 11: lacks({ disc: 'elementalism', rank: 9 }, 'not Elementalism at Kai Grand Guardian') } },
  262: { fight: undead('day') },
  263: { need: { 301: bowArrow } },
  264: { need: { 165: lacks({ any: [{ disc: 'elementalism' }, { disc: 'kaiAlchemy', rank: 10 }] }, 'neither') } },
  265: { fight: { kaiWeapon: ['day'], won: { within: 3, to: '313', else: '49' } } },
  268: barn,
  269: { need: { 67: between(12, 13, 'Sun Thane, not Grand Thane'), 348: lacks({ rank: 12 }, 'below Sun Thane') } },
  272: { ep: -2, need: { 123: lacks({ disc: 'kaiAlchemy', rank: 12 }, 'not Kai-alchemy at Sun Thane') } },
  275: { ep: -1 },
  277: { ep: -2 },
  280: { need: { 62: { any: [{ mark: 'ferryHouseInn29' }] }, 314: { any: [{ not: { mark: 'ferryHouseInn29' } }] } } },
  282: { ep: -1 },
  287: eye(5),
  288: { ep: 5, loot: [{ item: 'potion' }] },
  289: { need: { 231: has('durenesePass'), 82: hasNot('durenesePass') } },
  291: { stake: { key: 'ages29', min: 1 } },
  295: { need: { 163: lacks({ disc: 'deliverance', rank: 10 }, 'not Deliverance at Sun Knight') } },
  296: wall,
  297: { ep: 'full' },
  298: { need: { 222: lacks({ rank: 11 }, 'below Sun Lord') } },
  299: { loot: [{ meal: 1 }], ep: -2 },
  301: arrow,
  302: { need: { 237: lacks({ disc: 'grandHuntmastery', rank: 11 }, 'not Grand Huntmastery at Sun Lord') } },
  303: { need: { 215: { gold: 1, spend: true } } },
  304: { fight: { undead: true, kaiWeapon: ['undead', 'day'], rounds: [wardstone] } },
  305: { ep: 10 },
  306: { ep: -3 },
  307: barn,
  313: { need: { 102: lacks({ disc: 'kaiScreen', rank: 13 }, 'not Kai-screen at Grand Thane') } },
  314: { stake: { key: 'apples29' } },
  315: { take: [{ at: [1, 99], last: true }] },
  317: { need: { 154: { gold: 4 } } },
  319: { ep: 3, ...xaol },
  320: { settle: { boxes29: 1 } },
  322: { ep: 1 },
  323: { zeroTen: true, rolls: [...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ range: [n, n], if: sixInPack, ep: -(n + 2) })), { range: [1, 10], ep: 'drawn' }] },
  324: onePass('267', '88', '142', '142'),
  325: weaponShop,
  326: { need: { 214: { disc: 'grandPathsmanship', rank: 7 }, 30: lacks({ disc: 'grandPathsmanship', rank: 7 }, 'not Grand Pathsmanship at Kai Grand Sentinel') } },
  328: { take: [{ arrows: 2 }], ...wall },
  331: { ep: -3 },
  333: { bowShot: { 109: [-99, 4], 217: [5, 99] } },
  334: { ep: -1, need: { 232: has('sabitoTincture'), 323: lacks({ any: [{ disc: 'kaiAlchemy', rank: 12 }, { item: 'sabitoTincture' }] }, 'neither') } },
  336: { loot: [ware('potion', 60, { max: 3 })] },
  337: { ep: 1 },
  339: rakhi,
  340: eye(2),
  342: { fight: kai('night'), todo: 'In every round you take more than 3 ENDURANCE from Klüz, it loses 1 more, which the page does not add' },
  344: { loot: [{ item: 'bow29' }, { item: 'quiver' }, { arrows: 6 }, { item: 'dagger29' }, { item: 'shortSword29' }, { item: 'broadsword29' }, { item: 'axe29' },
    { item: 'mace29' }, { item: 'warhammer29' }],
    todo: 'The armoury’s Quiver holds 12 Arrows; the page’s holds 6' },
  345: { need: toll },
  347: { fight: kai('reptile', 'day') },
  348: { ep: -4 },
  350: { take: [{ item: 'eyeOfAgarash' }] },
};
