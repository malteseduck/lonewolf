/* Book 26's items and the other bookkeeping its text asks of the player, read section by section and
   written down by hand from the script's draft (see items-01fftd.js for the fields, docs/reference/book-format.md
   for the later ones, and docs/reference/items.md for how). Notes on this book:
     - The Kai Weapon's higher bonus: from 318 on he is underground (footnote 8), and every fight comes after it,
       so every fight is marked `underground` (Illuminatus). Besides: the wasps winged (Raumas, 33), the rock
       golem and the tomb's lid stone (Magnara, 50, 282, 340, 299), as the text names them.
     - The tomb's lid (27, 299) is fought as an obstacle with no attack of the mind, as the text says.
     - The Sun-crystal (1), the Bronze Disc (139) and the Andarin Bloodstone (323) are this book's own, not Book 18's
       crystal or Book 19's disc. The Disc and the Bloodstone take no Special Item place; the Bloodstone goes back at 350.
     - The Phosphor Bomb is Book 24's item (a Backpack Item carried in opens 250's gate too).
     - Ashexa (206, 77) heals only with Laumspur, or alone once 77 is reached: by hand either way.
     - The Bag of Holding holds five more Backpack Items; the page still stops at ten.
     - 25's Bow let fall is the player's to strike off (footnote 7).
     - Bow gates want an Arrow; the Arrows loosed (19, 102, 211, 256, 304; two at 146) are taken there. 164 and
       259 are bow shots. 337's Arrow, held as a taper, is not said to be lost.
     - 235 loses the last two Backpack Items (two takes of the last one), a Weapon of his choice and every Arrow.
   Item names are the book's own labels for them; everything else is in our words. */
export const ITEMS = {
  sunCrystal26: { name: 'Sun-crystal', kind: 'special', glyph: 'crystal-shine', about: 'Lord Rimoah’s warm, many-faceted crystal, kept in a tunic pocket: its touch destroys Shom’zaa.' },
  andarinBloodstone: { name: 'Andarin Bloodstone', kind: 'special', glyph: 'gem-pendant', free: true, about: 'King Ryvin’s split amulet, worn on a chain: its crimson and amber halves glow brighter nearer his sons. Takes no Special Item place.' },
  bronzeDisc26: { name: 'Bronze Disc', kind: 'special', glyph: 'token', free: true, about: 'A dwarven disc stamped with three numerals, from a ransacked mine store. Takes no Special Item place.' },
  andarinWarhammer: { name: 'Andarin Warhammer', kind: 'special', glyph: 'warhammer', weapon: ['warhammer'], cs: 5, about: 'King Andarin’s golden warhammer, forged in magical fires: +5 COMBAT SKILL in any fight, in place of the Kai Weapon.' },
  sunderer: { name: 'Sunderer', kind: 'special', glyph: 'battle-axe', weapon: ['axe'], cs: 5, about: 'A magical dwarven battle-axe from the treasure vault: +5 COMBAT SKILL in any fight, in place of the Kai Weapon.' },
  korliniumVest: { name: 'Korlinium Chainmail Vest', kind: 'special', glyph: 'mail-shirt', fightCs: 2, about: 'Worn beneath the tunic: +2 COMBAT SKILL.' },
  bagOfHolding: { name: 'Drodarin Bag of Holding', kind: 'backpack', glyph: 'light-backpack', about: 'Holds five more Backpack Items while taking one place. The page still stops at ten: keep the rest in mind by hand.' },
  jugOfVinegar: { name: 'Jug of Vinegar', kind: 'backpack', glyph: 'jug' },
  candle26: { name: 'Candle', kind: 'backpack', glyph: 'candle-light' },
  borBrew: { name: 'Bottle of Bor Brew', kind: 'backpack', glyph: 'beer-bottle', about: 'A bottle of potent dwarven home-brewed ale.' },
  copperKey26: { name: 'Copper Key', kind: 'backpack', glyph: 'key' },
  shovel26: { name: 'Shovel', kind: 'backpack', glyph: 'spade' },
  pick26: { name: 'Pick', kind: 'backpack', glyph: 'war-pick', about: 'A miner’s pickaxe.' },
  ashexa: { name: 'Ashexa', kind: 'backpack', glyph: 'mushrooms', doses: 2, about: 'A rare scarlet-capped fungus, two doses, deadly alone. Swallowed with a dose of Laumspur, each restores 5 ENDURANCE besides the Laumspur’s; once you have neutralized it (77), 5 alone. Add the points by hand.' },
};

const bowArrow = { any: [{ weapon: ['bow'], arrows: 1, label: 'a Bow and an Arrow' }] };
// the burning Arrow: a Bow, an Arrow, Magi-magic and Kai Grand Guardian (the importer read the last two only)
const flameshaft = { any: [{ weapon: ['bow'], arrows: 1, disc: 'magiMagic', rank: 9, label: 'a Bow and an Arrow, Magi-magic and the rank of Kai Grand Guardian' }] };
// below a rank: a way for who has yet to reach it, which the importer leaves open to all (as Book 20's table)
const below = (rank, cond, label) => ({ any: [{ ...cond, not: { rank }, label }] });
const has = (item) => ({ item });
const hasNot = (item) => ({ item, not: true });
const arrow = { take: [{ arrows: 1 }] };
const instrument = ['flute', 'lute', 'lyre'];
// a number drawn that is odd costs `odd` ENDURANCE, even `even`
const oddEven = (odd, even) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ range: [n, n], ep: n % 2 ? odd : even }));
const KAI = ['spawnsmite', 'alema', 'magnara', 'sunstrike', 'kaistar', 'valiance', 'ulnarias', 'raumas', 'illuminatus', 'firefall'];
// the Grand Weaponmastery bonus with the kind of Kai Weapon he wields (192)
const kaiKind = (kind) => ({ item: KAI.filter((id) => ({ spawnsmite: 'axe', alema: 'axe', magnara: 'axe', raumas: 'broadsword', illuminatus: 'broadsword', firefall: 'broadsword' }[id] || 'sword') === kind), mastery: kind });
// every fight is underground (footnote 8); `more` adds the text's other properties and fields
const fight = (more = [], rest = {}) => ({ fight: { kaiWeapon: ['underground', ...more], ...rest } });
const won = (within, to, other) => fight([], { won: { within, to: String(to), else: String(other) } });
const lid = (more) => fight(more, { kind: 'obstacle', noMind: true });
const golem = fight(['stone']);
const ambush = fight([], { rounds: [{ upTo: 2, foeLoss: 0, note: 'Surprised: no loss to them' }] });
const ashexa = { loot: [{ item: 'ashexa' }] };
const warhammer = { loot: [{ item: 'andarinWarhammer' }] };
const roadside = { loot: [{ arrows: 1 }, { item: 'sword' }] };

export const SECTIONS = {
  1: { give: [{ item: 'sunCrystal26' }] },
  3: { ep: -4 },
  8: { ep: -3, ...fight() },
  19: arrow,
  22: { need: { 256: bowArrow } },
  24: { ep: -3, ...fight() },
  25: { ep: -3, ...won(3, 65, 189), todo: 'You let your Bow fall: whether it is lost is yours to decide (the book leaves it open). Strike it off by hand if so' },
  26: fight(),
  27: lid([]),
  31: { ep: -2, ...fight() },
  32: { need: { 259: flameshaft } },
  33: fight(['winged']),
  37: roadside,
  40: fight(),
  41: { take: [{ pick: ['backpack'], n: 1 }] },
  44: { rolls: [{ range: [0, 9], ep: 'drawn' }] },
  45: won(3, 65, 189),
  46: { ep: -3 },
  47: fight(),
  48: { rolls: oddEven(-2, -3) },
  49: { ep: -4 },
  50: golem,
  51: { need: { 23: has('tinderbox'), 243: hasNot('tinderbox') } },
  53: { need: { 21: has('bronzeDisc26'), 281: hasNot('bronzeDisc26') } },
  54: { ep: -2 },
  57: fight(),
  59: { ep: -4 },
  63: { ep: 3 },
  69: { ep: -3 },
  70: { ep: -3 },
  73: { loot: [{ meal: 2 }, { item: 'jugOfVinegar' }, { item: 'candle26' }, { item: 'potion' }, { item: 'potion' }] },
  74: { ep: -2 },
  77: { ...ashexa, todo: 'Your Ashexa now restores 5 ENDURANCE a dose without Laumspur: add the points by hand. Take it here only if you left it at 206' },
  80: { ep: -6 },
  84: { take: [{ item: 'phosphorBomb' }] },
  85: { ep: -1 },
  89: { ep: -4, ...fight() },
  91: { ep: -1, ...fight() },
  92: { ep: -3 },
  93: { ep: -3, ...fight() },
  94: { ep: -5 },
  95: { need: { 187: has('jugOfVinegar'), 26: hasNot('jugOfVinegar') } },
  97: { ep: -4 },
  98: { ep: -3 },
  102: arrow,
  103: { take: [{ pick: ['backpack'], n: 1 }] },
  107: { ep: -1 },
  108: fight(),
  109: fight(),
  110: warhammer,
  111: { ep: -3, ...won(3, 65, 189) },
  113: fight(),
  114: { ep: -2 },
  118: { need: { 299: has('magnara') } },
  119: won(3, 65, 189),
  120: { ep: -3 },
  122: { ep: -1 },
  125: { ep: -8 },
  127: won(4, 82, 236),
  128: fight(),
  136: fight(),
  139: { give: [{ item: 'bronzeDisc26' }], loot: [{ item: 'shovel26' }, { item: 'pick26' }] },
  143: fight(),
  144: { loot: [{ item: 'sword' }, { item: 'axe' }, { item: 'spear' }, { item: 'dagger' }, { meal: 2 }, { item: 'borBrew' }, { item: 'copperKey26' },
    { arrows: 3 }, { item: 'bow' }, { item: 'quiver' }] },
  146: { take: [{ arrows: 2 }], ...ambush },
  151: { ep: -4 },
  152: { take: [{ item: 'jugOfVinegar' }] },
  153: { need: { 309: below(9, { disc: 'assimilance' }, 'Assimilance below Kai Grand Guardian') } },
  154: { need: { 211: bowArrow } },
  156: fight(),
  158: { rolls: oddEven(-1, -2) },
  161: { need: { 102: bowArrow } },
  163: won(4, 82, 236),
  164: { bowShot: { 25: [-99, 7], 237: [8, 99] } },
  165: { take: [{ arrows: 2 }, { pick: ['backpack'], n: 2 }] },
  167: { loot: [{ item: 'sword' }, { item: 'axe' }, { item: 'axe' }, { item: 'dagger' }, { item: 'bow' }, { arrows: 3 }, { item: 'tinderbox' }] },
  171: { ep: -2 },
  172: { ep: -8 },
  179: fight(),
  180: { rntMod: [{ item: 'rope', plus: 1 }, { disc: 'grandHuntmastery', plus: 2 }], ranges: { 275: [-99, 3], 191: [4, 99] } },
  181: { ep: -3 },
  183: { ep: -2, ...fight() },
  186: { take: [{ at: [99], last: true }] },
  190: { ep: 5 },
  192: {
    rntMod: [{ plus: 3, label: 'Grand Weaponmastery with your Kai Weapon’s kind', any: [kaiKind('axe'), kaiKind('sword'), kaiKind('broadsword')] }],
    ranges: { 125: [-99, 5], 311: [6, 99] },
  },
  194: { need: { 295: { any: [{ disc: 'bardsmanship', rank: 10, label: 'Bardsmanship and the rank of Sun Knight' }] } } },
  196: { ep: -3, ...won(3, 65, 189) },
  199: { ep: -4 },
  206: { ...ashexa, need: { 221: below(8, {}, 'below Kai Grand Defender') } },
  208: won(3, 65, 189),
  211: arrow,
  212: { need: { 19: bowArrow } },
  215: ambush,
  217: { loot: [{ item: 'borBrew' }] },
  222: { need: { 146: bowArrow } },
  226: fight(),
  228: { need: { 164: flameshaft } },
  234: { ep: -4, ...fight() },
  235: { take: [{ at: [99], last: true }, { at: [99], last: true }, { weapons: 'one' }, { arrows: 'all' }] },
  236: { ep: -2 },
  238: { loot: [{ item: 'warhammer' }, { item: 'quarterstaff' }, { item: 'spear' }, { item: 'axe' }, { item: 'bow' }, { arrows: 6 }, { item: 'quiver' }] },
  239: { ep: -8 },
  243: { need: { 337: flameshaft } },
  244: fight(),
  250: { need: { 84: has('phosphorBomb') } },
  251: { need: { 164: flameshaft } },
  252: { ep: -3 },
  256: arrow,
  259: { bowShot: { 18: [7, 99], 119: [-99, 6] } },
  260: { need: { 21: has('bronzeDisc26'), 90: hasNot('bronzeDisc26') } },
  262: { rolls: oddEven(-4, -2) },
  273: { need: { 304: bowArrow } },
  275: { ep: -4 },
  282: golem,
  286: { ep: -5 },
  292: won(4, 82, 236),
  293: { ep: -4, ...won(3, 65, 189) },
  295: { need: { 145: has(instrument), 15: hasNot(instrument) } },
  296: { ep: -1 },
  298: { take: [{ item: 'jugOfVinegar' }], ...fight() },
  299: lid(['stone']),
  302: fight(),
  304: arrow,
  305: { ep: -4 },
  311: { ep: -2 },
  315: { ep: 5 },
  316: won(4, 255, 271),
  317: { ep: -3 },
  323: { give: [{ item: 'andarinBloodstone' }] },
  328: fight(),
  330: { loot: [{ item: 'korliniumVest' }, { item: 'bagOfHolding' }, { item: 'sunderer' }] },
  332: roadside,
  333: { ep: -3 },
  340: golem,
  341: warhammer,
  342: { ep: -3, ...won(3, 65, 189) },
  345: { loot: [{ item: 'phosphorBomb' }] },
  348: won(3, 65, 189),
  350: { take: [{ item: 'andarinBloodstone' }] },
};
