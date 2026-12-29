#!/usr/bin/env python3
"""GuruPlan – daily watch for the 2027 Grade 2 and Grade 6 (new curriculum) materials, Tamil medium.

Uses the scanners of guruplan_downloader_v4.py (NIE teachers' guides, syllabuses, other materials; EPD textbooks).
First run: records what is already on the sites (the old Grade 6 books etc.) without downloading – except items whose
name says 2026/2027/new.  Every later run: anything NEW is downloaded into
    GuruPlan_library\\Grade 2 2027\\…   or   GuruPlan_library\\Grade 6 2027\\…
and listed in GuruPlan_library\\_watch\\NEW.txt (and in the run log), so it can be turned into schemes.
Runs once a day (later calls the same day exit at once).  Exit code is always 0 – it never stops the night run.

  py nie_watch.py --lib "E:\\...\\GuruPlan_library" [--downloader "E:\\...\\guruplan_downloader_v4.py"] [--grades 2 6] [--force]
"""
import argparse, datetime, importlib.util, json, os, re, sys

def load(p, d):
    try:
        with open(p, encoding='utf-8') as f: return json.load(f)
    except (OSError, ValueError): return d

def dump(p, o):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f: json.dump(o, f, ensure_ascii=False, indent=1)

RIES = 'https://edureformfact.moe.gov.lk/facts'
VERDICT = {'TRUE': '✔ உண்மை', 'FALSE': '✘ பொய்', 'MISLEADING': '⚠ தவறாக வழிநடத்துவது'}

def ries_records(html):
    """Verified Ledger (Ministry of Education RIES portal) → [{id, date, title, verdict, text, url}] – server-rendered <article> blocks."""
    import html as H
    def txt(x): return re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', ' ', x or ''))).strip()
    out = []
    for blk in re.findall(r'<article\b.*?</article>', html, re.S | re.I) or re.split(r'(?=EFC-\d{4}-\d{6})', html)[1:]:
        m = re.search(r'EFC-\d{4}-\d{6}', blk)
        if not m: continue
        a = re.search(r'<a[^>]+href="(/facts/[^"]+)"[^>]*>(.*?)</a>', blk, re.S | re.I)
        v = re.search(r'>\s*"?(TRUE|FALSE|MISLEADING)"?\s*<', blk)
        d = re.search(r'\b(\d{1,2}\s+[A-Z][a-z]+\s+20\d\d)\b', txt(blk))
        ps = [txt(x) for x in re.findall(r'<p\b[^>]*>(.*?)</p>', blk, re.S | re.I)]
        out.append({'id': m.group(0), 'date': d.group(1) if d else '', 'title': txt(a.group(2)) if a else '', 'verdict': v.group(1) if v else '',
                    'text': max(ps, key=len) if ps else '', 'url': 'https://edureformfact.moe.gov.lk' + a.group(1) if a else RIES})
    return out

def ries_watch(repo, wdir, today):
    """New Verified Ledger records → app «🔔 புதியவை» (data/news.json). First run: only records of the last 45 days."""
    import urllib.request
    try:
        req = urllib.request.Request(RIES, headers={'User-Agent': 'Mozilla/5.0 GuruPlan'})
        with urllib.request.urlopen(req, timeout=40) as r: html = r.read().decode('utf-8', 'replace')
    except Exception as e:
        return 'RIES: அடைய முடியவில்லை (%s)' % str(e)[:80]
    recs = ries_records(html)
    sp = os.path.join(wdir, 'ries_seen.json'); seen = load(sp, None); first = seen is None; seen = seen or {}
    new = []
    for r in recs:
        if r['id'] in seen: continue
        seen[r['id']] = today
        if first:
            try:
                if (datetime.date.today() - datetime.datetime.strptime(r['date'], '%d %B %Y').date()).days > 45: continue
            except ValueError: continue
        new.append(r)
    dump(sp, seen)
    if new and repo:
        np_ = os.path.join(repo, 'data', 'news.json'); nj = load(np_, {'items': []})
        have = {x.get('id') for x in nj.get('items', [])}
        for r in new:
            nid = 'ries-' + r['id']
            if nid in have: continue
            try: d = datetime.datetime.strptime(r['date'], '%d %B %Y').date().isoformat()
            except ValueError: d = today
            nj['items'].insert(0, {'id': nid, 'd': d, 'i': '🏛', 't': 'கல்வி அமைச்சு உறுதிப்படுத்தல்: ' + (VERDICT.get(r['verdict'], r['verdict']) or ''),
                                   's': (r['title'][:140] + ' – ' + r['text'][:200]).strip(' –'), 'go': r['url']})
        nj['items'] = nj['items'][:40]
        dump(np_, nj)
    return 'RIES உறுதிப்படுத்தல்கள்: %d பதிவுகள், %d புதியவை%s' % (len(recs), len(new), ' → app «🔔 புதியவை» இல்' if new and repo else '')


def is_fresh(t):
    """2027 material: a year 2026–2029 in the name, or «new» with no older year. NIE calls the 2015 books «(NEW)(2015)»."""
    if re.search(r'202[6-9]', t): return True
    if re.search(r'\b(19\d\d|20[01]\d|202[0-5])\b', t): return False
    return bool(re.search(r'\bnew\b|புதிய|නව', t, re.I))


def tidy_old(lib, wdir):
    """22.12 first run took NIE's «(NEW)(2015)» books for 2027 ones: move such files out of «Grade N 2027» into _watch\\old."""
    import shutil
    nf = os.path.join(wdir, 'NEW.txt')
    try:
        with open(nf, encoding='utf-8') as f: lines = [x.rstrip('\n') for x in f if x.strip()]
    except OSError: return 0
    keep, moved = [], 0
    for ln in lines:
        parts = ln.split(' · ')
        path = parts[-1] if len(parts) >= 4 else ''
        label = ' · '.join(parts[2:-1]) if len(parts) >= 4 else ln
        if path and not is_fresh(label):
            if os.path.exists(path):
                dst = os.path.join(wdir, 'old', os.path.basename(path)); os.makedirs(os.path.dirname(dst), exist_ok=True)
                try: shutil.move(path, dst); moved += 1
                except OSError: keep.append(ln); continue
                d = os.path.dirname(path)
                while os.path.basename(d) and not os.listdir(d) and os.path.normcase(os.path.abspath(d)) != os.path.normcase(os.path.abspath(lib)):
                    os.rmdir(d); d = os.path.dirname(d)
            continue
        keep.append(ln)
    with open(nf, 'w', encoding='utf-8') as f: f.write('\n'.join(keep) + ('\n' if keep else ''))
    seen = load(os.path.join(wdir, 'seen.json'), {})
    for k, v in seen.items():
        if not is_fresh(v.get('label', '') + ' ' + k): v['baseline'] = True
    dump(os.path.join(wdir, 'seen.json'), seen)
    return moved


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    ap = argparse.ArgumentParser()
    ap.add_argument('--lib', required=True)
    ap.add_argument('--downloader', default=os.path.join(here, '..', 'guruplan_downloader_v4.py'))
    ap.add_argument('--grades', nargs='*', default=['2', '6'])
    ap.add_argument('--force', action='store_true', help='run even if already run today')
    ap.add_argument('--repo', help='guruplan.lk clone: new RIES records go to data/news.json')
    a = ap.parse_args()
    today = datetime.date.today().isoformat()
    wdir = os.path.join(a.lib, '_watch')
    seenp, statep = os.path.join(wdir, 'seen.json'), os.path.join(wdir, 'state.json')
    state = load(statep, {})
    nold = tidy_old(a.lib, wdir)
    if nold: print('தரம் 2/6 தேடல்: «(NEW)(2015)» என்ற பழைய நூல்கள் %d «2027» folder இலிருந்து _watch\\old க்கு நகர்த்தப்பட்டன.' % nold)
    if a.repo:   # 📄 links for the app's paper centre (own 3-day rhythm; never stops the run)
        try:
            import papers_watch; print(papers_watch.watch(a.repo, force=a.force))
        except Exception as e: print('வினாத்தாள் இணைப்புகள்: %s' % str(e)[:160])
        try:
            import g06_fetch; print(g06_fetch.fetch(here, a.repo))
        except Exception as e: print('தரம் 6 நூல்கள்: %s' % str(e)[:160])
    if state.get('last') == today and not a.force:
        print('தரம் %s 2027 தேடல்: இன்று ஏற்கனவே பார்க்கப்பட்டது (%s).' % ('/'.join(a.grades), state.get('msg', ''))); return 0
    rmsg = ries_watch(a.repo, wdir, today); print(rmsg)
    if not os.path.exists(a.downloader):
        print('தரம் 2/6 தேடல்: guruplan_downloader_v4.py கிடைக்கவில்லை (%s)' % a.downloader); return 0
    try:
        spec = importlib.util.spec_from_file_location('gpdl', a.downloader); dl = importlib.util.module_from_spec(spec); spec.loader.exec_module(dl)
    except ImportError as e:
        print('தரம் 2/6 தேடல்: Python தொகுப்பு இல்லை (%s) – ஒருமுறை ஓட்டுக:  py -m pip install requests beautifulsoup4 pypdf' % e); return 0
    except Exception as e:
        print('தரம் 2/6 தேடல்: downloader ஏற்ற முடியவில்லை: %s' % str(e)[:200]); return 0

    from pathlib import Path
    grades = set(str(int(g)) for g in a.grades)
    tmp = Path(wdir) / 'scan'
    sess = dl.build_session()
    tasks, errs = [], []
    for cat in ('guides', 'syllabuses', 'other'):
        try: tasks += dl.collect_nie_pdfs(sess, cat, {'tamil'}, grades, tmp)
        except Exception as e: errs.append('NIE %s: %s' % (cat, str(e)[:120]))
    try: tasks += dl.collect_edupub_pdfs(sess, {'tamil'}, grades, tmp)
    except Exception as e: errs.append('EPD: %s' % str(e)[:120])

    seen = load(seenp, {})
    first = not seen
    new = []
    for url, dest in tasks:
        if url in seen: continue
        label = (getattr(dl, 'META', {}).get(dest) or ('', ''))[1]
        m = re.search(r'Grade (\d+)', str(dest))
        g = m.group(1) if m else ''
        if g not in grades: continue
        fresh = is_fresh(label + ' ' + url)
        seen[url] = {'first': today, 'label': label, 'grade': g, 'baseline': first and not fresh}
        if first and not fresh: continue
        new.append((url, dest, label, g))

    got = []
    for url, dest, label, g in new:
        try: rel = Path(dest).relative_to(tmp)
        except ValueError: rel = Path(Path(dest).name)
        parts = list(rel.parts)
        if parts and parts[0].startswith('Grade'): parts = parts[1:]
        target = Path(a.lib) / ('Grade %s 2027' % g) / Path(*parts) if parts else Path(a.lib) / ('Grade %s 2027' % g) / Path(dest).name
        try:
            st, msg = dl.download_pdf(sess, url, target)
            got.append('%s · தரம் %s · %s · %s' % (today, g, label or Path(dest).name, target))
        except Exception as e:
            errs.append('%s: %s' % (url, str(e)[:100]))
    dump(seenp, seen)
    if got:
        with open(os.path.join(wdir, 'NEW.txt'), 'a', encoding='utf-8') as f: f.write('\n'.join(got) + '\n')
    msg = ('முதல் ஓட்டம்: தளங்களில் உள்ள %d ஆவணங்கள் பதிவு செய்யப்பட்டன' % len(seen)) if first and not got else \
          ('🆕 %d புதிய ஆவணங்கள் கிடைத்தன!' % len(got)) if got else 'புதிதாக எதுவுமில்லை'
    dump(statep, {'last': today, 'msg': msg, 'scanned': len(tasks), 'errors': errs[:10]})
    print('தரம் %s 2027 தேடல் (NIE + EPD, தமிழ்): %s · பார்த்தவை %d' % ('/'.join(sorted(grades)), msg, len(tasks)))
    for x in got: print('   🆕 ' + x)
    if got: print('   → Claude இடம் «தரம் 2/6 ஆவணங்கள் வந்துவிட்டன» என்று சொல்லவும் – scheme கள் உருவாக்கப்படும்.')
    for e in errs[:5]: print('   … ' + e)
    return 0

if __name__ == '__main__':
    try: sys.exit(main())
    except Exception as e:   # never stop the night run
        print('தரம் 2/6 தேடல் பிழை: %s' % str(e)[:200]); sys.exit(0)
