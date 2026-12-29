"""Once: the grade 6 (new curriculum, term 1, Tamil) NIE documents that are pictures only → <generator>/_g06_pdf/*.pdf, to be OCR'd.
Public Drive copies linked for download from e-akaram.edu.lk. One file at a time; a file already here is skipped."""
import json, os, re, sys, time, urllib.request
F = {'civ_tg': '1ecJlbYDzZfeTcBSBN5D6aMwIybES3Az8', 'mat_tb': '1Wuju2s3dudRMBfiM6hty9MN0nOd9KBJX', 'sai_tb': '1NYsAOa0WjmKi72mfzDJ5QNj21W_BmULL', 'tfl_tb': '14-so7I-D3-eXBiGc8IROLZmN9s24sbli', 'geo_tb': '1bcl4muCrJ6u3KnWvnO4mnQDMb-ScIIve',
     'his_tb': '1XJVMbMBKp5cEFmF1PEG9k6GZG1okstHp', 'ict_tb': '1DpGgQtn7JOovFRDz55MCfZ7OjJpdgLGK', 'sin_tb': '1EVOnuYriFiG4EpS-yhEaU_uzx_R2DDTt', 'eet_tb': '1JWWVDyU-pUykcehV0yT09mzcrbyzdFjw', 'tea_tb': '1fPHlLVA2HZod3FWMm-i1-rCVlr1fLuSi',
     'coc_tb': '1FbN5QKwQBWO-t-u5Kc05LRPaB2tFugF8', 'eng_tb': '1y_6szRAteDUDod7aQkmfPJUGcNqtWwXp'}


def extra(repo):
    """documents that papers_watch found later (a new term, a missing subject): not in F and not among those already turned into packs"""
    try:
        with open(os.path.join(repo, 'data', 'papers.json'), encoding='utf-8') as f: L = [x for x in json.load(f)['items'] if x['o'] == 'ak']
        with open(os.path.join(repo, 'tools', 'g06_done.txt'), encoding='utf-8') as f: done = set(f.read().split())
    except (OSError, ValueError, KeyError): return {}
    out = {}
    for x in L:
        i = re.search(r'/d/([\w-]+)', x['u']).group(1)
        if i not in done and i not in F.values(): out['new_%s_t%d_%s' % ('tg' if x['c'] == 'guide' else 'tb', x.get('tm') or 1, i)] = i
    return out


def fetch(here, repo=None):
    F.update(extra(repo) if repo else {})
    d = os.path.join(here, '_g06_pdf'); os.makedirs(d, exist_ok=True); n = 0
    left = [k for k in F if not os.path.exists(os.path.join(d, k + '.pdf'))]
    for k in left:
        try:
            r = urllib.request.Request('https://drive.usercontent.google.com/download?id=%s&export=download&confirm=t' % F[k], headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(r, timeout=300) as u: b = u.read()
            if b[:5] != b'%PDF-': print('  g06 %s: PDF அல்ல' % k); continue
            with open(os.path.join(d, k + '.pdf'), 'wb') as f: f.write(b)
            n += 1; time.sleep(3)
        except Exception as e: print('  g06 %s: %s' % (k, str(e)[:80]))
    return 'தரம் 6 படிவ நூல்கள்: %d / %d' % (len(F) - len(left) + n, len(F))


if __name__ == '__main__': print(fetch(os.path.dirname(os.path.abspath(__file__))))
