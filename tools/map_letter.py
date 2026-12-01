"""Finish a map: warp the upscaled repaint onto the 4K frame, erase its faults, letter the labels
Gemini was not trusted with, and save the 4K WebP.

Run (from the project root):
  uv run --project tools python tools/map_letter.py <map-2k.png> <maps/<book>/labels.json> <repaint-x4.png> <H.json> <out.webp> [--mark x0,y0,x1,y1 ...] [--hand FONT] [--caps FONT] [--sheet PATH]

<repaint-x4.png> is map_upscale.py's 4x of the Gemini round kept; <H.json> is map_check.py's warp
for that round. Boxes, in the label list and --mark, are in map-2k.png's px.
Labels marked "retype" (erased before Gemini saw the map) and "fix" (Gemini misspelled them) are
lettered here. For each, the scan's ink in its box gives the angle (its long axis, or the OCR draft's "slant" where that is
3-20 degrees off it; "upwards" or
"downwards" in its "where" picks the reading direction) and the size (the type is fitted to the
ink's length); map_fit.py then moves, turns and sizes the type to lie over the scan's own letters. "lines" splits a label over lines as printed, set level ("angle" in degrees
otherwise) and fitted to the box, "leading" its line spacing (1 = the font's own); "height" gives the type's height outright, in map-2k px;
"nudge" [dx, dy] (map-2k px) moves a label off something the larger type runs into. "set" {at: [x, y],
size, angle} places the type by hand (the map editor's text frame): centre of its lines, type size in
map-2k px, reading angle in degrees; it overrides all of the above. Mixed-case labels (the hand-lettered
names) get --hand, capitals get --caps, set larger and heavier than the scan's ink measures
(SCALE, BOLD): at the scan's size they looked faint beside Gemini's own labels (owner, Book 1).
Each name is ringed in a thin white outline, on Gemini's input and, a little softened, at Finish (halo());
--no-halo sets plain type, as Book 1's round 8 input had it.
Before lettering, Gemini's own ink is erased from "fix" boxes, any ghost letters in "retype" boxes,
and anything in a --mark box (a stray colon); its sparkle watermark, bottom right, always.
--only n,n,... limits the erasing and lettering to those labels (Book 1, round 8: Gemini copied
the clean type of most names right, so only the ones it garbled are set again). Without --only,
on a repaint, labels marked "reset" (ticked in the dashboard's map editor after the round's check)
and "fix" are the ones done, if any label is marked "reset". With none marked "reset", only the
"fix" labels are done, so Gemini's names stand; --all sets every "retype" label again as well
(ADR 0004). With nothing to letter, it still warps, erases --mark and the sparkle, and saves.
Also writes <out>-sheet.png (or --sheet <path>): each lettered label, the scan beside the result.
With <H.json> given as -, it letters Gemini's input instead: <repaint> is map_erase.py's picture,
lettered at its own size (Book 1: the owner's idea, so Gemini copies clean type and paints round
it). Book 1 used Cabin SemiBold, a free Gill Sans relative, for every place name: --hand and
--caps 'Cabin.ttf|SemiBold'.
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from map_erase import LabelInk

Image.MAX_IMAGE_PIXELS = None
WIDTH = 3840
FONTS = Path(__file__).parent / 'fonts'
INK = (38, 30, 24)        # RGB: Gemini's lettering on Book 1 is a warm near-black
SCALE = 1.3               # type size over the scan's for the scale's small numbers
SMALL = 30                # px on map-2k: numbers thinner than this are small and get SCALE
TRACK = 0.05              # extra space between letters, as a share of the type size
BOLD = 0.025              # stroke added round each glyph, as a share of the type size
OUTLINE = 0.06            # the white outline round a name, as a share of its line height: 1-2 px on Gemini's input
HALO_DARK, HALO_LIGHT = 90, 170  # at Finish the halo is full on ground this dark (mean RGB) or darker, none this light
FINISH_PEAK = 0.7         # its strength at full: a light edge to read the type by, not a white ring
SCALE_HEIGHT = 0.45       # a scale's number height, as a share of its box's, where no "height" is given
HALO_INK = (255, 255, 255)
FILL = 0.92               # type length as a share of the scan's ink length: hand ink is loose
SLANT_TRUST = (3, 20)     # degrees between the ink's axis and OCR's slant where the slant is taken
SPAN = 0.4                # ink spanning less of its box's long side than this is measured from the box


def read(p):
    return cv2.imdecode(np.fromfile(str(p), np.uint8), cv2.IMREAD_COLOR)


def ink_mask(im, dark_min=30, chroma_max=24):
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    dark = cv2.medianBlur(g, 31).astype(np.int16) - g
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.int16)
    chroma = np.hypot(lab[..., 1] - 128, lab[..., 2] - 128)
    return (dark > dark_min) & (chroma < chroma_max), dark


def ink_points(scan_ink, lab):
    x0, y0, x1, y1 = scan_ink.box(lab)
    ys, xs = np.nonzero(scan_ink.mask(lab))
    return np.column_stack([xs + x0, ys + y0]).astype(np.float64)


def from_box(scan_ink, lab, pts=None):
    """True where the ink's long axis spans under SPAN of the box's long side: the strip took in one
    tall letter of a title, or a tower or palm joined to the letters left a speck (Book 7: 5 of 60;
    none on Books 1-6 and 12). The box, along OCR's slant, is then the better guess."""
    if lab.get('spread') or lab.get('lines'):
        return False
    pts = ink_points(scan_ink, lab) if pts is None else pts
    if len(pts) < 2:
        return False
    c = pts.mean(0)
    d = np.linalg.eigh(np.cov((pts - c).T))[1][:, 1]
    along = (pts - c) @ d
    x0, y0, x1, y1 = lab['box']
    return along.max() - along.min() < SPAN * max(x1 - x0, y1 - y0)


def geometry(scan_ink, lab):
    """Centre, reading direction (radians, y down) and length/thickness of the scan's ink."""
    pts = ink_points(scan_ink, lab)
    if len(pts) < 2:  # its letters are joined to a road or coast running out of the box
        return None
    if from_box(scan_ink, lab, pts):
        x0, y0, x1, y1 = lab['box']
        w, h = x1 - x0, y1 - y0
        a = np.radians(lab['angle'] if 'angle' in lab else lab.get('slant', -90 if h > w * 1.6 else 0))
        horiz = abs(np.cos(a)) >= 0.5
        return np.array([(x0 + x1) / 2, (y0 + y1) / 2]), a, float(w if horiz else h), float(h if horiz else w)
    c = pts.mean(0)
    w, v = np.linalg.eigh(np.cov((pts - c).T))
    d = v[:, 1]  # long axis
    if 'slant' in lab and 'angle' not in lab:
        # OCR's line (map_ocr_paddle.py) where the ink's axis is a little off it, as a road or tree
        # in the box makes it; far off, OCR misread a short word's box. On Books 3-6 and 12 this
        # halved the names set more than 3 degrees from the owner's hand angle (27 to 13).
        s = np.radians(lab['slant'])
        off = abs((np.degrees(np.arctan2(d[1], d[0])) - lab['slant'] + 90) % 180 - 90)
        if SLANT_TRUST[0] < off < SLANT_TRUST[1]:
            d = np.array([np.cos(s), np.sin(s)])
    if 'angle' in lab:  # given by hand where a flag or road in the box skews the axis
        d = np.array([np.cos(np.radians(lab['angle'])), np.sin(np.radians(lab['angle']))])
    where = lab.get('where', '')
    if 'upwards' in where:
        d = d if d[1] < 0 else -d
    elif 'downwards' in where:
        d = d if d[1] > 0 else -d
    elif d[0] < 0:
        d = -d
    along = (pts - c) @ d
    across = (pts - c) @ np.array([-d[1], d[0]])
    centre = c + d * (along.max() + along.min()) / 2 + np.array([-d[1], d[0]]) * (across.max() + across.min()) / 2
    return centre, np.arctan2(d[1], d[0]), along.max() - along.min(), across.max() - across.min()


K = 1  # 4K or 2K px per map-2k px, set in main


def block(lines, font_path, size, leading=1):
    """The font at <size>, the longest line's width, the block's height and its line height."""
    path, _, variant = str(font_path).partition('|')  # 'Cabin.ttf|SemiBold': a variable font's weight
    f = ImageFont.truetype(path, size)
    if variant:
        f.set_variation_by_name(variant)
    boxes = [f.getbbox(t) for t in lines]
    boxes = [(b[0], b[1], b[2] + round(TRACK * size * (len(t) - 1)), b[3]) for b, t in zip(boxes, lines)]
    lh = (f.getmetrics()[0] + f.getmetrics()[1]) * leading
    return f, max(b[2] - b[0] for b in boxes), lh * (len(lines) - 1) + (boxes[-1][3] - boxes[0][1]), lh


def fit_size(lines, font_path, length, thick, leading=1):
    """The type size whose longest line spans <length> px, capped so the block is no thicker than the
    ink was, with a little give."""
    _, w, h, _ = block(lines, font_path, 100, leading)
    return 100 * min(length * FILL / w, thick * 1.25 / h)


def render(lines, font_path, length, thick, nlines, boost=None, leading=1, size=None):
    """The label as an RGBA image, horizontal, at fit_size() for <length> and <thick>, or at type
    <size> outright."""
    if size is None:
        size = fit_size(lines, font_path, length, thick, leading)
        if boost is None:
            boost = SCALE if thick < SMALL * K else 1
        size *= boost
    f, w, h, lh = block(lines, font_path, max(int(size), 6), leading)
    sw = max(1, round(f.size * BOLD))
    own = lh / leading  # the font's own line height: the wipe's reach and the padding go by it
    pad = int(own * 0.8)  # room for wipe()'s reach round the letters
    img = Image.new('L', (w + 2 * pad, int(lh * (nlines - 1) + own) + 2 * pad), 0)
    dr = ImageDraw.Draw(img)
    for i, t in enumerate(lines):  # each line centred, as the scan's are
        tw = f.getbbox(t)[2] - f.getbbox(t)[0] + TRACK * f.size * (len(t) - 1)
        x = pad + (w - tw) / 2 - f.getbbox(t)[0]
        for ch in t:  # letter by letter, a little apart: Cabin's tight 'rn' read as 'm' (Book 1)
            dr.text((x, pad + i * lh), ch, font=f, fill=255, stroke_width=sw, stroke_fill=255)
            x += f.getlength(ch) + TRACK * f.size
    return img, own


def letter(base, lab, scan_ink, hand, caps, k):
    text = lab['text']
    font = hand if any(ch.islower() for ch in text) else caps
    s = lab.get('set')
    if s and None in [*s.get('at', [None, None])[:2], s.get('size'), s.get('angle')]:
        print(f'label at box {lab["box"]}: hand placement has a blank number, set from the measure instead')
        s = None
    if s and not lab.get('spread'):  # placed by hand in the map editor
        lines = lab.get('lines') or [text]
        mask, lh = render(lines, font, 0, 0, len(lines), leading=lab.get('leading', 1), size=s['size'] * k)
        place(base, mask, lh, np.array(s['at'], np.float64) * k, np.radians(s['angle']))
        return
    if lab.get('spread'):  # the scale's numbers: each word on its own, from end to end of the box
        # the box, not the ink: the ink takes in the bar, so numbers came out the bar's height, and on
        # coloured bars it missed numbers, so the row bunched up (Book 6)
        x0, y0, x1, y1 = lab['box']
        ang = np.radians(lab.get('angle', 0))
        d = np.array([np.cos(ang), np.sin(ang)])
        mid = np.array([(x0 + x1) / 2, (y0 + y1) / 2])
        span = abs((x1 - x0) * d[0]) + abs((y1 - y0) * d[1])  # the box's length along the row
        height = lab.get('height') or SCALE_HEIGHT * (abs((x1 - x0) * d[1]) + abs((y1 - y0) * d[0]))
        typed = [render([w], font, 10 ** 6, height / 1.25 * k, 1) for w in text.split()]
        widths = [(m.getbbox() or (0, 0, 0, 0))[2] - (m.getbbox() or (0, 0, 0, 0))[0] for m, _ in typed]
        first, last = -span / 2 * k + widths[0] / 2, span / 2 * k - widths[-1] / 2
        for i, (m, lh) in enumerate(typed):
            t = (first + last) / 2 if len(typed) == 1 else first + (last - first) * i / (len(typed) - 1)
            place(base, m, lh, mid * k + d * t, ang)
        return
    g = geometry(scan_ink, lab)
    if g is None:
        if PHASE == 'draw':
            print(f'label at box {lab["box"]} ({len(text)} letters): no ink of its own to measure, not lettered;'
                  ' tick "clip" on it, or place it by hand, in the map editor')
        return
    centre, ang, length, thick = g
    centre = centre + np.array(lab.get('nudge', [0, 0]))  # map-2k px, off a tower the bigger type runs into
    if lab.get('lines'):  # stacked lines: the ink's long axis may run down the stack, so level
        ang = np.radians(lab.get('angle', 0))
        length = (lab['box'][2] - lab['box'][0]) / FILL * 0.95  # fills the box: a panel or a gap
        thick = lab['box'][3] - lab['box'][1]
    if lab.get('height'):  # type height given outright, the length following from it
        thick = lab['height'] / 1.25
        length = 10 ** 6
    lines = lab.get('lines') or [text]
    size = None
    if not lab.get('height'):
        # laid over the scan's own letters: place, angle and size fitted to the ink (map_fit.py; owner,
        # 2026-11-06); a nudge, given by hand, still moves it after
        import map_fit
        c, ang, size = map_fit.placement(scan_ink, lab, hand, caps)
        centre, size = c + np.array(lab.get('nudge', [0, 0])), size * k
    # stacked lines are fitted to their box, which is already the size wanted
    mask, lh = render(lines, font, length * k, thick * k, len(lines), 1 if lab.get('lines') else None,
                      lab.get('leading', 1), size)
    place(base, mask, lh, centre * k, ang)


def halo(mask, lh):
    """(the halo's mask, its colour) round the type, or None. Gemini's input gets a hard white outline,
    so the dark names stand clear of the map's own lines and Gemini copies them whole. Its copies keep
    it, so a name set again at Finish gets the same outline at the 4K map's scale, softened a little as
    Gemini's are: a wide glow stood out beside them (owner, 2026-11-08, Book 6)."""
    m = np.asarray(mask, np.uint8)
    if HALO == 'outline':
        r = min(max(1, round(lh * OUTLINE)), round(2 * K))  # just enough to tell the type from what it crosses (owner)
        m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
        if WIPE:
            m = cv2.GaussianBlur(m, (0, 0), r / 2)
        return m, HALO_INK
    return None


def place(base, mask, lh, centre, ang):
    deg = -np.degrees(ang)  # PIL turns anticlockwise; ang is measured with y down
    # every phase pads and turns the type alike, so the halo is ringed round the very pixels the type takes:
    # ringing it before the turn left it a pixel or two off on a slanted name, a shadow, not an outline
    p = max(3, round(lh * OUTLINE * 3)) * 3  # room round the type for the halo to spread into
    grown = Image.new('L', (mask.width + 2 * p, mask.height + 2 * p), 0)
    grown.paste(mask, (p, p))
    mask = grown.rotate(deg, resample=Image.BICUBIC, expand=True)
    x = int(round(centre[0] - mask.width / 2))
    y = int(round(centre[1] - mask.height / 2))
    if PHASE == 'halo':
        h = halo(mask, lh)
        if h is not None:
            region = np.asarray(base.crop((x, y, x + mask.width, y + mask.height))).astype(np.float32)
            a = h[0].astype(np.float32)[..., None] / 255
            if WIPE:  # at Finish, only where the ground is dark enough to swallow the type (owner, Book 6)
                lum = cv2.GaussianBlur(region.mean(2), (0, 0), max(2.0, lh * 0.15))
                a *= FINISH_PEAK * np.clip((HALO_LIGHT - lum) / (HALO_LIGHT - HALO_DARK), 0, 1)[..., None]
            base.paste(Image.fromarray((region * (1 - a) + np.array(h[1], np.float32) * a).astype(np.uint8)), (x, y))
        return
    if PHASE == 'mask':  # masks(): where the type goes, nothing painted
        PLACED.append((x, y, np.asarray(mask) > 40))
        return
    region = np.asarray(base.crop((x, y, x + mask.width, y + mask.height)))
    if PHASE == 'wipe':  # every wipe before any drawing, or one name's wipe eats the last one's type
        base.paste(Image.fromarray(wipe(region, np.asarray(mask), lh)), (x, y))
        return
    region = region.astype(np.float32)
    a = np.asarray(mask, np.float32)[..., None] / 255
    region = region * (1 - a) + np.array(INK, np.float32) * a
    base.paste(Image.fromarray(region.astype(np.uint8)), (x, y))


WIPE = False  # set in main: on a repaint, clear Gemini's own try at a name before setting it
HALO = None   # set in main: 'outline', on Gemini's input and at Finish (halo()), or None
PHASE = 'draw'
PLACED = []  # masks(): each piece of type as (x, y, mask)


def masks(scan, labels, hand, caps):
    """{label index: the pixels its type covers on the scan's frame}, for each name the Letter step
    sets (map_review.py). The same placement as letter(), at map-2k size."""
    global K, WIPE, PHASE
    was = K, WIPE, PHASE
    h, w = scan.shape[:2]
    out = {}
    try:
        scan_ink = LabelInk(scan, labels)
        K, WIPE, PHASE = 1, False, 'mask'
        for i, lab in enumerate(labels):
            if not (lab.get('retype') or lab.get('fix')):
                continue
            PLACED.clear()
            letter(None, lab, scan_ink, hand, caps, 1)
            if PLACED:
                m = np.zeros((h, w), bool)
                for x, y, part in PLACED:
                    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + part.shape[1], w), min(y + part.shape[0], h)
                    if x0 < x1 and y0 < y1:
                        m[y0:y1, x0:x1] |= part[y0 - y:y1 - y, x0 - x:x1 - x]
                out[i] = m
    finally:
        K, WIPE, PHASE = was
    return out


def wipe(region, mask, lh):
    """Gemini's thin dark strokes near where the name is about to go, filled from the paint round
    them. Gemini placed each name where the lettered input had it, so its misspelling sits there;
    a correct name beside it lies further off and stays. Thick shapes (its trees) stay too."""
    bgr = cv2.cvtColor(region, cv2.COLOR_RGB2BGR)
    m, _ = ink_mask(bgr, 30, 32)
    blob = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    m &= cv2.dilate(blob, np.ones((9, 9), np.uint8)) == 0
    r = max(int(lh * 0.5), 3)
    near = cv2.dilate((mask > 40).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
    m &= near > 0
    # Gemini's copy of the input's white outline rings its letters: filled from, it smeared into a pale
    # block round the name set again (Book 6). Pale near-grey pixels joined to the letters go with them.
    lab = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB).astype(np.int16)
    pale = (lab[..., 0] > 185) & (np.hypot(lab[..., 1] - 128, lab[..., 2] - 128) < 30) & (near > 0)
    n, cc = cv2.connectedComponents((pale | m).astype(np.uint8), connectivity=8)
    m |= pale & np.isin(cc, np.unique(cc[m]))
    m = cv2.dilate(m.astype(np.uint8) * 255, np.ones((5, 5), np.uint8))
    return cv2.cvtColor(cv2.inpaint(bgr, m, 7, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB)


def erase(A, box, mode):
    """Gemini's ink inside <box> (4K px), filled from the paint around it. 'all': every dark stroke
    (flat ground only); 'letters': only thin near-neutral shapes lying inside, so trees stay."""
    x0, y0, x1, y1 = box
    c = A[y0:y1, x0:x1]
    m, dark = ink_mask(c, 30, 30)
    if mode == 'letters':
        blob = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
        lines = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((1, 101), np.uint8)) | cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((101, 1), np.uint8))
        m &= cv2.dilate(lines, np.ones((5, 5), np.uint8)) == 0  # the grid lines cross names
        m &= cv2.dilate(blob, np.ones((9, 9), np.uint8)) == 0
        n, cc, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8))
        h, w = m.shape
        inside = np.array([True] + [s[0] > 0 and s[1] > 0 and s[0] + s[2] < w and s[1] + s[3] < h for s in st[1:]])
        m = inside[cc] & m
    else:
        m = dark > 25
    m = cv2.dilate(m.astype(np.uint8) * 255, np.ones((7, 7), np.uint8))
    A[y0:y1, x0:x1] = cv2.inpaint(c, m, 9, cv2.INPAINT_TELEA)


def unmark(A, k):
    """Gemini's sparkle watermark: a flat, half see-through grey star in the bottom-right corner."""
    h, w = A.shape[:2]
    x0, y0 = w - int(200 * k), h - int(200 * k)
    c = A[y0:, x0:]
    lab = cv2.cvtColor(c, cv2.COLOR_BGR2LAB).astype(int)
    m = ((np.hypot(lab[..., 1] - 128, lab[..., 2] - 128) < 14) & (lab[..., 0] > 90) & (lab[..., 0] < 240)).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))  # the star, not paper grain
    A[y0:, x0:] = cv2.inpaint(c, cv2.dilate(m, np.ones((11, 11), np.uint8)), 9, cv2.INPAINT_TELEA)


def main():
    ap = argparse.ArgumentParser()
    for n in ('faithful', 'labels', 'repaint', 'warp', 'out'):
        ap.add_argument(n)
    ap.add_argument('--mark', action='append', default=[])
    ap.add_argument('--only', default='')
    ap.add_argument('--all', action='store_true')  # on a repaint with nothing ticked: set every name again
    ap.add_argument('--hand', default='Cabin.ttf|SemiBold')
    ap.add_argument('--caps', default='Cabin.ttf|SemiBold')
    ap.add_argument('--sheet', default='')  # where the sheet goes; map-4k.webp's goes to work/, not beside it
    ap.add_argument('--no-halo', action='store_true')  # plain type, as Book 1's round 8 input had (a trial)
    a = ap.parse_args()
    F = read(a.faithful)
    fh, fw = F.shape[:2]
    labels = json.loads(Path(a.labels).read_text(encoding='utf-8'))
    todo = [lab for lab in labels if lab.get('retype') or lab.get('fix')]
    if a.only:  # just the labels Gemini still got wrong, by number in the list
        todo = [labels[int(i)] for i in a.only.split(',')]
    elif a.warp != '-' and any(lab.get('reset') for lab in labels):  # the same, ticked in the editor
        todo = [lab for lab in labels if lab.get('reset') or lab.get('fix')]
    elif a.warp != '-' and not a.all:  # nothing ticked: keep Gemini's names (ADR 0004; re-setting
        todo = [lab for lab in labels if lab.get('fix')]  # them all left Book 12 a doubled "Vorndarol")
    if a.warp == '-':
        # Gemini's input instead: <repaint> is map_erase.py's picture, lettered at its own size
        A = read(a.repaint)
        H, W = A.shape[:2]
        k = W / fw
        pad = lambda b, p: [int(b[0] * k) - p, int(b[1] * k) - p, int(b[2] * k) + p, int(b[3] * k) + p]
        for lab in todo:
            if lab.get('fix'):  # still in the scan's own lettering: clear it first
                erase(A, pad(lab['box'], 3), 'all')
    else:
        k = WIDTH / fw
        W, H = WIDTH, round(fh * k)
        wp = json.loads(Path(a.warp).read_text())
        G = read(a.repaint)
        # repaint-x4 px -> repaint px -> the resize map_check made -> its homography -> 4K
        S = lambda sx, sy: np.diag([sx, sy, 1.0])
        M = S(k, k) @ np.array(wp['H']) @ S(fw / wp['repaint'][0], fh / wp['repaint'][1]) @ S(wp['repaint'][0] / G.shape[1], wp['repaint'][1] / G.shape[0])
        A = cv2.warpPerspective(G, M, (W, H), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
        del G
        pad = lambda b, p: [int(b[0] * k) - p, int(b[1] * k) - p, int(b[2] * k) + p, int(b[3] * k) + p]
        for lab in todo:
            if lab.get('fix'):  # misspelled hand lettering on flat panel or paper: clear its box
                erase(A, pad(lab['box'], 12), 'all')
        for m in a.mark:
            erase(A, pad([int(v) for v in m.split(',')], 0), 'all')
        unmark(A, k)

    global K, WIPE, HALO
    K, WIPE = k, a.warp != '-'
    HALO = None if a.no_halo else 'outline'
    scan_ink = LabelInk(F, labels)  # the same ink map_erase.py takes out
    base = Image.fromarray(cv2.cvtColor(A, cv2.COLOR_BGR2RGB))
    global PHASE
    for PHASE in (['wipe'] if WIPE else []) + ['halo', 'draw']:  # every halo before any type, or one eats a near name
        for lab in todo:
            if PHASE == 'wipe' and lab.get('fix'):  # its box is cleared already; the wipe ate a panel's lines (Book 3's scale)
                continue
            letter(base, lab, scan_ink, FONTS / a.hand, FONTS / a.caps, k)
    out = Path(a.out)
    base.save(out, quality=90, method=6) if out.suffix == '.webp' else base.save(out, quality=92)
    print(f'{out}: {W}x{H}, {out.stat().st_size // 1024} KB, lettered {len(todo)}, marks {len(a.mark)}')

    # the sheet: scan (scaled to 4K) beside the result, for each lettered label
    R = cv2.cvtColor(np.asarray(base), cv2.COLOR_RGB2BGR)
    Fk = cv2.resize(F, (W, H), interpolation=cv2.INTER_CUBIC)
    rows = []
    for lab in todo:
        x0, y0, x1, y1 = pad(lab['box'], 30)
        x0, y0 = max(x0, 0), max(y0, 0)
        p, q = Fk[y0:y1, x0:x1], R[y0:y1, x0:x1]
        s = min(1.0, 500 / p.shape[1], 260 / p.shape[0])
        p, q = (cv2.resize(m, None, fx=s, fy=s, interpolation=cv2.INTER_AREA) for m in (p, q))
        row = np.full((p.shape[0] + 8, 2 * p.shape[1] + 24, 3), 255, np.uint8)
        row[4:4 + p.shape[0], :p.shape[1]], row[4:4 + p.shape[0], p.shape[1] + 24:] = p, q
        rows.append(row)
    if not rows:  # nothing lettered: no sheet, and none left from an earlier run
        Path(a.sheet or str(out.with_name(out.stem + '-sheet.png'))).unlink(missing_ok=True)
        return
    Wd = max(r.shape[1] for r in rows)
    sheet = np.vstack([np.pad(r, ((0, 0), (0, Wd - r.shape[1]), (0, 0)), constant_values=255) for r in rows])
    cv2.imencode('.png', sheet)[1].tofile(a.sheet or str(out.with_name(out.stem + '-sheet.png')))


if __name__ == '__main__':
    main()
