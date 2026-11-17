"""Herdr Desktop for the dashboard's "Send to Herdr" (ADR 0036): a Claude Code tab in the book's space,
the prompt sent once Claude is ready, and its state and screen read back. The map editor's repaint (step 7,
ADR 0004) opens an agy (Antigravity CLI) tab instead, its prompt given on its command line.

Two programs of the desktop app do it: herdr-app (the window: spaces and tabs, `herdr-app commands`) and
herdr-core (the terminals behind them: send, get, read; `herdr-core --help`). Every call to either is in
this file, with fixed arguments and no shell, so a Herdr update touches only this file.

    python tools/herdr.py status                 found or not, and the spaces with their Claude tabs
    python tools/herdr.py send <book> <step> <file>   send a prompt file as the dashboard does (new tab)
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_PROGRAMS = os.path.join(os.environ.get('LOCALAPPDATA', ''), 'Programs')
APP = os.environ.get('HERDR_APP') or os.path.join(_PROGRAMS, 'herdr-app', 'herdr-app.exe')
CORE = os.environ.get('HERDR_CORE') or os.path.join(_PROGRAMS, 'herdr-core', 'herdr-core.exe')
CLAUDE = ['claude']
AGY = os.environ.get('AGY') or os.path.join(os.environ.get('LOCALAPPDATA', ''), 'agy', 'bin', 'agy.exe')
READY_WAIT = 60      # seconds for a new Claude to say it is ready
LONG = 20000         # a prompt longer than this goes by file: Windows caps a command line at 32767 characters
TERMINAL = re.compile(r't[0-9a-z]{1,8}\Z')  # Herdr's own ids: t1 ... t1f, t1g
STEP = re.compile(r'[A-Za-z0-9_-]{1,40}\Z')


class HerdrError(Exception):
    pass


class Busy(HerdrError):
    """Claude is working: nothing is typed into its turn."""


def _call(exe, args, timeout=30):
    """One call, its JSON answer. Patched in the tests."""
    try:
        p = subprocess.run([exe, *args], capture_output=True, text=True, encoding='utf-8', errors='replace',
                           timeout=timeout, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    except (OSError, subprocess.TimeoutExpired) as e:
        raise HerdrError(f'{os.path.basename(exe)} {args[0]}: {e}') from None
    out = p.stdout.strip()
    try:
        got = json.loads(out) if out else {}
    except ValueError:
        got = None
    if p.returncode != 0 or got is None or (isinstance(got, dict) and got.get('error')):
        why = (got or {}).get('error') if isinstance(got, dict) else None
        raise HerdrError(f'{os.path.basename(exe)} {args[0]} failed: {why or (p.stderr or out).strip()[:300]}')
    return got


def found():
    return os.path.isfile(APP) and os.path.isfile(CORE)


def agy_found():
    return os.path.isfile(AGY)


def space_name(book):
    return f'LW {book}'


def spaces():
    """The window's spaces, as herdr-app ls gives them."""
    return _call(APP, ['ls']).get('spaces') or []


def _space(book, listing=None):
    name = space_name(book)
    return next((s for s in (spaces() if listing is None else listing) if s.get('name') == name), None)


def claudes(book, listing=None):
    """The Claude Code tabs in the book's space: [{terminal, tab, status}] (status: idle, working, done...)."""
    s = _space(book, listing)
    return [{'terminal': t['terminal'], 'tab': tab.get('name'), 'status': t.get('status')}
            for tab in (s or {}).get('tabs', []) for t in tab.get('terminals', [])
            if t.get('app') == 'claude-code' and TERMINAL.match(str(t.get('terminal')))]


def in_space(book, t, listing=None):
    """Whether terminal t is in the book's space, whatever runs in it (Claude, or agy for a repaint)."""
    s = _space(book, listing)
    return any(x.get('terminal') == t for tab in (s or {}).get('tabs', []) for x in tab.get('terminals', []))


def status():
    """For the dashboard: whether Herdr is there, and every book space's Claude tabs."""
    if not found():
        return {'found': False, 'error': f'Herdr Desktop not found ({APP})'}
    try:
        listing = spaces()
    except HerdrError as e:
        return {'found': True, 'error': str(e)}
    return {'found': True, 'spaces': [{'name': s.get('name'), 'claudes': claudes(s['name'][3:], listing)}
                                      for s in listing if str(s.get('name', '')).startswith('LW ')]}


def open_tab(book, step, argv=None):
    """A new tab running Claude (or argv) in the book's space (made if missing), in the background. Its terminal."""
    if not STEP.match(book) or not STEP.match(step):
        raise HerdrError('not a book or step name')
    rest = ['--folder', ROOT, '--argv', json.dumps(argv or CLAUDE), '--focus', 'false']
    s = _space(book)
    if s:
        got = _call(APP, ['do', 'tab.new', '--space', s['id'], '--name', step, *rest])
    else:  # space.new names its space and its first tab apart
        got = _call(APP, ['do', 'space.new', '--name', space_name(book), '--tab', step, *rest])
    t = got.get('terminal')
    if not TERMINAL.match(str(t)):
        raise HerdrError(f'Herdr opened no terminal: {got}')
    return t


def state(t):
    """A terminal's agent state: 'idle', 'working', 'done'..., or None while its program starts."""
    got = _call(CORE, ['get', t, '--json'])
    st = got.get('status')
    return st.get('state') if isinstance(st, dict) else st


def wait_ready(t, limit=READY_WAIT, pause=1.0):
    end = time.monotonic() + limit
    while True:
        if state(t) in ('idle', 'done'):
            return
        if time.monotonic() > end:
            raise HerdrError(f'Claude in {t} was not ready after {limit} s')
        time.sleep(pause)


def send(t, text):
    """Paste the prompt and press Enter, only if Claude is waiting (idle, or done with its last turn: herdr-core's
    own --if knows only idle). A long one goes as a file to read."""
    if state(t) not in ('idle', 'done'):
        raise Busy(f'Claude in {t} is busy; wait for it to finish, or open a new tab')
    return _type(t, text)


def reply(t, text):
    """The owner's own line from the dashboard's panel: sent when Claude waits, typed through a dialog it shows
    (blocked: a permission asked, a choice), refused while it works."""
    st = state(t)
    if st == 'working':
        raise Busy(f'Claude in {t} is busy; wait for it, or Stop it')
    return _type(t, text, force=st == 'blocked')


def stop(t):
    """Claude's stop key (Esc): its turn ends, the tab stays."""
    return _call(CORE, ['interrupt', t, '--json'])


def _type(t, text, force=False):
    if len(text) > LONG:
        fd, path = tempfile.mkstemp(prefix='lw-prompt-', suffix='.md')
        with os.fdopen(fd, 'w', encoding='utf-8') as f:
            f.write(text)
        text = f'Read {path} and do what it asks; it is my prompt, saved to a file for its length.'
    return _call(CORE, ['send', t, text, '--json', *(['--force'] if force else [])])


def read(t, lines=60):
    """The end of a terminal's screen, as text, trailing blank lines dropped."""
    got = _call(CORE, ['read', t, '--lines', str(int(lines)), '--json'])
    # the screen pads Claude's reply from its footer with blank rows: keep one
    return re.sub(r'\n\s*\n(\s*\n)+', '\n\n', (got.get('text') or '').strip()) if isinstance(got, dict) else ''


def close(book, t):
    """Close the book space's tab that holds terminal t, ending its Claude; with the space's last tab, the space
    (Herdr keeps it under recent spaces). 'tab' or 'space'."""
    s = _space(book)
    tab = next((tb for tb in (s or {}).get('tabs', []) if any(x.get('terminal') == t for x in tb.get('terminals', []))), None)
    if not tab:
        raise LookupError(f'no tab {t} in {space_name(book)}')
    if len(s['tabs']) == 1:
        _call(APP, ['do', 'space.close', '--id', s['id'], '--confirmed', 'true'])
        return 'space'
    _call(APP, ['do', 'tab.close', '--id', tab['id']])
    return 'tab'


def main(argv):
    if argv[:1] == ['status']:
        print(json.dumps(status(), indent=2))
        return 0
    if len(argv) == 4 and argv[0] == 'send':
        with open(argv[3], encoding='utf-8') as f:
            text = f.read()
        t = open_tab(argv[1], argv[2])
        wait_ready(t)
        send(t, text)
        print(f'sent to {t}')
        return 0
    print(__doc__)
    return 2


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
