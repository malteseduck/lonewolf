/* Rules that differ between series (Kai, Magnakai, Grand Master), and the character who walks from book to book.
   Load after core.js and ui.js. The numbers are the books' own (docs/reference/rules-books.md,
   checked against the rules pages 2026-10-02). */
(function () {
  const LW = window.LW;

  for (const id in LW.DISCIPLINES) LW.DISCIPLINES[id].series = 'kai';
  Object.assign(LW.DISCIPLINES, {
    weaponmastery: { series: 'magnakai', name: 'Weaponmastery', blurb: '+3 COMBAT SKILL with any weapon you have mastered.' },
    animalControl: { series: 'magnakai', name: 'Animal Control', blurb: 'Command beasts and turn them aside.' },
    curing: { series: 'magnakai', name: 'Curing', blurb: 'Regain 1 ENDURANCE in every section without a fight.' },
    invisibility: { series: 'magnakai', name: 'Invisibility', blurb: 'Mask your body, your scent and your sound.' },
    huntmastery: { series: 'magnakai', name: 'Huntmastery', blurb: 'Never need a Meal. Keener eyes, quicker feet.' },
    pathsmanship: { series: 'magnakai', name: 'Pathsmanship', blurb: 'Read any track, tongue or sign on the road.' },
    psiSurge: { series: 'magnakai', name: 'Psi-surge', blurb: '+4 COMBAT SKILL for 2 ENDURANCE a round, or a free Mindblast for +2.' },
    psiScreen: { series: 'magnakai', name: 'Psi-screen', blurb: 'Enemy mind attacks cannot weaken you.' },
    nexus: { series: 'magnakai', name: 'Nexus', blurb: 'Move objects by will. Endure heat and cold.' },
    divination: { series: 'magnakai', name: 'Divination', blurb: 'Sense danger and the thoughts of those nearby.' },
    grandWeaponmastery: { series: 'grandmaster', name: 'Grand Weaponmastery', blurb: '+5 COMBAT SKILL with any weapon you have mastered, +5 to a shot with the Bow.' },
    animalMastery: { series: 'grandmaster', name: 'Animal Mastery', blurb: 'Command hostile beasts; speak with birds and fish.' },
    deliverance: { series: 'grandmaster', name: 'Deliverance', blurb: 'Once a book, at 8 ENDURANCE or less in a fight, 20 back.' },
    assimilance: { series: 'grandmaster', name: 'Assimilance', blurb: 'Take on another look for days; pass unseen in open land.' },
    grandHuntmastery: { series: 'grandmaster', name: 'Grand Huntmastery', blurb: 'Never need a Meal. See in total darkness.' },
    grandPathsmanship: { series: 'grandmaster', name: 'Grand Pathsmanship', blurb: 'Resist hostile plants; sense an ambush in the woods.' },
    kaiSurge: { series: 'grandmaster', name: 'Kai-surge', blurb: '+8 COMBAT SKILL for 1 ENDURANCE a round, or a free Mindblast for +4.' },
    kaiScreen: { series: 'grandmaster', name: 'Kai-screen', blurb: 'A fortress of the mind for you and those beside you.' },
    grandNexus: { series: 'grandmaster', name: 'Grand Nexus', blurb: 'Withstand flame and acid for an hour or more.' },
    telegnosis: { series: 'grandmaster', name: 'Telegnosis', blurb: 'Walk in spirit, further and more safely.' },
    magiMagic: { series: 'grandmaster', name: 'Magi-magic', blurb: 'The battle-spells of the Old Kingdoms.' },
    kaiAlchemy: { series: 'grandmaster', name: 'Kai-alchemy', blurb: 'The spells of left-handed magic.' },
    astrology: { series: 'neworder', name: 'Astrology', blurb: 'Read what the stars foretell, and shape it.' },
    herbmastery: { series: 'neworder', name: 'Herbmastery', blurb: 'Know anything that grows, and draw out its virtues.' },
    elementalism: { series: 'neworder', name: 'Elementalism', blurb: 'Bend earth, air, fire and water to your will.' },
    bardsmanship: { series: 'neworder', name: 'Bardsmanship', blurb: 'Play, sing and mimic; stir the hearts of those who hear.' },
  });
  // the Bow shoots only where the text allows; hand to hand it is no weapon at all (ranged)
  Object.assign(LW.ITEMS, { bow: { name: 'Bow', kind: 'weapon', ranged: true }, quiver: { name: 'Quiver', kind: 'special', about: 'Holds six Arrows.' } });
  LW.WEAPONS = Object.keys(LW.ITEMS).filter((k) => LW.ITEMS[k].kind === 'weapon');
  /* The Kai Weapons, in the order of the Random Number that draws one (Book 21's table). A Special Item
     beside the two Weapons, +5 in a fight; `more` in place of it where `vs` holds: a fight's kaiWeapon
     names what holds there, or the player claims it (ADR 0047) */
  const KAI_GLYPH = { axe: 'battle-axe', sword: 'pointy-sword', broadsword: 'broadsword' };
  LW.KAI_WEAPONS = [
    { id: 'spawnsmite', name: 'Spawnsmite', kind: 'axe', vs: 'reptile', more: 6, when: 'against reptiles' },
    { id: 'alema', name: 'Alema', kind: 'axe', vs: 'undead', more: 7, when: 'against the undead' },
    { id: 'magnara', name: 'Magnara', kind: 'axe', vs: 'stone', more: 8, when: 'against rock or stone' },
    { id: 'sunstrike', name: 'Sunstrike', kind: 'sword', vs: 'day', more: 6, when: 'by daylight' },
    { id: 'kaistar', name: 'Kaistar', kind: 'sword', vs: 'night', more: 7, when: 'at night' },
    { id: 'valiance', name: 'Valiance', kind: 'sword', vs: 'magic', more: 8, when: 'against magicians and what magic made' },
    { id: 'ulnarias', name: 'Ulnarias', kind: 'sword', vs: 'water', more: 9, when: 'under water' },
    { id: 'raumas', name: 'Raumas', kind: 'broadsword', vs: 'winged', more: 6, when: 'against winged foes' },
    { id: 'illuminatus', name: 'Illuminatus', kind: 'broadsword', vs: 'underground', more: 7, when: 'underground' },
    { id: 'firefall', name: 'Firefall', kind: 'broadsword', vs: 'fire', more: 8, when: 'against foes that breathe or throw fire' },
  ];
  for (const k of LW.KAI_WEAPONS) {
    LW.ITEMS[k.id] = { name: k.name, kind: 'special', glyph: KAI_GLYPH[k.kind], weapon: [k.kind], cs: 5, vs: k.vs, more: k.more, when: k.when,
      about: `Your Kai Weapon: fights as ${k.kind === 'axe' ? 'an Axe' : `a ${k.kind === 'sword' ? 'Sword' : 'Broadsword'}`}, +5, or +${k.more} ${k.when}.` };
  }
  /* A Kai name: a Random Number on each table (Book 21's), or typed */
  const NAME_A = ['Swift', 'Sun', 'True', 'Bold', 'Moon', 'Sword', 'Wise', 'Storm', 'Rune', 'Brave'];
  const NAME_B = ['blade', 'fire', 'hawk', 'heart', 'friend', 'star', 'dancer', 'helm', 'strider', 'shield'];
  LW.kaiName = (a = LW.rand10(), b = LW.rand10()) => NAME_A[a] + NAME_B[b];
  LW.PRONOUNS = { he: { sub: 'he', obj: 'him', pos: 'his' }, she: { sub: 'she', obj: 'her', pos: 'her' }, they: { sub: 'they', obj: 'them', pos: 'their' } };
  LW.heroName = (hero) => hero.name || 'Lone Wolf';
  LW.heroPronoun = (hero) => LW.PRONOUNS[hero.pronoun] || LW.PRONOUNS.he;

  const ids = (series) => Object.keys(LW.DISCIPLINES).filter((d) => LW.DISCIPLINES[d].series === series);
  /* A series' rules, read by the tests below so a series is added here alone.
     shelf: its books on the title page's shelf. base: a new character's scores before the Random
     Number. arms: the discipline that masters weapons, how many at first (then one a book) and the hero's
     list of them. past: the Magnakai numbers he chose count. grand: the series' own Disciplines give their
     Grand Master numbers. holds: the earlier series whose Disciplines he holds for the text's gates.
     heals, hunts, shield: what gives each, the first that holds, by has, chose, grand or veteran (below).
     huntFails: the text does not mark where Hunting fails. circles: Lore-circles count; keepCircles: their
     ENDURANCE stays in his scores. earn: each Discipline past this many adds to his scores. backpack: a
     Backpack larger than the usual; keepPack: Backpack Items carry on. keeps: entering the series, the
     only Special Items of the earlier books that come in. fresh: no character from another series comes
     in or goes out. named: the hero is of the player's own, named at setting out. kaiWeapon: a Kai Weapon
     is taken at setting out. bareHanded: no loss for fighting unarmed. healCap: the most heals gives in a book. */
  const KAI_BASE = { cs: 10, ep: 20 };
  LW.SERIES = {
    kai: { name: 'Kai', list: ids('kai'), first: 5, field: 'disciplines', base: KAI_BASE, shelf: { from: 1, to: 5 },
      heals: [{ by: 'has', d: 'healing', name: 'Healing' }],
      hunts: [{ by: 'has', d: 'hunting', name: 'Hunting' }],
      shield: [{ by: 'has', d: 'mindshield' }],
      ranks: ['', 'Novice', 'Intuite', 'Doan', 'Acolyte', 'Initiate', 'Aspirant', 'Guardian', 'Warmarn', 'Savant', 'Master'] },
    magnakai: { name: 'Magnakai', list: ids('magnakai'), first: 3, field: 'magnakai', base: KAI_BASE, shelf: { from: 6, to: 12 },
      arms: { disc: 'weaponmastery', first: 3, field: 'mastery' }, past: true, circles: true, huntFails: true,
      heals: [{ by: 'has', d: 'curing', name: 'Curing' }, { by: 'veteran', d: 'healing', name: 'Healing' }],
      hunts: [{ by: 'has', d: 'huntmastery', name: 'Huntmastery' }, { by: 'veteran', d: 'hunting', name: 'Hunting' }],
      shield: [{ by: 'has', d: 'psiScreen' }],
      ranks: ['', 'Kai Master', 'Kai Master Senior', 'Kai Master Superior', 'Primate', 'Tutelary', 'Principalin', 'Mentora', 'Scion-kai', 'Archmaster', 'Kai Grand Master'] },
    grandmaster: { name: 'Grand Master', list: ids('grandmaster'), first: 4, field: 'grandmaster', base: { cs: 25, ep: 30 }, shelf: { from: 13, to: 20 },
      arms: { disc: 'grandWeaponmastery', first: 2, field: 'grandMastery' }, past: true, grand: true, holds: ['kai', 'magnakai'],
      keepCircles: true, earn: 4, backpack: 10, keepPack: true,
      heals: [{ by: 'chose', d: 'curing', name: 'Curing' }],
      hunts: [{ by: 'grand', d: 'grandHuntmastery', name: 'Grand Huntmastery' }, { by: 'chose', d: 'huntmastery', name: 'Huntmastery' }],
      shield: [{ by: 'has', d: 'kaiScreen' }, { by: 'chose', d: 'psiScreen' }],
      // Book 13's rules; ADR 0011
      keeps: ['crystalStar', 'sommerswerd', 'silverHelm', 'daggerVashna', 'silverBracers', 'jewelledMace', 'silverBow', 'helshezag', 'kagoniteMail', 'korliniumScabbard'],
      ranks: ['', 'Kai Grand Master Senior', 'Kai Grand Master Superior', 'Kai Grand Sentinel', 'Kai Grand Defender', 'Kai Grand Guardian', 'Sun Knight', 'Sun Lord', 'Sun Thane', 'Grand Thane', 'Grand Crown', 'Sun Prince', 'Kai Supreme Master'] },
    // Book 21's rules; the owner's readings are ADR 0047
    neworder: { name: 'New Order', list: [...ids('grandmaster'), ...ids('neworder')], first: 5, field: 'newOrder', base: { cs: 25, ep: 30 }, shelf: { from: 21, to: 29 },
      arms: { disc: 'grandWeaponmastery', first: 1, field: 'grandMastery' }, past: true, grand: true, holds: ['kai', 'magnakai'],
      earn: 5, backpack: 10, keepPack: true, fresh: true, named: true, kaiWeapon: true, bareHanded: true, healCap: 10,
      heals: [{ by: 'has', d: 'curing', name: 'Curing' }],
      hunts: [{ by: 'grand', d: 'grandHuntmastery', name: 'Grand Huntmastery' }],
      shield: [{ by: 'has', d: 'kaiScreen' }],
      ranks: ['', '', '', '', '', 'Kai Grand Master Senior', 'Kai Grand Master Superior', 'Kai Grand Sentinel', 'Kai Grand Defender', 'Kai Grand Guardian', 'Sun Knight', 'Sun Lord', 'Sun Thane', 'Grand Thane', 'Grand Crown', 'Sun Prince', 'Kai Supreme Master'] },
  };
  /* the series a book's id falls in by its number, or undefined (the demo book) */
  LW.seriesOfBook = (id) => { const n = parseInt(id, 10); return Object.keys(LW.SERIES).find((k) => n >= LW.SERIES[k].shelf.from && n <= LW.SERIES[k].shelf.to); };
  LW.CIRCLES = [
    { name: 'Circle of Fire', needs: ['weaponmastery', 'huntmastery'], cs: 1, ep: 2 },
    { name: 'Circle of Light', needs: ['animalControl', 'curing'], cs: 0, ep: 3 },
    { name: 'Circle of Solaris', needs: ['invisibility', 'huntmastery', 'pathsmanship'], cs: 1, ep: 3 },
    { name: 'Circle of the Spirit', needs: ['psiSurge', 'psiScreen', 'nexus', 'divination'], cs: 3, ep: 3 },
  ];

  const seriesOf = (hero) => LW.SERIES[hero.series] || LW.SERIES.kai;
  LW.owned = (hero, series) => hero[LW.SERIES[series || hero.series || 'kai'].field] || [];
  /* In a Grand Master book he holds every Kai and Magnakai Discipline for the text's gates (ADR 0011) */
  LW.has = (hero, d) => Object.values(LW.SERIES).some((s) => (hero[s.field] || []).includes(d))
    || (seriesOf(hero).holds || []).includes((LW.DISCIPLINES[d] || {}).series);
  /* A Magnakai Discipline's numbers: in a Magnakai book, those he holds; in a Grand Master book, only
     those a carried character chose (ADR 0011); none in a Kai book he goes back to */
  LW.pastKai = (hero) => !!seriesOf(hero).past;
  LW.chose = (hero, d) => LW.pastKai(hero) && (hero.magnakai || []).includes(d);
  /* a Grand Master Discipline's numbers, in a Grand Master book; each replaces its Magnakai counterpart's */
  LW.grand = (hero, d) => !!seriesOf(hero).grand && LW.owned(hero).includes(d);
  LW.rankOf = (hero) => seriesOf(hero).ranks[LW.owned(hero).length] || '';
  LW.rankCount = (hero) => LW.owned(hero).length;
  LW.circlesOf = (hero) => (seriesOf(hero).circles ? LW.CIRCLES.filter((c) => c.needs.every((d) => LW.has(hero, d))) : []);
  /* hero.completed: the books (ids) he had completed when he set out on this one */
  LW.completedAll = (hero, from, to) => {
    const done = new Set((hero.completed || []).map((id) => parseInt(id, 10)));
    for (let n = from; n <= to; n++) if (!done.has(n)) return false;
    return true;
  };
  /* In a Magnakai book the Magnakai Disciplines do the work; the Kai ones are taken as read, except
     that one who played Books 1-5 keeps Healing's +1 (never added to Curing's) and Hunting's Meals
     (ADR 0011). The Magnakai books do not mark where Hunting fails, so it says so. */
  const kaiVeteran = (hero) => LW.completedAll(hero, 1, 5);
  const BY = {
    has: (hero, d) => LW.has(hero, d),
    chose: (hero, d) => LW.chose(hero, d),
    grand: (hero, d) => LW.grand(hero, d),
    veteran: (hero, d) => kaiVeteran(hero) && LW.has(hero, d),
  };
  /* the name of the first of the series' rules that holds (true if it has none), or false */
  const firstOf = (hero, key) => {
    const r = seriesOf(hero)[key].find((x) => BY[x.by](hero, x.d));
    return !!r && (r.name || true);
  };
  LW.heals = (hero) => firstOf(hero, 'heals');
  LW.hunts = (hero) => firstOf(hero, 'hunts');
  LW.huntNote = (hero) => (LW.hunts(hero) === 'Hunting' && seriesOf(hero).huntFails ? ' Hunting fails in desert and wasteland: if this is such a place, eat a Meal by hand.' : '');
  LW.shielded = (hero) => firstOf(hero, 'shield');
  /* a series' cap on what heals gives in a book; hero.healed: how much, in which book */
  LW.healLeft = (hero, bookId) => { const cap = seriesOf(hero).healCap; return cap == null || !hero.healed || hero.healed.book !== bookId || hero.healed.n < cap; };
  LW.healSpent = (hero, bookId) => {
    if (seriesOf(hero).healCap == null) return;
    if (!hero.healed || hero.healed.book !== bookId) hero.healed = { book: bookId, n: 0 };
    hero.healed.n += 1;
  };
  /* The surge's numbers: an Archmaster's Psi-surge is stronger and cheaper (Book 12); a Grand Master's
     Kai-surge stronger still, and it gets through a foe deaf to Mindblast and Psi-surge (kai) */
  LW.psi = (hero) => (LW.grand(hero, 'kaiSurge') ? { name: 'Kai-surge', surge: 8, cost: 1, floor: 6, blast: 4, kai: true }
    : LW.mkRank(hero) >= 9 && LW.chose(hero, 'psiSurge') ? { name: 'Psi-surge', surge: 6, cost: 1, floor: 4, blast: 3 } : { name: 'Psi-surge', surge: 4, cost: 2, floor: 6, blast: 2 });
  /* 0 = no mind attack, 1 = Mindblast, 2 = Psi-surge (or Kai-surge) */
  LW.mindPower = (hero) => (LW.pastKai(hero) ? (LW.grand(hero, 'kaiSurge') || LW.chose(hero, 'psiSurge') ? 2 : 0) : LW.has(hero, 'mindblast') ? 1 : 0);

  /* Magnakai rank: the number of Magnakai Disciplines. From Book 7 the books improve some disciplines
     by rank (rules-books.md, "Improved Disciplines"); a carried character reaches each rank in the
     book that first prints its improvements, so rank alone decides. A carried Grand Master keeps his. */
  LW.mkRank = (hero) => (LW.pastKai(hero) ? (hero.magnakai || []).length : 0);
  const mastered = (hero) => LW.chose(hero, 'weaponmastery');
  /* What a weapon adds: its own bonus (item.cs, the Sommerswerd's 8) and his skill with it. A Special
     Item can be a weapon too; item.weapon lists the kinds it counts as for the skill. */
  /* ctx.weaponCs: {id: n, '*': n}, what a weapon adds in this fight in place of its own bonus; ctx.plain:
     weapon-like Special Items fight as ordinary weapons (no bonus of their own) */
  const weaponParts = (hero, w, ctx = {}) => {
    const it = LW.ITEMS[w] || {}, kinds = it.weapon || [w], wc = ctx.weaponCs || {};
    const own = w in wc ? wc[w] : '*' in wc ? wc['*'] : ctx.plain ? 0 : it.cs, parts = own ? [{ label: it.name || LW.itemName(w), n: own }] : [];
    if (LW.grand(hero, 'grandWeaponmastery') && kinds.some((k) => (hero.grandMastery || []).includes(k))) parts.push({ label: 'Grand Weaponmastery', n: 5 });
    else if (mastered(hero) && kinds.some((k) => (hero.mastery || []).includes(k))) parts.push({ label: 'Weaponmastery', n: LW.mkRank(hero) >= 8 ? 4 : 3 }); // Scion-kai: +4
    else if (!LW.pastKai(hero) && hero.weaponskill && kinds.includes(hero.weaponskill)) parts.push({ label: 'Weaponskill', n: 2 });
    return parts;
  };
  /* The weapon he fights with: whichever gives most. ctx.with: 'none' when the text has him fight
     bare-handed, or an item id when only that weapon can harm the enemy. Null: unarmed. */
  /* ctx.lend: a weapon he fights with that is not (yet) his; ctx.only / ctx.barred: the weapon kinds
     that may (may not) be used here, 'special' standing for any weapon-like Special Item. A kind barred
     bars what the weapon is, its first kind: the Sommerswerd counts as a broadsword for mastery only,
     so a fight barring two-handed weapons (Book 17's 67) leaves it */
  const allowed = (w, ctx) => {
    const it = LW.ITEMS[w] || {}, sp = it.kind === 'special' ? ['special'] : [], kinds = [w, ...(it.weapon || []), ...sp];
    return (!ctx.only || kinds.some((k) => ctx.only.includes(k))) && !(ctx.barred && [w, ...(it.weapon || []).slice(0, 1), ...sp].some((k) => ctx.barred.includes(k)));
  };
  LW.armedWith = (hero, ctx = {}) => {
    if (ctx.with === 'none') return null;
    if (ctx.lend) return ctx.lend;
    // a Bow fights only where the text names it (ctx.with)
    let all = [...hero.weapons, ...hero.special.filter((s) => LW.ITEMS[s] && LW.ITEMS[s].weapon)].filter((w) => (ctx.with ? w === ctx.with : !(LW.ITEMS[w] || {}).ranged) && allowed(w, ctx));
    // a weapon that costs its wielder (wieldCost) is taken up only where the fight names it, or when he has no other
    const named = (w) => ctx.lend === w || ctx.with === w || (ctx.weaponCs && w in ctx.weaponCs) || (ctx.only && ctx.only.includes(w));
    const free = all.filter((w) => !(LW.ITEMS[w] || {}).wieldCost || named(w));
    if (free.length) all = free;
    const sum = (w) => weaponParts(hero, w, ctx).reduce((t, p) => t + p.n, 0);
    return all.reduce((best, w) => (best == null || sum(w) > sum(best) ? w : best), null);
  };
  LW.heroCS = (hero, ctx = {}) => {
    const parts = [{ label: 'Base', n: hero.cs }], w = LW.armedWith(hero, ctx), marks = LW.marksOf(hero).map((m) => LW.MARKS[m]);
    if (w) parts.push(...weaponParts(hero, w, ctx));
    // unarmed: -4; with Weaponmastery a Tutelary loses 2, a Scion-kai 1; ctx.noUnarmed: the text spares it
    else if (!ctx.noUnarmed && !seriesOf(hero).bareHanded) parts.push({ label: ctx.with === 'none' ? 'Bare-handed' : 'Unarmed', n: !mastered(hero) ? -4 : LW.mkRank(hero) >= 8 ? -1 : LW.mkRank(hero) >= 5 ? -2 : -4 });
    // a Shield (and a helm that adds to the fight), carried, in any fight it can be used in; a lasting
    // condition (a dead arm) or the text (ctx.noShield) can bar the Shield
    const noShield = ctx.noShield || marks.some((m) => m.noShield);
    for (const s of hero.special.filter((x) => LW.ITEMS[x] && LW.ITEMS[x].fightCs)) if (!(noShield && s === 'shield')) parts.push({ label: LW.itemName(s), n: LW.ITEMS[s].fightCs });
    const circles = LW.circlesOf(hero).reduce((t, c) => t + c.cs, 0);
    if (circles) parts.push({ label: 'Lore-circles', n: circles });
    marks.filter((m) => m.cs).forEach((m) => parts.push({ label: m.name, n: m.cs }));
    // ctx.psiTimes: a foe that takes the mind's attack badly (or well) multiplies what it adds
    const psi = LW.psi(hero), times = ctx.psiTimes || 1;
    if (ctx.psiSurge) parts.push({ label: psi.name, n: psi.surge * times });
    else if (ctx.mindblast) parts.push({ label: 'Mindblast', n: psi.blast * times });
    if (ctx.enemy && ctx.enemy.mindforce && !LW.shielded(hero)) parts.push({ label: 'Mind attack', n: -ctx.enemy.mindforce });
    if (ctx.csMod) parts.push({ label: ctx.csNote || 'Circumstance', n: ctx.csMod });
    (ctx.more || []).forEach((p) => parts.push(p));
    return { total: parts.reduce((t, p) => t + p.n, 0), parts };
  };
  /* A bow shot (a section's bowShot): a Bow and an Arrow, and what is added to the Random Number:
     Weaponmastery with the Bow 3, and from Mentora (Book 10) 2 more; both only with the Bow mastered.
     Grand Weaponmastery with the Bow: 5, in place of both.
     A bow of a book's own may add its own (item.shot). {why} when he cannot shoot. */
  /* grand: what this shot's section gives Grand Weaponmastery with Bow, in place of its +5 (ruling R10) */
  LW.bowShot = (hero, grand) => {
    const bows = hero.weapons.filter((w) => (LW.ITEMS[w] || {}).ranged), shot = (w) => LW.ITEMS[w].shot || 0;
    if (!bows.length) return { why: 'You need a Bow to shoot.' };
    if (!(hero.arrows > 0)) return { why: 'You have no Arrows left.' };
    const bow = bows.reduce((a, b) => (shot(b) > shot(a) ? b : a)), parts = LW.weaponBonus(hero, bow, grand);
    return { bow, parts, plus: parts.reduce((t, p) => t + p.n, 0) };
  };
  /* What one weapon adds, for the inventory to show: a bow's to the number for a shot, any other's
     to COMBAT SKILL in a fight (its own bonus and his skill with it). */
  LW.weaponBonus = (hero, w, grand) => {
    const it = LW.ITEMS[w] || {};
    if (!it.ranged) return weaponParts(hero, w);
    const parts = it.shot ? [{ label: LW.itemName(w), n: it.shot }] : [], kinds = (it.weapon || [w]).concat('bow');
    if (LW.grand(hero, 'grandWeaponmastery') && kinds.some((k) => (hero.grandMastery || []).includes(k))) parts.push({ label: 'Grand Weaponmastery with Bow', n: grand == null ? 5 : grand });
    else if (mastered(hero) && kinds.some((k) => (hero.mastery || []).includes(k))) {
      parts.push({ label: 'Weaponmastery with Bow', n: 3 });
      if (LW.mkRank(hero) >= 7) parts.push({ label: 'Mentora', n: 2 });
    }
    return parts;
  };
  /* Curing at Archmaster (Book 12): once in a book (the books say once in 100 days), at 6 ENDURANCE or
     less in a fight, 20 back; Deliverance in its place, at 8 or less (once in 20 days: once a book, ruling
     R9). {name, at}, or null. hero.cured holds the book it was used in. */
  LW.cureOf = (hero) => (LW.grand(hero, 'deliverance') ? { name: 'Deliverance', at: 8 } : LW.mkRank(hero) >= 9 && LW.chose(hero, 'curing') ? { name: 'Curing', at: 6 } : null);
  LW.canCure = (hero, bookId) => !!LW.cureOf(hero) && hero.cured !== bookId;

  /* Lore-circle ENDURANCE is added once, when a circle is completed; in the Grand Master series it
     stays in his scores, and no circle counts any more */
  function settleCircles(hero) {
    if (seriesOf(hero).keepCircles) return;
    const ep = LW.circlesOf(hero).reduce((t, c) => t + c.ep, 0), by = ep - (hero.circleEp || 0);
    hero.epMax += by; hero.ep += by; hero.circleEp = ep;
  }
  /* Each Grand Master Discipline past four adds 1 COMBAT SKILL and 2 ENDURANCE to his scores, for good
     (from Book 14; Book 13 gives four). hero.grandEarned: how many were counted already. */
  function settleGrand(hero) {
    const earn = seriesOf(hero).earn;
    if (earn == null) return;
    const n = Math.max(0, LW.owned(hero).length - earn), by = n - (hero.grandEarned || 0);
    hero.cs += by; hero.epMax += 2 * by; hero.grandEarned = n;
  }

  /* ---------- the character who is carried between books ---------- */
  LW.Character = {
    key: 'lw-character', // the player keeps one per adventure and points this at the open one
    load() { try { return JSON.parse(localStorage.getItem(this.key)); } catch (e) { return null; } },
    save(hero, book) {
      const old = this.load(), done = new Set((old && old.completed) || []); done.add(book.id);
      try { localStorage.setItem(this.key, JSON.stringify({ hero, from: book.id, fromTitle: book.title, completed: [...done] })); } catch (e) { /* not kept */ }
    },
    clear() { try { localStorage.removeItem(this.key); } catch (e) { /* nothing kept */ } },
    /* A record from another series, where either series keeps to itself (the New Order, ADR 0047) */
    apart(kept, bookId) {
      if (!kept) return false;
      const from = (kept.hero && kept.hero.series) || 'kai', to = LW.seriesOfBook(bookId);
      return to !== from && !!to && (!!LW.SERIES[from].fresh || !!LW.SERIES[to].fresh);
    },
    /* the record kept (load()) carries into a book he has not completed yet (ADR 0011) */
    carries(kept, bookId) { return !!kept && !kept.completed.includes(bookId) && !this.apart(kept, bookId); },
  };

  /* ---------- a new character, or a returning one: the choices made before the book begins ----------
     carry = the saved record from LW.Character.load(), or null for a fresh character. This holds the
     choices and the rules; the player draws them on its pages (main.js, setupLeftHTML). */
  const anyOf = (set, pool, n) => { const left = pool.filter((p) => !set.has(p)); while (set.size < n && left.length) set.add(left.splice(Math.floor(Math.random() * left.length), 1)[0]); };
  LW.HeroSetup = function (book, carry) {
    const series = book.series || 'kai', S = LW.SERIES[series], kit = LW.KITS[book.number];
    const hero = carry ? JSON.parse(JSON.stringify(carry.hero)) : null;
    const owned = hero ? (hero[S.field] || []).slice() : [];
    // the weapons this series' mastery has: Grand Weaponmastery keeps its own list beside Weaponmastery's
    const arms = S.arms, oldMastery = (arms && hero && hero[arms.field]) || [], hadMastery = !!arms && owned.includes(arms.disc);
    return {
      book, carry, series, S, hero, owned, oldMastery,
      pick: Math.min(S.list.length - owned.length, owned.length ? 1 : S.first),
      picked: new Set(), weapons: new Set(),
      rolls: { cs: hero ? 0 : null, ep: hero ? 0 : null },
      name: '', pronoun: null, kaiWeapon: null,
      /* the hero of the player's own: named, and given a Kai Weapon, once, at the series' first setting out */
      needsName() { return !!S.named && !hero; },
      needsKaiWeapon() { return !!S.kaiWeapon && !hero; },
      setName(name, pronoun) { if (name != null) this.name = String(name).trim().slice(0, 40); if (pronoun) this.pronoun = pronoun; },
      setKaiWeapon(id) { this.kaiWeapon = this.kaiWeapon === id ? null : id; },
      whoReady() { return (!this.needsName() || (!!this.name && !!this.pronoun)) && (!this.needsKaiWeapon() || !!this.kaiWeapon); },
      kit: kit && !(hero && kit.newOnly) ? kit : null, // Book 11: a carried character sets out with what he has
      /* how many weapons (Grand) Weaponmastery asks him to master now */
      need() { return Math.min(arms && this.picked.has(arms.disc) ? arms.first : hadMastery ? 1 : 0, LW.WEAPONS.length - oldMastery.length); },
      canPick(id) { return !owned.includes(id) && (this.picked.has(id) || this.picked.size < this.pick); },
      toggle(id) {
        if (!this.canPick(id)) return;
        if (this.picked.has(id)) this.picked.delete(id); else this.picked.add(id);
        if (!this.need()) this.weapons.clear();
      },
      canWeapon(w) { return !oldMastery.includes(w) && (this.weapons.has(w) || this.weapons.size < this.need()); },
      toggleWeapon(w) { if (this.canWeapon(w)) { if (this.weapons.has(w)) this.weapons.delete(w); else this.weapons.add(w); } },
      /* a carried character's scores as he will set out with them (entering the Grand Master series changes them) */
      carried() {
        const c = JSON.parse(JSON.stringify(hero));
        if (S.keeps && c.series !== series) enterGrand(c, S);
        return { cs: c.cs, ep: c.epMax };
      },
      roll(key, n = LW.rand10()) { if (this.rolls[key] == null) this.rolls[key] = n; return this.rolls[key]; },
      auto() {
        this.roll('cs'); this.roll('ep');
        anyOf(this.picked, S.list.filter((id) => !owned.includes(id)), this.pick);
        anyOf(this.weapons, LW.WEAPONS.filter((x) => !oldMastery.includes(x)), this.need());
        if (this.needsName()) {
          if (!this.name) this.name = LW.kaiName();
          if (!this.pronoun) this.pronoun = Object.keys(LW.PRONOUNS)[Math.floor(Math.random() * 2)]; // he or she
        }
        if (this.needsKaiWeapon() && !this.kaiWeapon) this.kaiWeapon = LW.KAI_WEAPONS[LW.rand10()].id;
      },
      ready() {
        return this.picked.size === this.pick && this.weapons.size === this.need() && this.rolls.cs != null && this.rolls.ep != null
          && this.whoReady();
      },
      /* the hero these choices make, before the book's kit (KitSetup) and LW.readyHero */
      build() {
        let out = hero;
        if (!out) {
          // a fresh Magnakai character is already a Kai Master: all ten Kai Disciplines
          out = LW.makeHero({ csRoll: this.rolls.cs, epRoll: this.rolls.ep, disciplines: series === 'kai' ? [...this.picked] : LW.SERIES.kai.list.slice(), bonusItem: book.bonusItem, base: S.base });
          if (series !== 'kai') out.weaponskill = null;
          // makeHero gives Book 1's kit; a later book's own kit is all a new character has
          if (kit) Object.assign(out, { weapons: [], special: [], backpack: [], meals: 0, gold: 0 });
          if (this.needsName()) Object.assign(out, { name: this.name, pronoun: this.pronoun });
          if (this.needsKaiWeapon()) out.special.push(this.kaiWeapon);
        }
        // the books carry over Weapons, Special Items and gold, not what was in the Backpack; into a
        // Grand Master book the Backpack Items come too, Meals still not (ADR 0011)
        if (hero) { if (!S.keepPack) out.backpack = []; out.meals = 0; out.noPack = false; }
        if (hero && S.keeps && hero.series !== series) enterGrand(out, S);
        if (hero) LW.assumeMarks(out, book.number);
        out.series = series;
        out[S.field] = [...owned, ...this.picked];
        if (series === 'kai' && this.picked.has('weaponskill') && !out.weaponskill) out.weaponskill = LW.WEAPONSKILL_TABLE[LW.rand10()];
        out.mastery = out.mastery || [];
        if (arms) out[arms.field] = [...oldMastery, ...this.weapons];
        out.completed = carry ? [...(carry.completed || [])] : []; // for rules that reward having played earlier books
        delete out.found;
        return out;
      },
    };
  };
  /* Into the Grand Master series from an earlier one: the Lore-circles' COMBAT SKILL, added per fight
     until now, goes into his score (their ENDURANCE is there already); of the Special Items, carried or
     at the Monastery, only the series' list stays, the rest dropped (ADR 0011; hero.had keeps them) */
  function enterGrand(hero, S) {
    hero.cs += LW.circlesOf(hero).reduce((t, c) => t + c.cs, 0);
    hero.special.filter((s) => !S.keeps.includes(s)).forEach((s) => LW.dropItem(hero, s));
    if (!hero.special.includes('quiver')) hero.arrows = 0;
    if (hero.stored) { hero.stored = hero.stored.filter((s) => S.keeps.includes(s)); if (!hero.stored.length) delete hero.stored; }
  }
  /* the last of setting out: Lore-circle Endurance, the Grand Master Disciplines past four, and full Endurance */
  LW.readyHero = (out) => { settleCircles(out); settleGrand(out); out.ep = out.epMax; return out; };

  /* ---------- each book's starting kit (rules-books.md, "Book addenda") ----------
     gold: the book's base gold, 10 if absent; give: handed over (an item he already has is skipped). choose: how many of `from` he may take; an
     entry is an item id, {item, n} or {meal, n, name}. store: Special Items may be left at the Kai
     Monastery (Book 5 on); storeGold: gold over 50 too (Book 6 on). newOnly: a carried character gets
     none of it (Book 11). wear: clothing the engine does not track. Book 1's kit is makeHero's. */
  const later = ['sword', 'bow', 'quiver', 'rope', 'potion', 'lantern', 'mace', { meal: 3 }, 'dagger'];
  const magnakai = (map, more) => ({ give: [map], choose: 5, from: [...later, more], store: true, storeGold: true });
  LW.KITS = {
    2: { give: ['map', 'seal'], choose: 2, from: ['sword', 'shortSword', { meal: 2 }, 'chainmail', 'mace', 'potion', 'quarterstaff', 'spear', 'shield', 'broadsword'] },
    3: { give: ['mapKalte'], choose: 2, from: ['sword', 'shortSword', 'leatherWaistcoat', 'spear', 'mace', 'warhammer', 'axe', 'potion', 'quarterstaff', { meal: 1, name: 'Special Rations' }, 'broadsword'], wear: 'winter clothing' },
    4: { give: ['mapSouthlands', 'badge'], choose: 6, from: ['warhammer', 'dagger', { item: 'potion', n: 2 }, 'sword', 'spear', { meal: 5, name: 'five Special Rations' }, 'mace', 'chainmail', 'shield'] },
    5: { give: ['mapVassagonia'], choose: 4, from: ['dagger', 'potion', 'sword', 'spear', { meal: 2, name: 'two Special Rations' }, 'mace', 'shield'], store: true },
    6: { give: ['mapStornlands'], choose: 5, from: ['sword', 'potion', 'warhammer', 'bow', 'quiver', { meal: 4, name: 'four Special Rations' }, 'quarterstaff', 'leatherWaistcoat', 'rope', 'dagger', 'tinderbox', 'axe'], store: true, storeGold: true },
    7: magnakai('mapMagi', { item: 'fireseed', n: 3 }),
    8: magnakai('mapDanarg', { item: 'fireseed', n: 3 }),
    9: magnakai('mapAnari', { item: 'fireseed', n: 3 }),
    10: magnakai('mapGhatan', 'alether'),
    11: { give: [{ meal: 2 }], choose: 6, from: later, newOnly: true },
    12: { give: ['mapDarklands'], choose: 6, from: [...later.filter((x) => !x.meal), { meal: 4 }, 'quarterstaff', 'axe'], store: true, storeGold: true, wear: 'cold-weather clothing and a waterproof cape' },
    13: { give: ['mapRuel'], gold: 20, choose: 5, from: ['sword', 'bow', 'quiver', 'axe', { meal: 4 }, 'rope', 'potion', 'spear', 'dagger'], store: true, storeGold: true },
    14: { give: ['mapDarklands'], gold: 20, choose: 5, from: ['sword', 'bow', 'quiver', 'axe', { meal: 4 }, 'rope', 'potion', 'spear', 'dagger'], store: true, storeGold: true },
    15: { give: ['mapTentarias'], gold: 20, choose: 5, from: ['sword', 'bow', 'quiver', 'axe', { meal: 4 }, 'rope', 'potion', 'spear', 'dagger'], store: true, storeGold: true },
    16: { give: ['mapMaakengorge'], gold: 20, choose: 4, from: ['sword', 'bow', 'quiver', 'axe', { meal: 2 }, 'rope', 'potion', 'quarterstaff', 'dagger'], store: true, storeGold: true },
    17: { give: ['mapIxia'], gold: 20, choose: 4, from: ['broadsword', 'bow', 'quiver', 'dagger', 'sword', { meal: 2 }, 'rope', 'potion', 'axe'], store: true, storeGold: true },
    18: { give: ['mapNorthMagnamund'], gold: 20, choose: 4, from: ['quarterstaff', 'bow', 'quiver', 'dagger', 'sword', { meal: 2 }, 'rope', 'potion', 'axe'], store: true, storeGold: true },
    19: { give: ['mapSommerlundWildlands'], gold: 20, choose: 4, from: ['broadsword', 'bow', 'quiver', 'dagger', 'sword', { meal: 2 }, 'rope', 'potion', 'axe'], store: true, storeGold: true },
    20: { give: ['mapPlanes'], gold: 20, choose: 4, from: ['quarterstaff', 'broadsword', 'bow', 'quiver', 'dagger', 'sword', { meal: 2 }, 'rope', 'potion', 'axe'], store: true, storeGold: true },
    21: { give: ['mapSeaRoute'], gold: 20, choose: 5, from: ['quarterstaff', 'bow', 'quiver', 'flute', 'dagger', 'sword', { meal: 2 }, 'rope', 'potion', 'axe'] },
    22: { give: ['mapSoutheastMagnamund', 'moonstone'], gold: 20, choose: 5, from: ['quarterstaff', 'bow', 'quiver', 'flute', 'dagger', 'sword', { meal: 2 }, 'rope', 'potion', 'axe'] },
    23: { give: ['mapCentralSouthernMagnamund'], gold: 20, choose: 5, from: ['quarterstaff', 'bow', 'quiver', 'flute', 'dagger', 'sword', { meal: 2 }, 'rope', 'potion', 'axe'] },
    24: { give: ['mapCentralStornlands'], gold: 20, choose: 5, from: ['axe', 'sword', 'quiver', 'lute', 'dagger', 'bow', { meal: 2 }, 'rope', 'potion', 'broadsword'] },
    25: { give: ['mapGazadHelkona'], gold: 20, choose: 5, from: ['axe', 'sword', 'quiver', 'flute', 'dagger', 'bow', { meal: 2 }, 'rope', 'potion', 'broadsword'] },
    26: { give: ['mapBor'], gold: 20, choose: 5, from: ['broadsword', 'sword', 'quiver', 'flute', 'dagger', 'axe', 'bow', { meal: 2 }, 'rope', 'potion'] },
    27: { give: ['mapBhanar'], gold: 20, choose: 5, from: ['broadsword', 'sword', 'quiver', 'flute', 'dagger', 'axe', 'bow', { meal: 2 }, 'rope', 'potion'] },
    28: { give: ['mapLissan'], gold: 20, choose: 5, from: ['broadsword', 'sword', 'quiver', 'flute', 'dagger', 'axe', 'bow', { meal: 2 }, 'rope', 'potion'] },
    29: { give: ['mapChai'], gold: 20, choose: 5, from: ['broadsword', 'sword', 'quiver', 'flute', 'dagger', 'axe', 'bow', { meal: 2 }, 'rope', 'potion'] },
  };
  const entry = (x) => (typeof x === 'string' ? { item: x, n: 1 } : Object.assign({ n: 1 }, x));
  const entryName = (x) => (x.meal ? x.name || (x.meal > 1 ? `${x.meal} Meals` : 'a Meal') : x.n > 1 ? `${x.n} × ${LW.itemName(x.item)}` : LW.itemName(x.item));

  /* The book's gold and kit, what he keeps of his weapons, and what he leaves at or takes from the
     Monastery: the choices after HeroSetup's. finish() changes hero in place. */
  LW.kitEntryName = entryName;
  LW.KitSetup = function (book, kit, hero) {
    const from = kit.from.map(entry), stored = hero.stored || [];
    const kinds = (x) => (x.meal ? 'backpack' : LW.itemKind(x.item));
    const count = (kind, list) => list.filter((x) => kinds(x) === kind).reduce((t, x) => t + (x.meal || x.n), 0);
    return {
      book, kit, hero, from, stored, limit: LW.specialLimit(hero),
      gifts: kit.give.map(entry).filter((g) => g.meal || !LW.hasItem(hero, g.item)),
      had: kit.give.map(entry).filter((g) => !g.meal && LW.hasItem(hero, g.item)),
      store: kit.store && stored.length + hero.special.length > 0,
      chosen: new Set(), dropW: new Set(), leave: new Set(), fetch: new Set(), draw: 0, roll: null,
      rollGold(n = LW.rand10()) { if (this.roll == null) this.roll = n; return this.roll; },
      /* the Belt Pouch after the book's 10 + the roll, what is over its 50, and the gold at the Monastery */
      gold() {
        const all = hero.gold + (kit.gold || 10) + (this.roll || 0), purse = Math.min(Math.floor(LW.POUCH - (LW.purseWorth(hero) - hero.gold) + 1e-9), all), over = all - purse;
        return { purse, over, bank: (hero.storedGold || 0) + (kit.storeGold ? over : 0) };
      },
      picks() { return [...this.chosen].map((i) => from[i]); },
      totals() {
        const p = this.picks();
        return {
          weapon: hero.weapons.length - this.dropW.size + count('weapon', p),
          backpack: hero.backpack.length + hero.meals + count('backpack', [...this.gifts, ...p]), // the Grand Master series keeps his
          special: hero.special.length - this.leave.size + this.fetch.size + count('special', [...this.gifts, ...p]),
        };
      },
      problems() {
        const t = this.totals(), out = [];
        if (t.weapon > LW.MAX_WEAPONS) out.push('Two Weapons at most: leave one behind.');
        if (t.backpack > LW.backpackMax(hero)) out.push(`${LW.backpackMax(hero)} Backpack Items at most, Meals included.`);
        if (t.special > this.limit) out.push(`${this.limit} Special Items at most: leave some at the Monastery.`);
        return out;
      },
      // a Special Item he has (and is not leaving behind) is not offered twice, unless it comes several at a time
      held(i) { const x = from[i]; return !x.meal && x.n === 1 && kinds(x) === 'special' && hero.special.some((s, j) => s === x.item && !this.leave.has(j)); },
      canChoose(i) { return this.chosen.has(i) || (this.chosen.size < kit.choose && !this.held(i)); },
      flip(set, i) { if (set.has(i)) set.delete(i); else set.add(i); },
      choose(i) { if (this.canChoose(i)) this.flip(this.chosen, i); },
      canDraw(by) { const g = this.gold(); return by < 0 ? this.draw > 0 : this.roll != null && this.draw < g.bank && g.purse + this.draw < 50; },
      auto() {
        this.rollGold();
        const left = from.map((x, i) => i).filter((i) => !this.chosen.has(i) && !this.held(i));
        while (this.chosen.size < kit.choose && left.length) {
          const i = left.splice(Math.floor(Math.random() * left.length), 1)[0];
          this.chosen.add(i); if (this.problems().length) this.chosen.delete(i);
        }
      },
      ready() { return this.roll != null && !this.problems().length; },
      finish() {
        const g = this.gold(), picks = this.picks();
        [...this.dropW].sort((x, y) => y - x).forEach((i) => hero.weapons.splice(i, 1));
        const left = [...this.leave].map((i) => hero.special[i]), taken = [...this.fetch].map((i) => stored[i]);
        left.forEach((s) => LW.dropItem(hero, s));
        hero.stored = [...stored.filter((s, i) => !this.fetch.has(i)), ...left];
        if (!hero.stored.length) delete hero.stored;
        [...taken, ...[...this.gifts, ...picks].flatMap((x) => (x.meal ? [] : Array(x.n).fill(x.item)))].forEach((id) => {
          LW.putItem(hero, id);
          if (id === 'quiver') hero.arrows = LW.MAX_ARROWS; // a Quiver comes full
        });
        hero.meals += [...this.gifts, ...picks].reduce((t, x) => t + (x.meal || 0), 0);
        hero.gold = g.purse + this.draw;
        if (g.bank - this.draw) hero.storedGold = g.bank - this.draw; else delete hero.storedGold;
        return hero;
      },
    };
  };
})();
