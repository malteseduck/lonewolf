"""tools/chat/events.py, fallback.py, runner.py (the agent drawer, ADR 0048; after SunDog's chat-events, chat-runner and
chat-fallback tests), main paths: a run read as events, its failures in fixed words, stop and timeout, the cap and the
queue, a finished run kept for a late reader, Claude's usage limit handing the run to agy, and a run on agy itself.
The programs are fakes (tests/py/fixtures): the real claude and agy are never started (rule 11)."""
import json
import os
import sys
import time

import pytest

from chat import events, fallback, runner, sessions

FIX = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fixtures')
SID = '00000000-0000-4000-8000-000000000000'


@pytest.fixture(autouse=True)
def fakes(tmp_path, monkeypatch):
    monkeypatch.setenv('LW_CLAUDE', os.path.join(FIX, 'fake_claude.py'))
    monkeypatch.setenv('LW_AGY', os.path.join(FIX, 'fake_agy.py'))
    monkeypatch.setenv('LW_CHAT_SESSIONS_FILE', str(tmp_path / 'sessions.json'))
    monkeypatch.setenv('LW_AGENT_STATE', str(tmp_path / 'limited.json'))
    monkeypatch.setenv('FAKE_ARGS_FILE', str(tmp_path / 'args.json'))
    for k in ('FAKE_MODE', 'LW_MAX_RUNS', 'LW_CHAT_TIMEOUT_MS', 'LW_AGENT_FALLBACK', 'LW_CHAT_QUEUE_LIMIT'):
        monkeypatch.delenv(k, raising=False)
    yield tmp_path
    runner.kill_all()


def collect(run, wait=20):
    """Every event of the run, once it is over."""
    got, end = [], time.time() + wait
    while time.time() < end:
        evs, over = run.wait_from(len(got), 0.2)
        got += evs
        if over and not evs:
            return got
    raise AssertionError(f'run still going after {wait}s: {got}')


def kinds(evs):
    return [e['kind'] for e in evs]


def until(cond, wait=10):
    end = time.time() + wait
    while time.time() < end:
        if cond():
            return
        time.sleep(0.05)
    raise AssertionError('timed out')


def args_of(tmp, agy=False):
    with open(str(tmp / 'args.json') + ('.agy' if agy else ''), encoding='utf-8') as f:
        return json.load(f)


# ---- the event parser ----

def test_claude_lines_become_drawer_events():
    assert events.parse_line('{"type":"system","subtype":"init","session_id":"s1","model":"m"}') == [{'kind': 'session', 'id': 's1', 'model': 'm'}]
    assert events.parse_line('not json') == [] and events.parse_line('') == []
    tool = events.parse_line(json.dumps({'type': 'assistant', 'message': {'content': [
        {'type': 'text', 'text': 'skipped'},
        {'type': 'tool_use', 'id': 't', 'name': 'Bash', 'input': {'command': 'git commit -m x'}}]}}))
    assert tool == [{'kind': 'tool', 'id': 't', 'name': 'Bash', 'summary': 'git commit -m x', 'writes': True}]
    done = events.parse_line(json.dumps({'type': 'result', 'subtype': 'success', 'result': 'r', 'num_turns': 2, 'duration_ms': 9,
                                         'permission_denials': [{'tool_use_id': 'd', 'tool_name': 'Write', 'tool_input': {'file_path': 'a.txt'}}]}))
    assert done == [{'kind': 'done', 'ok': True, 'text': 'r', 'turns': 2, 'ms': 9, 'denied': [{'id': 'd', 'tool': 'Write', 'summary': 'a.txt'}]}]


def test_agy_lines_become_the_same_events():
    assert events.parse_line('{"event":"init","conversation_id":"c"}') == [{'kind': 'session', 'id': 'c', 'model': 'agy'}]
    act = events.parse_line(json.dumps({'event': 'step_update', 'step_update': {'step_type': 'tool', 'step_index': 4, 'state': 'ACTIVE',
                                                                                'tool_name': 'run_command', 'tool_info': {'parameters': {'CommandLine': 'dir'}}}}))
    assert act == [{'kind': 'tool', 'id': 'step-4', 'name': 'run_command', 'summary': 'dir', 'writes': False}]
    err = events.parse_line(json.dumps({'event': 'step_update', 'step_update': {'step_type': 'tool', 'step_index': 4, 'state': 'ERROR',
                                                                                'tool_name': 'x', 'tool_info': {'error': {'message': 'no'}}}}))
    assert err == [{'kind': 'tool_result', 'id': 'step-4', 'ok': False, 'text': 'no'}]
    res = events.parse_line('{"event":"result","result":{"status":"SUCCESS","response":"ok","num_turns":1,"duration_seconds":1.5}}')
    assert res[0]['ok'] and res[0]['ms'] == 1500


def test_a_path_inside_the_repository_is_shown_relative():
    from chat import ROOT
    got = events.summarize_input('Read', {'file_path': os.path.join(ROOT, 'tools', 'serve.py')})
    assert got.replace('\\', '/') == 'tools/serve.py'


# ---- a run ----

def test_a_run_reads_as_events_records_its_session_and_works_in_the_repository(fakes):
    run = runner.start_run({'message': '--version', 'agent': 'claude'})
    evs = collect(run)
    assert kinds(evs) == ['session', 'text', 'text', 'tool', 'tool_result', 'done']
    assert evs[-1]['ok'] and sessions.owns_session(SID)
    a = args_of(fakes)
    assert a['argv'][-2:] == ['--', '--version'] and a['web_chat'] == '1'
    assert os.path.samefile(a['cwd'], runner.ROOT)


def test_a_failure_reaches_the_page_in_fixed_words_and_the_detail_goes_to_the_log(monkeypatch, capsys):
    monkeypatch.setenv('FAKE_MODE', 'crash')
    evs = collect(runner.start_run({'message': 'hi', 'agent': 'claude'}))
    assert evs[-1] == {'kind': 'error', 'message': 'claude stopped without a reply (exit code 2). The server log has the details.'}
    assert 'hunter2' not in json.dumps(evs)
    assert '[lw-chat]' in capsys.readouterr().err


def test_a_missing_program_ends_the_run_with_an_error(monkeypatch):
    monkeypatch.setenv('LW_CLAUDE', os.path.join(FIX, 'no_such_program.exe'))
    monkeypatch.setenv('LW_AGENT_FALLBACK', '')
    evs = collect(runner.start_run({'message': 'hi', 'agent': 'claude'}))
    assert evs == [{'kind': 'error', 'message': 'Could not start claude. The server log has the details.'}]


def test_a_line_too_long_is_dropped_and_the_run_goes_on(monkeypatch):
    monkeypatch.setenv('FAKE_MODE', 'bigline')
    evs = collect(runner.start_run({'message': 'hi', 'agent': 'claude'}))
    assert {'kind': 'error', 'message': 'A line of output was too long to read, so it was dropped.'} in evs
    assert evs[-1]['kind'] == 'done'


def test_stop_ends_a_live_run_and_the_timeout_ends_a_forgotten_one(monkeypatch):
    monkeypatch.setenv('FAKE_MODE', 'hang')
    run = runner.start_run({'message': 'hi', 'agent': 'claude'})
    until(lambda: run.wait_from(0, 0)[0])  # its init line arrived: the program is up
    assert runner.stop_run(run.id)
    collect(run)
    assert run.over() and runner.live_runs() == 0
    monkeypatch.setenv('LW_CHAT_TIMEOUT_MS', '300')
    evs = collect(runner.start_run({'message': 'hi', 'agent': 'claude'}))
    assert {'kind': 'error', 'message': 'Stopped after 0.3 seconds.'} in evs


def test_a_finished_run_stays_readable_from_any_index():
    run = runner.start_run({'message': 'hi', 'agent': 'claude'})
    evs = collect(run)
    assert runner.get_run(run.id) is run
    assert run.wait_from(3, 0) == (evs[3:], True)


def test_two_runs_at_once_then_a_queue_then_a_refusal(monkeypatch):
    monkeypatch.setenv('FAKE_MODE', 'hang')
    monkeypatch.setenv('LW_MAX_RUNS', '1')
    monkeypatch.setenv('LW_CHAT_QUEUE_LIMIT', '1')
    first = runner.start_run({'message': 'a', 'agent': 'claude', 'sessionId': SID})
    second = runner.start_run({'message': 'b', 'agent': 'claude'})
    assert runner.run_state(first.id) == 'live' and runner.run_state(second.id) == 'queued'
    assert runner.running_for_session(SID)
    with pytest.raises(runner.TooManyRuns):
        runner.start_run({'message': 'c', 'agent': 'claude'})
    runner.stop_run(first.id)
    until(lambda: runner.run_state(second.id) == 'live')
    runner.stop_run(second.id)
    collect(second)


def test_a_queued_run_stopped_before_it_starts_says_so(monkeypatch):
    monkeypatch.setenv('FAKE_MODE', 'hang')
    monkeypatch.setenv('LW_MAX_RUNS', '1')
    first = runner.start_run({'message': 'a', 'agent': 'claude'})
    second = runner.start_run({'message': 'b', 'agent': 'claude'})
    runner.stop_run(second.id)
    assert collect(second) == [{'kind': 'error', 'message': 'Stopped before it started.'}]
    runner.stop_run(first.id)


# ---- agy: Claude's fallback, and a run of its own ----

def test_claudes_usage_limit_hands_the_run_to_agy_and_the_next_run_starts_there(fakes, monkeypatch):
    monkeypatch.setenv('FAKE_MODE', 'limit')
    monkeypatch.setenv('FAKE_RESET', str(int(time.time()) + 3600))
    evs = collect(runner.start_run({'message': 'hi', 'agent': 'claude'}))
    assert [e for e in evs if e['kind'] == 'session'][-1]['model'] == 'agy'
    assert evs[-1]['kind'] == 'done' and evs[-1]['ok']
    assert not any(e['kind'] == 'done' and not e['ok'] for e in evs)  # the refusal itself is not shown as the reply
    assert fallback.claude_paused_until() is not None
    os.remove(str(fakes / 'args.json.agy'))
    collect(runner.start_run({'message': 'again', 'agent': 'claude'}))
    assert args_of(fakes, agy=True)['argv'][-1] == '-p=again'


def test_an_ordinary_failure_never_falls_back(fakes, monkeypatch):
    monkeypatch.setenv('FAKE_MODE', 'crash')
    collect(runner.start_run({'message': 'hi', 'agent': 'claude'}))
    assert not os.path.exists(str(fakes / 'args.json.agy')) and fallback.claude_paused_until() is None


def test_a_run_on_agy_never_starts_claude(fakes):
    evs = collect(runner.start_run({'message': 'repaint', 'agent': 'agy', 'page': 'Map editor'}))
    assert kinds(evs) == ['session', 'text', 'text', 'tool', 'tool_result', 'done']
    assert not os.path.exists(str(fakes / 'args.json'))
    a = args_of(fakes, agy=True)['argv']
    assert '--add-dir' in a and a[-1].endswith('\n\nrepaint')


def test_the_limit_pause_reads_its_reset_and_is_cleared(monkeypatch):
    t0 = time.time()
    until_ = fallback.remember_claude_limit(f'usage limit reached|{int(t0) + 7200}', t0)
    assert abs(until_ - (int(t0) + 7200)) < 2
    assert fallback.claude_paused_until(t0) == until_
    assert fallback.claude_paused_until(until_ + 1) is None  # passed: cleared
    assert fallback.is_limit_text("You've hit your weekly limit") and not fallback.is_limit_text('exit code 2')


def test_the_pause_file_defaults_to_the_repository(monkeypatch):
    monkeypatch.delenv('LW_AGENT_STATE', raising=False)
    assert os.path.dirname(fallback.pause_file()) == runner.ROOT
