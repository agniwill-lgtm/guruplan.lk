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


# NIE's own teachers' guides, Tamil, 2026/2027 editions (list: 1teachmore.lk/nie-teachers-guides-pdf, 02.01.2027)
NIE = {'2026/12': """Grade-1-Mother-Tongue-Tamil-Book-c Grade-1-Maths-T-Book-c Grade-1-ERA-T-Book-c Grade-1-Saivaneri-T-Book Grade-1-Islam-T-Book-c Grade-1-Catholicism-T-Book Grade-1-Christianity-T-Book Identification-of-Child-entering-to-Grade-1-Tamil
Grade-2-Tamil-Language-T-Book-cs Grade-2-Maths-T-Book Grade-2-ERA-T-Body-Rs Grade-2-Saivaneri-T-Book Grade-2-Islam-T-Book Grade-2-Catholicism-T-Book Grade-2-Christianity-T-Book
Grade-6-Tamil-Literature-T-Book-c Grade-6-Maths-T-Book Grade-6-Science-T-Book-s Grade-6-History-T-Book Grade-6-Geography-T-Book Grade-6-Civic-Education-T-Book Grade-6-ICT-T-Book-s Grade-6-Technology-for-Life-T-Book Grade-6-Entrepreneurship-T-Book
Grade-6-Global-Studies-T-Book-s Grade-6-Second-Language-T-Book-R Grade-6-Social-Services-T-Book Grade-6-Saivaneri-T-Book Grade-6-Islam-T-Book-c Grade-6-Catholicism-T-Book-c Grade-6-Christianity-T-Book-s Grade-6-Art-T-Book Grade-6-Bharatha-Natyam-T-Book-s
Grade-6-Drama-Theatre-T-Book-c Grade-6-Carnatic-Music-T-Book Grade-6-Aquatic-T-Book Grade-6-Coconut-Industry-T-Book Grade-6-Tea-Industry-T-Book Grade-6-Electrical-Electronic-T-Book Grade-6-Gem-Jewellery-T-Book""".split(),
       '2027/01': ['ICT_G10__TG_and_Syllabus_Tamil_Medium', 'Grade-11-ICT-Revised-TG-Tamil-medium']}


def fetch_nie(here):
    """→ <generator>/_nie_2027/*.pdf ; grade 2 first; stops after 3 failures in a row and goes on with the next run"""
    d = os.path.join(here, '_nie_2027'); os.makedirs(d, exist_ok=True); bad = n = 0
    L = sorted(((m, x) for m in NIE for x in NIE[m]), key=lambda t: (not t[1].startswith('Grade-2'), not t[1].startswith('Grade-6')))
    for m, x in L:
        f = os.path.join(d, x + '.pdf')
        if os.path.exists(f): n += 1; continue
        try:
            r = urllib.request.Request('https://www.nie.ac.lk/wp-content/uploads/%s/%s.pdf' % (m, x), headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(r, timeout=300) as u: b = u.read()
            if b[:5] != b'%PDF-': raise ValueError('PDF அல்ல')
            with open(f + '.part', 'wb') as h: h.write(b)
            os.replace(f + '.part', f); n += 1; bad = 0; time.sleep(3)
        except Exception as e:
            print('  NIE %s: %s' % (x, str(e)[:80])); bad += 1
            if bad == 3: break
    return 'NIE வழிகாட்டிகள்: %d / %d' % (n, len(L))


def fetch(here, repo=None):
    print(fetch_nie(here))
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
