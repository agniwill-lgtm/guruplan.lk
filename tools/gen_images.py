#!/usr/bin/env python3
"""GuruPlan – படங்கள் (pictures for the library).

Library lessons name real objects as  {"type":"image","id":"sci-drum","desc":"…","labels":["A"]}.
The app shows a picture only when the picture bank  data/images/index.json  has that id – this tool fills the bank:
Gemini draws every missing picture as simple black-and-white line-art SVG → data/images/<id>.svg + index.json.

  py gen_images.py --repo "E:\\...\\guruplan.lk" [--lib "E:\\...\\GuruPlan_library"] [--limit 60] [--per-call 5]

Lessons are read from <repo>/data/lessons and (if given) <lib>/<scheme>/*.json. Uses the same key and models as gen_library.py
(gemini_key.txt next to this script or GEMINI_API_KEY). Stops quietly when today's free quota ends (exit 3) – run again tomorrow.
Python 3.8+, standard library only.
"""
import argparse, glob, json, os, re, sys

for s in (sys.stdout, sys.stderr):
    try: s.reconfigure(encoding='utf-8')
    except Exception: pass
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_library as G  # noqa: E402

BAD = re.compile(r'<script|<foreignObject|<iframe|\bon\w+\s*=|javascript:|xlink:href\s*=\s*"(?!#)|href\s*=\s*"(?!#)', re.I)


def figs_in(obj, out):
    if isinstance(obj, list):
        for x in obj: figs_in(x, out)
    elif isinstance(obj, dict):
        if obj.get('type') == 'image' and obj.get('id'): out.setdefault(obj['id'], obj)
        for k, v in obj.items():
            if k != 'meta': figs_in(v, out)


def prompt_g1(figs):
    """Grade 1: friendly flat colour pictures a 6-year-old recognises at once (the app prints them grey in B&W mode)."""
    items = [{'id': f['id'], 'desc': f.get('desc', ''), 'labels': f.get('labels') or []} for f in figs]
    return '\n'.join([
        'You are an illustrator for Sri Lankan Grade 1 activity books (NIE). Draw each picture below as a simple, friendly, FLAT COLOUR SVG that a class teacher can show children or copy on the board.',
        'Rules for every SVG:',
        '- <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">; white background; bold clear outlines (stroke="#222", 2–3 px) with flat fills in bright, distinct colours; no gradients, no images, no scripts, no external links.',
        '- Draw exactly what "desc" (Tamil) says: the right number of objects, their colours and positions; Sri Lankan setting and children (school uniform white) where people appear. Simple shapes, 20–90 elements.',
        '- Must still read clearly when printed in grey (different colours must also differ in lightness).',
        '- If "labels" are given, put each label in a small <text> (font-size 16, sans-serif) with a leader line. No other text, no title.',
        'Answer with ONE JSON object only: {"<id>": "<svg …>…</svg>", …} – one entry for every id below.', '',
        json.dumps(items, ensure_ascii=False, indent=1)])


def prompt(figs):
    if figs and all(f['id'].startswith('g1-') for f in figs): return prompt_g1(figs)
    items = [{'id': f['id'], 'desc': f.get('desc', ''), 'labels': f.get('labels') or [], 'subject_hint': f['id'].split('-')[0]} for f in figs]
    return '\n'.join([
        'You are an illustrator for Sri Lankan school textbooks (NIE). Draw each picture below as a clean, simple, accurate BLACK-AND-WHITE line-art SVG for printing on A4 lesson plans and worksheets.',
        'Rules for every SVG:',
        '- <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"> (other sizes allowed); white background; stroke="#000", stroke-width 1.5–2.5; fills only white, #fff, #ddd, #999 or #000; no gradients, no images, no scripts, no external links.',
        '- Scientifically / mathematically correct shapes and proportions, like a textbook diagram (not cartoon). Keep it simple: 15–80 elements.',
        '- If "labels" are given, put each label (exactly as given) in a small <text> (font-size 14–16, font-family sans-serif) with a thin leader line pointing to the correct part. No other text, no title.',
        '- The "desc" (Tamil) says what to draw.',
        'Answer with ONE JSON object only: {"<id>": "<svg …>…</svg>", …} – one entry for every id below.', '',
        json.dumps(items, ensure_ascii=False, indent=1)])


def clean(svg):
    t = str(svg or '')
    a, b = t.find('<svg'), t.rfind('</svg>')
    if a < 0 or b < a: return ''
    t = t[a:b + 6]
    if BAD.search(t): return ''
    if 'xmlns=' not in t[:200]: t = t.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"', 1)
    return t


def main():
    ap = argparse.ArgumentParser(description='GuruPlan pictures (picture bank)')
    ap.add_argument('--repo', required=True)
    ap.add_argument('--lib', help='GuruPlan_library folder (generator output) – its lessons are scanned too')
    ap.add_argument('--limit', type=int, default=60, help='pictures to draw in this run')
    ap.add_argument('--only', help='draw only ids with this prefix (e.g. g1- for Grade 1)')
    ap.add_argument('--per-call', type=int, default=5)
    ap.add_argument('--rpm', type=float, default=8)
    ap.add_argument('--model')
    ap.add_argument('--key-file')
    a = ap.parse_args()
    a.repo = os.path.abspath(a.repo)
    figs = {}
    files = glob.glob(os.path.join(a.repo, 'data', 'lessons', '*', '*.json'))
    if a.lib: files += [f for f in glob.glob(os.path.join(a.lib, '*', '*.json')) if not os.path.basename(f).startswith('_')]
    for f in files:
        try:
            with open(f, encoding='utf-8') as h: figs_in(json.load(h).get('lessons'), figs)
        except (OSError, ValueError): pass
    idir = os.path.join(a.repo, 'data', 'images'); os.makedirs(idir, exist_ok=True)
    ip = os.path.join(idir, 'index.json')
    try:
        with open(ip, encoding='utf-8') as h: index = json.load(h) or {}
    except (OSError, ValueError): index = {}
    todo = [figs[k] for k in sorted(figs, key=lambda k: (not k.startswith('g1-'), k)) if k not in index and re.match(r'^[a-z0-9][a-z0-9\-]{1,69}$', k)
            and (not a.only or k.startswith(a.only))]
    print('படங்கள்: பாடக்குறிப்புகளில் %d · ஏற்கனவே உள்ளவை %d · வரைய வேண்டியவை %d (இன்று %d வரை)' % (len(figs), len(index), len(todo), a.limit))
    todo = todo[:a.limit]
    if not todo: return 0
    key = G.key_of(a)
    ai = G.Gemini(key, [a.model] if a.model else G.pick_models(key), a.rpm)
    made = 0
    g1 = [f for f in todo if f['id'].startswith('g1-')]; rest = [f for f in todo if not f['id'].startswith('g1-')]
    parts = [g1[i:i + a.per_call] for i in range(0, len(g1), a.per_call)] + [rest[i:i + a.per_call] for i in range(0, len(rest), a.per_call)]
    for part in parts:
        try:
            txt, _, model = ai.ask(prompt(part), json_out=True)
        except G.QuotaDay:
            print('\nஇன்றைய Gemini வரம்பு முடிந்தது – நாளை மீண்டும் ஓட்டுக.'); break
        except Exception as e:  # noqa: BLE001
            print('  ✗', ', '.join(f['id'] for f in part), '-', str(e)[:200]); continue
        try: j = json.loads(txt[txt.find('{'): txt.rfind('}') + 1])
        except ValueError: j = {}
        for f in part:
            svg = clean(j.get(f['id']))
            if not svg: print('  ✗', f['id']); continue
            with open(os.path.join(idir, f['id'] + '.svg'), 'w', encoding='utf-8', newline='\n') as h: h.write(svg)
            index[f['id']] = {'src': 'data/images/%s.svg' % f['id'], 'ai': model}
            made += 1; print('  ✓', f['id'])
        with open(ip, 'w', encoding='utf-8', newline='\n') as h: json.dump(index, h, ensure_ascii=False, indent=1); h.write('\n')
    print('வரையப்பட்டவை: %d · இனி 3_veliyeedu.bat ஓட்டினால் app இல் தெரியும்.' % made)
    return 3 if made < len(todo) else 0


if __name__ == '__main__':
    sys.exit(main())
