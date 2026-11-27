"""The plan-usage chips' server half (tools/chat/usage.py, ADR 0048; after SunDog's usage tests), main paths: the
rows read from either saved shape with their lights, a passed reset reading 0%, a run's rate-limit line saved, agy's
rows while Claude is paused, a stale snapshot refreshed by the fake and a fresh one left alone, and the route."""
import json
import os
import time

import pytest

from chat import fallback, runner, usage
from test_chat_route import PORT, call, chat  # noqa: F401 (chat is an autouse fixture)
from test_serve import root  # noqa: F401 (a fixture chat needs)
from test_chat_runner import FIX


@pytest.fixture(autouse=True)
def files(tmp_path, monkeypatch):
    monkeypatch.setenv('LW_USAGE_FILE', str(tmp_path / 'usage.json'))
    monkeypatch.setenv('LW_AGY_USAGE_FILE', str(tmp_path / 'agy-usage.json'))
    monkeypatch.delenv('FAKE_USAGE', raising=False)
    monkeypatch.setitem(usage._last_try, 'at', 0.0)
    yield tmp_path


def save(name, data, tmp):
    (tmp / name).write_text(json.dumps(data), encoding='utf-8')


def test_rows_from_a_rate_limit_line_with_their_lights():
    later = time.time() + 3600
    snap = {'saved_at': '2026-11-26T10:00:00Z', 'rate_limit_info': {'unifiedWindows': {
        'five_hour': {'utilization': 0.42, 'resetsAt': later}, 'seven_day': {'utilization': 0.95, 'resetsAt': later}}}}
    got = usage.usage_rows(snap)
    assert [(w['label'], w['pct'], w['light']) for w in got['windows']] == [('5h', 42, 'green'), ('7d', 95, 'red')]
    assert got['saved_at'].startswith('2026-11-26T10:00:00')


def test_a_window_whose_reset_has_passed_reads_nought():
    snap = {'rate_limits': {'five_hour': {'used_percentage': 70, 'resets_at': time.time() - 60}}}
    assert [(w['pct'], w['light']) for w in usage.usage_rows(snap)['windows']] == [(0, 'green')]
    assert usage.usage_rows({'rate_limits': {'seven_day': {'used_percentage': 60}}})['windows'][0]['light'] == 'yellow'


def test_a_runs_rate_limit_line_is_saved_and_other_lines_are_not(files):
    usage.save_usage_line('{"type":"stream_event"}')
    assert not (files / 'usage.json').exists()
    usage.save_usage_line(json.dumps({'type': 'rate_limit_event', 'rate_limit_info': {'unifiedWindows': {
        'five_hour': {'utilization': 0.3, 'resetsAt': time.time() + 600}}}}))
    assert [w['pct'] for w in usage.get_usage()['windows']] == [30]


def test_agys_rows_while_claude_is_paused(files):
    save('agy-usage.json', {'saved_at': '2026-11-26T10:00:00Z', 'command': {'name': 'usage', 'data': {'groups': [
        {'name': 'Gemini Models', 'buckets': [{'window': '5h', 'remaining_fraction': 0.4, 'reset_time': time.time() + 600}]}]}}}, files)
    assert usage.get_usage()['agent'] == 'claude'
    fallback.remember_claude_limit('usage limit reached')
    got = usage.get_usage()
    assert got['agent'] == 'agy' and [(w['label'], w['pct']) for w in got['windows']] == [('5h', 60)]


def test_a_stale_snapshot_is_refreshed_by_one_probe(files, monkeypatch):
    monkeypatch.setenv('FAKE_USAGE', '0.55')
    usage.refresh_usage()
    assert [(w['pct'], w['light']) for w in usage.get_usage()['windows']] == [(55, 'yellow')] * 2


def test_a_fresh_snapshot_starts_no_probe(files, monkeypatch):
    save('usage.json', {'saved_at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'rate_limits': {
        'five_hour': {'used_percentage': 10, 'resets_at': time.time() + 600}}}, files)
    monkeypatch.setenv('LW_CLAUDE', os.path.join(FIX, 'no-such-program'))
    monkeypatch.setenv('FAKE_USAGE', '0.9')
    usage.refresh_usage()
    assert [w['pct'] for w in usage.get_usage()['windows']] == [10]


def test_agys_probe_while_claude_is_paused(files, monkeypatch):
    monkeypatch.setenv('FAKE_USAGE', '0.25')
    fallback.remember_claude_limit('usage limit reached')
    usage.refresh_usage()
    got = usage.get_usage()
    assert got['agent'] == 'agy' and [w['pct'] for w in got['windows']] == [25, 25]


def test_a_run_keeps_the_numbers_current(files, monkeypatch):
    monkeypatch.setenv('FAKE_USAGE', '0.2')
    h = call('POST', '/api/chat', {'message': 'hi'})
    assert h.status == 200
    assert [w['pct'] for w in usage.get_usage()['windows']] == [20, 20]


def test_the_route_answers_this_machine_only():
    h = call('GET', '/api/chat/usage', headers={'Host': f'127.0.0.1:{PORT}'})
    assert h.status == 200 and json.loads(h.out) == {'agent': 'claude', 'saved_at': None, 'windows': []}
    assert call('GET', '/api/chat/usage', headers={'Host': f'evil.example:{PORT}'}).status == 403


def test_a_probe_that_saves_nothing_is_not_tried_again_at_once(files, monkeypatch):
    usage.refresh_usage()  # the fake prints no usage: nothing saved
    monkeypatch.setenv('FAKE_USAGE', '0.5')
    usage.refresh_usage()
    assert usage.get_usage()['windows'] == []
