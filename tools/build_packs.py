#!/usr/bin/env python3
"""GuruPlan – TG + textbook packs (பொதிகள்): one JSON per grade + subject with the Tamil Teachers' Guide, textbook and syllabus text,
cut into page chunks. The app picks the chunks that match the chosen competency level / lesson and sends them to Gemini with the
prompt, so generated lessons follow the NIE syllabus.

  py build_packs.py "E:\\ALL EDUCATION RESOURESes\\GuruPlan_text" OUT_DIR [--grades 7,8,9,10,11]

input layout (guruplan_downloader_v4 + extraction): <text>/Grade N/<Subject folder>/{Teachers Guide,Textbook,Syllabus}/Tamil/*.txt
(«===== பக்கம் / Page N =====» page markers). _Older editions, Other Resources, Sinhala / English folders are skipped.
out: OUT_DIR/g08-geo.json  {meta:{grade, subject, kinds, sources, chars}, chunks:[{k:'tg'|'tb'|'sy', p:page, t:text}]}
Python 3.8+, standard library only.
"""
import argparse, glob, json, os, re, sys

for s in (sys.stdout, sys.stderr):
    try: s.reconfigure(encoding='utf-8')
    except Exception: pass

# folder → (id, Tamil subject name as in js/subjects.js)
SUBJ = {
    'Mathematics': ('mat', 'கணிதம்'), 'Science': ('sci', 'விஞ்ஞானம்'), 'Geography': ('geo', 'புவியியல்'), 'History': ('his', 'வரலாறு'),
    'Civic Education': ('civ', 'குடியியல் கல்வி'), 'Health and Physical Education': ('hpe', 'சுகாதாரமும் உடற்கல்வியும்'),
    'ICT': ('ict', 'தகவல் தொடர்பாடல் தொழினுட்பம்'), 'PTS': ('pts', 'செயன்முறைத் தொழினுட்பத் திறன்கள்'), 'Tamil': ('tam', 'தமிழ்'),
    'Second National Language': ('sin', 'சிங்களம் (இரண்டாம் மொழி)'), 'English': ('eng', 'ஆங்கிலம்'),
    'Religion - Saivism': ('sai', 'சைவநெறி'), 'Religion - Islam': ('isl', 'இஸ்லாம்'), 'Religion - Catholicism': ('cat', 'கத்தோலிக்கம்'),
    'Religion - Christianity': ('chr', 'கிறிஸ்தவம்'), 'Aesthetic - Art': ('art', 'சித்திரம்'), 'Aesthetic - Music': ('mus', 'சங்கீதம்'),
    'Aesthetic - Dancing': ('dan', 'நடனம்'), 'Aesthetic - Bharatha Natyam': ('bha', 'நடனம் – பரதநாட்டியம்'), 'Aesthetic - Drama': ('dra', 'நாடகமும் அரங்கியலும்'),
    'Business and Accounting': ('bac', 'வணிகமும் கணக்கீட்டுக் கல்வியும்'), 'Entrepreneurship': ('ent', 'தொழில்முனைவுக் கல்வி'),
    'Economics': ('hec', 'மனைப் பொருளியல்'), 'Agriculture': ('agr', 'விவசாயமும் உணவுத் தொழினுட்பமும்'),
    'Communication and Media': ('med', 'தொடர்பாடலும் ஊடகக் கற்கையும்'), 'Literature': ('lit', 'தமிழ் இலக்கிய நயம்'),
    'Religion - Buddhism': ('bud', 'பௌத்தம்'), 'Home Economics': ('hec', 'மனைப் பொருளியல்'),
    # primary (grades 3–5, current curriculum)
    'ERA': ('env', 'சுற்றாடல் சார்ந்த செயற்பாடுகள்'),
    # Advanced Level (grades 12–13) – names as in js/subjects.js
    'Combined Mathematics': ('cmt', 'இணைந்த கணிதம்'), 'Physics': ('phy', 'பௌதிகவியல்'), 'Chemistry': ('che', 'இரசாயனவியல்'),
    'Biology': ('bio', 'உயிரியல்'), 'Accounting': ('acc', 'கணக்கீடு'), 'Business Studies': ('bus', 'வணிகக் கல்வி'),
    'Business Statistics': ('bss', 'வணிகப் புள்ளிவிபரவியல்'), 'Political Science': ('pol', 'அரசியல் விஞ்ஞானம்'),
    'Logic and Scientific Method': ('log', 'அளவையியலும் விஞ்ஞானமுறையும்'), 'Engineering Technology': ('egt', 'பொறியியல் தொழினுட்பம்'),
    'Bio Systems Technology': ('bst', 'உயிர் முறைமைகள் தொழினுட்பம்'), 'Science for Technology': ('sft', 'தொழினுட்பத்துக்கான விஞ்ஞானம்'),
    'General English': ('gen', 'பொது ஆங்கிலம்'),
}
# the same folder means another subject at Advanced Level
SUBJ_AL = {'Economics': ('eco', 'பொருளியல்'), 'Agriculture': ('agr', 'விவசாய விஞ்ஞானம்'), 'Religion - Islam': ('isn', 'இஸ்லாமிய நாகரிகம்'),
           'Religion - Saivism': ('hin', 'இந்து நாகரிகம்'), 'Religion - Christianity': ('chn', 'கிறிஸ்தவ நாகரிகம்'), 'Home Economics': ('hec', 'மனைப் பொருளியல்')}
KIND = {'Teachers Guide': 'tg', 'Textbook': 'tb', 'Syllabus': 'sy'}
# files that sit in the wrong subject folder, or are another subject's book (matched on the file name)
SKIP_NAME = re.compile(r'Design|Electronic|Construction|Aquatic|Caranatic|Oriental|Western|syllabus only|Workbook', re.I)
PAGE = re.compile(r'^===== பக்கம் / Page (\d+) =====\s*$', re.M)
TA = re.compile(r'[\u0B80-\u0BFF]')
CHUNK = 3500   # characters per chunk (≈ 1–2 printed pages)


def good_line(l):
    l = l.strip()
    if len(l) < 3 or re.search(r'(சூ){3,}|/ப\d|(.)\2{6,}', l): return ''   # font-map noise
    l = re.sub(r'(.{3,40}?)\1{2,}', r'\1', l)        # bold text extracted 3–5 times
    l = re.sub(r'(\d)\s?மூ', r'\1%', l)               # Bamini «மூ» = %
    ta = len(TA.findall(l)); al = sum(c.isalnum() for c in l)
    if ta < 2 and not re.search(r'[A-Za-z]{3}|\d|[\u0600-\u06FF\u0D80-\u0DFF]{3}', l): return ''
    if al < len(l) * 0.45: return ''          # Bamini / symbol noise
    return re.sub(r'\s+', ' ', re.sub('\u0bcd{2,}', '\u0bcd', l))


def pages(path):
    with open(path, encoding='utf-8', errors='replace') as f: t = f.read()
    parts = PAGE.split(t)
    out = []
    for i in range(1, len(parts) - 1, 2):
        p, body = int(parts[i]), parts[i + 1]
        lines = [x for x in (good_line(l) for l in body.splitlines()) if x]
        txt = '\n'.join(lines)
        if len(TA.findall(txt)) >= 60: out.append((p, txt))
    if not out and t.strip():  # no page markers
        lines = [x for x in (good_line(l) for l in t.splitlines()) if x]
        out = [(0, '\n'.join(lines))]
    return out


def chunks(kind, pgs):
    out, cur, p0 = [], [], None
    for p, t in pgs:
        if p0 is None: p0 = p
        cur.append(t)
        if sum(len(x) for x in cur) >= CHUNK:
            out.append({'k': kind, 'p': p0, 't': '\n'.join(cur)}); cur, p0 = [], None
    if cur: out.append({'k': kind, 'p': p0, 't': '\n'.join(cur)})
    return out


def year_of(name):
    m = re.search(r'(20\d\d)', name); return int(m.group(1)) if m else 0


TECH = [(r'Information Communication', 'ICT'), (r'Agro|Agriculture', 'Agriculture'), (r'Aquatic', '_aqu'), (r'Construction', '_dcn'), (r'Mechanical', '_dme'), (r'Electric|Electronic', '_dee')]
SUBJ.update({'_aqu': ('aqu', 'நீர்வாழ் உயிரியல் வளத் தொழினுட்பம்'), '_dcn': ('dcn', 'வடிவமைப்பும் நிர்மாணத் தொழினுட்பமும்'),
             '_dme': ('dme', 'வடிவமைப்பும் பொறிமுறைத் தொழினுட்பமும்'), '_dee': ('dee', 'வடிவமைப்பும் மின், இலத்திரனியல் தொழினுட்பமும்')})


SUBJ.update({'_arl': ('ara', 'அறபு இலக்கிய நயம்'), '_ara': ('ara', 'அறபு')})


def tech_of(name):
    if re.search(r'Arabic', name, re.I): return '_arl' if re.search(r'Lit|Appreciation', name, re.I) else '_ara'
    for rx, folder in TECH:
        if re.search(rx, name, re.I): return folder
    return None


def fuller(path, pack):
    """an existing pack with real text is never replaced by one from an unreadable scan"""
    try:
        with open(path, encoding='utf-8') as f: old = json.load(f)
    except (OSError, ValueError): return False
    return pack['meta']['chars'] < 5000 <= sum(len(c.get('t', '')) for c in old.get('chunks', []))


def keep_ocr(path, pack):
    """parts recovered by OCR (meta.ocr = ['tg', …]) stay; the .txt of the same scan on the PC is unreadable"""
    try:
        with open(path, encoding='utf-8') as f: old = json.load(f)
    except (OSError, ValueError): return pack
    k = old['meta'].get('ocr') or []
    if not k: return pack
    m = pack['meta']
    pack['chunks'] = [c for c in old['chunks'] if c['k'] in k] + [c for c in pack['chunks'] if c['k'] not in k]
    m['sources'] = [x for x in old['meta']['sources'] if x['k'] in k] + [x for x in m['sources'] if x['k'] not in k]
    m['kinds'] = sorted({c['k'] for c in pack['chunks']}); m['chars'] = sum(len(c['t']) for c in pack['chunks']); m['ocr'] = k
    return pack


def build(text_root, out_dir, grades):
    os.makedirs(out_dir, exist_ok=True)
    made = []
    for g in grades:
        root = os.path.join(text_root, 'Grade %d' % g)
        got = {}   # folder → {kind: [files]}
        for sdir in sorted(glob.glob(os.path.join(root, '*'))):
            folder = os.path.basename(sdir)
            for kdir, kind in KIND.items():
                for f in glob.glob(os.path.join(sdir, kdir, 'Tamil', '*.txt')):
                    base = os.path.basename(f)
                    if re.search(r'\[e(Gr|AL)', base): continue   # an English-medium guide filed under Tamil
                    if g >= 12 and re.search(r'Home (Economics|Science)', base): got.setdefault('Home Economics', {}).setdefault(kind, []).append(f); continue
                    if g >= 12 and folder == 'Mathematics' and re.search(r'Combine', base): got.setdefault('Combined Mathematics', {}).setdefault(kind, []).append(f); continue
                    if folder == '_Unsorted' or re.search(r'Arabic', base) or SKIP_NAME.search(base) and re.search(r'Design|Electronic|Construction|Aquatic', base):
                        t = tech_of(base)          # technology-stream TGs / textbooks filed elsewhere
                        if t: got.setdefault(t, {}).setdefault(kind, []).append(f)
                        continue
                    if (folder not in SUBJ and not (g >= 12 and folder in SUBJ_AL)) or SKIP_NAME.search(base): continue
                    if folder == 'Tamil' and kind == 'tb' and 'Tamil' not in base: continue
                    if folder == 'Literature' and kind == 'tb' and 'Tamil' not in base: continue
                    got.setdefault(folder, {}).setdefault(kind, []).append(f)
        for folder in sorted(got):
            sid, sname = (SUBJ_AL.get(folder) if g >= 12 else None) or SUBJ[folder]
            pack = {'meta': {'grade': '%02d' % g, 'subject': sname, 'kinds': [], 'sources': [], 'chars': 0}, 'chunks': []}
            for kind in ('tg', 'tb', 'sy'):
                files = got[folder].get(kind, [])
                if kind in ('tg', 'sy') and files: files = [max(files, key=lambda f: (year_of(os.path.basename(f)), os.path.getsize(f)))]  # newest TG only
                for f in files:
                    ch = chunks(kind, pages(f))
                    if not ch: continue
                    pack['chunks'] += ch
                    pack['meta']['kinds'].append(kind)
                    pack['meta']['sources'].append({'k': kind, 'name': re.sub(r'\s*\[[^\]]*\]\.txt$|\.txt$', '', os.path.basename(f)), 'pages': len(ch)})
            pack = keep_ocr(os.path.join(out_dir, 'g%02d-%s.json' % (g, sid)), pack)
            if not pack['chunks'] or 'tg' not in pack['meta']['kinds'] and 'tb' not in pack['meta']['kinds']: continue
            pack['meta']['kinds'] = sorted(set(pack['meta']['kinds']))
            pack['meta']['chars'] = sum(len(c['t']) for c in pack['chunks'])
            name = 'g%02d-%s.json' % (g, sid)
            if fuller(os.path.join(out_dir, name), pack): print('  = %s: இருக்கும் பொதி முழுமையானது – மாற்றவில்லை' % name); continue
            with open(os.path.join(out_dir, name), 'w', encoding='utf-8', newline='\n') as f: json.dump(pack, f, ensure_ascii=False, separators=(',', ':'))
            made.append((name, pack['meta']['kinds'], pack['meta']['chars']))
            print('  ✓ %s  %s  %s  %d எழுத்து' % (name, sname, '+'.join(pack['meta']['kinds']), pack['meta']['chars']))
    return made


# Grades 3 and 4: Tamil and ERA have no guide of their own – they are chapters 1.0 and 2.0 of the general (common) primary guide,
# which the downloader keeps in «_Unsorted».  (3.0 oral English and 4.0 Sinhala are unreadable font text there – left out.)
GENERAL = [('tam', 'தமிழ்', r'1\.0? +தாய் ?மொழி'), ('env', 'சுற்றாடல் சார்ந்த செயற்பாடுகள்', r'2\.0? +சுற்றாடல்'), (None, '', r'3\.0? .{0,60}ஆங்கில')]


def split_general(path, out, grade):
    """one general guide → <out>/gNN-tam.json, gNN-env.json"""
    pg, made = pages(path), []
    at, i0 = [], next((i for i, (p, t) in enumerate(pg) if p >= 20), 0)
    for _i, _n, rx in GENERAL:   # each chapter after the one before it (the contents page names them all)
        j = next((i for i in range(i0, len(pg)) if re.search(rx, pg[i][1][:220])), None); at.append(j)
        if j is not None: i0 = j + 1
    if None in at: print('   ! பொது வழிகாட்டியின் பகுதிகளைப் பிரிக்க முடியவில்லை:', os.path.basename(path)); return made
    hours = [(p, t) for p, t in pg[:at[0]] if 'நேர ஒதுக்கீடு' in t[:200]][:2]
    for k in range(len(GENERAL) - 1):
        sid, sname, _rx = GENERAL[k]
        ch = chunks('tg', hours + pg[at[k]:at[k + 1]])
        pack = {'meta': {'grade': '%02d' % grade, 'subject': sname, 'kinds': ['tg'], 'chars': sum(len(c['t']) for c in ch),
                         'sources': [{'k': 'tg', 'name': re.sub(r'\s*-? ?Note.*$|\s*\[[^\]]*\].*$', '', os.path.basename(path)) + ' · ' + sname, 'pages': len(ch)}]}, 'chunks': ch}
        name = 'g%02d-%s.json' % (grade, sid)
        try:   # the subject's own textbook, when there is one (build() ran before)
            with open(os.path.join(out, name), encoding='utf-8') as f: o = json.load(f)
            tb = [c for c in o['chunks'] if c['k'] == 'tb']
            if tb: pack['chunks'] = ch + tb; pack['meta']['kinds'] = ['tb', 'tg']; pack['meta']['sources'] += [x for x in o['meta']['sources'] if x['k'] == 'tb']; pack['meta']['chars'] = sum(len(c['t']) for c in pack['chunks'])
        except (OSError, ValueError, KeyError): pass
        with open(os.path.join(out, name), 'w', encoding='utf-8') as f: json.dump(pack, f, ensure_ascii=False, separators=(',', ':'))
        made.append((name, ['tg'], pack['meta']['chars'])); print('  ✓ %s  %s  %d எழுத்து (பொது வழிகாட்டி)' % (name, sname, pack['meta']['chars']))
    return made


def grade5_env(path, out):
    """Grade 5 ERA has no newer guide: chapter of the 2009 primary guide, found by its running page header"""
    pg = [(p, t) for p, t in pages(path) if 'சுற்றாடல் சார்ந்த' in t[:260] and 'வழிகாட்டி' in t[:120]]
    pg = [(p, '\n'.join(l for l in t.split('\n') if 'அறிவுரைப்பு வழிகாட்டி' not in l)) for p, t in pg]
    if len(pg) < 40: print('   ! தரம் 5 சுற்றாடல் பகுதி கிடைக்கவில்லை'); return []
    ch = chunks('tg', pg); n = sum(len(c['t']) for c in ch)
    pack = {'meta': {'grade': '05', 'subject': 'சுற்றாடல் சார்ந்த செயற்பாடுகள்', 'kinds': ['tg'], 'chars': n, 'sources': [{'k': 'tg', 'name': 'Primary Education (2009) · சுற்றாடல் சார்ந்த செயற்பாடுகள்', 'pages': len(ch)}]}, 'chunks': ch}
    with open(os.path.join(out, 'g05-env.json'), 'w', encoding='utf-8') as f: json.dump(pack, f, ensure_ascii=False, separators=(',', ':'))
    print('  ✓ g05-env.json  சுற்றாடல்  %d எழுத்து (பக்கம் %d–%d)' % (n, pg[0][0], pg[-1][0])); return [('g05-env.json', ['tg'], n)]


def main():
    ap = argparse.ArgumentParser(description='GuruPlan TG + textbook packs')
    ap.add_argument('text', help='GuruPlan_text folder')
    ap.add_argument('out', help='output folder (e.g. GuruPlan_packs, or <repo>/data/packs)')
    ap.add_argument('--grades', default='7,8,9,10,11')
    a = ap.parse_args()
    gr = [int(x) for x in a.grades.split(',') if x.strip()]
    m = build(a.text, a.out, gr)
    for g in (3, 4):
        if g not in gr: continue
        for root, _d, files in os.walk(os.path.join(a.text, 'Grade %d' % g, '_Unsorted')):
            for f in files:
                if f.endswith('.txt') and re.search(r'TG General|Common Teachers|Grade \d Teachers', f): m += split_general(os.path.join(root, f), a.out, g)
    old = os.path.join(a.out, 'g12-sci.json')   # Home Science had been filed as «விஞ்ஞானம்»
    if 12 in gr and os.path.exists(os.path.join(a.out, 'g12-hec.json')) and os.path.exists(old): os.remove(old)
    if 5 in gr:
        for f in glob.glob(os.path.join(a.text, 'Grade 5', '_Unsorted', '**', 'Primary Education*.txt'), recursive=True): m += grade5_env(f, a.out)
    print('\n%d பொதிகள் → %s' % (len(m), os.path.abspath(a.out)))


if __name__ == '__main__':
    main()
