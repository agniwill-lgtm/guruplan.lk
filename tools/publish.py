#!/usr/bin/env python3
"""GuruPlan – publish (வெளியீடு): library + packs → repo → GitHub Pages.

  py publish.py --repo C:\\GuruPlan\\guruplan.lk --lib "E:\\...\\GuruPlan_library" [--packs "E:\\...\\GuruPlan_packs"] [--push]

1) copies every finished level file  <lib>/<scheme>/<lvl>.json  →  <repo>/data/lessons/<scheme>/  (files starting with «_» are skipped;
   each lesson is checked with the generator's rules – lessons with hard problems are left out and listed);
2) copies packs  <packs>/*.json  →  <repo>/data/packs/  (built by build_packs.py);
3) rebuilds data/library.json «lessons» (scheme order) and «packs»;  4) bumps the service-worker cache (sw.js gp-vNN);
5) with --push: git add / commit / push (Git for Windows must be installed and signed in once).
Python 3.8+, standard library only.
"""
import argparse, glob, hashlib, json, os, re, shutil, subprocess, sys, urllib.parse, urllib.request

for s in (sys.stdout, sys.stderr):
    try: s.reconfigure(encoding='utf-8')
    except Exception: pass

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_library as G  # noqa: E402  (check / HARD rules)


def load(p, d=None):
    try:
        with open(p, encoding='utf-8') as f: return json.load(f)
    except (OSError, ValueError): return d


def dump(p, d, indent=1):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8', newline='\n') as f: json.dump(d, f, ensure_ascii=False, indent=indent); f.write('\n')


def copy_lessons(repo, lib):
    made, skipped = 0, []
    for sdir in sorted(glob.glob(os.path.join(lib, '*'))):
        sid = os.path.basename(sdir)
        if not os.path.isdir(sdir) or sid.startswith('_'): continue
        for f in sorted(glob.glob(os.path.join(sdir, '*.json'))):
            if os.path.basename(f).startswith('_'): continue
            d = load(f)
            if not d or not d.get('lessons'): continue
            if (d.get('meta') or {}).get('format') == 'primary-guide':   # Grade 1 activity guides (gen_primary.py): no period rules
                for L in d['lessons']: G.mend_latex(L)
                dump(os.path.join(repo, 'data', 'lessons', sid, os.path.basename(f)), d); made += len(d['lessons']); continue
            pm = int((d.get('meta') or {}).get('period_min') or 40)
            keep = []
            for L in d['lessons']:
                G.mend_lo(L)    # SMART: unobservable verbs → observable
                G.mend_latex(L)  # «\x0crac» → «\\frac» (lessons parsed before gen_library.jloads)
                G.fix_total(L)  # worksheet total = sum of question marks (older generator output)
                hard = [w for w in G.check(L, pm) if G.HARD.search(w)]
                if hard: skipped.append('%s %s/%s: %s' % (sid, L.get('lvl'), L.get('n'), '; '.join(hard)))
                else: keep.append(L)
            if not keep: continue
            d['lessons'] = keep
            dump(os.path.join(repo, 'data', 'lessons', sid, os.path.basename(f)), d)
            made += len(keep)
    return made, skipped


def share_url(repo):
    """shareUrl from js/config.js (the Apps Script inbox); '' when not set up."""
    try:
        with open(os.path.join(repo, 'js', 'config.js'), encoding='utf-8') as f: m = re.search(r"shareUrl:\s*'([^']*)'", f.read())
        return m.group(1).strip() if m else ''
    except OSError: return ''


def get_json(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'GuruPlan-publish'})
    with urllib.request.urlopen(req, timeout=60) as r: return json.loads(r.read().decode('utf-8'))


def slug(s): return re.sub(r'[^0-9A-Za-z.]+', '-', str(s)).strip('-') or 'x'


def import_shared(repo, lib):
    """Teachers' lessons from the library inbox → data/lessons/<scheme>/v/<lvl>~<id>.json (versions of a period).
       Same checks as our own lessons; the teacher's name and school are kept as credit. Returns (added, notes)."""
    url = share_url(repo)
    if not url: return 0, []
    try: items = (get_json(url + ('&' if '?' in url else '?') + 'list=1') or {}).get('items') or []
    except Exception as e: return 0, ['பகிர்வுப் பெட்டியை அடைய முடியவில்லை: %s' % str(e)[:120]]
    libj = load(os.path.join(repo, 'data', 'library.json'), {}) or {}
    cache = os.path.join(lib or os.path.join(repo, '..', 'GuruPlan_library'), '_shared'); os.makedirs(cache, exist_ok=True)
    added, notes, live = 0, [], set()
    for it in items:
        sid_ = re.sub(r'[^\w-]', '', str(it.get('id') or ''))
        if not sid_: continue
        live.add(sid_)
        cf = os.path.join(cache, sid_ + '.json')
        pkg = load(cf)
        if not pkg:
            try: r = get_json(url + ('&' if '?' in url else '?') + 'id=' + urllib.parse.quote(sid_))
            except Exception as e: notes.append('%s: %s' % (sid_, str(e)[:80])); continue
            if not r.get('ok'): continue
            pkg = r.get('pkg'); dump(cf, pkg)
        d = (pkg or {}).get('data') or {}
        m = d.get('meta') or {}
        sch = [x for x in libj.get('schemes', []) if str(x.get('grade', '')).lstrip('0') == str(m.get('grade', '')).lstrip('0') and str(x.get('subject', '')).strip() == str(m.get('subject', '')).strip()]
        if not sch: notes.append('%s: தரம் %s %s – scheme இல்லை' % (sid_, m.get('grade'), m.get('subject'))); continue
        sc = load(os.path.join(repo, sch[0]['file']), {}) or {}
        order = [l['lvl'] for l in sc.get('levels', [])]
        pm = int(m.get('period_min') or 40)
        by = {'name': str(pkg.get('teacher') or '')[:60], 'school': str(pkg.get('school') or '')[:80], 'district': str(pkg.get('district') or '')[:60], 'note': str(pkg.get('note') or '')[:200]}
        groups = {}
        for L in d.get('lessons') or []:
            if not isinstance(L, dict) or str(L.get('lvl')) not in order: continue
            G.mend_lo(L); G.mend_latex(L); G.fix_total(L)
            hard = [w for w in G.check(L, pm) if G.HARD.search(w)]
            if hard: notes.append('%s %s/%s: %s' % (sid_, L.get('lvl'), L.get('n'), '; '.join(hard)[:120])); continue
            groups.setdefault(str(L['lvl']), []).append(L)
        for lvl, ls in groups.items():
            meta = dict(m); meta.update({'variant': True, 'by': by, 'shared_id': sid_, 'source': 'ஆசிரியர் பகிர்வு – ' + (by['name'] or 'பெயரில்லை')})
            out = os.path.join(repo, 'data', 'lessons', sch[0]['id'], 'v', '%s~%s.json' % (slug(lvl), sid_[:12]))
            os.makedirs(os.path.dirname(out), exist_ok=True)
            dump(out, {'meta': meta, 'lessons': ls}); added += len(ls)
    # a share set to «no» later: its versions leave the library
    for f in glob.glob(os.path.join(repo, 'data', 'lessons', '*', 'v', '*~*.json')):
        if ((load(f, {}) or {}).get('meta') or {}).get('shared_id', '')[:12] not in {x[:12] for x in live}: os.remove(f)
    return added, notes


def copy_packs(repo, packs):
    n, dst = 0, os.path.join(repo, 'data', 'packs')
    os.makedirs(dst, exist_ok=True)
    for f in glob.glob(os.path.join(packs, '*.json')):
        shutil.copyfile(f, os.path.join(dst, os.path.basename(f))); n += 1
    return n


def rebuild(repo):
    libp = os.path.join(repo, 'data', 'library.json')
    lib = load(libp, {'version': 1, 'lessons': [], 'schemes': []})
    entries = []
    for s in lib.get('schemes', []):
        sch = load(os.path.join(repo, s['file']), {}) or {}
        order = [l['lvl'] for l in sch.get('levels', [])]
        per = {l['lvl']: int(l.get('periods') or 0) for l in sch.get('levels', [])}
        files = []
        for f in glob.glob(os.path.join(repo, 'data', 'lessons', s['id'], '*.json')):
            d = load(f, {}) or {}
            ls = d.get('lessons') or []
            if not ls: continue
            lvl = ls[0].get('lvl', '')
            if order and lvl not in order:   # left over from an older scheme of this subject (e.g. AI → TG scheme)
                print('   … %s/%s: மட்டம் «%s» இப்போதைய scheme இல் இல்லை – விடப்பட்டது' % (s['id'], os.path.basename(f), lvl)); continue
            ns = sorted(int(L.get('n') or 0) for L in ls)
            unit = ls[0].get('unit_name') or ls[0].get('lvl_t') or ''
            tot = per.get(lvl, len(ns))
            files.append((order.index(lvl) if lvl in order else 999, {
                'file': 'data/lessons/%s/%s' % (s['id'], os.path.basename(f)),
                'title': '%s · %s (பா.வே. %s)' % (lvl, unit[:60], len(ns) if len(ns) >= tot else '%d/%d' % (len(ns), tot)),
                'grade': s['grade'], 'subject': s['subject'], 'lvl': lvl, 'n': ns}))
        entries += [e for _, e in sorted(files, key=lambda x: x[0])]
    # teachers' versions (பதிப்புகள்) come after all our own lessons, so the library's own stays the default
    variants = []
    for s in lib.get('schemes', []):
        for f in sorted(glob.glob(os.path.join(repo, 'data', 'lessons', s['id'], 'v', '*.json'))):
            d = load(f, {}) or {}
            ls = d.get('lessons') or []
            if not ls: continue
            by = (d.get('meta') or {}).get('by') or {}
            variants.append({'file': 'data/lessons/%s/v/%s' % (s['id'], os.path.basename(f)), 'title': '%s · 👩‍🏫 %s' % (ls[0].get('lvl', ''), by.get('name') or 'ஆசிரியர்'),
                             'grade': s['grade'], 'subject': s['subject'], 'lvl': ls[0].get('lvl', ''), 'n': sorted(int(L.get('n') or 0) for L in ls), 'variant': True, 'by': by.get('name', '')})
    old = [e for e in lib.get('lessons', []) if not e.get('grade')]  # built-in samples without grade
    lib['lessons'] = old + entries + variants
    pk = []
    for f in sorted(glob.glob(os.path.join(repo, 'data', 'packs', '*.json'))):
        d = load(f, {}) or {}
        m = d.get('meta') or {}
        if m.get('grade'): pk.append({'file': 'data/packs/' + os.path.basename(f), 'grade': m['grade'], 'subject': m.get('subject', ''), 'kinds': m.get('kinds', []), 'chars': m.get('chars', 0)})
    lib['packs'] = pk
    dump(libp, lib)
    return len(entries), sum(len(e['n']) for e in entries), len(pk)


def bump_sw(repo):
    p = os.path.join(repo, 'sw.js')
    with open(p, encoding='utf-8') as f: t = f.read()
    m = re.search(r"gp-v(\d+)", t)
    if not m: return None
    v = 'gp-v%d' % (int(m.group(1)) + 1)
    with open(p, 'w', encoding='utf-8', newline='\n') as f: f.write(t.replace(m.group(0), v, 1))
    return v


def git(repo, *a):
    return subprocess.run(['git', '-C', repo] + list(a), capture_output=True, text=True, encoding='utf-8', errors='replace')


def main():
    ap = argparse.ArgumentParser(description='GuruPlan publish')
    ap.add_argument('--repo', required=True, help='local clone of guruplan.lk')
    ap.add_argument('--lib', help='GuruPlan_library folder (generator output)')
    ap.add_argument('--packs', help='GuruPlan_packs folder (build_packs.py output)')
    ap.add_argument('--push', action='store_true', help='git commit + push')
    a = ap.parse_args()
    if a.push:
        r = git(a.repo, 'pull', '--rebase', '--autostash')
        if r.returncode: print('git pull error / பிழை:\n' + r.stderr[-800:])
    made, skipped = copy_lessons(a.repo, a.lib) if a.lib else (0, [])
    nsh, shn = import_shared(a.repo, a.lib)
    if nsh or shn: print('👩‍🏫 ஆசிரியர் பகிர்வுகள்: %d பதிப்புகள்' % nsh + ('' if not shn else '\n   ' + '\n   '.join(shn[:20])))
    npk = copy_packs(a.repo, a.packs) if a.packs and os.path.isdir(a.packs) else 0
    ne, nl, np_ = rebuild(a.repo)
    v = bump_sw(a.repo)
    print('Lessons copied: %d · packs: %d · library: %d files / %d lessons / %d packs · %s' % (made, npk, ne, nl, np_, v))
    print('பாடக்குறிப்புகள் நகலெடுக்கப்பட்டன: %d · பொதிகள்: %d · library.json: %d கோப்புகள் / %d பாடக்குறிப்புகள் / %d பொதிகள் · %s' % (made, npk, ne, nl, np_, v))
    if skipped:
        print('\nவிலக்கப்பட்டவை (பிழை – generator ஐ மீண்டும் ஓட்டினால் மீள உருவாகும்):'); [print('  - ' + s) for s in skipped]
    if a.push:
        # app files too: updates that Claude places in this folder (js, css, guide …) go out with the library
        paths = [x for x in ('data', 'sw.js', 'index.html', 'privacy.html', 'js', 'css', 'img', 'fonts', 'tools', 'help', 'manifest.webmanifest', 'README.md') if os.path.exists(os.path.join(a.repo, x))]
        git(a.repo, 'add', '-A', *paths)
        r = git(a.repo, 'commit', '-m', 'Update: %d lessons, %d packs (publish.py)' % (nl, np_))
        if r.returncode and 'nothing to commit' in (r.stdout + r.stderr): print('No changes - nothing to publish (மாற்றம் இல்லை).'); return 0
        r = git(a.repo, 'push')
        if r.returncode: print('git push error / பிழை:\n' + r.stderr[-1200:]); return 1
        print('OK - PUBLISHED. ✓ வெளியிடப்பட்டது – சில நிமிடங்களில் https://agniwill-lgtm.github.io/guruplan.lk/ இல் தெரியும்.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
