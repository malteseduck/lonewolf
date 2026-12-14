/* Book 28's items and the other bookkeeping its text asks of the player, read section by section and
   written down by hand from the script's draft (see items-01fftd.js for the fields, docs/reference/book-format.md
   for the later ones, and docs/reference/items.md for how). Notes on this book:
     - The Kai Weapon's higher bonus is marked where the text says the time, the place or the foe: by night against
       the Nahba Worms (17, 262) and the bandit (148); by day against the Chagarashi on the carriage (18, 243) and
       before the scouts (135, 72, 115, 174, 224: they ride out at noon and the caravan reaches the ford before
       dusk), the Krakalla (82, 292: late afternoon), at the command post (39, 63, 77, 143, 179: noon) and the
       Brumalghasts (200: noon, back before dark; Valiance named too); in the catacombs (50, 54); the yansi
       trapdoor (Magnara and Illuminatus named: 76).
     - 147's "Kai Master Superior" is the Magnakai name, which the importer reads as seven: Kai Grand Master
       Superior (six) is meant.
     - The Kai Weapon is knocked from his hand for the fights at 106, 172 and 225, and stolen at 139: kept aside and
       given back at 12 or 128. The robbers' fights with it (71, 136, 254) are fought as printed; footnotes 7-9
       leave a bonus for the robber to the player.
     - The Arrow of Atonement (267) is a Special Item, not one of the Quiver's Arrows: the shot at 65 is a plain
       draw with Grand Weaponmastery with Bow's +5, which spends no Arrow, and 137's and 173's way there wants a Bow
       and that Arrow. At 6, without a Bow, footnote 6 is the player's.
     - Rakholi's prices are in Gold Crowns or Ren at 10 to the Crown (124); Kumal's bundle and swap (192) are by hand.
     - The trapdoor's burns (138, 185, 213) are less with Deliverance.
     - The ways for who lacks a Discipline at a rank, which the importer leaves open to all, are gated (16, 95, 178,
       261, 289), as are 36's span of ranks and 168's and 248's ways for neither.
     - Bow gates want an Arrow; the Arrows loosed (77, 174, 186, 276) are taken there. 73 is a bow shot.
   Item names are the book's own labels for them; everything else is in our words. */
export const ITEMS = {
  kirusami: { name: 'Chai Spear', kind: 'weapon', weapon: ['spear'], cs: 1, glyph: 'halberd', about: 'A Kirusami, the halberd-like polearm of the Chai Imperial Guard: it fights as a Spear, +1 COMBAT SKILL.' },
  angsei: { name: 'Ang’sei', kind: 'special', glyph: 'mail-shirt', fightCs: 2, free: true, about: 'A waistcoat of light golden mail from the Imperial Guard’s armoury: worn in a fight, the enemy’s COMBAT SKILL is 2 less, which the page counts as +2 to yours. Carried beyond the limit of Special Items.' },
  xiDie: { name: 'Xi-die', kind: 'special', glyph: 'dice-six-faces-five', free: true, about: 'Captain Chan’s pair of heavy ivory fortune-telling dice, kept in a tunic pocket. Carried beyond the limit of Special Items.' },
  arrowOfAtonement: { name: 'Arrow of Atonement', kind: 'special', glyph: 'winged-arrow', about: 'A shimmering korlinium arrow made by the Elder Magi, with the power to slay Autarch Sejanoz. Shot from a Bow where the text says; it is not one of your Arrows.' },
  tomeOfTzu: { name: 'Tome of Tzu', kind: 'special', glyph: 'spell-book', about: 'A little book of metal leaves under a jewelled cover, written in an old Chai script you cannot read.' },
  sabitoRoot: { name: 'Sabito Root', kind: 'backpack', glyph: 'root-tip', about: 'Lets you breathe under water for a while; used up once taken.' },
  anduiFlask: { name: 'Andui Flask', kind: 'backpack', glyph: 'fizzing-flask', about: 'Whatever liquid is poured into it comes out pure.' },
  ashexaConcentrate: { name: 'Ashexa Concentrate', kind: 'backpack', glyph: 'potion-ball', heal: 6, about: 'A potion of the healing fungus, one dose: it restores 6 ENDURANCE.' },
  riceWine28: { name: 'Rice Wine', kind: 'backpack', glyph: 'square-bottle' },
};

const bowArrow = { any: [{ weapon: ['bow'], arrows: 1, label: 'a Bow and an Arrow' }] };
const has = (item) => ({ item });
const hasNot = (item) => ({ item, not: true });
// the way for who does not meet `cond`, which the importer leaves open to all
const lacks = (cond, label) => ({ any: [{ not: cond, label }] });
const arrow = { take: [{ arrows: 1 }] };
// a number drawn that is odd costs `odd` ENDURANCE, even `even`
const oddEven = (odd, even) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ range: [n, n], ep: n % 2 ? odd : even }));
const KAI = ['spawnsmite', 'alema', 'magnara', 'sunstrike', 'kaistar', 'valiance', 'ulnarias', 'raumas', 'illuminatus', 'firefall'];
const kai = (...vs) => ({ fight: { kaiWeapon: vs } });
// the Kai Weapon knocked from his hand: fought with his other weapons, or bare-handed
const dropped = { fight: { barred: ['special'] } };
// the ice-fiend's bolt: the number by his ENDURANCE, 0 as 10 (61, 164)
const fall = { zeroTen: true, rntMod: [{ ep: [25, 99], plus: 2 }, { ep: [-99, 15], plus: -2 }], ranges: { 271: [-99, 3], 131: [4, 8], 291: [9, 99] } };
// the trapdoor's burns, less with Deliverance
const burns = (n, less) => ({ when: [{ unless: { disc: 'deliverance' }, ep: -n }, { if: { disc: 'deliverance' }, ep: -less }] });
const xiDie = { loot: [{ item: 'xiDie' }] };
const laumspur = ['potion', 'decanter25'];
// Rakholi's prices: so many Ren, or a Gold Crown for every 10
const ren = (n) => ({ cost: n, coin: 'ren', alt: n / 10 });
const atonement = { 65: { any: [{ weapon: ['bow'], item: 'arrowOfAtonement', label: 'a Bow and the Arrow of Atonement' }] } };

export const SECTIONS = {
  6: { todo: 'Without a Bow, footnote 6 is yours to settle: a Bow found with the Arrow (drop a Weapon for it if need be), the Arrow loosed without one, or the mission failed' },
  8: { take: [{ gold: 'half' }, { coin: 'ren', n: 'half' }] },
  12: { back: ['kaiWeapon28'] },
  16: { need: { 107: lacks({ disc: 'grandWeaponmastery', rank: 7 }, 'not Grand Weaponmastery at Kai Grand Sentinel') } },
  17: { ep: -3, ...kai('night') },
  18: { ep: -4, fight: { kaiWeapon: ['day'], rounds: [{ upTo: 2, foeLoss: 0, note: 'Its first attack: no loss to it' }] } },
  21: { ep: -5 },
  28: { ep: -3 },
  29: { ep: -1 },
  34: xiDie,
  36: { need: { 185: { any: [{ disc: 'kaiAlchemy', not: { rank: 10 }, label: 'Kai-alchemy below Sun Knight' }] } } },
  39: kai('day'),
  44: { need: { 73: bowArrow } },
  46: { ep: -1 },
  48: { ep: -4 },
  50: kai('underground'),
  54: kai('underground'),
  55: { ep: -4 },
  57: { ep: -3 },
  63: kai('day'),
  61: fall,
  64: { ep: -3 },
  65: { rntMod: [{ mastery: 'bow', plus: 5, label: 'Grand Weaponmastery with Bow' }], ranges: { 79: [-99, 4], 238: [5, 8], 273: [9, 99] } },
  70: { ep: -1 },
  72: kai('day'),
  73: { bowShot: { 17: [-99, 6], 26: [7, 99] } },
  75: { ep: -4 },
  76: { fight: { kaiWeapon: ['stone', 'underground'], kind: 'obstacle', noMind: true } },
  77: { ...arrow, ...kai('day') },
  82: kai('day'),
  83: { ep: -1 },
  87: { loot: [{ item: 'potion' }, { item: 'potion' }, { item: 'gallowbrush' }, { item: 'ashexaConcentrate' }] },
  95: { need: { 275: lacks({ disc: 'kaiAlchemy', rank: 10 }, 'not Kai-alchemy at Sun Knight') } },
  98: { ep: -3 },
  102: { take: [{ item: 'sabitoRoot' }] },
  103: { need: { 77: { any: [{ disc: 'magiMagic', rank: 9, weapon: ['bow'], arrows: 1, label: 'Magi-magic at Kai Grand Guardian, a Bow and an Arrow' }] } } },
  106: dropped,
  115: kai('day'),
  120: { take: [{ item: 'klorva' }] },
  124: { loot: [{ meal: 1, ...ren(10) }, { arrows: 2, ...ren(10) }, { item: 'riceWine28', ...ren(10) }] },
  128: { back: ['kaiWeapon28'] },
  131: { ep: -4 },
  135: kai('day'),
  137: { need: atonement },
  138: burns(3, 1),
  139: { take: [{ item: KAI, stash: 'kaiWeapon28' }] },
  142: { ep: -2 },
  143: kai('day'),
  // "Kai Master Superior or higher": the Magnakai name, misprinted for Kai Grand Master Superior (six)
  147: { need: { 242: { disc: 'elementalism', rank: 6 } } },
  148: kai('night'),
  153: xiDie,
  156: { ep: -4 },
  158: { ep: -1 },
  160: { need: { 261: bowArrow } },
  163: { ep: -2 },
  164: fall,
  165: { ep: -2 },
  168: { need: { 102: has('sabitoRoot'),
    23: lacks({ any: [{ disc: 'kaiAlchemy', rank: 12 }, { disc: 'grandNexus' }, { item: 'sabitoRoot' }] }, 'none of these') } },
  169: { ep: -2 },
  172: dropped,
  173: { need: atonement },
  174: { ...arrow, ...kai('day') },
  177: { ep: -2 },
  178: { need: { 95: lacks({ disc: 'deliverance', rank: 8 }, 'not Deliverance at Kai Grand Defender') } },
  179: kai('day'),
  180: { ep: -5 },
  185: burns(4, 2),
  186: arrow,
  190: xiDie,
  192: { loot: [{ item: 'klorva', cost: 4 }, { item: 'sabitoRoot', cost: 4 }, { item: 'anduiFlask', cost: 4 }],
    todo: 'Kumal also lets all three go for 10 Gold Crowns, or for one of your Special Items: the page prices them at 4 each, so put the difference right yourself' },
  196: { need: { 297: has(laumspur), 120: has('klorva'), 90: hasNot([...laumspur, 'klorva']) } },
  200: kai('magic', 'day'),
  201: { ep: -4 },
  206: { ep: -1 },
  210: { ep: -1 },
  213: burns(3, 2),
  218: { rolls: oddEven(-2, -4) },
  221: { rolls: [{ range: [0, 9], ep: 'drawn' }] },
  224: kai('day'),
  225: dropped,
  227: { loot: [{ meal: 2 }] },
  233: { need: { 213: has('kirusami') } },
  234: { rolls: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ range: [n, n], coins: { ren: (n || 10) * 10 } })) },
  237: { loot: [{ item: 'kirusami' }, { item: 'angsei' }, { item: 'sword' }, { item: 'broadsword' }, { item: 'quiver' }, { item: 'dagger' },
    { item: 'shortSword' }, { arrows: 6 }, { item: 'axe' }, { item: 'warhammer' }, { item: 'bow' }, { item: 'mace' }] },
  239: { give: [{ item: 'riceWine28' }] },
  241: { ep: -2 },
  243: { ep: -2, fight: { kaiWeapon: ['day'], rounds: [{ upTo: 1, foeLoss: 0, note: 'Its first attack: no loss to it' }] } },
  248: { need: { 126: has('xiDie'), 5: lacks({ any: [{ rank: 10 }, { rank: 8, item: 'xiDie' }] }, 'below Sun Knight, and not the Xi-die at Kai Grand Defender') } },
  261: { need: { 276: lacks({ disc: 'magiMagic', rank: 11 }, 'not Magi-magic at Sun Lord') } },
  262: { ep: -3, ...kai('night') },
  265: { loot: [{ item: 'tomeOfTzu' }] },
  267: { give: [{ item: 'arrowOfAtonement' }] },
  272: { need: { 174: bowArrow } },
  // the number, 0 as 10, is lost, and 2 more without Deliverance
  275: { rolls: [...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ range: [n, n], ep: -((n || 10) + 2), unless: { disc: 'deliverance' } })), { range: [0, 9], ep: 'drawn' }] },
  276: arrow,
  285: { ep: -1 },
  292: kai('day'),
  288: { need: { 73: bowArrow } },
  289: { need: { 104: lacks({ rank: 8 }, 'below Kai Grand Defender') } },
  291: { ep: -2 },
  294: { ep: -1 },
  297: { take: [{ item: laumspur, choose: true, dose: true, label: 'The Laumspur you gave' }] },
};
