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
  function allocate(st, c, scheme, ti) {
    var sl = slots(st, c, ti), lv = levelsFor(scheme, ti), i = 0, rows = [];
    lv.forEach(function (l) {
      var p = +l.periods || 0, s0 = sl[i], s1 = sl[Math.min(i + p, sl.length) - 1];
      rows.push({ l: l, from: s0, to: i + p <= sl.length ? s1 : null, start: i, periods: p, short: Math.max(0, i + p - sl.length) });
      i += p;
    });
    return { slots: sl, rows: rows, need: i, have: sl.length };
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
      res.items.push({ p: s.p, l: r ? r.l : null, n: r ? idx - r.start + 1 : 0, of: r ? r.periods : 0 });
    });
    if (!res.items.length) res.off = DAYS[d.getDay()] + ' – இவ்வகுப்புக்கு நேரசூசியில் பாடவேளை இல்லை (அல்லது ⏭ தள்ளிவைக்கப்பட்டது)';
    return res;
  }

  /* ---------- A3 term plan ---------- */
  function plan(st, c, scheme, ti, bw) {
    var al = allocate(st, c, scheme, ti), t = st.terms[ti] || {}, pm = classPmin(c, st.year), pw = perWeek(c);
    var head = '<span>தவணைத் திட்டம் · ' + esc(TERM_NAMES[ti]) + ' ' + esc(st.year) + '</span><span>' + esc(className(c)) + '</span><span>' + esc(st.school || '') + '</span>';
    var mod = !!(scheme && scheme.meta && scheme.meta.format === 'module');
    var h = '<div class="tp-title"><img class="lp-logo" src="img/logo.svg" alt=""><div><h1>தவணைத் திட்டம் <small>(Term Plan)</small></h1>' +
      '<div class="lp-sub">' + esc(c.subject) + ' · தரம் ' + esc(c.grade) + (c.div ? ' ' + esc(c.div) : '') + ' · ' + esc(TERM_NAMES[ti]) + ' ' + esc(st.year) + '</div></div>' +
      '<table class="kv tp-kv"><tr><td class="k">ஆசிரியர்</td><td>' + esc(st.name || '……………………') + '</td><td class="k">பாடசாலை</td><td>' + esc(st.school || '……………………') + '</td></tr>' +
      '<tr><td class="k">தவணைக் காலம்</td><td>' + termText(t) + '</td><td class="k">பாடவேளை</td><td>' + pm + ' நிமிடம் · வாரம் ' + pw + ' பாடவேளைகள் (' + [1, 2, 3, 4, 5].filter(function (d) { return +(c.tt || {})[d]; }).map(function (d) { return DAYS[d] + (c.tt[d] > 1 ? ' ×' + c.tt[d] : ''); }).join(', ') + ')</td></tr>' +
      '<tr><td class="k">கிடைக்கும் பாடவேளைகள்</td><td>' + al.have + '</td><td class="k">தேவையான பாடவேளைகள்</td><td>' + al.need + (al.need > al.have ? ' <b class="bad">(' + (al.need - al.have) + ' குறைவு)</b>' : al.have > al.need ? ' (' + (al.have - al.need) + ' மேலதிகம் – மீட்டல் / கணிப்பீடு)' : '') + '</td></tr></table></div>';
    if (!scheme) h += '<div class="warnbox">இந்த வகுப்புக்குப் பாடத்திட்டப் பொதி (scheme) இணைக்கப்படவில்லை. அமைப்புகளில் தெரிவு செய்க.</div>';
    else if (!al.have) h += '<div class="warnbox">தவணை ஆரம்ப / முடிவுத் திகதிகளையும் நேரசூசி நாட்களையும் அமைப்புகளில் இடுக.</div>';
    h += '<table class="tp"><thead><tr><th>இல.</th><th style="width:20%">' + (mod ? 'மொடியூல் (Module)' : 'தேர்ச்சி') + '</th><th style="width:22%">' + (mod ? 'கற்றல் அலகு' : 'தேர்ச்சி மட்டம்') + '</th><th style="width:16%">அலகு / பாடப்பரப்பு</th><th>பாடவேளைகள்</th><th>ஆரம்பம்</th><th>முடிவு</th><th>வாரம்</th><th style="width:13%">' + (mod ? 'கணிப்பீடு (CAM / SAM)' : 'கணிப்பீடு') + '</th><th style="width:9%">குறிப்பு</th></tr></thead><tbody>';
    var lastComp = null;
    al.rows.forEach(function (r, i) {
      var l = r.l, compCell = l.comp !== lastComp ? '<b>' + esc(l.comp) + '</b> ' + esc(l.comp_t || '') : '<span class="ditto">〃 ' + esc(l.comp) + '</span>';
      lastComp = l.comp;
      h += '<tr' + (r.short ? ' class="short"' : '') + '><td>' + (i + 1) + '</td><td>' + compCell + '</td><td><b>' + esc(l.lvl) + '</b> ' + esc(l.lvl_t || '') + '</td><td>' + esc(l.unit || '') + '</td><td class="c">' + pad(r.periods) + '</td>' +
        '<td class="c">' + (r.from ? lk(r.from.date) : '—') + '</td><td class="c">' + (r.to ? lk(r.to.date) : (r.short ? '<b class="bad">நேரம் போதாது</b>' : '—')) + '</td>' +
        '<td class="c">' + (r.from ? pad(r.from.week) + (r.to && r.to.week !== r.from.week ? '–' + pad(r.to.week) : '') : '') + '</td><td>' + esc(l.assess || '') + '</td><td></td></tr>';
    });
    h += '</tbody></table>';
    // week grid
    if (al.slots.length) {
      var weeks = {};
      al.slots.forEach(function (s, idx) { (weeks[s.week] = weeks[s.week] || []).push(idx); });
      var lvlAt = function (idx) { var r = al.rows.filter(function (x) { return idx >= x.start && idx < x.start + x.periods; })[0]; return r ? r.l.lvl : 'மீட்டல்'; };
      h += '<h3 class="tp-h3">வாராந்தப் பகிர்வு</h3><div class="weeks">' + Object.keys(weeks).map(function (w) {
        var ids = weeks[w], a = al.slots[ids[0]].date, b = al.slots[ids[ids.length - 1]].date, lv = [];
        ids.forEach(function (x) { var v = lvlAt(x); if (lv.indexOf(v) < 0) lv.push(v); });
        return '<div class="wk"><b>வாரம் ' + pad(w) + '</b><span>' + lk(a).slice(0, 5) + '–' + lk(b).slice(0, 5) + '</span><span>' + ids.length + ' பா.வே.</span><em>' + lv.map(esc).join(', ') + '</em></div>';
      }).join('') + '</div>';
    }
    var rsT = ranges(t), hol = (st.holidays || []).concat(st.calHolidays || []).filter(function (x) { var d = parse(x.from); return d && d.getDay() % 6 && rsT.some(function (r) { return d >= r[0] && d <= r[1]; }); })
      .sort(function (a, b) { return parse(a.from) - parse(b.from); });
    if (hol.length) h += '<p class="small"><b>விடுமுறைகள்:</b> ' + hol.map(function (x) { return esc(x.name || '') + ' (' + lk(parse(x.from)) + (x.to && x.to !== x.from ? ' – ' + lk(parse(x.to)) : '') + ')'; }).join('; ') + '</p>';
    h += '<div class="sign tp-sign"><span>ஆசிரியர் ஒப்பம் : ………………………</span><span>பகுதித் தலைவர் : ………………………</span><span>அதிபர் : ………………………</span><span>திகதி : ……………</span></div>';
    return '<table class="sheet a3"><thead><tr><td><div class="run">' + head + '</div></td></tr></thead><tbody><tr><td>' + h + '</td></tr></tbody></table>';
  }
  return { isReform: isReform, autoMin: autoMin, load: load, save: save, classPmin: classPmin, perWeek: perWeek, className: className,
    slots: slots, allocate: allocate, gridOn: gridOn, inGrid: inGrid, normalize: normalize, holidaySet: holidaySet, iso: iso, ranges: ranges, termText: termText, applyCalendar: applyCalendar, SCHOOL_TYPES: SCHOOL_TYPES, lessonSlot: lessonSlot, atDate: atDate, plan: plan, termIndex: termIndex, TERM_NAMES: TERM_NAMES, DAYS: DAYS, parse: parse, lk: lk };
})();
