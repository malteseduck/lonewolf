"""tools/herdr.py and the dashboard's /api/admin/herdr (Send to Herdr, ADR 0036), main paths only: a new tab in
a new or existing book space, the prompt sent once Claude is ready, a busy tab refused, a long prompt sent as a
file, Herdr missing. Herdr itself is a fake (FakeHerdr) standing in for herdr._call: no program is run."""
import json
import os
import time

import pytest

import herdr
import serve
from test_serve import jsend, root  # noqa: F401 (root is a fixture)


class FakeHerdr:
    """The window's spaces and the terminals' states, answering the calls herdr.py makes."""

    def __init__(self):
        self.spaces, self.states, self.sent, self.calls, self.n = [], {}, [], [], 0
        self.name = lambda n: f't{n}'

    def __call__(self, exe, args, timeout=30):
        self.calls.append((os.path.basename(exe), list(args)))
        if args == ['ls']:
            return {'spaces': self.spaces}
        if args[:2] in (['do', 'space.new'], ['do', 'tab.new']):
            o = dict(zip(args[2::2], args[3::2]))
            self.n += 1
            t = self.name(self.n)
            self.states[t] = None  # Claude still starting
            term = {'terminal': t, 'app': 'claude-code', 'status': 'idle'}
            if args[1] == 'space.new':
                self.spaces.append({'id': f'sp{self.n}', 'name': o['--name'], 'tabs': [{'id': f'tb{self.n}', 'name': o['--tab'], 'terminals': [term]}]})
            else:
                next(s for s in self.spaces if s['id'] == o['--space'])['tabs'].append({'id': f'tb{self.n}', 'name': o['--name'], 'terminals': [term]})
            return {'space': 'sp', 'tab': 'tb', 'terminal': t}
        if args[:2] == ['do', 'tab.close']:
            for s in self.spaces:
                s['tabs'] = [tb for tb in s['tabs'] if tb['id'] != args[3]]
            return {}
        if args[:2] == ['do', 'space.close']:
            assert args[4:] == ['--confirmed', 'true']
            self.spaces = [s for s in self.spaces if s['id'] != args[3]]
            return {}
        if args[0] == 'get':
            st = self.states[args[1]]
            if st is None:  # ready at the next look
                self.states[args[1]] = 'idle'
            return {'status': st and {'app': 'claude-code', 'state': st}}
        if args[0] == 'send':
            self.sent.append((args[1], args[2]))
            self.forced = '--force' in args
            return {'started': True}
        if args[0] == 'interrupt':
            self.states[args[1]] = 'idle'
            return {'stopped': True}
        if args[0] == 'read':
            return {'text': f'screen of {args[1]}\n\n', 'complete': True}
        raise AssertionError(args)


@pytest.fixture
def fake(monkeypatch, tmp_path):
    f = FakeHerdr()
    monkeypatch.setattr(herdr, '_call', f)
    monkeypatch.setattr(herdr, 'found', lambda: True)
    monkeypatch.setattr(herdr, 'ROOT', str(tmp_path))
    monkeypatch.setattr(serve, '_herdr_sends', {})
    return f


def test_a_new_tab_starts_claude_in_the_book_space_and_sends_once_ready(fake):
    t = herdr.open_tab('25totw', 'items')
    app, args = fake.calls[-1]
    assert args[:2] == ['do', 'space.new'] and args[args.index('--name') + 1] == 'LW 25totw'
    assert json.loads(args[args.index('--argv') + 1]) == ['claude'] and args[args.index('--focus') + 1] == 'false'
    herdr.wait_ready(t, pause=0)
    herdr.send(t, 'line one\nline two')
    assert fake.sent == [(t, 'line one\nline two')]
    # a second step in the same book is a tab in that space, not a second space
    t2 = herdr.open_tab('25totw', 'rules')
    assert fake.calls[-1][1][:2] == ['do', 'tab.new'] and len(fake.spaces) == 1 and t2 != t
    assert [c['tab'] for c in herdr.claudes('25totw')] == ['items', 'rules']


def test_a_busy_tab_is_refused_and_a_long_prompt_goes_by_file(fake):
    t = herdr.open_tab('25totw', 'items')
    fake.states[t] = 'working'
    with pytest.raises(herdr.HerdrError, match='busy'):
        herdr.send(t, 'x')
    fake.states[t] = 'done'  # finished its last turn: waiting again
    herdr.send(t, 'y' * (herdr.LONG + 1))
    path = fake.sent[-1][1].split()[1]
    with open(path, encoding='utf-8') as f:
        assert f.read() == 'y' * (herdr.LONG + 1)
    os.remove(path)


def test_herdrs_terminal_ids_with_letters_are_taken(fake):
    fake.name = lambda n: 't1g'  # Herdr names terminals t1 ... t1f, t1g: not digits only
    assert herdr.open_tab('28thos', 'repaint-3') == 't1g' and herdr.in_space('28thos', 't1g')
    assert not herdr.TERMINAL.match('t1g;x') and not herdr.TERMINAL.match('1g') and not herdr.TERMINAL.match('t')


def test_a_read_drops_the_blank_rows_between_reply_and_footer(monkeypatch):
    monkeypatch.setattr(herdr, '_call', lambda exe, args, timeout=30: {'text': '\n reply\n\n\n  \n\n footer\n\n'})
    assert herdr.read('t1') == 'reply\n\n footer'


def test_the_dashboard_sends_to_a_new_tab_then_to_an_idle_one(root, fake):  # noqa: F811
    st, got = jsend('POST', '/api/admin/herdr/send', {'book': '25totw', 'step': 'items', 'text': 'do it', 'to': 'new'})
    assert st == 200 and got['phase'] == 'starting'
    t = got['terminal']
    for _ in range(100):  # the thread waits for Claude, then sends
        if serve._herdr_sends[t]['phase'] != 'starting':
            break
        time.sleep(0.02)
    assert serve._herdr_sends[t] == {'phase': 'sent'} and fake.sent == [(t, 'do it')]
    st, got = jsend('GET', f'/api/admin/herdr/{t}')
    assert st == 200 and got == {'phase': 'sent', 'state': 'idle', 'text': f'screen of {t}'}
    st, got = jsend('GET', '/api/admin/herdr')
    assert got['spaces'] == [{'name': 'LW 25totw', 'claudes': [{'terminal': t, 'tab': 'items', 'status': 'idle'}]}]
    st, got = jsend('POST', '/api/admin/herdr/send', {'book': '25totw', 'step': 'items', 'text': 'again', 'to': t})
    assert st == 200 and fake.sent[-1] == (t, 'again')
    # a terminal outside the book's space is never sent to
    st, got = jsend('POST', '/api/admin/herdr/send', {'book': '25totw', 'step': 'items', 'text': 'x', 'to': 't99'})
    assert st == 404 and len(fake.sent) == 2


def test_closing_a_tab_closes_its_space_with_the_last_one(root, fake):  # noqa: F811
    t1, t2 = herdr.open_tab('25totw', 'items'), herdr.open_tab('25totw', 'rules')
    st, got = jsend('POST', '/api/admin/herdr/close', {'book': '25totw', 'terminal': t1})
    assert st == 200 and got == {'closed': 'tab'} and [c['tab'] for c in herdr.claudes('25totw')] == ['rules']
    st, got = jsend('POST', '/api/admin/herdr/close', {'book': '25totw', 'terminal': t2})
    assert st == 200 and got == {'closed': 'space'} and fake.spaces == []
    # a terminal outside the book's space is never closed
    st, got = jsend('POST', '/api/admin/herdr/close', {'book': '25totw', 'terminal': 't99'})
    assert st == 404


def test_the_panel_replies_answers_a_dialog_and_stops_claude(root, fake):  # noqa: F811
    t = herdr.open_tab('25totw', 'items')
    fake.states[t] = 'done'
    st, got = jsend('POST', '/api/admin/herdr/reply', {'book': '25totw', 'terminal': t, 'text': 'now commit it'})
    assert st == 200 and fake.sent[-1] == (t, 'now commit it') and not fake.forced
    # Claude asking leave (a permission dialog) is answered: typed through it
    fake.states[t] = 'blocked'
    st, got = jsend('POST', '/api/admin/herdr/reply', {'book': '25totw', 'terminal': t, 'text': '1'})
    assert st == 200 and fake.sent[-1] == (t, '1') and fake.forced
    # while it works a reply waits; Stop interrupts it
    fake.states[t] = 'working'
    st, got = jsend('POST', '/api/admin/herdr/reply', {'book': '25totw', 'terminal': t, 'text': 'x'})
    assert st == 409 and 'busy' in got['error'] and len(fake.sent) == 2
    st, got = jsend('POST', '/api/admin/herdr/stop', {'book': '25totw', 'terminal': t})
    assert st == 200 and fake.states[t] == 'idle'
    st, got = jsend('POST', '/api/admin/herdr/reply', {'book': '25totw', 'terminal': 't99', 'text': 'x'})
    assert st == 404


def _round_ready(root, code='28thos', n=2):  # noqa: F811
    """A book at step 7: its lettered map, round n's prompt, and the example pair."""
    from test_serve import book, write
    d = book(root, code)
    write(str(d / 'work' / 'map-2k-lettered.jpg'), 'jpg')
    write(str(root / 'maps' / code / 'rounds' / f'prompt-{n}.txt'), 'paint it')
    for f in ('map-2k-lettered.jpg', serve.EXAMPLE_LIGHT):
        write(str(root / 'data' / 'projectaon' / serve.EXAMPLE_BOOK / 'work' / f), 'jpg')
    return d


def test_step_7_sends_the_round_to_agy_with_the_three_pictures_and_the_prompt(root, fake, monkeypatch):  # noqa: F811
    monkeypatch.setattr(herdr, 'agy_found', lambda: True)
    d = _round_ready(root)
    st, got = jsend('POST', '/api/map/28thos/agy/2')
    assert st == 200 and got['terminal'] == 't1' and got['file'] == 'agy-2.png'
    args = fake.calls[-1][1]
    argv = json.loads(args[args.index('--argv') + 1])
    assert argv[0] == herdr.AGY and argv[1] == '-i' and args[args.index('--tab') + 1] == 'repaint-2'
    text = argv[2]
    ex = os.path.join(str(root), 'data', 'projectaon', serve.EXAMPLE_BOOK, 'work')
    order = [os.path.join(ex, 'map-2k-lettered.jpg'), os.path.join(ex, serve.EXAMPLE_LIGHT),
             os.path.join(str(d), 'work', 'map-2k-lettered.jpg')]
    assert all(p in text for p in order) and [text.index(p) for p in order] == sorted(text.index(p) for p in order)
    assert os.path.join(str(root), 'maps', '28thos', 'rounds', 'prompt-2.txt') in text
    assert os.path.join(str(d), 'work', 'agy-2.png') in text and '\n' not in text
    # a round that has its picture, or has no prompt yet, is not sent
    write_round = d / 'work' / 'map-gemini-2.png'
    write_round.write_bytes(b'\x89PNG')
    assert jsend('POST', '/api/map/28thos/agy/2')[0] == 409
    assert jsend('POST', '/api/map/28thos/agy/3')[0] == 404
    write_round.unlink()
    monkeypatch.setattr(herdr, 'agy_found', lambda: False)
    st, got = jsend('POST', '/api/map/28thos/agy/2')
    assert st == 404 and 'agy' in got['error']


def test_agys_picture_is_taken_as_the_round_by_its_bytes(root, monkeypatch):  # noqa: F811
    d = _round_ready(root)
    assert jsend('GET', '/api/map/28thos/agy/2')[1] == {'size': 0}
    assert jsend('POST', '/api/map/28thos/agy/2/take')[0] == 404
    staged = d / 'work' / 'agy-2.png'
    staged.write_bytes(b'not an image')
    assert jsend('POST', '/api/map/28thos/agy/2/take')[0] == 400
    jpeg = b'\xff\xd8\xff' + b'0' * 20  # saved under .png, a JPEG inside: kept as what it is
    staged.write_bytes(jpeg)
    st, got = jsend('GET', '/api/map/28thos/agy/2')
    assert st == 200 and got['size'] == len(jpeg) and got['mtime']
    st, got = jsend('POST', '/api/map/28thos/agy/2/take')
    assert st == 200 and got == {'saved': 'map-gemini-2.jpg', 'size': len(jpeg)}
    assert (d / 'work' / 'map-gemini-2.jpg').read_bytes() == jpeg and not staged.exists()
    staged.write_bytes(jpeg)  # the round has its picture now: not replaced
    assert jsend('POST', '/api/map/28thos/agy/2/take')[0] == 409


def test_herdr_missing_or_failing_is_said(root, monkeypatch):  # noqa: F811
    monkeypatch.setattr(herdr, 'found', lambda: False)
    assert jsend('GET', '/api/admin/herdr')[1]['found'] is False
    st, got = jsend('POST', '/api/admin/herdr/send', {'book': '25totw', 'step': 'items', 'text': 'x'})
    assert st == 404 and 'not found' in got['error']
    monkeypatch.setattr(herdr, 'found', lambda: True)

    def broken(exe, args, timeout=30):
        raise herdr.HerdrError('herdr-app do failed: no window')
    monkeypatch.setattr(herdr, '_call', broken)
    st, got = jsend('POST', '/api/admin/herdr/send', {'book': '25totw', 'step': 'items', 'text': 'x'})
    assert st == 502 and 'no window' in got['error']
