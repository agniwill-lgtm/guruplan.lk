#!/usr/bin/env python3
"""GuruPlan – round-two checks (scenarios), prints only problems.

  python3 tools/qa_scenarios.py [--url http://localhost:8765/] [--only ai,print,...]

  ai       ✨ generate a missing lesson with a stand-in Gemini (no real key, no quota) → saved → opens without error
  print    A4: every printed sheet fits 210 mm; nothing sticks out of the page
  muslim   Muslim school: Friday has 4 periods, term phases, no errors
  sinhala  Sinhala school calendar
  en       English screens: Tamil text left untranslated on buttons / headings
  al       A-level (Grade 12 Physics) teacher: home, today, term, library
  backup   backup → wipe → restore gives the same classes back
  setup    settings: delete a class, add it back via onboarding «more»
"""
import argparse, asyncio, json, re, sys

T27 = [{"start": "2027-01-04", "end": "2027-04-09", "auto": True}, {"start": "2027-04-26", "end": "2027-07-30", "auto": True}, {"start": "2027-08-30", "end": "2027-12-03", "auto": True}]
def tt(n): return {str(d): n for d in range(1, 6)}
BASE = {"onboarded": True, "name": "சோதனை", "school": "அல்-ஹிலால் வித்தியாலயம்", "schoolType": "ta", "year": 2027, "terms": T27, "classes": []}
LIMIT = 25
TAMIL = re.compile(r'[\u0B80-\u0BFF]')
P = []   # problems

def bad(kind, where, msg): P.append('%-6s %s · %s' % (kind, where, msg))

async def page(b, st, lang='ta', key=False, clock=None):
    ctx = await b.new_context(viewport={'width': 412, 'height': 860}, service_workers='block', accept_downloads=True)
    pg = await ctx.new_page(); pg._errs = []
    if clock:
        import datetime
        await pg.clock.install(time=datetime.datetime.fromisoformat(clock))
    pg.on('pageerror', lambda e: pg._errs.append(str(e)[:140]))
    await pg.goto(URL)
    await pg.evaluate("""a=>{localStorage.clear(); if(a.st) localStorage.setItem('gp.settings',JSON.stringify(a.st));
      localStorage.setItem('gp.tour','1');localStorage.setItem('gp.tour.done','1');localStorage.setItem('gp.news.seen','[]');localStorage.setItem('gp.lang',a.lang);
      if(a.key) localStorage.setItem('gp.gkey',JSON.stringify('AIzaTEST-not-a-real-key-000000000000'));}""", {'st': st, 'lang': lang, 'key': key})
    await pg.reload(); await pg.wait_for_timeout(800)   # settings / language are read when the page loads
    return ctx, pg

async def go(pg, h, wait=1600):
    await pg.goto(URL + h); await pg.wait_for_timeout(wait)
    try: return await pg.inner_text('#app')
    except Exception: return ''

def errs(pg, where):
    for e in pg._errs: bad('ERR', where, e)
    pg._errs.clear()

# ---------------------------------------------------------------- scenarios
async def s_ai(b):
    """missing lesson → ✨ → stand-in Gemini answers with a real library lesson re-labelled → saved file → lesson page"""
    lib = json.load(open(REPO + '/data/lessons/g08-sci/1.1.json', encoding='utf-8'))
    st = dict(BASE, classes=[{"grade": "09", "div": "A", "subject": "சுகாதாரமும் உடற்கல்வியும்", "pmin": "auto", "tt": tt(1)}])
    ctx, pg = await page(b, st, key=True, clock='2027-01-13T08:00:00')
    calls = []
    async def gem(route):
        u = route.request.url
        if 'models?' in u:
            return await route.fulfill(status=200, content_type='application/json', body=json.dumps({'models': [{'name': 'models/gemini-2.5-flash', 'supportedGenerationMethods': ['generateContent']}]}))
        body = route.request.post_data or ''
        calls.append(len(body))
        m = re.findall(r'\b(\d+\.\d+)\b', body); lvl = m[0] if m else '1.1'
        ns = sorted(set(int(x) for x in re.findall(r'"n"\s*:\s*(\d+)', body))) or [1]
        out = {'meta': dict(lib['meta'], grade='09', subject='சுகாதாரமும் உடற்கல்வியும்'), 'lessons': []}
        for i, n in enumerate(ns[:3]):
            L = json.loads(json.dumps(lib['lessons'][i % len(lib['lessons'])])); L['lvl'] = lvl; L['n'] = n; out['lessons'].append(L)
        txt = json.dumps(out, ensure_ascii=False)
        await route.fulfill(status=200, content_type='application/json', body=json.dumps({'candidates': [{'content': {'parts': [{'text': txt}]}, 'finishReason': 'STOP'}], 'usageMetadata': {}}))
    await pg.route('**/generativelanguage.googleapis.com/**', gem)
    t = await go(pg, '#/today', 2500)
    n0 = await pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('gp.files')||'{}')).length")
    btn = pg.locator('button.make').first
    if not await btn.count():
        # maybe today is not a school day: the view still shows the next school day
        if 'உருவாக்கு' not in t: bad('AI', '#/today', '«✨ உருவாக்கு» பொத்தான் இல்லை (பாடக்குறிப்பு இல்லாத நாளில்)')
    else:
        await btn.click(); await pg.wait_for_timeout(9000)
        n1 = await pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('gp.files')||'{}')).length")
        if not calls: bad('AI', '#/today', 'Gemini அழைக்கப்படவில்லை')
        elif n1 <= n0: bad('AI', '#/today', 'உருவாக்கியது சேமிக்கப்படவில்லை (%s)' % (await pg.inner_text('#app'))[:120].replace('\n', ' '))
        else:
            key = await pg.evaluate("(function(){var f=JSON.parse(localStorage.getItem('gp.files')||'{}');var k=Object.keys(f)[0];return k+'~0';})()")
            t2 = await go(pg, '#/lp/' + key, 2500)
            if 'கிடைக்கவில்லை' in t2 or len(t2) < 300: bad('AI', '#/lp', 'உருவாக்கிய பாடக்குறிப்பு திறக்கவில்லை')
    errs(pg, 'ai'); await ctx.close()

async def s_print(b):
    st1 = dict(BASE, p1={"grade": 1, "cls": "1 A", "rel": "isl", "eng": False})
    st8 = dict(BASE, classes=[{"grade": "08", "div": "A", "subject": "விஞ்ஞானம்", "pmin": "auto", "tt": tt(1)}])
    for st, pages in ((st1, ['#/p1/day/2027-01-13', '#/p1/tt', '#/p1/term', '#/p1/reg/tam/1']),
                      (st8, ['#/lp/lib%3Adata%2Flessons%2Fg08-sci%2F1.1.json~0', '#/ws/lib%3Adata%2Flessons%2Fg08-sci%2F1.1.json~0', '#/term', '#/week/0'])):
        ctx, pg = await page(b, st)
        for h in pages:
            land = bool(re.search(r'tt|term|week|reg', h))
            await pg.set_viewport_size({'width': 1123 if land else 794, 'height': 1400})   # the A4 page box the printer uses
            await go(pg, h, 2200)
            await pg.emulate_media(media='print')
            r = await pg.evaluate("""()=>{const mm=96/25.4, out=[]; const land=/tt|term|week|reg/.test(location.hash);
               const W=(land?297:210)*mm+2;
               document.querySelectorAll('.sheet,.p1sheet,.a4,.page').forEach((s,i)=>{const w=s.getBoundingClientRect().width; if(w>W) out.push('தாள் '+(i+1)+' அகலம் '+Math.round(w/mm)+'mm');});
               let worst=null; document.querySelectorAll('#doc *, .p1 *').forEach(e=>{const r=e.getBoundingClientRect(); if(r.width&&r.right>W+4&&getComputedStyle(e).display!=='none'){ if(!worst||r.right>worst[0]) worst=[r.right,e.tagName+'.'+(e.className||'').toString().slice(0,30)];}});
               if(worst) out.push('பக்கத்துக்கு வெளியே: '+worst[1]+' ('+Math.round(worst[0]/mm)+'mm)');
               return out;}""")
            await pg.emulate_media(media='screen')
            for x in r: bad('PRINT', h, x)
        errs(pg, 'print'); await ctx.close()

async def s_muslim(b):
    st = dict(BASE, schoolType='mu', classes=[{"grade": "08", "div": "A", "subject": "விஞ்ஞானம்", "pmin": "auto", "tt": {"1": 2, "2": 2, "3": 2, "4": 2, "5": 2}}])
    ctx, pg = await page(b, st)
    for h in ['#/', '#/today', '#/week/0', '#/term', '#/tt', '#/settings']:
        t = await go(pg, h)
        if re.search(r'வகுப்புகள் இல்லை|undefined|NaN', t): bad('MU', h, 'வெற்று / குப்பை')
    ppd = await pg.evaluate("(function(){try{return GPTT.ppd(GPTerm.load(), 5);}catch(e){return 'x:'+e.message}})()")
    if ppd != 4: bad('MU', 'ppd', 'வெள்ளி பாடவேளைகள் = %s (4 வேண்டும்)' % ppd)
    errs(pg, 'muslim'); await ctx.close()

async def s_sinhala(b):
    st = dict(BASE, schoolType='si', terms=[{"start": "", "end": ""}] * 3, classes=[{"grade": "10", "div": "A", "subject": "கணிதம்", "pmin": "auto", "tt": tt(1)}])
    ctx, pg = await page(b, st)
    t = await go(pg, '#/settings', 2000)
    btn = pg.locator('text=அரசாங்கக் கலண்டரை').first
    if await btn.count(): await btn.click(); await pg.wait_for_timeout(1500)
    terms = await pg.evaluate("GPTerm.load().terms.map(t=>t.start)")
    if not all(terms): bad('SI', '#/settings', 'சிங்களப் பாடசாலைக்குக் கலண்டர் தவணைகள் அமையவில்லை: %s' % terms)
    errs(pg, 'sinhala'); await ctx.close()

async def s_en(b):
    st = dict(BASE, classes=[{"grade": "08", "div": "A", "subject": "விஞ்ஞானம்", "pmin": "auto", "tt": tt(1)}])
    ctx, pg = await page(b, st, lang='en')
    left = {}
    for h in ['#/', '#/today', '#/week/0', '#/term', '#/settings', '#/tools', '#/bulk', '#/plan', '#/connect']:
        await go(pg, h)
        xs = await pg.evaluate("[...document.querySelectorAll('.bar h2, .bar button, .bar a, .tile b, .tile small, .tgh, button, h3, label > b, .ob-q')].filter(e=>!e.closest('table.sheet, #doc, .noi18n, select')).map(e=>e.innerText.trim()).filter(Boolean)")   # printed documents stay Tamil by design
        for x in xs:
            if TAMIL.search(x) and len(x) < 60 and not re.search(r'தரம் \d|விஞ்ஞானம்|^தமிழ்$', x): left.setdefault(x, h)
    for x, h in list(left.items())[:LIMIT]: bad('EN', h, 'மொழிபெயர்க்கப்படவில்லை: «%s»' % x)
    if len(left) > LIMIT: bad("EN", "…", "மேலும் %d" % (len(left) - LIMIT))
    errs(pg, 'en'); await ctx.close()

async def s_al(b):
    st = dict(BASE, classes=[{"grade": "12", "div": "A", "subject": "பௌதிகவியல்", "pmin": "auto", "tt": {"1": 2, "2": 2, "3": 2, "4": 2, "5": 2}}])
    ctx, pg = await page(b, st)
    for h in ['#/', '#/today', '#/term', '#/list/lp', '#/bulk', '#/bundle/term/0/0']:
        t = await go(pg, h)
        if re.search(r'undefined|NaN', t): bad('AL', h, 'குப்பை எழுத்து')
        other = sorted(set(re.findall(r'தரம் (\d\d)\b', t)) - {'12'})
        if other: bad('AL', h, 'வேறு தரம் %s' % ', '.join(other))
    errs(pg, 'al'); await ctx.close()

async def s_backup(b):
    st = dict(BASE, classes=[{"grade": "08", "div": "A", "subject": "விஞ்ஞானம்", "pmin": "auto", "tt": tt(1)}, {"grade": "09", "div": "B", "subject": "கணிதம்", "pmin": "auto", "tt": tt(1)}], p1={"grade": 1, "cls": "1 A", "rel": "isl", "eng": False})
    ctx, pg = await page(b, st)
    await go(pg, '#/')
    r = await pg.evaluate("""()=>{const b=GPDrive.collect(); const s=JSON.stringify(b); localStorage.clear(); GPDrive.apply(JSON.parse(s)); const st=GPTerm.load();
       return {cls:(st.classes||[]).length, p1:!!(st.p1&&st.p1.cls), key:/gkey/.test(s)};}""")
    if r['cls'] != 2 or not r['p1']: bad('BKP', 'restore', 'மீள ஏற்றலில் வகுப்புகள் %s / தரம் 1 %s' % (r['cls'], r['p1']))
    if r['key']: bad('BKP', 'collect', 'backup இல் Gemini key உள்ளது (இருக்கக்கூடாது)')
    errs(pg, 'backup'); await ctx.close()

async def s_setup(b):
    st = dict(BASE, classes=[{"grade": "08", "div": "A", "subject": "விஞ்ஞானம்", "pmin": "auto", "tt": tt(1)}, {"grade": "09", "div": "B", "subject": "கணிதம்", "pmin": "auto", "tt": tt(1)}])
    ctx, pg = await page(b, st)
    await go(pg, '#/settings', 1800)
    d = pg.locator('[data-del], .del, button:has-text("✕")').first
    if await d.count():
        pg.once('dialog', lambda dlg: asyncio.ensure_future(dlg.accept()))
        await d.click(); await pg.wait_for_timeout(800)
        n = await pg.evaluate("GPTerm.load().classes.length")
        if n != 1: bad('SET', '#/settings', 'வகுப்பை நீக்கிய பின் %s வகுப்புகள் (1 வேண்டும்)' % n)
        t = await go(pg, '#/today')
        if 'கணிதம்' in t: bad('SET', '#/today', 'நீக்கிய வகுப்பு இன்னும் தெரிகிறது')
    else: bad('SET', '#/settings', 'வகுப்பை நீக்கும் பொத்தான் இல்லை')
    errs(pg, 'setup'); await ctx.close()

ALL = {'ai': s_ai, 'print': s_print, 'muslim': s_muslim, 'sinhala': s_sinhala, 'en': s_en, 'al': s_al, 'backup': s_backup, 'setup': s_setup}

async def main(only):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for k in only:
            try: await ALL[k](b)
            except Exception as e: bad('CRASH', k, str(e).split('\n')[0][:160])
        await b.close()
    print('GuruPlan scenarios · %s · %s' % (URL, ', '.join(only)))
    print('\n'.join(P) if P else '✓ பிரச்சினை எதுவும் இல்லை')
    return 1 if P else 0

if __name__ == '__main__':
    import os
    ap = argparse.ArgumentParser(); ap.add_argument('--url', default='http://localhost:8765/'); ap.add_argument('--only', default=','.join(ALL))
    a = ap.parse_args(); URL = a.url; REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    sys.exit(asyncio.run(main([x for x in a.only.split(',') if x in ALL])))
