# -*- coding: utf-8 -*-
"""Mends the lessons after every copy (publish.py calls  mend(repo)):
1. spelling faults the AI makes again and again (wrong joining consonant, doubled vowel signs), in every lesson;
2. tools/lesson_fixes.json – faults found when proofreading:
   {f,a,b}            replace a sentence in the file
   {f,n,a,b}          replace inside lesson n only
   {f,n,q,is,set,key} question q of the worksheet of lesson n, only while it still begins with «is»
"""
import os, re, json, glob

LOAN = re.compile(r'(மெற்றிக்|சென்ரிகியுப்|அசற்றிக்|பிரெட்றிக்|ஸ்டிக்|டிக்|னிக்|லிக்)')
JOIN = re.compile(r'(?<![\u0b80-\u0bff])([\u0b80-\u0bff]+(?:ை|ு|ாக|என|ாடி|மாற்றி)|என|பற்றி|வட்ட|குழு)([கசதப])் ([\u0b85-\u0bb9])')
SIGNS = [(re.compile(a), b) for a, b in [
    (r'([கசதப])்ா', r'\1் \1ா'), (r'்{2,}', '்'), (r'([ஙஞ])ு்', r'\1்'), (r'ணு்', 'ண்'), (r'ிீ', 'ீ'), (r'ாா', 'ா'), (r'ொா', 'ொ'), (r'(?<=[டத])ு்', 'ு'), (r'ளைிடு', 'ளை இடு'), (r'(?<=[.\s]) ்$', ''), (r'க்குாட்டி', 'க்குக்காட்டி'), (r'வழிாட்டு', 'வழிகாட்டு'), (r'அக்கறைாட்டு', 'அக்கறை காட்டு')]]


def _join(m):
    w, c, n = m.group(1), m.group(2), m.group(3)
    if n == c or LOAN.search(w + c + '்'): return m.group(0)
    return w + (n + '்' if n in 'கசதப' else '') + ' ' + n


def text(s):
    if not re.search(r'[\u0b80-\u0bff]', s): return s
    for r, b in SIGNS: s = r.sub(b, s)
    s = re.sub(r'\*\*([^*\n]{1,40})\*\*', r'<u>\1</u>', s)
    return JOIN.sub(_join, s)


def walk(o, f):
    if isinstance(o, str): return f(o)
    if isinstance(o, list): return [walk(v, f) for v in o]
    if isinstance(o, dict): return {k: (v if k in ('id', 'type', 'template', 'kind', 'svg') else walk(v, f)) for k, v in o.items()}
    return o


def shape(L):
    """a table question must carry head / rows itself"""
    for a in L.get('att') or []:
        for p in (a.get('parts') or []) if isinstance(a, dict) else []:
            for q in p.get('qs') or []:
                t = q.get('table') if isinstance(q, dict) else None
                if isinstance(t, dict) and not q.get('head'): q['head'], q['rows'] = t.get('head') or [], t.get('rows') or []; q.pop('table')
    return L


def _question(L, x):
    ws = next((a for a in L.get('att') or [] if isinstance(a, dict) and a.get('type') == 'ws'), None)
    if not ws: return False
    qs = [q for p in ws.get('parts') or [] for q in p.get('qs') or []]
    i = x['q'] - 1
    if i >= len(qs) or not qs[i].get('q', '').startswith(x['is']): return False
    for k, v in (x.get('set') or {}).items():
        if v is None: qs[i].pop(k, None)
        else: qs[i][k] = v
    if 'key' in x and i < len(ws.get('key') or []): ws['key'][i][-1] = x['key']
    return True


def mend(repo, say=print):
    base = os.path.join(repo, 'data', 'lessons'); by = {}; n = 0; done = 0; miss = []
    try: fixes = json.load(open(os.path.join(repo, 'tools', 'lesson_fixes.json'), encoding='utf-8'))
    except Exception: fixes = []
    for x in fixes: by.setdefault(x['f'].replace('.json', ''), []).append(x)
    for f in sorted(glob.glob(os.path.join(base, '*', '*.json'))):
        rel = os.path.relpath(f, base).replace(os.sep, '/')[:-5]
        try:
            raw = open(f, encoding='utf-8').read(); D = json.loads(raw)
        except Exception: continue
        if not isinstance(D, dict) or not isinstance(D.get('lessons'), list): continue
        out = [shape(walk(L, text)) for L in D['lessons']]
        for x in by.get(rel, []):
            ok = False
            for i, L in enumerate(out):
                if x.get('n') not in (None, L.get('n')): continue
                if 'q' in x: ok = _question(L, x) or ok
                else:
                    hit = []
                    def rp(s, x=x, hit=hit):
                        if x['a'] in s: hit.append(1); return s.replace(x['a'], x['b'])
                        return s
                    out[i] = walk(L, rp); ok = ok or bool(hit)
            if ok: done += 1
            else: miss.append('%s#%s' % (rel, x.get('n', '')))
        if out != D['lessons']:
            D['lessons'] = out; n += 1
            open(f, 'w', encoding='utf-8', newline='\n').write(json.dumps(D, ensure_ascii=False, indent=1))
    say('mended: %d files, %d of %d proofreading fixes' % (n, done, len(fixes)))
    return n, done, miss


if __name__ == '__main__':
    import sys
    print(mend(sys.argv[1] if len(sys.argv) > 1 else '.')[2])
