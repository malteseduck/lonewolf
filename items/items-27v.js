/* Book 27's items and the other bookkeeping its text asks of the player, read section by section and
   written down by hand from the script's draft (see items-01fftd.js for the fields, docs/reference/book-format.md
   for the later ones, and docs/reference/items.md for how). Notes on this book:
     - The Kai Weapon's higher bonus is marked where the text names the weapon: the Sligza in the river (Ulnarias:
       97, 315), the winged Bavazanur (Raumas: 126) and the sorcery-spawned Xanon leader (Valiance: 270).
     - The Claw of Naar and the Siyenese Compass are given at 103 or 228; the Claw is lost with three Backpack Items
       of the player's choice at 72 and recorded again at 246. Its scenes after that (35, 94, 344) are the story's.
     - The Claw struck (46, 122, 248, 323) notches the Kai Weapon: its bonus is 1 or 2 less for good, which the page
       cannot apply: by hand.
     - The robes are priced in Ren with their worth in Gold Crowns (2, 181, 258, 343): the way to pay is gated on the
       Crowns and spends them, the way for too few on lacking them. 45's and 83's lesser price (a Weapon, Crowns and a
       Backpack Item, what is lacking paid in things of like worth) is the player's (rules-books.md).
     - The bridge toll (159) is paid in Ren where he carries 20 (Book 23's coin), else 2 Gold Crowns. The Ren found
       at 80 and 311 is kept as Ren.
     - Bow gates want an Arrow; the Arrows loosed (6, 23, 173, 253, 312) are taken there. 54 is a bow shot.
     - 131 loses half his Arrows rounded up: by hand.
   Item names are the book's own labels for them; everything else is in our words. */
export const ITEMS = {
  poghlam: { name: 'Poghlam', kind: 'backpack', glyph: 'powder-bag', about: 'A pouch of powdered yellow petals, a Chai herbalist’s gift against evil.' },
  redKey27: { name: 'Red Key', kind: 'backpack', glyph: 'key', about: 'A rusty red key to the herbalist’s Crimson Tower in Zuda.' },
  goldTalisman: { name: 'Gold Talisman', kind: 'special', glyph: 'tiger-head', about: 'A gleaming talisman on a braided cord bearing Autarch Sejanoz’s tiger’s head, worn at the neck.' },
  tigerRing: { name: 'Tiger Ring', kind: 'special', glyph: 'ring', free: true, about: 'A fortune-teller’s signet ring, worn on the right index finger. Carried beyond the limit of Special Items.' },
  siyeneseCompass: { name: 'Siyenese Compass', kind: 'special', glyph: 'compass', about: 'Its needle follows the tracker-gem set in the Claw of Naar’s shaft.' },
  clawOfNaar: { name: 'Claw of Naar', kind: 'special', glyph: 'bird-claw', about: 'A mace-like artefact of ancient evil, its head a petrified vulture’s foot: to be kept from the Autarch and destroyed.' },
  klorva: { name: 'Klorva', kind: 'backpack', glyph: 'three-leaves', heal: 6, about: 'Leaves of a healing shrub stronger than Laumspur, one dose: it restores 6 ENDURANCE, swallowed after a wound.' },
  omaldro: { name: 'Omaldro', kind: 'backpack', glyph: 'elderberry', boost: 2, about: 'Stimulant berries, one dose: swallowed before a fight, +2 COMBAT SKILL for that fight.' },
  mirror27: { name: 'Mirror', kind: 'backpack', glyph: 'mirror-mirror' },
  comb27: { name: 'Comb', kind: 'backpack', glyph: 'comb' },
  soap27: { name: 'Bar of Soap', kind: 'backpack', glyph: 'soap' },
};

const bowArrow = { any: [{ weapon: ['bow'], arrows: 1, label: 'a Bow and an Arrow' }] };
const has = (item) => ({ item });
const hasNot = (item) => ({ item, not: true });
const arrow = { take: [{ arrows: 1 }] };
// the robes, priced in Gold Crowns' worth: paid on the way to buy, the other way for who has too few
const robes = (to, gold, short) => ({ need: { [to]: { gold, spend: true }, [short]: { any: [{ not: { gold } }] } } });
const poghlam = { take: [{ item: 'poghlam' }], ep: 4 };
const notched = (n) => `The Claw notches your Kai Weapon: its bonus is ${n} less for good, in this book and the next. The page still counts it whole: take ${n} off by hand in every fight you use it`;
const compass = { give: [{ item: 'siyeneseCompass' }, { item: 'clawOfNaar' }] };
const sligza = { fight: { kaiWeapon: ['water'] } };

export const SECTIONS = {
  2: robes(218, 15, 83),
  5: poghlam, // not reached: the same as 175
  6: arrow,
  9: { ep: -2, take: [{ backpack: 'items' }] },
  15: { need: { 316: { gold: 1, spend: true } } },
  23: arrow,
  25: { ep: -4 },
  26: { ep: -1 },
  31: { ep: -2 },
  32: { need: { 312: bowArrow } },
  37: { fight: { won: { within: 5, to: '256', else: '105' } } },
  39: { ep: -1 },
  42: { ep: -5 },
  45: { todo: 'Hand the old man 1 Weapon, 3 Gold Crowns and 1 Backpack Item; what you lack of these, pay in other things of the same worth' },
  46: { ep: -2, todo: notched(2) },
  48: { ep: -2, take: [{ backpack: 'items' }] },
  52: { take: [{ at: [2] }], ep: -2 },
  54: { bowShot: { 29: [5, 99], 326: [-99, 4] } },
  63: { rntMod: [{ disc: 'animalMastery', plus: 1 }, { ep: [20, 99], plus: 1 }, { ep: [-99, 10], plus: -1 }], ranges: { 160: [-99, 2], 31: [3, 7], 322: [8, 99] } },
  72: { take: [{ item: 'clawOfNaar' }, { pick: ['backpack'], n: 3 }] },
  76: { loot: [{ item: 'poghlam' }, { item: 'redKey27' }] },
  80: { loot: [{ item: 'dagger' }, { item: 'sword' }, { item: 'spear' }, { coin: 'ren', n: 50 }, { item: 'mirror27' }, { item: 'rope' }, { meal: 2 }, { item: 'comb27' }, { item: 'goldTalisman' }] },
  82: { ep: -1 },
  83: { todo: 'Hand the trader 1 Weapon, 4 Gold Crowns and 1 Backpack Item; what you lack of these, pay in other things of the same worth' },
  86: { need: { 166: has('redKey27'), 226: hasNot('redKey27') } },
  88: { ep: -3 },
  93: { ep: -1 },
  97: sligza,
  99: { ep: -1 },
  101: { ep: -1 },
  102: { ep: -1 },
  103: compass,
  106: { ep: -2, need: { 325: has('magnara'), 154: hasNot('magnara') } },
  117: { need: { 175: has('poghlam'), 285: hasNot('poghlam') } },
  120: { give: [{ item: 'tigerRing' }] },
  122: { ep: -4, todo: notched(1) },
  126: { fight: { kaiWeapon: ['winged'] } },
  130: { need: { 70: { any: [{ disc: 'animalMastery' }, { item: 'eyeOfLhaz' }] } } },
  131: { ep: -2, todo: 'Half your Arrows are lost, rounded up: take them off by hand' },
  133: { need: { 280: { gold: 2, spend: true } } },
  135: { ep: -1 },
  145: { ep: -3 },
  155: { ep: 3 },
  159: { need: { 241: { coin: 'ren', n: 20, spend: true }, 133: { gold: 2, spend: true } } },
  161: { ep: -5 },
  165: { ep: -1 },
  171: { ep: -2 },
  172: { ep: -2 },
  173: arrow,
  175: poghlam,
  181: robes(286, 12, 45),
  185: { ep: -1 },
  188: { ep: -4 },
  189: { ep: -3 },
  192: { ep: -2 },
  193: { ep: -1 },
  195: { ep: -3 },
  198: { ep: -2 },
  205: { loot: [{ item: 'klorva' }] },
  207: { need: { 320: has('tigerRing'), 87: has('goldTalisman'), 55: { item: ['tigerRing', 'goldTalisman'], not: true } } },
  208: { ep: -2 },
  209: { ep: -4 },
  216: { ep: -1 },
  223: { ep: -2, need: { 312: bowArrow } },
  228: compass,
  234: { ep: -4 },
  237: { rntMod: [{ ep: [25, 99], plus: 1 }, { ep: [-99, 15], plus: -1 }], ranges: { 252: [-99, 3], 26: [4, 6], 129: [7, 99] } },
  239: { need: { 115: bowArrow } },
  245: { need: { 317: bowArrow } },
  246: { give: [{ item: 'clawOfNaar' }] },
  248: { ep: -4, todo: notched(1) },
  252: { ep: -2 },
  253: arrow,
  254: { ep: -1 },
  258: robes(286, 12, 45),
  259: { ep: -2 },
  264: { ep: -2 },
  265: { ep: -4 },
  270: { fight: { kaiWeapon: ['magic'] } },
  271: { need: { 23: bowArrow } },
  278: { ep: -6 },
  285: { ep: -4 },
  292: { ep: -2 },
  300: { ep: -3 },
  304: { need: { 317: bowArrow } },
  305: { loot: [{ item: 'omaldro' }] },
  307: { ep: -2 },
  311: { loot: [{ item: 'dagger' }, { item: 'axe' }, { item: 'potion' }, { item: 'potion' }, { item: 'potion' }, { meal: 3 }, { item: 'bow' }, { item: 'soap27' },
    { arrows: 5 }, { item: 'sword' }, { coin: 'ren', n: 100 }] },
  312: arrow,
  315: sligza,
  321: { ep: -2 },
  323: { ep: -2, todo: notched(2) },
  337: { ep: -3 },
  341: { ep: -2 },
  343: robes(286, 16, 45),
  348: { ep: -1 },
};
