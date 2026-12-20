#!/usr/bin/env python3
"""GuruPlan – Grade 1 (2026/27 reform) TGs → «primary» schemes.

Primary grades have no 40-minute periods: the TG gives hours per topic and activities (செயற்பாடு) with steps, and every
activity is assessed against criteria (கணிப்பீட்டு நியதி x.y.z) as «பாண்டித்தியம் அடைந்துள்ளார் / தொலைவில் உள்ளார்».
Each NIE TG is laid out differently, so each subject has its own unit finder; all write one format:

  {meta:{format:'primary', subject, grade:'01', year, medium, source, minutes_by_term, weekly_min},
   units:[{term, code, title, lo, minutes, pages, acts:[{code,t,p}], standards:[{id,t}], criteria:[{id,t}], tg:{raw}}]}

Input = reading-order text with page marks («<<<PAGE n>>>»), made from the PDF with pdftotext (no -layout) and the
downloader's Bamini → Unicode converter:   py tg_primary.py <subject> <text.txt> <out.json>
subjects: tam (தமிழ்), mat (கணிதம் – தவணை 1 TG), isl (இஸ்லாம்), era / aes / eng / sin (one «ERA» TG holds all four).
Python 3.8+, standard library only.
"""
import json, re, sys

WEEKS = 13                      # teaching weeks a term (2027: 14 calendar weeks, minus sports meet / tests)
WEEKLY = {'tam': 300, 'mat': 190, 'era': 275, 'isl': 75, 'aes': 50, 'eng': 50, 'sin': 30}   # ED/09/12/06/14 (28.10.2026)
NAMES = {'tam': 'தமிழ் (தாய்மொழி)', 'mat': 'கணிதம்', 'era': 'அடிப்படை விஞ்ஞானமும் சுற்றாடல் சார்ந்த செயற்பாடுகளும்',
         'isl': 'இஸ்லாம் (சமயமும் ஒழுகலாறும்)', 'aes': 'அழகியல்', 'eng': 'செயற்பாடு சார்ந்த வாய்மொழி ஆங்கிலம்',
         'sin': 'இரண்டாம் தேசிய மொழி – சிங்களம்'}
SOURCES = {'tam': 'தாய்மொழி – தமிழ் ஆ.வ. தரம் 1 (NIE 2026)', 'mat': 'கணிதம் ஆ.வ. தரம் 1 – முதலாம் தவணை (NIE 2026)',
           'isl': 'இஸ்லாம் ஆ.வ. தரம் 1 (NIE)', 'era': 'ஆ.வி.சு.சா.செ. / அழகியல் / ஆங்கிலம் / சிங்களம் ஆ.வ. தரம் 1 (NIE 05.06.2026)'}
SOURCES.update({k: SOURCES['era'] for k in ('aes', 'eng', 'sin')})


def pages_of(txt):
    parts = re.split(r'<<<PAGE (\d+)>>>', txt)
    return {int(parts[i]): parts[i + 1] for i in range(1, len(parts), 2)}


def tidy(s):
    s = s.replace('\x0c', ' ').replace('ப+', 'பூ').replace('ு+', 'ூ').replace('¡', '')
    s = re.sub(r'(?<=[\u0B80-\u0BFF])H', 'ர்', s)
    s = re.sub(r'[ \t]+', ' ', s)
    return re.sub(r'\n\s*\n+', '\n', s).strip()


def span(pg, a, b):
    return tidy('\n'.join('[பக். %d]\n%s' % (p, pg.get(p, '')) for p in range(a, b + 1)))


CRIT = re.compile(r'(?<![\d.])(\d{1,2})\s*[.\']\s*(\d{1,2})\s*[.\']\s*(\d{1,2})(?![\d.])\s*([^\d\n]{0,90})')
STD = re.compile(r'(?<![\d.])(\d{1,2})\s*\.\s*(\d{1,2})(?![\d.])\s+((?:(?!\d{1,2}\s*\.\s*\d)[^\n]){0,40}(?:\n(?:(?!\d{1,2}\s*\.\s*\d)[^\n]){0,40}){0,8}?(?:வார்|வர்|ார்|வர்கள்)\s*\.)')


def flat(s): return re.sub(r'\s+', ' ', s).strip(' .:|•●')


def standards(raw):
    out, seen = [], set()
    for m in STD.finditer(raw):
        i = '%s.%s' % (int(m.group(1)), int(m.group(2)))
        t = flat(m.group(3))
        if i in seen or len(t) < 8: continue
        seen.add(i); out.append({'id': i, 't': t})
    return out


def criteria(raw):
    out, seen = [], set()
    for m in CRIT.finditer(raw):
        i = '%s.%s.%s' % (int(m.group(1)), int(m.group(2)), int(m.group(3)))
        if i in seen: continue
        t = flat(m.group(4))
        t = re.split(r'\s(?:பாண்டித்திய|செயலாற்றுகை|கணிப்பீட்டு)', t)[0][:70]
        seen.add(i); out.append({'id': i, 't': t})
    return sorted(out, key=lambda c: [int(x) for x in c['id'].split('.')])


def activities(raw, num=None):
    out, seen = [], set()
    pat = r'செயற்பாடு(?:கள்)?\s*[-–:]?\s*((?:\d{1,2}\s*\.\s*\d{1,2}|\d{1,2})(?:\s*[,இ]\s*\d{1,2}(?:\s*\.\s*\d{1,2})?)*)\s*[(:\-–]?\s*\n?\s*([^\n]{0,80})'
    cur = 0
    for line in raw.split('\n'):
        m = re.match(r'\[பக். (\d+)\]', line)
        if m: cur = int(m.group(1))
    for m in re.finditer(pat, raw):
        code = re.sub(r'\s+', '', m.group(1)).replace('இ', ',')
        t = flat(m.group(2))
        if re.match(r'^(ஐ|ஐச்|இனை|இனைச்|இற்காக|இற்கு|இல்\s|இல்$|ஆகிய|மற்றும்|களை|களில்|களுக்கு)', t) or code in seen: continue
        if re.match(r'^(படிமுறை|காலம்|கற்றல் வளங்கள்|■|பின்வரும்)', t) or len(t) < 6: t = ''   # a heading with no title line
        if num is not None and not code.split('.')[0].split(',')[0] == str(num): continue
        p = re.findall(r'\[பக். (\d+)\]', raw[:m.start()])
        seen.add(code); out.append({'code': code, 't': t[:80], 'p': int(p[-1]) if p else None})
    return out


def hours_in(raw):
    """«காலம் : 8 மணித்தியாலங்கள்» / «2 மணித்தியாலம் 30 நிமிடங்கள்» / «ஒரு மணித்தியாலம்» → minutes (largest)."""
    best = 0
    for m in re.finditer(r'காலம்\s*:\s*(ஒரு|\d+)\s*மணித்தியால[^\n]{0,20}?(?:(\d+)\s*நிமிட)?', raw):
        h = 1 if m.group(1) == 'ஒரு' else int(m.group(1))
        best = max(best, h * 60 + int(m.group(2) or 0))
    return best


def unit(pg, term, code, title, a, b, minutes=0, lo='', num=None):
    raw = span(pg, a, b)
    return {'term': term, 'code': code, 'title': title, 'lo': lo, 'minutes': minutes, 'pages': 'PDF பக். %d–%d' % (a, b),
            'acts': activities(raw, num), 'standards': standards(raw), 'criteria': criteria(raw), 'tg': {'raw': raw[:60000]}}


# ---------------- subject unit finders ----------------

def find_tam(pg):
    t2 = min(p for p, x in pg.items() if re.search(r'இரண்டாம்\s*தவணை', x) and len(x.strip()) < 300)
    t3 = min(p for p, x in pg.items() if re.search(r'மூன்றாம்\s*தவணை', x) and len(x.strip()) < 300)
    los = {}
    for p, x in pg.items():
        if 'விதந்துரைக்கப்பட்டுள்ள' in x and 'கற்றற் பேறு' in x:
            for m in re.finditer(r'(?m)^\s*(\d{1,2})\s*\.\s+([^\n]+(?:\n(?!\s*\d{1,2}\s*\.)[^\n]+)*)', x):
                los.setdefault(int(m.group(1)), flat(m.group(2)))
    first = {}
    for p in sorted(pg):
        for m in re.finditer(r'செயற்பாடு(?:கள்)?\s*[-–:]?\s*(\d{1,2})\s*\.\s*\d{1,2}', pg[p]):
            first.setdefault(int(m.group(1)), p)
    order = sorted(first.items(), key=lambda kv: kv[1])
    units, last = [], max(pg)
    for i, (n, a) in enumerate(order):
        b = (order[i + 1][1] - 1) if i + 1 < len(order) else last
        a0 = a
        while a0 > a - 3 and not re.search(r'கற்றற்\s*பேறு', pg.get(a0, '')): a0 -= 1   # the outcome table sits just before
        if not re.search(r'கற்றற்\s*பேறு', pg.get(a0, '')): a0 = a
        term = 1 if a < t2 else 2 if a < t3 else 3
        u = unit(pg, term, str(n), '', a0, b, num=n)
        acts = u['acts']
        u['title'] = acts[0]['t'] if acts else 'கற்றற்பேறு %d' % n
        u['lo'] = los.get(n, '')
        u['minutes'] = hours_in(u['tg']['raw']) or 60 * max(1, len(acts))
        units.append(u)
    return units


def find_mat(pg):
    order = []   # the term-1 order table: «n  title  hh(mm  p1 - p2»
    for p, x in pg.items():
        if 'ஒழுங்குமுறை' in x and 'காலம்' in x:
            hrs = re.findall(r'(\d{2})\s*\(\s*(\d{2})', x)
            rng = re.findall(r'(\d{1,3})\s*-\s*(\d{1,3})', x)
            names = ['முன் கணித எண்ணக்கருக்கள் – தெரிவு செய்தல்', 'முன் கணித எண்ணக்கருக்கள் – ஒப்பிடுதல்',
                     'முன் கணித எண்ணக்கருக்கள் – ஒன்றுக்கு ஒன்று ஒப்புமை', 'முன் கணித எண்ணக்கருக்கள் – அயல்',
                     'முன் கணித எண்ணக்கருக்கள் – வரிசைப்படுத்தல்', 'கோலங்கள் அமைத்தல்',
                     '10 வரையில் பொருள்கள் எண்ணுதலும் உருவங்கள் எண்ணுதலும்', '1 தொடக்கம் 5 வரையில் எண்களை இனங்காணல்']
            if len(hrs) >= 8 and len(rng) >= 8:
                order = [(names[i], int(hrs[i][0]) * 60 + int(hrs[i][1]), int(rng[i][0]), int(rng[i][1])) for i in range(8)]
                break
    off = None   # PDF page − printed page: the page that starts topic 1 shows printed «1»
    for p in sorted(pg):
        if re.search(r'தெரிவு\s*செய்தல்', pg[p]) and re.search(r'இந்த\s*எண்ணக்கருவின்', pg[p]): off = p - 1; break
    off = off if off is not None else 13
    return [unit(pg, 1, str(i + 1), t, a + off, b + off, minutes=m) for i, (t, m, a, b) in enumerate(order)]


def find_isl(pg):
    terms = sorted(p for p, x in pg.items() if re.search(r'பாட\s*உள்ளடக்கம்\s*[-–]\s*(முதலாம்|இரண்டாம்|மூன்றாம்)\s*தவணை', x))
    titles = {}
    for ti, p in enumerate(terms):
        for m in re.finditer(r'(?m)^\s*(\d)\s*\.\s*([^\n]+)', pg[p]): titles[(ti + 1, int(m.group(1)))] = flat(m.group(2))
    starts = []
    for p in sorted(pg):
        m = re.search(r'பாடம்\s*0?(\d)\s*[-–]', pg[p])
        if m and p > (terms[0] if terms else 0): starts.append((p, int(m.group(1))))
    units, last = [], max(pg)
    for i, (a, n) in enumerate(starts):
        b = (starts[i + 1][0] - 1) if i + 1 < len(starts) else last
        term = sum(1 for tp in terms if tp <= a) or 1
        units.append(unit(pg, term, '%d.%d' % (term, n), titles.get((term, n), 'பாடம் %d' % n), a, b))
    per = {}
    for u in units: per[u['term']] = per.get(u['term'], 0) + 1
    for u in units: u['minutes'] = round(WEEKLY['isl'] * WEEKS / per[u['term']] / 5) * 5
    return units


ERA_THEMES = None


def era_sections(pg):
    """the ERA TG contents page: per term ERA, அழகியல், ஆங்கிலம், சிங்களம் with printed page ranges."""
    offs = None
    for p in sorted(pg):
        if re.search(r'கருப்பொருள்\s*[-–]\s*1\s*\n', pg[p]): offs = p; break
    toc = next(x for p, x in sorted(pg.items()) if 'பொருளடக்கம்' in x and 'அழகியல்' in x)
    rng = [(int(a), int(b)) for a, b in re.findall(r'(\d{1,3})\s*-\s*(\d{1,3})', toc)]
    # ERA term 1 starts at printed 2; theme 1 page (offs) is printed «11» → offset found from the theme page number footer
    foot = re.findall(r'\n\s*(\d{1,3})\s*$', pg[offs + 1]) if offs else []
    off = (offs + 1 - int(foot[-1])) if foot else 10
    keys = ['era', 'aes', 'eng', 'sin'] * 3
    return {(keys[i], i // 4 + 1): (a + off, b + off) for i, (a, b) in enumerate(rng[:12])}


def find_era(pg, which):
    sec = era_sections(pg)
    if which != 'era':
        units = []
        for t in (1, 2, 3):
            a, b = sec[(which, t)]
            u = unit(pg, t, '%d' % t, '%s – %s தவணை' % (NAMES[which], ['முதலாம்', 'இரண்டாம்', 'மூன்றாம்'][t - 1]), a, b,
                     minutes=WEEKLY[which] * WEEKS)
            units.append(u)
        return units
    th = []
    for p in sorted(pg):
        m = re.search(r'கருப்பொருள்\s*[-–]\s*(\d{1,2})\s*\n+\s*([^\n]+)', pg[p])
        if m: th.append((p, int(m.group(1)), flat(m.group(2))))
    fix = {2: 'எமது வீடு', 5: 'எமது நல்வாழ்வு'}
    units = []
    for i, (a, n, t) in enumerate(th):
        term = (n - 1) // 4 + 1
        end = sec[('era', term)][1]
        b = min(end, th[i + 1][0] - 1) if i + 1 < len(th) else end
        units.append(unit(pg, term, str(n), fix.get(n, t), a, b, minutes=round(WEEKLY['era'] * WEEKS / 4 / 5) * 5))
    return units


def main():
    if len(sys.argv) < 4: sys.exit(__doc__)
    sub, src, out = sys.argv[1], sys.argv[2], sys.argv[3]
    pg = pages_of(open(src, encoding='utf-8').read())
    units = {'tam': find_tam, 'mat': find_mat, 'isl': find_isl}.get(sub, lambda p: find_era(p, sub))(pg)
    mbt = [sum(u['minutes'] for u in units if u['term'] == t) for t in (1, 2, 3)]
    sch = {'meta': {'format': 'primary', 'subject': NAMES[sub], 'grade': '01', 'year': '2027', 'medium': 'தமிழ்',
                    'source': SOURCES[sub], 'weekly_min': WEEKLY[sub], 'minutes_by_term': mbt,
                    'status': 'NIE 2026 சீர்திருத்த ஆ.வ. இலிருந்து; அலகு = ' + ('கற்றற்பேறு' if sub == 'tam' else 'தலைப்பு' if sub == 'mat' else 'பாடம்' if sub == 'isl' else 'கருப்பொருள்' if sub == 'era' else 'தவணைப் பகுதி'),
                    'assess': ['பாண்டித்தியம் அடைந்துள்ளார்', 'பாண்டித்தியத்திற்குத் தொலைவில் உள்ளார்']},
           'units': units}
    raw = {u['code']: u.pop('tg')['raw'] for u in units}   # the TG text loads only when an activity is opened
    sch['meta']['raw'] = re.sub(r'^.*[\\/]', '', out).replace('.json', '.raw.json')
    with open(out, 'w', encoding='utf-8', newline='\n') as f: json.dump(sch, f, ensure_ascii=False, indent=1); f.write('\n')
    with open(out.replace('.json', '.raw.json'), 'w', encoding='utf-8', newline='\n') as f: json.dump(raw, f, ensure_ascii=False); f.write('\n')
    print('%s: %d அலகுகள் · நிமி %s · செயற்பாடுகள் %d · நியதிகள் %d' % (sub, len(units), mbt, sum(len(u['acts']) for u in units),
                                                                    sum(len(u['criteria']) for u in units)))


if __name__ == '__main__':
    main()
