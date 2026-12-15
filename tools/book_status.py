"""Where every book stands in the import: worked out from the files on disk, plus the steps no file
can show, which are kept in docs/book-status.json (committed).

    python tools/book_status.py                      one line per book
    python tools/book_status.py --json               everything, as JSON (what /api/admin/status serves)
    python tools/book_status.py show <book>          one book's steps, each with its evidence
    python tools/book_status.py done <book> <step>   mark a step done (see below)
    python tools/book_status.py undo <book> <step>   take a hand mark back
    python tools/book_status.py checklist            rewrite the table in docs/book-checklist.md

<book> is a code (03tcok) or a number (3). <step> is the checklist's number, 1-9.

Steps 3 and 6 are judgements, so `done` records them (with today's date) in book-status.json;
step 4 is too, once its "Book N" heading is in docs/reference/rules-books.md, and step 7 (the owner's
look at the picture sheet) once every enemy has a picture, upscaled 2x. The other steps are read
from the files, so `done` checks them instead (step 5 runs check_items.mjs first) and exits 1, saying
why, if they are not done. Either way the checklist table is rewritten. Agents finishing a step run
this; the dashboard (tools/admin/) does the same through serve.py.

Prints counts and ids only, never the books' text. See docs/reference/dashboard.md.
"""
import datetime
import glob
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data', 'projectaon')
STATUS = os.path.join(ROOT, 'docs', 'book-status.json')
CHECKLIST = os.path.join(ROOT, 'docs', 'book-checklist.md')
IMPORTER = os.path.join(ROOT, 'tools', 'import_projectaon.py')
PINS = os.path.join(ROOT, 'assets', 'plates', 'approved')  # the fight pictures approved at step 7 (tools/plates_pin.mjs)

# Codes as Project Aon's /en/xhtml/lw/ listing names the folders (read 2026-10-31: Book 29 is its last)
CATALOGUE = [
    ('01fftd', 'Flight from the Dark'), ('02fotw', 'Fire on the Water'), ('03tcok', 'The Caverns of Kalte'),
    ('04tcod', 'The Chasm of Doom'), ('05sots', 'Shadow on the Sand'), ('06tkot', 'The Kingdoms of Terror'),
    ('07cd', 'Castle Death'), ('08tjoh', 'The Jungle of Horrors'), ('09tcof', 'The Cauldron of Fear'),
    ('10tdot', 'The Dungeons of Torgar'), ('11tpot', 'The Prisoners of Time'), ('12tmod', 'The Masters of Darkness'),
    ('13tplor', 'The Plague Lords of Ruel'), ('14tcok', 'The Captives of Kaag'), ('15tdc', 'The Darke Crusade'),
    ('16tlov', 'The Legacy of Vashna'), ('17tdoi', 'The Deathlord of Ixia'), ('18dotd', 'Dawn of the Dragons'),
    ('19wb', "Wolf's Bane"), ('20tcon', 'The Curse of Naar'), ('21votm', 'Voyage of the Moonstone'),
    ('22tbos', 'The Buccaneers of Shadaki'), ('23mh', "Mydnight's Hero"), ('24rw', 'Rune War'),
    ('25totw', 'Trail of the Wolf'), ('26tfobm', 'The Fall of Blood Mountain'), ('27v', 'Vampirium'),
    ('28thos', 'The Hunger of Sejanoz'), ('29tsoc', 'The Storms of Chai'),
]
SERIES = lambda n: 'kai' if n <= 5 or n == DEMO_NUMBER else 'magnakai' if n <= 12 else 'grand master' if n <= 20 else 'new order'
# The made-up demo book (ADR 0046): its source is committed in demo/99ember/, tools/demo_book.py installs it into
# data/projectaon/ so the importer, the dashboard and the map editor treat it as any other book. It is no part
# of the catalogue, the checklist, the whole-library checks, the release or the iPad.
DEMO_NUMBER = 99
DEMO = {'99ember': 'The Ember Road'}
DEMO_SRC = os.path.join(ROOT, 'demo')


def engine_series():
    """The series the engine has rules for: the keys of LW.SERIES in shared/rules-series.js. A book of
    another series gets every step that works without them, but no test play or registered item table
    (ADR 0036); once the engine adds its series, it gets those too."""
    m = re.search(r'LW\.SERIES = \{(.*?)\n  \};', read(os.path.join(ROOT, 'shared', 'rules-series.js')), re.S)
    return set(re.findall(r'^    (\w+):', m.group(1), re.M)) if m else set()

# The checklist's steps, in its words (the descriptions under the table say where each is done)
STEPS = {
    1: ('fetch', 'Downloaded'),
    2: ('import', 'Imported; report clean (no broken links, no section without a way on)'),
    3: ('phrasings', "Importer reads the book's own phrasings (gates, Random Number, combat)"),
    4: ('rules', 'Rules addendum written, Engine column true'),
    5: ('items', 'Item table (`items-<code>.js`): read, `check_items.mjs` clean, registered'),
    6: ('testplay', 'Played through with test characters; misreadings and item gaps fixed'),
    7: ('pictures', 'Every enemy has a fight picture (importer: "0 with none"), upscaled 2x, shown to the owner on one sheet, changes made'),
    8: ('map', 'Printed map repainted, labels checked, `map-4k.webp` made and shown in the player'),
    9: ('ills', 'Illustrations upscaled 2x (`<name>-2x.webp` beside each) and shown in the player'),
}
HAND = {3, 4, 6, 7}  # judgements: recorded in book-status.json (4 and 7 also need their files)
GROUPS = [('Getting the book', 1), ('Items', 5), ('Play', 6), ('Pictures', 7)]  # the picture work last, together


def mtime(path):
    try:
        return int(os.stat(path).st_mtime * 1000)
    except OSError:
        return None


def listing(folder):
    """{file name: mtime in ms} for the files in a folder, {} if there is none. On Windows the listing
    carries each file's dates, so this costs one call where a stat per file costs one each."""
    try:
        with os.scandir(folder) as it:
            return {e.name: int(e.stat().st_mtime * 1000) for e in it if e.is_file()}
    except OSError:
        return {}


def read(path):
    try:
        with open(path, encoding='utf-8', errors='replace') as f:
            return f.read()
    except OSError:
        return ''


def day(ms):
    return datetime.datetime.fromtimestamp(ms / 1000).strftime('%Y-%m-%d %H:%M') if ms else None


def find(book):
    """A catalogue entry (code, title, number) from a code or a number."""
    for i, (code, title) in enumerate(CATALOGUE):
        if book in (code, str(i + 1), f'{i + 1:02d}'):
            return code, title, i + 1
    if book in DEMO:
        return book, DEMO[book], DEMO_NUMBER
    return None


def importer_books(demo=False):
    """The codes tools/import_projectaon.py knows (its BOOKS table); the demo book only if asked, so the
    whole-library tools (tools/reimport_all.py) leave it alone."""
    return {c for c in re.findall(r"'(\w+)': \(\d+, '", read(IMPORTER)) if demo or c not in DEMO}


def load_hand():
    try:
        with open(STATUS, encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return {'books': {}}


def save_hand(data):
    tmp = STATUS + '.part'
    with open(tmp, 'w', encoding='utf-8') as f:
        f.write(json.dumps(data, indent=1, sort_keys=True) + '\n')
    os.replace(tmp, STATUS)


# ---- figures from book.js, as the importer's report prints them (counts and ids only) ----
_cache = {}


def load_book(code, js_path=None):
    """A book's data from its book.js (the JSON inside the script)."""
    js = read(js_path or os.path.join(DATA, code, 'book.js'))
    return json.loads(js[js.index('|| {}, ') + 7:js.rindex(');')])[code]


def import_stats(code, js_path, plates_path):
    # one entry per book: the dashboard asks for all of them on every load (ADR 0022's seconds)
    key = (mtime(js_path), mtime(plates_path))
    if _cache.get(code, (None,))[0] == key:
        return _cache[code][1]
    book = load_book(code, js_path)
    secs = book['sections']
    try:
        library = json.loads(read(plates_path))['plates']
    except (ValueError, KeyError):
        library = []
    foes = {}
    for s in secs.values():
        for e in s.get('combat', {}).get('enemies', []):
            foes[e['name']] = foes.get(e['name']) or bool(e.get('art'))

    def matches(p, name):
        try:
            return p.get('book', code) == code and re.search(p['match'], name, re.I)
        except re.error:
            return False
    bare = [n for n, art in foes.items() if not art and not any(matches(p, n) for p in library)]
    # what the player shows for each enemy now (plates_file.current): an "over" entry, the book's own
    # picture, else the first entry that fits
    def shown(name):
        art = next((e['art'] for s in secs.values() for e in s.get('combat', {}).get('enemies', []) if e['name'] == name and e.get('art')), None)
        lib = next((p for p in library if p.get('over') and matches(p, name)), None) or (None if art else next((p for p in library if matches(p, name)), None))
        return lib['src'] if lib else f'data/projectaon/{code}/{art}' if art else None
    out = {
        'sections': len(secs), 'fights': sum('combat' in s for s in secs.values()),
        'rnt': sum(bool(s.get('rnt')) for s in secs.values()),
        'broken': sum(1 for s in secs.values() for c in s['choices'] if c['to'] not in secs),
        'noway': sum(1 for s in secs.values() if not s['choices'] and 'end' not in s and 'puzzle' not in s),
        'kinds': len(foes), 'bare': len(bare), 'map': book.get('map'),
        # tools/plates_draft.py's picks not yet adjusted or removed on the sheet
        'drafted': sum(1 for p in library if p.get('book') == code and p.get('draft')),
        'ills': sorted({s['img']['file'] for s in secs.values() if s.get('img')}),
        'plateSrcs': sorted({s for s in map(shown, foes) if s}),
    }
    _cache[code] = (key, out)
    return out


_pin_cache = {}


def pin_report():
    """Each book with approved fight pictures, against what plates.json and its book.js would show now:
    {code: {approved, fights, changed: [{key, was, now}], unpinned: [...], gone: [...]}} (tools/plates_pin.mjs --all)."""
    files = sorted(glob.glob(os.path.join(PINS, '*.json')))
    if not files:
        return {}
    codes = [os.path.basename(f)[:-5] for f in files]
    key = tuple(mtime(f) for f in files) + tuple(mtime(os.path.join(DATA, c, 'book.js')) for c in codes) + (
        tuple(codes), mtime(os.path.join(ROOT, 'assets', 'plates', 'plates.json')), mtime(os.path.join(ROOT, 'platepick.js')))
    if key not in _pin_cache:
        p = subprocess.run(['node', os.path.join('tools', 'plates_pin.mjs'), '--all', '--json'], cwd=ROOT, capture_output=True, text=True, timeout=120)
        try:
            out = json.loads(p.stdout)
        except ValueError:
            out = {}
        _pin_cache.clear()
        _pin_cache[key] = out
    return _pin_cache[key]


def fights_not_upscaled(code, imp):
    """(left, all): the pictures the book's fights can show (each enemy's now, and the approved ones, as
    tools/ill_upscale.py --fights takes them) and those without an up-to-date 2x copy listed in
    assets/plates/upscaled/<code>.json (ADR 0031)."""
    srcs = set(imp.get('plateSrcs', []))
    try:
        with open(os.path.join(PINS, code + '.json'), encoding='utf-8') as f:
            srcs |= {(pin.get('plate') or {}).get('src') for pin in json.load(f).get('pins', {}).values() if pin}
    except (OSError, ValueError):
        pass
    try:
        with open(os.path.join(ROOT, 'assets', 'plates', 'upscaled', code + '.json'), encoding='utf-8') as f:
            listed = set(json.load(f).get('srcs', []))
    except (OSError, ValueError):
        listed = set()

    def sharp(src):
        big = mtime(os.path.join(ROOT, *(os.path.splitext(src)[0] + '-2x.webp').split('/')))
        return src in listed and big is not None and big >= (mtime(os.path.join(ROOT, *src.split('/'))) or 0)
    srcs = sorted(s for s in srcs if s)
    return [s for s in srcs if not sharp(s)], srcs


def sepia_shown(d, imp):
    """book.js names the baked map, and it is as new as the finished map it was baked from."""
    sepia = mtime(os.path.join(d, 'map-sepia.webp'))
    return imp.get('map') == 'map-sepia.webp' and sepia and sepia >= mtime(os.path.join(d, 'map-4k.webp'))


def map_stage(code, d, imp):
    w = os.path.join(d, 'work')
    own = os.path.join(ROOT, 'maps', code)
    has = lambda *p: os.path.isfile(os.path.join(*p))
    rounds = [f for f in os.listdir(w) if re.fullmatch(r'map-gemini-[1-9]\d*\.(png|jpg|webp)', f)] if os.path.isdir(w) else []
    if has(d, 'map-4k.webp'):
        return 'done'
    if rounds:
        return 'gemini'
    if has(w, 'map-2k-lettered.jpg'):
        return 'lettered'
    if has(own, 'labels-checked.txt'):
        return 'labels checked'
    if has(own, 'labels.json'):
        return 'labels'
    if has(w, 'map-2k.png'):
        return 'started'
    return 'not started' if has(d, 'map.png') else 'no map'


def book_status(code, title, n, hand=None, main_js=None, rules_md=None, known=None, pins=None):
    hand = load_hand() if hand is None else hand
    main_js = read(os.path.join(ROOT, 'main.js')) if main_js is None else main_js
    rules_md = read(os.path.join(ROOT, 'docs', 'reference', 'rules-books.md')) if rules_md is None else rules_md
    known = importer_books(demo=code in DEMO) if known is None else known
    series = SERIES(n)
    d = os.path.join(DATA, code)
    marks = hand.get('books', {}).get(code, {})
    # the engine plays the book only once it has the book's series (ADR 0036)
    playable = series.replace(' ', '') in engine_series()
    waits = f"the engine's {series.title()} rules (docs/plan.md)"
    b = {'code': code, 'title': title, 'n': n, 'series': series, 'folder': os.path.isdir(d), 'known': code in known,
         'marks': marks, 'playable': playable}
    # one listing of the folder dates every file in it: a stat per page took seconds over 30 books
    files = listing(d)
    sect = [f for f in files if f.startswith('sect') and f.endswith('.htm')]
    js_path = os.path.join(d, 'book.js')
    # imported: when the importer last ran (it rewrites import-report.json every time, book.js only when
    # its content changes), against which the importer and the source pages are compared
    t = {'bookjs': files.get('book.js'), 'imported': files.get('import-report.json') or files.get('book.js'), 'importer': mtime(IMPORTER), 'map4k': files.get('map-4k.webp'),
         'sources': max((m for f, m in files.items() if f.endswith('.htm')), default=None),
         'reading': files.get('reading.txt'), 'itemsReading': files.get('items-reading.txt')}
    b['times'] = t
    b['sectFiles'] = len(sect)
    b['rulesPage'] = 'gamerulz.htm' in files
    imp = None
    if t['bookjs']:
        try:
            imp = import_stats(code, js_path, os.path.join(ROOT, 'assets', 'plates', 'plates.json'))
        except (ValueError, KeyError) as e:
            b['impError'] = str(e)
    b['imp'] = imp
    # the illustrations on disk, those with their 2x WebP beside them (tools/ill_upscale.py), and those
    # book.js still names by the original although the WebP is made
    ills = sorted(f for f in files if re.fullmatch(r'(?:ill|small)\d+\.png', f))
    big = lambda f: f[:-4] + '-2x.webp' in files
    left = [f for f in ills if not big(f)]
    unnamed = [f for f in (imp or {}).get('ills', []) if f.endswith('.png') and big(f)]
    # why the import is out of date, if it is
    stale = []
    if imp:
        if t['importer'] and t['importer'] > t['imported']:
            stale.append('the importer changed since')
        if t['sources'] and t['sources'] > t['imported']:
            stale.append('a source page is newer')
        if t['map4k'] and not sepia_shown(d, imp):
            stale.append('map-4k.webp is not baked and named yet')
        if unnamed:
            stale.append('upscaled illustrations not named yet')
    b['stale'] = stale
    b['rulesHeading'] = bool(re.search(rf'^### Book {n},', rules_md, re.M))
    reg = re.search(r'const ITEM_TABLES = \{([\s\S]*?)\};', main_js)
    items_js = os.path.join(DEMO_SRC, code, 'items.js') if code in DEMO else os.path.join(ROOT, 'items', f'items-{code}.js')
    check = None
    try:
        with open(os.path.join(d, 'check-items.json'), encoding='utf-8') as f:
            check = json.load(f)
    except (OSError, ValueError):
        pass
    # a table tools/items_draft.mjs wrote keeps that first line until it has been read (ADR 0036)
    b['items'] = {'draft': os.path.isfile(items_js) and read(items_js).startswith('// DRAFT by tools/items_draft.mjs'),
                  'exists': os.path.isfile(items_js),'todos': len(re.findall(r'\btodo:', read(items_js))) if os.path.isfile(items_js) else None,
                  'registered': code in DEMO or bool(reg and f"'{code}':" in reg.group(1)), 'check': check,
                  'checkTime': mtime(os.path.join(d, 'check-items.json')), 'time': mtime(items_js)}
    # step 3's leftover scan (tools/phrasings_scan.py --json): out of date once book.js or the importer is newer
    scan_path = os.path.join(d, 'phrasings.json')
    try:
        with open(scan_path, encoding='utf-8') as f:
            look = json.load(f)['look']
        b['phrasings'] = {'look': look, 'stale': mtime(scan_path) < max(t['bookjs'] or 0, t['importer'] or 0)}
    except (OSError, ValueError, KeyError):
        b['phrasings'] = None
    # step 4's rules diff (tools/rules_diff.py --json): out of date once a rules page or the script is newer
    rd_path = os.path.join(d, 'rules-diff.json')
    try:
        with open(rd_path, encoding='utf-8') as f:
            rd = json.load(f)
        pages = max((mtime(os.path.join(d, p)) or 0 for p in ('gamerulz.htm', 'discplnz.htm', 'equipmnt.htm')), default=0)
        b['rulesDiff'] = {'look': rd['look'], 'against': rd.get('against'),
                          'stale': mtime(rd_path) < max(pages, mtime(os.path.join(ROOT, 'tools', 'rules_diff.py')) or 0)}
    except (OSError, ValueError, KeyError):
        b['rulesDiff'] = None
    # step 6's walk (tools/walk_book.mjs --json): out of date once book.js, the item table or the engine is newer
    walk_path = os.path.join(d, 'walk.json')
    try:
        with open(walk_path, encoding='utf-8') as f:
            wk = json.load(f)
        engine = max(mtime(os.path.join(ROOT, 'shared', f)) or 0 for f in ('core.js', 'rules-series.js', 'fight.js'))
        b['walk'] = {'look': wk['look'], 'reached': max(x['reached'] for x in wk['standIns']), 'sections': wk['sections'],
                     'stale': mtime(walk_path) < max(t['bookjs'] or 0, mtime(items_js) or 0, engine)}
    except (OSError, ValueError, KeyError):
        b['walk'] = None
    b['mapStage'] = map_stage(code, d, imp) if b['folder'] else None

    st = {}
    hand_mark = lambda step: marks.get(str(step))
    def handed(step, ev):
        m = hand_mark(step)
        return {'state': 'done' if m else 'todo', 'ev': f'{ev}. Marked done {m}' if m else ev, 'src': 'hand'}

    # 1 download
    if sect and b['rulesPage']:
        st['fetch'] = {'state': 'done', 'ev': f'{len(sect)} section pages and the rules pages on disk', 'src': 'disk'}
    elif sect:
        st['fetch'] = {'state': 'warn', 'ev': f'{len(sect)} section pages; rules pages missing (fetch again with --rules)', 'src': 'disk'}
    else:
        st['fetch'] = {'state': 'todo', 'ev': 'Not downloaded (about 400 files, about 4 MB). Needs your go-ahead', 'src': 'disk'}
    # 2 import
    if not b['known']:
        st['import'] = {'state': 'na', 'ev': 'The importer does not know this book yet', 'src': 'disk'}
    elif not imp:
        st['import'] = {'state': 'todo', 'ev': b.get('impError') and f"book.js unreadable: {b['impError']}" or 'No book.js', 'src': 'disk'}
    else:
        clean = not imp['broken'] and not imp['noway']
        ev = f"{imp['sections']} sections, {imp['fights']} fights; {imp['broken']} broken links, {imp['noway']} with no way on. Imported {day(t['imported'])}"
        st['import'] = {'state': 'bad' if not clean else 'warn' if stale else 'done', 'src': 'disk',
                        'ev': ev + ('. Out of date: ' + '; '.join(stale) if stale else '')}
    # 3 phrasings, 4 rules
    ph = b['phrasings']
    said = (None if not ph else 'Scan out of date: book.js or the importer changed since (Scan phrasings)' if ph['stale']
            else f"Scan: {len(ph['look'])} section{'s' * (len(ph['look']) != 1)} to look at ({', '.join(map(str, ph['look']))})" if ph['look'] else 'Scan: none left to look at')
    if not imp:
        st['phrasings'] = {'state': 'todo', 'ev': 'After import', 'src': 'hand'}
    elif hand_mark(3):
        st['phrasings'] = handed(3, 'Judged by reading the sections against the importer' + (f'. {said}' if said else ''))
    elif not ph:
        st['phrasings'] = {'state': 'todo', 'ev': 'Not scanned yet (Scan phrasings)', 'src': 'hand'}
    elif ph['stale'] or ph['look']:
        st['phrasings'] = {'state': 'todo', 'ev': said + ('' if ph['stale'] else '; judge each (Copy prompt), then mark'), 'src': 'hand',
                           **({} if ph['stale'] else {'num': len(ph['look'])})}
    else:  # none left: the owner's mark (ADR 0036)
        st['phrasings'] = {'state': 'warn', 'ev': f'{said}; yours to mark', 'src': 'hand'}
    rd = b['rulesDiff']
    diffed = (None if not b['rulesPage'] else 'Not diffed yet (Diff rules)' if not rd
              else 'Diff out of date: a rules page is newer (Diff rules)' if rd['stale']
              else f"Diff: {rd['look']} paragraph{'s' * (rd['look'] != 1)} to read against {rd['against'] or 'nothing'}")
    r = handed(4, 'Addendum in rules-books.md' if b['rulesHeading'] else 'No addendum in rules-books.md')
    if b['rulesHeading'] and r['state'] != 'done':
        r = {**r, 'state': 'warn', 'ev': 'Addendum written in rules-books.md; not marked checked' + (f'. {diffed}' if diffed else '')}
    elif not b['rulesHeading'] and r['state'] == 'done':
        r = {**r, 'state': 'warn', 'ev': 'Marked done, but there is no "Book N" heading in rules-books.md'}
    elif not b['rulesHeading'] and diffed:
        fresh = rd and not rd['stale']
        r = {**r, 'ev': f"{r['ev']}. {diffed}" + ('; its draft is rules-draft.md (Copy prompt)' if fresh else ''),
             **({'num': rd['look']} if fresh else {})}
    st['rules'] = r
    # the reading copy is made from book.js: stale once the book is imported again
    if not imp:
        st['reading'] = {'state': 'todo', 'ev': 'After import', 'src': 'disk'}
    elif not t['reading'] or not t['itemsReading']:
        st['reading'] = {'state': 'todo', 'ev': 'reading.txt and items-reading.txt not both made', 'src': 'disk'}
    elif t['reading'] < t['bookjs'] or t['itemsReading'] < t['reading']:
        st['reading'] = {'state': 'warn', 'ev': f"Older than book.js (made {day(t['reading'])}): make it again before reading", 'src': 'disk'}
    else:
        st['reading'] = {'state': 'done', 'ev': f"Made {day(t['reading'])}", 'src': 'disk'}
    # 5 item table
    it = b['items']
    if not it['exists']:
        st['items'] = {'state': 'todo', 'ev': f'No items-{code}.js', 'src': 'disk'}
    elif it['draft']:
        st['items'] = {'state': 'todo', 'ev': f"The script's draft, {it['todos']} todos: not read yet (Copy prompt)", 'src': 'disk', 'num': it['todos']}
    elif not it['registered'] and playable:  # ADR 0036: a table the engine cannot play is not registered yet
        st['items'] = {'state': 'warn', 'ev': f'items-{code}.js is not in main.js ITEM_TABLES', 'src': 'disk'}
    elif not check:
        st['items'] = {'state': 'warn', 'ev': f"{it['todos']} todos; check_items.mjs not run yet (Check items)", 'src': 'disk', 'num': it['todos']}
    elif check.get('errors'):
        st['items'] = {'state': 'bad', 'ev': f"check_items.mjs: {len(check['errors'])} errors", 'src': 'disk', 'num': len(check['errors'])}
    elif it['checkTime'] < max(it['time'] or 0, t['bookjs'] or 0):
        st['items'] = {'state': 'warn', 'ev': f"{it['todos']} todos; the table or book changed since the last check (Check items)", 'src': 'disk', 'num': it['todos']}
    elif not playable:
        st['items'] = {'state': 'warn', 'ev': f"{it['todos']} todos; read and checked clean. Registering it waits for {waits}", 'src': 'disk', 'num': it['todos']}
    else:
        st['items'] = {'state': 'done', 'ev': f"Registered, check clean; {it['todos']} todo entries left to the player", 'src': 'disk', 'num': it['todos']}
    # 7 fight pictures: every enemy has one and each is upscaled 2x (from the files), then the owner's
    # look at the sheet (a mark, refused until then)
    m7 = hand_mark(7)
    # the agent's proposals, for the dashboard's "Open proposals" (tools/plates_proposals.py, ADR 0008)
    try:
        rows = json.loads(read(os.path.join(DATA, code, 'plate-proposals.json'))).get('enemies', [])
        b['proposals'] = {'rows': len(rows), 'open': sum('decided' not in e for e in rows)}
    except (OSError, ValueError):
        pass
    blunt, plate_srcs = fights_not_upscaled(code, imp) if imp else ([], [])
    if not imp:
        st['pictures'] = {'state': 'todo', 'ev': 'After import', 'src': 'disk'}
    elif imp['bare']:
        ev = f"{imp['bare']} of {imp['kinds']} kinds of enemy have no picture"
        st['pictures'] = {'state': 'warn' if m7 else 'todo', 'src': 'disk', 'num': imp['bare'],
                          'ev': f'Marked done {m7}, but {ev[0].lower()}{ev[1:]}' if m7 else ev}
    elif m7 and not os.path.isfile(os.path.join(PINS, code + '.json')):
        b['pins'] = {'waiting': imp['fights'], 'approved': m7, 'sections': ['all']}
        st['pictures'] = {'state': 'warn', 'src': 'disk',
                          'ev': f"Marked done {m7}, but the approved pictures are not kept yet: Approve picture changes to keep them"}
    elif m7 and (pr := ((pin_report() if pins is None else pins).get(code) or {})).get('changed', []) + pr.get('unpinned', []):
        diff = pr['changed'] + pr['unpinned']
        secs = sorted({d['key'].split('/')[0] for d in diff}, key=lambda s: int(s) if s.isdigit() else 0)
        b['pins'] = {'waiting': len(diff), 'approved': pr.get('approved'), 'sections': secs}
        st['pictures'] = {'state': 'warn', 'src': 'disk', 'num': len(diff),
                          'ev': f"{len(diff)} fight{'s' if len(diff) > 1 else ''} would show another picture than you approved on {pr.get('approved')} (sections {', '.join(secs[:12])}{'...' if len(secs) > 12 else ''}); the player keeps the approved ones until you approve"}
    elif blunt:
        ev = f"{len(blunt)} of {len(plate_srcs)} fight pictures not upscaled 2x yet (Upscale 2x)"
        st['pictures'] = {'state': 'warn' if m7 else 'todo', 'src': 'disk', 'num': len(blunt),
                          'ev': f'Marked done {m7}, but {ev}' if m7 else ev}
    elif m7:
        st['pictures'] = {'state': 'done', 'ev': f"All {imp['kinds']} kinds of enemy have a picture, upscaled 2x; sheet looked at, marked done {m7}; those pictures are kept", 'src': 'hand'}
    else:
        drafted = f" ({imp['drafted']} the script's picks)" if imp.get('drafted') else ''
        st['pictures'] = {'state': 'warn', 'ev': f"All {imp['kinds']} kinds of enemy have a picture{drafted}, upscaled 2x; waiting for your look at the sheet", 'src': 'disk'}
    wk = b['walk']
    walked = (None if not wk else 'Walk out of date: book.js, the item table or the engine changed since (Walk the book)' if wk['stale']
              else f"Walk: {len(wk['look'])} section{'s' * (len(wk['look']) != 1)} to look at ({', '.join(map(str, wk['look']))})" if wk['look']
              else f"Walk: nothing to look at ({wk['reached']} of {wk['sections']} sections reached)")
    if hand_mark(6) or not imp:
        st['testplay'] = handed(6, 'Every gate, fight and draw tried with test characters' + (f'. {walked}' if walked and imp else ''))
    elif not wk:
        st['testplay'] = {'state': 'todo', 'ev': 'Not walked yet (Walk the book)', 'src': 'hand'}
    else:  # the walk is the start; the play-through (Copy prompt) and its mark are the agent's
        st['testplay'] = {'state': 'todo', 'ev': walked + ('' if wk['stale'] else '; then play it through (Copy prompt)'), 'src': 'hand',
                          **({'num': len(wk['look'])} if wk['look'] and not wk['stale'] else {})}
    # 8 map
    ms = b['mapStage']
    if not ms:
        st['map'] = {'state': 'todo', 'ev': 'After download', 'src': 'disk'}
    elif ms == 'no map':
        st['map'] = {'state': 'na', 'ev': 'No printed map', 'src': 'disk'}
    elif ms == 'done':
        shown = imp and sepia_shown(d, imp)
        st['map'] = {'state': 'done' if shown else 'warn', 'src': 'disk',
                     'ev': 'map-4k.webp made and shown in the player' if shown else 'map-4k.webp made; re-import to show it'}
    else:
        st['map'] = {'state': 'todo', 'ev': f'Map: {ms}', 'src': 'disk', 'num': ms}
    # 9 illustrations
    if not b['folder']:
        st['ills'] = {'state': 'todo', 'ev': 'After download', 'src': 'disk'}
    elif not ills:
        st['ills'] = {'state': 'na', 'ev': 'No illustrations', 'src': 'disk'}
    elif left:
        st['ills'] = {'state': 'todo', 'ev': f'{len(left)} of {len(ills)} illustrations not upscaled yet', 'src': 'disk', 'num': len(left)}
    elif unnamed or not imp:
        st['ills'] = {'state': 'warn', 'ev': f'{len(ills)} illustrations upscaled; re-import to show them', 'src': 'disk'}
    else:
        st['ills'] = {'state': 'done', 'ev': f'{len(ills)} illustrations upscaled and shown in the player', 'src': 'disk'}
    if not playable:  # ADR 0036: no test play until the engine has the series
        st['testplay'] = {'state': 'na', 'ev': f'Waits for {waits}', 'src': 'hand'}
    if code in DEMO:  # written for the showcase: nothing to download, read from rules pages or play through, no fight pictures to find
        b['demo'] = True
        for sid in ('fetch', 'phrasings', 'rules', 'testplay', 'pictures'):
            if st[sid]['state'] != 'done':
                st[sid] = {'state': 'na', 'ev': 'Made-up demo book (ADR 0046)', 'src': 'disk'}
    b['stages'] = st
    return b


def all_status():
    hand, main_js = load_hand(), read(os.path.join(ROOT, 'main.js'))
    rules_md, known = read(os.path.join(ROOT, 'docs', 'reference', 'rules-books.md')), importer_books(demo=True)
    pins = pin_report()  # once for all the books: its cache key alone dates every book's files
    demo = [book_status(c, t, DEMO_NUMBER, hand, main_js, rules_md, known, pins) for c, t in DEMO.items() if os.path.isdir(os.path.join(DEMO_SRC, c))]
    return {'books': [book_status(c, t, i + 1, hand, main_js, rules_md, known, pins) for i, (c, t) in enumerate(CATALOGUE)] + demo,
            'steps': {n: {'id': s[0], 'label': s[1], 'hand': n in HAND} for n, s in STEPS.items()}}


# ---- the checklist's table, generated ----
BEGIN = '<!-- status table: written by tools/book_status.py from the files and docs/book-status.json; do not edit by hand -->'
END = '<!-- end of status table -->'
MARK = {'done': '✅', 'todo': '⬜', 'na': '➖', 'warn': '⚠️', 'bad': '❌'}


def checklist_table(books):
    shown = [b for b in books if not b.get('demo') and (b['n'] <= 12 or b['folder'])]
    lines = ['| Step | ' + ' | '.join(str(b['n']) for b in shown) + ' |', '|---|' + '---|' * len(shown)]
    starts = {s: g for g, s in GROUPS}
    for n, (sid, label) in STEPS.items():
        if n in starts:
            lines.append(f'| **{starts[n]}** |' + ' |' * len(shown))
        lines.append(f'| {n}. {label} | ' + ' | '.join(MARK[b['stages'][sid]['state']] for b in shown) + ' |')
    return '\n'.join(lines)


def write_checklist(books=None):
    books = books or all_status()['books']
    md = read(CHECKLIST)
    if BEGIN not in md or END not in md:
        sys.exit(f'{CHECKLIST} has no generated-table markers')
    head, rest = md.split(BEGIN, 1)
    _, tail = rest.split(END, 1)
    new = head + BEGIN + '\n' + checklist_table(books) + '\n' + END + tail
    if new != md:
        with open(CHECKLIST, 'w', encoding='utf-8', newline='\n') as f:
            f.write(new)


# ---- marking ----
def mark(code, step, undo=False, run_checks=True):
    """(ok, message). Hand steps are recorded; the others are checked from the files."""
    hit = find(code)
    if not hit:
        return False, f'unknown book {code}'
    code, title, n = hit
    if step not in STEPS:
        return False, f'step must be 1-{max(STEPS)}'
    sid = STEPS[step][0]
    if step in HAND:
        b = book_status(code, title, n)
        if not undo and step == 6 and not b['playable']:
            return False, f"Book {n} step 6: test play waits for the engine's {b['series'].title()} rules (docs/plan.md; ADR 0036)"
        if not undo and step == 4 and not b['rulesHeading']:
            return False, f'step 4: write "### Book {n}, {title}" in docs/reference/rules-books.md first'
        if not undo and step == 7 and b['stages']['pictures']['state'] == 'todo':
            return False, f"Book {n} step 7 is NOT done (read from the files): {b['stages']['pictures']['ev']}"
        data = load_hand()
        marks = data.setdefault('books', {}).setdefault(code, {})
        if undo:
            marks.pop(str(step), None)
        else:
            marks[str(step)] = datetime.date.today().isoformat()
        save_hand(data)
        if step == 7:  # approved fight pictures are kept as they are now, and let go when unmarked
            if undo:
                if os.path.isfile(os.path.join(PINS, code + '.json')):
                    os.remove(os.path.join(PINS, code + '.json'))
            else:
                subprocess.run(['node', os.path.join('tools', 'plates_pin.mjs'), code, '--approve'], cwd=ROOT, capture_output=True, timeout=120)
        write_checklist()
        return True, f"Book {n} step {step} ({STEPS[step][1].split(';')[0]}): {'unmarked' if undo else 'marked done'}"
    if undo:
        return False, f'step {step} is read from the files: change the files, not the mark'
    if step == 5 and run_checks and os.path.isfile(os.path.join(ROOT, 'items', f'items-{code}.js')) and os.path.isdir(os.path.join(DATA, code)):
        subprocess.run(['node', os.path.join('tools', 'check_items.mjs'), code, '--json'], cwd=ROOT, capture_output=True)
    b = book_status(code, title, n)
    write_checklist()
    s = b['stages'][sid]
    return s['state'] == 'done', f"Book {n} step {step} is {'done' if s['state'] == 'done' else 'NOT done'} (read from the files): {s['ev']}"


def main(argv):
    try:
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except AttributeError:
        pass
    if argv[:1] == ['--json']:
        print(json.dumps(all_status()))
        return 0
    if argv[:1] in (['done'], ['undo']) and len(argv) == 3 and argv[2].isdigit():
        ok, msg = mark(argv[1], int(argv[2]), undo=argv[0] == 'undo')
        print(msg)
        return 0 if ok else 1
    if argv[:1] == ['checklist']:
        write_checklist()
        print(f'wrote the table in {os.path.relpath(CHECKLIST, ROOT)}')
        return 0
    if argv[:1] == ['show'] and len(argv) == 2:
        hit = find(argv[1])
        if not hit:
            print(f'unknown book {argv[1]}')
            return 1
        b = book_status(*hit)
        print(f"Book {b['n']}, {b['title']} ({b['code']}, {b['series']})")
        for n, (sid, label) in STEPS.items():
            s = b['stages'][sid]
            print(f"  {n:2d}. {s['state']:5s} {label.split(';')[0][:48]:48s} {s['ev']}")
        s = b['stages']['reading']
        print(f"      {s['state']:5s} {'Reading copy':48s} {s['ev']}")
        return 0
    if argv:
        print(__doc__)
        return 2
    for b in all_status()['books']:
        if b['n'] > 12 and not b['folder']:
            continue
        cells = ' '.join(MARK[b['stages'][sid]['state']] for sid, _ in STEPS.values())
        print(f"{b['n']:2d} {b['code']:8s} {cells}")
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
