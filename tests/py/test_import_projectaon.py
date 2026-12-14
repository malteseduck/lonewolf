"""tools/import_projectaon.py is a script, not a module: it parses a book when run. The tests copy it into
a temporary tools/ folder (so the data/ and assets/ it builds its paths from are temporary too), run it
with runpy against a tiny made-up book, and read both its parser functions (the returned namespace) and
the files it wrote. The sections below are stand-ins written for the tests, in Project Aon's markup shape."""
import json
import os
import runpy
import shutil
import sys

import pytest

SRC = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'tools', 'import_projectaon.py'))
FIN = {999: '<p>Fin.</p>'}  # the highest-numbered section is the book's victory; tests keep it out of the way


def page(body):
    return '<html><body><div class="maintext">' + body + '</div><p id="page-navigation"></p></body></html>'


def choice(text, to):
    return f'<p class="choice">{text} <a href="sect{to}.htm">{to}</a>.</p>'


def foe(name, cs, ep):
    return (f'<p class="combat">{name}: <span class="cs">COMBAT SKILL</span> {cs} '
            f'<span class="ep">ENDURANCE</span> {ep}</p>')


def test_a_finished_map_is_baked_and_named(tmp_path):
    from PIL import Image
    d = tmp_path / 'data' / 'projectaon' / '02fotw'
    d.mkdir(parents=True)
    Image.new('RGB', (64, 48), (150, 140, 120)).save(d / 'map-4k.webp')
    run_importer(tmp_path, sections={1: '<p>Go.</p>' + choice('Go on', 999)})
    assert (d / 'map-sepia.webp').exists()
    assert 'map-sepia.webp' in (d / 'book.js').read_text(encoding='utf-8')


def test_a_book_with_only_the_scan_names_the_scan(tmp_path):
    run_importer(tmp_path, sections={1: '<p>Go.</p>' + choice('Go on', 999)})
    d = tmp_path / 'data' / 'projectaon' / '02fotw'
    assert not (d / 'map-sepia.webp').exists()
    assert 'map.png' in (d / 'book.js').read_text(encoding='utf-8')


def run_importer(root, book='02fotw', sections=None, extra=None, plates=None, fin=True):
    """Run a copy of the importer inside root; returns its namespace. Writes only under root."""
    tools = root / 'tools'
    tools.mkdir(parents=True, exist_ok=True)
    script = tools / 'import_projectaon.py'
    shutil.copyfile(SRC, script)
    d = root / 'data' / 'projectaon' / book
    d.mkdir(parents=True, exist_ok=True)
    pages = dict(sections or {})
    if fin:
        pages.update(FIN)
    for n, body in pages.items():
        (d / f'sect{n}.htm').write_text(page(body), encoding='utf-8')
    for name, text in (extra or {}).items():
        (d / name).write_text(text, encoding='utf-8')
    pl = root / 'assets' / 'plates'
    pl.mkdir(parents=True, exist_ok=True)
    (pl / 'plates.json').write_text(json.dumps({'plates': plates or []}), encoding='utf-8')
    with pytest.MonkeyPatch.context() as mp:
        mp.setattr(sys, 'argv', [str(script), book])
        return runpy.run_path(str(script))


def secs(tmp_path, sections, **kw):
    return run_importer(tmp_path, sections=sections, **kw)['sections']


# ---- the parser functions, by series (the series follows the book code) ----
@pytest.fixture(scope='module')
def kai(tmp_path_factory):
    return run_importer(tmp_path_factory.mktemp('kai'), '01fftd')


@pytest.fixture(scope='module')
def magnakai(tmp_path_factory):
    return run_importer(tmp_path_factory.mktemp('mk'), '06tkot')


@pytest.fixture(scope='module')
def grand(tmp_path_factory):
    return run_importer(tmp_path_factory.mktemp('gm'), '13tplor')




# plain / lines / sentences
def test_a_death_the_print_left_unmarked_is_an_ending(tmp_path):
    s = secs(tmp_path, {253: '<p>A stand-in ending.</p>', 254: '<p>A stand-in stop.</p>'}, book='29tsoc')
    assert s['253']['end'] == 'death'
    assert 'end' not in s['254']  # only the section listed; the report still names any other


def test_book_24s_unmarked_deaths_are_endings(tmp_path):
    # the mission won at the cost of his life, printed as plain paragraphs
    ids = (41, 42, 111, 267, 300, 350)  # 350, the highest, is the victory
    s = secs(tmp_path, {n: '<p>A stand-in ending.</p>' for n in ids}, book='24rw')
    assert [s[str(n)].get('end') for n in ids[:5]] == [None] + ['death'] * 4


def test_plain_strips_tags_entities_and_footnote_marks(kai):
    p = kai['plain']
    assert p('<i>Hello</i>&nbsp;  &amp; <b>bye</b>\n now') == 'Hello & bye now'
    assert p('Word<sup> <a href="#s1-foot" id="x">1</a> </sup> after') == 'Word after'
    # a superscript that is not a footnote mark keeps its text
    assert p('x<sup>2</sup>') == 'x2'








# disc_list




# condition
@pytest.mark.parametrize('text,expect', [
    ('have the Kai Discipline of Hunting', {'disc': ['hunting']}),
    ('possess the Magnakai Discipline of either Tracking or Sixth Sense', {'disc': ['tracking', 'sixthSense']}),
    ('have the Discipline of both Camouflage and Hunting', {'disc': ['camouflage', 'hunting'], 'every': True}),
    ('have reached the Kai rank of Guardian', {'rank': 7}),
    ('have reached the Kai rank of Guardian or higher', {'rank': 7}),
    ('have attained the Magnakai rank of Primate', {'rank': 4}),
    ('have completed the Lore-circle of Fire', {'circle': ['Circle of Fire']}),
    ('have completed the Lore-circles of Fire and Light', {'circle': ['Circle of Fire', 'Circle of Light']}),
    ('possess the Lore-circle of the Spirit', {'circle': ['Circle of the Spirit']}),
    ('have the Kai Discipline of Hunting (you possess 8 Kai Disciplines)', {'disc': ['hunting']}),
    ('have the Kai Discipline of Hunting and have reached the Kai rank of Guardian', {'disc': ['hunting'], 'rank': 7}),
    ('have the Kai Discipline of Hunting and also have completed the Lore-circle of Light', {'disc': ['hunting'], 'circle': ['Circle of Light']}),
    ('your current ENDURANCE point total is less than 10', {'ep': [-99, 9]}),
    ('your ENDURANCE points total is now 20 or more', {'ep': [20, 99]}),
    ('your ENDURANCE point total is more than 5', {'ep': [6, 99]}),
    ('your ENDURANCE point total is 8 or less', {'ep': [-99, 8]}),
    ('your ENDURANCE point total is below 4', {'ep': [-99, 3]}),
])
def test_condition_reads_disciplines_ranks_circles_and_endurance(kai, text, expect):
    assert kai['condition'](text) == expect








# gate
@pytest.mark.parametrize('text,expect', [
    ('If you have the Kai Discipline of Hunting, turn to 5.', {'disc': 'hunting'}),
    ('If you possess the Kai Discipline of Hunting turn to 5.', {'disc': 'hunting'}),
    ('If you have the Kai Discipline of Tracking or Sixth Sense, turn to 5.', {'disc': ['tracking', 'sixthSense']}),
    ('If you have the Kai Discipline of both Camouflage and Hunting, turn to 5.', {'disc': ['camouflage', 'hunting'], 'every': True}),
    ('If you have reached the Kai rank of Guardian, turn to 9.', {'rank': 7}),
    ('If you have completed the Lore-circle of Fire, turn to 3.', {'circle': ['Circle of Fire']}),
    ('If you have the Kai Discipline of Hunting or have reached the Kai rank of Primate, turn to 8.',
     {'any': [{'disc': 'hunting'}, {'rank': 4}]}),
    ('If you wish to use the Kai Discipline of Hunting, turn to 7.', {'disc': 'hunting'}),
    ('If you have the Kai Discipline of Hunting and wish to go left, turn to 7.', {'disc': 'hunting'}),
    # a list of three: the comma inside it is not the end of the condition
    ('If you have the Kai Disciplines of Tracking, Hunting, or Sixth Sense, turn to 2.', {'disc': ['tracking', 'hunting', 'sixthSense']}),
    ('If you have the Kai Discipline of Hunting and you have reached the Kai rank of Guardian, turn to 9.', {'disc': 'hunting', 'rank': 7}),
])
def test_gate_reads_the_condition_before_the_comma(kai, text, expect):
    assert kai['gate'](text) == expect


@pytest.mark.parametrize('text', [
    'If you do not have the Kai Discipline of Hunting, turn to 5.',
    'If you have yet to complete the Lore-circle of Fire, turn to 5.',
    'If you have neither the Kai Discipline of Hunting nor Tracking, turn to 5.',
    'If you have the Kai Discipline of Hunting or have a Sword, turn to 8.',
    'If you wish to enter the door, turn to 5.',
    'If you have a Sword, turn to 5.',
    'Turn to 5.',
    'If you have the Kai Discipline of Swimming, turn to 5.',
])
def test_gate_leaves_negative_or_unreadable_choices_open(kai, text):
    assert kai['gate'](text) is None


def test_gate_treats_a_contraction_as_negative(kai):
    assert kai['gate']("If you haven't the Kai Discipline of Hunting, turn to 5.") is None






# as_int / span


@pytest.mark.parametrize('text,expect', [
    ('If the number you have picked is 0–4, turn to 9.', [0, 4]),
    ('If the number you have picked is 0-4, turn to 9.', [0, 4]),
    ('If the number you have picked is 0—4, turn to 9.', [0, 4]),  # an em dash
    ('If your total is −2–+3, turn to 9.', [-2, 3]),
    ('If your total is 5 or more, turn to 9.', [5, 99]),
    ('If the score is 7 or higher, turn to 9.', [7, 99]),
    ('If your total is 4 or less, turn to 9.', [-99, 4]),
    ('If your total is 4 or lower, turn to 9.', [-99, 4]),
    ('If the number picked is below 7, turn to 9.', [-99, 6]),
    ('If the total is less than 7, turn to 9.', [-99, 6]),
    ('If the total is above 6, turn to 9.', [7, 99]),
    ('If the total is more than 6, turn to 9.', [7, 99]),
    ('If the number is 0, turn to 9.', [0, 0]),
    ('If the number you pick is 3, turn to 9.', [3, 3]),
    ('If the total is 10–12, turn to 9.', [10, 12]),
])
def test_span_reads_the_random_number_range(kai, text, expect):
    assert kai['span'](text) == expect




# number_rules / reach




def test_number_rules_reads_discipline_bonus_and_penalty(kai):
    nr = kai['number_rules']
    assert nr('If you have the Kai Discipline of Hunting, add 2 to the number you have picked.') == [
        {'disc': ['hunting'], 'plus': 2}]
    assert nr('If you have the Kai Discipline of Hunting, deduct 1 from the number you have picked.') == [
        {'disc': ['hunting'], 'plus': -1}]
    assert nr('If you have reached the Kai rank of Guardian, add 1 to the total.') == [{'rank': 7, 'plus': 1}]
    assert nr('If you have the Kai Discipline of Hunting, add a further 1 to the number.') == [
        {'disc': ['hunting'], 'plus': 1}]
    assert nr('Also, If you have the Kai Discipline of Hunting, add another 1 to the number.') == [
        {'disc': ['hunting'], 'plus': 1}]


def test_number_rules_reads_a_bonus_per_discipline_with_a_condition(magnakai):
    nr = magnakai['number_rules']
    assert nr('If you have the Magnakai Discipline of Invisibility, add 1 to this number for every Magnakai Discipline you possess.') == [
        {'disc': ['invisibility'], 'plus': 1, 'each': 'magnakai', 'over': 0}]
    assert nr('If you have the Magnakai Discipline of Huntmastery add 1 to this number for every Magnakai Discipline you have mastered after the first three.') == [
        {'disc': ['huntmastery'], 'plus': 1, 'each': 'magnakai', 'over': 3}]


def test_gate_reads_a_rank_or_another_discipline(magnakai):
    assert magnakai['gate']('If you possess the Magnakai Discipline of Pathsmanship and have reached the rank of Scion-kai, '
                            'or if you possess the Magnakai Discipline of Animal Control, turn to 325.') == {
        'any': [{'disc': 'pathsmanship', 'rank': 8}, {'disc': 'animalControl'}]}


def test_number_rules_reads_however_if(kai):
    assert kai['number_rules']('However, if you have the Kai Discipline of Hunting, add 1 to the number.') == [
        {'disc': ['hunting'], 'plus': 1}]


def test_grand_master_draw_a_list_after_a_colon_and_endurance_score(grand):
    nr = grand['number_rules']
    assert nr('Now modify your number where appropriate: If you possess Kai-screen add 3. '
              'If your current ENDURANCE score is 20 or higher add 1. '
              'If your current ENDURANCE points score is 19 or lower subtract 1.') == [
        {'disc': ['kaiScreen'], 'plus': 3}, {'ep': [20, 99], 'plus': 1}, {'ep': [-99, 19], 'plus': -1}]


def test_number_rules_reads_a_bonus_with_no_condition(kai):
    assert kai['number_rules']('Pick a number from the Random Number Table and add 3 to the number you have chosen.') == [
        {'plus': 3}]


def test_a_forced_meal_is_read_whatever_the_case_of_meal(tmp_path):
    s = secs(tmp_path, {1: '<p>While you run you must eat a meal or lose 3 ENDURANCE points.</p>' + choice('Turn to', 2),
                        2: '<p>You may eat a meal here if you wish.</p>'})
    assert (s['1'].get('meal'), s['2'].get('meal')) == (True, None)


def test_a_forced_meal_written_as_a_count(tmp_path):
    s = secs(tmp_path, {1: '<p>Unless you possess Grand Huntmastery, you must eat 1 Meal or lose 3 ENDURANCE points.</p>' + choice('Turn to', 2),
                        2: '<p>Unless you possess Grand Huntmastery, you must eat 2 meals or lose 6 ENDURANCE points.</p>' + choice('Turn to', 1)})
    assert (s['1'].get('meal'), s['2'].get('meal')) == (True, 2)   # Book 16's 222 and 112


def test_random_number_auto_with_a_bonus_for_everyone(tmp_path):
    s = secs(tmp_path, {1: '<p>Pick a number from the <a href="random.htm">Random Number Table</a> and add 3 to the '
                        'number you have chosen.</p>' + choice('If your total score is now 3–4, turn to', 2)
                        + choice('If it is 5–12, turn to', 3), 2: '<p>A.</p>', 3: '<p>B.</p>'})
    assert (s['1']['rnt'], s['1']['rntMod'], [c['range'] for c in s['1']['choices']]) == ('auto', [{'plus': 3}], [[3, 4], [5, 12]])


def test_grand_master_draw_with_both_disciplines_adding_more(grand):
    nr = grand['number_rules']
    # either gives 3, both together 7: the any-of rule and an all-of rule for the 4 more
    assert nr('If you possess Kai-alchemy or Magi-magic, add 3 to the number you have chosen '
              '(if you possess both of these Grand Master Disciplines, add 7).') == [
        {'disc': ['kaiAlchemy', 'magiMagic'], 'plus': 3}, {'disc': ['kaiAlchemy', 'magiMagic'], 'every': True, 'plus': 4}]
    assert nr('If you possess Kai-alchemy, add 3 to the number (if you possess both of these, add 7).') is None


@pytest.mark.parametrize('text,expect', [
    ('If you possess mastery of Magi-magic and wish to use it, turn to 5.', {'disc': 'magiMagic'}),
    ('If you wish to use your Magnakai Discipline of Divination in order to detect it, turn to 5.', {'disc': 'divination'}),
    # "the discipline of" in lower case, with a rank (Book 18's 230): the rank alone was read
    ('If you possess the discipline of Magi-magic and have reached the Kai rank of Grand Thane, turn to 5.', {'disc': 'magiMagic', 'rank': 9}),
    # "still alive" goes without saying (Book 18's 345): the rank alone was read
    ('If you are still alive and you possess Grand Nexus and have reached the rank of Sun Knight or higher, turn to 5.', {'disc': 'grandNexus', 'rank': 6}),
    # with an item too (Book 21's 37): the discipline is read, the item is the item table's
    ('If you possess the Grand Master Discipline of Bardsmanship and you possess a lute, turn to 5.', {'disc': 'bardsmanship'}),
    # an item between the discipline and a rank (Book 23's 335): the rank is read too, the item the item table's
    ('If you possess Bardsmanship and a lute and have attained the rank of Sun Knight, turn to 5.', {'disc': 'bardsmanship', 'rank': 6}),
    # or an item instead (Book 27's 130): the discipline alone would shut out a hero with the item, so it stays open
    ('If you possess Animal Mastery or an Eye of Lhaz, turn to 5.', None),
])
def test_grand_master_gate_phrasings(grand, text, expect):
    assert grand['gate'](text) == expect


def test_grand_master_book_14_phrasings(grand):
    # a rank "in the Discipline of X": the rank is the hero's own, so it is the discipline and the rank
    assert grand['gate']('If you have reached the rank of Kai Grand Guardian in the Discipline of Grand Huntmastery, '
                         'turn to 22.') == {'disc': 'grandHuntmastery', 'rank': 5}
    # "the skill of X"; "your ENDURANCE is ..." with no "score" or "total"
    assert grand['number_rules']('If you have the skill of Grand Pathsmanship, add 3 to the number you have picked.') == [
        {'disc': ['grandPathsmanship'], 'plus': 3}]
    assert grand['number_rules']('If your current ENDURANCE points score is 20 or higher, add 2 to the number you have '
                                 'chosen. If your ENDURANCE is less than 10, deduct 2.') == [
        {'ep': [20, 99], 'plus': 2}, {'ep': [-99, 9], 'plus': -2}]


def test_grand_master_immunity_and_drain(tmp_path):
    s = secs(tmp_path, {
        1: '<p>This creature is immune to all forms of psychic attack.</p>' + foe('Rat', 1, 1),
        2: '<p>Unless you possess the Discipline of Kai-screen, deduct 2 ENDURANCE points every round you are in combat.</p>'
           + foe('Rat', 1, 1),
        3: '<p>This creature is immune to Mindblast and Psi-surge, and suffers only half-damage resulting from the use '
           'of Kai-surge.</p>' + foe('Rat', 1, 1)}, book='14tcok')
    assert s['1']['combat']['enemies'][0]['immune'] is True
    assert s['2']['combat']['enemies'][0]['drain'] == 2
    assert s['3']['combat']['enemies'][0]['immune'] == 'psi'   # Kai-surge still gets through; its halving is the item table's


def test_immune_to_mindblast_and_psi_surge_but_vulnerable_to_kai_surge(tmp_path):
    s = secs(tmp_path, {1: '<p>The druid is immune to Mindblast and Psi-surge, but he is vulnerable to Kai-surge and '
                           'Kai-blast.</p>' + foe('Rat', 1, 1)}, book='16tlov')
    assert s['1']['combat']['enemies'][0]['immune'] == 'psi'   # Book 16's Cadak


def test_immune_to_all_psychic_attack_except_kai_surge(tmp_path):
    s = secs(tmp_path, {1: '<p>These beings are immune to all forms of psychic attack, except Kai-surge and '
                           'Kai-blast.</p>' + foe('Rat', 1, 1)}, book='17tdoi')
    assert s['1']['combat']['enemies'][0]['immune'] == 'psi'   # Book 17's undead: Kai-surge still works


def test_immune_to_mindblast_but_not_kai_surge(tmp_path):
    s = secs(tmp_path, {1: '<p>This creature is immune to Mindblast (but not Kai-surge).</p>' + foe('Rat', 1, 1)}, book='21votm')
    assert s['1']['combat']['enemies'][0]['immune'] == 'mindblast'   # Book 21: was read as immune to all, shutting out Kai-surge


def test_immune_to_your_level_of_psychic_attack(tmp_path):
    s = secs(tmp_path, {1: '<p>This creature is immune to your level of psychic attack.</p>' + foe('Rat', 1, 1),
                        2: '<p>This creature is normally immune to your level of psychic attack. However, a draught '
                           'lets you use Kai-surge to full effect.</p>' + foe('Rat', 1, 1)}, book='24rw')
    assert s['1']['combat']['enemies'][0]['immune'] is True     # Book 24's 75, 154
    assert 'immune' not in s['2']['combat']['enemies'][0]       # Book 24's 136: not this time


def test_immune_to_psychic_attack(tmp_path):
    s = secs(tmp_path, {1: '<p>This possessed creature is immune to psychic attack.</p>' + foe('Rat', 1, 1)}, book='25totw')
    assert s['1']['combat']['enemies'][0]['immune'] is True     # Book 25's 140, 172, 187, 222


def test_combat_skill_penalty_if_you_do_not_possess_a_discipline(tmp_path):
    s = secs(tmp_path, {1: '<p>However, if you do not possess the Discipline of Kai-screen, you must reduce your COMBAT '
                           'SKILL by 3 (for the duration of this combat only).</p>' + foe('Rat', 1, 1)}, book='24rw')
    c = s['1']['combat']
    assert (c['csMod'], c['csUnless'], 'csIf' in c) == (-3, {'disc': ['kaiScreen']}, False)   # Book 24's 136


def test_number_rules_reads_a_penalty_he_must_take(grand):
    assert grand['number_rules']('If your current ENDURANCE score is 20 or higher, you may add 2. '
                                 'If your current ENDURANCE score is 10 or lower, you must deduct 2.') == [
        {'ep': [20, 99], 'plus': 2}, {'ep': [-99, 10], 'plus': -2}]   # Book 21's 98


def test_immune_to_the_effects_of_mindblast_and_psi_surge_with_kai_surge_lessened(tmp_path):
    s = secs(tmp_path, {
        1: '<p>The beast is immune to the effects of Mindblast and Psi-surge. If you choose to use Kai-surge, add only '
           '1 point to your COMBAT SKILL.</p>' + foe('Rat', 1, 1),
        2: '<p>The beast is immune to the effects of Mindblast.</p>' + foe('Rat', 1, 1)}, book='15tdc')
    assert s['1']['combat']['enemies'][0]['immune'] == 'psi'   # Kai-surge's smaller bonus is the item table's
    assert s['2']['combat']['enemies'][0]['immune'] is True


def test_grand_master_draw_on_rank(grand):
    nr = grand['number_rules']
    assert nr('If your present Kai rank is Grand Guardian or higher, add 1.') == [{'rank': 5, 'plus': 1}]
    assert nr('If your present ENDURANCE points score is 20 or higher, add 2 to the number you have picked.') == [
        {'ep': [20, 99], 'plus': 2}]
    # one rank's bonus in place of the lower one's: the higher rank adds the difference on top
    assert nr('If you have reached the rank of Kai Grand Guardian, add 1. If you have reached the rank of Sun Knight, '
              'add 2. These bonuses are not cumulative (i.e. if you hold the rank of Sun Knight, you add just 2 not 3).') == [
        {'rank': 5, 'plus': 1}, {'rank': 6, 'plus': 1}]
    assert nr('For every level of Kai rank you have attained above Kai Grand Master Superior, add 1 to the number '
              'you have picked.') == [{'plus': 1, 'each': 'grandmaster', 'over': 2}]


def test_grand_master_draw_book_16_phrasings(grand):
    nr = grand['number_rules']
    # the rank's levels named every way, with or without a condition, before or after the "add"
    for s in ('For every Grand Master rank you have attained above that of Sun Knight, add 2 to the number you have picked.',
              'For every level of Kai rank you have attained above the rank of Sun Knight, add 2 to the number you have picked.',
              'Also, for every level of Kai Mastery you have attained above the rank of Sun Knight, add 2.'):
        assert nr(s) == [{'plus': 2, 'each': 'grandmaster', 'over': 6}], s
    assert nr('If you possess Grand Nexus, for every level you have attained above the rank of Sun Knight add 1 to the '
              'number you have picked.') == [{'disc': ['grandNexus'], 'plus': 1, 'each': 'grandmaster', 'over': 6}]
    assert nr('If you have Grand Nexus, add 1 for every Kai level you are above the rank of Sun Knight to the number you '
              'have picked.') == [{'disc': ['grandNexus'], 'plus': 1, 'each': 'grandmaster', 'over': 6}]
    # rules joined by semicolons are read one by one; a "you" missing from "If have" is taken as written
    assert nr('Also, if you possess Kai-surge, add 2; and if you possess Assimilance, add 1.') == [
        {'disc': ['kaiSurge'], 'plus': 2}, {'disc': ['assimilance'], 'plus': 1}]
    assert nr('Also, if your current ENDURANCE points total is 12 or more, add 1; if your current ENDURANCE points total '
              'is 11 or less, deduct 1.') == [{'ep': [12, 99], 'plus': 1}, {'ep': [-99, 11], 'plus': -1}]
    assert nr('If have the Grand Master Discipline of Assimilance, add 2 to the number you have picked.') == [
        {'disc': ['assimilance'], 'plus': 2}]
    # an item among them still leaves the draw unread
    assert nr('Also, if you possess Assimilance, add 1; if you possess a Lantern, deduct 2.') is None


def test_grand_master_draw_book_17_phrasings(grand):
    nr = grand['number_rules']
    # "If you ENDURANCE score ...": the "r" missing from the print
    assert nr('If you ENDURANCE score is 24 or higher, add 1.') == [{'ep': [24, 99], 'plus': 1}]
    # either gives 1, both "you may add 3": both together make 3, an all-of rule for the 2 more
    assert nr('If you possess either Grand Huntmastery or Grand Pathsmanship, add 1 to the number you have picked. '
              'If you possess both of these Grand Master Disciplines, you may add 3.') == [
        {'disc': ['grandHuntmastery', 'grandPathsmanship'], 'plus': 1},
        {'disc': ['grandHuntmastery', 'grandPathsmanship'], 'every': True, 'plus': 2}]
    # with no either-of before it, "both of these" names nothing
    assert nr('If you possess Grand Nexus, add 1. If you possess both of these, you may add 3.') is None
    # "as well" may lean on the rule before it: not read
    assert nr('If you possess Grand Pathsmanship, add 1. If you possess Grand Nexus as well, add 1.') is None


def test_grand_master_draw_book_18_phrasings(grand):
    nr = grand['number_rules']
    # the last of a list of bonuses opening with "And"
    assert nr('If you possess Grand Nexus, add 2. And if you possess Telegnosis, add 1.') == [
        {'disc': ['grandNexus'], 'plus': 2}, {'disc': ['telegnosis'], 'plus': 1}]
    # an item among the conditions is still not read
    assert nr('If you possess a Lantern, add 2. And if you possess Telegnosis, add 1.') is None


def test_grand_master_book_19_phrasings(grand, tmp_path):
    nr = grand['number_rules']
    # a rank's name with its "Kai" added or left off: "Kai Grand Crown" is Grand Crown, "Grand Guardian" Kai Grand Guardian
    assert grand['gate']('If you possess Kai-screen and have attained the rank of Kai Grand Crown, turn to 5.') == {
        'disc': 'kaiScreen', 'rank': 10}
    assert nr('For every level of Kai rank you have attained above that of Grand Guardian, add 1 to the number you have '
              'picked.') == [{'plus': 1, 'each': 'grandmaster', 'over': 5}]
    # "that you have", "you have so far attained", and the "add" first with "to the number" before "for every"
    for s in ('For every level of Kai rank that you have attained above the rank of Kai Grand Guardian, add 1 to the number '
              'you have chosen.',
              'For every level of Kai rank you have so far attained above the rank of Kai Grand Guardian, add 1.',
              'Add 1 to the number you have picked for every level of Kai Mastery you have attained above the rank of Kai '
              'Grand Guardian.',
              'You may add 1 to this number for every level of Kai rank you have attained above the rank of Kai Grand '
              'Guardian.',  # Book 24's 321
              'For every level of Kai rank you have achieved, above that of Kai Grand Guardian, add an additional 1.'):
        assert nr(s) == [{'plus': 1, 'each': 'grandmaster', 'over': 5}], s  # the last, Book 27's 51, 266
    # a cap on the bonus is not something a rule can hold: the draw stays free
    assert nr('For every level of Kai rank you have attained above the rank of Sun Knight, add 1 to the number you have '
              'picked. (The most you may add is 4.)') is None
    # "your Discipline of X" in a wish to use it
    assert grand['gate']('If you wish to use your Discipline of Magi-magic again, turn to 5.') == {'disc': 'magiMagic'}
    assert grand['gate']('If you wish to use your Kai-alchemy once more, turn to 5.') == {'disc': 'kaiAlchemy'}   # Book 25's 44
    # an item first, then the discipline, the rank after a comma (Book 26's 32): the discipline and rank read, the item the table's
    g = grand['gate']
    assert g('If you possess a Lantern and Magi-magic, and have reached the rank of Kai Grand Guardian (or higher), turn to 5.') == {
        'disc': 'magiMagic', 'rank': 5}
    assert g('If you possess a Lantern and Magi-magic, turn to 5.') == {'disc': 'magiMagic'}
    assert g('If you possess a Lantern or Magi-magic, turn to 5.') is None   # the item instead: open
    # a rank, then an item (Book 28's 248): the rank read, the item the table's; not a discipline after the "and"
    assert g('If you have reached the rank of Kai Grand Guardian and possess the Lantern, turn to 5.') == {'rank': 5}
    assert g('If you have reached the rank of Kai Grand Guardian and possess a Lantern, turn to 5.') == {'rank': 5}
    assert g('If you have reached the rank of Kai Grand Guardian or possess the Lantern, turn to 5.') is None
    # a list, the rank in its middle (Book 26's 83, 250): read, not dropped; but not when the list's last word is "or"
    assert g('If you possess Magi-magic, have attained the rank of Kai Grand Guardian or higher, and you now wish to use it, '
             'turn to 5.') == {'disc': 'magiMagic', 'rank': 5}
    assert g('If you possess Magi-magic, have attained the rank of Kai Grand Guardian, or you possess a Lantern, turn to 5.') is None
    # either, after a comma: not the discipline alone, which would shut out a hero with the rank
    assert g('If you possess Magi-magic, or have reached the rank of Kai Grand Guardian, turn to 5.') == {
        'any': [{'disc': 'magiMagic'}, {'rank': 5}]}
    # "As you possess X, add N" (Book 26's 155): the same bonus as "If you possess X"
    assert grand['number_rules']('As you possess Assimilance, add 2 to the number you have picked.') == [
        {'disc': ['assimilance'], 'plus': 2}]
    # the discipline's kind named in full, "the Kai Grand Master Discipline of X" and "Kai Grand Mastery of X"
    # (Book 29's 237, 347, 102); "this Kai Grand Master Discipline" after it stays open, being a negative
    assert g('If you possess the Kai Grand Master Discipline of Magi-magic, turn to 5.') == {'disc': 'magiMagic'}
    assert g('If you possess Kai Grand Mastery of Magi-magic, turn to 5.') == {'disc': 'magiMagic'}
    assert g('If you do not possess this Kai Grand Master Discipline, turn to 6.') is None
    assert grand['cs_rule']('If you possess the Kai Grand Master Discipline of Magi-magic, add 2 to your COMBAT SKILL '
                            'for the duration of this fight.') == (2, {'disc': ['magiMagic']}, None)
    # a draw the print forgot to link to the table is still a draw, its number counting (no ranges): free
    s = secs(tmp_path, {1: '<p>Pick a number from the Random Number (0=10). You lose that many ENDURANCE points.</p>'
                           + choice('Turn to', 2), 2: '<p>A.</p>'}, book='19wb')
    assert s['1']['rnt'] == 'free'


def test_grand_master_draw_book_20_phrasings(grand):
    nr = grand['number_rules']
    # an either-of with a comma before its "or"
    assert nr('If you possess Grand Nexus, or Telegnosis, add 1.') == [{'disc': ['grandNexus', 'telegnosis'], 'plus': 1}]
    # the "add" first, the condition after it
    assert nr('You may also add 2 if you possess Telegnosis.') == [{'disc': ['telegnosis'], 'plus': 2}]
    assert nr('You may also add 2 if you possess a Lantern.') is None
    # "add a further N", "you may add" after the per-rank lead
    for s in ('Also, for every level of Kai Mastery you have attained above the rank of Kai Grand Guardian, add a further 1.',
              'Also, for every level of Kai rank you have attained above the rank of Sun Knight, you may add a further 1.'):
        got = nr(s)
        assert got and got[0]['plus'] == 1 and got[0]['each'] == 'grandmaster', s
    # a rank gate on "your current level of Kai rank": "or higher" read; "or lower" and "between" have no minimum to hold
    g = grand['gate']
    assert g('If your current level of Kai rank is Sun Thane or higher, turn to 5.') == {'rank': 8}
    assert g('If your current level of Kai rank is Sun Thane or lower, turn to 5.') is None
    assert g('If your current level of Kai rank is between Sun Lord and Sun Thane, turn to 5.') is None
    assert g('If your ENDURANCE score is 10 or more, turn to 5.') is None  # not a gate the choice can hold
    # "achieved the rank": the rank kept beside the discipline, not dropped
    assert g('If you possess the Discipline of Grand Nexus and have achieved the rank of Sun Thane, turn to 5.') == {
        'disc': 'grandNexus', 'rank': 8}
    assert g('If you have achieved the Kai rank of Sun Thane, turn to 5.') == {'rank': 8}


@pytest.mark.parametrize('text,expect', [
    ('If the number you have picked is 0 or 1, turn to 9.', [0, 1]),
    ('If the number you have picked is 0 or 5, turn to 9.', None),   # not a range
])
def test_span_reads_two_neighbouring_numbers(kai, text, expect):
    assert kai['span'](text) == expect


def test_cs_rule_a_penalty_from_the_foes_weapons_is_for_the_whole_fight(kai):
    assert kai['cs_rule']("Due to the length of your enemies’ weapons, you must reduce your COMBAT SKILL by 4 "
                          'for the duration of this combat.') == (-4, None, None)
    assert kai['cs_rule']('If your weapon is a Spear, reduce your COMBAT SKILL by 4.') is None
















# cs_rule
@pytest.mark.parametrize('text,expect', [
    ('If you have the Kai Discipline of Mindshield, you may add 2 to your COMBAT SKILL.',
     (2, {'disc': ['mindshield']}, None)),
    ('If you have the Kai Discipline of Mindshield you may add 2 to your COMBAT SKILL.',
     (2, {'disc': ['mindshield']}, None)),
    ('Unless you have the Kai Discipline of Camouflage, deduct 2 from your COMBAT SKILL.',
     (-2, None, {'disc': ['camouflage']})),
    ('Deduct 2 from your COMBAT SKILL for this fight.', (-2, None, None)),
    ('Increase your COMBAT SKILL by 3.', (3, None, None)),
    ('Subtract 1 from your COMBAT SKILL.', (-1, None, None)),
    ('Add an additional 1 to your COMBAT SKILL.', (1, None, None)),
    ('If you have reached the Kai rank of Guardian, reduce your COMBAT SKILL by 2.', (-2, {'rank': 7}, None)),
    # a plus sign before the figure (Book 27's 37, 186, 297)
    ('You may add +2 to your COMBAT SKILL for the duration of this fight, for your allies are helping you.', (2, None, None)),
    # a reason given with "because", its "while" no condition (Book 28's 39)
    ('You must reduce your COMBAT SKILL by 4 for the duration of this fight, because of the trouble you have while climbing.',
     (-4, None, None)),
    # the rule after a shout that ends in a closing quote, not one sentence with it (Book 28's 63)
    ('‘Charge, if you dare!’ You may add 3 to your COMBAT SKILL for the duration of this combat.', (3, None, None)),
    ("'Hold, when I say!' You may add 3 to your COMBAT SKILL.", (3, None, None)),
])
def test_cs_rule_reads_a_whole_fight_adjustment(kai, text, expect):
    assert kai['cs_rule'](text) == expect




# ---- the whole run ----
def test_choices_with_gates_and_several_links(tmp_path):
    s = secs(tmp_path, {
        1: '<p>A crossroads.</p>'
           + choice('If you have the Kai Discipline of Hunting, turn to', 2)
           + choice('If you do not, turn to', 3)
           + '<p class="choice">Or go <a href="sect4.htm">4</a> or <a href="sect5.htm">5</a>.</p>',
        2: '<p>x</p>', 3: '<p>y</p>', 4: '<p>z</p>', 5: '<p>w</p>'})
    c = s['1']['choices']
    assert [x['to'] for x in c] == ['2', '3', '4', '5']
    assert c[0]['need'] == {'disc': 'hunting'}
    assert c[0]['text'] == 'If you have the Kai Discipline of Hunting, turn to 2.'
    assert 'need' not in c[1] and 'need' not in c[2]
    assert c[2]['text'] == c[3]['text']          # one paragraph, one choice per link
    assert all('range' not in x for x in c)      # no Random Number here
    assert s['1']['text'] == ['A crossroads.']


def test_lists_signposts_and_tables_are_list_lines(tmp_path):
    s = secs(tmp_path, {
        1: '<p>A shop.</p><div class="signpost">Sword &#8212; 4<br/>Dagger &#8212; 2</div><p>Buy.</p>',
        2: '<p>Wares:</p><ul><li>Rope</li><li>Lamp</li></ul><ul class="unbulleted"><li>Cloak</li></ul>',
        3: '<p>Prices:</p><table class="table"><tr><th>Item</th><th>Cost</th></tr>'
           '<tr><td>Mace</td><td>3</td></tr></table>',
        4: '<p>It reads:</p><div class="signpost">INN</div>'})
    assert s['1']['text'] == ['A shop.', 'Sword — 4', 'Dagger — 2', 'Buy.'] and s['1']['list'] == [1, 2]
    assert s['2']['text'] == ['Wares:', '– Rope', '– Lamp', 'Cloak'] and s['2']['list'] == [1, 2, 3]
    assert s['3']['text'] == ['Prices:', 'Item — Cost', 'Mace — 3'] and s['3']['list'] == [1, 2]
    assert s['4']['list'] == [1]
    assert 'list' not in s['999']




def test_endings_deadend_failed_puzzle_victory(tmp_path):
    s = secs(tmp_path, {
        1: '<p>Doom.</p><p class="deadend">Your life ends here.</p>',
        2: '<p>Quest over.</p><p class="choice">Your mission has failed.</p>',
        3: '<p>Answer.</p><p class="puzzle">What is the number?</p>',
        4: '<p>Odd.</p><p class="choice">No way on.</p>' + choice('Turn to', 999),
        5: '<p>Nothing.</p>'})
    assert s['1']['end'] == 'death' and s['1']['text'] == ['Doom.', 'Your life ends here.']
    assert s['2']['end'] == 'failed' and 'Your mission has failed.' in s['2']['text']
    assert s['3']['puzzle'] is True and 'end' not in s['3']
    assert 'end' not in s['4']              # a real way on beside the dead-looking choice
    assert 'end' not in s['5'] and s['5']['choices'] == []
    assert s['999']['end'] == 'victory'


def test_victory_is_the_highest_number_not_the_last_name(tmp_path):
    s = secs(tmp_path, {2: '<p>a</p>', 10: '<p>b</p>'}, fin=False)
    assert s['10']['end'] == 'victory'
    assert 'end' not in s['2']
    assert list(s) == ['2', '10']




def random_page(intro_tail, *choices):
    return ('<p>Pick a number from the <a href="random.htm">Random Number Table</a>.' + intro_tail + '</p>'
            + ''.join(choice(t, to) for t, to in choices))


def test_random_number_auto_when_ranges_cover_every_total_once(tmp_path):
    s = secs(tmp_path, {1: random_page('', ('If your total is 0-4, turn to', 2), ('If it is 5 or more, turn to', 3)),
                        2: '<p>.</p>', 3: '<p>.</p>'})
    sec = s['1']
    assert sec['rnt'] == 'auto' and 'rntMod' not in sec
    assert [c['range'] for c in sec['choices']] == [[0, 4], [5, 99]]


def test_random_number_free_when_a_total_is_not_covered_or_covered_twice(tmp_path):
    s = secs(tmp_path, {
        1: random_page('', ('If your total is 0-4, turn to', 3), ('If it is 6 or more, turn to', 3)),   # 5 is missing
        2: random_page('', ('If your total is 0-5, turn to', 3), ('If it is 5 or more, turn to', 3)),   # 5 twice
        3: '<p>.</p>'})
    for k in '12':
        assert s[k]['rnt'] == 'free'
        assert all('range' not in c for c in s[k]['choices'])   # ranges are dropped when free


def test_random_number_bonus_extends_the_ranges_that_must_be_covered(tmp_path):
    bonus = ' If you have the Kai Discipline of Hunting, add 2 to the number you have picked.'
    s = secs(tmp_path, {
        1: random_page(bonus, ('If the number you have picked is 0-5, turn to', 3), ('If it is 6 or more, turn to', 3)),
        2: random_page(bonus, ('If the number you have picked is 0-5, turn to', 3), ('If it is 6-9, turn to', 3)),  # 10, 11 uncovered
        3: '<p>.</p>'})
    assert s['1']['rnt'] == 'auto'
    assert s['1']['rntMod'] == [{'disc': ['hunting'], 'plus': 2}]
    assert s['2']['rnt'] == 'free' and 'rntMod' not in s['2']










def test_combat_with_evade_after_n_rounds(tmp_path):
    s = secs(tmp_path, {
        1: '<p>A guard attacks.</p>' + foe('Giak Guard', 15, 20)
           + choice('You may evade combat after two rounds, turn to', 2) + choice('If you win, turn to', 3),
        2: '<p>.</p>', 3: '<p>.</p>'})
    assert s['1']['combat'] == {
        'enemies': [{'name': 'Giak Guard', 'cs': 15, 'ep': 20, 'sprite': 'giak'}],
        'evade': {'after': 2, 'to': '2'}}
    assert s['1']['choices'][0]['evade'] is True and 'evade' not in s['1']['choices'][1]
    assert s['1']['text'] == ['A guard attacks.']   # the stat line is not text


@pytest.mark.parametrize('sentence,expect', [
    ('You may evade combat after the first round, turn to', {'after': 1, 'to': '2'}),
    ('You can evade combat after 3 rounds, turn to', {'after': 3, 'to': '2'}),
    ('You may evade this combat after six rounds by turning to', {'after': 6, 'to': '2'}),   # Book 16's 39, 52
    ('You may evade the combat at any time after the third round by turning to', {'after': 3, 'to': '2'}),   # Book 17's 89
    ('You may evade combat at any time after the fourth round by turning to', {'after': 4, 'to': '2'}),   # Book 17's 275
    ('You may evade combat until the beginning of the third round, turn to', {'after': 2, 'to': '2'}),
    ('You may evade combat in the first round only, turn to', {'after': 0, 'to': '2', 'within': 1}),
    ('You may evade combat at any time, turn to', {'after': 0, 'to': '2'}),
    ("You may cease 'combat' at any time, turn to", {'after': 0, 'to': '2'}),
    ('If you wish to avoid combat at any time by running back up the stairs, turn to', {'after': 0, 'to': '2'}),
    ('You may escape from this creature after three rounds of combat by turning to', {'after': 3, 'to': '2'}),   # Book 17's 264
])
def test_evade_timing(tmp_path, sentence, expect):
    s = secs(tmp_path, {1: foe('Rat', 5, 5) + choice(sentence, 2), 2: '<p>.</p>'})
    assert s['1']['combat']['evade'] == expect
    assert s['1']['choices'][0]['evade'] is True   # the way out is not offered again once the fight is won








def test_several_enemies_and_sprites(tmp_path):
    s = secs(tmp_path, {1: foe('Kraan Rider', 12, 18) + foe('Vordak 2', 10, 10) + foe('Doomwolf', 8, 8)})
    assert [(e['name'], e['cs'], e['ep'], e['sprite']) for e in s['1']['combat']['enemies']] == [
        ('Kraan Rider', 12, 18, 'kraan'), ('Vordak 2', 10, 10, 'vordak'), ('Doomwolf', 8, 8, 'emblem')]


def test_mind_immunity_only_for_the_enemies_named(tmp_path):
    s = secs(tmp_path, {
        1: '<p>The Doomwolf is immune to Mindblast.</p>' + foe('Doomwolf', 8, 8) + foe('Giak', 9, 9),
        2: '<p>The enemies are immune to Mindblast.</p>' + foe('Rat', 1, 1) + foe('Bat', 1, 1),
        3: foe('Rat', 1, 1)})
    e1 = s['1']['combat']['enemies']
    assert e1[0]['immune'] is True and 'immune' not in e1[1]
    assert all(e['immune'] is True for e in s['2']['combat']['enemies'])   # none named: all are
    assert 'immune' not in s['3']['combat']['enemies'][0]


def test_immune_to_all_psychic_attacks_is_immune_to_every_mind_attack(tmp_path):
    s = secs(tmp_path, {1: '<p>This creature is immune to all psychic attacks.</p>' + foe('Rat', 1, 1)})
    assert s['1']['combat']['enemies'][0]['immune'] is True




def test_mind_drain_unless_shielded(tmp_path):
    s = secs(tmp_path, {1: '<p>Unless you possess the Kai Discipline of Mindshield, deduct 2 ENDURANCE points every round.</p>'
                        + foe('Rat', 1, 1) + foe('Bat', 1, 1)})
    assert [e['drain'] for e in s['1']['combat']['enemies']] == [2, 2]




def test_combat_skill_adjustment_with_a_discipline_condition(tmp_path):
    s = secs(tmp_path, {
        1: '<p>If you have the Kai Discipline of Mindshield, you may add 2 to your COMBAT SKILL.</p>' + foe('Rat', 1, 1),
        2: '<p>Unless you have the Kai Discipline of Camouflage, deduct 2 from your COMBAT SKILL.</p>' + foe('Rat', 1, 1),
        3: '<p>Deduct 3 from your COMBAT SKILL.</p>' + foe('Rat', 1, 1),
        4: '<p>Deduct 3 from your COMBAT SKILL in the first round.</p>' + foe('Rat', 1, 1)})
    c1, c2, c3, c4 = (s[k]['combat'] for k in '1234')
    assert (c1['csMod'], c1['csIf'], c1['csNote']) == (2, {'disc': ['mindshield']}, 'As the text says')
    assert (c2['csMod'], c2['csUnless'], 'csIf' in c2) == (-2, {'disc': ['camouflage']}, False)
    assert c3['csMod'] == -3 and 'csIf' not in c3 and 'csUnless' not in c3
    assert 'csMod' not in c4


def test_combat_skill_score_increased_for_the_whole_fight(tmp_path):
    s = secs(tmp_path, {
        1: '<p>From the high ground, increase your COMBAT SKILL score by 3 points for the duration of this fight.</p>' + foe('Rat', 1, 1),
        2: '<p>Reduce your COMBAT SKILL score by 3 points for the first round of this combat only.</p>' + foe('Rat', 1, 1)})
    assert s['1']['combat']['csMod'] == 3
    assert 'csMod' not in s['2']['combat']












def book_js(tmp_path, book='02fotw'):
    js = (tmp_path / 'data' / 'projectaon' / book / 'book.js').read_text(encoding='utf-8')
    prefix = '(window.LW = window.LW || {}).BOOKS = Object.assign(window.LW.BOOKS || {}, '
    assert js.startswith(prefix) and js.endswith(');\n')
    return json.loads(js[len(prefix):-3])[book]


def test_book_js_has_the_book_format_fields(tmp_path):
    run_importer(tmp_path, '02fotw', {1: '<p>Hello.</p>' + choice('Turn to', 999)})
    b = book_js(tmp_path)
    assert (b['id'], b['number'], b['series'], b['title']) == ('02fotw', 2, 'kai', 'Fire on the Water')
    assert b['start'] == '1' and b['assets'] == 'data/projectaon/02fotw/' and b['map'] == 'map.png'
    assert b['bonusItem'] is False and b['intro'] == []
    assert set(b['sections']) == {'1', '999'}










def test_index_js_loads_every_imported_book(tmp_path):
    other = tmp_path / 'data' / 'projectaon' / '01fftd'
    other.mkdir(parents=True)
    (other / 'book.js').write_text('x', encoding='utf-8')
    run_importer(tmp_path, '02fotw', {1: '<p>.</p>'})
    idx = (tmp_path / 'data' / 'projectaon' / 'index.js').read_text(encoding='utf-8')
    assert idx.splitlines()[0].startswith('/* written by tools/import_projectaon.py')
    lines = idx.splitlines()[1:]
    assert lines == ["document.write('<script src=\"data/projectaon/01fftd/book.js\"><\\/script>');",
                     "document.write('<script src=\"data/projectaon/02fotw/book.js\"><\\/script>');"]






def test_report_counts_and_ids(tmp_path):
    run_importer(tmp_path, '02fotw', {
        1: '<p>Start.</p>' + choice('Turn to', 2) + choice('Or turn to', 77),
        2: '<p>Stuck.</p>',
        3: '<p>Gone.</p><p class="deadend">Dead.</p>',
        4: '<img src="ill1.png"/>' + foe('Giak', 1, 1) + '<p>You must eat a Meal now.</p>' + choice('Turn to', 999)},
        plates=[{'match': 'giak', 'src': 'x.webp'}], fin=False, extra={'sect5.htm': page('<p>Last.</p>')})
    r = json.loads((tmp_path / 'data' / 'projectaon' / '02fotw' / 'import-report.json').read_text())
    assert r['book'] == '02fotw' and r['sections'] == 5
    assert r['broken_links'] == [['1', '77'], ['4', '999']]
    assert r['no_way_on'] == ['2']
    assert (r['dead_ends'], r['fights'], r['illustrated'], r['forced_meals']) == (1, 1, 1, 1)
    assert (r['enemy_kinds'], r['with_book_plate'], r['from_library'], r['with_none']) == (1, 1, 0, 0)
    assert r['map'] == 'map.png' and r['intro_paragraphs'] == 0
    assert r['gates'] == {'disc': 0, 'rank': 0, 'any': 0, 'circle': 0}








def test_a_door_in_resistance_points_is_an_obstacle(tmp_path):
    # "ENDURANCE (RESISTANCE points) 35": a thing broken down, fought as an enemy (combat kind 'obstacle')
    s = secs(tmp_path, {
        1: '<p>A door.</p><p class="combat">Door: <span class="cs">COMBAT SKILL</span> 13 '
           '<span class="ep">ENDURANCE</span> (RESISTANCE points) 35</p>' + choice('If you break it, turn to', 2),
        2: '<p>.</p>'})
    c = s['1']['combat']
    assert c['enemies'][0]['ep'] == 35 and c['kind'] == 'obstacle'
    assert 'kind' not in secs(tmp_path, {1: foe('Giak', 10, 10) + choice('Turn to', 2), 2: '<p>.</p>'})['1']['combat']


def test_a_contest_in_target_points_is_a_combat_on_points(tmp_path):
    # "ENDURANCE (TARGET points) 50": a contest scored in points on each side, his Endurance untouched
    s = secs(tmp_path, {
        1: '<p>The final.</p><p class="combat">Archer: <span class="cs">COMBAT SKILL</span> 28 '
           '<span class="ep">ENDURANCE</span> (TARGET points) 50</p>' + choice('If you win, turn to', 2),
        2: '<p>.</p>'})
    c = s['1']['combat']
    assert c['enemies'][0]['name'] == 'Archer' and c['enemies'][0]['cs'] == 28 and c['enemies'][0]['ep'] == 50
    assert c['points'] == {'n': 50}


def test_an_upscaled_illustration_beside_the_original_is_named_but_fights_keep_the_original(tmp_path):
    s = secs(tmp_path, {
        1: '<p>A.</p><img src="ill1.png"/><p>B.</p>' + foe('Giak', 10, 10) + choice('Turn to', 2),
        2: '<img src="small1.png"/><p>C.</p>' + choice('Turn to', 3),
        3: '<img src="ill2.png"/><p>D.</p>' + choice('Turn to', 999)},
        extra={'ill1-2x.webp': 'x', 'small1-2x.webp': 'x'})
    assert s['1']['img'] == {'file': 'ill1-2x.webp', 'full': True, 'at': 1}
    assert s['2']['img']['file'] == 'small1-2x.webp' and s['2']['img']['full'] is False
    assert s['3']['img']['file'] == 'ill2.png'  # no upscale beside it
    assert s['1']['combat']['enemies'][0]['art'] == 'ill1.png'  # the fight's plate is inked from the original
