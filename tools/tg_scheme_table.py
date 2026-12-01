#!/usr/bin/env python3
"""GuruPlan – scheme JSON from a Tamil TG whose syllabus is a table: தேர்ச்சி | தேர்ச்சி மட்டம் | பாட உள்ளடக்கம் | கற்றற் பேறுகள் | பாடவேளைகள்
(e.g. Grade 9 Science TG 2018). The teaching order + term split come from ORDER.json (same file format as tg_scheme.py).

usage: python3 tools/tg_scheme_table.py TG.txt ORDER.json OUT.json
per level: lvl_t (TG text), periods (order table checked against the row), tg = {pages, lo[], concepts (content column)}.
"""
import json, re, sys
sys.path.insert(0, __import__('os').path.dirname(__file__))
from tg_scheme import clean, join, build_vocab  # noqa: E402

PAGE = re.compile(r'^===== பக்கம் / Page (\d+) =====$')
CODE = re.compile(r'^([1-9]\.\d{1,2})$')
LEAD = re.compile(r'இப்பாட\s*அல|மாணவர்க')


TA = re.compile(r'[\u0B80-\u0BFF]{3,}')


def good(l):
    l = l.strip()
    if len(l) < 2 or re.search(r'(சூ){3,}|(.)\2{6,}', l): return ''
    return l if sum(c.isalnum() for c in l) >= len(l) * 0.45 else ''


def parse(path, wanted):
    """lvl_t from the «கற்பித்தல் ஒழுங்கு» list (code line, then its text); TG excerpt = the 2 PDF pages that best match the level."""
    raw = open(path, encoding='utf-8').read().split('\n')
    pages, cur, pg = {}, [], 0
    for l in raw:
        m = PAGE.match(l.strip())
        if m:
            if cur: pages[pg] = cur
            pg, cur = int(m.group(1)), []; continue
        g = good(l)
        if g: cur.append(g)
    if cur: pages[pg] = cur
    lines = [g for p in sorted(pages) for g in pages[p]]
    o = next((i for i, x in enumerate(lines) if x.startswith('கற்பித்தல் ஒழுங்கு') and any(CODE.match(y) for y in lines[i:i + 80])), 0)
    skip = {p for p in pages if any(x.startswith('கற்பித்தல் ஒழுங்கு') for x in pages[p])}
    lvl_t = {}
    i = o
    while i < min(len(lines), o + 400):
        if CODE.match(lines[i]) and lines[i] in wanted and lines[i] not in lvl_t:
            txt, j = [], i + 1
            while j < len(lines) and not CODE.match(lines[j]) and not re.fullmatch(r'\d{1,2}|[1-9]\.0', lines[j]) and len(txt) < 4:
                txt.append(lines[j]); j += 1
                if txt[-1].endswith('.'): break
            lvl_t[lines[i]] = clean(join(txt)); i = j; continue
        i += 1
    out = {}
    for c in wanted:
        words = [w[:5] for w in TA.findall(lvl_t.get(c, ''))]
        def score(p):
            t = '\n'.join(pages[p]); s = 0
            if re.search(r'(^|\n)' + re.escape(c) + r'(\n|$)', t): s += 20
            s += sum(min(t.count(w), 3) for w in words)
            return s
        cand = sorted((p for p in pages if p not in skip and p > 3), key=score, reverse=True)[:2]
        cand = sorted(cand)
        rawtxt = '\n'.join('\n'.join(pages[p]) for p in cand)
        out[c] = {'comp': c.split('.')[0] + '.0', 'lvl_t': lvl_t.get(c, ''), 'pages': 'ஆ.வ. (PDF) பக். ' + ', '.join(map(str, cand)), 'raw': rawtxt[:6000]}
    return out


def main(tg, order_f, out_f):
    O = json.load(open(order_f, encoding='utf-8'))
    build_vocab(tg)
    wanted = {c for row in O['order'] for c in row}
    blocks = parse(tg, wanted)
    row_term = [t + 1 for t, n in enumerate(O['terms']) for _ in range(n)]
    per_row = O.get('periods') or []
    levels, last_comp = [], None
    for r, (row, term) in enumerate(zip(O['order'], row_term)):
        for c in row:
            b = blocks.get(c, {})
            per = per_row[r] if r < len(per_row) else b.get('periods', 0)
            l = {'comp': b.get('comp', c.split('.')[0] + '.0'), 'lvl': c, 'lvl_t': b.get('lvl_t', ''), 'unit': O.get('units', {}).get(c, ''), 'periods': per if len(row) == 1 else per // len(row), 'term': term,
                 'assess': '', 'tg': {'pages': b.get('pages', ''), 'raw': b.get('raw', '')}}
            if b.get('comp_t') and b.get('comp') != last_comp: l['comp_t'] = b['comp_t']; last_comp = b.get('comp')
            levels.append(l)
    tot = [sum(l['periods'] for l in levels if l['term'] == t + 1) for t in range(len(O['terms']))]
    meta = dict(O['meta']); meta['periods_by_term'] = tot; meta['periods_total'] = sum(tot)
    json.dump({'meta': meta, 'levels': levels}, open(out_f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('levels', len(levels), 'periods by term', tot, 'total', sum(tot), '· missing:', [c for row in O['order'] for c in row if c not in blocks])


if __name__ == '__main__':
    main(*sys.argv[1:])
