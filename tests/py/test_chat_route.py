"""The agent drawer's routes in tools/serve.py, /api/chat/... (ADR 0048; after SunDog's chat-route, chat-frames and
chat-image tests), main paths: a run streamed as server-sent events, every refusal before anything starts (rule 1,
rule 4, rule 5), attach from an index, stop, and pasted images. The programs are the fakes (rule 11)."""
import json
import os
import types

import pytest

import serve
from chat import guard, runner, sessions
from test_chat_runner import FIX, SID
from test_serve import make, root  # noqa: F401 (root is a fixture)

PORT = 8766
OWN = {'Host': f'127.0.0.1:{PORT}', 'X-LoneWolf-Chat': '1', 'Content-Type': 'application/json'}
PNG = b'\x89PNG\r\n\x1a\n' + b'\0' * 24


@pytest.fixture(autouse=True)
def chat(root, tmp_path, monkeypatch):
    import chat as chat_pkg
    for mod in (chat_pkg, runner, sessions):
        monkeypatch.setattr(mod, 'ROOT', str(root))
    monkeypatch.setenv('LW_CLAUDE', os.path.join(FIX, 'fake_claude.py'))
    monkeypatch.setenv('LW_AGY', os.path.join(FIX, 'fake_agy.py'))
    monkeypatch.setenv('LW_CHAT_SESSIONS_FILE', str(tmp_path / 'sessions.json'))
    monkeypatch.setenv('LW_AGENT_STATE', str(tmp_path / 'limited.json'))
    for k in ('FAKE_MODE', 'FAKE_ARGS_FILE', 'LW_MAX_RUNS', 'LW_CHAT_MODEL'):
        monkeypatch.delenv(k, raising=False)
    yield
    runner.kill_all()


def call(method, path, body=b'', headers=OWN, **kw):
    if not isinstance(body, bytes):
        body = json.dumps(body).encode()
    h = make(method, path, body, headers, **kw)
    h.server = types.SimpleNamespace(server_address=('127.0.0.1', PORT))
    getattr(h, 'do_' + method)()
    h.out = h.wfile.getvalue()
    return h


def frames(h):
    """The stream's frames as (event, id, data)."""
    got = []
    for block in h.out.decode('utf-8').split('\n\n'):
        ev = fid = None
        data = []
        for line in block.split('\n'):
            if line.startswith('event: '):
                ev = line[7:]
            elif line.startswith('id: '):
                fid = int(line[4:])
            elif line.startswith('data: '):
                data.append(line[6:])
        if data:
            got.append((ev, fid, json.loads('\n'.join(data))))
    return got


def test_a_message_streams_a_run_frame_then_every_event_numbered():
    h = call('POST', '/api/chat', {'message': 'hi', 'page': 'Dashboard'})
    assert h.status == 200 and h.sent['Content-Type'].startswith('text/event-stream') and h.close_connection
    fr = frames(h)
    assert fr[0][0] == 'run' and runner.get_run(fr[0][2]['id'])
    assert [f[1] for f in fr[1:]] == list(range(len(fr) - 1))
    assert fr[-1][2]['kind'] == 'done'


@pytest.mark.parametrize('headers,status', [
    ({**OWN, 'X-LoneWolf-Chat': ''}, 403),
    ({**OWN, 'Origin': 'http://evil.example'}, 403),
    ({**OWN, 'Content-Type': 'text/plain'}, 415),
])
def test_a_request_not_from_the_drawer_starts_nothing(headers, status, tmp_path, monkeypatch):
    monkeypatch.setenv('FAKE_ARGS_FILE', str(tmp_path / 'args.json'))
    h = call('POST', '/api/chat', {'message': 'hi'}, headers)
    assert h.status == status and not os.path.exists(tmp_path / 'args.json')


def test_the_ipad_over_tailscale_may_use_it(monkeypatch):
    monkeypatch.setattr(guard, 'SELF_HOST', 'wolfpc')
    h = call('POST', '/api/chat', {'message': 'hi'}, {**OWN, 'Host': f'wolfpc.tail1.ts.net:{PORT}'}, addr='100.64.0.9')
    assert h.status == 200


def test_only_a_conversation_this_server_started_is_resumed_and_one_reply_at_a_time(monkeypatch):
    assert call('POST', '/api/chat', {'message': 'hi', 'sessionId': SID}).status == 403
    sessions.remember_session(SID)
    monkeypatch.setenv('FAKE_MODE', 'hang')
    started = runner.start_run({'message': 'a', 'agent': 'claude', 'sessionId': SID})
    assert call('POST', '/api/chat', {'message': 'hi', 'sessionId': SID}).status == 409
    runner.stop_run(started.id)


def test_past_the_cap_and_the_queue_a_run_is_refused(monkeypatch):
    monkeypatch.setenv('FAKE_MODE', 'hang')
    monkeypatch.setenv('LW_MAX_RUNS', '1')
    monkeypatch.setenv('LW_CHAT_QUEUE_LIMIT', '1')
    runner.start_run({'message': 'a', 'agent': 'claude'})
    runner.start_run({'message': 'b', 'agent': 'claude'})
    assert call('POST', '/api/chat', {'message': 'c'}).status == 429


def test_attach_reads_a_run_from_an_index_and_stop_says_whether_it_stopped():
    rid = frames(call('POST', '/api/chat', {'message': 'hi'}))[0][2]['id']
    fr = frames(call('POST', '/api/chat/attach', {'id': rid, 'from': 3}))
    assert fr[0] == ('run', None, {'id': rid}) and fr[1][1] == 3
    assert call('POST', '/api/chat/attach', {'id': '00000000-0000-4000-8000-00000000000f', 'from': 0}).status == 404
    assert call('POST', '/api/chat/attach', {'id': rid, 'from': -1}).status == 400
    assert call('POST', '/api/chat/attach', {'id': rid, 'from': 0}, {**OWN, 'X-LoneWolf-Chat': ''}).status == 403
    h = call('POST', '/api/chat/stop', {'id': rid})
    assert h.status == 200 and json.loads(h.out) == {'stopped': False}


def test_a_run_on_agy_is_asked_for_by_name(tmp_path, monkeypatch):
    monkeypatch.setenv('FAKE_ARGS_FILE', str(tmp_path / 'args.json'))
    fr = frames(call('POST', '/api/chat', {'message': 'repaint', 'agent': 'agy'}))
    assert fr[1][2] == {'kind': 'session', 'id': '11111111-0000-4000-8000-000000000000', 'model': 'agy'}
    assert os.path.exists(str(tmp_path / 'args.json') + '.agy') and not os.path.exists(tmp_path / 'args.json')


def test_a_pasted_image_is_saved_in_the_repository_and_served_back(root):
    h = call('POST', '/api/chat/image', PNG, {**OWN, 'Content-Type': 'image/png'})
    got = json.loads(h.out)
    assert h.status == 200 and os.path.dirname(got['path']) == os.path.join(str(root), '.chat-images')
    assert got['line'] == f'[Pasted image: {got["path"]}]'
    g = call('GET', '/api/chat/image?path=' + got['path'], headers={'Host': f'127.0.0.1:{PORT}'})
    assert g.status == 200 and g.out == PNG and g.sent['Content-Type'] == 'image/png'


def test_an_image_must_be_one_and_only_a_saved_one_is_served(root):
    assert call('POST', '/api/chat/image', b'GIF89a' + b'\0' * 20, {**OWN, 'Content-Type': 'image/png'}).status == 415
    assert call('POST', '/api/chat/image', PNG, {**OWN, 'Content-Type': 'image/png', 'X-LoneWolf-Chat': ''}).status == 403
    secret = root / 'backups' / '20260101T000000-0000abcd.png'
    secret.parent.mkdir(parents=True)
    secret.write_bytes(PNG)
    assert call('GET', f'/api/chat/image?path={secret}', headers={'Host': f'127.0.0.1:{PORT}'}).status == 404


def test_step_7_prepares_the_agy_message_and_clears_an_earlier_try(root):
    from test_serve import book, write
    d = str(book(root, '28thos'))
    write(os.path.join(str(root), 'maps', '28thos', 'rounds', 'prompt-2.txt'), 'stand-in prompt')
    stale = write(os.path.join(d, 'work', 'agy-2.png'), PNG)
    assert call('POST', '/api/map/28thos/agy/2', headers={}).status == 404  # no lettered map yet
    write(os.path.join(d, 'work', 'map-2k-lettered.jpg'), b'\xff\xd8\xff' + b'\0' * 20)
    h = call('POST', '/api/map/28thos/agy/2', headers={})
    got = json.loads(h.out)
    assert h.status == 200 and got['file'] == 'agy-2.png' and not os.path.exists(stale)
    assert os.path.join(d, 'work', 'agy-2.png') in got['text'] and 'prompt-2.txt' in got['text']
    write(os.path.join(d, 'work', 'map-gemini-2.png'), PNG)
    assert call('POST', '/api/map/28thos/agy/2', headers={}).status == 409


def test_the_release_server_has_no_agent():
    serve.RELEASE = True
    try:
        assert call('POST', '/api/chat', {'message': 'hi'}).status == 404
    finally:
        serve.RELEASE = False
