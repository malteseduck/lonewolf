"""Copied from SunDog `dash/src/lib/chat/args.ts` and the agy half of `dash/src/lib/fallback.ts` (ADR 0048).
Swaps: SUNDOG_* is LW_*; the page line names the Lone Wolf dashboard; `--add-dir data/projectaon` for agy, as
step 7's repaint had it (ADR 0004).

The argv for one run (rules 2 and 3). A list, never a string: the message is one element handed to the program, so
a message reading `--resume x` or `; rm -rf /` is a message. The permission mode is fixed here and nothing the
message says can widen it."""
import os

from chat import ROOT


def page_line(page):
    return (f'The user sent this message from the Lone Wolf dashboard page "{page}". When they say "this page", '
            f'"these" or "here", they mean what that page shows.')


def build_args(o):
    """`claude -p`'s argv. o: {message, sessionId?, model?, page?}."""
    return [
        '-p',
        '--output-format', 'stream-json',
        '--verbose',
        '--include-partial-messages',
        # always (rule 3): the classifier approves routine actions and blocks risky ones; what it blocks comes back
        # as a refusal the drawer shows, never a prompt nobody can answer
        '--permission-mode', 'auto',
        '--permission-prompts', 'none',
        *(['--resume', o['sessionId']] if o.get('sessionId') else []),
        *(['--model', o['model']] if o.get('model') else []),
        # the page in the system prompt, not the message, so a slash command still reaches its skill unchanged
        *(['--append-system-prompt', page_line(o['page'])] if o.get('page') else []),
        # every option is above: the message is last, alone, after the separator
        '--', o['message'],
    ]


def build_agy_args(o):
    """agy's argv, for a run on agy (step 7) or Claude's usage-limit fallback. agy has no system-prompt option, so
    the page goes in brackets ahead of the message; the prompt is one `-p=` element, last. `--mode auto` is
    refused for some accounts and harmless (the default mode still runs its tools)."""
    prompt = f'[{page_line(o["page"])}]\n\n{o["message"]}' if o.get('page') else o['message']
    model = os.environ.get('LW_AGY_MODEL')
    return [
        '--output-format', 'stream-json',
        '--mode', 'auto',
        *(['--model', model] if model else []),
        '--add-dir', os.path.join(ROOT, 'data', 'projectaon'),
        f'-p={prompt}',
    ]
