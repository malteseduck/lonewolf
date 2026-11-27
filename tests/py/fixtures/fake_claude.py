"""Stands in for claude (and, as fake_agy.py, for agy) so the tests never spend the owner's quota (rule 11, after
SunDog's test/fixtures/fake_claude.mjs). FAKE_MODE picks what it does; FAKE_ARGS_FILE, when set, gets
{argv, cwd, web_chat} as JSON first. Its lines are made-up stand-ins, never a real run's text.
  ok        init, two text deltas, a tool call and its result, a success result; exit 0
  crash     init, an error naming a path on stderr, exit 2
  hang      init, then waits (to be stopped or timed out)
  limit     init, then a failed result saying the usage limit was hit, reset at FAKE_RESET (epoch seconds)
  bigline   init, a line over the runner's limit, then as ok
  flood     init, FAKE_COUNT text deltas, then a success result
FAKE_USAGE (a fraction used, e.g. 0.42), when set: Claude prints a rate-limit line with that for both windows before
anything else, and agy asked for `-p /usage` prints its usage report with it and nothing else.
"""
import json
import os
import sys
import time

AGY = os.environ.get('FAKE_AS_AGY') == '1'
SID = '00000000-0000-4000-8000-000000000000'


def out(row):
    sys.stdout.write((row if isinstance(row, str) else json.dumps(row)) + '\n')
    sys.stdout.flush()


def init():
    out({'event': 'init', 'conversation_id': '11111111-0000-4000-8000-000000000000'} if AGY
        else {'type': 'system', 'subtype': 'init', 'session_id': SID, 'model': 'claude-stand-in'})


def text(t):
    out({'event': 'step_update', 'step_update': {'step_type': 'agent_response', 'text_delta': t}} if AGY
        else {'type': 'stream_event', 'event': {'type': 'content_block_delta', 'delta': {'type': 'text_delta', 'text': t}}})


def result(ok, words, turns=1):
    out({'event': 'result', 'result': {'status': 'SUCCESS' if ok else 'ERROR', 'response': words, 'num_turns': turns,
                                       'duration_seconds': 0.5}} if AGY
        else {'type': 'result', 'subtype': 'success' if ok else 'error', 'is_error': not ok, 'result': words,
              'num_turns': turns, 'duration_ms': 500})


def tool():
    if AGY:
        out({'event': 'step_update', 'step_update': {'step_type': 'tool', 'step_index': 3, 'state': 'ACTIVE', 'tool_name': 'read_file',
                                                     'tool_info': {'parameters': {'Path': 'notes.txt'}}}})
        out({'event': 'step_update', 'step_update': {'step_type': 'tool', 'step_index': 3, 'state': 'DONE', 'tool_name': 'read_file',
                                                     'tool_info': {'output': 'three lines'}}})
    else:
        out({'type': 'assistant', 'message': {'content': [{'type': 'tool_use', 'id': 'tu1', 'name': 'Read', 'input': {'file_path': 'notes.txt'}}]}})
        out({'type': 'user', 'message': {'content': [{'type': 'tool_result', 'tool_use_id': 'tu1', 'content': 'three lines'}]}})


def ok():
    text('Hello ')
    text('there.')
    tool()
    result(True, 'Hello there.')


mode = os.environ.get('FAKE_MODE', 'ok')
if os.environ.get('FAKE_ARGS_FILE'):
    with open(os.environ['FAKE_ARGS_FILE'] + ('.agy' if AGY else ''), 'w', encoding='utf-8') as f:
        json.dump({'argv': sys.argv[1:], 'cwd': os.getcwd(), 'web_chat': os.environ.get('LW_WEB_CHAT')}, f)
if os.environ.get('FAKE_USAGE'):
    used = float(os.environ['FAKE_USAGE'])
    reset = int(time.time()) + 3600
    if AGY and '/usage' in sys.argv:
        out({'command': {'name': 'usage', 'data': {'groups': [{'name': 'Gemini Models', 'buckets': [
            {'window': '5h', 'remaining_fraction': 1 - used, 'reset_time': reset},
            {'window': 'weekly', 'remaining_fraction': 1 - used, 'reset_time': reset}]}]}}})
        sys.exit(0)
    if not AGY:
        out({'type': 'rate_limit_event', 'rate_limit_info': {'unifiedWindows': {
            'five_hour': {'utilization': used, 'resetsAt': reset}, 'seven_day': {'utilization': used, 'resetsAt': reset}}}})
if AGY and mode == 'limit':  # the fallback's agy answers normally
    mode = 'ok'
init()
if mode == 'ok':
    ok()
elif mode == 'crash':
    sys.stderr.write('Error: cannot find C:\\secret\\path TOKEN=hunter2\n')
    sys.exit(2)
elif mode == 'hang':
    time.sleep(60)
elif mode == 'limit':
    result(False, f'Claude usage limit reached|{os.environ.get("FAKE_RESET", "")}')
elif mode == 'bigline':
    out('x' * 1_100_000)
    ok()
elif mode == 'flood':
    for _ in range(int(os.environ.get('FAKE_COUNT', '100'))):
        text('x')
    result(True, 'done')
