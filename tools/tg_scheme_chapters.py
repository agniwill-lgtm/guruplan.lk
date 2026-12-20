#!/usr/bin/env python3
"""GuruPlan – scheme JSON from a chapter-based NIE Tamil Teachers' Guide (Mathematics 2017 style).

usage: python3 tools/tg_scheme_chapters.py TG.txt OUT.json --subject கணிதம் --grade 08 [--order-page 50]

The TG has a teaching-order table («கற்பித்தல் தொடரொழுங்கு»: term headings, «NN. | title | levels | periods»)
and then one section per chapter:
  NN. title · தேர்ச்சி X : … · தேர்ச்சி மட்டம் X.Y : … · பாட வேளைகளின் எண்ணிக்கை : NN · அறிமுகம் : …
  · தேர்ச்சி மட்டம் X.Y இற்குரிய கற்றற் பேறுகள் : 1. … · கலைச்சொற்கள் … · பாடத்தைத் திட்டமிடுவதற்கான அறிவுறுத்தல்கள் : …
  · கணிப்பீடும் மதிப்பீடும் : கணிப்பீட்டு நியதிகள் : • … · கவனத்திற்கு … பாட அபிவிருத்தி • …
Each chapter becomes one scheme level (lvl = its competency levels, «6.1 / 6.2»), with tg = the excerpt the generator sends.
"""
import argparse, json, re, sys

sys.path.insert(0, __import__('os').path.dirname(__file__))
from tg_scheme import clean  # Bamini repairs shared with the science parser

PAGE = re.compile(r'===== பக்கம் / Page (\d+) =====')
TERMS = [('முதல', 1), ('இரண்ட', 2), ('மூன்ற', 3)]
ROMAN = {'ஐஐஐ': 'III', 'ஐஐ': 'II', 'ஐ': 'I'}   # «I» arrives as «ஐ» (Bamini)


SYM = {'\uf02d': '−', '\uf02b': '+', '\uf0b8': '÷', '\uf0b4': '×', '\uf03d': '=', '\uf03e': '>', '\uf03c': '<', '\uf0a3': '≤', '\uf0b3': '≥',
       '\uf0b0': '°', '\uf070': 'π', '\uf0d6': '√', '\uf0b1': '±', '\uf028': '(', '\uf029': ')', '\uf0ce': '∈', '\uf0c7': '∩', '\uf0c8': '∪'}
_clean = clean


def clean(s):   # Symbol-font private-use characters → real maths signs
    s = _clean(s)
    for k, v in SYM.items(): s = s.replace(k, v)
    return re.sub(r'[\uf000-\uf0ff]', '', s)


def dedupe(s):
    """bold text arrives 4–5 times over («1. சுற்றளவு1. சுற்றளவு…», «::::: 0404040404») → once; Bamini «ா்» → «ர்»."""
    s = s.replace('ோ்', 'ேர்').replace('ா்', 'ர்')
    s = re.sub(r'(\d\d)\1{2,}', r'\1', s)
    s = re.sub(r'(:\s*)+:', ':', s)
    for _ in range(2): s = re.sub(r'(.{4,120}?)\1{2,}', r'\1', s)
    s = s.replace('ாி', 'ரி').replace('NNNN', ' ')
    s = re.sub(r'(?<=[\u0B80-\u0BFF])H', 'ர்', s)                     # «தீHப்பாH» → «தீர்ப்பார்»
    s = re.sub(r'கலைச்\s+சொற்கள்', 'கலைச்சொற்கள்', s)
    s = re.sub(r'(?:இற்குரிய|இற்கான|இன்\s*கீழுள்ள)\s+கற்ற(?:ல்|ற்)?\s*(?:பெறு)?பேறுகள்\s*:?', 'இற்குரிய கற்றற் பேறுகள் :', s)
    s = re.sub(r'(?:பாடத்தை(?:த்)?\s*திட்டமிடுவதற்கான\s*(?:ஆலோசனைகள்|அறிவுறுத்தல்கள்)|பாட அபிவிருத்திக்கான அறிவுறுத்தல்கள்)\s*:?',
               'பாடத்தைத் திட்டமிடுவதற்கான அறிவுறுத்தல்கள் :', s)
    s = re.sub(r'பாட\s*விருத்தி\s*:', 'பாட அபிவிருத்தி :', s)
    return re.sub(r'பாட\s*வேளை(?:கள்|களின்\s*எண்ணிக்கை)?\s*:', 'பாட வேளைகளின் எண்ணிக்கை :', s)


def blocks_by_headings(txt, order):
    """{chapter no: (text, first page, last page)} for TGs whose order table is an image (G10 2015):
    a chapter starts at a line «NN. title» (or «NN title») followed within 6 lines by «தேர்ச்சி N» (the competency, not a level);
    searched in teaching order, each after the previous one."""
    L = txt.split('\n'); starts, pos = [], 0
    comp = re.compile(r'(?:தேர்ச்சி|தோ்ச்சி)\s*[-–]?\s*0?\d+(?!\s*\.\d)(?!\s*மட்டம்)\s*(?:தேர்|தோ்|:)')
    for o in order:
        no = o[1]
        for i in range(pos, len(L)):
            if re.match(r'^\s*0?%d\s*\.?\s*[^\d\s.,]' % no, L[i]) and any(comp.search(y) for y in L[i + 1:i + 7]):
                starts.append((no, i)); pos = i + 1; break
        else: starts.append((no, None))
    page_at, cur = [], 0
    for x in L:
        m = PAGE.search(x)
        if m: cur = int(m.group(1))
        page_at.append(cur)
    got = [(no, i) for no, i in starts if i is not None]
    out = {}
    for k, (no, i) in enumerate(got):
        j = got[k + 1][1] if k + 1 < len(got) else len(L)
        out[no] = (flat(dedupe(PAGE.sub(' ', '\n'.join(L[i:j])))), page_at[i], page_at[j - 1])
    return out


def pages(txt):
    P = PAGE.split(txt)
    return {int(P[i]): P[i + 1] for i in range(1, len(P), 2)}


def flat(s):
    """one line; drop running heads, garbled Latin (Bamini-mapped English) and bullets."""
    s = re.sub(r'^\s*\d+\s*$', ' ', s, flags=re.M)
    s = re.sub(r'கணிதம்(கணிதம்)*\s*ஆசிரியர் வழிகாட்டி\s*-\s*தரம்\s*\d+(ஆசிரியர் வழிகாட்டி\s*-\s*தரம்\s*\d+)*', ' ', s)
    s = re.sub(r'^\s*(கணிதம்|ஆசிரியர் வழிகாட்டி\s*-\s*தரம்\s*\d+)\s*$', ' ', s, flags=re.M)
    s = s.replace('•', ' • ')
    s = re.sub(r'\s+', ' ', s)
    return s.strip()


def order_table(pg, page_no):
    """[(term, no, title, [levels], periods)] from the teaching-order page."""
    lines = [x.strip() for x in pg[page_no].split('\n') if x.strip()]
    out, term, i = [], 0, 0
    while i < len(lines):
        x = lines[i]
        for k, t in TERMS:
            if k in x and 'தவணை' in x: term = t
        m = re.match(r'^(\d{1,2})\.$', x)
        if m and term:
            no, j, title = int(m.group(1)), i + 1, []
            while j < len(lines) and not re.match(r'^\d+\.\d+', lines[j]): title.append(lines[j]); j += 1
            lv = lines[j] if j < len(lines) else ''
            per = int(lines[j + 1]) if j + 1 < len(lines) and lines[j + 1].isdigit() else 0
            t = ' '.join(ROMAN.get(w, w) for w in ' '.join(title).split())
            out.append((term, no, t, [v.strip() for v in lv.split(',') if v.strip()], per))
            i = j + 2; continue
        i += 1
    return out


def section(body, start, stops):
    m = re.search(start, body)
    if not m: return ''
    rest = body[m.end():]
    cut = min([x.start() for x in (re.search(s, rest) for s in stops) if x] or [len(rest)])
    return rest[:cut].strip(' :')


def items(s, bullet=r'\s*(?:•|\d{1,2}\.)\s+'):
    parts = [clean(x) for x in re.split(bullet, ' ' + s) if x.strip()]
    return [p for p in parts if len(p) > 6]


def chapter_blocks(pg, first_page, last_page):
    """{chapter no: (text, first page, last page)} – a chapter starts with «NN. title» then «தேர்ச்சி»."""
    seq = [(n, flat(pg[n])) for n in range(first_page, last_page + 1) if n in pg]
    starts = []
    for n, t in seq:
        for m in re.finditer(r'(?:^|\s)(\d{2})\.\s+[^\d•]{2,60}?\s+தேர்ச்சி\s*[-–]?\s*\d+\s*:', t):
            starts.append((int(m.group(1)), n, m.start(1)))
    blocks = {}
    for k, (no, n, pos) in enumerate(starts):
        nxt = starts[k + 1] if k + 1 < len(starts) else None
        txt = []
        for p, t in seq:
            if p < n or (nxt and p > nxt[1]): continue
            a = pos if p == n else 0
            b = nxt[2] if nxt and p == nxt[1] else len(t)
            txt.append(t[a:b])
        if no not in blocks: blocks[no] = (' '.join(txt), n, nxt[1] if nxt else last_page)
    return blocks


def parse_chapter(body):
    comp = re.search(r'தேர்ச்சி\s*[-–]?\s*0?(\d+)\s*:\s*(.*?)\s*தேர்ச்சி மட்டம்', body)
    head = re.search(r'தேர்ச்சி மட்டம்\s*(.*?)\s*(?:பாட\s*வேளைகளின்|அறிமுகம்\s*:)', body)
    lv = []
    if head:  # «தேர்ச்சி மட்டம் 06.1 : … 06.2 : …» or one «தேர்ச்சி மட்டம்» per level
        hs = re.sub(r'தேர்ச்சி மட்டம்', ' ', head.group(1))
        parts = re.split(r'(?:^|\s)0?(\d+\.\d+)\s*:', ' ' + hs)
        lv = [(parts[i].lstrip('0'), parts[i + 1].strip()) for i in range(1, len(parts) - 1, 2)]
    intro = section(body, r'அறிமுகம்\s*:', [r'தேர்ச்சி மட்டம்\s*[\d.]+\s*இற்குரிய'])
    los = []
    for m in re.finditer(r'இற்குரிய கற்றற்?\s*பேறுகள்\s*:(.*?)(?=கலைச்சொற்கள்|தேர்ச்சி மட்டம்\s*[\d.]+\s*இற்குரிய|பாடத்தைத்? திட்டமிடுவதற்கான)', body):
        los += items(m.group(1))
    guide = section(body, r'பாடத்தைத்? திட்டமிடுவதற்கான அறிவுறுத்தல்கள்\s*:', [r'கணிப்பீடும் மதிப்பீடும்'])
    inputs = section(guide, r'தர\s*உள்ளீடுகள்\s*:', [r'ஆசிரியருக்கான அறிவுறுத்தல்கள்', r'அறிவுறுத்தல்கள்\s*:'])
    assess = section(body, r'கணிப்பீட்டு\s*நியதிகள்\s*:?', [r'கவனத்திற்கு', r'மேலதிக வளங்கள்', r'பாட அபிவிருத்தி'])
    dev = section(body, r'பாட அபிவிருத்தி', [r'கணிப்பீடும் மதிப்பீடும்', r'மேலதிக வளங்கள்'])
    g = clean(guide)
    return {
        'comp': (comp.group(1) + '.0') if comp else '', 'comp_t': clean(comp.group(2)) if comp else '',
        'levels': [(a, clean(b)) for a, b in lv],
        'intro': clean(intro)[:1500], 'lo': los,
        'guide': ([g[:2200] + (' …' if len(g) > 2200 else '')] if g else []) + items(dev)[:6],
        'inputs': clean(inputs)[:400], 'assess': items(assess)[:10],
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('tg'); ap.add_argument('out')
    ap.add_argument('--subject', required=True); ap.add_argument('--grade', required=True)
    ap.add_argument('--order-page', type=int, required=True, help='PDF page of the teaching-order table')
    ap.add_argument('--order-json', help='order typed from the table image: [[term, no, title, [levels], periods], …] (then sections are found by headings)')
    ap.add_argument('--printed-offset', type=int, default=0, help='PDF page − printed page (with --order-json)')
    ap.add_argument('--source', default='ஆசிரியர் வழிகாட்டி 2017 (தமிழ்)')
    a = ap.parse_args()
    raw = open(a.tg, encoding='utf-8').read(); pg = pages(raw)
    if a.order_json:
        order = [tuple(x) for x in json.load(open(a.order_json, encoding='utf-8'))]
        blocks = blocks_by_headings(raw, order); off = a.printed_offset
    else:
        order = order_table(pg, a.order_page)
        if not order: sys.exit('கற்பித்தல் ஒழுங்கு அட்டவணை கிடைக்கவில்லை (பக். %d)' % a.order_page)
        blocks = chapter_blocks(pg, a.order_page + 1, max(pg))
        m = re.search(r'\d+', pg[a.order_page].strip()); off = a.order_page - int(m.group()) if m else 0   # PDF page − printed page
    levels, miss = [], []
    y = re.search(r'(19|20)\d\d', a.source); yr = ' (%s)' % y.group() if y else ''
    for term, no, title, lvls, per in order:
        b = blocks.get(no)
        c = parse_chapter(b[0]) if b else {'comp': '', 'comp_t': '', 'levels': [], 'intro': '', 'lo': [], 'guide': [], 'inputs': '', 'assess': []}
        if not b or not c['lo']: miss.append(no)
        lt = {x: t for x, t in c['levels']}
        got = [lt.get(x.lstrip('0'), '') for x in lvls]
        if len(lvls) == 1 and not got[0] and len(c['levels']) == 1: got = [c['levels'][0][1]]   # TG misprint (G10 «பின்னங்கள்» = 14.1)
        lvl_t = (' '.join(t for t in got if t) if len(lvls) == 1 else ' '.join(x + ': ' + t for x, t in zip(lvls, got) if t)).strip() or title
        comp = c['comp'] or (lvls[0].split('.')[0] + '.0' if lvls else '')
        if lvls and comp.split('.')[0] != lvls[0].split('.')[0]: comp = lvls[0].split('.')[0] + '.0'   # the order table wins over a misprint
        pp = 'ஆ.வ.%s பக். %d–%d' % (yr, b[1] - off, b[2] - off) if b else 'ஆ.வ. – பக்கம் சரிபார்க்க'
        levels.append({'comp': comp, 'comp_t': c['comp_t'], 'lvl': ' / '.join(lvls), 'lvl_t': lvl_t,
                       'unit': 'பாடம் %02d – %s' % (no, title), 'periods': per, 'term': term, 'assess': '; '.join(c['assess'][:2]),
                       'tg': {'pages': pp, 'lo': c['lo'], 'guide': c['guide'], 'concepts': c['intro'], 'inputs': c['inputs'], 'assess': c['assess']}})
    pbt = [sum(l['periods'] for l in levels if l['term'] == t) for t in (1, 2, 3)]
    meta = {'subject': a.subject, 'grade': a.grade, 'medium': 'தமிழ்', 'source': a.source + ' – கற்பித்தல் தொடரொழுங்கு (பக். %d)' % (a.order_page - off),
            'status': 'TG' + yr + ' இலிருந்து முழு ஆண்டு; பாடம் = அலகு' + ('; TG பகுதி கிடைக்காதவை: ' + ', '.join(map(str, miss)) if miss else ''),
            'periods_by_term': pbt, 'periods_total': sum(pbt)}
    json.dump({'meta': meta, 'levels': levels}, open(a.out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('%d பாடங்கள் · %s = %d பாடவேளைகள் · TG பகுதி இல்லாதவை: %s' % (len(levels), pbt, sum(pbt), miss or '—'))


if __name__ == '__main__':
    main()
