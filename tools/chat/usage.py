"""Plan usage for the chips beside the Agent button (ADR 0048). Ported from SunDog `dash/src/lib/usage.ts` and
`usage-cache.ts` (themselves from PFC). Swaps: SUNDOG_* is LW_*; the snapshots are the repository's git-ignored
`.chat-usage.json` and `.chat-agy-usage.json`, not files under the user's profile, so a run as the servers' own
Windows user writes nothing outside the repository and PFC does not share them.

A window whose reset has passed reads 0%. Up to 50% green, above 50% yellow, above 90% red. `refresh_usage` runs one
Haiku reply with no tools (or `agy -p /usage` while Claude is paused) when the active snapshot is over 10 minutes old,
one at a time; a failure is ignored and the chips keep the older number."""
import json
import os
import subprocess
import sys
import threading
import time
from datetime import datetime, timezone

from chat import ROOT, fallback

IS_WINDOWS = os.name == 'nt'
WINDOWS = (('five_hour', '5h'), ('seven_day', '7d'))
AGY_WINDOWS = (('5h', '5h'), ('weekly', '7d'))
FRESH_SECS = 10 * 60
PROBE_LIMIT_SECS = 60
PROBE_ARGS = ['-p', '--model', 'haiku', '--output-format', 'stream-json', '--verbose', '--tools', '',
              '--strict-mcp-config', '--no-session-persistence', '--', 'Reply with: ok']
AGY_PROBE_ARGS = ['-p', '/usage', '--output-format', 'json']

_probe_lock = threading.Lock()
_last_try = {'at': 0.0}  # a probe that saves nothing is not tried again for FRESH_SECS


def usage_file():
    return os.environ.get('LW_USAGE_FILE') or os.path.join(ROOT, '.chat-usage.json')


def agy_usage_file():
    return os.environ.get('LW_AGY_USAGE_FILE') or os.path.join(ROOT, '.chat-agy-usage.json')


def light(pct):
    return 'red' if pct > 90 else 'yellow' if pct > 50 else 'green'


def when(value):
    """Epoch seconds or an ISO string as an aware datetime; None when absent or unreadable."""
    if value is None or value == '':
        return None
    try:
        if isinstance(value, (int, float)):
            return datetime.fromtimestamp(value, timezone.utc)
        d = datetime.fromisoformat(str(value).replace('Z', '+00:00'))
        return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
    except (ValueError, OverflowError, OSError):
        return None


def _iso(d):
    return d.astimezone(timezone.utc).isoformat().replace('+00:00', 'Z') if d else None


def _row(label, pct, resets, now):
    if resets and resets <= now:
        pct = 0
    pct = round(max(0.0, min(float(pct), 100.0)))
    return {'label': label, 'pct': pct, 'light': light(pct), 'resets_at': _iso(resets)}


def _now(now):
    return now or datetime.now(timezone.utc)


def _window_of(snap, key):
    """(percent used, reset) from either saved shape: a stream's `unifiedWindows` or a status line's `rate_limits`."""
    unified = ((snap.get('rate_limit_info') or {}).get('unifiedWindows') or {}).get(key)
    if isinstance(unified, dict) and unified.get('utilization') is not None:
        return float(unified['utilization']) * 100, unified.get('resetsAt')
    line = (snap.get('rate_limits') or {}).get(key)
    if isinstance(line, dict) and line.get('used_percentage') is not None:
        return float(line['used_percentage']), line.get('resets_at')
    return None


def usage_rows(snap, now=None):
    now, snap = _now(now), snap or {}
    windows = []
    for key, label in WINDOWS:
        found = _window_of(snap, key)
        if found:
            windows.append(_row(label, found[0], when(found[1]), now))
    return {'saved_at': _iso(when(snap.get('saved_at'))), 'windows': windows}


def agy_group_name(model=None):
    m = (model or '').strip().lower()
    if m.startswith(('claude-', 'gpt-')):
        return 'Claude and GPT models'
    return 'Gemini 4 Argon' if 'argon' in m else 'Gemini Models'


def agy_usage_rows(snap, now=None, model=None):
    now, snap = _now(now), snap or {}
    groups = (((snap.get('command') or {}).get('data') or {}).get('groups')) or []
    target = agy_group_name(model).lower()
    group = next((g for g in groups if str(g.get('name', '')).lower() == target), groups[0] if groups else {})
    buckets = {b.get('window'): b for b in (group.get('buckets') or []) if isinstance(b, dict)}
    windows = []
    for key, label in AGY_WINDOWS:
        b = buckets.get(key)
        if not b or b.get('remaining_fraction') is None:
            continue
        resets = when(b.get('reset_time'))
        if resets and resets.year <= 1970:
            resets = None
        windows.append(_row(label, (1 - float(b['remaining_fraction'])) * 100, resets, now))
    return {'saved_at': _iso(when(snap.get('saved_at'))), 'windows': windows}


def _read(path):
    try:
        with open(path, encoding='utf-8-sig') as f:
            got = json.load(f)
        return got if isinstance(got, dict) else {}
    except (OSError, ValueError):
        return {}


def _write(path, data):
    try:
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(data, f)
    except OSError:
        pass  # the chips keep the last saved number


def using_agy(now=None):
    """True when Claude is paused for its limit and agy is the fallback."""
    return fallback.fallback_agents()[:1] == ['agy'] and fallback.claude_paused_until(now) is not None


def get_usage(now=None):
    """What GET /api/chat/usage answers: agy's rows while Claude is paused, Claude's otherwise."""
    agy = using_agy()
    out = (agy_usage_rows(_read(agy_usage_file()), now, os.environ.get('LW_AGY_MODEL')) if agy
           else usage_rows(_read(usage_file()), now))
    return {'agent': 'agy' if agy else 'claude', **out}


def _stamp():
    return _iso(datetime.now(timezone.utc))


def save_usage_line(line):
    """Call with each raw line of a Claude run; only a rate-limit line writes anything."""
    if '"rate_limit_event"' not in line:
        return
    try:
        row = json.loads(line)
    except ValueError:
        return
    info = row.get('rate_limit_info') if isinstance(row, dict) else None
    if row.get('type') == 'rate_limit_event' and isinstance(info, dict) and info.get('unifiedWindows'):
        _write(usage_file(), {'saved_at': _stamp(), 'rate_limit_info': info})


def save_agy_usage_output(raw):
    for line in raw.splitlines():
        line = line.lstrip('﻿').strip()
        if not line.startswith('{'):
            continue
        try:
            cmd = json.loads(line).get('command') or {}
        except (ValueError, AttributeError):
            continue
        if cmd.get('name') == 'usage' and isinstance((cmd.get('data') or {}).get('groups'), list):
            _write(agy_usage_file(), {'saved_at': _stamp(), 'command': cmd})
            return True
    return False


def saved_secs(path):
    d = when(_read(path).get('saved_at'))
    return d.timestamp() if d else 0


def refresh_usage(now=None):
    """Bring a stale snapshot up to date with one probe, waiting for it; one at a time (a second caller waits for the
    first and probes no more)."""
    agy = using_agy()
    path = agy_usage_file() if agy else usage_file()
    if (now or time.time()) - saved_secs(path) < FRESH_SECS:
        return
    with _probe_lock:
        if time.time() - max(saved_secs(path), _last_try['at']) < FRESH_SECS:
            return
        _last_try['at'] = time.time()
        binary = fallback.agent_binary('agy' if agy else 'claude')
        if binary.lower().endswith(('.cmd', '.bat')):  # these need a shell (rule 2)
            return
        prog = [sys.executable, binary] if binary.endswith('.py') else [binary]  # a .py is the tests' fake
        try:
            done = subprocess.run(prog + (AGY_PROBE_ARGS if agy else PROBE_ARGS), cwd=ROOT, stdin=subprocess.DEVNULL,
                                  stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=PROBE_LIMIT_SECS,
                                  creationflags=subprocess.CREATE_NO_WINDOW if IS_WINDOWS else 0)
        except (OSError, subprocess.SubprocessError):
            return
        out = done.stdout.decode('utf-8', 'replace')
        if agy:
            save_agy_usage_output(out)
        else:
            for line in out.splitlines():
                save_usage_line(line)
