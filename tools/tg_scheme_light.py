#!/usr/bin/env python3
"""GuruPlan – «light» scheme JSON for TGs whose teaching-order page is an image or whose syllabus layout the other parsers miss.
usage: python3 tools/tg_scheme_light.py TG.txt ORDER.json OUT.json
ORDER.json = same format as tg_scheme.py (meta, order rows, terms = rows per term, periods per row); a row may also carry
titles: {"3.1": "…"} to give a level title by hand.
Per level: lvl_t = the «X.Y …வார்.» sentence found in the syllabus pages, tg = {pages, raw} = the syllabus text from that level
up to the next level (cut at 2500 chars) – enough for the teacher's dropdown and as a TG excerpt for the AI.
Rows that hold several levels («1.7 / 1.8») have their periods split evenly (remainder to the first level), as tg_scheme_table.py does.
"""
import json, re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from tg_scheme import clean  # noqa: E402

PAGE = re.compile(r'^===== பக்கம் / Page (\d+) =====$')
CODE = re.compile(r'^\s*(\d{1,2}\.\d{1,2})\s*[:.\-–]?\s*(.*)$')


def main(tg, order, out):
    lines = open(tg, encoding='utf-8').read().split('\n')
    od = json.load(open(order, encoding='utf-8'))
    want = [c for row in od['order'] for c in (row if isinstance(row, list) else [row])]
    titles = dict(od.get('titles') or {})
    # syllabus area = from the first page that has «கற்றல் பேறுகள்» / «பாடத்திட்டம்» after the contents pages
    page, starts = 0, {}
    pages = []
    for i, l in enumerate(lines):
        m = PAGE.match(l.strip())
        if m: page = int(m.group(1))
        pages.append(page)
    first = next((i for i, l in enumerate(lines) if 'கற்றல் பேறுகள்' in l or 'கற்றற் பேறுகள்' in l), 0)
    order_at = [i for i, l in enumerate(lines) if re.search(r'கற்பித்தல்\s*(தொடர்)?ஒழுங்கு', l)]
    if order_at: first = max(first, next((i for i in range(order_at[-1] + 1, len(lines)) if PAGE.match(lines[i].strip())), first))
    for i in range(first, len(lines)):
        m = CODE.match(lines[i])
        if not m or m.group(1) not in want or m.group(1) in starts: continue
        if not re.search('[஀-௿]', m.group(2) + ' ' + (lines[i + 1] if i + 1 < len(lines) else '')): continue
        starts[m.group(1)] = i
    seq = sorted(starts.items(), key=lambda x: x[1])
    nxt = {c: (seq[k + 1][1] if k + 1 < len(seq) else min(len(lines), i + 120)) for k, (c, i) in enumerate(seq)}
    levels, miss = [], []
    rows = od['order']; per = od['periods']; terms = od['terms']
    ti, left = 0, terms[0]
    for r, row in enumerate(rows):
        codes = row if isinstance(row, list) else [row]
        p = int(per[r]); base, extra = divmod(p, len(codes))
        for j, c in enumerate(codes):
            lt, tgd = titles.get(c, ''), {}
            if c in starts:
                i = starts[c]
                if not lt:
                    buf = CODE.match(lines[i]).group(2)
                    k = i + 1
                    while not re.search(r'(ார்|வர்|ப்பர்|பார்)\.?\s*$', buf) and k < len(lines) and k < i + 8 and not CODE.match(lines[k]):
                        buf += ' ' + lines[k].strip(); k += 1
                    lt = clean(buf)
                    m2 = re.search(r'^(.*?(?:ார்|வர்|ப்பர்)\.?)(?:\s|$)', lt)
                    lt = re.sub(r'\s+\d{1,2}$', '', (m2.group(1) if m2 else lt)).strip()
                raw = clean(' '.join(x.strip() for x in lines[i:nxt[c]] if x.strip() and not PAGE.match(x.strip())))[:2500]
                tgd = {'pages': 'பக். %d' % pages[i], 'raw': raw}
            else:
                miss.append(c)
            levels.append({'comp': c.split('.')[0] + '.0', 'lvl': c, 'lvl_t': lt, 'unit': '', 'periods': base + (extra if j == 0 else 0),
                           'term': ti + 1, 'assess': '', 'tg': tgd} if tgd else
                          {'comp': c.split('.')[0] + '.0', 'lvl': c, 'lvl_t': lt, 'unit': '', 'periods': base + (extra if j == 0 else 0), 'term': ti + 1, 'assess': ''})
        left -= 1
        if left == 0 and ti + 1 < len(terms): ti += 1; left = terms[ti]
    bt = [sum(l['periods'] for l in levels if l['term'] == t) for t in (1, 2, 3)]
    meta = dict(od['meta']); meta['periods_by_term'] = bt; meta['periods_total'] = sum(bt)
    json.dump({'meta': meta, 'levels': levels}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('levels', len(levels), 'periods by term', bt, 'total', sum(bt), '· missing:', miss, '· no title:', [l['lvl'] for l in levels if not l['lvl_t']])


if __name__ == '__main__':
    main(*sys.argv[1:4])
