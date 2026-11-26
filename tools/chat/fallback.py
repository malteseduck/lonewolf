"""Copied from SunDog `dash/src/lib/fallback.ts` (ADR 0048), agy only. Swaps: SUNDOG_* is LW_*; the pause file is
the repository's `.chat-claude-limited.json` (git-ignored), not one under the user's profile, so a run as the
servers' own Windows user writes nothing outside the repository; Claude Code's usage cache is not read.

When Claude refuses for its usage limit the run continues on agy (never on any other failure), and later runs start
on agy until the limit's reset time passes."""
import json
import os
import re
import shutil
import time

from chat import ROOT

LIMIT_RE = re.compile(r'usage limit|limit reached|hit your (usage |session |weekly )?limit|(5-hour|five.hour|weekly|session|opus) limit'
                      r'|rate_limit_error', re.I)
DEFAULT_PAUSE = 60 * 60
MIN_PAUSE = 5 * 60
MAX_PAUSE = 7 * 24 * 60 * 60


def is_limit_text(text):
    return bool(LIMIT_RE.search(text or ''))


def pause_file():
    return os.environ.get('LW_AGENT_STATE') or os.path.join(ROOT, '.chat-claude-limited.json')


def clear_claude_limit():
    try:
        os.remove(pause_file())
    except OSError:
        pass


def claude_paused_until(now=None):
    """The reset time (epoch seconds) while a recent run's limit stands, else None (and the file goes once passed)."""
    now = time.time() if now is None else now
    try:
        with open(pause_file(), encoding='utf-8') as f:
            until = float(json.load(f)['until'])
    except (OSError, ValueError, KeyError, TypeError):
        return None
    if until <= now:
        clear_claude_limit()
        return None
    return until


def _reset_from_text(text, now):
    m = re.search(r'\|(\d{10})\b', text)
    if m:
        return float(m.group(1))
    m = re.search(r'resets?\s+(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*([ap]m)\b', text, re.I)
    if not m:
        return None
    lt = time.localtime(now)
    hour = int(m.group(1)) % 12 + (12 if m.group(3).lower() == 'pm' else 0)
    t = time.mktime((lt.tm_year, lt.tm_mon, lt.tm_mday, hour, int(m.group(2) or 0), 0, 0, 0, -1))
    return t + 86400 if t <= now else t


def remember_claude_limit(text, now=None):
    now = time.time() if now is None else now
    raw = _reset_from_text(text, now) or now + DEFAULT_PAUSE
    until = min(max(raw, now + MIN_PAUSE), now + MAX_PAUSE)
    try:
        with open(pause_file(), 'w', encoding='utf-8') as f:
            json.dump({'until': until, 'noted': now}, f)
    except OSError:
        pass  # best effort: a pause never written costs one more refused Claude run
    return until


def fallback_agents():
    """LW_AGENT_FALLBACK ('agy' by default; empty for none)."""
    raw = os.environ.get('LW_AGENT_FALLBACK', 'agy')
    return [a for a in (s.strip() for s in raw.split(',')) if a == 'agy']


def agent_binary(agent):
    """LW_CLAUDE or LW_AGY, else the program found on PATH (its full path, so no shell is needed to find it)."""
    name = os.environ.get('LW_CLAUDE' if agent == 'claude' else 'LW_AGY') or agent
    return shutil.which(name) or name
