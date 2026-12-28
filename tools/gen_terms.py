#!/usr/bin/env python3
"""GuruPlan – கலைச்சொற்கள் (glossary) for the term scheme: 4–6 Tamil – English terms per unit.

  py gen_terms.py --repo ..\\guruplan.lk [--only g09-mat] [--limit 10] [--dry]

One Gemini call per subject scheme (all units at once), only for schemes without a terms file or with units
still missing.  Output: <repo>/data/terms/<scheme-id>.json  {"meta": {...}, "terms": {"<lvl>": [["தமிழ்", "English"], ...]}}
The app's term scheme (தவணைக் குறிப்பு) shows them in each unit's header row.
Key: GEMINI_API_KEY, or gemini_key.txt next to this script (never in the repo) – same as gen_library.py.
Exit 3 = the day's Gemini quota is used up (the queue .bat stops there, like the other generators).
"""
import argparse, glob, json, os, re, sys, time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_library as G  # Gemini client, model choice, key, JSON repair


def schemes(repo, only):
    out = []
    for f in sorted(glob.glob(os.path.join(repo, 'data', 'schemes', 'g*.json'))):
        sid = os.path.basename(f)[:-5]
        if sid.endswith('.raw') or re.match(r'g0[12]-', sid): continue          # Grade 1–2 reform guides: no scheme units
        if only and sid not in only: continue
        try:
            with open(f, encoding='utf-8') as h: d = json.load(h)
        except Exception: continue
        if not d.get('levels') or (d.get('meta') or {}).get('format') == 'module': continue
        out.append((sid, d))
    return out


def prompt(meta, levels):
    units = '\n'.join('- %s | %s | %s' % (l.get('lvl'), l.get('unit') or '', (l.get('lvl_t') or '')[:160]) for l in levels)
    return ('நீங்கள் இலங்கைத் தமிழ்மொழிப் பாடசாலை ஆசிரியர். தரம் %s %s பாடத்தின் கீழ்வரும் ஒவ்வொரு அலகுக்கும், '
            'பாடநூலிலும் ஆசிரியர் வழிகாட்டியிலும் பயன்படும் 4–6 முக்கிய கலைச்சொற்களைத் (இலங்கைத் தமிழ் – ஆங்கிலம்) தருக. '
            'NIE / கல்வி வெளியீட்டுத் திணைக்களத்தின் கலைச்சொல் வழக்கையே பின்பற்றுக (எ.கா. «செம்பக்கம் – Hypotenuse», «தொடைப்பிரிவு – Subset»). '
            'பொதுச் சொற்கள் வேண்டாம்; அந்த அலகுக்கே உரிய சொற்கள் மட்டும்.\n\nஅலகுகள் (மட்டம் | அலகு | தேர்ச்சி மட்டம்):\n%s\n\n'
            'JSON மட்டும்: {"<மட்டம் – மேலே உள்ளபடியே>": [["தமிழ்ச் சொல்", "English term"], ...], ...}'
            % (meta.get('grade', ''), meta.get('subject', ''), units))


def read_terms(got, lv):
    """{lvl: [[ta, en], …]} out of any shape the model used: «1.1 | அலகு …» as the key, {"terms": {…}}, [{"lvl": …, "terms": […]}], [{"1.1": […]}]"""
    out = {}
    def key(k):
        k = str(k).strip()
        if k in lv: return k
        m = re.search(r'\d+(?:\.\d+)*', k)
        return m.group(0) if m and m.group(0) in lv else None
    def pair(x):
        if isinstance(x, dict): x = [v for v in x.values() if isinstance(v, str)]
        elif isinstance(x, str): x = re.split(r'\s+[–—-]\s+', x, maxsplit=1)
        return [str(x[0]).strip(), str(x[1]).strip()] if isinstance(x, (list, tuple)) and len(x) >= 2 and str(x[0]).strip() else None
    def add(k, v):
        ps = [p for p in map(pair, v) if p][:6]
        if ps and k not in out: out[k] = ps
    def walk(o):
        if isinstance(o, list):
            for x in o: walk(x)
        elif isinstance(o, dict):
            idk = next((key(v) for v in o.values() if isinstance(v, (str, int, float)) and key(v)), None)
            for k, v in o.items():
                kk = key(k)
                if isinstance(v, list) and (kk or idk): add(kk or idk, v)
                elif isinstance(v, dict) and kk: add(kk, [[a, b] for a, b in v.items() if isinstance(b, str)])
                elif isinstance(v, (list, dict)): walk(v)
    walk(got)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--repo', required=True)
    ap.add_argument('--only', nargs='*')
    ap.add_argument('--limit', type=int, default=12, help='schemes per run (one Gemini call each)')
    ap.add_argument('--key-file'); ap.add_argument('--model'); ap.add_argument('--rpm', type=int, default=8)
    ap.add_argument('--dry', action='store_true', help='list what would be asked, no Gemini call')
    a = ap.parse_args()
    outdir = os.path.join(a.repo, 'data', 'terms'); os.makedirs(outdir, exist_ok=True)
    todo = []
    for sid, d in schemes(a.repo, a.only):
        p = os.path.join(outdir, sid + '.json')
        have = G.load_json(p, {}).get('terms', {}) if os.path.exists(p) else {}
        miss = [l for l in d['levels'] if not have.get(str(l.get('lvl')))]
        if miss: todo.append((sid, d, p, have, miss))
    print('கலைச்சொற்கள்: %d பாடங்களில் அலகுகள் இல்லை' % len(todo))
    if not todo or a.dry:
        for t in todo: print('  ', t[0], len(t[4]), 'அலகுகள்')
        return 0
    ai = G.Gemini(G.key_of(a), [a.model] if a.model else G.pick_models(G.key_of(a), lite=True), a.rpm)
    done = 0
    for sid, d, p, have, miss in todo[:a.limit]:
        try:
            txt, fin, model = ai.ask(prompt(d.get('meta') or {}, miss))
            got = G.jloads(txt)
        except G.QuotaDay as e:
            print('   ✗ இன்றைய Gemini (lite) வரம்பு:', e); return 0   # the lessons use other models: go on with them
        except Exception as e:
            print('   ✗', sid, str(e)[:200]); continue
        lv = {str(l.get('lvl')): l for l in miss}
        n = 0
        for k, pairs in read_terms(got, lv).items(): have[k] = pairs; n += 1
        if not n: print('   … பதில் வடிவம் புரியவில்லை:', re.sub(r'\s+', ' ', txt or '')[:300])
        G.save_json(p, {'meta': {'scheme': sid, 'grade': (d.get('meta') or {}).get('grade'), 'subject': (d.get('meta') or {}).get('subject'),
                                 'made': time.strftime('%Y-%m-%d'), 'model': model, 'note': 'AI (Gemini) – NIE கலைச்சொற்களுடன் சரிபார்க்க'}, 'terms': have})
        print('   ✓ %s: %d / %d அலகுகள் (%s)' % (sid, n, len(miss), model)); done += 1
    print('முடிந்தது: %d பாடங்கள்' % done)
    return 0


if __name__ == '__main__':
    sys.exit(main() or 0)
