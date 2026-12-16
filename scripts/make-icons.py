"""Genera los iconos de la app (PNG) a partir del brote pixel art de src/icons.js.
Uso: python3 scripts/make-icons.py"""
import re, pathlib
from PIL import Image

root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'src/icons.js').read_text()
pal = dict(re.findall(r"(\w): '(#[0-9a-f]{6})'", src))
grid = re.search(r"inicio: \[(.*?)\]", src, re.S).group(1)  # la casita
rows = re.findall(r"'([^']*)'", grid)
W, H = max(map(len, rows)), len(rows)

def hexrgb(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5)) + (255,)

def sprite(scale):
    im = Image.new('RGBA', (W * scale, H * scale), (0, 0, 0, 0))
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            c = pal.get(ch) or (pal['k'] if ch == 'K' else None)
            if c:
                for dy in range(scale):
                    for dx in range(scale):
                        im.putpixel((x * scale + dx, y * scale + dy), hexrgb(c))
    return im

def icon(size, pad_ratio, rounded=True):
    bg = Image.new('RGBA', (size, size), hexrgb('#f4e1b0'))
    # marco de madera
    b = max(2, size // 24)
    for i, col in enumerate(['#5a3416', '#c68642', '#8b5a2b']):
        for y in range(size):
            for x in range(size):
                if i * b <= x < size - i * b and i * b <= y < size - i * b and not ((i + 1) * b <= x < size - (i + 1) * b and (i + 1) * b <= y < size - (i + 1) * b):
                    bg.putpixel((x, y), hexrgb(col))
    inner = int(size * (1 - 2 * pad_ratio))
    scale = max(1, inner // max(W, H))
    sp = sprite(scale)
    bg.alpha_composite(sp, ((size - sp.width) // 2, (size - sp.height) // 2))
    return bg

out = root / 'public/icons'
out.mkdir(parents=True, exist_ok=True)
icon(512, .14).save(out / 'icon-512.png')
icon(192, .14).save(out / 'icon-192.png')
icon(180, .14).convert('RGB').save(out / 'apple-touch-icon.png')
icon(512, .24).save(out / 'icon-maskable-512.png')  # zona segura para Android
# Icono de la pestaña del navegador: la casita, sin marco y con fondo transparente
casa = re.findall(r"'([^']*)'", re.search(r"inicio: \[(.*?)\]", src, re.S).group(1))
def favicon(size):
    w, h = max(map(len, casa)), len(casa)
    scale = size // max(w, h)
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    ox, oy = (size - w * scale) // 2, (size - h * scale) // 2
    for y, row in enumerate(casa):
        for x, ch in enumerate(row):
            c = pal.get(ch) or (pal['k'] if ch == 'K' else None)
            if c:
                for dy in range(scale):
                    for dx in range(scale):
                        im.putpixel((ox + x * scale + dx, oy + y * scale + dy), hexrgb(c))
    return im
favicon(64).save(out / 'favicon.png')
print('Iconos en', out)
