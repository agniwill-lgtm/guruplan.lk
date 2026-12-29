"""GuruPlan – வினாத்தாள் நிலையம்: links only (no PDF is downloaded or copied) → data/papers.json.

Sources read here, at most once in 3 days, a couple of page loads each:
  · e-thaksalawa (Ministry of Education): the Tamil O/L and A/L paper courses – their contents list names every paper and marking scheme
  · lkedu.lk (Tamil-medium only; robots.txt allows it): the newest page of each grade – term papers, worksheets, notes; older finds are kept
  · e-akaram.edu.lk: the grade 6 (new curriculum) guides and modules, term by term
  · tamilguru.lk: its own list of O/L past-paper pages (WordPress list; robots.txt allows it)
Not read by any script: pastpapers.wiki (its terms allow links to its pages but forbid scraping and bulk download) and
e-kalvi.com (robot check). The app only opens their search page in the teacher's own browser.
Run alone:  py papers_watch.py --repo E:\\...\\guruplan.lk --force
"""
import argparse, datetime, html, json, os, re, sys, time, urllib.request

ETH = 'https://e-thaksalawa.moe.gov.lk/lcms/'
COURSES = [('ol', ETH + 'mod/resource/view.php?id=819'), ('al', ETH + 'mod/resource/view.php?id=47240')]
TG = 'https://tamilguru.lk/wp-json/wp/v2/posts?search=past+papers+tamil+medium&per_page=100&_fields=link,title'
EN = {'Communication': 'தொடர்பாடலும் ஊடகக் கற்கையும்', 'Home Economics': 'மனைப் பொருளியல்', 'Health': 'சுகாதாரமும் உடற்கல்வியும்', 'History': 'வரலாறு', 'Saivaneri': 'சைவநெறி',
      'ICT': 'தகவல் தொடர்பாடல் தொழினுட்பம்', 'Islam': 'இஸ்லாம்', 'Tamil Language': 'தமிழ்', 'Christianity': 'கிறிஸ்தவம்', 'Catholicism': 'கத்தோலிக்கம்', 'Science': 'விஞ்ஞானம்', 'Maths': 'கணிதம்',
      'Geography': 'புவியியல்', 'Civic': 'குடியியற் கல்வி', 'Business': 'வணிகமும் கணக்கீட்டுக் கல்வியும்', 'Art': 'சித்திரம்'}


def clean(t):
    t = html.unescape(html.unescape(re.sub(r'<[^>]+>', ' ', t or '')))
    return re.sub(r'\s+', ' ', t).strip()


def get(url):
    r = urllib.request.Request(url, headers={'User-Agent': 'GuruPlan-links/1.0 (+https://agniwill-lgtm.github.io/guruplan.lk/)', 'Accept-Language': 'ta'})
    with urllib.request.urlopen(r, timeout=60) as f: return f.read().decode('utf-8', 'replace')


def kind_of(t):
    """q paper · m marking scheme / answers · b both · w worksheet"""
    m = bool(re.search(r'புள்ளி|விடை|marking|answer', t, re.I)); q = bool(re.search(r'வினாத்|வினாப்|பரீட்சை|paper', t, re.I))
    if 'செயற்பத்திர' in t: return 'w'
    return 'b' if m and re.search(r'மற்றும்\s*(-\s*)?புள்ளி|மற்றும் விடை', t) else 'm' if m else 'q'


def year_of(t):
    y = [int(x) for x in re.findall(r'(?<!\d)(20[0-3]\d)(?!\d)', t)]
    return max(y) if y else 0


def course(level, page):
    out, sub, seen = [], '', set()
    for m in re.finditer(r'<a\b[^>]*href="([^"]+)"[^>]*>(.*?)</a>', page, re.S):
        u, t = html.unescape(m.group(1)), clean(m.group(2))
        if re.search(r'/course/section\.php\?id=\d+', u):
            if t: sub = t
            continue
        k = re.search(r'/mod/(resource|folder|url)/view\.php\?id=(\d+)', u)
        if not k or not t or not sub or sub == 'General' or k.group(2) in seen: continue
        t = re.sub(r'\s*(File|Folder|கோப்பு|ගොනුව)$|(?<=\d)File$', '', t).strip(' ◄►')
        if len(t) < 4: continue
        seen.add(k.group(2))
        out.append({'l': level, 's': sub, 't': t, 'y': year_of(t), 'k': kind_of(t), 'u': ETH + 'mod/%s/view.php?id=%s' % (k.group(1), k.group(2)), 'o': 'eth'})
    # the page shown is also in the breadcrumb, under its own subject: harmless, its first place wins
    return out


def tamilguru(js):
    out = []
    for p in json.loads(js):
        t = clean(p['title']['rendered'])
        if not re.search(r'Past Papers', t) or not re.search(r'O/L', t) or 'Sinhala Medium' in t: continue
        s = next((v for k, v in EN.items() if re.search(r'\b' + k, t)), None)
        if s and p['link'].startswith('https://tamilguru.lk/'): out.append({'l': 'ol', 's': s, 't': 'கடந்தகாலப் பரீட்சை வினாத்தாள்கள் – எல்லா ஆண்டுகளும்', 'y': 0, 'k': 'q', 'u': p['link'], 'o': 'tg'})
    return out


LK = 'https://www.lkedu.lk/'
LKG = [(g, LK + 'grade/grade-%d' % g) for g in range(1, 11)] + [(11, LK + 'grade/ol'), (12, LK + 'grade/al')]
LKT = [(r'இலக்கிய நயம்', 'தமிழ் இலக்கிய நயம்'), (r'தமிழ்', 'தமிழ்'), (r'கணித|Maths', 'கணிதம்'), (r'விஞ்ஞான|Science', 'விஞ்ஞானம்'), (r'ஆங்கில|English', 'ஆங்கிலம்'), (r'வரலாறு', 'வரலாறு'), (r'புவியியல்', 'புவியியல்'), (r'குடியியல|குடியியற்', 'குடியியற் கல்வி'), (r'சைவ', 'சைவநெறி'), (r'இஸ்லாம்', 'இஸ்லாம்'),
       (r'கத்தோலி', 'கத்தோலிக்கம்'), (r'கிறிஸ்தவ', 'கிறிஸ்தவம்'), (r'ICT|தகவல்', 'தகவல் தொடர்பாடல் தொழினுட்பம்'), (r'சுகாதார', 'சுகாதாரமும் உடற்கல்வியும்'), (r'சிங்கள', 'சிங்களம்'), (r'சித்திர', 'சித்திரம்'), (r'சங்கீத', 'சங்கீதம்'), (r'நடன', 'நடனம்'), (r'நாடக', 'நாடகமும் அரங்கியலும்'),
       (r'மனைப்', 'மனைப் பொருளியல்'), (r'வணிக', 'வணிகக் கல்வி'), (r'செயன்முறை', 'செயன்முறைத் தொழினுட்பம்'), (r'விவசாய', 'விவசாயம்'), (r'சுற்றாடல்', 'சுற்றாடல்'), (r'அனைத்து|எல்லா', 'எல்லாப் பாடங்களும்')]


def lkedu(g, page):
    """titles look like «📚 தரம் 10 - சைவநெறி | முதலாம் தவணைப் பரீட்சை 2020 – துணுக்காய் கல்வி வலயம்»"""
    out, seen = [], set()
    for m in re.finditer(r'<a\b[^>]*href="(?:https://(?:www\.)?lkedu\.lk)?/(article/[\w%.-]+)"[^>]*>(.*?)</a>', page, re.S):
        u, t = LK + m.group(1), clean(m.group(2)); t = re.sub(r'^[^\w\u0B80-\u0BFF]+', '', t)
        gs = re.match(r'(?:தரம்|Grade)\s*[-–]?\s*(\d+(?:\s*[,&-]\s*\d+)*)', t)
        if len(t) < 8 or u in seen or not gs: continue
        n = [int(x) for x in re.findall(r'\d+', gs.group(1))]
        if not (g in n or len(n) == 2 and n[0] <= g <= n[1] or g == 12 and 13 in n): continue   # sidebars list other grades
        seen.add(u); s = next((v for k, v in LKT if re.search(k, t[gs.end():])), 'ஏனையவை')
        out.append({'l': 'tt', 'g': g, 's': s, 't': t, 'y': year_of(t), 'k': 'b' if 'விடைகளுடன்' in t else 'w' if re.search(r'செயலட்டை|பயிற்சி', t) else kind_of(t), 'u': u, 'o': 'lk'})
    return out


AK = [('guide', 'https://www.e-akaram.edu.lk/p/teachers-guide-grade-06-tamil.html'), ('book', 'https://www.e-akaram.edu.lk/p/grade-06-modules.html')]
AKT = [(r'நீரியல்', 'நீரியல் வளங்கள்'), (r'தென்னை|தெங்கு', 'தென்னைக் கைத்தொழில்'), (r'தேயிலை', 'தேயிலைக் கைத்தொழில்'), (r'மின் இல', 'மின் இலத்திரனியல் தொழினுட்பவியல்'), (r'இரத்தின', 'இரத்தின தங்க நகைக்கலை'), (r'வாழ்க்கை', 'வாழ்க்கைக்கான தொழினுட்பம்'), (r'முயற்சி', 'முயற்சியாண்மையும் நிதியியல் அறிவும்'), (r'நாட்டிய', 'நடனம்'), (r'இரண்டாம் மொழி சிங்', 'சிங்களம்'), (r'இரண்டாம் மொழி தமிழ்', '')]
CAT = {'paper': 'வினாத்தாள்', 'mark': 'விடை / புள்ளித்திட்டம்', 'work': 'செயலட்டை / பயிற்சி', 'note': 'குறிப்பு', 'book': 'பாடநூல் / மொடியூல்', 'guide': 'ஆசிரியர் வழிகாட்டி', 'syl': 'பாடத்திட்டம்'}


def subject_of(t):
    for k, v in AKT + LKT:
        if re.search(k, t, re.I): return v
    return 'ஏனையவை'


def category(t, k=''):
    """what a new find is, from its title: the first rule that fits wins"""
    for c, rx in (('guide', r'ஆசிரியர் (?:வழிகாட்டி|அறிவுரை)|teacher.?s? guide'), ('syl', r'பாடத்திட்ட|syllabus'), ('work', r'செயலட்டை|செயற்பத்திர|பயிற்சித்?\s?(?:தாள்|கள்)|worksheet|மீட்டல்'),
                  ('mark', r'^(?!.*(?:வினாத்|வினாப்|பரீட்சை)).*(?:விடை|புள்ளி)|புள்ளி(?:யிடும்|த்)\s?திட்டம்(?!.*மற்றும்)|marking'), ('note', r'குறிப்பு|கையேடு|வழிகாட்டி|விளக்க|short ?note|\bnotes?\b'),
                  ('book', r'பாடநூல்|மொடியூ|மொடியு|textbook|module'), ('paper', r'வினா|பரீட்சை|கணிப்பீட்டு|paper|test|exam')):
        if re.search(rx, t, re.I) and not (c == 'mark' and re.search(r'மற்றும்\s*(?:-\s*)?(?:புள்ளி|விடை)|விடைகளுடன்', t)): return c
    return {'w': 'work', 'm': 'mark', 'q': 'paper', 'b': 'paper'}.get(k, 'note')


def term_of(t):
    m = re.search(r'(முதலாம்|முதல்|1\s*ஆம்|1st|first)|(இரண்டாம்|2\s*ஆம்|2nd|second)|(மூன்றாம்|3\s*ஆம்|3rd|third)', re.sub(r'இரண்டாம் மொழி', '', t), re.I)
    return (1 if m.group(1) else 2 if m.group(2) else 3) if m and re.search(r'தவணை|term|பருவ', t, re.I) else 0


def akaram(c, page):
    """headings: term (h2), subject (h3), then VIEW → a Drive file"""
    out, tm, sub, seen = [], 1, '', set()
    for m in re.finditer(r'<h2[^>]*>(.*?)</h2>|<h3[^>]*>(.*?)</h3>|href="https?://drive\.google\.com/file/d/(?:https?://drive\.google\.com/file/d/)?([\w-]{20,})', page, re.S | re.I):
        if m.group(1) is not None: tm = term_of(clean(m.group(1))) or tm
        elif m.group(2) is not None:
            t = clean(m.group(2)).strip(' -')
            if t: sub = (sub + ' ' + t).strip() if re.match(r'மொடியு', t) else t
        elif sub and m.group(3) not in seen:
            seen.add(m.group(3)); s = subject_of(sub)
            if s: out.append({'l': 'tt', 'g': 6, 's': s, 't': 'தரம் 6 – %s – %s (தவணை %d, புதிய கலைத்திட்டம்)' % (sub, 'ஆசிரியர் வழிகாட்டி' if c == 'guide' else 'மொடியூல்', tm), 'y': 0, 'k': 'g', 'u': 'https://drive.google.com/file/d/%s/view' % m.group(3), 'o': 'ak', 'c': c, 'tm': tm})
    return out


def tell(repo, today, fresh):
    """app «🔔 புதியவை»: one line a day, sorted by what was found"""
    p = os.path.join(repo, 'data', 'news.json')
    try:
        with open(p, encoding='utf-8') as f: nj = json.load(f)
    except (OSError, ValueError): return
    n = {}
    for x in fresh: n[x['c']] = n.get(x['c'], 0) + 1
    gs = sorted({x['g'] for x in fresh if x.get('g')})
    it = {'id': 'res-' + today, 'd': today, 'i': '📚', 't': '%d புதிய வளங்கள் சேர்க்கப்பட்டன' % len(fresh), 's': ' · '.join('%s %d' % (CAT[c], k) for c, k in sorted(n.items(), key=lambda a: -a[1])) + (' · தரம் ' + ', '.join(map(str, gs)) if gs else ''), 'go': '#/papers/new'}
    nj['items'] = [it] + [x for x in nj.get('items', []) if not str(x.get('id', '')).startswith('res-')]   # only the latest notice stays
    with open(p, 'w', encoding='utf-8', newline='\n') as f: json.dump(nj, f, ensure_ascii=False, indent=1)


def watch(repo, force=False, fetch=get, wait=1.5):
    path = os.path.join(repo, 'data', 'papers.json'); today = datetime.date.today()
    try:
        with open(path, encoding='utf-8') as f: old = json.load(f)
    except (OSError, ValueError): old = {'items': []}
    try: age = (today - datetime.date.fromisoformat(old.get('checked') or '2000-01-01')).days
    except ValueError: age = 99
    if age < 3 and not force: return 'வினாத்தாள் இணைப்புகள்: %d (கடைசியாகப் பார்த்தது %s)' % (len(old['items']), old['checked'])
    had, items, err = {x['u']: x for x in old['items']}, [], []
    parts = [(lambda l=l, u=u: course(l, fetch(u)), 'eth', l) for l, u in COURSES] + [(lambda: tamilguru(fetch(TG)), 'tg', 'ol')]
    for fn, o, l in parts:
        prev = [x for x in old['items'] if x['o'] == o and x['l'] == l]
        try: got = fn()
        except Exception as e: got = []; err.append('%s/%s: %s' % (o, l, str(e)[:80]))
        if len(got) < max(5, len(prev) * 0.6): got = prev   # page changed or site down: keep what we had
        items += got
    items += [x for x in old['items'] if x['o'] not in ('eth', 'tg', 'lk', 'ak')]
    for c, u in AK:
        prev = [x for x in old['items'] if x['o'] == 'ak' and x['c'] == c]
        try: got = akaram(c, fetch(u))
        except Exception as e: got = []; err.append('ak/%s: %s' % (c, str(e)[:60]))
        items += got if len(got) >= max(5, len(prev) * 0.6) else prev
    lk = {(x['u'], x['g']): x for x in old['items'] if x['o'] == 'lk'}
    for g, u in LKG:   # newest page only; what was found before stays
        try:
            time.sleep(wait)
            for x in lkedu(g, fetch(u)): lk[(x['u'], g)] = x
        except Exception as e: err.append('lk/%d: %s' % (g, str(e)[:60]))
    items += lk.values()
    first = not old.get('checked'); new = 0; fresh = []
    for x in items:
        if x['u'] in had: x['d'] = had[x['u']].get('d', '')
        else: x['d'] = '' if first else today.isoformat(); new += 1; fresh.append(x)
        if not x['d']: x.pop('d')
        x['c'] = x.get('c') or category(x['t'], x['k']); x['tm'] = x.get('tm') or term_of(x['t'])
    ok = len(err) < len(parts) + len(LKG) + len(AK)
    if fresh and not first: tell(repo, today.isoformat(), fresh)
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'checked': today.isoformat() if ok else old.get('checked', ''), 'items': items}, f, ensure_ascii=False, separators=(',', ':'))
    return 'வினாத்தாள் இணைப்புகள்: %d, புதியவை %d%s' % (len(items), new, ' · ' + '; '.join(err) if err else '')


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--repo', required=True); ap.add_argument('--force', action='store_true'); a = ap.parse_args()
    if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    print(watch(a.repo, force=a.force))
