"""Copied from SunDog `dash/src/lib/chat/guard.ts` (ADR 0048), with `agent` added. Swaps: SUNDOG_* is LW_*,
X-SunDog-Chat is X-LoneWolf-Chat.

The one check in front of the chat routes (rule 1). POST /api/chat starts a process that can edit this repo, so
it serves this dashboard's own pages and nothing else. All must hold, and a failure starts nothing:

1. `Host` is this server, by one of its names, on this port: loopback, this machine's name, its Tailscale name
   (`<hostname>.<tailnet>.ts.net`, for the iPad), or a name in LW_EXTRA_HOSTS.
2. `Origin`, when sent, is http:// on one of those.
3. `Sec-Fetch-Site`, when sent, is same-origin or none (the browser writes it; a page cannot).
4. `X-LoneWolf-Chat: 1` is present: a custom header forces a preflight, which this server never approves.

Headers are anything with a case-insensitive .get (the handler's email.message.Message)."""
import os
import re
import socket

SESSION_ID = re.compile(r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}')  # fullmatch only
MESSAGE_LIMIT = 20_000
PAGE_LIMIT = 200
VIEW_LIMIT = 300  # what the page says is in view (lwWhere), ids and short names
MODELS = ('fable', 'opus', 'sonnet', 'haiku')
AGENTS = ('claude', 'agy')  # a run's agent: fixed, never free text (ADR 0048)
INVISIBLE = re.compile('[​‌‍﻿]')
NAME = re.compile(r'[a-z0-9.-]+')
LABEL = re.compile(r'[a-z0-9-]+')
CONTROL = re.compile(r'[\x00-\x1f\x7f]')


def _self_host():
    raw = (socket.gethostname() or os.environ.get('COMPUTERNAME') or '').strip().lower()
    return raw if NAME.fullmatch(raw) else ''


def extra_hosts():
    return [h for h in (x.strip().lower() for x in os.environ.get('LW_EXTRA_HOSTS', '').split(',')) if h and NAME.fullmatch(h)]


SELF_HOST = _self_host()
EXTRA = extra_hosts()


def _allowed(name):
    if name in ('127.0.0.1', 'localhost') or (SELF_HOST and name == SELF_HOST) or name in EXTRA:
        return True
    # this machine's Tailscale name: whole labels only, so evil.<host>.ts.net never passes
    if not SELF_HOST or not LABEL.fullmatch(SELF_HOST):
        return False
    head, tail = f'{SELF_HOST}.', '.ts.net'
    return name.startswith(head) and name.endswith(tail) and bool(LABEL.fullmatch(name[len(head):-len(tail)]))


def check_host(headers, port):
    """None when Host is this server on this port, else why not. Compared whole, never by prefix."""
    host = (headers.get('host') or '').lower()
    suffix = f':{port}'
    name = host[:-len(suffix)] if host.endswith(suffix) else ''
    return None if name and _allowed(name) else f'Host {host or "(missing)"} is not this server.'


def check_headers(headers, port):
    """None when the request is this dashboard's own page, else the reason (for the routes that start, stop or read
    a run)."""
    wrong = check_host(headers, port)
    if wrong:
        return wrong
    origin = headers.get('origin')
    prefix, suffix = 'http://', f':{port}'
    if origin is not None and not (origin.startswith(prefix) and origin.endswith(suffix)
                                   and _allowed(origin[len(prefix):-len(suffix)])):
        return f'Origin {origin} is not this server.'
    site = headers.get('sec-fetch-site')
    if site is not None and site not in ('same-origin', 'none'):
        return f'The browser says this request came from {site}.'
    if headers.get('x-lonewolf-chat') != '1':
        return 'The request is missing the X-LoneWolf-Chat header.'
    return None


def _refuse(status, reason):
    return {'ok': False, 'status': status, 'reason': reason}


def check_request(headers, body, port):
    """{ok: True, message, agent, sessionId?, model?, page?, view?} or {ok: False, status: 400|403, reason}. Where it came
    from is settled before a field of the body is read."""
    wrong = check_headers(headers, port)
    if wrong:
        return _refuse(403, wrong)
    if not isinstance(body, dict):
        return _refuse(400, 'The request body is not an object.')
    message, session, model, page = body.get('message'), body.get('sessionId'), body.get('model'), body.get('page')
    agent = body.get('agent', 'claude')
    if not isinstance(message, str):
        return _refuse(400, 'The message is missing, or is not text.')
    trimmed = message.strip()
    # invisible characters alone are an empty message; they stay in one that has words (a joiner is part of an emoji)
    if not INVISIBLE.sub('', trimmed).strip():
        return _refuse(400, 'The message is empty.')
    if len(trimmed) > MESSAGE_LIMIT:  # Python counts code points: an emoji is one
        return _refuse(400, f'The message is longer than {MESSAGE_LIMIT:,} characters, counted after trimming spaces.')
    if session is not None and not (isinstance(session, str) and SESSION_ID.fullmatch(session)):
        return _refuse(400, 'That is not a session id.')
    if agent not in AGENTS:
        return _refuse(400, 'That is not an agent this dashboard runs.')
    out = {'ok': True, 'message': trimmed, 'agent': agent}
    if session is not None:
        out['sessionId'] = session
    if model in MODELS:  # anything else is dropped: the default model answers instead of an error
        out['model'] = model
    if isinstance(page, str) and page.strip() and len(page) <= PAGE_LIMIT and not CONTROL.search(page):
        out['page'] = page.strip()
    view = body.get('view')
    if isinstance(view, str) and view.strip() and len(view) <= VIEW_LIMIT and not CONTROL.search(view):
        out['view'] = view.strip()
    return out
