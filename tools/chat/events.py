"""Copied from SunDog `dash/src/lib/chat/events.ts` (ADR 0048). One line of `claude -p --output-format stream-json
--verbose --include-partial-messages`, or of `agy --output-format stream-json`, turned into the events the drawer
shows: session, text, tool, tool_result, done, error. It reshapes another program's output and never raises: a line
it cannot read costs that line, not the stream."""
import json
import os
import re

from chat import ROOT

RESULT_LIMIT = 2_000
SUMMARY_LIMIT = 160

WRITING_TOOLS = {'Edit', 'Write', 'NotebookEdit', 'edit_file', 'write_file', 'write_to_file', 'replace_file_content',
                 'multi_replace_file_content', 'sed_file', 'notebook_edit'}
# a shell command that writes; reads (git status, cat) are most of what an agent runs and are not changes
WRITING_COMMAND = re.compile(r'\bgit (commit|add|mv|rm)\b|\btee\b|\bmv\b|\brm\b|\bcp\b|\bmkdir\b|\btouch\b|\bsed -i\b'
                             r'|\bSet-Content\b|\bOut-File\b|\bRemove-Item\b|\bMove-Item\b|\bCopy-Item\b|\bNew-Item\b')
REDIRECT = re.compile(r'>>|(^|[^>])>(?![&=])\s*(?!/dev/null|\$null)\S')
SINGLE_QUOTED = re.compile(r"'[^']*'")


def _d(v):
    return v if isinstance(v, dict) else {}


def _s(v):
    return v if isinstance(v, str) else ''


def _n(v):
    return v if isinstance(v, (int, float)) and not isinstance(v, bool) else 0


def _blocks(v):
    return [b for b in v if isinstance(b, dict)] if isinstance(v, list) else []


def short_path(path):
    """Repository-relative when inside it: the root is the same on every line. Either slash, any drive case."""
    root = ROOT.replace('\\', '/').rstrip('/') + '/'
    mine = path.replace('\\', '/')
    fold = (lambda p: p.lower()) if os.name == 'nt' else (lambda p: p)
    return mine[len(root):] if fold(mine).startswith(fold(root)) else path


def writes_files(name, inp):
    """Whether a tool call can change a file, read from its whole input (the summary is cut)."""
    if name in WRITING_TOOLS:
        return True
    if name not in ('Bash', 'PowerShell', 'run_command'):
        return False
    i = _d(inp)
    cmd = _s(i.get('command')) or _s(i.get('CommandLine'))
    return bool(WRITING_COMMAND.search(cmd) or REDIRECT.search(SINGLE_QUOTED.sub("''", cmd)))


def summarize_input(name, inp):
    """What a tool call did, in one line: the command, the file, the skill or the pattern; never the input as JSON."""
    i = _d(inp)
    if name in ('Bash', 'PowerShell', 'run_command'):
        text = _s(i.get('command')) or _s(i.get('CommandLine'))
    elif name in ('Read', 'Edit', 'Write', 'read_file', 'edit_file', 'write_file', 'view_file', 'write_to_file',
                  'replace_file_content', 'multi_replace_file_content', 'sed_file'):
        text = short_path(_s(i.get('file_path')) or _s(i.get('Path')) or _s(i.get('TargetFile')) or _s(i.get('AbsolutePath')))
    elif name == 'Skill':
        text = ' '.join(x for x in (_s(i.get('skill')), _s(i.get('args'))) if x)
    elif name in ('Grep', 'Glob', 'grep_search', 'find_by_name'):
        text = _s(i.get('pattern')) or _s(i.get('Pattern')) or _s(i.get('Query'))
    elif name == 'list_dir':
        text = short_path(_s(i.get('DirectoryPath')))
    else:
        text = next((v for v in i.values() if isinstance(v, str) and v), '')
    return re.sub(r'\s+', ' ', text).strip()[:SUMMARY_LIMIT]


def _result_text(content):
    text = content if isinstance(content, str) else '\n'.join(_s(b.get('text')) for b in _blocks(content) if b.get('type') == 'text')
    return text[:RESULT_LIMIT]


def _claude(row):
    t = row.get('type')
    if t == 'system':  # only init says anything the drawer needs
        return [{'kind': 'session', 'id': _s(row.get('session_id')), 'model': _s(row.get('model'))}] if row.get('subtype') == 'init' else []
    if t == 'stream_event':
        ev = _d(row.get('event'))
        delta = _d(ev.get('delta'))
        return [{'kind': 'text', 'delta': _s(delta.get('text'))}] if ev.get('type') == 'content_block_delta' and delta.get('type') == 'text_delta' else []
    if t == 'assistant':  # text blocks already came as deltas; thinking is not the drawer's to show
        return [{'kind': 'tool', 'id': _s(b.get('id')), 'name': _s(b.get('name')), 'summary': summarize_input(_s(b.get('name')), b.get('input')),
                 'writes': writes_files(_s(b.get('name')), b.get('input'))}
                for b in _blocks(_d(row.get('message')).get('content')) if b.get('type') == 'tool_use']
    if t == 'user':
        return [{'kind': 'tool_result', 'id': _s(b.get('tool_use_id')), 'ok': b.get('is_error') is not True, 'text': _result_text(b.get('content'))}
                for b in _blocks(_d(row.get('message')).get('content')) if b.get('type') == 'tool_result']
    if t == 'result':
        denied = [d for d in row.get('permission_denials') or [] if isinstance(d, dict)] if isinstance(row.get('permission_denials'), list) else []
        return [{'kind': 'done', 'ok': row.get('is_error') is not True and row.get('subtype') == 'success', 'text': _s(row.get('result')),
                 'turns': _n(row.get('num_turns')), 'ms': _n(row.get('duration_ms')),
                 'denied': [{'id': _s(d.get('tool_use_id')), 'tool': _s(d.get('tool_name')),
                             'summary': summarize_input(_s(d.get('tool_name')), d.get('tool_input'))} for d in denied]}]
    return None


def _agy(row):
    ev = row.get('event')
    if ev == 'init':
        cid = _s(row.get('conversation_id'))
        return [{'kind': 'session', 'id': cid, 'model': 'agy'}] if cid else []
    if ev == 'step_update':
        su = _d(row.get('step_update'))
        if su.get('step_type') == 'agent_response':
            delta = _s(su.get('text_delta'))
            return [{'kind': 'text', 'delta': delta}] if delta else []
        if su.get('step_type') == 'tool':
            return _agy_tool(su)
        return []
    if ev == 'result':
        res = _d(row.get('result'))
        return [{'kind': 'done', 'ok': res.get('status') == 'SUCCESS', 'text': _s(res.get('response')), 'turns': _n(res.get('num_turns')),
                 'ms': round(_n(res.get('duration_seconds')) * 1000), 'denied': []}]
    return []


def _agy_tool(su):
    info = _d(su.get('tool_info'))
    name = _s(su.get('tool_name')) or _s(info.get('name'))
    if not name:
        return []
    tid = f'step-{su.get("step_index") if isinstance(su.get("step_index"), (int, str)) else ""}'
    state = _s(su.get('state'))
    if state == 'ACTIVE':
        params = _d(info.get('parameters'))
        return [{'kind': 'tool', 'id': tid, 'name': name, 'summary': summarize_input(name, params), 'writes': writes_files(name, params)}]
    if state in ('DONE', 'ERROR'):
        ok = state == 'DONE'
        raw = _s(info.get('output')) if ok else (_s(_d(info.get('error')).get('message')) or _s(info.get('output')) or 'Tool failed')
        return [{'kind': 'tool_result', 'id': tid, 'ok': ok, 'text': raw[:RESULT_LIMIT]}]
    return []


def parse_line(line):
    """Every event one line carries: usually none or one."""
    if not line.strip():
        return []
    try:
        row = json.loads(line)
    except ValueError:
        return []
    if not isinstance(row, dict):
        return []
    got = _claude(row)
    return got if got is not None else _agy(row)
