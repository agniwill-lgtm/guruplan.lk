#!/usr/bin/env python3
"""GuruPlan – library generator (நூலகம்): one base lesson plan (NIE 01–17 + worksheet) for every period of a scheme.

Runs on the teacher-admin's own computer (Python 3.8+, no extra packages), overnight, with a Gemini API key:
  1) per competency level: one «outline» call that splits the TG content over its N periods (no repetition);
  2) per period: one lesson call (rules-full.txt + TG excerpt + outline) → JSON v1.2;
  3) every reply is fixed (numbers / names copied from the scheme), validated with the same rules as js/check.js,
     and re-asked up to 2 times with the problems listed. Accepted lessons are saved at once, so a stopped run
     (daily quota, power cut) simply continues next time.

usage (Windows):  py gen_library.py g08-sci            (all 148 periods; 4 levels at a time --workers, 4 lessons per request --per-call)
                  py gen_library.py g08-sci --only 3.5 --limit 3     (a small trial)
                  py gen_library.py g08-sci --check  (validate saved files only, no AI)
                  py gen_library.py --models          (list models this key can use)
key:  environment variable GEMINI_API_KEY, or a text file «gemini_key.txt» next to this script (never in the repo).
data: scheme + rules are read from --repo (a local clone) or downloaded from the live app.
out:  --out DIR (default: <repo>/data/lessons/<scheme> with --repo, else ./GuruPlan_library/<scheme>):
      <lvl>.json (GuruPlan JSON, one file per competency level), _outline/<lvl>.json, _log.jsonl, _review.md
"""
import argparse, glob, json, os, random, re, sys, threading, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor

LIVE = 'https://agniwill-lgtm.github.io/guruplan.lk/'
API = 'https://generativelanguage.googleapis.com/v1beta/'
NEED = ['n', 'topic', 'comp', 'lvl', 'lo', 'act', 'meth', 'res', 'steps', 'eval', 'att']
REFORM = {2026: [1], 2027: [1, 2, 6], 2028: [1, 2, 3, 6, 7], 2029: [1, 2, 3, 4, 6, 7, 8, 10]}
TERM_WEEKS = 13   # teaching weeks a term (2027: 14 calendar weeks less sports meet / tests)
TERM_NAMES = ['முதலாம் தவணை', 'இரண்டாம் தவணை', 'மூன்றாம் தவணை']

for s in (sys.stdout, sys.stderr):
    try: s.reconfigure(encoding='utf-8')
    except Exception: pass


class QuotaDay(Exception): pass


STOP = threading.Event()   # set on daily quota / --limit: every worker stops after its current call
LOGLOCK = threading.Lock()


# ---------- data ----------
def read_text(args, rel):
    if args.repo:
        with open(os.path.join(args.repo, rel), encoding='utf-8') as f: return f.read()
    with urllib.request.urlopen(LIVE + rel, timeout=60) as r: return r.read().decode('utf-8')


def slug(lvl): return re.sub(r'[^0-9A-Za-z.]+', '-', str(lvl)).strip('-')


def is_reform(grade, year):
    g = int(grade)
    return g in REFORM[year] if year in REFORM else (year >= 2030 and g <= 11)


def comp_of(levels, l):
    if l.get('comp_t'): return l['comp'], l['comp_t']
    for x in levels:
        if x.get('comp') == l.get('comp') and x.get('comp_t'): return x['comp'], x['comp_t']
    return l.get('comp', ''), ''


def tg_obj(t):
    """new-curriculum schemes carry the guide note as ONE text («கற்றற்பேறு: … படிமுறைகள்: …»); everything else expects {pages, lo, raw}"""
    if isinstance(t, dict): return t
    t = ' '.join(str(x) for x in t) if isinstance(t, list) else str(t or '')
    if not t.strip(): return {}
    o = {'pages': 'NIE மொடியூல் / ஆ.வ.', 'raw': t.strip()}
    m = re.search(r'கற்றற்\s*பேறு(?:கள்)?\s*:\s*(.+?)(?=(?:படிமுறைகள்|வளங்கள்|கணிப்பீ\S*(?: நியதிகள்)?|செயற்பாடுகள்)\s*:|$)', o['raw'], re.S)
    if m:
        lo = [x.strip(' .') for x in m.group(1).split(';')]
        o['lo'] = [x for x in lo if len(x) > 8]
    return o


def fix_tg(levels):
    """True when something changed"""
    ch = False
    for l in levels:
        if 'tg' in l and not isinstance(l['tg'], dict): l['tg'] = tg_obj(l['tg']); ch = True
    return ch


def tg_block(l):
    tg = tg_obj(l.get('tg'))
    out = ['--- ஆசிரியர் வழிகாட்டிப் பகுதி (' + tg.get('pages', 'ஆ.வ.') + ') – இதையே மூலமாகக் கொள்க ---',
           '(PDF இலிருந்து எடுத்த உரை: ஆங்கில எழுத்துகள், கணிதக் குறியீடுகள், பின்னங்கள் சிதைந்திருக்கலாம் – எ.கா. «ய» = a, «ஐ» = I; பொருளுக்கேற்பச் சரியாக $…$ LaTeX இல் எழுதுக.)']
    if tg.get('lo'): out += ['கற்றல் பேறுகள் (முழு மட்டத்துக்கு):'] + ['- ' + x for x in tg['lo']]
    if tg.get('guide'): out += ['பாடத்திட்டமிடலுக்கான அறிவுறுத்தல்கள்:'] + ['- ' + x for x in tg['guide']]
    if tg.get('concepts'): out.append('முக்கிய எண்ணக்கருக்கள்: ' + tg['concepts'].strip())
    if tg.get('inputs'): out.append('தரவிருத்தி உள்ளீடுகள்: ' + tg['inputs'].strip())
    if tg.get('assess'): out += ['கணிப்பீடும் மதிப்பீடும்:'] + ['- ' + x for x in tg['assess']]
    if tg.get('raw'): out += ['ஆசிரியர் வழிகாட்டி உரை (அட்டவணை / செயற்பாட்டுப் பக்கங்கள் – நிரல்கள் கலந்திருக்கலாம்; இம் மட்டத்துக்குரியதை மட்டும் கொள்க):', tg['raw']]
    return '\n'.join(out)


# ---------- packs (TG + textbook text, data/packs/<id>.json) ----------
TAW = re.compile(r'[\u0B80-\u0BFF]{3,}')


def load_pack(args, sid):
    try: return json.loads(read_text(args, 'data/packs/%s.json' % sid))
    except Exception: return None


def excerpt(pk, lvl, words, budget):
    """same selection as js/ai.js: chunks that mention the level number / share word stems with the level text."""
    if not pk: return ''
    st = list(dict.fromkeys(w[:5] for w in TAW.findall(words or '')))
    lvl = re.sub(r' \(\d+\)$', '', str(lvl or ''))
    lv = [x for x in re.split(r'\s*/\s*', str(lvl or '')) if x]
    lre = re.compile(r'(^|[^\d.])(' + '|'.join(map(re.escape, lv)) + r')(?![\d])') if lv else None
    out = []
    for k, name in (('tg', 'ஆசிரியர் வழிகாட்டி'), ('tb', 'பாடநூல்'), ('sy', 'பாடத்திட்டம்')):
        b = budget.get(k, 0)
        if not b: continue
        sc = []
        for i, c in enumerate(pk['chunks']):
            if c['k'] != k: continue
            s_ = sum(min(c['t'].count(x), 6) for x in st) + ((40 if k == 'tg' else 10) if lre and lre.search(c['t']) else 0)
            if s_: sc.append((s_, i))
        sc.sort(reverse=True)
        got, used = set(), 0
        for n, (_, i) in enumerate(sc):
            if used >= b: break
            got.add(i); used += len(pk['chunks'][i]['t'])
            if n == 0 and i + 1 < len(pk['chunks']) and pk['chunks'][i + 1]['k'] == k: got.add(i + 1); used += len(pk['chunks'][i + 1]['t'])
        if got:
            out.append('--- ' + name + ' (பகுதிகள்; PDF உரை – சில எழுத்துகள் சிதைந்திருக்கலாம்) ---\n' + '\n…\n'.join('[பக். %s] %s' % (pk['chunks'][i]['p'], pk['chunks'][i]['t']) for i in sorted(got))[:b + 2000])
    return '\n\n'.join(out)


def reform_prompt(grade, subject, year, pk):
    """new curriculum (grade 6): modules and activities instead of competency levels; only the published terms"""
    m = pk['meta']; terms = m.get('terms') or [1, 2, 3]; pw = m.get('pw'); src, used = '', 0
    for k, nm, b in (('tg', 'ஆசிரியர் வழிகாட்டி', 130000), ('tb', 'மாணவர் மொடியூல்', 60000 if 'tg' in m['kinds'] else 130000)):
        t = '\n'.join('[பகுதி %s] %s' % (c['p'], c['t']) for c in pk['chunks'] if c['k'] == k)
        if t: src += '--- %s ---\n%s\n\n' % (nm, t[:b])
    n = pw * 12 * len(terms) if pw else 0
    return '\n'.join([
        'நீங்கள் இலங்கை NIE புதிய கலைத்திட்ட (கல்விச் சீர்திருத்தம்) நிபுணர். கீழுள்ள தரம் %s «%s» ஆவணப் பகுதிகளைக் கொண்டு %s ஆம் ஆண்டுக்கான தவணை %s திட்டத்தைத் தயாரிக்க. மொழிமூலம்: தமிழ்; ஒரு பாடவேளை 40 நிமிடம்.' % (grade, subject, year, ', '.join(map(str, terms))),
        'விதிகள்:',
        '- இது மொடியூல் அடிப்படை. "comp" = மொடியூல் இலக்கம் ("1.0", "2.0" …), "comp_t" = மொடியூலின் பெயர் / மையக் கருத்து. "lvl" = அந்த மொடியூலின் செயற்பாடு / பாடக் கூறு ("1.1", "1.2" … ஒவ்வொன்றும் தனித்தது), "lvl_t" = அதன் கற்றற் பேறு வாசகம், "unit" = செயற்பாட்டின் / பாடக் கூறின் தலைப்பு.',
        '- ஆவணத்திலுள்ள மொடியூல்கள், செயற்பாடுகள், அவற்றின் ஒழுங்கு அப்படியே; ஆவணத்தில் இல்லாத அலகைச் சேர்க்க வேண்டாம். ஆவணத்தில் தேர்ச்சி இலக்கம் இருந்தால் அதை "tg" இல் குறிப்பிடுக.',
        '- "term" எப்போதும் %s மட்டும் (மற்றத் தவணைகளின் ஆவணங்கள் இன்னும் சேர்க்கப்படவில்லை).' % ' அல்லது '.join(map(str, terms)),
        ('- மொத்தப் பாடவேளைகள் சுமார் %d (வாரத்துக்கு %d × 12 கற்பித்தல் வாரங்கள்); ஆவணம் தரும் நேர ஒதுக்கீட்டின் விகிதத்தில் பகிர்க.' % (n, pw)) if n else '- "periods" = ஆவணம் தரும் நேர ஒதுக்கீடு (40 நிமிடப் பாடவேளைகளாக); இல்லையெனில் செயற்பாட்டின் அளவுக்கேற்ப 1–4.',
        '- "tg" = அந்தச் செயற்பாட்டின் கற்றற் பேறுகள், படிமுறைகள், வளங்கள், கணிப்பீட்டு நியதிகள் – சுருக்கமாக, ஆவணத்திலிருந்து.',
        '- தமிழ் மட்டும் (இலங்கைக் கல்வித் தமிழ்); PDF சிதைவுகளைச் சரியான சொற்களாக எழுதுக.' if subject != 'ஆங்கிலம்' else '- "unit", "lvl_t" ஆங்கிலத்தில்; மற்றவை தமிழில்.',
        'JSON மட்டும்: {"meta":{"source":"நூல்"},"levels":[{"comp":"1.0","comp_t":"","lvl":"1.1","lvl_t":"","unit":"","periods":3,"term":1,"tg":""}]}', '', src])


def scheme_prompt(grade, subject, year, pk):
    if pk['meta'].get('reform'): return reform_prompt(grade, subject, year, pk)
    tg = [c for c in pk['chunks'] if c['k'] == 'tg']; tb = [c for c in pk['chunks'] if c['k'] == 'tb']; sy = [c for c in pk['chunks'] if c['k'] == 'sy']
    score = lambda c: c['t'].count('தேர்ச்சி மட்டம்') * 3 + c['t'].count('பாடவேளை') * 2 + c['t'].count('தேர்ச்சி')
    def top(arr, budget):
        s_ = sorted(range(len(arr)), key=lambda i: -score(arr[i])); got, used = [], 0
        for i in s_:
            if used >= budget or (not score(arr[i]) and got): break
            got.append(i); used += len(arr[i]['t'])
        return '\n…\n'.join('[பக். %s] %s' % (arr[i]['p'], arr[i]['t']) for i in sorted(got))
    src = ''
    if sy: src += '--- பாடத்திட்டம் ---\n' + top(sy, 40000) + '\n\n'
    if tg: src += '--- ஆசிரியர் வழிகாட்டி ---\n' + '\n'.join(c['t'] for c in tg[:6])[:15000] + '\n…\n' + top(tg, 90000) + '\n\n'
    if tb: src += '--- பாடநூல் (உள்ளடக்கம் / அத்தியாயங்கள்) ---\n' + '\n'.join(c['t'] for c in tb[:4])[:12000] + '\n…\n' + '\n'.join('[பக். %s] %s' % (c['p'], c['t'][:600]) for c in tb[::6])[:30000]
    return '\n'.join([
        'நீங்கள் இலங்கை NIE பாடத்திட்ட நிபுணர். கீழுள்ள ஆசிரியர் வழிகாட்டி / பாடத்திட்டம் / பாடநூல் பகுதிகளைக் கொண்டு, தரம் %s «%s» (தமிழ்மொழிமூலம், %s) முழு ஆண்டுக்கான தவணைத் திட்டப் பொதியை (scheme) JSON ஆகத் தருக.' % (grade, subject, year),
        'விதிகள்:', '- வழிகாட்டியிலுள்ள தேர்ச்சிகளையும் தேர்ச்சி மட்டங்களையும் (இலக்கங்கள் அப்படியே) அதன் கற்பித்தல் ஒழுங்கு / அலகு வரிசைப்படி; ஒவ்வொரு மட்டத்துக்கும் வழிகாட்டி தரும் பாடவேளை எண்ணிக்கை.',
        '- வழிகாட்டி இல்லையெனின் பாடநூல் அத்தியாயங்களை அலகுகளாக்கி, பொருத்தமான தேர்ச்சி மட்டங்களை எழுதுக (lvl = "1.1", "1.2" …).',
        '- மூன்று தவணைகளுக்கும் பகிர்க ("term": 1, 2, 3). ஒவ்வொரு மட்டத்துக்கும் "tg" இல் வழிகாட்டியின் கற்றற் பேறுகள், பாடத்திட்டமிடல் அறிவுறுத்தல்கள், எண்ணக்கருக்கள் (சுருக்கமாக, சரியான தமிழில்).',
        '- தமிழ் மட்டும் (இலங்கைக் கல்வித் தமிழ்); PDF சிதைவுகளைச் சரியான சொற்களாக எழுதுக.',
        'JSON மட்டும்: {"meta":{"source":"நூல், பக்கம்","periods_by_term":[0,0,0]},"levels":[{"comp":"1.0","comp_t":"தேர்ச்சி வாசகம்","lvl":"1.1","lvl_t":"தேர்ச்சி மட்டம் வாசகம்","unit":"அலகு / பாடம்","periods":4,"term":1,"assess":"கணிப்பீட்டு நியதி","tg":{"pages":"ஆ.வ. பக். 12–14","lo":["…"],"guide":["…"],"concepts":"…"}}]}',
        '', src])


SUBJ_OF = {}  # filled from pack meta


def uniq_levels(levels):
    """a scheme may teach the same competency level in several terms («3.1» three times). Lessons are stored and found by level number,
    so the 2nd, 3rd … become «3.1 (2)», «3.1 (3)». Returns True when something changed. The first one keeps its lessons."""
    seen, ch = {}, False
    for l in levels:
        k = str(l.get('lvl', '')); seen[k] = seen.get(k, 0) + 1
        if seen[k] > 1:
            n = seen[k]
            while '%s (%d)' % (k, n) in seen: n += 1
            l['lvl'] = '%s (%d)' % (k, n); seen[l['lvl']] = 1; ch = True
    return ch


SOON = {'g03-tam', 'g04-tam', 'g05-tam', 'g03-env', 'g04-env', 'g05-env', 'g10-ara', 'g11-ara', 'g03-isl', 'g04-isl', 'g05-isl'} | {'g06-' + x for x in 'tam eng mat sci hpe tfl civ geo his ict sin ent sai cat isl chr art bha lit aqr coc tea eet'.split()}   # new subjects that need not wait for the others to finish


# schemes that were made while the guide was an unreadable scan (nothing but the title reached the model): made again now that the text is there
REDO = {'g05-tam', 'g05-mat', 'g05-sai'}


def drop_old(args, sid, out):
    """after a REDO: the lessons and period plans of the guessed scheme go"""
    n = 0
    for d in {out, os.path.join(args.repo, 'data', 'lessons', sid)}:
        for f in glob.glob(os.path.join(d, '*.json')) + glob.glob(os.path.join(d, '_outline', '*.json')):
            os.remove(f); n += 1
    print('%s: வழிகாட்டி இன்றி எழுதப்பட்ட பழைய %d கோப்புகள் நீக்கப்பட்டன – இப்போது ஆ.வ. இலிருந்து' % (sid, n))


def source_note(subject):
    """added to the rules of every lesson: write from the guide, never from guesswork"""
    s = '\n\nமூல ஆவண விதி: உள்ளடக்கம் மேலே தரப்பட்ட NIE ஆசிரியர் வழிகாட்டி / பாடநூல் பகுதிகளிலிருந்தே. அவற்றில் இல்லாத மேற்கோள், செய்யுள், பாடநூல் பக்க இலக்கம், திகதி, புள்ளிவிபரம் ஆகியவற்றை ஊகித்து எழுத வேண்டாம்; தேவையெனில் «ஆ.வ. / பாடநூலைப் பார்க்க» எனக் குறிப்பிடுக.'
    if re.search('அறபு|இஸ்லா', subject or ''):
        s += '\nஅறபு மூலம்: குர்ஆன் வசனம், ஹதீஸ், துஆ, கவிதை ஆகியவற்றின் அறபு வாசகத்தை எழுத வேண்டாம் – ஸூரா : வசன இலக்கம் அல்லது ஆ.வ. / பாடநூல் பக்கத்தை மட்டும் குறிப்பிடுக (ஆசிரியர் மூலத்திலிருந்து காட்டுவார்). தனிச் சொற்கள் / குறுகிய சொற்றொடர்கள் ஆ.வ. இல் உள்ளவாறு மட்டும்.'
    return s


def scheme_obj(j):
    """the model sometimes answers with the bare list of levels, or wraps the object in a list – take all three."""
    if isinstance(j, list):
        w = [x for x in j if isinstance(x, dict) and isinstance(x.get('levels'), list)]
        j = w[0] if w else {'levels': j}
    if not isinstance(j, dict): raise ValueError('scheme பொருள் இல்லை')
    j['levels'] = [x for x in (j.get('levels') or []) if isinstance(x, dict) and x.get('lvl')]
    if not isinstance(j.get('meta'), dict): j['meta'] = {}
    for l in j['levels']: l['lvl'] = str(l['lvl']).strip()
    uniq_levels(j['levels']); fix_tg(j['levels'])
    return j


MIN_PACK = 10000  # characters: a scanned guide gives an empty pack, and the model then invents the syllabus


def thin_pack(pk):
    return pk is not None and sum(len(c.get('t') or '') for c in pk.get('chunks') or []) < MIN_PACK


def make_scheme(args, ai, sid, year):
    """no scheme for this id yet: Gemini builds it from the pack → <repo>/data/schemes/<id>.json + library.json entry."""
    if not args.repo: sys.exit('«%s» க்கு scheme இல்லை – AI scheme க்கு --repo (repo clone) தேவை' % sid)
    pk = load_pack(args, sid)
    if not pk: sys.exit('«%s»: scheme உம் இல்லை, பொதியும் (data/packs/%s.json) இல்லை' % (sid, sid))
    if thin_pack(pk): print('%s: ஆசிரியர் வழிகாட்டி ஸ்கேன் படிவம் – வாசிக்கக்கூடிய உரை இல்லை; பாடத்திட்டம் ஊகிக்கப்படமாட்டாது' % sid); sys.exit(0)
    grade, subject = pk['meta']['grade'], pk['meta']['subject']
    print('▶ %s – Gemini பாடத்திட்டம் (scheme) தயாரிக்கிறது…' % sid)
    for _ in range(3):
        txt, _fr, mdl = ai.ask(scheme_prompt(grade, subject, year, pk))
        try:
            j = scheme_obj(jloads(txt)); lv = j['levels']
            if len(lv) < 3: raise ValueError('levels %d' % len(lv))
            break
        except (ValueError, KeyError) as e: print('   … scheme பிழை:', e)
    else: sys.exit('scheme தயாரிக்க முடியவில்லை – நாளை மீண்டும்')
    pbt = [0, 0, 0]
    for l in lv:
        l['lvl'] = str(l.get('lvl', '')); l['periods'] = max(1, int(l.get('periods') or 1)); l['term'] = min(3, max(1, int(l.get('term') or 1))) if not pk['meta'].get('terms') or int(l.get('term') or 1) in pk['meta']['terms'] else pk['meta']['terms'][-1]; pbt[l['term'] - 1] += l['periods']
    j['meta'] = dict(j.get('meta') or {}, subject=subject, grade=grade, medium='தமிழ்', periods_by_term=pbt, periods_total=sum(pbt), guide_chars=sum(len(c.get('t') or '') for c in pk['chunks']), **({'reform': 1, 'terms': pk['meta']['terms']} if pk['meta'].get('reform') else {}),
                     status='Gemini உருவாக்கியது (%s) – ஆசிரியர் வழிகாட்டியுடன் சரிபார்க்க' % mdl)
    save_json(os.path.join(args.repo, 'data', 'schemes', sid + '.json'), j)
    lp = os.path.join(args.repo, 'data', 'library.json'); lib = load_json(lp, {'schemes': []})
    lib['schemes'] = [x for x in lib.get('schemes', []) if x['id'] != sid] + [{'id': sid, 'file': 'data/schemes/%s.json' % sid, 'grade': grade, 'subject': subject, 'title': 'தரம் %s %s (AI · %d பா.வே.)' % (grade, subject, sum(pbt))}]
    save_json(lp, lib)
    print('   ✓ %d மட்டங்கள் · %d + %d + %d பாடவேளைகள்' % (len(lv), pbt[0], pbt[1], pbt[2]))


# ---------- prompts ----------
def outline_prompt(meta, l, comp, comp_t):
    n = int(l['periods'])
    return '\n'.join([
        'நீங்கள் இலங்கை NIE பாடத்திட்ட நிபுணர். பின்வரும் தேர்ச்சி மட்டத்தின் உள்ளடக்கத்தை ' + str(n) + ' பாடவேளைகளுக்கு வரிசையாகப் பகிர்க.',
        '• தரம்: ' + meta['grade'] + ' • பாடம்: ' + meta['subject'] + ' • மொழிமூலம்: தமிழ்',
        '• தேர்ச்சி: ' + comp + ' – ' + comp_t,
        '• தேர்ச்சி மட்டம்: ' + l['lvl'] + ' – ' + l.get('lvl_t', ''),
        ('• அலகு: ' + l['unit']) if l.get('unit') else '',
        '', tg_block(l), '',
        'விதிகள்: ஒவ்வொரு பாடவேளைக்கும் தனித்த, மீளாத பாடப்பரப்பு; எளியதிலிருந்து சிக்கலானதற்கு; TG அறிவுறுத்தல்களிலுள்ள செயற்பாடுகள் / பரிசோதனைகள் / செயற்றிட்டங்கள் பொருத்தமான பாடவேளையில்; '
        'கடைசிப் பாடவேளை(கள்) = முன்வைப்பு / கணிப்பீடு / மீட்டல் (TG கணிப்பீட்டுக்கேற்ப). இலங்கைக் கல்வித் தமிழ் மட்டும்.',
        'பதில்: JSON மட்டும் – {"periods":[{"n":1,"topic":"பாடப்பரப்பு (ஒரு வரி)","focus":"இப் பாடவேளையில் கற்பிக்கப்படும் எண்ணக்கருக்கள்","activity":"பிரதான மாணவர் செயற்பாடு"}]} – சரியாக ' + str(n) + ' பொருள்கள், n = 1…' + str(n) + '.'
    ])


def lesson_prompt(meta, l, comp, comp_t, ns, outline, pmin, rules, problems=None, ex=''):
    """ns = one period number or a list of consecutive periods (several lessons in one call: the free tier counts calls, not lessons)."""
    ns = [ns] if isinstance(ns, int) else list(ns)
    total = int(l['periods'])
    o = {int(p.get('n', i + 1)): p for i, p in enumerate(outline)}
    many = len(ns) > 1
    lines = [
        'நீங்கள் «GuruPlan Lesson Planner». கீழுள்ள GuruPlan விதிகளையும் FORMAT ஐயும் முழுமையாகப் பின்பற்றுக.', '',
        'பின்வரும் விபரங்களுக்கு GuruPlan JSON பாடக்குறிப்பையும் (NIE 01–17) பயிற்சித் தாளையும் தயாரிக்கவும். இது GuruPlan நூலகத்தின் அடிப்படைப் பாடக்குறிப்பு – எந்த ஆசிரியரும் பயன்படுத்தக்கூடியதாக, திகதி இல்லாமல்.', '',
        '• தரம்: ' + meta['grade'], '• பாடம்: ' + meta['subject'], '• மொழிமூலம்: தமிழ்',
        '• ஆண்டு / தவணை: ' + meta['year'] + ' · ' + meta['term'],
        '• தேர்ச்சி: ' + comp + ' – ' + comp_t,
        '• தேர்ச்சி மட்டம்: ' + l['lvl'] + ' – ' + l.get('lvl_t', ''),
    ]
    if l.get('unit'): lines.append('• அலகு / பாடப்பரப்பு: ' + l['unit'])
    nl = ', '.join(str(n) for n in ns)
    lines += [
        ('• பாடவேளைகள்: ' + nl + ' (மொத்தம் ' + str(total) + ' பாடவேளைகளில்) → "lessons" இல் சரியாக ' + str(len(ns)) + ' பொருள்கள், வரிசையாக "n" = ' + nl + '; ஒவ்வொன்றும் முழுமையான தனிப் பாடக்குறிப்பு (எல்லாப் புலங்களும், சொந்தப் பயிற்சித் தாளும் விடைக் குறிப்பும்)')
        if many else ('• பாடவேளை: ' + nl + ' (மொத்தம் ' + str(total) + ' பாடவேளைகளில்) → "lessons" இல் 1 பொருள், "n" = ' + nl),
        '• பாடவேளை நேரம்: ' + str(pmin) + ' நிமிடம் → meta.period_min = ' + str(pmin) + ' (ஒவ்வொரு பாடக்குறிப்பிலும் படிகள் ' + str(42 if pmin == 50 else 35) + ' + மதிப்பீடு ' + str(8 if pmin == 50 else 5) + ')',
        '• "date_s", "day" வெறுமையாக ("") விடுக.',
        '• பயிற்சித் தாள்: 4–6 வினாக்கள் (பகுதி A – அறிவு / விளக்கம், பகுதி B – பிரயோகம் / சிந்தனை); "total" = வினாப் புள்ளிகளின் கூட்டுத்தொகை; ஒவ்வொரு வினாவுக்கும் "key" இல் விடை.',
        '• கற்றல் பேறுகள்: ஒவ்வொரு பாடக்குறிப்பிலும் 3 உம் கட்டாயமாக SMART (விதிகள் பகுதி 2) – அவதானிக்கக்கூடிய -வர் வினை, இப் பாடவேளைக்கு மட்டும், மதிப்பீட்டில் / பயிற்சித் தாளில் சோதிக்கப்படுபவை.',
        '• அணுகுமுறை: கலப்பு – ஆசிரியர் அறிமுகம் → மாணவர் செயற்பாடு → ஆசிரியர் தொகுப்பு; முறைகளையும் நுட்பங்களையும் TG அறிவுறுத்தல்களுக்கும் இப் பாடப்பரப்புக்கும் ஏற்பத் தெரிக' + ('; பாடவேளைகளுக்கிடையே முறைகளை வேறுபடுத்துக.' if many else '.'),
        '', '--- பாடவேளைத் திட்டம் (இம் மட்டம் முழுவதும்) ---',
    ]
    for k in sorted(o):
        p = o[k]
        lines.append(('► ' if k in ns else '  ') + 'பா.வே. ' + str(k) + ': ' + p.get('topic', '') + (' — ' + p.get('focus', '') if k in ns else ''))
    for n in ns:
        cur = o.get(n, {})
        lines.append('பா.வே. ' + str(n) + ' (►): ' + cur.get('topic', '') + '. எண்ணக்கருக்கள்: ' + cur.get('focus', '') + '. பிரதான செயற்பாடு: ' + cur.get('activity', '') + '.')
    lines += ['ஒவ்வொரு பாடவேளையும் தனக்குரிய பாடப்பரப்பை மட்டும் கற்பிக்கும்; முந்திய பாடவேளைகளின் உள்ளடக்கத்தை மீண்டும் கற்பிக்க வேண்டாம் (பாடப் பிரவேசத்தில் சுருக்கமான தொடர்பு மட்டும்); அடுத்த பாடவேளைகளுக்குரியதை எழுத வேண்டாம்.',
              '', tg_block(l), '']
    if ex: lines += ['கீழுள்ள பகுதிகள் NIE ஆசிரியர் வழிகாட்டி / பாடநூலிலிருந்து (தமிழ்) தானாகத் தெரியப்பட்டவை – பாடப்பரப்பு, சொற்கள், உதாரணங்கள், செயற்பாடுகள் இவற்றுக்கு இசைவாக; பொருந்தாதவற்றைப் புறக்கணிக்க; "src" இல் பக்கங்கள்.', ex, '']
    if problems:
        lines += ['!!! முந்திய பதிலில் இப் பிழைகள் இருந்தன – திருத்தி முழு JSON ஐயும் மீண்டும் தருக:'] + ['- ' + p for p in problems] + ['']
    lines += ['ஒரே JSON object மட்டும் ({"meta":{...},"lessons":[{...}' + (', …' if many else '') + ']}) – வேறு உரை வேண்டாம்.', '', rules]
    return '\n'.join(x for x in lines if x is not None)


def outlines_prompt(meta, parts):
    """period plans for many levels in ONE request. parts = [(l, comp, comp_t)]"""
    out = ['நீங்கள் இலங்கை NIE பாடத்திட்ட நிபுணர். கீழுள்ள ஒவ்வொரு தேர்ச்சி மட்டத்தின் உள்ளடக்கத்தையும் அதற்குக் குறிப்பிட்ட எண்ணிக்கையான பாடவேளைகளுக்கு வரிசையாகப் பகிர்க.',
           '• தரம்: ' + meta['grade'] + ' • பாடம்: ' + meta['subject'] + ' • மொழிமூலம்: தமிழ்', '']
    for l, comp, comp_t in parts:
        out += ['=== மட்டம் ' + l['lvl'] + ' – ' + l.get('lvl_t', '') + ' === (பாடவேளைகள்: சரியாக ' + str(int(l['periods'])) + ')', '• தேர்ச்சி: ' + comp + ' – ' + comp_t]
        if l.get('unit'): out.append('• அலகு: ' + l['unit'])
        out += [tg_block(l) or '', '']
    out += ['விதிகள்: ஒவ்வொரு பாடவேளைக்கும் தனித்த, மீளாத பாடப்பரப்பு (மட்டங்களுக்கிடையேயும் மீளக்கூடாது); எளியதிலிருந்து சிக்கலானதற்கு; TG அறிவுறுத்தல்களிலுள்ள செயற்பாடுகள் / பரிசோதனைகள் / செயற்றிட்டங்கள் பொருத்தமான பாடவேளையில்; '
            'ஒரு மட்டத்துக்கு 3 அல்லது அதற்கு மேற்பட்ட பாடவேளைகள் இருந்தால் கடைசிப் பாடவேளை = முன்வைப்பு / கணிப்பீடு / மீட்டல். இலங்கைக் கல்வித் தமிழ் மட்டும்.',
            'பதில்: JSON மட்டும் – {"levels":[{"lvl":"1.1","periods":[{"n":1,"topic":"பாடப்பரப்பு (ஒரு வரி)","focus":"இப் பாடவேளையில் கற்பிக்கப்படும் எண்ணக்கருக்கள்","activity":"பிரதான மாணவர் செயற்பாடு"}]}]} – ' + str(len(parts)) + ' மட்டங்களும், மேலுள்ள வரிசையில்; ஒவ்வொன்றிலும் n = 1 முதல் அதன் எண்ணிக்கை வரை.']
    return '\n'.join(out)


def multi_prompt(meta, parts, pmin, rules):
    """lessons of 2–3 neighbouring levels in one request. parts = [(l, comp, comp_t, ns, outline, ex)]"""
    want = [(p[0]['lvl'], n) for p in parts for n in p[3]]
    out = ['நீங்கள் «GuruPlan Lesson Planner». கீழுள்ள GuruPlan விதிகளையும் FORMAT ஐயும் முழுமையாகப் பின்பற்றுக.', '',
           'கீழுள்ள ' + str(len(want)) + ' பாடவேளைகளுக்கும் தனித்தனி GuruPlan JSON பாடக்குறிப்பும் (NIE 01–17) பயிற்சித் தாளும் தயாரிக்கவும். இவை GuruPlan நூலகத்தின் அடிப்படைப் பாடக்குறிப்புகள் – எந்த ஆசிரியரும் பயன்படுத்தக்கூடியதாக, திகதி இல்லாமல்.', '',
           '• தரம்: ' + meta['grade'], '• பாடம்: ' + meta['subject'], '• மொழிமூலம்: தமிழ்', '• ஆண்டு / தவணை: ' + meta['year'] + ' · ' + meta['term'],
           '• "lessons" இல் சரியாக ' + str(len(want)) + ' பொருள்கள், இவ் வரிசையில்: ' + '; '.join('"lvl":"%s","n":%d' % w for w in want) + '. ஒவ்வொன்றிலும் "lvl" உம் "n" உம் கட்டாயம்; ஒவ்வொன்றும் முழுமையான தனிப் பாடக்குறிப்பு (எல்லாப் புலங்களும், சொந்தப் பயிற்சித் தாளும் விடைக் குறிப்பும்) – பின்னையவற்றைச் சுருக்க வேண்டாம்.',
           '• பாடவேளை நேரம்: ' + str(pmin) + ' நிமிடம் → meta.period_min = ' + str(pmin) + ' (ஒவ்வொரு பாடக்குறிப்பிலும் படிகள் ' + str(42 if pmin == 50 else 35) + ' + மதிப்பீடு ' + str(8 if pmin == 50 else 5) + ')',
           '• "date_s", "day" வெறுமையாக ("") விடுக.',
           '• பயிற்சித் தாள்: 4–6 வினாக்கள் (பகுதி A – அறிவு / விளக்கம், பகுதி B – பிரயோகம் / சிந்தனை); "total" = வினாப் புள்ளிகளின் கூட்டுத்தொகை; ஒவ்வொரு வினாவுக்கும் "key" இல் விடை.',
           '• கற்றல் பேறுகள்: ஒவ்வொரு பாடக்குறிப்பிலும் 3 உம் கட்டாயமாக SMART (விதிகள் பகுதி 2) – அவதானிக்கக்கூடிய -வர் வினை, இப் பாடவேளைக்கு மட்டும், மதிப்பீட்டில் / பயிற்சித் தாளில் சோதிக்கப்படுபவை.',
           '• அணுகுமுறை: கலப்பு – ஆசிரியர் அறிமுகம் → மாணவர் செயற்பாடு → ஆசிரியர் தொகுப்பு; பாடவேளைகளுக்கிடையே முறைகளை வேறுபடுத்துக.',
           '• ஒவ்வொரு பாடவேளையும் தனக்குரிய பாடப்பரப்பை மட்டும் கற்பிக்கும்.', '']
    for l, comp, comp_t, ns, outline, ex in parts:
        o = {int(p.get('n', i + 1)): p for i, p in enumerate(outline)}
        out += ['=================== மட்டம் ' + l['lvl'] + ' ===================', '• தேர்ச்சி: ' + comp + ' – ' + comp_t, '• தேர்ச்சி மட்டம்: ' + l['lvl'] + ' – ' + l.get('lvl_t', '')]
        if l.get('unit'): out.append('• அலகு / பாடப்பரப்பு: ' + l['unit'])
        for k in sorted(o):
            p = o[k]
            out.append(('► ' if k in ns else '  ') + 'பா.வே. ' + str(k) + ' / ' + str(int(l['periods'])) + ': ' + str(p.get('topic', '')) + ('. எண்ணக்கருக்கள்: ' + str(p.get('focus', '')) + '. பிரதான செயற்பாடு: ' + str(p.get('activity', '')) if k in ns else ''))
        out += [tg_block(l) or '']
        if ex: out += ['NIE ஆசிரியர் வழிகாட்டி / பாடநூல் பகுதிகள் (தானாகத் தெரியப்பட்டவை; பொருந்தாதவற்றைப் புறக்கணிக்க; "src" இல் பக்கங்கள்):', ex, '']
    out += ['► குறியிட்ட பாடவேளைகளை மட்டும் எழுதுக. ஒரே JSON object மட்டும் ({"meta":{...},"lessons":[{...}, …]}) – வேறு உரை வேண்டாம்.', '', rules]
    return '\n'.join(out)


def groups_of(jobs, k, maxlv=3):
    """[(lvl, n), …] in scheme order → requests of at most k lessons from at most maxlv levels"""
    out = []
    for lv, n in jobs:
        g = out[-1] if out else None
        if g is None or len(g) >= k or (lv not in {x[0] for x in g} and len({x[0] for x in g}) >= maxlv): g = []; out.append(g)
        g.append((lv, n))
    return out


# ---------- Gemini ----------
def key_of(args):
    k = os.environ.get('GEMINI_API_KEY', '').strip()
    if not k:
        p = args.key_file or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gemini_key.txt')
        if os.path.exists(p):
            with open(p, encoding='utf-8') as f: k = f.read().strip()
    if not k: sys.exit('Gemini API key இல்லை: GEMINI_API_KEY ஐ அமைக்க, அல்லது script அருகில் gemini_key.txt இல் key ஐ மட்டும் இடுக.')
    return k


def http(url, key, body=None, timeout=600):
    req = urllib.request.Request(url, data=json.dumps(body).encode('utf-8') if body is not None else None,
                                 headers={'Content-Type': 'application/json', 'x-goog-api-key': key}, method='POST' if body is not None else 'GET')
    with urllib.request.urlopen(req, timeout=timeout) as r: return json.loads(r.read().decode('utf-8'))


def list_models(key):
    out, tok = [], ''
    while True:
        d = http(API + 'models?pageSize=200' + ('&pageToken=' + tok if tok else ''), key)
        out += [m for m in d.get('models', []) if 'generateContent' in m.get('supportedGenerationMethods', [])]
        tok = d.get('nextPageToken')
        if not tok: return out


def pick_models(key, lite=False):
    """flash text models, newest first (not image / audio / tts / live); lite models last as fallback."""
    def ver(n):
        m = re.search(r'gemini-(\d+)(?:\.(\d+))?', n); return (int(m.group(1)), int(m.group(2) or 0)) if m else (0, 0)
    try: names = [m['name'].split('/')[-1] for m in list_models(key)]
    except urllib.error.HTTPError as e: raise RuntimeError('model பட்டியல் HTTP %d: %s' % (e.code, e.read().decode('utf-8', 'replace')[:400]))
    ok = [n for n in names if 'flash' in n and not re.search(r'lite|image|audio|tts|live|exp|embedding|thinking', n)]  # lite: weaker Tamil
    if lite:   # short word lists: the lite models first – their free quota is separate, so the flash quota stays for lessons
        lt = [n for n in names if 'flash' in n and 'lite' in n and not re.search(r'image|audio|tts|live|exp|embedding|thinking', n)]
        lt.sort(key=lambda n: ('preview' not in n, ver(n)), reverse=True)
        if lt: return lt[:3]
    if not ok: sys.exit('பொருத்தமான Gemini flash model கிடைக்கவில்லை – --models ஓட்டி, --model இல் ஒன்றைத் தருக.')
    ok.sort(key=lambda n: ('preview' not in n, ver(n), '-latest' not in n, -len(n)), reverse=True)
    return ok


class Gemini:
    """thread-safe: requests start at most rpm per minute; on «model unavailable» or «daily quota» the shared model moves on."""
    def __init__(self, key, models, rpm):
        self.key, self.models, self.gap, self.last, self.calls = key, list(models), 60.0 / max(rpm, 1), 0.0, 0
        self.model, self.lock = self.models[0], threading.Lock()

    def next_model(self, failed, why):
        with self.lock:
            if self.model is None: raise QuotaDay('எல்லா model களும் முடிந்தன')
            if self.model != failed: return            # another worker already switched
            print('\n   … model %s: %s' % (failed, why[:120]))
            self.models.pop(0)
            if not self.models: self.model = None; raise QuotaDay('எல்லா model களும் முடிந்தன: ' + why[:300])
            self.model = self.models[0]; print('   … இனி model:', self.model)

    def ask(self, prompt, json_out=True):
        body = {'contents': [{'role': 'user', 'parts': [{'text': prompt}]}],
                'generationConfig': {'temperature': 0.5, 'maxOutputTokens': 65536}}
        if json_out: body['generationConfig']['responseMimeType'] = 'application/json'
        attempt = 0
        while attempt < 6:
            attempt += 1
            if STOP.is_set(): raise QuotaDay('நிறுத்தப்பட்டது')
            with self.lock:
                wait = self.last + self.gap - time.time()
                self.last = max(time.time(), self.last + self.gap); self.calls += 1
                model = self.model
            if model is None: raise QuotaDay('எல்லா model களும் முடிந்தன')
            if wait > 0: time.sleep(wait)
            try:
                d = http(API + 'models/' + model + ':generateContent', self.key, body)
                c = (d.get('candidates') or [{}])[0]
                txt = ''.join(p.get('text', '') for p in (c.get('content') or {}).get('parts', []) if not p.get('thought'))
                if not txt: raise RuntimeError('வெற்றுப் பதில் (' + str(c.get('finishReason') or d.get('promptFeedback')) + ')')
                return txt, c.get('finishReason', ''), model
            except urllib.error.HTTPError as e:
                msg = e.read().decode('utf-8', 'replace')
                if e.code in (400, 403, 404) and re.search(r'not found|not supported|is not available|no longer|deprecated|permission', msg, re.I) and 'API key' not in msg:
                    self.next_model(model, 'கிடைக்கவில்லை (HTTP %d)' % e.code); attempt = 0; continue
                if e.code == 429:
                    if re.search(r'limit:\s*0\b', msg): self.next_model(model, 'Free tier இல் இல்லை'); attempt = 0; continue
                    if re.search(r'PerDay|per day|RequestsPerDay|daily', msg, re.I): self.next_model(model, 'இன்றைய வரம்பு முடிந்தது'); attempt = 0; continue
                    m = re.search(r'"retryDelay":\s*"(\d+)', msg); sec = int(m.group(1)) + 2 if m else 60
                    print('\n   … வேக வரம்பு – %d வினாடி காத்திருப்பு' % sec); time.sleep(sec); continue
                if e.code in (500, 502, 503, 504):
                    time.sleep(20 * attempt); continue
                raise RuntimeError('HTTP %d: %s' % (e.code, msg[:400]))
            except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as e:
                print('\n   … இணைப்புப் பிழை (%s) – மீள முயல்கிறது' % e); time.sleep(30 * attempt)
        raise RuntimeError('பல முயற்சிகளின் பின்னும் பதில் இல்லை')


# ---------- parse / fix / check (same rules as js/check.js) ----------
def parse(txt):
    j = jloads(txt)
    if isinstance(j, list): j = {'meta': {}, 'lessons': j}
    if 'lessons' not in j and 'steps' in j: j = {'meta': j.get('meta', {}), 'lessons': [j]}
    if not j.get('lessons'): raise ValueError('"lessons" இல்லை')
    return j


def salvage(txt):
    """complete lesson objects from a cut-off reply: {"meta":…,"lessons":[{…},{…},{… (cut)"""
    i = txt.find('"lessons"'); i = txt.find('[', i) if i >= 0 else -1
    out, dec = [], json.JSONDecoder()
    while i >= 0:
        j = txt.find('{', i + 1)
        if j < 0: break
        try: obj, end = dec.raw_decode(txt, j)
        except ValueError: break
        if isinstance(obj, dict): out.append(obj)
        i = end
    return out


# SMART learning outcomes: unobservable verbs (M) are mended where the meaning is clear, otherwise re-asked
VAGUE = re.compile(r'(விளங்கிக்\s?கொள்வ|புரிந்து\s?கொள்வ|அறிந்து\s?கொள்வ|தெரிந்து\s?கொள்வ|கற்றுக்\s?கொள்வ|உணர்ந்து\s?கொள்வ|பரிச்சயமடைவ|(?<![\u0B80-\u0BFF])அறிவ|(?<![\u0B80-\u0BFF])உணர்வ)(ர்|ார்)')
MEND = [(re.compile(r'(விளங்கிக்|புரிந்து)\s?கொள்வ(ர்|ார்)'), r'விளக்குவ\2'), (re.compile(r'(அறிந்து|தெரிந்து)\s?கொள்வ(ர்|ார்)'), r'இனங்காண்ப\2'),
        (re.compile(r'(?<![\u0B80-\u0BFF])அறிவ(ர்|ார்)'), r'இனங்காண்ப\1'), (re.compile(r'(?<![\u0B80-\u0BFF])உணர்வ(ர்|ார்)'), r'கலந்துரையாடலில் வெளிப்படுத்துவ\1')]


def mend_lo(L):
    if isinstance(L.get('lo'), list):
        out = []
        for x in L['lo']:
            x = str(x)
            for rx, rp in MEND: x = rx.sub(rp, x)
            out.append(x)
        L['lo'] = out


def smart(L):
    w = []
    for i, x in enumerate(L.get('lo') or []):
        x = str(x); m = VAGUE.search(x)
        if m: w.append('கற்றல் பேறு %d SMART அல்ல: அளக்க முடியாத வினை «%s»' % (i + 1, m.group(0)))
        elif len(x.strip()) < 25: w.append('கற்றல் பேறு %d SMART அல்ல: மிகச் சுருக்கம் (குறிப்பான உள்ளடக்கம் தேவை)' % (i + 1))
        elif not re.search(r'ர்[.।]?\s*$', re.sub(r'\s*\([^()]*\)\s*\.?\s*$', '', x.strip())): w.append('கற்றல் பேறு %d SMART அல்ல: மாணவர் செயல் வினையுடன் (-வர்) முடிய வேண்டும்' % (i + 1))
    return w


def check(L, pmin):
    w = smart(L) + [('«%s» இல்லை' % k) for k in NEED if L.get(k) in (None, '', [])]
    steps = L.get('steps') or []
    tot = sum(int(s.get('min') or 0) for s in steps if isinstance(s, dict))
    ev = int((L.get('eval') or {}).get('min') or 0) if isinstance(L.get('eval'), dict) else 0
    if tot + ev != pmin: w.append('நேரம்: படிகள் %d + மதிப்பீடு %d = %d (தேவை %d)' % (tot, ev, tot + ev, pmin))
    if steps and not 3 <= len(steps) <= 5: w.append('படிகள் %d (3–5 தேவை)' % len(steps))
    for i, s in enumerate(steps):
        if not isinstance(s, dict) or not s.get('t') or not s.get('s'): w.append('படி %d: ஆசிரியர் / மாணவர் செயற்பாடு இல்லை' % (i + 1))
    if L.get('lo') and len(L['lo']) != 3: w.append('கற்றல் பேறுகள் %d (3 தேவை)' % len(L['lo']))
    ws = [a for a in (L.get('att') or []) if isinstance(a, dict) and a.get('type') == 'ws']
    if not ws: w.append('பயிற்சித் தாள் இல்லை')
    elif not ws[0].get('key'): w.append('விடைக் குறிப்பு இல்லை')
    if ws:  # soft notes (review list, no re-ask)
        qs = [q for part in (ws[0].get('parts') or []) for q in (part.get('qs') or [])]
        mk = sum(int(q.get('mk') or 0) for q in qs if isinstance(q, dict))
        if len(qs) < 3: w.append('பயிற்சித் தாள் சிறியது (%d வினாக்கள்)' % len(qs))
        if ws[0].get('total') and mk and int(ws[0]['total']) != mk: w.append('புள்ளிகள்: வினாக்கள் %d ≠ மொத்தம் %s' % (mk, ws[0]['total']))
        for i, q in enumerate(qs):   # faults found when proofreading 198 lessons (30.12.2026)
            if not isinstance(q, dict): continue
            op = [str(x).strip() for x in q.get('opts') or []]
            if len(set(op)) < len(op): w.append('வினா %d: ஒரே தெரிவு இருமுறை' % (i + 1))
            if q.get('kind') == 'table' and not (q.get('head') or q.get('table')): w.append('வினா %d: அட்டவணையைச் சரிபார்க்க' % (i + 1))
            if re.search(r'(பின்வரும்|கீழே உள்ள|கீழே தரப்பட்டுள்ள) (பந்தி|பத்தி(?!ரி)|செய்தி)|அடிக்கோடிட்ட சொல்', q.get('q', '')) and '«' not in q['q'] and '<u>' not in json.dumps(q, ensure_ascii=False) and '\n' not in q['q'] and not q.get('items'): w.append('வினா %d: பந்தி / வாக்கியம் வினாவில் உள்ளதா எனப் பார்க்க' % (i + 1))
    figs = len(re.findall(r'"fig":\s*\{', json.dumps(L, ensure_ascii=False)))
    if figs > 6: w.append('படங்கள் %d (அதிகபட்சம் 6)' % figs)
    elif figs < 2: w.append('படங்கள் %d (குறைந்தது 3 வேண்டும்)' % figs)
    if re.search(r'<svg|<img|https?://', json.dumps(L, ensure_ascii=False), re.I): w.append('SVG / HTML / இணைப்பு உள்ளது (fig மட்டும் அனுமதி)')
    return w


HARD = re.compile(r'வேறு மொழி|இல்லை|நேரம்|படிகள்|SVG|SMART')  # problems worth a re-ask; the rest are review notes


def fix(L, meta, l, comp, comp_t, n):
    L.update({'n': n, 'comp': comp, 'comp_t': comp_t, 'lvl': l['lvl'], 'lvl_t': l.get('lvl_t', ''), 'date_s': '', 'day': ''})
    if l.get('unit'): L['unit_name'] = l['unit']
    mend_lo(L)
    if not L.get('src'): L['src'] = (l.get('tg') or {}).get('pages', 'ஆ.வ. – பக்கம் சரிபார்க்க')
    fix_total(L)
    return L


def fix_total(L):
    """worksheet «total» = sum of its question marks (the AI often writes a round number)."""
    for a in L.get('att') or []:
        if isinstance(a, dict) and a.get('type') == 'ws':
            try: mk = sum(int(q.get('mk') or 0) for part in (a.get('parts') or []) for q in (part.get('qs') or []))
            except (TypeError, ValueError, AttributeError): continue
            if mk: a['total'] = mk


# ---------- run ----------
def save_json(path, d):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f: json.dump(d, f, ensure_ascii=False, indent=1)
    os.replace(tmp, path)


_BADESC = re.compile(r'\\(?!["\\/bfnrtu])|\\u(?![0-9a-fA-F]{4})')


# LaTeX commands whose first letter is also a JSON escape (\\f \\t \\b \\r \\n): a model that writes «\\frac» instead of «\\\\frac»
# gives valid JSON with a form-feed + «rac» – the maths silently breaks. Double the backslash before parsing.
_LATEX = re.compile(r'(?<!\\)\\(?=(?:frac|text[a-z]*|times|theta|tan|triangle[a-z]*|tau|top|to|beta|bar|binom|bmod|begin|boxed|big[a-z]*|'
                    r'right[a-z]*|rho|rangle|neq|nu|not[a-z]*|nabla|forall)(?![A-Za-z]))')
_MEND = [(re.compile('\x0c(?=rac|orall)'), '\\f'), (re.compile('\t(?=ext|imes|heta|an\\b|riangle|au\\b|op\\b|o\\b)'), '\\t'),
         (re.compile('\x08(?=eta|ar\\b|inom|mod|egin|oxed|ig)'), '\\b'), (re.compile('\r(?=ight|ho\\b|angle)'), '\\r'),
         (re.compile('\n(?=eq\\b|abla)'), '\\n')]


# letters of another script inside a Tamil word («अवதானிப்பர்») – slips of the model found in the library so far; new ones are re-asked (foreign())
_SLIP = {
         "மனநிலைய مست வீச்சிலும்": "மனநிலையிலும்",
         "ஆகியவற்றைக் గుర్తிக்க": "ஆகியவற்றை இனங்காண",
         "சரியாகக் గుర్తించத்": "சரியாக இனங்காணத்",
         "പരിചயப்படுத்துவார்": "பரிச்சயப்படுத்துவார்",
         "ನೀர்த்துளிகளையும்": "நீர்த்துளிகளையும்",
         "கம்பിച്ചുருளின்": "கம்பிச்சுருளின்",
         "महिமையையும்": "மகிமையையும்",
         "ആരംഭிக்கும்": "ஆரம்பிக்கும்",
         "അടங்கியுள்ள": "அடங்கியுள்ள",
         "अवதானிப்பர்": "அவதானிப்பர்",
         "مثلக்கோணம்": "முக்கோணம்",
         "காண்பിച്ച്": "காண்பித்து",
         "ചിത്രங்கள்": "படங்கள்",
         "अवதானித்து": "அவதானித்து",
         "ഒന്നணைந்து": "ஒன்றிணைந்து",
         "గుర్తించத்": "இனங்காணத்",
         "ശ്രദ്ധிக்க": "கவனிக்க",
         "ನಡೆத்தித்": "நடத்தித்",
         "வாયુக்கள்": "வாயுக்கள்",
         "గుర్తிக்க": "இனங்காண",
         "విషయங்கள்": "விடயங்கள்",
         "геометри": "கேத்திரகணித",
         "পরিசோதனை": "பரிசோதனை",
         "চিহ্নিত": "குறிப்பிடச்",
         "стороны": "பக்கம்",
         "బొம்மை": "பொம்மை",
         "നീக்கி": "நீக்கி",
         "വെള്ളை": "வெள்ளை",
         "ನೀரின்": "நீரின்",
         "শূন্য": "வெற்று",
         "வোলற்": "வோல்ற்",
         "నేர்": "நேர்",
         "नीல": "நீல",
         "இണை": "இணை"
}
_FOREIGN = re.compile(r'[^\s,.;:()«»<>*/-]*[\u0600-\u06FF\u0900-\u0B7F\u0C00-\u0DFF\u0400-\u04FF][^\s,.;:()«»<>*/-]*')
_SUP = str.maketrans('0123456789n', '⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ')


def _frac(m):
    p = lambda t: t.strip() if re.fullmatch(r'\s*(?:-?[\d.]+|[^\W\d])\s*|\s*\([^()]*\)\s*', t) else '(' + t.strip() + ')'
    r = p(m.group(1)) + '/' + p(m.group(2))
    return '(' + r + ')' if m.group(3) and not m.group(3)[0].isspace() else r


_PLAIN = [(re.compile(r'\\(?:text|mathrm|textbf|mathbf)\{([^{}]*)\}'), r'\1'), (re.compile(r'(?<=\d)(?=\\d?frac\{)'), ' '), (re.compile(r'\\log_a(?![A-Za-z])'), 'logₐ'), (re.compile(r'\\sqrt\[n\]\{([^{}]*)\}'), r'ⁿ√\1'),   # 1\frac{3}{4} is «1 3/4», never 13/4
          (re.compile(r'\\d?frac\{([^{}]*)\}\{([^{}]*)\}(?=(\s*[(\w]?))'), lambda m: _frac(m)),
          (re.compile(r'\\cancel\{([^{}]*)\}'), r'\1/'),
          (re.compile(r'\\sqrt\{([^{}\s\\]*)\}'), r'√\1'), (re.compile(r'\\sqrt\{\\quad\}'), '√'), (re.compile(r'\\sqrt\{([^{}]*)\}'), r'√(\1)'),
          (re.compile(r'\^\{?\\circ\}?'), '°')] + [(re.compile(r'\\' + a + r'(?![A-Za-z])'), b) for a, b in
          [('times', '×'), ('in', '∈'), ('notin', '∉'), ('implies', '⇒'), ('Rightarrow', '⇒'), ('therefore', '∴'), ('cap', '∩'), ('cup', '∪'), ('subset', '⊂'), ('emptyset', '∅'), ('sigma', 'σ'), ('mu', 'μ'), ('rho', 'ρ'), ('omega', 'ω'), ('gamma', 'γ'), ('ldots', '…'), ('dots', '…'), ('checkmark', '✓'), ('left', ''), ('right', ''), ('sum', 'Σ'), ('infty', '∞'), ('propto', '∝'), ('sin', 'sin'), ('log', 'log'), ('cos', 'cos'), ('tan', 'tan'), ('div', '÷'), ('cdot', '·'), ('pm', '±'), ('leq?', '≤'), ('geq?', '≥'), ('neq?', '≠'), ('approx', '≈'), ('rightarrow', '→'), ('to', '→'), ('pi', 'π'),
           ('theta', 'θ'), ('alpha', 'α'), ('beta', 'β'), ('lambda', 'λ'), ('Omega', 'Ω'), ('Delta', 'Δ'), ('angle', '∠'), ('triangle', '△'), ('perp', '⊥'), ('parallel', '∥'), ('quad', ' '), ('degree', '°'), ('[,;]', ' ')]]


def tidy(x):
    """common slips in one text: another script inside a word; maths commands left outside $…$ (they printed as «\\times»); a lone $ at the end."""
    if _FOREIGN.search(x):
        for a, b in _SLIP.items(): x = x.replace(a, b)
    if '\\' in x and '<svg' not in x and '$$' not in x:
        x = x.replace('$, \\lambda \\rightarrow', '$, $\\lambda \\rightarrow')
        if x.count('$') == 1 and x.rstrip().endswith('$'): x = x.rstrip()[:-1].rstrip()
        if x.count('$') % 2 == 0:
            p = re.split(r'(\$[^$]*\$)', x)
            for i in range(0, len(p), 2):
                if '\\' in p[i]:
                    for _ in range(3):
                        for q, v in _PLAIN: p[i] = q.sub(v, p[i])
                    p[i] = re.sub(r'(?<=[\w)])\^(?:\{([\dn]+)\}|([\dn])(?![\w]))', lambda m: (m.group(1) or m.group(2)).translate(_SUP), p[i])
            x = ''.join(p)
    return x


def foreign(L, sid=''):
    """words with letters of another script that tidy() did not know. Language subjects are left alone; Islam may quote Arabic."""
    if re.search(r'-(sin|bha|isn|art|dra|ara)$', sid): return []
    out = []
    def walk(o):
        if isinstance(o, dict):
            for v in o.values(): walk(v)
        elif isinstance(o, list):
            for v in o: walk(v)
        elif isinstance(o, str):
            for m in _FOREIGN.finditer(o):
                if not (sid.endswith('-isl') and re.fullmatch(r'[\u0600-\u06FF\W]+', m.group(0))): out.append(m.group(0))
    walk(L)
    return ['வேறு மொழி எழுத்து: «%s» – தமிழில் மட்டும் எழுதுக' % '», «'.join(dict.fromkeys(out[:5]))] if out else []


def mend_latex(x):
    """repair lessons made before jloads: control character + «rac» → «\\frac» etc. (in place for dict / list; returns strings)."""
    if isinstance(x, str):
        for r, v in _MEND: x = r.sub(v.replace('\\', '\\\\'), x)
        return tidy(x)
    if isinstance(x, dict):
        for k in x: x[k] = mend_latex(x[k])
    elif isinstance(x, list):
        for i, v in enumerate(x): x[i] = mend_latex(v)
    return x


def jloads(txt):
    """first JSON object in a model reply. Tolerates ```fences```, text after the object («Extra data»)
    and lone backslashes from LaTeX / paths («Invalid \\escape») – these used to cost a whole extra call."""
    txt = (txt or '').replace('\ufeff', '').strip()
    m = re.search(r'```(?:json)?\s*([\s\S]*?)```', txt)
    if m: txt = m.group(1)
    txt = _LATEX.sub(r'\\\\', txt)
    a = min([i for i in (txt.find('{'), txt.find('[')) if i >= 0] or [-1])
    if a < 0: raise ValueError('JSON கண்டுபிடிக்க முடியவில்லை')
    dec = json.JSONDecoder()
    try: return dec.raw_decode(txt, a)[0]
    except ValueError as e:
        if 'escape' not in str(e): raise
    return dec.raw_decode(_BADESC.sub(r'\\\\', txt), a)[0]


def load_json(path, default):
    try:
        with open(path, encoding='utf-8') as f: return json.load(f)
    except (OSError, ValueError): return default


def log(out, **kw):
    kw['t'] = time.strftime('%Y-%m-%d %H:%M:%S')
    with LOGLOCK, open(os.path.join(out, '_log.jsonl'), 'a', encoding='utf-8') as f: f.write(json.dumps(kw, ensure_ascii=False) + '\n')


def review(out, scheme_id, levels, pmin, share):
    rows, allp = [], []
    for l in levels:
        d = load_json(os.path.join(out, slug(l['lvl']) + '.json'), {})
        for L in d.get('lessons', []):
            allp.append((l['lvl'], L['n'], L.get('topic_short') or L.get('topic', ''), check(L, pmin) + L.get('_warn', [])))
    rnd = random.Random(scheme_id)
    pick = set(rnd.sample(range(len(allp)), max(1, round(len(allp) * share)))) if allp else set()
    for i, (lvl, n, t, w) in enumerate(allp):
        if w or i in pick: rows.append('| %s | %s | %s | %s |' % (lvl, n, t, '; '.join(w) if w else 'மாதிரி (10%)'))
    with open(os.path.join(out, '_review.md'), 'w', encoding='utf-8') as f:
        f.write('# %s – ஆசிரியர் மீளாய்வுப் பட்டியல்\n\nஉருவாக்கப்பட்டவை: %d · மீளாய்வுக்கு: %d\n\n| மட்டம் | பா.வே. | தலைப்பு | காரணம் |\n|---|---|---|---|\n'
                % (scheme_id, len(allp), len(rows)) + '\n'.join(rows) + '\n')
    return len(allp), len(rows)


def main():
    ap = argparse.ArgumentParser(description='GuruPlan library generator')
    ap.add_argument('scheme', nargs='?', help='scheme id, e.g. g08-sci')
    ap.add_argument('--repo', help='local clone of guruplan.lk (else data is downloaded from the live app)')
    ap.add_argument('--out', help='output folder')
    ap.add_argument('--only', help='competency levels, comma separated (e.g. 3.5,1.1)')
    ap.add_argument('--limit', type=int, default=0, help='stop after this many new lessons')
    ap.add_argument('--model', help='Gemini model (default: newest flash this key can use)')
    ap.add_argument('--rpm', type=float, default=8, help='max requests per minute (free tier: keep ≤ 8)')
    ap.add_argument('--workers', type=int, default=4, help='competency levels generated at the same time')
    ap.add_argument('--weekly', action='store_true', help='keep to --upto-week strictly (all subjects week by week); without it the whole term is made')
    ap.add_argument('--no-new-scheme', action='store_true', help='skip a subject that has no scheme yet (finish the others first)')
    ap.add_argument('--per-call', type=int, default=6, help='lessons asked in one request (free tier counts requests); failures are re-asked one by one')
    ap.add_argument('--year', type=int, default=2027)
    ap.add_argument('--term', type=int, default=0, help='only competency levels of this term (1, 2, 3)')
    ap.add_argument('--upto-week', type=int, default=0, help='only the periods taught in the first N weeks of each term (date order across subjects: run every scheme with 1, then 2, …)')
    ap.add_argument('--review', type=float, default=0.10, help='share of lessons sampled for teacher review')
    ap.add_argument('--key-file')
    ap.add_argument('--models', action='store_true', help='list models and exit')
    ap.add_argument('--check', action='store_true', help='validate saved lessons only (no AI)')
    ap.add_argument('--dry', action='store_true', help='print the first prompts, no AI')
    a = ap.parse_args()

    if a.models:
        for m in list_models(key_of(a)): print(m['name'].split('/')[-1], '·', m.get('displayName', ''))
        return
    if not a.scheme: ap.error('scheme id தேவை (எ.கா. g08-sci)')

    lib = json.loads(read_text(a, 'data/library.json'))
    ent = [s for s in lib.get('schemes', []) if s['id'] == a.scheme]
    if a.upto_week and not a.weekly:   # 28.12: whole term, unit by unit (week by week asked for 2–3 lessons a request instead of 6).
        if a.upto_week == 1: a.no_new_scheme = True   # the queue's first round finishes every subject that has a scheme; new subjects from the second round
        a.upto_week = 0
    if a.no_new_scheme and a.scheme in SOON: a.no_new_scheme = False
    redo = False
    if ent and a.scheme in REDO and a.repo and not (a.check or a.dry):
        m1 = (load_json(os.path.join(a.repo, ent[0]['file']), None) or {}).get('meta') or {}
        redo = 'Gemini' in str(m1.get('status') or '') and not m1.get('guide_chars') and not thin_pack(load_pack(a, a.scheme) or {'chunks': []})
        if redo: ent = []; a.no_new_scheme = False
    if not ent and a.no_new_scheme: print('%s · scheme இன்னும் இல்லை – பின்னர்' % a.scheme); return 0
    if not ent and not (a.check or a.dry):  # no scheme yet: Gemini makes it from the TG + textbook pack
        try: make_scheme(a, Gemini(key_of(a), [a.model] if a.model else pick_models(key_of(a)), a.rpm), a.scheme, a.year)
        except QuotaDay: print('\nஇன்றைய Gemini வரம்பு முடிந்தது – நாளை மீண்டும் ஓட்டுக.'); return 3
        lib = json.loads(read_text(a, 'data/library.json'))
        ent = [s for s in lib.get('schemes', []) if s['id'] == a.scheme]
        if redo: drop_old(a, a.scheme, a.out or os.path.join(a.repo, 'data', 'lessons', a.scheme))
    if not ent: sys.exit('library.json இல் «%s» scheme இல்லை' % a.scheme)
    sch = json.loads(read_text(a, ent[0]['file']))
    if sch.get('meta', {}).get('format') == 'module': sys.exit('module schemes இன்னும் ஆதரிக்கப்படவில்லை')
    m0, levels = sch['meta'], sch['levels']
    rules = read_text(a, 'data/prompt/rules-full.txt') + source_note(m0.get('subject'))
    if any([uniq_levels(levels), fix_tg(levels)]) and a.repo and not (a.check or a.dry):
        save_json(os.path.join(a.repo, ent[0]['file']), sch); print('%s: பாடத்திட்டக் கோப்பின் வடிவம் சீராக்கப்பட்டது' % a.scheme)
    pmin = 40  # circular 32/2026: 40-minute periods from 2027, reform grades included
    out = a.out or (os.path.join(a.repo, 'data', 'lessons', a.scheme) if a.repo else os.path.join('GuruPlan_library', a.scheme))
    os.makedirs(os.path.join(out, '_outline'), exist_ok=True)
    only = [x.strip() for x in a.only.split(',')] if a.only else None
    todo = [l for l in levels if (not only or any(o == l['lvl'] or o in re.split(r'\s*/\s*', l['lvl']) for o in only)) and (not a.term or int(l.get('term') or 1) == a.term)]
    cut = {}   # lvl → last period number needed by week --upto-week (periods run in scheme order through a term)
    if a.upto_week:
        for t in sorted({int(l.get('term') or 1) for l in levels}):
            tl = [l for l in levels if int(l.get('term') or 1) == t]
            allowed = -(-sum(int(l['periods']) for l in tl) * a.upto_week // TERM_WEEKS)
            s0 = 0
            for l in tl:
                cut[l['lvl']] = max(0, min(int(l['periods']), allowed - s0)); s0 += int(l['periods'])
        todo = [l for l in todo if cut.get(l['lvl'], 0) > 0]

        def missing(l):
            f = os.path.join(out, slug(l['lvl']) + '.json')
            d = load_json(f, None) or (load_json(os.path.join(a.repo, 'data', 'lessons', a.scheme, slug(l['lvl']) + '.json'), None) if a.repo else None)
            have = {int(x['n']) for x in (d or {}).get('lessons', []) if str(x.get('lvl', l['lvl'])) == str(l['lvl'])}
            return any(n not in have for n in range(1, cut[l['lvl']] + 1))
        if not (a.check or a.dry) and not any(missing(l) for l in todo):
            print('%s · வாரம் %d வரை முடிந்தது' % (a.scheme, a.upto_week)); return 0
    pk = load_pack(a, a.scheme)
    if thin_pack(pk) and not (a.check or a.dry) and 'Gemini' in str(m0.get('status') or ''):
        print('%s: ஆசிரியர் வழிகாட்டி ஸ்கேன் படிவம் – வாசிக்கக்கூடிய உரை இல்லை; பாடக்குறிப்புகள் ஊகத்தில் எழுதப்படமாட்டா' % a.scheme); return 0
    want = sum(cut.get(l['lvl'], int(l['periods'])) if a.upto_week else int(l['periods']) for l in todo)
    print('GuruPlan நூலகம் · %s · %d மட்டங்கள் · %d பாடவேளைகள் · %d நிமி → %s' % (a.scheme, len(todo), want, pmin, os.path.abspath(out)))

    if a.check:
        n, r = review(out, a.scheme, levels, pmin, a.review)
        print('சரிபார்ப்பு: %d பாடக்குறிப்புகள், மீளாய்வுக்கு %d → _review.md' % (n, r)); return

    if a.dry:
        l = todo[0]; comp, comp_t = comp_of(levels, l)
        meta = {'grade': m0['grade'], 'subject': m0['subject'], 'year': str(a.year), 'term': TERM_NAMES[int(l.get('term') or 1) - 1]}
        print(outline_prompt(m0, l, comp, comp_t)[:1500], '\n…\n'); print(lesson_prompt(meta, l, comp, comp_t, list(range(1, min(a.per_call, int(l['periods'])) + 1)), [], pmin, '[rules-full.txt]')[:3000]); return
    ai, st = None, {'made': 0, 'failed': 0, 'stop': ''}
    cnt = threading.Lock()

    def say(*x):
        with LOGLOCK: print(*x, flush=True)

    def level(l):
        comp, comp_t = comp_of(levels, l)
        term = int(l.get('term') or 1) - 1
        meta = {'subject': m0['subject'], 'grade': m0['grade'], 'year': str(a.year), 'term': TERM_NAMES[term], 'medium': 'தமிழ்', 'period_min': pmin,
                'source': 'GuruPlan நூலகம் · ' + (l.get('tg') or {}).get('pages', '')}
        fpath, opath = os.path.join(out, slug(l['lvl']) + '.json'), os.path.join(out, '_outline', slug(l['lvl']) + '.json')
        doc = load_json(fpath, None)
        if doc is None and a.repo:  # already published (e.g. written by Claude): start from the repo copy, never redo it
            doc = load_json(os.path.join(a.repo, 'data', 'lessons', a.scheme, slug(l['lvl']) + '.json'), None)
            if doc: save_json(fpath, doc)
        doc = doc or {'meta': meta, 'lessons': []}
        dlock = threading.Lock()
        N = int(l['periods'])
        outline = load_json(opath, None)
        if outline and len(outline) != N:   # scheme changed (e.g. AI scheme → TG scheme): old plan no longer fits
            say('   … %s: பழைய பாடவேளைத் திட்டம் (%d ≠ %d) – மீள' % (l['lvl'], len(outline), N))
            outline = None; doc['lessons'] = []
        doc['lessons'] = [x for x in doc['lessons'] if str(x.get('lvl', l['lvl'])) == str(l['lvl']) and 1 <= int(x['n']) <= N]
        have = {int(L['n']) for L in doc['lessons']}
        upto = cut.get(l['lvl'], N) if a.upto_week else N
        if all(n in have for n in range(1, upto + 1)) or STOP.is_set(): return
        if not outline:
            if STOP.is_set(): return
            say('▶ %s – பாடவேளைத் திட்டம் (%d)' % (l['lvl'], N))
            for _ in range(3):
                try:
                    txt, _fr, mdl = ai.ask(outline_prompt(m0, l, comp, comp_t))
                    o = jloads(txt)['periods']
                    if len(o) == N: outline = o; log(out, lvl=l['lvl'], outline_model=mdl); break
                    say('   … %s: %d பாடவேளைகள் வந்தன (தேவை %d) – மீள' % (l['lvl'], len(o), N))
                except (ValueError, KeyError) as e: say('   … %s outline பிழை: %s' % (l['lvl'], e))
            if not outline and STOP.is_set(): return
            if not outline:
                log(out, lvl=l['lvl'], err='outline')
                with cnt: st['failed'] += 1
                return
            save_json(opath, outline)
        words = ' '.join([l.get('lvl_t', ''), l.get('unit', ''), ' '.join((l.get('tg') or {}).get('lo') or []), (l.get('tg') or {}).get('concepts', '') or ''])
        ex = excerpt(pk, l['lvl'], words, {'tg': 8000, 'tb': 14000} if (l.get('tg') or {}).get('lo') or (l.get('tg') or {}).get('raw') else {'tg': 18000, 'tb': 14000, 'sy': 4000})

        def save(n, L, w, mdl):
            if w: L['_warn'] = w
            else: L.pop('_warn', None)
            with dlock:
                doc['meta'] = meta
                doc['lessons'] = sorted([x for x in doc['lessons'] if int(x['n']) != n] + [L], key=lambda x: int(x['n']))
                save_json(fpath, doc)
            with cnt: st['made'] += 1; k = st['made']
            log(out, lvl=l['lvl'], n=n, ok=True, warn=w, model=mdl)
            say('  ✓ %s பா.வே. %d/%d%s  [இம்முறை %d]' % (l['lvl'], n, N, ' (%d குறிப்பு)' % len(w) if w else '', k))

        def budget(k):  # how many more lessons --limit allows (None = no limit); False = stop
            with cnt:
                if STOP.is_set(): return False
                if a.limit and st['made'] >= a.limit: st['stop'] = '--limit அடைந்தது.'; STOP.set(); return False
                return min(k, a.limit - st['made']) if a.limit else k

        todo_n = [n for n in range(1, upto + 1) if n not in have]
        retry = []
        K = max(1, a.per_call)
        i = 0
        while i < len(todo_n):
            k = budget(K)
            if k is False: return
            chunk = todo_n[i:i + k]; i += len(chunk)
            if len(chunk) == 1: retry += chunk; continue
            got = {}
            try:
                txt, fr, mdl = ai.ask(lesson_prompt(meta, l, comp, comp_t, chunk, outline, pmin, rules, ex=ex))
                try: ls = parse(txt)['lessons']
                except ValueError:
                    ls = salvage(txt)
                    if not ls: raise
                    say('   … %s: வெட்டப்பட்ட பதிலிலிருந்து %d காப்பாற்றப்பட்டன' % (l['lvl'], len(ls)))
                for j, L in enumerate(ls):
                    try: n = int(L.get('n') or 0)
                    except (TypeError, ValueError): n = 0
                    if n not in chunk and j < len(chunk): n = chunk[j]
                    if n in chunk and n not in got: got[n] = L
            except (ValueError, KeyError, IndexError, TypeError, AttributeError) as e:
                say('   … %s பா.வே. %s: கூட்டுப் பதில் பிழை (%s) – தனித்தனியாக' % (l['lvl'], ', '.join(map(str, chunk)), str(e)[:60]))
            for n in chunk:
                L = got.get(n)
                if L is None: retry.append(n); continue
                try:
                    L = fix(mend_latex(L), meta, l, comp, comp_t, n); w = check(L, pmin) + foreign(L, a.scheme)
                except (KeyError, TypeError, AttributeError, ValueError):
                    retry.append(n); continue
                if [x for x in w if HARD.search(x)]: retry.append(n); continue
                save(n, L, w, mdl)
        for n in retry:
            if budget(1) is False: return
            problems, best, mdl = None, None, ''
            for tryno in range(3):
                try:
                    txt, fr, mdl = ai.ask(lesson_prompt(meta, l, comp, comp_t, n, outline, pmin, rules, problems, ex=ex))
                    L = fix(mend_latex(parse(txt)['lessons'][0]), meta, l, comp, comp_t, n)
                    w = check(L, pmin) + foreign(L, a.scheme)
                    if fr == 'MAX_TOKENS': w.append('பதில் வெட்டப்பட்டது (MAX_TOKENS)')
                except (ValueError, KeyError, IndexError, TypeError, AttributeError) as e:
                    L, w = None, ['JSON பிழை: %s' % e]
                hard = [x for x in w if HARD.search(x)]
                if L and (best is None or len(hard) < len(best[1])): best = (L, hard, w)
                if L and not hard: break
                problems = w
            if not best:
                say('  ✗ %s பா.வே. %d/%d' % (l['lvl'], n, N)); log(out, lvl=l['lvl'], n=n, err=problems)
                with cnt: st['failed'] += 1
                continue
            save(n, best[0], best[2], mdl)

    # ---- first pass: as few requests as possible (the free tier counts requests) ----
    #  1) all missing period plans of these levels together   2) six lessons a request, across neighbouring levels
    #  whatever is missing or faulty afterwards is made level by level (level() above), as before
    byl = {l['lvl']: l for l in todo}
    def fp(l): return os.path.join(out, slug(l['lvl']) + '.json')
    def op(l): return os.path.join(out, '_outline', slug(l['lvl']) + '.json')
    def metaof(l):
        return {'subject': m0['subject'], 'grade': m0['grade'], 'year': str(a.year), 'term': TERM_NAMES[int(l.get('term') or 1) - 1], 'medium': 'தமிழ்', 'period_min': pmin,
                'source': 'GuruPlan நூலகம் · ' + (l.get('tg') or {}).get('pages', '')}
    def holes(l):
        d = load_json(fp(l), None)
        if d is None and a.repo:
            d = load_json(os.path.join(a.repo, 'data', 'lessons', a.scheme, slug(l['lvl']) + '.json'), None)
            if d: save_json(fp(l), d)
        o = load_json(op(l), None)
        if o and len(o) != int(l['periods']): return None      # scheme changed: level() cleans up
        have = {int(x['n']) for x in (d or {}).get('lessons', []) if str(x.get('lvl', l['lvl'])) == str(l['lvl'])}
        return [n for n in range(1, (cut.get(l['lvl'], int(l['periods'])) if a.upto_week else int(l['periods'])) + 1) if n not in have]
    def plan_group(g):
        if STOP.is_set(): return
        say('▶ பாடவேளைத் திட்டம் – %d மட்டங்கள் ஒரே அழைப்பில்: %s' % (len(g), ', '.join(l['lvl'] for l in g)))
        txt, _fr, mdl = ai.ask(outlines_prompt(m0, [(l,) + tuple(comp_of(levels, l)) for l in g]))
        j = jloads(txt); arr = j.get('levels') if isinstance(j, dict) else j
        arr = [x for x in (arr or []) if isinstance(x, dict)]
        for i, l in enumerate(g):
            x = next((y for y in arr if str(y.get('lvl')).strip() == l['lvl']), arr[i] if len(arr) == len(g) and not arr[i].get('lvl') else None)
            o = (x or {}).get('periods')
            if isinstance(o, list) and len(o) == int(l['periods']) and all(isinstance(p, dict) for p in o): save_json(op(l), o); log(out, lvl=l['lvl'], outline_model=mdl)
    flock = threading.Lock()
    def lesson_group(g):
        if STOP.is_set(): return
        lvs = []
        for lv, _n in g:
            if lv not in lvs: lvs.append(lv)
        parts, f = [], {1: 1.0, 2: .75, 3: .6}[len(lvs)]
        for lv in lvs:
            l = byl[lv]; tg = l.get('tg') or {}
            words = ' '.join([l.get('lvl_t', ''), l.get('unit', ''), ' '.join(tg.get('lo') or []), tg.get('concepts', '') or ''])
            lim = {'tg': 8000, 'tb': 14000} if tg.get('lo') or tg.get('raw') else {'tg': 18000, 'tb': 14000, 'sy': 4000}
            parts.append((l,) + tuple(comp_of(levels, l)) + ([n for v, n in g if v == lv], load_json(op(l), []), excerpt(pk, lv, words, {k: int(v * f) for k, v in lim.items()})))
        txt, fr, mdl = ai.ask(multi_prompt(metaof(byl[lvs[0]]), parts, pmin, rules))
        try: ls = parse(txt)['lessons']
        except ValueError: ls = salvage(txt)
        got = {}
        for i, L in enumerate(ls):
            try: k = (str(L.get('lvl') or '').strip(), int(L.get('n') or 0))
            except (TypeError, ValueError, AttributeError): continue
            if k not in g and len(ls) == len(g): k = g[i]
            if k in g and k not in got: got[k] = L
        ok = 0
        for (lv, n), L in got.items():
            l = byl[lv]; comp, comp_t = comp_of(levels, l)
            try: L = fix(mend_latex(L), metaof(l), l, comp, comp_t, n); w = check(L, pmin) + foreign(L, a.scheme)
            except (KeyError, TypeError, AttributeError, ValueError): continue
            if [x for x in w if HARD.search(x)]: continue
            if w: L['_warn'] = w
            else: L.pop('_warn', None)
            with flock:
                d = load_json(fp(l), None) or {'meta': metaof(l), 'lessons': []}
                d['meta'] = metaof(l); d['lessons'] = sorted([x for x in d['lessons'] if int(x['n']) != n] + [L], key=lambda x: int(x['n'])); save_json(fp(l), d)
            with cnt: st['made'] += 1
            ok += 1; log(out, lvl=lv, n=n, ok=True, warn=w, model=mdl, batch=len(g))
        say('  ✓ ஒரே அழைப்பில் %d / %d பாடக்குறிப்புகள் (%s)  [இம்முறை %d]' % (ok, len(g), ', '.join('%s-%d' % x for x in g), st['made']))
    def first_pass(ex):
        need = [(l, holes(l)) for l in todo]; need = [(l, h) for l, h in need if h]
        noplan, g, s0 = [], [], 0
        for l, _h in need:
            if load_json(op(l), None): continue
            if g and (s0 + int(l['periods']) > 45 or len(g) >= 10): noplan.append(g); g, s0 = [], 0
            g.append(l); s0 += int(l['periods'])
        if g: noplan.append(g)
        def run(fn, gs):
            for f in [ex.submit(fn, g) for g in gs]:
                try: f.result()
                except QuotaDay: STOP.set(); raise
                except Exception as e: print('   … கூட்டு அழைப்பு தவறியது (%s) – தனித்தனியாக' % str(e)[:120])
        run(plan_group, noplan)
        for t in sorted({int(l.get('term') or 1) for l, _h in need}):
            run(lesson_group, groups_of([(l['lvl'], n) for l, h in need if int(l.get('term') or 1) == t and load_json(op(l), None) for n in h], max(1, a.per_call)))

    ai = None
    try:
        ai = Gemini(key_of(a), [a.model] if a.model else pick_models(key_of(a)), a.rpm)
        print('Model:', ai.model, ('(அடுத்து: %s)' % ', '.join(ai.models[1:4])) if len(ai.models) > 1 else '', '· ஒரே நேரத்தில்', a.workers)
        with ThreadPoolExecutor(max_workers=max(1, a.workers)) as ex:
            if not a.limit and len(byl) == len(todo):   # (a level number used twice in a scheme: the old way)
                try: first_pass(ex)
                except QuotaDay: st['stop'] = '\nஇன்றைய Gemini வரம்பு முடிந்தது – நாளை மீண்டும் ஓட்டுக (நிறுத்திய இடத்திலிருந்து தொடரும்).'
            futs = [ex.submit(level, l) for l in todo]
            for f in futs:
                try: f.result()
                except QuotaDay as e:
                    if not st['stop']: st['stop'] = '\nஇன்றைய Gemini வரம்பு (எல்லா model களிலும்) முடிந்தது – நாளை மீண்டும் ஓட்டுக (நிறுத்திய இடத்திலிருந்து தொடரும்).'; log(out, quota=str(e)[:200])
                    STOP.set()
                except Exception as e:  # one level's network / API failure must not stop the other levels
                    print('\n   ✗ ஒரு மட்டம் தவிர்க்கப்பட்டது (%s) – அடுத்த ஓட்டத்தில் மீள முயலும்' % str(e)[:120]); log(out, err=str(e)[:300])
                    with cnt: st['failed'] += 1
        if st['stop']: print(st['stop'])
    except KeyboardInterrupt:
        STOP.set(); print('\nநிறுத்தப்பட்டது – மீண்டும் ஓட்டினால் தொடரும்.')
    except Exception as e:
        STOP.set()
        import traceback
        with open(os.path.join(out, '_error.txt'), 'w', encoding='utf-8') as f:
            f.write(time.strftime('%Y-%m-%d %H:%M:%S') + ' · model ' + ((ai.model or '-') if ai else '-') + '\n' + traceback.format_exc())
        print('\nபிழை: %s\n(விபரம்: %s – Claude இடம் «done» என்க)' % (e, os.path.join(out, '_error.txt')))
    made, failed = st['made'], st['failed']
    quota = 'வரம்பு' in (st.get('stop') or '')
    n, r = review(out, a.scheme, levels, pmin, a.review)
    print('\nஇம்முறை: %d புதியவை, %d தோல்வி · மொத்தம் %d / %d · மீளாய்வுக்கு %d → %s' % (made, failed, n, sum(int(l['periods']) for l in levels), r, os.path.join(out, '_review.md')))
    if quota: return 3   # .bat: stop the queue, try again tomorrow


if __name__ == '__main__':
    sys.exit(main() or 0)
