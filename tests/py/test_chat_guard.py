"""tools/chat/guard.py, args.py, sessions.py (the agent drawer, ADR 0048; after SunDog's chat-guard, chat-args and
chat-sessions tests): where a request may come from (rule 1), the argv for Claude and agy (rules 2 and 3), and the
sessions this server may resume (rule 4). Main paths only."""
import email.message
import json

import pytest

from chat import args, guard, sessions

PORT = '8766'
SESSION = 'a1b2c3d4-1234-4abc-8def-0123456789ab'


def hdrs(**kw):
    """Request headers as the server's handler holds them (case-insensitive), with the drawer's own by default."""
    m = email.message.Message()
    kw.setdefault('host', f'127.0.0.1:{PORT}')
    kw.setdefault('x_lonewolf_chat', '1')
    for k, v in kw.items():
        if v is not None:
            m[k.replace('_', '-')] = v
    return m


def ok(body, **kw):
    got = guard.check_request(hdrs(**kw), body, PORT)
    assert got['ok'], got
    return got


def refused(body, status, **kw):
    got = guard.check_request(hdrs(**kw), body, PORT)
    assert not got['ok'] and got['status'] == status, got
    return got['reason']


# ---- where the request came from (rule 1) ----

def test_passes_this_server_by_either_name_with_or_without_a_matching_origin():
    ok({'message': 'hi'})
    ok({'message': 'hi'}, host=f'localhost:{PORT}')
    ok({'message': 'hi'}, origin=f'http://localhost:{PORT}', host=f'localhost:{PORT}')
    ok({'message': 'hi'}, host=f'LOCALHOST:{PORT}', sec_fetch_site='same-origin')
    ok({'message': 'hi'}, sec_fetch_site='none')


@pytest.mark.parametrize('kw', [
    {'host': f'example.com:{PORT}'},
    {'host': '127.0.0.1:9999'},                    # another server on this machine
    {'host': f'127.0.0.1.evil.example:{PORT}'},    # only begins with the loopback address
    {'host': '127.0.0.1'},                          # no port
    {'host': None},
    {'origin': 'http://evil.example'},
    {'origin': f'https://127.0.0.1:{PORT}'},
    {'origin': 'null'},
    {'sec_fetch_site': 'cross-site'},
    {'x_lonewolf_chat': None},                     # the header that forces a preflight
])
def test_refuses_anything_but_this_apps_own_page(kw):
    assert refused({'message': 'hi'}, 403, **kw)


def test_where_it_came_from_is_settled_before_the_body_is_read():
    assert guard.check_request(hdrs(host='evil:1'), 'not an object', PORT)['status'] == 403


def test_this_machines_name_and_its_tailscale_name_pass_and_extra_hosts_are_whole_names(monkeypatch):
    monkeypatch.setattr(guard, 'SELF_HOST', 'wolfpc')
    monkeypatch.setattr(guard, 'EXTRA', ['100.64.0.7'])
    ok({'message': 'hi'}, host=f'wolfpc:{PORT}')
    ok({'message': 'hi'}, host=f'wolfpc.tail1234.ts.net:{PORT}', origin=f'http://wolfpc.tail1234.ts.net:{PORT}')
    ok({'message': 'hi'}, host=f'100.64.0.7:{PORT}')
    refused({'message': 'hi'}, 403, host=f'100.64.0.70:{PORT}')
    refused({'message': 'hi'}, 403, host=f'evil.wolfpc.ts.net:{PORT}')
    refused({'message': 'hi'}, 403, host=f'192.168.1.5:{PORT}')


def test_extra_hosts_are_read_from_lw_extra_hosts(monkeypatch):
    monkeypatch.setenv('LW_EXTRA_HOSTS', ' 100.64.0.7 , bad name!, ipad.local ')
    assert guard.extra_hosts() == ['100.64.0.7', 'ipad.local']


# ---- the body ----

@pytest.mark.parametrize('body', ['text', [1], None, {'message': 3}, {}])
def test_refuses_a_body_without_a_message(body):
    assert refused(body, 400)


@pytest.mark.parametrize('msg', ['', '   ', '​﻿  '])
def test_refuses_an_empty_message_invisible_characters_counted_as_nothing(msg):
    refused({'message': msg}, 400)


def test_trims_the_message_and_counts_its_limit_in_characters():
    assert ok({'message': '  hi  '})['message'] == 'hi'
    ok({'message': '\U0001F43A' * guard.MESSAGE_LIMIT})  # one wolf is one character
    refused({'message': 'x' * (guard.MESSAGE_LIMIT + 1)}, 400)


def test_a_session_id_must_be_one():
    assert ok({'message': 'hi', 'sessionId': SESSION})['sessionId'] == SESSION
    for bad in ('../../etc/passwd', SESSION.upper(), SESSION + '\n', 3):
        refused({'message': 'hi', 'sessionId': bad}, 400)


def test_a_model_or_page_not_allowed_is_dropped_not_refused():
    assert ok({'message': 'hi', 'model': 'sonnet'})['model'] == 'sonnet'
    assert 'model' not in ok({'message': 'hi', 'model': '--dangerously-skip-permissions'})
    assert ok({'message': 'hi', 'page': ' Dashboard (/tools/admin/) '})['page'] == 'Dashboard (/tools/admin/)'
    for bad in ('x' * (guard.PAGE_LIMIT + 1), 'a\nb', 5):
        assert 'page' not in ok({'message': 'hi', 'page': bad})


def test_what_is_in_view_is_kept_like_the_page_and_dropped_when_not_allowed():
    assert ok({'message': 'hi', 'view': ' Book 01xx, step maps '})['view'] == 'Book 01xx, step maps'
    for bad in ('x' * (guard.VIEW_LIMIT + 1), 'a\nb', 5, '  '):
        assert 'view' not in ok({'message': 'hi', 'view': bad})


def test_the_agent_is_claude_or_agy_from_the_fixed_list_and_nothing_else():
    assert ok({'message': 'hi'})['agent'] == 'claude'
    assert ok({'message': 'hi', 'agent': 'agy'})['agent'] == 'agy'
    refused({'message': 'hi', 'agent': 'bash'}, 400)
    refused({'message': 'hi', 'agent': 'agy --mode yolo'}, 400)


# ---- the argv (rules 2 and 3) ----

def test_claude_argv_always_auto_mode_the_message_last_after_the_separator():
    a = args.build_args({'message': '--dangerously-skip-permissions', 'sessionId': SESSION, 'model': 'opus'})
    assert a[:2] == ['-p', '--output-format']
    assert a[a.index('--permission-mode') + 1] == 'auto'
    assert a[a.index('--permission-prompts') + 1] == 'none'
    assert a[a.index('--resume') + 1] == SESSION and a[a.index('--model') + 1] == 'opus'
    assert a[-2:] == ['--', '--dangerously-skip-permissions'] and a.count('--') == 1
    assert 'bypassPermissions' not in a and '--dangerously-skip-permissions' not in a[:-1]


def test_the_page_goes_in_the_system_prompt_before_the_separator():
    a = args.build_args({'message': '/skill go', 'page': 'Map editor'})
    i = a.index('--append-system-prompt')
    assert 'Lone Wolf dashboard page "Map editor"' in a[i + 1] and i < a.index('--')
    assert a[-1] == '/skill go'
    assert '--append-system-prompt' not in args.build_args({'message': 'hi'})


def test_what_is_in_view_goes_in_the_system_prompt_with_the_page():
    a = args.build_args({'message': 'hi', 'page': 'Book import', 'view': 'Book 01xx, step maps'})
    line = a[a.index('--append-system-prompt') + 1]
    assert 'page "Book import"' in line and 'Book 01xx, step maps' in line
    assert a[-1] == 'hi' and 'Book 01xx' not in ' '.join(a[a.index('--'):])
    g = args.build_agy_args({'message': 'hi', 'page': 'Map editor', 'view': 'step 7'})
    assert g[-1].startswith('-p=[') and 'step 7' in g[-1].split(']')[0]


def test_agy_argv_one_prompt_element_and_the_books_folder_added(monkeypatch):
    monkeypatch.delenv('LW_AGY_MODEL', raising=False)
    a = args.build_agy_args({'message': 'line one\n--mode yolo', 'page': 'Map editor'})
    assert a[:4] == ['--output-format', 'stream-json', '--mode', 'auto']
    assert a[a.index('--add-dir') + 1].replace('\\', '/').endswith('data/projectaon')
    assert a[-1].startswith('-p=[The user sent this message from the Lone Wolf dashboard page "Map editor"')
    assert a[-1].endswith('line one\n--mode yolo') and len([x for x in a if x.startswith('-p')]) == 1


# ---- the sessions this server started (rule 4) ----

@pytest.fixture
def sfile(tmp_path, monkeypatch):
    f = tmp_path / '.chat-sessions.json'
    monkeypatch.setenv('LW_CHAT_SESSIONS_FILE', str(f))
    return f


def test_a_session_is_owned_once_recorded_once_and_survives_a_reload(sfile):
    assert not sessions.owns_session(SESSION)
    sessions.remember_session(SESSION)
    sessions.remember_session(SESSION)
    assert sessions.owns_session(SESSION)
    assert json.loads(sfile.read_text()) == [SESSION]


def test_sessions_keep_the_newest_past_the_cap(sfile, monkeypatch):
    monkeypatch.setattr(sessions, 'CAP', 3)
    ids = [f'{i:08x}-1234-4abc-8def-0123456789ab' for i in range(5)]
    for i in ids:
        sessions.remember_session(i)
    assert json.loads(sfile.read_text()) == ids[-3:]


def test_a_broken_sessions_file_reads_as_none_and_a_failed_write_never_throws(sfile, tmp_path, monkeypatch):
    sfile.write_text('{"not": "a list"}')
    assert not sessions.owns_session(SESSION)
    sfile.write_text(json.dumps([SESSION, 5, None]))
    assert sessions.owns_session(SESSION)
    monkeypatch.setenv('LW_CHAT_SESSIONS_FILE', str(tmp_path / 'no' / 'such' / 'dir' / 'f.json'))
    sessions.remember_session(SESSION)  # nothing raised


def test_the_default_sessions_file_is_in_the_repository(monkeypatch):
    monkeypatch.delenv('LW_CHAT_SESSIONS_FILE', raising=False)
    import os
    assert os.path.dirname(sessions.sessions_file()) == sessions.ROOT
