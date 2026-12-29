"""Grade 6, new curriculum (reform): converted text of the NIE term-1 teachers' guides and modules → data/packs/g06-*.json
Source texts: <dir>/<subject>_<tg|tb>_*.txt (Unicode Tamil).  meta.reform = 1, meta.terms = [1]: only term 1 has been published in this set.
py build_g06.py TEXTDIR OUTDIR"""
import glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_packs as B
# id: subject name in js/subjects.js reform(), periods a week (circular 32/2026 §5; None = the guide's own time), code in the file names
S = {'tam': ('தமிழ் மொழியும் இலக்கியமும்', 5, 'tam'), 'eng': ('ஆங்கிலம்', 5, 'eng'), 'mat': ('கணிதம்', 5, 'mat'), 'sci': ('விஞ்ஞானம்', 5, 'sci'),
     'hpe': ('சுகாதாரமும் உடற்கல்வியும்', 2, 'hea'), 'tfl': ('வாழ்க்கைக்கான தொழினுட்பம்', 2, 'tfl'), 'civ': ('குடியியல் கல்வி', 1, 'civ'), 'geo': ('புவியியல்', 1, 'geo'), 'his': ('வரலாறு', 2, 'his'),
     'ict': ('தகவல் தொடர்பாடல் தொழினுட்பம்', 2, 'ict'), 'sin': ('சிங்களம் (இரண்டாம் தேசிய மொழி)', 1, 'sin'),
     'ent': ('முயற்சியாண்மையும் நிதியியல் அறிவும்', 1, 'ent'), 'sai': ('சைவநெறி', 2, 'sai'), 'cat': ('கத்தோலிக்கம்', 2, 'cat'), 'art': ('சித்திரம்', 3, 'art'), 'bha': ('நடனம்', 3, 'bha'),
     'lit': ('தமிழ் இலக்கிய நயம்', None, 'lit'), 'aqr': ('நீரியல் வளங்கள்', None, 'aqr'), 'coc': ('தென்னைக் கைத்தொழில்', None, 'coc'), 'tea': ('தேயிலைக் கைத்தொழில்', None, 'tea'), 'eet': ('மின் இலத்திரனியல் தொழினுட்பவியல்', None, 'eet')}
JUNK = re.compile(r'^(?:[\d\s.\-–|•iIvVxX]*|.{0,3})$')


def clean(t):
    t = t.replace('ா்', 'ர்').replace('ாி', 'ரி').replace('ாீ', 'ரீ').replace('ு+', 'ூ')   # this font draws ர and the ஊ sign with other glyphs
    t = re.sub(r'([A-Za-z]?)N(?=[\u0B80-\u0BFF])', r'\1', t)
    out, last = [], ''
    for l in t.splitlines():
        l = B.good_line(l)
        l = re.sub(r'(\S{3,}(?: \S+){0,6}) \1(?= |$)', r'\1', l or '')      # a heading drawn twice
        l = re.sub(r'\b(\d+) \1\b(?= [^\d])', r'\1', l) if re.search(r'மொடியு|தரம்', l) else l
        if JUNK.match(l) or l == last: continue
        out.append(l); last = l
    return out


def main(src, out):
    os.makedirs(out, exist_ok=True)
    for sid, (name, pw, code) in S.items():
        ch, src_, kinds = [], [], []
        for k in ('tg', 'tb'):
            for f in sorted(glob.glob(os.path.join(src, '%s_%s_*.txt' % (code, k)))):
                L = clean(open(f, encoding='utf-8').read()); n = sum(map(len, L))
                if n < 6000: continue
                cur, p = [], 1
                for l in L + [None]:
                    if l is None or sum(map(len, cur)) >= B.CHUNK:
                        if cur: ch.append({'k': k, 'p': p, 't': '\n'.join(cur)}); p += 1; cur = []
                    if l is not None: cur.append(l)
                kinds.append(k); src_.append({'k': k, 'name': 'தரம் 6 %s – %s (NIE, புதிய கலைத்திட்டம், தவணை 1)' % (name, 'ஆசிரியர் வழிகாட்டி' if k == 'tg' else 'மொடியூல்'), 'pages': p - 1})
        if not ch: print('  – g06-%s: வாசிக்கக்கூடிய உரை இல்லை' % sid); continue
        m = {'grade': '06', 'subject': name, 'kinds': sorted(set(kinds)), 'sources': src_, 'chars': sum(len(c['t']) for c in ch), 'reform': 1, 'terms': [1], 'pw': pw, 'ocr': sorted(set(kinds))}
        with open(os.path.join(out, 'g06-%s.json' % sid), 'w', encoding='utf-8', newline='\n') as f: json.dump({'meta': m, 'chunks': ch}, f, ensure_ascii=False, separators=(',', ':'))
        print('  ✓ g06-%s %s %s %d' % (sid, name, '+'.join(m['kinds']), m['chars']))


if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
