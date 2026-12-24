/* GuruPlan – settings, school calendar, period allocation and the A3 term plan (தவணைத் திட்டம்). */
var GPTerm = (function () {
  'use strict';
  var esc = function (s) { return GPRender.esc(s); }, pad = function (n) { return GPRender.pad(n); };
  // reform grades by school year (cumulative)
  var REFORM = { 2026: [1], 2027: [1, 2, 6], 2028: [1, 2, 3, 6, 7], 2029: [1, 2, 3, 4, 6, 7, 8, 10] };
  function isReform(grade, year) {
    var g = parseInt(grade, 10), y = parseInt(year, 10);
    if (isNaN(g)) return false;
    if (y >= 2030) return g >= 1 && g <= 11;
    return (REFORM[y] || []).indexOf(g) >= 0;
  }
  /* period length: circular 32/2026 (from 2027) – Grades 5 to A/L 8 periods × 40 minutes, reform grades included
     (the 50-minute plan of 2025 was not carried out). 50 stays as a manual choice per class (⚙). */
  var PERIOD_MIN = { 2026: 40, 2027: 40 };
  function autoMin(grade, year) { return PERIOD_MIN[+year] || 40; }
  var DAYS = ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'];
  var TERM_NAMES = ['முதலாம் தவணை', 'இரண்டாம் தவணை', 'மூன்றாம் தவணை'];
  function termIndex(name) {
    var s = String(name || '');
    if (/முதல|1/.test(s)) return 0; if (/இரண்ட|2/.test(s)) return 1; if (/மூன்ற|3/.test(s)) return 2; return -1;
  }

  /* ---------- settings ---------- */
  var KEY = 'gp.settings';
  function defaults() {
    var y = new Date().getFullYear();
    return { name: '', school: '', year: y, color: true,
      terms: [{ start: '', end: '' }, { start: '', end: '' }, { start: '', end: '' }],
      holidays: [], classes: [] };
  }
  function load() {
    var s; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { }
    s = Object.assign(defaults(), s || {});
    while (s.terms.length < 3) s.terms.push({ start: '', end: '' });
    var fix = false; (s.classes || []).forEach(function (c) { if (!c.id) { c.id = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); fix = true; } });
    if (fix) save(s);
    return s;
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } }
  function classPmin(c, year) { return c && c.pmin && c.pmin !== 'auto' ? +c.pmin : autoMin(c ? c.grade : 0, year); }
  function perWeek(c) { var t = (c && c.tt) || {}; return [1, 2, 3, 4, 5].reduce(function (a, d) { return a + (+t[d] || 0); }, 0); }
  function className(c) { return (c.grade ? 'தரம் ' + c.grade : '') + (c.div ? ' ' + c.div : '') + (c.subject ? ' · ' + c.subject : ''); }

  /* ---------- dates ---------- */
  function parse(d) { if (!d) return null; var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d); if (m) return new Date(+m[1], m[2] - 1, +m[3]); m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(d); return m ? new Date(+m[3], m[2] - 1, +m[1]) : null; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function lk(d) { return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear(); }
  function holidaySet(st) {
    var set = {};
    (st.holidays || []).concat(st.calHolidays || []).forEach(function (h) {
      var a = parse(h.from), b = parse(h.to || h.from); if (!a) return; if (!b || b < a) b = a;
      for (var d = new Date(a); d <= b; d.setDate(d.getDate() + 1)) set[iso(d)] = h.name || 'விடுமுறை';
    });
    return set;
  }
  /* a term = one or more study phases (Muslim schools: several) → [[Date, Date], …] */
  function ranges(t) {
    var rs = (t && t.ranges && t.ranges.length ? t.ranges : [[t && t.start, t && t.end]]).map(function (r) { return [parse(r[0]), parse(r[1])]; });
    return rs.filter(function (r) { return r[0] && r[1] && r[1] >= r[0]; });
  }
  function termText(t) { return ranges(t).map(function (r) { return lk(r[0]) + ' – ' + lk(r[1]); }).join(', ') || '—'; }
  /* official calendar (data/calendar/<year>.json) → settings */
  var SCHOOL_TYPES = { st: 'தமிழ் / சிங்களப் பாடசாலை', mu: 'முஸ்லிம் பாடசாலை' };
  function applyCalendar(st, cal, type) {
    if (type === 'ta' || type === 'si') type = 'st';
    var ty = cal && cal.types && cal.types[type]; if (!ty) return false;
    st.terms = ty.terms.map(function (r) { return { start: r[0][0], end: r[r.length - 1][1], ranges: r, auto: true }; });
    st.calHolidays = (cal.holidays || []).map(function (h) { return { from: h.d, name: h.n }; });
    st.calYear = cal.year; st.calSource = cal.source;
    return true;
  }
  /* timetable grid: st.grid = {1..5: [classId|null per period]} – when used it decides which periods a class has */
  function gridOn(st) { var g = st.grid || {}; return [1, 2, 3, 4, 5].some(function (d) { return (g[d] || []).some(Boolean); }); }
  function inGrid(st, c) { var g = st.grid || {}; return !!(c && c.id) && [1, 2, 3, 4, 5].some(function (d) { return (g[d] || []).indexOf(c.id) >= 0; }); }
  function dayPeriods(st, c, wd) { // [{p, k}] – p = period number (1..) when the grid is used
    if (inGrid(st, c)) { var out = []; ((st.grid || {})[wd] || []).forEach(function (id, i) { if (id === c.id) out.push({ p: i + 1, k: 'p' + (i + 1) }); }); return out; }
    var n = +((c.tt || {})[wd]) || 0, o = []; for (var k = 0; k < n; k++) o.push({ p: null, k: 'k' + k }); return o;
  }
  /* teaching slots for a class in a term: [{date, day, week, k, p, key, mark}]; postponed (⏭) slots are left out unless all = true,
     so the remaining lessons move forward on their own */
  function slots(st, c, ti, all) {
    var t = st.terms[ti] || {}, out = [], rs = ranges(t);
    if (!rs.length) return out;
    var hol = holidaySet(st), mk = (st.mark || {})[c.id] || {}, a0 = rs[0][0], monday0 = new Date(a0); monday0.setDate(a0.getDate() - ((a0.getDay() + 6) % 7));
    var per = {}; [1, 2, 3, 4, 5].forEach(function (wd) { per[wd] = dayPeriods(st, c, wd); });
    rs.forEach(function (r) {
      for (var d = new Date(r[0]); d <= r[1]; d.setDate(d.getDate() + 1)) {
        var wd = d.getDay(), ps = per[wd] || [];
        if (!ps.length || hol[iso(d)]) continue;
        var week = Math.floor((d - monday0) / (7 * 864e5)) + 1;
        ps.forEach(function (x, k) {
          var key = iso(d) + '#' + x.k, m = mk[key];
          if (m === 's' && !all) return;
          out.push({ date: new Date(d), day: DAYS[wd], week: week, k: k, p: x.p, key: key, mark: m || '' });
        });
      }
    });
    return out;
  }
  /* reform «module» schemes → the same level rows the planner already uses
     {meta:{format:'module'}, modules:[{code, title, credits, term, periods, cam, sam, assess, units:[{code, t, periods, term}]}]} */
  function normalize(sc) {
    if (!sc || sc.levels || !sc.modules) return sc;
    sc.levels = [];
    sc.modules.forEach(function (m) {
      var us = m.units && m.units.length ? m.units : [{ code: m.code, t: m.title, periods: m.periods }];
      us.forEach(function (u) {
        sc.levels.push({ comp: m.code, comp_t: (m.title || '') + (m.credits ? ' · ' + m.credits + ' credit' : ''), lvl: u.code, lvl_t: u.t || '', unit: u.unit || '', periods: +u.periods || 0,
          term: u.term || m.term, assess: m.assess || ('CAM ' + (m.cam || 50) + '% · SAM ' + (m.sam || 50) + '%'), module: m.code, credits: m.credits });
      });
    });
    return sc;
  }
  /* allocate scheme levels (for term ti) to slots */
  function levelsFor(scheme, ti) {
    if (!scheme) return [];
    return (scheme.levels || []).filter(function (l) { return l.term == null || +l.term === ti + 1; });
  }
  /* allocate scheme levels (for term ti) to slots.  When the term has more periods than the levels need, the extra
     periods are planned, not piled at the end: a summative assessment period after every group of units (~8+ periods),
     a few revision / term-test periods at the end, and the rest as practice periods inside the units (by size).
     al.extra[idx] = {t:'A'|'P'|'R', label, rows:[row…]} for those periods; lessons keep their numbers (row.start + n − 1). */
  function allocate(st, c, scheme, ti) {
    var sl = slots(st, c, ti), lv = levelsFor(scheme, ti), rows = [], extra = {};
    var need = lv.reduce(function (a, l) { return a + (+l.periods || 0); }, 0), spare = Math.max(0, sl.length - need);
    var groups = [], acc = 0, g0 = 0;
    lv.forEach(function (l, i) { acc += +l.periods || 0; if (acc >= 8 || i === lv.length - 1) { groups.push([g0, i]); g0 = i + 1; acc = 0; } });
    var nA = Math.min(groups.length, spare);
    if (nA < groups.length) { // not enough: keep the evenly spread ones, merge the others into the next group
      var keep = []; for (var q = 0; q < nA; q++) keep.push(Math.round((q + 1) * groups.length / nA) - 1);
      var mg = [], st0 = 0; keep.forEach(function (k) { mg.push([st0 ? mg[mg.length - 1][1] + 1 : 0, groups[k][1]]); st0 = 1; }); groups = mg;
    }
    var rest = spare - groups.length, nR = Math.min(rest, rest >= 6 ? 3 : rest >= 3 ? 2 : rest), nP = rest - nR, plus = lv.map(function () { return 0; });
    if (nP > 0 && need > 0) {
      var fr = lv.map(function (l, i) { var x = nP * (+l.periods || 0) / need; plus[i] = Math.floor(x); return [x - plus[i], i]; });
      var left = nP - plus.reduce(function (a, b) { return a + b; }, 0);
      fr.sort(function (a, b) { return b[0] - a[0]; }).slice(0, left).forEach(function (f) { plus[f[1]]++; });
    }
    var i = 0, gEnd = {}; groups.forEach(function (g) { gEnd[g[1]] = g; });
    lv.forEach(function (l, k) {
      var p = +l.periods || 0, s0 = sl[i], s1 = sl[Math.min(i + p, sl.length) - 1];
      var r = { l: l, from: s0, to: i + p <= sl.length ? s1 : null, start: i, periods: p, plus: plus[k], short: Math.max(0, i + p - sl.length) };
      rows.push(r); i += p;
      for (var j = 0; j < plus[k]; j++) extra[i++] = { t: 'P', label: 'பயிற்சி / பிரசினம் தீர்த்தல்', rows: [r], n: j + 1, of: plus[k] };
      r.end = sl[Math.min(i, sl.length) - 1] || null;
      if (gEnd[k]) { var g = gEnd[k]; extra[i++] = { t: 'A', label: 'தொகுத்தறி மதிப்பீடு', rows: rows.slice(g[0], g[1] + 1) }; }
    });
    for (var z = 0; z < nR; z++) extra[i++] = { t: 'R', label: z === nR - 1 && nR > 1 ? 'தவணைப் பரீட்சை / பின்னூட்டல்' : 'தவணை மீட்டல்', rows: rows.slice() };
    return { slots: sl, rows: rows, extra: extra, need: need, have: sl.length, used: i };
  }
  /* date for period n of competency level lvl */
  function lessonSlot(st, c, scheme, ti, lvl, n) {
    var al = allocate(st, c, scheme, ti), r = al.rows.filter(function (x) { return String(x.l.lvl).split(/\s*\/\s*/).indexOf(String(lvl)) >= 0 || String(x.l.lvl) === String(lvl); })[0];
    if (!r) return null;
    var idx = r.start + (+n || 1) - 1, s = al.slots[idx];
    if (!s) return { lvlPeriods: r.periods };
    return { date: lk(s.date), day: s.day, week: s.week, slot: idx + 1, total: al.slots.length, lvlPeriods: r.periods };
  }
  /* what class c teaches on date d (yyyy-mm-dd) by the timetable + term plan: {ti, off, items:[{p, l, n, of}]} (l = null → மீட்டல் / கணிப்பீடு) */
  function atDate(st, c, scheme, ds) {
    var d = parse(ds), res = { ti: -1, off: '', items: [] };
    if (!d || !c) { res.off = 'திகதி இல்லை'; return res; }
    for (var i = 0; i < 3; i++) if (ranges(st.terms[i] || {}).some(function (r) { return d >= r[0] && d <= r[1]; })) { res.ti = i; break; }
    if (d.getDay() % 6 === 0) { res.off = 'வார இறுதி'; return res; }
    var hol = holidaySet(st)[iso(d)]; if (hol) { res.off = hol; return res; }
    if (res.ti < 0) { res.off = 'தவணைக் காலம் அல்ல (⚙ அமைப்புகளில் தவணைத் திகதிகள்)'; return res; }
    var al = allocate(st, c, scheme, res.ti), key = iso(d);
    al.slots.forEach(function (s, idx) {
      if (iso(s.date) !== key) return;
      var r = al.rows.filter(function (x) { return idx >= x.start && idx < x.start + x.periods; })[0];
      var x = r ? null : al.extra[idx];
      res.items.push({ p: s.p, l: r ? r.l : x && x.rows[0] ? x.rows[0].l : null, n: r ? idx - r.start + 1 : 0, of: r ? r.periods : 0, ex: x ? x.label : '' });
    });
    if (!res.items.length) res.off = DAYS[d.getDay()] + ' – இவ்வகுப்புக்கு நேரசூசியில் பாடவேளை இல்லை (அல்லது ⏭ தள்ளிவைக்கப்பட்டது)';
    return res;
  }

  /* ---------- A3 term scheme (தவணைக் குறிப்பு – Scheme of Lessons), in the layout teachers already submit:
     page 1 = details, aims, performance levels, sources, unit / period distribution, assessment plan, week × day map;
     then one page per week with a row for every period, filled from that period's lesson plan (LM(lvl, n) → lesson). ---------- */
  var LEVELS = [['அடிப்படை நிலை', 'எண்ணக்கருவை இனங்கண்டு, வழிகாட்டலுடன் எளிய பிரயோகம் செய்தல்.'], ['இடைநிலை', 'எண்ணக்கருவைச் சுயமாகப் பிரயோகித்து, முறையான படிமுறைகளுடன் தீர்வு காணல்.'], ['உயர்நிலை', 'புதிய / நடைமுறைச் சந்தர்ப்பங்களில் பிரயோகித்து, நியாயப்படுத்தி, ஆக்கபூர்வமாகத் தீர்வு காணல்.']];
  var SIGN4 = '<div class="sign sc-sign"><span>ஆசிரியர் ஒப்பம் / திகதி<br>………………………</span><span>பகுதித் தலைவர் ஒப்பம் / திகதி<br>………………………</span><span>பிரதி அதிபர் ஒப்பம் / திகதி<br>………………………</span><span>அதிபர் ஒப்பம் / பாடசாலை முத்திரை<br>………………………</span></div>';
  function richText(x) { return esc(x == null ? '' : x).replace(/&lt;(\/?)b&gt;/g, '<$1b>'); }
  function unitNo(l) { var m = String(l.unit || '').match(/(\d+)/); return m ? m[1] : ''; }
  function unitName(l) { return String(l.unit || '').replace(/^\s*(பாடம்|அலகு)\s*\d+\s*[–-]\s*/, '') || l.lvl_t || l.lvl; }
  function levelOf(n, of) { var q = n / Math.max(1, of); return q <= 0.34 ? 0 : q <= 0.67 ? 1 : 2; }
  function plan(st, c, scheme, ti, bw, LM) {
    LM = LM || function () { return null; };
    var al = allocate(st, c, scheme, ti), t = st.terms[ti] || {}, pm = classPmin(c, st.year), pw = perWeek(c), sl = al.slots;
    var subj = c.subject || '', gr = c.grade || '', title = subj + ' – தரம் ' + gr + (c.div ? ' ' + c.div : '') + ' · ' + TERM_NAMES[ti] + ' ' + st.year;
    var run = function (pg, of) { return '<div class="run"><span>' + esc(title) + '</span><span>தவணைக் குறிப்பு</span><span>பக்கம் ' + pg + ' / ' + of + '</span></div>'; };
    var sheet = function (inner, pg, of) { return '<table class="sheet a3 sc"><thead><tr><td>' + run(pg, of) + '</td></tr></thead><tbody><tr><td>' + inner + '</td></tr></tbody></table>'; };
    if (!scheme || !sl.length) return sheet('<h1 class="sc-h1">தவணைக் குறிப்பு <small>(Scheme of Lessons)</small></h1><div class="warnbox">' +
      (!scheme ? 'இந்த வகுப்புக்குப் பாடத்திட்டப் பொதி (scheme) இணைக்கப்படவில்லை. அமைப்புகளில் தெரிவு செய்க.' : 'தவணை ஆரம்ப / முடிவுத் திகதிகளையும் நேரசூசி நாட்களையும் அமைப்புகளில் இடுக.') + '</div>', 1, 1);
    // one entry per period
    var P = sl.slice(0, Math.max(al.used, 0)).map(function (s, idx) {
      var r = al.rows.filter(function (x) { return idx >= x.start && idx < x.start + x.periods; })[0];
      if (r) { var n = idx - r.start + 1; return { s: s, idx: idx, r: r, n: n, of: r.periods + (r.plus || 0), L: LM(r.l.lvl, n) }; }
      var x = al.extra[idx] || { t: 'R', label: 'தவணை மீட்டல்', rows: al.rows.slice(-1) };
      return { s: s, idx: idx, r: x.rows[x.rows.length - 1] || null, x: x, n: x.t === 'P' ? (x.rows[0].periods + x.n) : 0, of: x.t === 'P' ? x.rows[0].periods + x.of : 0 };
    });
    sl.slice(al.used).forEach(function (s, k) { P.push({ s: s, idx: al.used + k, r: al.rows[al.rows.length - 1] || null, x: { t: 'R', label: 'தவணை மீட்டல்', rows: al.rows.slice() } }); });
    var weeks = [], wk = {}; P.forEach(function (p) { if (!wk[p.s.week]) { wk[p.s.week] = []; weeks.push(p.s.week); } wk[p.s.week].push(p); });
    var W = weeks.length, pages = 1 + W, pno = function (i) { return pad(i + 1); };
    var compT = {}; (scheme.levels || []).forEach(function (l) { if (l.comp_t && !compT[l.comp]) compT[l.comp] = l.comp_t; });
    var tagL = function (i) { return '<span class="sc-tag">' + LEVELS[i][0] + '</span> '; };
    var figOf = function (L) { var f = (L.steps || []).map(function (x) { return x.fig; }).filter(function (f) { return f && f.type !== 'image'; })[0]; return f && window.GPFig ? '<div class="sc-fig">' + GPFig.render(f, { bw: true }) + '</div>' : ''; };
    var unitsRange = function (rows) { var u = rows.map(unitNo).filter(Boolean); return u.length ? 'அலகு ' + (u[0] === u[u.length - 1] ? u[0] : u[0] + ' – ' + u[u.length - 1]) : rows.map(function (r) { return r.lvl; }).join(', '); };
    // ---------- page 1 ----------
    var nL = al.need, nX = { P: 0, A: 0, R: 0 }; P.forEach(function (p) { if (p.x) nX[p.x.t]++; });
    var h = '<div class="sc-top"><img class="lp-logo" src="img/logo.svg" alt=""><div><h1 class="sc-h1">தவணைக் குறிப்பு <small>(Scheme of Lessons)</small></h1>' +
      '<div class="lp-sub">' + esc(title) + ' · ' + sl.length + ' பாடவேளைகள் (' + W + ' வாரங்கள்)</div>' +
      '<div class="lp-sub">காலப்பகுதி : ' + termText(t) + ' · பாடவேளை ஒன்றின் காலம் : ' + pm + ' நிமிடங்கள் · வாரம் ' + pw + ' பாடவேளைகள்</div></div></div>';
    // unit shading for the map / chart (grayscale patterns, one per unit)
    var uIdx = {}; al.rows.forEach(function (r, i) { uIdx[r.l.lvl] = i % 8; });
    var shade = function (p) { return p.x && p.x.t !== 'P' ? 'ux' : 'u' + (p.r ? uIdx[p.r.l.lvl] : 0); };
    h += '<div class="sc-3col"><div>';
    h += '<table class="kv sc-kv"><tr><td class="k">ஆசிரியரின் பெயர்</td><td>' + esc(st.name || '') + '</td></tr><tr><td class="k">பாடசாலைப் பெயரும் முகவரியும்</td><td>' + esc(st.school || '') + '</td></tr>' +
      '<tr><td class="k">பாடமும் வகுப்பும்</td><td>' + esc(subj) + ' – தரம் ' + esc(gr) + (c.div ? ' ' + esc(c.div) : '') + '</td></tr>' +
      '<tr><td class="k">பாடவேளைப் பகிர்வு</td><td>கிடைப்பவை ' + sl.length + ' = பாடங்கள் ' + nL + (nX.P ? ' + பயிற்சி ' + nX.P : '') + (nX.A ? ' + தொகுத்தறி மதிப்பீடு ' + nX.A : '') + (nX.R ? ' + மீட்டல் / தவணைப் பரீட்சை ' + nX.R : '') + (al.need > sl.length ? ' <b class="bad">(' + (al.need - sl.length) + ' பாடவேளைகள் குறைவு)</b>' : '') + '</td></tr></table>';
    h += '<h3 class="tp-h3">தவணைக் குறிப்பின் நோக்கு</h3><p class="sc-p">இத்தவணைக் குறிப்பு, தேசிய கல்வி நிறுவகத்தின் தரம் ' + esc(+gr || gr) + ' ' + esc(subj) + ' பாடத்திட்டம், ஆசிரியர் வழிகாட்டி, பாடநூல், பாடசாலை வருடாந்தத் திட்டமிடல் ஆகியவற்றில் தரப்பட்டுள்ள தேர்ச்சிகள், தேர்ச்சி மட்டங்கள், கற்றற் பேறுகள் என்பவற்றை அடிப்படையாகக் கொண்டு, ' +
      esc(TERM_NAMES[ti]) + 'யின் ' + sl.length + ' பாடவேளைகளுக்கென (' + termText(t) + ') ஒழுங்கமைக்கப்பட்டுள்ளது. ஒவ்வொரு பாடவேளையும் அறிவு, திறன், மனப்பாங்கு ஆகிய மூன்று களங்களையும் ஒன்றிணைத்து, மாணவர் மையச் செயற்பாட்டு முறைகள், தொடர் கணிப்பீடு, தொகுத்தறி மதிப்பீடு ஆகியவற்றுடன் திட்டமிடப்பட்டுள்ளது.</p>';
    h += '<table class="tp sc-lv"><thead><tr><th colspan="2">செயல்திறன் தரநிலை மட்டங்கள்</th></tr></thead><tbody>' + LEVELS.map(function (x) { return '<tr><td><span class="sc-tag">' + x[0] + '</span></td><td>' + x[1] + '</td></tr>'; }).join('') + '</tbody></table>';
    h += '<h3 class="tp-h3">ஆதார ஆவணங்கள்</h3><ul class="sc-ul"><li>' + esc((scheme.meta || {}).source || 'ஆசிரியர் வழிகாட்டி') + ', தேசிய கல்வி நிறுவகம்.</li><li>' + esc(subj) + ' – பாடநூல், தரம் ' + esc(+gr || gr) + ', கல்வி வெளியீட்டுத் திணைக்களம்.</li><li>தரம் ' + esc(+gr || gr) + ' ' + esc(subj) + ' – வருடாந்தத் திட்டமிடல் ' + esc(st.year) + '.</li></ul>';
    var asm = P.filter(function (p) { return p.x && p.x.t !== 'P'; });
    if (asm.length) h += '<h3 class="tp-h3">மதிப்பீட்டு அட்டவணை</h3><table class="tp sc-as"><thead><tr><th>பா.வே.</th><th>திகதி</th><th>அலகு</th><th>மதிப்பீட்டுக் கருவி</th></tr></thead><tbody>' + asm.map(function (p) {
      return '<tr><td class="c">' + pno(p.idx) + '</td><td class="c">' + lk(p.s.date) + '</td><td>' + esc(unitsRange(p.x.rows.map(function (r) { return r.l; }))) + '</td><td>' + (p.x.t === 'A' ? 'எழுத்து மதிப்பீடு (பல்தேர்வு, குறுவிடை, கட்டமைப்பு) + பின்னூட்டல்' : esc(p.x.label)) + '</td></tr>'; }).join('') + '</tbody></table>';
    h += '<p class="small">சுருக்கங்கள்: ஆ.வ. – ஆசிரியர் வழிகாட்டி · பா.வே. – பாடவேளை · வா. – வாரம் · பக். – பக்கம்</p>';
    h += '</div><div>';
    // unit / period distribution + bar chart + approaches
    var seq = [];
    al.rows.forEach(function (r) { seq.push({ r: r, a: r.start, b: r.start + r.periods + (r.plus || 0) - 1 }); });
    P.forEach(function (p) { if (p.x && p.x.t !== 'P') seq.push({ x: p.x, a: p.idx, b: p.idx }); });
    seq.sort(function (a, b) { return a.a - b.a; });
    var wOf = function (idx) { var s = P[idx] && P[idx].s; return s ? s.week : ''; };
    var wTxt = function (a, b) { var x = pad(wOf(a)), y = pad(wOf(b)); return x === y ? x : x + ' – ' + y; };
    var tot = 0, lastComp = null, maxN = 1;
    seq.forEach(function (q) { maxN = Math.max(maxN, q.b - q.a + 1); });
    var distRows = seq.map(function (q) {
      if (q.x) { tot += 1; return '<tr class="sc-x"><td class="c">–</td><td colspan="3">' + esc(q.x.label) + (q.x.t === 'A' ? ' (' + esc(unitsRange(q.x.rows.map(function (r) { return r.l; }))) + ')' : '') + '</td><td class="c">01</td><td class="c">' + pno(q.a) + '</td><td class="c">' + pad(wOf(q.a)) + '</td><td>–</td></tr>'; }
      var l = q.r.l, n = q.b - q.a + 1; tot += n;
      var cc = l.comp !== lastComp ? esc(l.comp) : '〃'; lastComp = l.comp;
      return '<tr' + (q.r.short ? ' class="short"' : '') + '><td class="c">' + esc(unitNo(l) || '') + '</td><td>' + esc(unitName(l)) + '</td><td class="c">' + cc + '</td><td class="c">' + esc(l.lvl) + '</td><td class="c">' + pad(n) + (q.r.plus ? '<small> (' + q.r.periods + '+' + q.r.plus + ')</small>' : '') + '</td>' +
        '<td class="c">' + pno(q.a) + ' – ' + pno(Math.min(q.b, sl.length - 1)) + '</td><td class="c">' + wTxt(q.a, Math.min(q.b, sl.length - 1)) + '</td><td>' + esc(((l.tg || {}).pages || '').replace(/^ஆ\.வ\.\s*/, 'ஆ.வ. ')) + '</td></tr>';
    }).join('');
    h += '<h3 class="tp-h3">பாட அலகுகளும் பாடவேளைப் பகிர்வும்</h3><table class="tp sc-dist"><thead><tr><th>அலகு</th><th>பாட அலகு</th><th>தேர்ச்சி</th><th>தேர்ச்சி மட்டம்</th><th>பா.வே.</th><th>பா.வே. இல.</th><th>வாரம்</th><th>ஆ.வ. பக்.</th></tr></thead><tbody>' + distRows +
      '<tr class="sc-tot"><td></td><td><b>மொத்தம்</b></td><td></td><td></td><td class="c"><b>' + pad(tot) + '</b></td><td class="c">01 – ' + pno(P.length - 1) + '</td><td class="c">' + pad(weeks[0]) + ' – ' + pad(weeks[W - 1]) + '</td><td></td></tr></tbody></table>' +
      '<p class="small muted">(n+m) = ஆசிரியர் வழிகாட்டியின் பாடவேளைகள் + பயிற்சி / பிரசினம் தீர்த்தல் பாடவேளைகள்.</p>';
    h += '<h3 class="tp-h3">பாடவேளைப் பகிர்வு வரைபு</h3><div class="sc-bars">' + seq.map(function (q) {
      var n = q.b - q.a + 1, lab = q.x ? (q.x.t === 'A' ? 'மதிப்பீடு (' + unitsRange(q.x.rows.map(function (r) { return r.l; })) + ')' : q.x.label) : (unitNo(q.r.l) ? unitNo(q.r.l) + '. ' : '') + unitName(q.r.l);
      return '<div class="sc-bar"><span>' + esc(lab) + '</span><i class="' + (q.x ? 'ux' : 'u' + uIdx[q.r.l.lvl]) + '" style="width:' + Math.max(4, Math.round(n / maxN * 100)) + '%"></i><b>' + n + '</b></div>'; }).join('') +
      '<div class="sc-bar sc-bart">மொத்தம் = ' + P.length + ' பாடவேளைகள் (' + W + ' வாரங்கள்)</div></div>';
    h += '</div><div>';
    // week × day map
    var maxD = 0; weeks.forEach(function (w) { maxD = Math.max(maxD, wk[w].length); });
    h += '<h3 class="tp-h3">பாடவேளை வரைபடம் (வாரம் × நாள்)</h3><table class="tp sc-map"><thead><tr><th></th>' + (function () { var s = ''; for (var d = 1; d <= maxD; d++) s += '<th>நாள் ' + d + '</th>'; return s; })() + '</tr></thead><tbody>' +
      weeks.map(function (w) { return '<tr><th>வாரம் ' + pad(w) + '</th>' + wk[w].map(function (p) { return '<td class="sc-m ' + shade(p) + '"><b>பா.வே. ' + pno(p.idx) + '</b><span>' + (p.x ? (p.x.t === 'A' ? 'மதிப்பீடு' : p.x.t === 'P' ? 'பயிற்சி · அ.' + esc(unitNo(p.r.l)) : 'மீட்டல்') : 'அலகு ' + esc(unitNo(p.r.l) || p.r.l.lvl)) + '</span><small>' + lk(p.s.date) + '</small></td>'; }).join('') + (function () { var s = ''; for (var d = wk[w].length; d < maxD; d++) s += '<td></td>'; return s; })() + '</tr>'; }).join('') + '</tbody></table>';
    h += '<div class="sc-leg">' + al.rows.map(function (r) { return '<span><i class="u' + uIdx[r.l.lvl] + '"></i>அலகு ' + esc(unitNo(r.l) || r.l.lvl) + '</span>'; }).join('') + '<span><i class="ux"></i>மதிப்பீடு / மீட்டல்</span></div>';
    var rsT = ranges(t), hol = (st.holidays || []).concat(st.calHolidays || []).filter(function (x) { var d = parse(x.from); return d && d.getDay() % 6 && rsT.some(function (r) { return d >= r[0] && d <= r[1]; }); }).sort(function (a, b) { return parse(a.from) - parse(b.from); });
    if (hol.length) h += '<p class="small"><b>விடுமுறைகள்:</b> ' + hol.map(function (x) { return esc(x.name || '') + ' (' + lk(parse(x.from)) + ')'; }).join('; ') + '</p>';
    h += '<h3 class="tp-h3">திட்டமிடலில் பின்பற்றிய அணுகுமுறைகள்</h3><ul class="sc-ul sc-ul2">' + ['ஆ.வ. மாதிரிச் செயற்பாடுகள் (செயற்பாட்டு முறை, விளையாட்டு, விரிவுரை – கலந்துரையாடல்)', 'குழு / சோடி / தனியாள் செயற்பாடுகளின் சமநிலை; வேறுபடுத்திய கற்பித்தல், குறைதீர் – விருத்திச் செயற்பாடுகள்', 'கண்டறிதல் முறை, பிரசினம் தீர்த்தல்; தொடர் கணிப்பீடு (அவதானிப்புப் பட்டியல், வெளியேறும் அட்டை); பல்லூடகம், e-தக்சலாவ'].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>';
    h += SIGN4.replace('sc-sign', 'sc-sign sc-sign2') + '</div></div>';
    var out = sheet(h, 1, pages);
    // ---------- week pages ----------
    weeks.forEach(function (w, wi) {
      var ps = wk[w], a = ps[0], b = ps[ps.length - 1];
      var us = []; ps.forEach(function (p) { if (p.r) { var u = (unitNo(p.r.l) ? unitNo(p.r.l) + '. ' : '') + unitName(p.r.l); if (us.indexOf(u) < 0) us.push(u); } });
      var prog = '<div class="sc-prog">' + weeks.map(function (x, k) { return '<span class="' + (k < wi ? 'done' : k === wi ? 'now' : '') + '">வா.' + pad(x) + '</span>'; }).join('') + '</div>';
      var g = '<div class="sc-wh"><h2>தவணைக் குறிப்பு <small>(Scheme of Work)</small> · வாரம் ' + pad(w) + '</h2>' +
        '<table class="kv sc-wkv"><tr><td class="k">பாடம்</td><td>' + esc(subj) + '</td><td class="k">தரம்</td><td>' + esc(gr) + (c.div ? ' ' + esc(c.div) : '') + '</td><td class="k">ஆண்டு / தவணை</td><td>' + esc(st.year) + ' · ' + pad(ti + 1) + '</td>' +
        '<td class="k">பாடவேளைகள்</td><td>' + pad(ps.length) + ' (பா.வே. ' + pno(a.idx) + ' – ' + pno(b.idx) + ')</td><td class="k">காலம்</td><td>' + lk(a.s.date) + ' – ' + lk(b.s.date) + '</td></tr>' +
        '<tr><td class="k">பாட அலகு(கள்)</td><td colspan="9">' + us.map(esc).join(' · ') + '</td></tr></table>' + prog + '</div>';
      g += '<table class="tp sc-wt"><colgroup><col style="width:6%"><col style="width:6%"><col style="width:18.5%"><col style="width:9%"><col style="width:16.5%"><col style="width:3%"><col style="width:9%"><col style="width:9%"><col style="width:9%"><col style="width:5%"><col style="width:3.8%"><col style="width:2.6%"><col style="width:2.6%"></colgroup>' +
        '<thead><tr><th>தேர்ச்சி</th><th>தேர்ச்சி மட்டம்</th><th>கற்றற் பேறு<br><small>(அறிவு, திறன், மனப்பாங்கு)</small></th><th>செயல்திறன் தரநிலை</th><th>பாடம் / தலைப்பு / செயற்பாடு</th><th>பா.வே.</th><th>கற்றல் – கற்பித்தல் வளங்கள்</th><th>முறைகளும் நுட்பங்களும்</th><th>கணிப்பீடும் மதிப்பீடும்</th><th>கற்பிக்க உத்தேசித்த திகதி</th><th>கற்பித்த திகதி</th><th>வேறு</th><th>ஒப்பம்</th></tr></thead><tbody>';
      var lastLvl = null;
      ps.forEach(function (p, k) {
        var r = p.r, l = r ? r.l : {}, L = p.L, x = p.x;
        if (r && (!x || x.t === 'P') && ((!x && p.n === 1) || k === 0)) g += '<tr class="sc-uh"><td colspan="13"><b>' + esc(l.unit || l.lvl_t || l.lvl) + (k === 0 && !(p.n === 1 && !x) ? ' (தொடர்ச்சி)' : '') + '</b> · தேர்ச்சி ' + esc(l.comp) + ' · தேர்ச்சி மட்டம் ' + esc(l.lvl) + ' · ஒதுக்கிய பாடவேளைகள்: ' + pad(r.periods + (r.plus || 0)) + (r.plus ? ' (' + r.periods + ' பாடம் + ' + r.plus + ' பயிற்சி)' : '') + (((l.tg || {}).pages) ? ' · ' + esc(l.tg.pages) : '') + ((LM.terms || {})[l.lvl] ? ' · <b>கலைச்சொற்கள்:</b> ' + LM.terms[l.lvl].map(function (q) { return esc(q[0]) + ' – ' + esc(q[1]); }).join(' · ') : '') + '</td></tr>';
        var lo, lev, topic, res, meth, ev;
        if (x && x.t !== 'P') {
          lo = '<li>கற்ற எண்ணக்கருக்களை மீட்டு, தமது அடைவை மதிப்பிடுவர்.</li><li>பல்வேறு வடிவ வினாக்களுக்குச் சுயமாக விடையளிப்பர்.</li><li>பின்னூட்டலை ஏற்று, குறைகளைத் திருத்திக்கொள்வதில் ஆர்வம் காட்டுவர்.</li>';
          lev = tagL(2) + 'கற்றவற்றைப் பிரயோகித்து, தரப்பட்ட நேரத்தினுள் படிமுறைகளுடன் விடையளிப்பர்.'; topic = '<span class="sc-tag">பா.வே. ' + pno(p.idx) + '</span> <b>' + esc(x.label) + '</b><br>' + esc(unitsRange(x.rows.map(function (q) { return q.l; })));
          res = x.t === 'A' ? 'மதிப்பீட்டுத் தாள்; புள்ளியிடல் திட்டம்; பின்னூட்டல் அட்டை' : 'மீட்டல் வினாத்தொகுதி; முந்திய பயிற்சித் தாள்கள்';
          meth = 'தனியாள் எழுத்துப் பணி; திருத்தி விளக்குதல்; குறைதீர் கற்பித்தல்.'; ev = x.t === 'A' ? 'எழுத்து மதிப்பீடு (பல்தேர்வு, குறுவிடை, கட்டமைப்பு) + பின்னூட்டல்' : esc(x.label);
        } else if (x) {
          lo = '<li>' + esc(unitName(l)) + ' அலகில் கற்ற எண்ணக்கருக்களை நினைவுகூர்வர்.</li><li>அவற்றைப் பல்வகைப் பிரசினங்களுக்குப் படிமுறையாகப் பிரயோகிப்பர்.</li><li>சக மாணவருடன் தீர்வுகளைப் பகிர்ந்து, சுய திருத்தத்தில் ஈடுபடுவர்.</li>';
          lev = tagL(x.n === x.of ? 2 : 1) + 'கற்ற எண்ணக்கருக்களைப் பல்வகைப் பிரசினங்களுக்குப் பிரயோகிப்பர்.'; topic = '<span class="sc-tag">பா.வே. ' + pno(p.idx) + '</span> <b>பயிற்சி / பிரசினம் தீர்த்தல்</b><br>' + esc(unitName(l)) + ' – பாடநூல் பயிற்சிகள், மேலதிகப் பிரசினங்கள்';
          res = 'பாடநூல் பயிற்சிகள்; பயிற்சித் தாள்; விடைத் திட்டம்'; meth = 'தனியாள் / சோடிப் பயிற்சி; குறைதீர் மற்றும் விருத்திச் செயற்பாடுகள்.'; ev = 'பயிற்சித் தாள் – சுய / சக மதிப்பீடு';
        } else if (L) {
          var los = (L.lo || []).slice(0, 3), tag = los.length === 3 ? ['அ', 'தி', 'ம'] : [];
          lo = los.map(function (q, j) { return '<li>' + (tag[j] ? '<b>' + tag[j] + ':</b> ' : '') + esc(q) + '</li>'; }).join('');
          var lv = levelOf(p.n, p.of); lev = tagL(lv) + ((L.crit || [])[0] ? esc(L.crit[0]) : '');
          topic = '<span class="sc-tag">பா.வே. ' + pno(p.idx) + '</span><br><b>' + esc(unitNo(l) ? unitNo(l) + '.' + p.n + ' ' : '') + esc(L.topic_short || L.topic || '') + '</b>' + (L.topic && L.topic_short && L.topic !== L.topic_short ? '<div class="sc-act">' + esc(L.topic.length > 110 ? L.topic.slice(0, 108) + '…' : L.topic) + '</div>' : (L.act ? '<div class="sc-act">' + esc(L.act.length > 110 ? L.act.slice(0, 108) + '…' : L.act) + '</div>' : '')) + figOf(L);
          res = (L.res || []).map(esc).join('; '); meth = richText(L.meth || ''); ev = esc((L.eval || {}).what || (L.crit || []).join('; '));
        } else {
          lo = ((l.tg || {}).lo || []).slice(0, 3).map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('');
          lev = tagL(levelOf(p.n, p.of)); topic = '<span class="sc-tag">பா.வே. ' + pno(p.idx) + '</span><br><b>' + pad(p.n) + ' / ' + pad(r.periods) + '</b> · ' + esc(unitName(l)) + '<div class="sc-act muted">பாடக்குறிப்பு தயாராகிறது</div>';
          res = 'பாடநூல்; பயிற்சித் தாள்'; meth = '—'; ev = esc((l.assess || '').split(';')[0]);
        }
        var cells = '';
        var key = x && x.t !== 'P' ? '#' + p.idx : l.lvl;
        if (lastLvl !== key || (!x && p.n === 1)) {
          var span = 1, same = function (q) { return q.r === r && (!q.x || q.x.t === 'P') && !(q.n === 1 && !q.x); };
          if (!(x && x.t !== 'P')) for (var j = k + 1; j < ps.length && same(ps[j]); j++) span++;
          if (x && x.t !== 'P') {
            var rs2 = x.rows, cs = rs2.map(function (q) { return q.l.comp; }).filter(function (v, i, a) { return a.indexOf(v) === i; }), vs = rs2.map(function (q) { return q.l.lvl; });
            cells = '<td><b>' + esc(cs.join(', ')) + '</b></td><td><b>' + esc(vs.join(', ')) + '</b></td>';
          } else cells = '<td rowspan="' + span + '"><b>' + esc(l.comp || '') + '</b><div class="sc-ct">' + esc(compT[l.comp] || '') + '</div></td><td rowspan="' + span + '"><b>' + esc(l.lvl || '') + '</b><div class="sc-ct">' + esc(l.lvl_t || '') + '</div></td>';
          lastLvl = x && x.t !== 'P' ? '#' + p.idx : l.lvl;
        }
        g += '<tr class="' + (x ? 'sc-x ' + x.t : '') + '">' + cells + '<td><ul class="sc-lo">' + lo + '</ul></td><td>' + lev + '</td><td>' + topic + '</td><td class="c">01</td><td>' + res + '</td><td>' + meth + '</td><td>' + ev + '</td>' +
          '<td class="c">' + lk(p.s.date) + '<br><small>' + esc(p.s.day) + '</small></td><td class="c">' + (p.s.mark === 'd' ? '✓' : '') + '</td><td></td><td></td></tr>';
      });
      g += '</tbody></table>';
      g += '<div class="sc-refl"><div><b>வாராந்த மீளாய்வு / பிரதிபலிப்புக் குறிப்பு :</b><div class="dl"></div></div><div><b>பகுதித் தலைவர் / பிரதி அதிபரின் ஆலோசனை :</b><div class="dl"></div></div></div>' + SIGN4;
      out += sheet(g, wi + 2, pages);
    });
    return out;
  }
  return { isReform: isReform, autoMin: autoMin, load: load, save: save, classPmin: classPmin, perWeek: perWeek, className: className,
    slots: slots, allocate: allocate, gridOn: gridOn, inGrid: inGrid, normalize: normalize, holidaySet: holidaySet, iso: iso, ranges: ranges, termText: termText, applyCalendar: applyCalendar, SCHOOL_TYPES: SCHOOL_TYPES, lessonSlot: lessonSlot, atDate: atDate, plan: plan, SIGN4: SIGN4, termIndex: termIndex, TERM_NAMES: TERM_NAMES, DAYS: DAYS, parse: parse, lk: lk };
})();
