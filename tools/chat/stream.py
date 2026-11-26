"""Copied from SunDog `dash/src/lib/chat/stream.ts` (ADR 0048). One run's events as server-sent events, for the route
that starts a run and the one that attaches to it again: a `run` frame with the id the stop and attach routes take,
then one frame per event from the index asked for, its place in the log as `id:`, then the end once the run is over.
A comment frame goes out after LW_CHAT_KEEPALIVE_MS (15 s) of quiet. The browser going away ends this stream and
nothing else: the run carries on for the page that attaches again."""
import json
import os


def _keepalive():
    try:
        return max(1.0, float(os.environ.get('LW_CHAT_KEEPALIVE_MS', '')) / 1000)
    except ValueError:
        return 15.0


def write_stream(handler, run, start):
    handler.send_response(200)
    handler.send_header('Content-Type', 'text/event-stream; charset=utf-8')
    handler.send_header('Cache-Control', 'no-store')
    handler.send_header('X-Accel-Buffering', 'no')
    handler.send_header('Connection', 'close')  # no length to give: the stream ends when the connection does
    handler.end_headers()
    handler.close_connection = True

    def send(text):
        handler.wfile.write(text.encode('utf-8'))
        handler.wfile.flush()

    quiet = _keepalive()
    i = start
    try:
        send(f'event: run\ndata: {json.dumps({"id": run.id})}\n\n')
        while True:
            evs, over = run.wait_from(i, quiet)
            for ev in evs:
                send(f'id: {i}\ndata: {json.dumps(ev)}\n\n')
                i += 1
            if over and not evs:
                return
            if not evs:
                send(': keep-alive\n\n')
    except (OSError, ValueError):
        pass  # the page went away; the run is not this stream's to stop
