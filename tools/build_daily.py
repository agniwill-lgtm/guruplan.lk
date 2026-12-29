#!/usr/bin/env python3
"""GuruPlan – the daily challenge («இன்றைய சவால்»): the same 10 questions for every student of a grade on a given day.

  py build_daily.py --repo ../guruplan.lk        (publish.py calls build() by itself)

Out: data/daily/g08.json  {"g":8,"used":{day:[ids]},"days":{"2026-12-30":[{"q","o":[options],"a":index,"s":subject,"t":topic}, …10]}}
  - questions: multiple choice and ✓/✗ statements of the library's worksheets whose key leaves no doubt (same rules as js/games.js);
    grades 3–6 are filled up with arithmetic made here;
  - 21 days ahead; today and the next two days never change (the server marks against the same file); a question comes back only when all are used;
  - a grade opens when it can fill 10 questions a day for at least 5 days."""
import argparse, datetime, glob, hashlib, json, os, random, re, sys
AHEAD, N = 21, 10
# only subjects every student of the grade takes: no religion, no optional subject, no A/L stream – otherwise it is not a fair race
CORE = ['தமிழ்', 'கணிதம்', 'விஞ்ஞானம்', 'வரலாறு', 'ஆங்கிலம்']
FAIR = {g: (['தமிழ்', 'கணிதம்', 'சுற்றாடல்', 'சுற்றாடல் சார் செயற்பாடுகள்', 'சுற்றாடல் சார்ந்த செயற்பாடுகள்'] if g < 6 else CORE + ['புவியியல்', 'குடியியல் கல்வி', 'சுகாதாரமும் உடற்கல்வியும்', 'தகவல் தொடர்பாடல் தொழினுட்பம்'] if g < 10 else CORE) for g in range(3, 12)}
REF = re.compile(r'படத்|வரிப்பட|அட்டவணை|வரைபில்|மேலே|மேற்குறி|மேலுள்ள|உருவில்|கீழுள்ள (படம்|வரை)|இப்பரிசோதனை')


# questions that make no sense alone («கூற்று 1») or whose key has been found wrong when proofreading
BAD = re.compile(r'^\s*\(?(கூற்று|வாக்கியம்|வினா)\s*[(\d ivx]+\)?\s*$|சுற்றுப்பாதைத் தளத்திற்கு எத்தனை பாகை')
VER = 2   # raise it to throw away the days already written


def flat(s):
    s = re.sub(r'\\text\s*\{([^}]*)\}', r'\1', str(s if s is not None else ''))
    return re.sub(r'[\s$\\{}«»"\'’‘().,:;]', '', s).lower()


def pick(o, a):
    f, x = [flat(i) for i in o], flat(a)
    if len(o) < 2 or len(o) > 6 or not all(f) or len(set(f)) != len(f): return -1
    if x in f: return f.index(x)
    m = re.match(r'^\s*\(?([a-dA-D])\)?(?=[\s).–-]|$)', str(a))
    if m and ord(m.group(1).lower()) - 97 < len(o) and len(x) < 3: return ord(m.group(1).lower()) - 97
    hit = [i for i, s in enumerate(f) if len(s) > 2 and x.startswith(s)]
    if len(hit) > 1: hit = [j for j in hit if not any(k != j and f[j] and f[k].startswith(f[j]) for k in hit)]
    return hit[0] if len(hit) == 1 else -1


def marks(a, n):
    m = re.findall(r'[✓✔✗✘×]|சரி|பிழை', str(a))
    return [c in ('✓', '✔', 'சரி') for c in m] if n and len(m) == n else None


def harvest(d, subject):
    out = []
    for L in d.get('lessons') or []:
        t = L.get('topic_short') or L.get('topic') or ''
        for w in L.get('att') or []:
            if w.get('type') != 'ws' or not isinstance(w.get('key'), list): continue
            K, dup, n = {}, False, 0
            for k in w['key']:
                if not isinstance(k, list) or len(k) < 2: continue
                m = re.match(r'\d+', str(k[0]).strip())
                if not m: continue
                i = int(m.group(0)); dup |= i in K; K[i] = str(k[1])
            if dup: continue
            for p in w.get('parts') or []:
                for q in p.get('qs') or []:
                    n += 1; a = K.get(n)
                    if not a or q.get('fig') or q.get('img') or REF.search(q.get('q') or ''): continue
                    if q.get('kind') == 'mcq':
                        o = [str(x) for x in q.get('opts') or []]; i = pick(o, a)
                        if i >= 0: out.append({'q': q['q'], 'o': o, 'a': i, 's': subject, 't': t})
                    elif q.get('kind') == 'tf':
                        it = q.get('items') or []; v = marks(a, len(it))
                        if v: out += [{'q': str(s), 'o': ['✓ சரி', '✗ பிழை'], 'a': 0 if v[j] else 1, 's': subject, 't': t} for j, s in enumerate(it) if not REF.search(str(s))]
    return out


def sane(q): return not BAD.search(q['q']) and len(flat(q['q'])) >= 8


def qid(q): return hashlib.md5((q['s'] + flat(q['q']) + '|'.join(q['o'])).encode()).hexdigest()[:10]


def sums(g, day, k):   # arithmetic for grades 3–6, the same for everybody that day
    R, out, seen = random.Random('%s-%s' % (g, day)), [], set()
    while len(out) < k:
        t = R.randint(1, 4)
        if g == 3: a, b = (R.randint(11, 89), R.randint(5, 60)) if t < 3 else (R.randint(2, 5), R.randint(2, 10))
        elif g == 4: a, b = (R.randint(120, 890), R.randint(15, 400)) if t < 3 else (R.randint(2, 10), R.randint(3, 10))
        else: a, b = (R.randint(1200, 8900), R.randint(150, 4000)) if t < 3 else (R.randint(6, 12 if g == 5 else 25), R.randint(6, 12))
        if t == 1: e, v = '%d + %d' % (a, b), a + b
        elif t == 2: a, b = max(a, b), min(a, b); e, v = '%d − %d' % (a, b), a - b
        elif t == 3: e, v = '%d × %d' % (a, b), a * b
        else: e, v = '%d ÷ %d' % (a * b, b), a
        if e in seen: continue
        seen.add(e); o = {v}
        while len(o) < 4:
            x = v + R.choice([-10, -2, -1, 1, 2, 10, -100 if v > 200 else -3, 100 if v > 200 else 3])
            if x >= 0: o.add(x)
        o = sorted(o); out.append({'q': e + ' = ?', 'o': [str(x) for x in o], 'a': o.index(v), 's': 'கணிதம்', 't': 'கணிப்பு'})
    return out


def choose(bank, used, day, g):
    R = random.Random('%s|%s' % (g, day)); left = [q for q in bank if qid(q) not in used]
    if len(left) < N: used.clear(); left = list(bank)
    R.shuffle(left); out, cnt, tf, seen = [], {}, 0, set()
    for lim in (4, 6, N):           # at most 4 ✓/✗ questions if there are enough others
        while len(out) < N:
            C = [q for q in left if q not in out and flat(q['q']) not in seen and (len(q['o']) > 2 or tf < lim)]
            if not C: break
            q = min(C, key=lambda x: cnt.get(x['s'], 0)); out.append(q); seen.add(flat(q['q'])); cnt[q['s']] = cnt.get(q['s'], 0) + 1; tf += len(q['o']) == 2
    for q in out: used.append(qid(q))
    R.shuffle(out); return out


def build(repo, today=None):
    lib = json.load(open(os.path.join(repo, 'data', 'library.json'), encoding='utf-8')); B = {}
    for x in lib.get('lessons', []):
        if x.get('variant') or not x.get('grade'): continue
        g = int(x['grade'])
        if x['subject'] not in FAIR.get(g, []): continue
        try: d = json.load(open(os.path.join(repo, x['file']), encoding='utf-8'))
        except Exception: continue
        L = B.setdefault(g, {})
        for q in harvest(d, x['subject']):
            if sane(q): L.setdefault(qid(q), q)
    now = today or datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=5, minutes=30))).date(); out = os.path.join(repo, 'data', 'daily'); os.makedirs(out, exist_ok=True); opened = []
    for g in range(3, 12):
        bank = list(B.get(g, {}).values()); arith = 3 <= g <= 6
        if len(bank) < N * 5 and not arith: continue
        f = os.path.join(out, 'g%02d.json' % g)
        try: old = json.load(open(f, encoding='utf-8'))
        except Exception: old = {}
        if old.get('v') != VER: old = {}
        keep = str(now + datetime.timedelta(days=2))      # up to the day after tomorrow is fixed; later days are chosen afresh, so new lessons join in
        days = {k: v for k, v in (old.get('days') or {}).items() if str(now - datetime.timedelta(days=2)) <= k <= keep}
        hist = {k: v for k, v in (old.get('used') or {}).items() if str(now - datetime.timedelta(days=150)) <= k <= keep} if isinstance(old.get('used'), dict) else {}
        used = [i for k in sorted(hist) for i in hist[k]]
        while len(set(used)) + N > len(bank) and used: used = used[len(used) // 2 + 1:]   # every question has been seen: the oldest may return
        for i in range(AHEAD):
            d = str(now + datetime.timedelta(days=i))
            if d in days: continue
            if len(bank) >= N * 5: days[d] = choose(bank, used, d, g); hist[d] = [qid(q) for q in days[d]]
            else:
                R = random.Random('m%s%s' % (g, d)); some = R.sample(bank, min(3, len(bank))) if len(bank) >= 6 else []; days[d] = some + sums(g, d, N - len(some))
        with open(f, 'w', encoding='utf-8', newline='\n') as h: json.dump({'g': g, 'v': VER, 'used': hist, 'days': dict(sorted(days.items()))}, h, ensure_ascii=False, separators=(',', ':'))
        opened.append(g)
    with open(os.path.join(out, 'index.json'), 'w', encoding='utf-8', newline='\n') as h: json.dump({'grades': opened}, h)
    return opened


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8', errors='replace'); ap = argparse.ArgumentParser(); ap.add_argument('--repo', required=True); print('daily:', build(ap.parse_args().repo))
