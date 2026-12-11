"""Cut the generated game art into app assets.

Reads app/assets/game/{hero,sheet-icons,sheet-cards}.png (transparent PNGs from the image generator)
and writes trimmed, square, resized files to app/assets/game/out/. A magenta #FF00FF background is
keyed out if the generator could not make it transparent.
Usage: python scripts/design/slice_sheets.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2] / 'app' / 'assets' / 'game'
OUT = ROOT / 'out'
OUT.mkdir(exist_ok=True)

ICONS = ['swords', 'jersey', 'scroll', 'reel', 'helmet', 'badge', 'trophy', 'stopwatch', 'whistle']
CARDS = ['robot', 'camera', 'boots', 'book']


def load(name):
    im = Image.open(ROOT / name).convert('RGBA')
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a and r > 220 and b > 220 and g < 60:  # magenta key
                px[x, y] = (0, 0, 0, 0)
    return im


def trim_square(im, size):
    a = im.split()[-1].point(lambda v: 255 if v > 24 else 0)
    box = a.getbbox()
    im = im.crop(box)
    side = max(im.size)
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    return sq.resize((size, size), Image.LANCZOS)


def grid(name, cols, rows, names, size):
    if not (ROOT / name).exists():
        print('skip', name)
        return
    im = load(name)
    cw, ch = im.width / cols, im.height / rows
    for i, n in enumerate(names):
        c, r = i % cols, i // cols
        cell = im.crop((int(c * cw), int(r * ch), int((c + 1) * cw), int((r + 1) * ch)))
        trim_square(cell, size).save(OUT / f'{n}.png', optimize=True)
        print('wrote', n)


if (ROOT / 'hero.png').exists():
    trim_square(load('hero.png'), 900).save(OUT / 'hero.png', optimize=True)
    print('wrote hero')
grid('sheet-icons.png', 3, 3, ICONS, 192)
grid('sheet-cards.png', 2, 2, CARDS, 320)
