# /// script
# requires-python = ">=3.11"
# dependencies = ["reportlab==5.2.0", "fonttools[woff]==4.69.1", "qrcode==8.3.1"]
# ///
"""Print the two original A4 sheets after running node workshop/poster.mjs."""
from io import BytesIO
from pathlib import Path
import qrcode
from fontTools.ttLib import TTFont as Source
from fontTools.varLib.instancer import instantiateVariableFont
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

root = Path(__file__).resolve().parents[1]
folder = root / 'test-results/booth'
ink, blue, red = '#073553', '#006576', '#b33320'
cream, gold, sea, sky = '#fffbe6', '#ffcf44', '#7bffec', '#dbf4fd'
w, h = A4
x = 29
r = w - x
full = r - x
url = (folder / 'starter-url.txt').read_text(encoding='ascii').strip()
if not url.startswith('https://clagradi.github.io/pass-the-sky/#w1='):
    raise ValueError('Expected an official Pass the Sky practice link')
for face, name, weight in [('Flight', 'flight', None), ('Text', 'deck', 540), ('Bold', 'deck', 800)]:
    font = Source(root / f'public/fonts/{name}.woff2', recalcTimestamp=False)
    if weight:
        font = instantiateVariableFont(font, {'wght': weight})
    font.flavor = None
    data = BytesIO()
    font.save(data)
    data.seek(0)
    pdfmetrics.registerFont(TTFont(face, data))

output = folder / 'Pass-the-Sky-Counter.pdf'
pdf = Canvas(str(output), pagesize=A4, invariant=True, pageCompression=True)
pdf.setTitle('Pass the Sky | Counter sign and crew sheet')
pdf.setAuthor('Claudio Gradi')
pdf.setSubject('How to fly, pass a wing and run a shared arcade station.')


def label(left, top, caption, size=12, face='Text', color=ink, align='left', limit=None):
    line = pdfmetrics.stringWidth(caption, face, size)
    if limit is not None and line > limit:
        raise ValueError(f'{caption} needs {line:.1f} pts, only {limit:.1f} available')
    pos = left - line * {'left': 0, 'center': .5, 'right': 1}[align]
    assert pos >= x - 1 and pos + line <= r + 1, caption
    pdf.setFillColor(HexColor(color))
    pdf.setFont(face, size)
    pdf.drawString(pos, h - top, caption)


def box(left, top, width, height, color):
    pdf.setFillColor(HexColor(color))
    pdf.rect(left, h - top - height, width, height, fill=1, stroke=0)


def rule(y, left=x, right=r, color=ink, size=.75):
    box(left, y, right-left, size, color)


def picture(name, left, top, width, height):
    pdf.drawImage(str(folder / f'art/{name}.png'), left, h - top - height, width, height)


def code(right, top, size):
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=4)
    qr.add_data(url)
    qr.make(fit=True)
    pixels = qr.get_matrix()
    unit = size / len(pixels)
    for j, row in enumerate(pixels):
        for i, on in enumerate(row):
            if on:
                box(right - size + unit*i, top + j*unit, unit + .08, unit + .08, ink)
    pdf.linkURL(url, (right-size, h-top-size, right, h-top), relative=0, thickness=0)


# Sheet 1 faces the line. Leave a margin for ordinary office printers.
picture('hero', x, x, full, full * 660 / 1280)
label(x+24, 65, 'R E L A Y   A R C A D E', 10, 'Bold', sea)
label(x+19, 151, 'PASS THE', 76, 'Flight', cream)
label(x+17, 256, 'SKY', 137, 'Flight', gold)
box(x, 305, full, 40, ink)
for i, word in enumerate(['24 SECONDS', '12 RINGS', 'ONE BUTTON']):
    label(x+(i+.5)*full/3, 332, word, 21, 'Flight', cream, 'center')
    if i:
        box(x+i*full/3, 316, 1, 18, sea)
label(x, 394, 'HOLD TO CLIMB. LET GO TO DIVE.', 37, 'Flight', limit=full)
label(x, 421, 'Hold Space or press the sky. Aim with the white nose of the plane.', 14, 'Bold', limit=full)
step = (full+12)/3
for i, (name, title, first, second) in enumerate([
    ('hit', '100 POINTS', 'Fly through the', 'gold ring.'),
    ('miss', 'MISSED HIGH?', 'The next pilot gets', 'a wing on top.'),
    ('assist', '60 POINTS', 'Their nose can catch', 'the striped wing.')
]):
    left = x + step*i
    picture(name, left, 448, step-12, (step-12)*2/3)
    label(left, 596, title, 26, 'Flight', red if i==1 else ink, limit=step-12)
    label(left, 619, first, 13, limit=step-12)
    label(left, 637, second, 13, limit=step-12)
rule(664, size=2)
label(x, 708, 'PASS THE CONTROLS.', 33, 'Flight')
label(x, 736, 'Your wings last one flight. Stay to see who catches them.', 13, 'Bold', limit=full-115)
label(x, 773, 'Scan for 6 practice wings from a simulated flight.', 11.5, 'Text', blue, limit=full-115)
label(x, 793, url.removeprefix('https://'), 11.5, 'Bold', blue, limit=full-115)
pdf.linkURL(url, (x, h-797, x+280, h-777), relative=0, thickness=0)
code(r+2, 685, 117)
pdf.showPage()

# Sheet 2 stays with the operator. All sample numbers are deterministic checks.
box(x, 30, 8, 63, red)
label(x+21, 44, 'PASS THE SKY     /     CREW SHEET', 11, 'Bold', blue)
label(x+18, 92, 'RUN THE RELAY', 53, 'Flight')
label(r, 89, 'OFFLINE  /  1.2', 12, 'Bold', blue, 'right')
rule(111, size=2)
label(x, 149, '01    SET UP ONE STATION', 28, 'Flight')
for j, line in enumerate([
    'Open Pass-the-Sky.html in a desktop browser. Keep one tab open and put',
    'the sign beside it. Use a keyboard, touchscreen or a button mapped to Space.',
    'The file works without Wi-Fi. Sound is off until you switch it on.'
]):
    label(x, 175+j*19, line, 12.5, limit=full)

box(x, 239, full, 157, sky)
label(x+17, 270, '02    CHECK THE HANDOFF', 26, 'Flight')
label(r-17, 268, 'TWO 24-SECOND FLIGHTS', 10, 'Bold', blue, 'right')
for j, (points, first, second) in enumerate([
    ('0 PTS', 'Click Take off and leave the controls alone.', 'All 12 misses leave wings below the rings.'),
    ('180 PTS', 'Click Next pilot. Again, let the plane fly untouched.', 'Three assists at rings 4, 8 and 12. Click “Watch the pass” to see one.')
]):
    top = 306+j*48
    label(x+17, top+10, points, 25, 'Flight', blue)
    label(x+128, top, first, 11.8, 'Bold', limit=full-142)
    label(x+128, top+17, second, 11.6, limit=full-142)

label(x, 436, '03    OPEN THE LINE', 28, 'Flight')
for j, line in enumerate([
    'Reload once to clear both test flights. The screen should read First flight.',
    'Pass the controls after landing. A phone can scan the score for live wings',
    'or the sign for practice. First phone visit needs a connection. The booth does not.'
]):
    label(x, 462+j*19, line, 12.5, limit=full)
label(x, 548, '04    IF SOMEONE WALKS AWAY', 28, 'Flight')
for j, line in enumerate([
    'The score, replay and help screens return to the runway after 45 idle seconds.',
    'Press Shift to keep reading. A paused flight times out without taking a turn.',
    'Existing wings and totals stay in this tab until you reload or close it.'
]):
    label(x, 574+j*19, line, 12.5, limit=full)
rule(645, size=1.5)
label(x, 676, 'DID VISITORS HELP EACH OTHER?', 24, 'Flight')
label(x, 701, 'After a fresh start, copy these totals from the flight log. Count openings caught,', 11.8, limit=full)
label(x, 718, 'since a pilot can catch more than one. Keep names off the sheet.', 11.8, limit=full)
for j, word in enumerate(['MINUTES OPEN', 'FLIGHTS', 'ASSISTS', 'STATION BEST']):
    left = x+(full+16)*j/4
    rule(774, left, left+(full+16)/4-16, blue, 1)
    label(left, 792, word, 10.3, 'Bold', blue, limit=(full+16)/4-16)
pdf.save()
print(output.name, output.stat().st_size)
