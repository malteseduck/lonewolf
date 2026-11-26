"""Copied from SunDog `dash/src/lib/chat/image.ts` and `image-line.ts` (ADR 0048). A pasted image's bytes, checked to
be an image of an allowed kind, written to the repository's `.chat-images/` (git-ignored); the message names it by
path in a `[Pasted image: <path>]` line and the agent opens it with its own tools. The argv never changes (rule 2)."""
import os
import re
import secrets
import time

IMAGE_LIMIT = 10 * 1024 * 1024
IMAGE_NAME = re.compile(r'\d{8}T\d{6}-[0-9a-f]{8}\.(png|jpg|gif|webp)')
TYPES = {'png': 'image/png', 'jpg': 'image/jpeg', 'gif': 'image/gif', 'webp': 'image/webp'}
_KINDS = {
    'image/png': ('png', lambda b: b[:4] == b'\x89PNG'),
    'image/jpeg': ('jpg', lambda b: b[:3] == b'\xff\xd8\xff'),
    'image/gif': ('gif', lambda b: b[:4] == b'GIF8'),
    'image/webp': ('webp', lambda b: b[:4] == b'RIFF' and b[8:12] == b'WEBP'),
}


def image_dir():
    import chat
    return os.path.join(chat.ROOT, '.chat-images')


def image_ext(ctype, data):
    """The extension for these bytes under this declared type, or None when they are not that image."""
    kind = _KINDS.get((ctype or '').split(';')[0].strip().lower())
    return kind[0] if kind and len(data) >= 12 and kind[1](data) else None


def save_image(ext, data):
    d = image_dir()
    os.makedirs(d, exist_ok=True)
    path = os.path.join(d, f'{time.strftime("%Y%m%dT%H%M%S", time.gmtime())}-{secrets.token_hex(4)}.{ext}')
    with open(path, 'wb') as f:
        f.write(data)
    return path


def image_line(path):
    return f'[Pasted image: {path}]'


def saved_image(path):
    """(the file, its type) for a path saveImage made, else None: only a name of its shape in `.chat-images/`."""
    full = os.path.abspath(path or '')
    m = IMAGE_NAME.fullmatch(os.path.basename(full))
    if not m or os.path.normcase(os.path.dirname(full)) != os.path.normcase(os.path.abspath(image_dir())):
        return None
    return (full, TYPES[m.group(1)]) if os.path.isfile(full) else None
