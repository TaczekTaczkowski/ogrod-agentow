"""Dosuwa litery VT323 do siatki pikseli: przy 20px i skali 125% każdy brzeg wypada na granicy piksela ekranu.
Uruchom z folderu projektu: python src/renderer/src/font/wyrownaj.py (potrzebuje fonttools i pillow)."""
import io
from pathlib import Path
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

COL, ROW, ZOOM = 40, 80, 16
here = Path(__file__).parent
for name in ('latin', 'latin-ext'):
    font = TTFont(Path('node_modules/@fontsource/vt323/files') / f'vt323-{name}-400-normal.woff')
    font.flavor = None
    raw = io.BytesIO()
    font.save(raw)
    raw.seek(0)
    pen_font = ImageFont.truetype(raw, 25 * ZOOM)
    ascent = 13 * 2 * ZOOM  # linia pisma na granicy wiersza
    cmap = font.getBestCmap()
    chars = {glyph: chr(code) for code, glyph in cmap.items()}
    for glyph in font.getGlyphOrder():
        pen = TTGlyphPen(None)
        if glyph in chars:
            # Litery mają różne przesunięcie o ułamek piksela, więc dla każdej szukamy tego, przy którym jest najostrzejsza
            best = None
            for shift in range(-ZOOM // 2, ZOOM // 2 + 1):
                image = Image.new('L', (60 * ZOOM, 40 * ZOOM))
                ImageDraw.Draw(image).text((20 * ZOOM + shift, ascent), chars[glyph], font=pen_font, fill=255, anchor='ls')
                tiny = image.resize((60, 20), Image.BOX)
                blur = sum(min(v, 255 - v) for v in tiny.tobytes()) + abs(shift)
                if best is None or blur < best[0]:
                    best = (blur, tiny)
            small = best[1].load()
            for y in range(20):
                x = 0
                while x < 60:
                    if small[x, y] < 128:
                        x += 1
                        continue
                    start = x
                    while x < 60 and small[x, y] >= 128:
                        x += 1
                    left, right, top = (start - 20) * COL, (x - 20) * COL, (13 - y) * ROW
                    pen.moveTo((left, top)); pen.lineTo((right, top)); pen.lineTo((right, top - ROW)); pen.lineTo((left, top - ROW)); pen.closePath()
        font['glyf'][glyph] = pen.glyph()
        advance = font['hmtx'][glyph][0]
        font['glyf'][glyph].recalcBounds(font['glyf'])
        font['hmtx'][glyph] = (advance, getattr(font['glyf'][glyph], 'xMin', 0) or 0)
    for table in ('fpgm', 'prep', 'cvt ', 'gasp', 'GSUB'):
        if table in font:
            del font[table]
    font['maxp'].recalc(font)
    font.flavor = 'woff'
    font.save(here / f'vt323-{name}.woff')
    print(name, len(chars))
