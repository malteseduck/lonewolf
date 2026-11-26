"""Copied from SunDog `dash/src/lib/chat/sessions.ts` (ADR 0048). Swaps: SUNDOG_* is LW_*;
the file is the repository's `.chat-sessions.json` (git-ignored).

The conversations this server started, so a resume can reach only its own (rule 4). Every Claude Code
conversation on the machine has an id of the same shape, so a well formed id is not enough: each run writes its id
here when its `init` line arrives, and the route resumes only an id in this file. On disk, so a server restart keeps
the drawer's conversation. Nothing here raises: an unreadable file reads as no conversations."""
import json
import os

from chat import ROOT

CAP = 200


def sessions_file():
    return os.environ.get('LW_CHAT_SESSIONS_FILE') or os.path.join(ROOT, '.chat-sessions.json')


def _read():
    try:
        with open(sessions_file(), encoding='utf-8') as f:
            got = json.load(f)
    except (OSError, ValueError):
        return []
    return [i for i in got if isinstance(i, str)] if isinstance(got, list) else []


def owns_session(sid):
    return sid in _read()


def remember_session(sid):
    """Written to a temporary file and renamed, so a reader sees the whole old list or the whole new one."""
    kept = ([i for i in _read() if i != sid] + [sid])[-CAP:]
    f = sessions_file()
    tmp = f'{f}.{os.getpid()}.tmp'
    try:
        with open(tmp, 'w', encoding='utf-8') as fh:
            fh.write(json.dumps(kept) + '\n')
        os.replace(tmp, f)
    except OSError:
        try:
            os.remove(tmp)
        except OSError:
            pass
