#!/usr/bin/env python3
"""GuruPlan – build a scheme JSON (தவணைத் திட்டப் பொதி) from an NIE 2017 Tamil Teachers' Guide text file.

usage: python3 tools/tg_scheme.py TG.txt ORDER.json OUT.json [TEXTBOOK.txt …]  (extra texts = vocabulary for mending wrapped words)
ORDER.json = {"meta": {...}, "order": [["1.1"], ["3.1","3.2"], ...], "terms": [6, 8, 5], "units": {"3.1": "அலகு 05 – ஒலி"}}
  order = rows of the TG «கற்பித்தல் ஒழுங்கு» table (levels taught together share one row), terms = rows per term.
Each level block of the TG (தேர்ச்சி X.0 … தேர்ச்சி மட்டம் … பாடவேளைகள் … கற்றல் பேறுகள் … அறிவுறுத்தல்கள் … எண்ணக்கருக்கள் …
தரவிருத்தி உள்ளீடுகள் … கணிப்பீடும் மதிப்பீடும்) becomes levels[i].tg – the TG excerpt the generator / server sends to the AI.
"""
import json, re, sys

PUA = re.compile('[-]')
PAGE = re.compile(r'^===== பக்கம் / Page (\d+) =====$')
FIX = {'டுநுனு': 'LED', 'டுனுசு': 'LDR'}  # common garbled English (Bamini-mapped) acronyms


def clean(s):
    s = re.sub(r'([க-ஹ])\+', '\\1ூ', s).replace('ு+', 'ூ')          # Bamini «ப+» → பூ
    s = re.sub(r'\([^()]*\)\s*இ(?=\s)', ',', s)                         # garbled «(…)இ» = English + comma
    s = re.sub(r'\([^()]*[A-Za-z][^()]*\)', '', s)                       # garbled English in brackets
    s = re.sub(r'\((?:[^()\s]{2,14})\)', lambda m: '(' + FIX.get(m.group(0)[1:-1], '') + ')' if m.group(0)[1:-1] in FIX else '', s)
    for k, v in FIX.items(): s = s.replace(k, v)
    s = re.sub(r'\(\s*\)', '', s)
    s = re.sub(r'\s+', ' ', s).strip()
    s = re.sub(r'\s+([,.;:])', r'\1', s)
    return s.strip(' ,;')


VOCAB = set()
TA = re.compile(r'[\u0B80-\u0BFF]+')


def build_vocab(*paths):
    """words seen inside lines (never at a line end) – used to mend words broken by the PDF line wrap."""
    for p in paths:
        try:
            for l in open(p, encoding='utf-8'):
                w = l.split()
                for x in w[1:-1]:
                    VOCAB.update(TA.findall(x))
        except OSError:
            pass


def join(lines):
    """join wrapped lines: no space when the break is inside a word (a+b is a known word, or a is not a word)."""
    out = ''
    for l in lines:
        l = l.strip()
        if not l or l == ':': continue
        if out:
            a = TA.findall(out.split()[-1]) if out.split() else []
            b = TA.findall(l.split()[0])
            a, b = (a[-1] if a else ''), (b[0] if b else '')
            mid = a and b and out.split()[-1].endswith(a) and l.split()[0].startswith(b) and ((a + b) in VOCAB or (a not in VOCAB and len(a) > 1 and (b not in VOCAB or a.endswith('்'))))
            out += l if mid else ' ' + l
        else:
            out = l
    return out


def bullets(lines):
    """split a section into items at bullet lines (PUA char / empty)."""
    items, cur = [], []
    for l in lines:
        if not l.strip() or PUA.fullmatch(l.strip()):
            if cur: items.append(cur); cur = []
        else:
            cur.append(l)
    if cur: items.append(cur)
    out = []
    for it in items:
        c = clean(join(it))
        if c and not re.fullmatch(r'[\d\s/,]+', c): out.append(c)
    return out


def parse(path):
    raw = open(path, encoding='utf-8').read().split('\n')
    lines, pages = [], []  # body lines with their pdf page
    pg = 0
    for l in raw:
        m = PAGE.match(l.strip())
        if m: pg = int(m.group(1)); continue
        lines.append(l); pages.append(pg)
    # drop printed page numbers that directly follow a page marker
    body, bpg, prev = [], [], None
    for l, p in zip(lines, pages):
        if p != prev and re.fullmatch(r'\s*\d{1,3}\s*', l): prev = p; continue
        prev = p; body.append(l); bpg.append(p)
    starts = [i for i, l in enumerate(body) if re.fullmatch(r'தேர்ச்சி [1-9]\.0', l.strip())]
    blocks = {}
    for bi, s in enumerate(starts):
        e = starts[bi + 1] if bi + 1 < len(starts) else len(body)
        B = body[s:e]
        comp = B[0].strip().split()[1]
        def idx(pat, frm=0):
            for i in range(frm, len(B)):
                if re.match(pat, B[i].strip()): return i
            return -1
        i_lvl = idx(r'தேர்ச்சி மட்டம் ')
        comp_t = clean(join(B[1:i_lvl]))
        i_per = idx(r'பாடவேளைகள்', i_lvl)
        # levels inside the block: «தேர்ச்சி மட்டம் 3.1 : text» and «3.2 : text»
        lv, cur = [], None
        for x in B[i_lvl:i_per]:
            t = x.strip()
            m = re.match(r'(?:தேர்ச்சி மட்டம்\s+)?([1-9]\.\d{1,2})$', t)
            if m: cur = [m.group(1), []]; lv.append(cur); continue
            if t == ':' or cur is None: continue
            cur[1].append(t)
        per = next((int(x.strip()) for x in B[i_per + 1:i_per + 4] if re.fullmatch(r'\d{1,3}', x.strip())), 0)
        sec = {}
        heads = [('lo', r'கற்றல் பேறுகள்'), ('guide', r'பாடத்திட்டமிடலுக்கான அறிவுறுத்தல்கள்'), ('concepts', r'முக்கிய எண்ணக்கருக்கள்'),
                 ('inputs', r'தரவிருத்தி உள்ளீடுகள்'), ('assess', r'கணிப்பீடும் மதிப்பீடும்')]
        pos = [(k, idx(p)) for k, p in heads]
        pos = sorted([x for x in pos if x[1] >= 0], key=lambda x: x[1])
        for j, (k, i0) in enumerate(pos):
            i1 = pos[j + 1][1] if j + 1 < len(pos) else len(B)
            seg = B[i0:i1]
            seg[0] = re.sub(r'^.*?:', '', seg[0])
            if k == 'lo':  # skip «இப்பாட அலகின் மூலம் மாணவர்கள்,» lead-in
                k0 = next((n for n, x in enumerate(seg) if x.strip() == ','), -1)
                if k0 >= 0: seg = seg[k0 + 1:]
            if k in ('concepts', 'inputs'):
                sec[k] = clean(join(seg))
            else:
                sec[k] = bullets(seg)
        p0, p1 = bpg[s], bpg[e - 1]
        printed = lambda p: p - 40  # TG: pdf page 41 = printed page 1
        for code, txt in lv:
            blocks[code] = {'comp': comp, 'comp_t': comp_t, 'lvl_t': clean(join(txt)), 'periods': per, 'group': [c for c, _ in lv],
                            'pages': f'{printed(p0)}' + (f'–{printed(p1)}' if p1 != p0 else ''), **sec}
    return blocks


def main(tg, order_f, out_f, *more):
    O = json.load(open(order_f, encoding='utf-8'))
    build_vocab(tg, *more)
    B = parse(tg)
    levels, row_term, r = [], [], 0
    for t, n in enumerate(O['terms']):
        row_term += [t + 1] * n
    assert len(row_term) == len(O['order']), 'terms rows != order rows'
    seen_comp, warn = set(), []
    for row, term in zip(O['order'], row_term):
        head = row[0]
        if head not in B: warn.append('TG இல் இல்லை: ' + head); continue
        b = B[head]
        lvl = ' / '.join(row)
        lvl_t = ' '.join(f'({c}) {B[c]["lvl_t"]}' for c in row) if len(row) > 1 else b['lvl_t']
        L = {'comp': b['comp'], 'lvl': head if len(row) == 1 else lvl, 'lvl_t': lvl_t, 'unit': O.get('units', {}).get(head, ''),
             'periods': b['periods'], 'term': term, 'assess': '; '.join(x.rstrip('.') for x in b.get('assess', [])[1:3])[:160]}
        if b['comp'] not in seen_comp: L['comp_t'] = b['comp_t']; seen_comp.add(b['comp'])
        L['tg'] = {'pages': 'ஆ.வ. (2017) பக். ' + b['pages'], 'lo': b.get('lo', []), 'guide': b.get('guide', []),
                   'concepts': b.get('concepts', ''), 'inputs': b.get('inputs', ''), 'assess': b.get('assess', [])}
        levels.append(L)
    tot = [sum(l['periods'] for l in levels if l['term'] == t + 1) for t in range(len(O['terms']))]
    meta = dict(O['meta']); meta['periods_by_term'] = tot; meta['periods_total'] = sum(tot)
    json.dump({'meta': meta, 'levels': levels}, open(out_f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('levels', len(levels), 'periods by term', tot, 'total', sum(tot))
    for w in warn: print('WARN', w)


if __name__ == '__main__':
    main(*sys.argv[1:])
