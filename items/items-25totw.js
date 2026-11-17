/* Book 25's items and the other bookkeeping its text asks of the player, read section by section and
   written down by hand from the script's draft (see items-01fftd.js for the fields, docs/reference/book-format.md
   for the later ones, and docs/reference/items.md for how). Notes on this book:
     - The Kai Weapon's higher bonus is marked where the text names the weapon: the Kraan (Raumas), the direflies
       (Kaistar, Raumas), the Skryza (Kaistar), Xaol's serpent rod and the Urgaroh (Spawnsmite, Valiance), the
       Fydakzh (Firefall), the skeleton guards (Alema), the Xaghash (Spawnsmite), Xaol's zombie (Alema, Valiance).
     - The zombie fights (140, 172, 187, 222) last three rounds; the Platinum Amulet takes 5 off what they cost
       in all, which the page cannot apply: by hand.
     - Rimoah's Platinum Amulet is not Lone Wolf's (Book 16's), nor is Chlanzor's Black Amulet Book 16's.
     - The Kai Weapon lost in Xaol's hall (49) is kept aside and given back at 341; 153 asks whether he has it.
     - 141 and 292: the two Backpack Items lost are taken by their places with the Dargorse Buds still listed.
     - Obhanthor and Venell are eaten with a Meal: the page does not cross the Meal off; the player does.
     - Bow gates want an Arrow where one is loosed; the Arrows loosed (17, 98, 99, 207, 248, 268, 277) are taken there.
     - 185 and 296 cost a Discipline for the rest of the book: by hand.
   Item names are the book's own labels for them; everything else is in our words. */
export const ITEMS = {
  platinumAmulet25: { name: 'Platinum Amulet', kind: 'special', glyph: 'medal', free: true, about: 'Lord Rimoah’s platinum sigil on a braided cord, worn at the neck: Old Kingdom magic that shields the mind. Carried beyond the limit of Special Items.' },
  wolfBrooch: { name: 'Wolf Brooch', kind: 'special', glyph: 'wolf-head', about: 'Lone Wolf’s gold-plated cloak brooch, left behind as a sign for his rescuers.' },
  blackAmulet25: { name: 'Black Amulet', kind: 'special', glyph: 'rune-stone', about: 'An icy black amulet bearing Darklord Chlanzor’s spider and sun, kept in a tunic pocket.' },
  ironKey25: { name: 'Iron Key', kind: 'backpack', glyph: 'key' },
  copperKey25: { name: 'Copper Key', kind: 'backpack', glyph: 'key' },
  kraanPipe: { name: 'Kraan Pipe', kind: 'backpack', glyph: 'whistle', about: 'A crude tin whistle for calling and commanding a Kraan.' },
  dargorseBuds: { name: 'Dargorse Buds', kind: 'backpack', glyph: 'berries-bowl', about: 'One dose of a briar’s purple buds: deadly to swallow, and their juice burns like fire.' },
  decanter25: { name: 'Decanter', kind: 'backpack', glyph: 'brandy-bottle', heal: 4, doses: 2, about: 'Stale Laumspur tincture, two doses: each restores 4 ENDURANCE, swallowed after a fight.' },
  finglas: { name: 'Potion of Finglas', kind: 'backpack', glyph: 'health-potion', heal: 7, about: 'A rare healing potion: it restores 7 ENDURANCE.' },
  obhanthor: { name: 'Obhanthor', kind: 'backpack', glyph: 'mortar', heal: 5, doses: 2, about: 'A healing spice, two doses: each restores 5 ENDURANCE eaten with a Meal. Cross the Meal off yourself (none with Grand Huntmastery where it finds food).' },
  venell: { name: 'Venell', kind: 'backpack', glyph: 'powder-bag', heal: 5, doses: 2, about: 'A healing powder, two doses: each restores 5 ENDURANCE swallowed with a Meal. Cross the Meal off yourself (none with Grand Huntmastery where it finds food).' },
  tortwich: { name: 'Tortwich', kind: 'backpack', glyph: 'crystal-growth', heal: 3, doses: 2, about: 'A crystalline salt, two doses: each restores 3 ENDURANCE taken after a fight.' },
  satchwort: { name: 'Satchwort', kind: 'backpack', glyph: 'herbs-bundle', heal: 3, doses: 2, about: 'A healing herb, two doses: each restores 3 ENDURANCE taken after a fight.' },
  leatherTunic25: { name: 'Leather Tunic', kind: 'backpack', glyph: 'leather-vest' },
  blanket25: { name: 'Blanket', kind: 'backpack', glyph: 'blanket', about: 'Takes the room of two Backpack Items; the page counts one.' },
  boneDice25: { name: 'Bone Dice', kind: 'backpack', glyph: 'rolling-dices' },
  candlestick25: { name: 'Candlestick', kind: 'backpack', glyph: 'candle-holder' },
  pewterGoblet25: { name: 'Pewter Goblet', kind: 'backpack', glyph: 'beer-stein' },
  diningFork25: { name: 'Dining Fork', kind: 'backpack', glyph: 'fork-knife-spoon' },
  bottleOfWine25: { name: 'Bottle of Wine', kind: 'backpack', glyph: 'wine-bottle' },
};

const bowArrow = { any: [{ weapon: ['bow'], arrows: 1, label: 'a Bow and an Arrow' }] };
const bowOnly = { any: [{ weapon: ['bow'], label: 'a Bow' }] };
const has = (item) => ({ item });
const hasNot = (item) => ({ item, not: true });
const arrow = { take: [{ arrows: 1 }] };
// a number drawn that is odd costs `odd` ENDURANCE, even `even`
const oddEven = (odd, even) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ range: [n, n], ep: n % 2 ? odd : even }));
const KAI = ['spawnsmite', 'alema', 'magnara', 'sunstrike', 'kaistar', 'valiance', 'ulnarias', 'raumas', 'illuminatus', 'firefall'];
// the Grand Weaponmastery bonus with the kind of Kai Weapon he has (346)
const kaiKind = (kind) => ({ item: KAI.filter((id) => ({ spawnsmite: 'axe', alema: 'axe', magnara: 'axe', raumas: 'broadsword', illuminatus: 'broadsword', firefall: 'broadsword' }[id] || 'sword') === kind), mastery: kind });
// the lock picked with Nexus (57, 108) and the wall climbed again (144, 329)
const pick = [{ disc: 'grandNexus', plus: 3 }, { item: ['dagger', 'spike24'], plus: 1, label: 'A Spike or a Dagger' }];
const climb = [{ disc: 'grandHuntmastery', plus: 2 }, { item: 'rope', plus: 1 }];
const kraan = { fight: { kaiWeapon: ['winged'] } }, skryza = ['night'];
const zombie = { fight: { kaiWeapon: ['undead', 'magic'], stop: { after: 3 } },
  todo: 'Wearing the Platinum Amulet, this fight costs you 5 ENDURANCE less in all: restore up to 5 of what it cost you when it ends' };
const watchtower = { loot: [{ item: 'ironKey25' }, { item: 'sword' }, { item: 'spear' }, { meal: 1 }, { gold: 2 }, { arrows: 2 }] };
const hallway = { loot: [{ item: 'lantern' }, { item: 'boneDice25' }, { item: 'spear' }, { item: 'spear' }] };
const decanter = { loot: [{ item: 'decanter25' }] };
const shot = { 276: [-99, 4], 158: [5, 7], 317: [8, 99] };
const forfeit = 'Choose one Grand Master Discipline you may not use for the rest of this adventure';

export const SECTIONS = {
  1: { give: [{ item: 'platinumAmulet25' }] },
  7: { ep: -2 },
  10: { ep: -2 },
  12: { loot: Array(5).fill({ item: 'gnallia12' }) },
  13: { ep: -3 },
  14: { loot: [{ item: 'ironKey25' }] },
  17: { ...arrow, ...kraan },
  23: { ep: -5 },
  26: { ep: -2 },
  29: { need: { 133: has('rope') } },
  30: { loot: [{ item: 'quiver' }, { item: 'rope' }, { arrows: 3 }, { item: 'bow' }, { item: 'sword' }, { item: 'axe' }, { item: 'spear' }, { item: 'leatherTunic25' }, { item: 'blanket25' }] },
  31: kraan,
  36: { ep: -1 },
  37: { ep: -1 },
  38: { ep: -2 },
  40: { ep: -15, take: [{ item: 'blackAmulet25' }] },
  42: { need: { 337: bowOnly } },
  45: { need: { 99: bowArrow } },
  49: { take: [{ item: KAI, stash: 'kaiWeapon25' }] },
  52: { ep: -3 },
  53: decanter,
  54: { ep: -2 },
  55: { need: { 273: has('ironKey25'), 176: has('copperKey25') } },
  57: { rntMod: pick, ranges: { 322: [-99, 4], 27: [5, 99] } },
  60: { give: [{ item: 'wolfBrooch' }] },
  64: kraan,
  66: hallway,
  68: { fight: { kaiWeapon: ['winged', 'night'] } },
  70: { fight: { kaiWeapon: ['reptile', 'magic'] } },
  71: { need: { 277: bowArrow } },
  79: { loot: [{ item: 'obhanthor' }] },
  80: { ep: -2 },
  84: { fight: { kaiWeapon: ['reptile', 'magic'] } },
  86: { ep: -2 },
  88: { ep: -5 },
  90: { fight: { kaiWeapon: ['fire'] } },
  97: { fight: { kaiWeapon: skryza } },
  98: arrow,
  99: arrow,
  101: watchtower,
  102: { ep: -1 },
  103: { ep: -1, take: [{ at: [1, 99], last: true }] },
  108: { rntMod: pick, ranges: { 82: [-99, 5], 8: [6, 99] } },
  109: { loot: [{ arrows: 3 }, { item: 'sword' }, { item: 'sword' }, { item: 'axe' }, { item: 'dagger' }, { item: 'rope' }, { item: 'tinderbox' }, { item: 'copperKey25' },
    { item: 'torch' }, { item: 'blackAmulet25' }] },
  112: { ep: -1 },
  116: decanter,
  119: kraan,
  122: { loot: [{ item: 'blackAmulet25' }] },
  125: { need: { 338: has('copperKey25') } },
  128: { rolls: oddEven(-5, -3) },
  129: { noHunt: true },
  130: { loot: [{ item: 'tortwich' }] },
  135: { need: { 99: bowArrow } },
  137: { ep: -2 },
  138: { ep: -2 },
  140: zombie,
  141: { take: [{ at: [2, 3] }, { item: 'dargorseBuds' }] },
  144: { rntMod: climb, ranges: { 249: [-99, 5], 94: [6, 99] } },
  150: { need: { 274: bowOnly } },
  151: { rolls: oddEven(-3, -5) },
  153: { need: { 225: has(KAI), 341: hasNot(KAI) } },
  155: { ep: -3 },
  156: { ep: -1 },
  159: { ep: -1, need: { 133: has('rope') } },
  161: { bowShot: shot },
  162: { need: { 85: has('ironKey25') } },
  163: { loot: [{ item: 'obhanthor' }, { item: 'satchwort' }] },
  164: { ep: -1 },
  167: { need: { 272: bowArrow } },
  168: { need: { 17: bowArrow } },
  171: { ep: -1 },
  172: zombie,
  179: { ep: -2 },
  181: { take: [{ pick: ['backpack'], n: 1 }] },
  183: { fight: { kaiWeapon: ['undead'] } },
  185: { todo: forfeit },
  187: zombie,
  190: { fight: { kaiWeapon: skryza } },
  191: { ep: -3 },
  194: { ep: -1 },
  198: { bowShot: shot },
  200: { need: { 230: has('dargorseBuds'), 41: hasNot('dargorseBuds') } },
  201: { need: { 161: bowArrow } },
  202: { loot: [{ item: 'dargorseBuds' }] },
  204: { ep: -3 },
  207: { ...arrow, fight: { kaiWeapon: skryza } },
  209: { loot: [{ item: 'finglas' }] },
  211: { need: { 268: bowArrow } },
  212: { ep: -2, take: [{ item: 'blackAmulet25' }] },
  213: { take: [{ item: 'kraanPipe' }], ...kraan },
  220: { need: { 198: bowArrow } },
  222: zombie,
  224: { need: { 207: bowArrow } },
  234: { loot: [{ item: 'venell' }, { item: 'tortwich' }] },
  237: { fight: { won: { within: 3, to: '293', else: '184' } } },
  243: { need: { 156: has('blackAmulet25'), 222: hasNot('blackAmulet25') } },
  246: { loot: [{ item: 'kraanPipe' }] },
  248: arrow,
  250: { fight: { kaiWeapon: ['reptile'] } },
  251: { ep: -2, noHunt: true },
  254: { ep: -1 },
  258: { ep: -2 },
  260: { need: { 248: bowArrow } },
  262: { loot: [{ meal: 1 }, { meal: 1 }] },
  265: { fight: { kaiWeapon: skryza, rounds: [{ upTo: 1, foeLoss: 0, heroLoss: 2, note: 'Caught in the web' }] } },
  268: arrow,
  272: { bowShot: { 92: [-99, 5], 280: [6, 99] } },
  273: { take: [{ item: 'ironKey25' }] },
  275: { ep: -5 },
  276: { need: { 98: { any: [{ arrows: 1, label: 'another Arrow' }] } } },
  277: { ...arrow, ...kraan },
  279: { fight: { kaiWeapon: skryza } },
  283: { ep: -1 },
  285: { ep: -2 },
  288: { ep: -3 },
  289: { ep: -2, take: [{ item: 'blackAmulet25' }] },
  292: { take: [{ at: [2, 3] }, { item: 'dargorseBuds' }] },
  294: { ep: -1 },
  296: { ep: -3, todo: forfeit },
  301: { ep: -4 },
  302: { loot: [{ item: 'copperKey25' }] },
  305: { need: { 93: has('ironKey25') } },
  309: { ep: -3 },
  310: { ep: -2 },
  311: kraan,
  312: { ep: -3 },
  314: { ep: -4 },
  316: { ep: -2 },
  319: { need: { 207: bowArrow } },
  324: { fight: { kaiWeapon: skryza } },
  328: { ep: -2 },
  329: { rntMod: climb, ranges: { 249: [-99, 4], 94: [5, 99] } },
  330: watchtower,
  333: { loot: [{ meal: 1 }, { meal: 1 }, { arrows: 3 }, { item: 'sword' }, { item: 'sword' }, { item: 'axe' }, { item: 'dagger' }, { item: 'candlestick25' },
    { item: 'pewterGoblet25' }, { item: 'diningFork25' }, { item: 'bottleOfWine25' }, { item: 'torch' }] },
  339: hallway,
  340: { noHunt: true },
  341: { back: ['kaiWeapon25'] },
  344: { ep: -2 },
  345: { need: { 139: has('kraanPipe'), 71: hasNot('kraanPipe') } },
  346: {
    rntMod: [{ disc: 'grandHuntmastery', plus: 3 }, { plus: 1, label: 'Grand Weaponmastery with your Kai Weapon’s kind', any: [kaiKind('axe'), kaiKind('sword'), kaiKind('broadsword')] }],
  },
  349: { ep: -2 },
};
