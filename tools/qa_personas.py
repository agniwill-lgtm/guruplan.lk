#!/usr/bin/env python3
"""GuruPlan – persona check: walks the app as each kind of teacher and reports only problems, one line each.

  python3 tools/qa_personas.py [--url http://localhost:8765/]   (needs: pip install playwright && playwright install chromium)

For every persona: the home screen, every screen linked from it, and the persona's own key screens.  Flags:
  ERR    a JavaScript error on the page
  WRONG  another grade's lessons shown (e.g. «தரம் 08» for a Grade 1 class teacher)
  EMPTY  a dead end: «வகுப்புகள் இல்லை» / «கிடைக்கவில்லை» on a screen this teacher was sent to
  JUNK   «undefined», «NaN», «[object Object]» in the text
  WIDE   the page scrolls sideways on a phone (412 px)
  404    a data file the screen asked for and did not get (Grade 1 guides not yet made are listed once, not per screen)
"""
import argparse, asyncio, json, re, sys

T27 = [{"start": "2027-01-04", "end": "2027-04-09", "auto": True}, {"start": "2027-04-26", "end": "2027-07-30", "auto": True}, {"start": "2027-08-30", "end": "2027-12-03", "auto": True}]
def tt(n): return {str(d): n for d in range(1, 6)}
BASE = {"onboarded": True, "name": "சோதனை", "school": "அல்-ஹிலால் வித்தியாலயம்", "schoolType": "ta", "year": 2027, "terms": T27, "classes": []}
PERSONAS = {
    'புதியவர்': (None, ['#/'], []),
    'தரம் 1 வகுப்பாசிரியர்': (dict(BASE, p1={"grade": 1, "cls": "1 A", "rel": "isl", "eng": False}), ['#/p1/day/2027-01-13', '#/p1/lps/2027-01-13', '#/p1/lps', '#/p1/bulk/1/lp', '#/p1/tt', '#/p1/term', '#/p1/term/eng/1', '#/p1/bulk/1', '#/p1/reg/tam/1', '#/p1/chk', '#/bulk'], ['01']),
    'தரம் 2 வகுப்பாசிரியர்': (dict(BASE, p1={"grade": 2, "cls": "2 B", "rel": "isl", "eng": True}), ['#/p1/day/2027-01-13', '#/p1/lps/2027-01-13', '#/p1/tt', '#/p1/term', '#/p1/term/eng/1'], ['02']),
    'தரம் 4 வகுப்பாசிரியர்': (dict(BASE, classes=[{"grade": "04", "div": "A", "subject": s, "pmin": "auto", "tt": tt(1), "ct": True} for s in ['தமிழ்', 'கணிதம்', 'சுற்றாடல் சார் செயற்பாடுகள்']]), ['#/today', '#/week/0', '#/term', '#/bulk'], ['04']),
    'தரம் 8 விஞ்ஞான ஆசிரியர்': (dict(BASE, classes=[{"grade": "08", "div": "A", "subject": "விஞ்ஞானம்", "pmin": "auto", "tt": tt(1)}]), ['#/today', '#/week/0', '#/term', '#/bulk', '#/bundle/term/0/0', '#/list/lp'], ['08']),
    'தரம் 11 கணித ஆசிரியர்': (dict(BASE, classes=[{"grade": "11", "div": "B", "subject": "கணிதம்", "pmin": "auto", "tt": {"1": 2, "2": 1, "3": 1, "4": 1, "5": 1}}]), ['#/today', '#/term', '#/bulk', '#/list/lp'], ['11']),
    'தரம் 1 வகுப்பு + தரம் 6 ஆங்கிலம்': (dict(BASE, p1={"grade": 1, "cls": "1 C", "rel": "isl", "eng": False}, classes=[{"grade": "06", "div": "A", "subject": "ஆங்கிலம்", "pmin": "auto", "tt": tt(1)}]), ['#/p1/day/2027-01-13', '#/today', '#/bulk'], ['01', '06']),
}
JUNK = re.compile(r'\bundefined\b|\bNaN\b|\[object Object\]')
EMPTY = re.compile(r'வகுப்புகள் இல்லை|கிடைக்கவில்லை')

async def run(url):
    from playwright.async_api import async_playwright
    out, missing = [], set()
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, (st, keys, grades) in PERSONAS.items():
            ctx = await b.new_context(viewport={'width': 412, 'height': 860}, service_workers='block')
            pg = await ctx.new_page(); errs, bad = [], []
            pg.on('pageerror', lambda e, errs=errs: errs.append(str(e)[:120]))
            pg.on('response', lambda r, bad=bad: bad.append(r.url) if r.status == 404 and '/data/' in r.url and '/data/terms/' not in r.url else None)
            await pg.goto(url)
            await pg.evaluate("s=>{localStorage.clear(); if(s){localStorage.setItem('gp.settings',JSON.stringify(s));} localStorage.setItem('gp.tour','1');localStorage.setItem('gp.tour.done','1');localStorage.setItem('gp.news.seen','[]')}", st)
            await pg.goto(url); await pg.wait_for_timeout(2500)
            links = await pg.evaluate("[...document.querySelectorAll('#app a[href^=\"#/\"]')].map(a=>a.getAttribute('href'))")
            todo = ['#/'] + [h for h in dict.fromkeys(links + keys) if h not in ('#/', '#/start', '#/news', '#/help', '#/paste', '#/backup', '#/connect')]
            for h in todo:
                n0 = len(errs); bad.clear()
                await pg.goto(url + h); await pg.wait_for_timeout(1600)
                try: t = await pg.inner_text('#app')
                except Exception: t = ''
                for e in errs[n0:]: out.append('ERR   %s · %s · %s' % (name, h, e))
                if st and grades:
                    other = sorted(set(re.findall(r'தரம் (\d\d)\b', t)) - set(grades) - set(g.lstrip('0') for g in grades))
                    if other and h not in ('#/plan', '#/settings', '#/start'): out.append('WRONG %s · %s · தரம் %s காட்டப்படுகிறது' % (name, h, ', '.join(other)))
                if st and EMPTY.search(t): out.append('EMPTY %s · %s · «%s»' % (name, h, EMPTY.search(t).group(0)))
                if JUNK.search(t): out.append('JUNK  %s · %s · «%s»' % (name, h, JUNK.search(t).group(0)))
                sw = await pg.evaluate("document.documentElement.scrollWidth")
                if sw > 420: out.append('WIDE  %s · %s · தொலைபேசியில் பக்கம் பக்கவாட்டில் நீள்கிறது (%dpx)' % (name, h, sw))
                for u in bad:
                    if re.search(r'/data/(lessons|schemes)/g0\d-', u): missing.add(u.split('/data/')[1])
                    else: out.append('404   %s · %s · %s' % (name, h, u.split('/data/')[-1]))
            await ctx.close()
        await b.close()
    print('GuruPlan persona check · %s' % url)
    print('\n'.join(sorted(set(out))) if out else '✓ பிரச்சினை எதுவும் இல்லை')
    if missing: print('… இன்னும் இல்லாத தரம் 1/2 வழிகாட்டிகள் / scheme கள் (ஆவணங்கள் வந்ததும் / ஓட்டம் முடிந்ததும்): %d (எ.கா. %s)' % (len(missing), ', '.join(sorted(missing)[:3])))
    return 1 if out else 0

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--url', default='http://localhost:8765/')
    sys.exit(asyncio.run(run(ap.parse_args().url)))
