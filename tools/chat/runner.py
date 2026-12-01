"""Copied from SunDog `dash/src/lib/chat/runner.ts` and `dash/src/lib/proc.ts` (ADR 0048), threads for Node's events.
Swaps: SUNDOG_* is LW_*, the log tag is [lw-chat]; left out: tasks, the game lock, copilot, the run list.

One `claude -p` (or agy) process, read as a stream of events. The shape matters more than the length:

- The command is an argv list, never a shell (rule 2): a message is a message. A `.cmd`/`.bat` program is refused,
  as it would need one. stdin is closed: the child cannot ask this server anything.
- Every run is registered while live and removed when it ends. LW_MAX_RUNS live across the server (2), then a
  queue of LW_CHAT_QUEUE_LIMIT (8), then a refusal (rule 5).
- A run outlives any reader: its events go into one numbered log that any number of readers read from the index
  they name. Only stop, the timeout (30 minutes) and the server exiting end the child. A finished run is kept for
  LW_CHAT_KEEP_MS (10 minutes) for a page that comes back late, and counts toward nothing.
- Every path ends every reader: a clean exit, a crash, a stop, the timeout, a program that is not there.
- Children never outlive the server (kill_all at exit; on Windows the server's job object, proc.py).
- What the child printed goes to the server log ([lw-chat] lines), never to the page (rule 6).
- Claude's usage limit hands the run to agy (fallback.py); a run asked for on agy runs agy alone."""
import atexit
import os
import subprocess
import sys
import threading
import time
import uuid

from chat import ROOT, fallback, sessions, usage
from chat.args import build_agy_args, build_args
from chat.events import parse_line

LINE_LIMIT = 1_000_000
STDERR_KEEP = 4_096
BUFFER_LIMIT = 5_000
DRAIN = 0.5
CANNOT_START = 'Could not start {}. The server log has the details.'
IS_WINDOWS = os.name == 'nt'


def _env_num(name, default):
    try:
        v = float(os.environ.get(name, ''))
        return v if v > 0 else default
    except ValueError:
        return default


def max_runs():
    return int(_env_num('LW_MAX_RUNS', 2))


def _queue_limit():
    return int(_env_num('LW_CHAT_QUEUE_LIMIT', 8))


def _timeout():
    return _env_num('LW_CHAT_TIMEOUT_MS', 30 * 60 * 1000) / 1000


def _kill_after():
    return _env_num('LW_CHAT_KILL_MS', 5_000) / 1000


def _keep():
    return _env_num('LW_CHAT_KEEP_MS', 10 * 60 * 1000) / 1000


def _spell(secs):
    return f'{round(secs / 60)} minutes' if secs >= 60 else f'{secs:g} seconds'


class TooManyRuns(Exception):
    pass


def log_detail(rid, detail):
    print(f'[lw-chat] run {rid}: {detail}', file=sys.stderr, flush=True)


def kill_tree(proc):
    """The child and everything it started: taskkill /T on Windows (a plain kill leaves its tools running)."""
    if proc is None or proc.poll() is not None:
        return
    if IS_WINDOWS:
        subprocess.run(['taskkill', '/T', '/F', '/PID', str(proc.pid)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                       creationflags=subprocess.CREATE_NO_WINDOW)
    else:
        proc.kill()


class Run:
    """A run's numbered event log, read by any number of readers."""

    def __init__(self, rid):
        self.id = rid
        self._log = []
        self._cond = threading.Condition()
        self._ended = False
        self._dropped = False
        self._job = None

    def emit(self, ev):
        with self._cond:
            if self._ended:
                return
            if len(self._log) >= BUFFER_LIMIT and ev['kind'] == 'text':
                # only text piles up in the thousands; said once, where the missing words would have been
                if self._dropped:
                    return
                self._dropped = True
                ev = {'kind': 'error', 'message': 'Some reply text was dropped because the reply was too long to keep.'}
            self._log.append(ev)
            self._cond.notify_all()

    def finish(self):
        with self._cond:
            self._ended = True
            self._cond.notify_all()

    def wait_from(self, i, timeout):
        """(the events from index i on, whether the run is over), waiting up to `timeout` seconds for one."""
        i = max(0, int(i))
        with self._cond:
            if len(self._log) <= i and not self._ended and timeout:
                self._cond.wait(timeout)
            return self._log[i:], self._ended

    def over(self):
        return self._ended

    def stop(self):
        if self._job:
            self._job.stop('person')


_lock = threading.RLock()
_live = {}       # id -> _Job, whose process is going: these count toward the cap
_pending = []    # _Job waiting for a place, oldest first
_finished = {}   # id -> Run, for the grace period


class _Job:
    def __init__(self, o):
        self.o = o
        self.run = Run(str(uuid.uuid4()))
        self.run._job = self
        self.session = o.get('sessionId')
        self.proc = None
        self.stopped = None
        self.queue = []
        self.timers = []
        self.kill_timer = None
        self.done = False

    # ---- starting ----
    def begin(self):
        with _lock:
            _live[self.run.id] = self
        if self.o.get('agent') == 'agy':
            self.queue = ['agy']
        else:
            fbs = fallback.fallback_agents()
            paused = fallback.claude_paused_until() if fbs else None
            self.queue = fbs if paused else ['claude', *fbs]
            if paused:
                log_detail(self.run.id, f'claude paused until {time.ctime(paused)}; starting with {self.queue[0]}')
        t = threading.Timer(_timeout(), self._timed_out)
        t.daemon = True
        t.start()
        self.timers.append(t)
        self._attempt(0)

    def _timed_out(self):
        self.run.emit({'kind': 'error', 'message': f'Stopped after {_spell(_timeout())}.'})
        self.stop('timeout')

    def _attempt(self, idx):
        agent = self.queue[idx]
        has_next = idx + 1 < len(self.queue)
        binary = fallback.agent_binary(agent)
        argv = build_args(self.o) if agent == 'claude' else build_agy_args(self.o)
        st = {'saw_result': False, 'switching': False, 'stderr': '', 'closed': False}
        if binary.lower().endswith(('.cmd', '.bat')):  # these need a shell (rule 2)
            log_detail(self.run.id, f'{agent} is a .cmd or .bat ({binary}); set LW_CLAUDE or LW_AGY to the .exe')
            self.run.emit({'kind': 'error', 'message': CANNOT_START.format(agent)})
            return self._end()
        prog = [sys.executable, binary] if binary.endswith('.py') else [binary]  # a .py is the tests' fake
        try:
            p = subprocess.Popen(prog + argv, cwd=ROOT, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                                 stderr=subprocess.PIPE, env={**os.environ, 'LW_WEB_CHAT': '1'},
                                 creationflags=subprocess.CREATE_NO_WINDOW if IS_WINDOWS else 0)
        except OSError as e:
            log_detail(self.run.id, f'could not start {agent}: {e}')
            if has_next and agent != 'claude':
                return self._attempt(idx + 1)
            self.run.emit({'kind': 'error', 'message': CANNOT_START.format(agent)})
            return self._end()
        self.proc = p
        if self.stopped:  # stopped between going live and its process existing
            kill_tree(p)

        def try_next(reason):
            if st['switching'] or not has_next or self.stopped:
                return False
            st['switching'] = True
            if agent == 'claude':
                fallback.remember_claude_limit(reason)
            log_detail(self.run.id, f'{agent} hit its usage limit; falling back to {self.queue[idx + 1]}')
            self._attempt(idx + 1)
            return True

        def on_line(line):
            if st['switching']:
                return
            if agent == 'claude':
                usage.save_usage_line(line)  # keeps the usage chips current at no extra cost
            for ev in parse_line(line):
                if ev['kind'] == 'session' and ev['id']:
                    self.session = ev['id']
                    if agent == 'claude':
                        sessions.remember_session(ev['id'])
                if ev['kind'] == 'done':
                    reason = f'{ev["text"]}\n{st["stderr"]}'
                    if not ev['ok'] and has_next and fallback.is_limit_text(reason) and try_next(reason):
                        return
                    if agent == 'claude' and ev['ok']:
                        fallback.clear_claude_limit()
                    st['saw_result'] = True
                self.run.emit(ev)

        def read_out():
            dropping = False
            while True:
                chunk = p.stdout.readline(LINE_LIMIT + 1)
                if not chunk:
                    return
                whole = chunk.endswith(b'\n')
                if dropping:
                    dropping = not whole
                    continue
                if not whole and len(chunk) > LINE_LIMIT:
                    # one runaway line must not take the server's memory: dropped to its end
                    dropping = True
                    self.run.emit({'kind': 'error', 'message': 'A line of output was too long to read, so it was dropped.'})
                    continue
                on_line(chunk.decode('utf-8', 'replace'))

        def read_err():
            for chunk in iter(lambda: p.stderr.read1(4096), b''):
                st['stderr'] = (st['stderr'] + chunk.decode('utf-8', 'replace'))[-STDERR_KEEP:]

        out_t = threading.Thread(target=read_out, daemon=True)
        err_t = threading.Thread(target=read_err, daemon=True)
        out_t.start()
        err_t.start()

        def wait():
            code = p.wait()
            # normally the pipe ends with the process; a program the child left holding it gets a moment, no more
            out_t.join(DRAIN)
            err_t.join(DRAIN)
            if st['switching'] or self.done:
                return
            if not st['saw_result'] and not self.stopped:
                if has_next and fallback.is_limit_text(st['stderr']) and try_next(st['stderr']):
                    return
                log_detail(self.run.id, f'{agent} stopped without a reply (exit code {code}). Its error output was: '
                                        f'{st["stderr"].strip() or "(nothing)"}')
                self.run.emit({'kind': 'error', 'message': f'{agent} stopped without a reply (exit code {code}). '
                                                           f'The server log has the details.'})
            self._end()

        threading.Thread(target=wait, daemon=True).start()

    # ---- ending ----
    def stop(self, why):
        if self.stopped is None:
            self.stopped = why
        with _lock:
            queued = self in _pending
            if queued:
                _pending.remove(self)
        if queued:
            self.run.emit({'kind': 'error', 'message': 'Stopped before it started.'})
            return self._end()
        if self.proc is None or self.proc.poll() is not None or self.kill_timer:
            return
        if IS_WINDOWS:  # no gentle stop there: the tree goes at once
            kill_tree(self.proc)
        else:
            self.proc.terminate()
            self.kill_timer = threading.Timer(_kill_after(), lambda: kill_tree(self.proc))
            self.kill_timer.daemon = True
            self.kill_timer.start()

    def kill(self):
        kill_tree(self.proc)

    def _end(self):
        if self.done:
            return
        self.done = True
        for t in self.timers + ([self.kill_timer] if self.kill_timer else []):
            t.cancel()
        rid = self.run.id
        with _lock:
            _live.pop(rid, None)
            _finished[rid] = self.run
        forget = threading.Timer(_keep(), lambda: _finished.get(rid) is self.run and _finished.pop(rid, None))
        forget.daemon = True
        forget.start()
        self.run.finish()
        _pump()


def _pump():
    """Start the oldest queued runs while there is a place."""
    while True:
        with _lock:
            if not _pending or len(_live) >= max_runs():
                return
            job = _pending.pop(0)
        job.begin()


def start_run(o):
    """o: {message, agent: claude|agy, sessionId?, model?, page?, view?}. Raises TooManyRuns when the queue is full."""
    job = _Job(o)
    with _lock:
        now = len(_live) < max_runs()
        if not now:
            if len(_pending) >= _queue_limit():
                raise TooManyRuns(f'{max_runs()} replies are being written and {_queue_limit()} are waiting.')
            _pending.append(job)
    if now:
        job.begin()
    return job.run


def get_run(rid):
    with _lock:
        job = _live.get(rid) or next((j for j in _pending if j.run.id == rid), None)
        return job.run if job else _finished.get(rid)


def stop_run(rid):
    with _lock:
        job = _live.get(rid) or next((j for j in _pending if j.run.id == rid), None)
    if not job:
        return False
    job.stop('person')
    return True


def run_state(rid):
    with _lock:
        if any(j.run.id == rid for j in _pending):
            return 'queued'
        return 'live' if rid in _live else None


def running_for_session(sid):
    with _lock:
        return any(j.session == sid for j in [*_live.values(), *_pending])


def live_runs():
    return len(_live)


def kill_all(wait=5):
    """Every child ended, the queue dropped: at server exit, and between tests."""
    with _lock:
        _pending.clear()
        jobs = list(_live.values())
    for j in jobs:
        j.stopped = j.stopped or 'person'
        j.kill()
    end = time.time() + wait
    while _live and time.time() < end:
        time.sleep(0.02)


atexit.register(kill_all, 0)


def bind_children_to_server():
    """Windows: put the server in a job object that ends every process in it when the server's last handle closes,
    so a server ended hard (its scheduled task stopped, the process killed) takes its children with it, which
    atexit cannot. Called once from serve.main(); best effort, so a refusal leaves only atexit."""
    if not IS_WINDOWS:
        return False
    import ctypes
    from ctypes import wintypes
    k32 = ctypes.WinDLL('kernel32', use_last_error=True)
    k32.CreateJobObjectW.restype = wintypes.HANDLE

    class Basic(ctypes.Structure):
        _fields_ = [('PerProcessUserTimeLimit', ctypes.c_int64), ('PerJobUserTimeLimit', ctypes.c_int64),
                    ('LimitFlags', wintypes.DWORD), ('MinimumWorkingSetSize', ctypes.c_size_t),
                    ('MaximumWorkingSetSize', ctypes.c_size_t), ('ActiveProcessLimit', wintypes.DWORD),
                    ('Affinity', ctypes.c_size_t), ('PriorityClass', wintypes.DWORD), ('SchedulingClass', wintypes.DWORD)]

    class Io(ctypes.Structure):
        _fields_ = [(n, ctypes.c_uint64) for n in ('r', 'w', 'o', 'rt', 'wt', 'ot')]

    class Extended(ctypes.Structure):
        _fields_ = [('Basic', Basic), ('Io', Io), ('ProcessMemoryLimit', ctypes.c_size_t),
                    ('JobMemoryLimit', ctypes.c_size_t), ('PeakProcessMemoryUsed', ctypes.c_size_t),
                    ('PeakJobMemoryUsed', ctypes.c_size_t)]

    job = k32.CreateJobObjectW(None, None)
    if not job:
        return False
    info = Extended()
    info.Basic.LimitFlags = 0x2000  # JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
    ok = k32.SetInformationJobObject(job, 9, ctypes.byref(info), ctypes.sizeof(info))  # 9: extended limits
    ok = ok and k32.AssignProcessToJobObject(job, wintypes.HANDLE(k32.GetCurrentProcess()))
    globals()['_job_handle'] = job  # kept open for the server's life: closing it is what ends the children
    return bool(ok)
