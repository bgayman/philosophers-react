#!/usr/bin/env python3
"""Draws the pictures shown when a comparison page is shared, as public/compare/cards/<slug>.png.

usage: cards.py [slug ...]     (no slugs: every comparison, and all.png for the page that lists them)

Each card is the page's "Stage this debate" question over its two philosophers, in their colours from
comparisons.json. The background fades to transparent at the bottom, so that in Messages the bubble's own tint
shows through and picture and bubble read as one piece. Drawn with Chrome on a Mac (the lettering is San Francisco),
from the portraits in PhilosophersServer. The server finds the cards by name (cardImage in server/meta.js); a page
without one is shared with the site's usual picture.
"""
import base64, colorsys, html, json, re, subprocess, sys, tempfile
from pathlib import Path

SITE = Path(__file__).resolve().parents[2]
PORTRAITS = SITE.parent / 'PhilosophersServer/Public'
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
OUT = SITE / 'public/compare/cards'
COLORS = dict(re.findall(r'(\w+): "(#\w{6})"', (SITE / 'src/backgroundColor.ts').read_text()))
# The page of all comparisons: one philosopher for each colour.
ALL = ('Who do you agree with?', ['David Hume', 'Plato', 'Arthur Schopenhauer', 'Augustine of Hippo', 'Immanuel Kant', 'Friedrich Nietzsche'])


def portrait(side):
    file = PORTRAITS / side['portrait'].lstrip('/').replace('-Ill-small@3x', '-Ill@3x')
    return 'data:image/png;base64,' + base64.b64encode(file.read_bytes()).decode()


def deep(color):
    """A dark shade of a side's colour, for lettering on it."""
    hue = colorsys.rgb_to_hls(*(int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)))[0]
    return '#%02x%02x%02x' % tuple(round(255 * x) for x in colorsys.hls_to_rgb(hue, .24, .62))


def card(question, sides, width, size):
    n = len(sides)
    colors = [COLORS[side['color']] for side in sides]
    stripes = lambda shades: 'linear-gradient(100deg,' + ','.join(
        f'{c} {100 * i / n + .05 * (i > 0)}% {100 * (i + 1) / n - .05 * (i < n - 1)}%' for i, c in enumerate(shades)) + ')'
    # Two philosophers stand at the edges; a row of them is spread evenly.
    centers = [255, 945] if n == 2 else [1200 * (i + .5) / n for i in range(n)]
    heads = ''.join(f'<img src="{portrait(s)}" style="left:{x - width / 2}px{";transform:scaleX(-1)" if i >= n / 2 else ""}">'
                    for i, (s, x) in enumerate(zip(sides, centers)))
    # 'self-interest' stays on one line.
    words = re.sub(r'(\S+-\S+)', r'<span style="white-space:nowrap">\1</span>', html.escape(question))
    return f'''<!doctype html><meta charset="utf-8"><style>
*{{box-sizing:border-box;margin:0}}
body{{position:relative;width:1200px;height:630px;overflow:hidden;font-family:"SF Pro Display",-apple-system,sans-serif}}
.back{{position:absolute;inset:0;background:{stripes(colors)};-webkit-mask:linear-gradient(#000 56%,transparent 100%)}}
img{{position:absolute;bottom:0;width:{width}px}}
h1{{position:absolute;inset:0;padding:36px 90px 0;font-size:{size}px;font-weight:800;line-height:1.08;letter-spacing:-.03em;text-align:center;
text-wrap:balance;color:transparent;background:{stripes([deep(c) for c in colors])};-webkit-background-clip:text}}
</style><div class="back"></div>{heads}<h1><span>{words}</span></h1>
<script>const h=document.querySelector('h1'),s=h.firstChild;for(let z={size};s.getBoundingClientRect().height>2.3*z&&z>44;)h.style.fontSize=--z+'px'</script>'''


def main():
    pages = json.loads((SITE / 'src/compare/comparisons.json').read_text())
    people = {side['name']: side for page in pages for side in page['sides']}
    cards = {page['slug']: card(page['debate']['question'], page['sides'], 505, 72) for page in pages}
    cards['all'] = card(ALL[0], [people[name] for name in ALL[1]], 385, 96)
    OUT.mkdir(parents=True, exist_ok=True)
    for slug in sys.argv[1:] or cards:
        with tempfile.TemporaryDirectory() as work:
            source = Path(work, 'card.html')
            source.write_text(cards[slug])
            subprocess.run([CHROME, '--headless=new', f'--user-data-dir={work}/chrome', '--hide-scrollbars', '--default-background-color=00000000',
                            '--window-size=1200,630', f'--screenshot={OUT / slug}.png', source.as_uri()], check=True, capture_output=True)
        print(slug)


main()
