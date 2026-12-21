#!/usr/bin/env python3
"""GuruPlan – Grade 1 (reform) activity guides, picture-first.

For each unit of a «primary» scheme (tools/tg_primary.py → data/schemes/g01-*.json + .raw.json) Gemini rewrites the NIE
TG activities as a clear guide a class teacher can follow at a glance: steps with minutes, what the teacher does, what the
children do, resources, words, the criteria to observe – and PICTURES: every step that needs one gets
  {"type":"image","id":"g1-<english-noun>","desc":"<exact Tamil description>","labels":[…]}   (drawn later by gen_images.py,
   until then the app shows a «📌 படத்தை இங்கே ஒட்டுக» box with the description and a 📷 button)
or {"type":"textbook","ref":"செயல்நூல் «…» பக். …"} when the picture is in the children's activity book.

  py gen_primary.py g01-tam --repo "E:\\...\\guruplan.lk" --out "E:\\...\\GuruPlan_library\\g01-tam" [--limit 5] [--dry] [--mock]

Output <out>/<unit>.json = {"meta":{format:"primary-guide",…},"lessons":[{one per activity}]} – publish.py copies it to
data/lessons/<scheme>/. Same key / models / quota handling as gen_library.py: exit 3 when today's free quota ends.
Python 3.8+, standard library only.
"""
import argparse, json, os, re, sys, threading
from concurrent.futures import ThreadPoolExecutor

for s in (sys.stdout, sys.stderr):
    try: s.reconfigure(encoding='utf-8')
    except Exception: pass
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_library as G  # noqa: E402

TEACHER_VERBS = 'வழிப்படுத்துவார், காட்டுவார், வினவுவார், கலந்துரையாடுவார், பாடுவார், கதை கூறுவார், சந்தர்ப்பமளிப்பார், பாராட்டுவார்'
CHILD_VERBS = 'அவதானிப்பர், கூறுவர், பாடுவர், விளையாடுவர், வரைவர், நிறந்தீட்டுவர், தெரிவு செய்வர், பங்குபற்றுவர், துலங்குவர்'


def prompt(meta, u, raw, minutes):
    acts = u.get('acts') or []
    n_act = max(1, min(8, len(acts) or round(minutes / 40)))
    return '\n'.join([
        'நீங்கள் இலங்கையின் ஆரம்பக் கல்வி (தரம் 1, 2026/27 புதிய சீர்திருத்தம்) நிபுணர். கீழே உள்ள NIE ஆசிரியர் வழிகாட்டிப் பகுதியை, ஒரு வகுப்பாசிரியர் ஒரு பார்வையில் விளங்கிக் கொண்டு வகுப்பில் நடத்தக்கூடிய «செயற்பாட்டு வழிகாட்டி» ஆக மாற்றுக.',
        '',
        'பாடம்: ' + meta['subject'] + ' · தரம் 1 · அலகு ' + str(u['code']) + ' – ' + u['title'],
        ('கற்றற்பேறு: ' + u['lo']) if u.get('lo') else '',
        'இந்த அலகுக்கான மொத்த நேரம்: ' + str(minutes) + ' நிமிடம் (வாரத்துக்கு ' + str(meta.get('weekly_min', '')) + ' நிமிடம்).',
        'ஆ.வ. இல் உள்ள செயற்பாடுகள்: ' + (json.dumps([{'code': a['code'], 't': a['t']} for a in acts], ensure_ascii=False) if acts else '(தலைப்புகள் தரப்படவில்லை – பகுதியிலிருந்து எடுக்குக)'),
        'செயலாற்றுகைத் தர நியமங்கள்: ' + json.dumps(u.get('standards') or [], ensure_ascii=False),
        '',
        'விதிகள்:',
        '1. மொழி: இலங்கைத் தமிழ் (கல்விசார்). ஆங்கிலப் பாடமாயின் வகுப்பில் சொல்லும் ஆங்கிலச் சொற்றொடர்களை ஆங்கிலத்திலேயே, விளக்கம் தமிழில்.',
        '2. ஆ.வ. இல் உள்ள செயற்பாடுகளையே பின்பற்றுக; புதியதைக் கண்டுபிடிக்க வேண்டாம். ஆனால் சொற்களைச் சுருக்கி, தெளிவான படிகளாக்குக.',
        '3. «lessons» இல் ஒரு செயற்பாட்டுக்கு ஒரு பொருள் – அதிகபட்சம் ' + str(n_act) + '. ஒவ்வொன்றின் "min" கூட்டுத்தொகை ≈ ' + str(minutes) + '.',
        '4. தரம் 1 – விளையாட்டு, பாடல், கதை, பொருள்களைக் கையாளல், அசைவு. ஒரு படி 5–15 நிமிடம். எழுத்து வேலை குறைவு.',
        '5. "t" = ஆசிரியர் செய்வது (' + TEACHER_VERBS + ' …); "s" = மாணவர் செய்வது (' + CHILD_VERBS + ' …) – விடைகளை எழுத வேண்டாம், செயலை எழுதுக.',
        '6. படங்கள் மிக முக்கியம் (ஆசிரியர் படத்தைப் பார்த்தே செயற்பாட்டை விளங்க வேண்டும்): ஒவ்வொரு செயற்பாட்டிலும் குறைந்தது 2 படிகளுக்கு "fig" இடுக.',
        '   - ஆசிரியர் காட்ட / தயாரிக்க வேண்டிய பொருள், மாணவர் செய்யும் செயல், விளையாட்டின் அமைப்பு → {"type":"image","id":"g1-<english-noun-words>","desc":"<தமிழில் துல்லியமான விபரம்: என்ன, எத்தனை, எந்த நிறம், எங்கே, யார் என்ன செய்கிறார்>","labels":[]}.',
        '     id: «g1-» + ஆங்கிலச் சிறு எழுத்துச் சொற்கள் இணைப்புக்குறியுடன் (g1-three-piles-of-leaves, g1-children-in-circle-clapping). ஒரே பொருளுக்கு ஒரே id.',
        '     desc: குழந்தைகள் நூல் போன்ற எளிய வண்ணப் படம் வரையத் தக்கவாறு – பொருள்களின் எண்ணிக்கை, வடிவம், நிறம், இட அமைவு. படத்தினுள் எழுத்து இல்லை.',
        '   - மாணவர் செயல்நூலில் உள்ள பக்கம் / படம் → {"type":"textbook","ref":"செயல்நூல் «<நூல்>» – <பக்கம் / பாடம்>"} (ஆ.வ. குறிப்பிட்டால் மட்டும்).',
        '7. "observe" = இச்செயற்பாட்டில் அவதானிக்கும் கணிப்பீட்டு நியதிகள் {"id":"x.y.z","t":"<நியதி – ஒரு சிறு வாக்கியம்>","how":"<எப்படி அவதானிப்பது>"} – ஆ.வ. இலக்கங்களைப் பயன்படுத்துக.',
        '   மதிப்பீடு புள்ளிகளால் அல்ல: «பாண்டித்தியம் அடைந்துள்ளார்» / «பாண்டித்தியத்திற்குத் தொலைவில் உள்ளார்». "help" = தொலைவில் உள்ளோருக்கான மாற்றுச் செயற்பாடு.',
        '8. "res" = வளங்கள் (சுற்றுப்புறத்தில் இலவசமாகப் பெறக்கூடியவை முதலில்); "vocab" = சொற்களஞ்சியம்; "prep" = வகுப்புக்கு முன் ஆசிரியர் தயாரிக்க வேண்டியவை.',
        '',
        'பதில்: ஒரே JSON பொருள் மட்டும்:',
        '{"lessons":[{"n":1,"act":"<ஆ.வ. செயற்பாட்டு இலக்கம்>","title":"…","min":40,"goal":"…","prep":["…"],"res":["…"],"vocab":["…"],'
        '"steps":[{"label":"…","min":10,"t":["…வார்."],"s":["…வர்."],"fig":{…}}],"observe":[{"id":"1.1.1","t":"…","how":"…"}],"help":"…","home":"<வீட்டில் பெற்றோருடன் செய்யக்கூடியது>"}]}',
        '',
        '=== ஆசிரியர் வழிகாட்டிப் பகுதி (' + u.get('pages', '') + ') ===',
        raw[:22000]])


ID = re.compile(r'^g1-[a-z0-9]+(?:-[a-z0-9]+){0,7}$')


def tidy_fig(f):
    if not isinstance(f, dict): return None
    if f.get('type') == 'image':
        i = re.sub(r'[^a-z0-9-]+', '-', str(f.get('id', '')).lower()).strip('-')
        if not i.startswith('g1-'): i = 'g1-' + i
        i = re.sub(r'-+', '-', i)[:70].strip('-')
        if not ID.match(i) or not f.get('desc'): return None
        return {'type': 'image', 'id': i, 'desc': str(f['desc'])[:400], 'labels': [str(x)[:20] for x in (f.get('labels') or [])][:6]}
    if f.get('type') == 'textbook' and f.get('ref'): return {'type': 'textbook', 'ref': str(f['ref'])[:200]}
    return None


def check(doc, minutes):
    probs = []
    ls = doc.get('lessons') if isinstance(doc, dict) else None
    if not ls: return None, ['«lessons» இல்லை']
    out = []
    for i, L in enumerate(ls, 1):
        steps = [s for s in (L.get('steps') or []) if isinstance(s, dict) and (s.get('t') or s.get('s'))]
        if not steps: probs.append('செயற்பாடு %d: படிகள் இல்லை' % i); continue
        figs = 0
        for s in steps:
            s['t'] = [str(x) for x in (s.get('t') or [])][:6]; s['s'] = [str(x) for x in (s.get('s') or [])][:6]
            s['min'] = int(s.get('min') or 0)
            f = tidy_fig(s.get('fig'))
            if f: s['fig'] = f; figs += 1
            else: s.pop('fig', None)
        L['steps'] = steps; L['n'] = i
        L['min'] = int(L.get('min') or sum(s['min'] for s in steps))
        L['observe'] = [o for o in (L.get('observe') or []) if isinstance(o, dict) and o.get('t')][:6]
        for k in ('prep', 'res', 'vocab'): L[k] = [str(x) for x in (L.get(k) or [])][:12]
        if figs == 0: probs.append('செயற்பாடு %d: படம் இல்லை' % i)
        out.append(L)
    tot = sum(L['min'] for L in out)
    if out and not (0.6 * minutes <= tot <= 1.4 * minutes): probs.append('நேரம் %d ≠ %d' % (tot, minutes))
    return out, probs


MOCK = {'lessons': [{'n': 1, 'act': '1.1', 'title': 'ஒலிகளைக் கேட்போம்', 'min': 60, 'goal': 'இயற்கை ஒலிகளைப் பெயரிடுவர்.', 'prep': ['ஒலிப்பதிவு'], 'res': ['ஒலிப்பதிவு'], 'vocab': ['ஒலி'],
                     'steps': [{'label': 'கதை', 'min': 20, 't': ['கதை கூறுவார்.'], 's': ['செவிமடுப்பர்.'], 'fig': {'type': 'image', 'id': 'G1 Rooster Crowing!', 'desc': 'சேவல் கூவுகிறது'}},
                               {'label': 'வெளியே', 'min': 40, 't': ['அழைத்துச் செல்வார்.'], 's': ['ஒலிகளைக் கேட்பர்.'], 'fig': {'type': 'image', 'id': 'g1-children-listening-outdoors', 'desc': 'மரத்தடியில் ஐந்து குழந்தைகள் காதைப் பொத்திக் கேட்கின்றனர்'}}],
                     'observe': [{'id': '1.1.1', 't': 'ஒலிகளைச் சரியாகப் பெயரிடுவார்', 'how': 'தனித்தனியாகக் கேட்டல்'}], 'help': 'ஒலி அட்டைகள்', 'home': 'வீட்டு ஒலிகள்'}]}


def main():
    ap = argparse.ArgumentParser(description='GuruPlan Grade 1 activity guides')
    ap.add_argument('scheme', help='g01-tam, g01-mat, g01-era, g01-isl, g01-aes, g01-eng, g01-sin')
    ap.add_argument('--repo', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--limit', type=int, default=0)
    ap.add_argument('--term', type=int, default=0, help='only units of this term')
    ap.add_argument('--upto-week', type=int, default=0, help='only units that start within the first N weeks of their term')
    ap.add_argument('--workers', type=int, default=3, help='units made at the same time')
    ap.add_argument('--rpm', type=float, default=8)
    ap.add_argument('--model'); ap.add_argument('--key-file')
    ap.add_argument('--dry', action='store_true', help='print the first prompt, no AI')
    ap.add_argument('--mock', action='store_true', help='test without AI (one fixed answer)')
    a = ap.parse_args()
    sd = os.path.join(a.repo, 'data', 'schemes')
    sch = G.load_json(os.path.join(sd, a.scheme + '.json'), None)
    if not sch or (sch.get('meta') or {}).get('format') != 'primary': sys.exit('primary scheme இல்லை: ' + a.scheme)
    raw = G.load_json(os.path.join(sd, sch['meta'].get('raw') or (a.scheme + '.raw.json')), {}) or {}
    os.makedirs(a.out, exist_ok=True)
    todo, start = [], {}
    for t in (1, 2, 3):   # minute at which each unit starts within its term
        m = 0
        for u in [x for x in sch['units'] if int(x['term']) == t]: start[(t, u['code'])] = m; m += int(u.get('minutes') or 60)
    wk = int(sch['meta'].get('weekly_min') or 60)
    for u in sch['units']:
        if a.term and int(u['term']) != a.term: continue
        if a.upto_week and start[(int(u['term']), u['code'])] >= wk * a.upto_week: continue
        f = os.path.join(a.out, G.slug(u['code']) + '.json')
        pub = os.path.join(a.repo, 'data', 'lessons', a.scheme, G.slug(u['code']) + '.json')
        if os.path.exists(f) or os.path.exists(pub): continue
        todo.append((u, f))
    print('%s: %d அலகுகள் இம்முறை%s' % (a.scheme, len(todo), (' (தவணை %d, வாரம் %d வரை)' % (a.term, a.upto_week)) if a.upto_week else ''))
    if not todo: return 0
    if a.dry: print(prompt(sch['meta'], todo[0][0], raw.get(todo[0][0]['code'], ''), todo[0][0]['minutes'])); return 0
    ai = None
    if not a.mock:
        key = G.key_of(a)
        ai = G.Gemini(key, [a.model] if a.model else G.pick_models(key), a.rpm)
    st = {'made': 0, 'quota': False}
    lock = threading.Lock()

    def one(u, f):
        with lock:
            if st['quota'] or (a.limit and st['made'] >= a.limit): return
        minutes = int(u.get('minutes') or 60)
        p = prompt(sch['meta'], u, raw.get(u['code'], ''), minutes)
        best, why = None, []
        for attempt in range(2):
            try:
                if a.mock: txt, mdl = json.dumps(MOCK, ensure_ascii=False), 'mock'
                else: txt, _fr, mdl = ai.ask(p + ('\n\nமுந்திய பதிலின் குறைகள் – திருத்துக: ' + '; '.join(why) if why else ''))
                ls, why = check(G.jloads(txt), minutes)
                if ls and (best is None or len(why) < best[2]): best = (ls, mdl, len(why), list(why))
                if ls and not why: break
            except G.QuotaDay as e:
                with lock:
                    if not st['quota']: print('இன்றைய வரம்பு: %s – நாளை தொடரும்.' % str(e)[:120])
                    st['quota'] = True
                G.STOP.set(); return
            except (ValueError, KeyError, RuntimeError) as e:
                why = ['JSON / பதில் பிழை: %s' % str(e)[:120]]
        if not best: print('  ✗ %s %s: %s' % (a.scheme, u['code'], '; '.join(why)), flush=True); return
        ls, mdl, _n, w = best
        for L in ls:
            L.update({'unit': u['code'], 'unit_name': u['title'], 'term': u['term']})
            if w: L['_warn'] = w
        G.save_json(f, {'meta': {'format': 'primary-guide', 'subject': sch['meta']['subject'], 'grade': '01', 'year': sch['meta'].get('year', '2027'),
                                 'medium': 'தமிழ்', 'unit': u['code'], 'source': sch['meta'].get('source', '') + ' · ' + u.get('pages', ''), 'model': mdl},
                        'lessons': ls})
        with lock: st['made'] += 1
        print('  ✓ %s %s – %d செயற்பாடுகள், %d படங்கள்%s' % (a.scheme, u['code'], len(ls), sum(1 for L in ls for s in L['steps'] if s.get('fig')), (' · ' + '; '.join(w)) if w else ''), flush=True)

    with ThreadPoolExecutor(max_workers=max(1, a.workers)) as ex:
        for fu in [ex.submit(one, u, f) for u, f in todo]:
            try: fu.result()
            except Exception as e: print('  ✗ ஒரு அலகு தவிர்க்கப்பட்டது (%s) – அடுத்த ஓட்டத்தில் மீள' % str(e)[:120], flush=True)
    print('%s: இம்முறை %d புதியவை' % (a.scheme, st['made']))
    return 3 if st['quota'] else 0


if __name__ == '__main__':
    sys.exit(main())
