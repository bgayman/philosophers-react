#!/usr/bin/env python3
"""Records a comparison page with ElevenLabs, in one voice, as public/audio/compare/<slug>.mp3.

usage: narrate.py <slug> [voice name prefix]

The words come from src/compare/comparisons.json. The recording itself is made by the audiobooks' own script,
PhilosophersServer/scripts/narrate-audiobook.py, which keeps each finished chunk in ~/Developer/comparison-narration
so a stopped run doesn't pay twice. After changing a page's words or its voice, delete its folder there and run this
again. It writes the recording's length and version into comparisons.json, which is what makes the page offer it.
"""
import hashlib, json, re, shutil, subprocess, sys
from pathlib import Path

SITE = Path(__file__).resolve().parents[2]
NARRATOR = SITE.parent / 'PhilosophersServer/scripts/narrate-audiobook.py'
PAGES = SITE / 'src/compare/comparisons.json'
ROMAN = {t + u: 10 * i + j for i, t in enumerate(['', 'X', 'XX', 'XXX'])
         for j, u in enumerate(['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX']) if t + u}
# Old spellings, mostly Leviathan's of 1651, which the voice would stumble on. The words are the same; only the page keeps the spelling.
SPOKEN = {'warre': 'war', 'continuall': 'continual', 'feare': 'fear', 'poore': 'poor', 'onely': 'only', 'every mans': 'every man’s',
          'soveraign': 'sovereign', 'aristocraticall': 'aristocratical', 'evill': 'evil', 'perpetuall': 'perpetual',
          'male-factor': 'malefactor', 'transferre': 'transfer', 'common-wealth': 'commonwealth', 'common-wealths': 'commonwealths',
          'principall': 'principal', 'lawes': 'laws', 'againe': 'again', 'deale': 'deal', 'griefe': 'grief', 'himselfe': 'himself',
          'my selfe': 'myself', 'signes': 'signs', 'dommage': 'damage', 'pitty': 'pity', 'speake': 'speak', 'mortall': 'mortal',
          'immortall': 'immortal', 'wee': 'we', 'temporall': 'temporal', 'spirituall': 'spiritual', 'lawfull': 'lawful',
          'magna charta': 'Magna Carta', 'œdipus': 'Oedipus',
          'errour': 'error', 'corporiety': 'corporeity', 'indued': 'endued', 'sence': 'sense', 'fabrick': 'fabric',
          'her self': 'herself', 'it self': 'itself', 'cartes': 'Descartes',
          'cogito ergo sum': 'cogito ergo sum'}


def place(text):
    """'Book II, chapter 19, 100a' as it is said aloud: 'book 2, chapter 19'. Page references are left to the page."""
    parts = [p for p in text.split(', ') if not re.match(r'(page )?\d', p)]
    # Not the 'I' of 'Where I Lived, and What I Lived For'.
    parts = [re.sub(r'\b[IVX]+\b(?! [A-Z][a-z])', lambda m: str(ROMAN[m[0]]), p) for p in parts]
    # A named chapter ('Skirmishes in a War with the Age') keeps its capital.
    said = ', '.join(p if re.search(r' [A-Z]', p) else p[0].lower() + p[1:] for p in parts)
    return re.sub(r'^(?=(first|second|third) section)', 'the ', said)


def quoted(text):
    text = re.sub(r'\[i\. ?e\. ([^\]]*?),?\]', r', that is, \1,', text).replace(' , that', ', that')
    text = text.replace('[', '').replace(']', '')
    for old, new in SPOKEN.items():
        text = re.sub(rf'\b{old}\b', lambda m: new[0].upper() + new[1:] if m[0][0].isupper() else new, text, flags=re.I)
    text = re.sub(r'\bviz\.', 'namely', text)
    text = text.replace('&c.,', 'et cetera,')
    text = re.sub(r'\bi\. ?e\.,?', 'that is,', text)
    text = text.replace('Philosophy of Law, p. xix, are', 'Philosophy of Law are')
    text = text.replace('(by Def. vi.)', '(by Definition 6)').replace('(in the note to Prop. x.)', '(in the note to Proposition 10)')
    text = re.sub(r'\b[A-Z]{4,}\b', lambda m: m[0].lower(), text)  # capitals for stress, which the voice might spell out
    text = text.replace(', II. 495”', '”').replace(', II. 495—', '—').replace('attachment In this', 'attachment. In this').replace('(—who', '(who')
    text = text.replace('those thing which', 'those things which').replace('(Confess. x, 23)', '(Confessions, book 10, chapter 23)')
    text = text.replace('the desert of sin', 'the dessert of sin')  # what sin deserves, said like the pudding
    return text if text.rstrip('”’')[-1] in '.?!' else text.rstrip(',;:') + '.'


# Lines that point at something on the page, as they are said to someone who isn't looking at it.
HEARD = {'the disagreements below are': 'the disagreements here are', 'Summa Theologica, Part I,': 'Summa Theologica, the First Part,',
         'Summa Theologica, Part I-II,': 'Summa Theologica, the First Part of the Second Part,',
         'Summa Theologica, Part II-II,': 'Summa Theologica, the Second Part of the Second Part,',
         'Each section below gives': 'Each section gives', ' The capitals are how this edition prints his italics.': '',
         'the passages below are set': 'the passages here are set', ' Leviathan keeps its 1651 spelling.': '',
         ' Leviathan is quoted in its seventeenth-century spelling.': '', 'The Social Contract & Discourses, ': '',
         '“He” is Hobbes, named in the sentence before.': 'Rousseau is speaking of Hobbes, whom he names in the sentence before.',
         'Capital, Volume I,': 'Capital, Volume 1,', 'it is printed at the end of this volume': 'it is printed at the end of that book',
         'A Contribution to the Critique of Political Economy, Introduction to the Critique of Political Economy, section 1.':
         'A Contribution to the Critique of Political Economy, the Introduction, section 1.',
         'Meditations (The Thoughts of Marcus Aurelius)': 'Meditations', 'Lucilius, Volume I,': 'Lucilius,', 'Lucilius, Volume II,': 'Lucilius,',
         '(Book V, section 29)': '(book 5, section 29)',
         'Jung’s “He” is Freud, named two sentences earlier.': 'Jung is speaking of Freud, whom he names two sentences earlier.',
         'Everything else on this page follows': 'Everything else here follows', '(A. Maeder)': '(Alphonse Maeder)',
         'The Will to Power, Books III and IV,': 'The Will to Power,', 'The Will to Power, Books I and II,': 'The Will to Power,',
         'The words in square brackets in Descartes’ passage were': 'The words “or discerning truth from error”, in Descartes’ passage, were',
         ' again, in part 3, opening.': ' again, at the opening of part 3.',
         'Walking, opening.': 'the opening of Walking.', 'Disobedience, opening paragraph.': 'Disobedience, the opening paragraph.',
         ' again, in mid-essay.': ' again, later in the essay.', 'Excursions, Biographical Sketch.': 'the biographical sketch of Thoreau, in Excursions.',
         'Memories and Studies, Herbert Spencer’s Autobiography.': 'Memories and Studies, the essay on Herbert Spencer’s autobiography.',
         'Selections from the Writings of Kierkegaard, ': '', 'Hegel, The Logic of Hegel, ': 'Hegel, the Logic, ',
         'These words are not Kierkegaard’s own view.': 'The words from Kierkegaard there are not his own view.',
         'The first follows directly on the passage above that does.': 'The first follows directly on the earlier passage that does.',
         'So every section below is': 'So every section here is', ' (Works, volume 3)': '', ' (Works, volume 1)': '',
         'so no section below is': 'so no section here is',
         'Each section below sets': 'Each section sets', 'The bracketed “Plato” is': 'The name “Plato” there is',
         'The “he” is Hume, named in the sentence before.': 'Kant is speaking of Hume, whom he names in the sentence before.',
         ' again, in on ': ' again, on ', ' again, in closing section.': ' again, in the closing section.',
         'Politics as a Vocation, closing section.': 'Politics as a Vocation, the closing section.',
         ' Words in capitals are James’s emphasis, as the library’s edition prints it.': '', 'that they PAY.': 'that they pay.',
         'The Will to Believe, The Will to Believe, section': 'The Will to Believe, the title essay, section'}


def script(page):
    works = {w['slug']: w for w in page['works']}
    out = list(page['intro'])
    for dispute in page['disputes']:
        out.append(f"{dispute['title']}. {dispute['question']}")
        last = None
        for p in dispute['passages']:
            here = (p['side'], p['work'], place(p['place']))
            name, title = page['sides'][p['side']]['name'], works[p['work']]['title']
            if here == last:
                lead = f'{name} again.'
            elif last and here[:2] == last[:2]:
                lead = f'{name} again, in {here[2]}.'
            else:
                lead = f'{name}, {title}' + (f', {here[2]}.' if here[2] else '.')
            out += [lead, quoted(p['text'])]
            last = here
        out += [dispute['engagementNote'], dispute['stake']]
    for shown, said in HEARD.items():
        out = [line.replace(shown, said) for line in out]
    return [re.sub(r'\?\.(?= |$)', '?', line) for line in out]  # a chapter or section whose title is a question


def main():
    slug, voice = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'Christopher - British narrator'
    pages = json.loads(PAGES.read_text())
    page = next(p for p in pages if p['slug'] == slug)
    work = SITE.parent / 'comparison-narration' / slug
    work.mkdir(parents=True, exist_ok=True)
    section = {'title': page['title'], 'spoken': page['headline'].replace(' vs ', ' versus ') + '.', 'paragraphs': script(page)}
    (work / 'sections.json').write_text(json.dumps([section], ensure_ascii=False, indent=1))
    if '--dry-run' in sys.argv:
        print('\n\n'.join([section['spoken'], *section['paragraphs']]))
        return
    subprocess.run([sys.executable, NARRATOR, work, voice, 'Comparisons', 'Philosophers'], check=True)
    track = next((work / 'tracks').glob('*.mp3'))
    target = SITE / 'public/audio/compare' / f'{slug}.mp3'
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(track, target)
    seconds = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', target],
                                   check=True, capture_output=True, text=True).stdout)
    audio = {'seconds': round(seconds), 'version': hashlib.sha256(target.read_bytes()).hexdigest()[:12]}
    # Only the one line is written, so the rest of the file keeps its hand-made layout.
    text = PAGES.read_text()
    at = text.index(f'"slug": "{slug}"')
    line = f'"audio": {json.dumps(audio)},'
    end = text.index('"sides"', at)
    head = re.sub(r'"audio": \{[^}]*\},\s*', '', text[at:end])
    PAGES.write_text(text[:at] + head + line + '\n    ' + text[end:])
    print(audio)


main()
