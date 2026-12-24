/* GuruPlan – Grade 1 (2026/27 reform) for the class teacher.
   Primary grades have no 40-minute periods: one class teacher, every subject, unequal time slots (ED/09/12/06/14, 28.10.2026),
   TG topics counted in hours, and assessment by criteria – «பாண்டித்தியம் அடைந்துள்ளார் / தொலைவில் உள்ளார்», no marks.
   Routes  #/p1 (today) · #/p1/day/<iso> · #/p1/setup · #/p1/tt (timetable, print) · #/p1/term · #/p1/reg/<subj>/<term>
           #/p1/act/<subj>/<unit>/<act> (the TG activity in full) · #/p1/chk (checklists)
   Data    data/schemes/g01-<subj>.json (tools/tg_primary.py) · settings st.p1 = {cls, rel, students[], reg{}, chk{}, refl{}, skip{}} */
var GPP = (function () {
  'use strict';
  var SUBJ = {
    tam: { n: 'தமிழ்', i: '🔤' }, mat: { n: 'கணிதம்', i: '🔢' }, era: { n: 'அ.வி.சு.சா.செ.', f: 'அடிப்படை விஞ்ஞானமும் சுற்றாடல் சார்ந்த செயற்பாடுகளும்', i: '🌱' },
    rel: { n: 'சமயமும் விழுமியங்களும்', i: '🕌' }, eng: { n: 'ஆங்கிலம்', f: 'செயற்பாடு சார்ந்த வாய்மொழி ஆங்கிலம்', i: '🗣' },
    sin: { n: 'இரண்டாம் தேசிய மொழி', i: '🇱🇰' }, aes: { n: 'அழகியல்', i: '🎨' }, hpe: { n: 'சுகாதாரமும் உடலியக்கமும்', i: '🤸' },
    asm: { n: 'காலைக்கூட்டமும் சமய அனுட்டானமும்', i: '🔔' }, meal: { n: 'உணவு வேளை', i: '🍚' }, brk: { n: 'இடைவேளை', i: '⏸' },
    co: { n: 'இணைப்பாடவிதானச் செயற்பாடுகள்', i: '⚽' }
  };
  var RELS = { isl: 'இஸ்லாம்', sai: 'சைவம்', chr: 'கிறிஸ்தவம்', cat: 'கத்தோலிக்கம்', bud: 'பௌத்தம்' };
  /* the Ministry's model timetable for Grades 1–2, 2027 (days 1–5 = Mon–Fri) */
  var MODEL = [
    ['7:30', '7:45', 'asm'], ['7:45', '7:55', 'hpe'], ['7:55', '8:15', 'meal'], ['8:15', '9:15', 'tam'], ['9:15', '9:50', 'mat'],
    ['9:50', '10:05', ['mat', 'rel', 'rel', 'rel', 'rel']], ['10:05', '10:15', 'eng'], ['10:15', '10:25', 'brk'],
    ['10:25', '11:05', 'era'], ['11:05', '11:30', ['era', 'era', 'era', 'aes', 'aes']], ['11:30', '11:45', ['rel', 'sin', 'sin', 'co', 'co']]
  ];
  var TEACH_ALL = ['tam', 'mat', 'era', 'rel', 'eng', 'sin', 'aes'];    // subjects with a TG scheme
  var TEACH = TEACH_ALL.slice(), G = 1;                                  // this teacher's: English may be another teacher's; grade 1 or 2 (reform)
  var FILE = { tam: 'g01-tam', mat: 'g01-mat', era: 'g01-era', eng: 'g01-eng', sin: 'g01-sin', aes: 'g01-aes', rel: { isl: 'g01-isl' } };
  var DN = ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'];
  var cache = {};

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mins(t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; }
  function subjAt(row, wd) { return Array.isArray(row[2]) ? row[2][wd - 1] : row[2]; }
  function dayRows(wd) { return MODEL.map(function (r) { return { from: r[0], to: r[1], len: mins(r[1]) - mins(r[0]), s: subjAt(r, wd) }; }); }
  function blocks(wd) { var rows = []; dayRows(wd).forEach(function (r, k) { var pr = rows[rows.length - 1]; if (pr && pr.s === r.s) { pr.to = r.to; pr.len += r.len; } else rows.push(Object.assign({ k: k }, r)); }); return rows; }
  function weekly(s) { var m = 0; for (var d = 1; d <= 5; d++) dayRows(d).forEach(function (r) { if (r.s === s) m += r.len; }); return m; }
  function fileOf(s, p1) { var f = FILE[s]; f = typeof f === 'object' ? f[p1.rel] : f; return f ? f.replace(/^g01/, 'g0' + G) : f; }

  function scheme(env, s, p1) {
    var f = fileOf(s, p1); if (!f) return Promise.resolve(null);
    if (cache[f]) return Promise.resolve(cache[f]);
    return env.getJSON('data/schemes/' + f + '.json').then(function (d) { cache[f] = d; return d; }).catch(function () { return null; });
  }
  function slug(x) { return String(x).replace(/[^0-9A-Za-z.]+/g, '-').replace(/^-+|-+$/g, ''); }
  function guide(env, s, code, p1) {
    var f = fileOf(s, p1); if (!f) return Promise.resolve(null);
    var k = f + '/' + code; if (k in cache) return Promise.resolve(cache[k]);
    return env.getJSON('data/lessons/' + f + '/' + slug(code) + '.json').then(function (d) { return (cache[k] = d && d.lessons ? d : null); }).catch(function () { return (cache[k] = null); });
  }
  /* which lesson of the unit's guide this period belongs to. The unit's time is shared among its lessons by their own
     length (not by the TG's activity list: many units have none, and the two lists differ).  When a lesson has more time than
     its steps need, the steps come first and the remaining periods are practice of the same activity (rep). */
  function maxLen(s) { var m = 1; for (var d = 1; d <= 5; d++) blocks(d).forEach(function (r) { if (r.s === s) m = Math.max(m, r.len); }); return m; }
  function locate(g, pos, len, s) {
    var ls = (g && g.lessons) || []; if (!ls.length) return { L: null, li: Math.max(0, pos.ai) };
    var ts = ls.map(function (L) { return (L.steps || []).reduce(function (a, x) { return a + (+x.min || 0); }, 0) || +L.min || 40; });
    var sum = ts.reduce(function (a, b) { return a + b; }, 0), one = maxLen(s), room = pos.m - one * ls.length;
    var sp = ts.map(function (t) { return room >= 0 ? one + room * t / sum : pos.m * t / sum; });   // at least one whole period each, when the unit has the time
    var acc = 0, i = 0, off = pos.off + 0.01, mid = pos.off + len / 2;   // the lesson that covers the middle of the period (so a short one is not skipped)
    while (i < ls.length - 1 && mid >= acc + sp[i]) { acc += sp[i]; i++; }
    var span = sp[i], inL = Math.max(0, off - acc), parts = Math.max(1, Math.round(ts[i] / len));
    var n = span >= parts * len ? Math.floor(inL / len) : Math.floor(inL / span * parts);
    return { L: ls[i], li: i, parts: parts, part: Math.min(n, n % parts), rep: n >= parts, tot: ts[i] };
  }
  function figHtml(f, st) { return f && window.GPFig ? GPFig.render(f, { bw: !st.color }) : ''; }
  function all(env, p1) {
    return Promise.all(TEACH.map(function (s) { return scheme(env, s, p1); })).then(function (r) { var o = {}; TEACH.forEach(function (s, i) { o[s] = r[i]; }); return o; });
  }

  /* ---------- dates: teaching days of a term (weekdays, not holidays, inside the term's phases) ---------- */
  function termOf(st, iso) {
    for (var i = 0; i < 3; i++) if (GPTerm.ranges(st.terms[i]).some(function (r) { return iso >= GPTerm.iso(r[0]) && iso <= GPTerm.iso(r[1]); })) return i;
    return -1;
  }
  /* the first teaching day on or after iso (any term) – for «next school day» across holidays */
  function nextTeach(st, iso, after) {
    var best = null;
    for (var k = 0; k < 3; k++) teachDays(st, k).forEach(function (d) { if ((after ? d > iso : d >= iso) && (!best || d < best)) best = d; });
    return best;
  }
  function teachDays(st, ti) {
    var hol = GPTerm.holidaySet(st), out = [];
    GPTerm.ranges(st.terms[ti]).forEach(function (r) {
      for (var d = new Date(r[0]); d <= r[1]; d.setDate(d.getDate() + 1)) {
        var wd = d.getDay(), iso = GPTerm.iso(d);
        if (wd >= 1 && wd <= 5 && !hol[iso]) out.push(iso);
      }
    });
    return out;
  }
  function wdOf(iso) { return GPTerm.parse(iso).getDay(); }

  /* where a subject is on a given day: minutes taught before it (skipped slots not counted) → unit + activity */
  function position(st, p1, sch, s, iso, ti, k0) {
    if (!sch) return null;
    var units = (sch.units || []).filter(function (u) { return +u.term === ti + 1; });
    if (!units.length) return { none: true };
    var before = 0;
    teachDays(st, ti).forEach(function (d) {
      if (d >= iso) return;
      var first = -1;
      dayRows(wdOf(d)).forEach(function (r, k, a) { if (r.s !== s) { first = -1; return; } if (first < 0 || a[k - 1].s !== s) first = k; if (!(p1.skip || {})[d + '#' + first]) before += r.len; });
    });
    if (k0 > 0) blocks(wdOf(iso)).forEach(function (b) { if (b.s === s && b.k < k0 && !(p1.skip || {})[iso + '#' + b.k]) before += b.len; });
    var acc = 0;
    for (var i = 0; i < units.length; i++) {
      var u = units[i], m = +u.minutes || 60;
      if (before < acc + m) {
        var off = before - acc, acts = u.acts || [], ai = acts.length ? Math.min(acts.length - 1, Math.floor(off / (m / acts.length))) : -1;
        return { u: u, ui: i, off: off, m: m, act: ai >= 0 ? acts[ai] : null, ai: ai, of: units.length };
      }
      acc += m;
    }
    return { review: true, u: units[units.length - 1], of: units.length };
  }

  /* ---------- settings ---------- */
  function p1Of(st) {
    st.p1 = st.p1 || {}; var p = st.p1;
    G = +p.grade === 2 ? 2 : 1;
    TEACH = TEACH_ALL.filter(function (x) { return !(x === 'eng' && p.eng === false); }); p.students = p.students || []; p.reg = p.reg || {}; p.chk = p.chk || {}; p.refl = p.refl || {}; p.skip = p.skip || {}; return p;
  }

  function setup(env) {
    var st = env.st, p1 = p1Of(st);
    env.pageSize('A4');
    env.app.innerHTML = env.bar('🧒 தரம் ' + G + ' – வகுப்பாசிரியர்') + '<div class="p1 p1setup">' +
      '<p class="p1lead">புதிய சீர்திருத்தம் (2026/27) – ஒரே ஆசிரியர், எல்லாப் பாடங்களும். நேரசூசி அமைச்சின் மாதிரிப்படி தானாக அமையும்.</p>' +
      '<label class="p1f"><b>பாடசாலையின் பெயர்</b><input id="psch" value="' + esc(st.school || '') + '" placeholder="உதா: அல்-அஸ்ஹர் வித்தியாலயம்"></label>' +
      '<div class="p1f"><b>தரம்</b><div class="p1chips">' + [1, 2].map(function (g) { return '<button type="button" class="chip big' + (G === g ? ' on' : '') + '" data-gr="' + g + '">தரம் ' + g + '</button>'; }).join('') + '</div><small class="muted">தரம் 2 இன் புதிய பாடத்திட்ட ஆவணங்கள் NIE இல் வெளியானதும் தானாகச் சேரும்.</small></div>' +
      '<label class="p1f"><b>வகுப்பு</b><input id="pcls" value="' + esc(p1.cls || G + ' A') + '"></label>' +
      '<div class="p1f"><b>ஆங்கிலம் யார் கற்பிப்பது?</b><div class="p1chips">' + [['me', 'நானே'], ['other', 'வேறு ஆசிரியர்']].map(function (x) { return '<button type="button" class="chip big' + ((p1.eng === false ? 'other' : 'me') === x[0] ? ' on' : '') + '" data-en="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="p1f"><b>பாடசாலை வகை</b><div class="p1chips">' + [['st', 'தமிழ் / சிங்களம்'], ['mu', 'முஸ்லிம்']].map(function (x) { return '<button type="button" class="chip big' + ((st.schoolType || 'st') === x[0] || (st.schoolType === 'ta' && x[0] === 'st') ? ' on' : '') + '" data-ty="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="p1f"><b>சமயம் (உங்கள் வகுப்பு)</b><div class="p1chips">' + Object.keys(RELS).map(function (k) { return '<button type="button" class="chip big' + ((p1.rel || 'isl') === k ? ' on' : '') + '" data-rel="' + k + '">' + RELS[k] + '</button>'; }).join('') + '</div>' +
      '<small class="muted">இப்போது இஸ்லாம் ஆ.வ. மட்டும் உள்ளது; மற்றவை NIE இல் கிடைத்ததும் தானாகச் சேரும்.</small></div>' +
      '<label class="p1f"><b>மாணவர் பெயர்கள்</b> <small class="muted">(ஒரு வரிக்கு ஒருவர் · இந்த phone இல் மட்டும் · பின்னரும் இடலாம்)</small><textarea id="pstu" rows="6">' + esc(p1.students.join('\n')) + '</textarea></label>' +
      '<button class="p1go" id="psave">✓ சரி – இன்றைய திட்டம்</button></div>';
    var ty = st.schoolType === 'mu' ? 'mu' : 'st', rel = p1.rel || 'isl', gr = G, en = p1.eng === false ? 'other' : 'me';
    Array.prototype.forEach.call(document.querySelectorAll('[data-gr]'), function (b) { b.onclick = function () { gr = +b.dataset.gr; Array.prototype.forEach.call(document.querySelectorAll('[data-gr]'), function (x) { x.classList.toggle('on', x === b); }); var c = document.getElementById('pcls'); if (/^[12]\s/.test(c.value)) c.value = gr + c.value.slice(1); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-en]'), function (b) { b.onclick = function () { en = b.dataset.en; Array.prototype.forEach.call(document.querySelectorAll('[data-en]'), function (x) { x.classList.toggle('on', x === b); }); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-ty]'), function (b) { b.onclick = function () { ty = b.dataset.ty; Array.prototype.forEach.call(document.querySelectorAll('[data-ty]'), function (x) { x.classList.toggle('on', x === b); }); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-rel]'), function (b) { b.onclick = function () { rel = b.dataset.rel; Array.prototype.forEach.call(document.querySelectorAll('[data-rel]'), function (x) { x.classList.toggle('on', x === b); }); }; });
    env.wireBar();
    document.getElementById('psave').onclick = function () {
      st.school = document.getElementById('psch').value.trim();
      p1.cls = document.getElementById('pcls').value.trim() || gr + ' A'; p1.rel = rel; p1.grade = gr; p1.eng = en !== 'other';
      p1.students = document.getElementById('pstu').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      var now = new Date(), y = now.getMonth() >= 10 ? now.getFullYear() + 1 : now.getFullYear();   // from November: plan next year
      if (!st.year || +st.year < y) { st.year = y; st.terms = [{ start: '', end: '' }, { start: '', end: '' }, { start: '', end: '' }]; }
      st.schoolType = ty; st.onboarded = true;
      var go = function () { GPTerm.save(st); location.hash = '#/p1'; };
      if (!(st.terms && st.terms[0] && st.terms[0].start) || st.terms[0].auto) {
        env.getJSON('data/calendar/' + st.year + '.json').then(function (cal) { GPTerm.applyCalendar(st, cal, ty); go(); }).catch(function () { env.toast(st.year + ' அரசாங்கக் கலண்டர் இன்னும் இல்லை – ⚙ இல் தவணைத் திகதிகளை இடுக'); go(); });
      } else go();
    };
  }

  /* ---------- the day: one A4 ---------- */
  function day(env, iso) {
    var st = env.st, p1 = p1Of(st);
    if (!p1.cls) { location.hash = '#/p1/setup'; return; }
    iso = iso || GPTerm.iso(new Date());
    env.pageSize('A4');
    var wd = wdOf(iso), ti = termOf(st, iso), hol = GPTerm.holidaySet(st)[iso];
    var nav = function (n) { var d = GPTerm.parse(iso); do { d.setDate(d.getDate() + n); } while (d.getDay() === 0 || d.getDay() === 6); return GPTerm.iso(d); };
    var head = '<div class="p1nav no-print"><a class="ib" href="#/p1/day/' + nav(-1) + '">◀</a><b>' + DN[wd] + ' · ' + GPTerm.lk(GPTerm.parse(iso)) + '</b><a class="ib" href="#/p1/day/' + nav(1) + '">▶</a></div>' +
      '<div class="p1tabs no-print"><a href="#/p1/lps/' + iso + '"><b>📘 இன்றைய பாடக்குறிப்புகள்</b></a><a href="#/p1/tt">🗓 நேரசூசி</a><a href="#/p1/term">📅 தவணை</a><a href="#/p1/reg/tam/' + (ti >= 0 ? ti + 1 : 1) + '">✓ பதிவேடு</a><a href="#/p1/chk">☑ செக்லிஸ்ட்</a><a href="#/p1/setup">⚙</a></div>';
    if (wd === 0 || wd === 6 || hol || ti < 0) {
      env.app.innerHTML = env.bar('🧒 ' + esc(p1.cls)) + '<div class="p1">' + head + '<div class="p1free">' + (hol ? '🎉 ' + esc(hol) : ti < 0 ? '📅 தவணை நாள் அல்ல' : '🌤 வார இறுதி') + (function () { var nx = nextTeach(st, iso, true); return nx ? '<p><a class="p1go" href="#/p1/day/' + nx + '">அடுத்த பாடசாலை நாள்: ' + DN[wdOf(nx)] + ' ' + nx.split('-').reverse().join('.') + ' →</a></p>' : '<p class="muted">இந்த ஆண்டின் தவணைகள் முடிந்தன – ⚙ இல் அடுத்த ஆண்டைத் தெரிக.</p>'; })() + '</div></div>';
      env.wireBar(); return;
    }
    env.app.innerHTML = env.bar('🧒 ' + esc(p1.cls), env.printBtns()) + '<div class="p1">' + head + '<p class="muted small">ஏற்றுகிறது…</p></div>';
    env.wireBar(); env.wirePrint();
    all(env, p1).then(function (S) {
      var want = [];
      blocks(wd).forEach(function (r) { if (S[r.s]) { var ps = position(st, p1, S[r.s], r.s, iso, ti, r.k); if (ps && ps.u) want.push(guide(env, r.s, ps.u.code, p1)); } });
      return Promise.all(want).then(function () { return S; });
    }).then(function (S) {
      var sheet = sheetHtml(st, p1, iso, wd, ti, S);
      env.app.innerHTML = env.bar('🧒 ' + esc(p1.cls), env.printBtns()) + '<div class="p1">' + head + sheet + '</div>';
      env.wireBar(function () { day(env, iso); }); env.wirePrint();
      wireDay(env, iso);
    });
  }
  function sheetHtml(st, p1, iso, wd, ti, S) {
    var rows = blocks(wd), obs = [], body = '';
    rows.forEach(function (r) {
      var info = SUBJ[r.s], key = iso + '#' + r.k, skipped = p1.skip[key];
      if (TEACH.indexOf(r.s) < 0) { body += '<tr class="p1x"><td class="p1t">' + r.from + '<br>' + r.to + '</td><td colspan="3">' + info.i + ' ' + info.n + (r.s === 'eng' ? ' – வேறு ஆசிரியர்' : '') + ' <small>(' + r.len + ' நிமி)</small></td></tr>'; return; }
      var sch = S[r.s], pos = position(st, p1, sch, r.s, iso, ti, r.k), what, std = '';
      if (!sch) what = '<span class="muted">ஆசிரியர் வழிகாட்டி இன்னும் இல்லை – கிடைத்ததும் தானாகச் சேரும்.</span>';
      else if (pos.none) what = '<span class="muted">இந்தத் தவணைக்கான பகுதி ஆ.வ. இல் இல்லை.</span>';
      else if (pos.review) what = '🔁 <b>மீட்டல் / கணிப்பீடு</b> – இத்தவணை அலகுகள் முடிந்தன.';
      else {
        var u = pos.u, a = pos.act, g = cache[fileOf(r.s, p1) + '/' + u.code], q = locate(g, pos, r.len, r.s), L = q.L;
        var gfig = L ? (L.steps || []).map(function (x) { return x.fig; }).filter(function (f) { return f && f.type === 'image'; })[0] : null;
        what = '<b>' + esc(u.code) + '. ' + esc(u.title) + '</b> <small class="muted">(' + (pos.ui + 1) + '/' + pos.of + ')</small>' +
          (L ? '<div class="p1act">✏ ' + esc(L.title) + (L.goal ? '<br><small>' + esc(L.goal) + '</small>' : '') + '</div>' :
            a ? '<div class="p1act">செயற்பாடு ' + esc(a.code) + (a.t ? ' – ' + esc(a.t) : '') + '</div>' : '') +
          '<a class="p1lpb no-print" href="#/p1/lp/' + iso + '/' + r.k + '">📘 இந்தப் பாடவேளையின் பாடக்குறிப்பு →</a>' +
          '<div class="p1ref no-print"><a href="#/p1/act/' + r.s + '/' + encodeURIComponent(u.code) + '/' + Math.max(0, pos.ai) + '">📖 செயற்பாட்டு விளக்கம் (ஆ.வ. ' + esc(a && a.p ? 'பக். ' + a.p : u.pages) + ')</a></div>' +
          (gfig ? '<div class="p1fig">' + figHtml(gfig, st) + '</div>' : '<div class="p1img">📌 <span>படம் / செயல்நூல் பக்கம் ஒட்டும் இடம்</span></div>');
        var ss = (L && (L.observe || []).length ? L.observe : u.standards || []).slice(0, 2);
        std = ss.map(function (x) { return '<div><b>' + esc(x.id) + '</b> ' + esc(x.t) + '</div>'; }).join('') || (u.criteria || []).slice(0, 2).map(function (c) { return '<div><b>' + esc(c.id) + '</b></div>'; }).join('');
        if (ss.length) obs.push({ s: r.s, t: ti + 1 });
      }
      body += '<tr' + (skipped ? ' class="p1skip"' : '') + '><td class="p1t">' + r.from + '<br>' + r.to + '<br><small>' + r.len + ' நிமி</small></td><td class="p1s">' + info.i + '<br><b>' + info.n + '</b></td><td>' + what + '</td><td class="p1o">' + std +
        '<button class="no-print p1sk" data-k="' + key + '">' + (skipped ? '↩ மீள' : '⏭ நடக்கவில்லை') + '</button></td></tr>';
    });
    var refl = p1.refl[iso] || '';
    var sheet = '<table class="sheet p1sheet"><tbody><tr><td>' +
      '<div class="p1h"><div><b>' + esc(st.school || 'பாடசாலை') + '</b> · தரம் ' + esc(p1.cls) + '</div><div>' + DN[wd] + ' · ' + GPTerm.lk(GPTerm.parse(iso)) + ' · ' + GPTerm.TERM_NAMES[ti] + '</div></div>' +
      '<h3 class="p1title">நாளாந்தக் கற்றல் திட்டம்</h3>' +
      '<table class="p1tab p1day"><thead><tr><th>நேரம்</th><th>பாடம்</th><th>கற்றல் செயற்பாடு</th><th>அவதானிக்க வேண்டிய தர நியமம்</th></tr></thead><tbody>' + body + '</tbody></table>' +
      '<div class="p1box"><b>☑ இன்றைக்கு</b><ul class="p1cl">' + ['செயல்நூல் பக்கங்களும் படங்களும் தயார்', 'தேவையான பொருள்கள் (சுற்றுப்புறப் பொருள்கள், அட்டைகள், நிறப் பென்சில்கள்)', 'அவதானித்தவற்றைப் பதிவேட்டில் ✓ / ◯ இடுக', 'வாசிப்பு நூல் – 10 நிமிடம்'].map(function (x, i) {
        var k = iso + '#' + i; return '<li><label><input type="checkbox" data-c="' + k + '"' + (p1.chk[k] ? ' checked' : '') + '> ' + x + '</label></li>'; }).join('') + '</ul></div>' +
      '<div class="p1box"><b>✍ பிரதிபலிப்பு</b> <small class="muted">என்ன நடந்தது · நன்றாக நடந்தது · சிரமம், ஏன் · மாணவர் அடைவு · அடுத்த முறை மாற்றம்</small>' +
      '<textarea id="prefl" class="no-print" rows="4" placeholder="தட்டச்சு செய்க, அல்லது 🎤 பேசுக">' + esc(refl) + '</textarea><div class="p1rp print-only">' + (esc(refl) || '<div class="dl"></div><div class="dl"></div><div class="dl"></div>') + '</div>' +
      '<div class="no-print p1rb"><button id="pmic">🎤 பேசுக</button><label class="p1ph">📷 கையெழுத்துப் படம்<input type="file" id="pphoto" accept="image/*" capture="environment" hidden></label></div>' +
      (localPhoto(iso) ? '<img class="p1photo" src="' + localPhoto(iso) + '" alt="பிரதிபலிப்புக் கையெழுத்து">' : '') + '</div>' +
      '<div class="sign"><span>வகுப்பாசிரியர் ஒப்பம் : ………………</span><span>பகுதித் தலைவர் : ………………</span><span>அதிபர் : ………………</span></div>' +
      '</td></tr></tbody></table>';
    return sheet;
  }
  function localPhoto(iso) { try { return localStorage.getItem('gp.p1.ph.' + iso) || ''; } catch (e) { return ''; } }
  function wireDay(env, iso) {
    var st = env.st, p1 = p1Of(st);
    Array.prototype.forEach.call(document.querySelectorAll('.p1sk'), function (b) { b.onclick = function () { var k = b.dataset.k; if (p1.skip[k]) delete p1.skip[k]; else p1.skip[k] = 1; GPTerm.save(st); day(env, iso); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-c]'), function (c) { c.onchange = function () { if (c.checked) p1.chk[c.dataset.c] = 1; else delete p1.chk[c.dataset.c]; GPTerm.save(st); }; });
    var ta = document.getElementById('prefl'), t = null;
    ta.oninput = function () { clearTimeout(t); t = setTimeout(function () { p1.refl[iso] = ta.value; GPTerm.save(st); }, 500); };
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, mic = document.getElementById('pmic');
    if (!SR) mic.style.display = 'none';
    else mic.onclick = function () {
      var r = new SR(); r.lang = 'ta-LK'; r.interimResults = false; r.continuous = true;
      mic.textContent = '⏺ கேட்கிறது… (நிறுத்த தொடுக)';
      mic.onclick = function () { r.stop(); };
      r.onresult = function (e) { var s = ''; for (var i = e.resultIndex; i < e.results.length; i++) s += e.results[i][0].transcript + ' '; ta.value = (ta.value ? ta.value + ' ' : '') + s.trim(); ta.oninput(); };
      r.onend = function () { mic.textContent = '🎤 பேசுக'; wireDay(env, iso); };
      r.onerror = function () { env.toast('குரல் பதிவு கிடைக்கவில்லை – microphone அனுமதி தேவை'); };
      r.start();
    };
    document.getElementById('pphoto').onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      var img = new Image(), rd = new FileReader();
      rd.onload = function () { img.src = rd.result; };
      img.onload = function () {
        var w = Math.min(1000, img.width), h = Math.round(img.height * w / img.width), c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        try { localStorage.setItem('gp.p1.ph.' + iso, c.toDataURL('image/jpeg', 0.7)); env.toast('✓ படம் இணைக்கப்பட்டது'); } catch (x) { env.toast('இடம் போதவில்லை – பழைய படங்களை நீக்குக'); }
        day(env, iso);
      };
      rd.readAsDataURL(f);
    };
  }

  /* ---------- the TG activity in full ---------- */
  function act(env, s, code, ai) {
    var st = env.st, p1 = p1Of(st);
    env.pageSize('A4');
    scheme(env, s, p1).then(function (sch) {
      var u = sch && (sch.units || []).filter(function (x) { return String(x.code) === String(code); })[0];
      if (!u) { env.app.innerHTML = env.bar('📖') + '<p class="p1">கிடைக்கவில்லை.</p>'; env.wireBar(); return; }
      return Promise.all([env.getJSON('data/schemes/' + sch.meta.raw).catch(function () { return {}; }), guide(env, s, u.code, p1)])
        .then(function (r) { show(sch, u, (r[0] || {})[u.code] || '', r[1]); });
    });
    function guideHtml(L) {
      var chips = function (t, arr) { return arr && arr.length ? '<p><b>' + t + ':</b> ' + arr.map(esc).join(' · ') + '</p>' : ''; };
      return '<div class="p1guide"><h4>✏ ' + esc(L.title) + ' <small>(' + (L.min || '') + ' நிமி)</small>' + (window.GPSlides ? ' <button class="ib no-print p1sl" data-sl="' + esc(L.act || L.title || '') + '">📽 ஸ்லைடு</button>' : '') + '</h4>' + (L.goal ? '<p>' + esc(L.goal) + '</p>' : '') +
        chips('🧰 முன்னாயத்தம்', L.prep) + chips('📦 வளங்கள்', L.res) + chips('🔤 சொற்கள்', L.vocab) +
        '<table class="p1tab p1steps"><thead><tr><th>படி / நேரம்</th><th>ஆசிரியர்</th><th>மாணவர்</th><th>படம்</th></tr></thead><tbody>' +
        (L.steps || []).map(function (x) {
          return '<tr><td><b>' + esc(x.label || '') + '</b><br><small>' + (x.min || '') + ' நிமி</small></td><td>' + (x.t || []).map(esc).join('<br>') + '</td><td>' + (x.s || []).map(esc).join('<br>') + '</td>' +
            '<td class="p1sf">' + (x.fig ? figHtml(x.fig, st) : '') + '</td></tr>';
        }).join('') + '</tbody></table>' +
        ((L.observe || []).length ? '<p><b>👀 அவதானிக்க (✓ பாண்டித்தியம் / ◯ தொலைவில்)</b></p><ul>' + L.observe.map(function (o) { return '<li><b>' + esc(o.id || '') + '</b> ' + esc(o.t) + (o.how ? ' <small class="muted">– ' + esc(o.how) + '</small>' : '') + '</li>'; }).join('') + '</ul>' : '') +
        (L.help ? '<p><b>🤝 தொலைவில் உள்ளோருக்கு:</b> ' + esc(L.help) + '</p>' : '') + (L.home ? '<p><b>🏠 வீட்டில்:</b> ' + esc(L.home) + '</p>' : '') + '</div>';
    }
    function show(sch, u, raw, g) {
      var GL = g ? (g.lessons || []) : [];
      var a = (u.acts || [])[+ai], nx = (u.acts || [])[+ai + 1];
      var from = a && a.p ? raw.indexOf('[பக். ' + a.p + ']') : -1, to = nx && nx.p && nx.p > (a ? a.p : 0) ? raw.indexOf('[பக். ' + (nx.p + 1) + ']') : -1;
      var part = from >= 0 ? raw.slice(from, to > from ? to : from + 5000) : raw.slice(0, 5000);
      env.app.innerHTML = env.bar('📖 ' + esc(SUBJ[s].n), env.printBtns()) + '<div class="p1"><table class="sheet"><tbody><tr><td>' +
        '<h3 class="p1title">' + esc(u.code) + '. ' + esc(u.title) + '</h3>' + (a ? '<p><b>செயற்பாடு ' + esc(a.code) + '</b>' + (a.t ? ' – ' + esc(a.t) : '') + '</p>' : '') +
        (u.lo ? '<p><b>கற்றற்பேறு:</b> ' + esc(u.lo) + '</p>' : '') +
        ((u.standards || []).length ? '<p><b>செயலாற்றுகைத் தர நியமங்கள்</b></p><ul>' + u.standards.map(function (x) { return '<li><b>' + esc(x.id) + '</b> ' + esc(x.t) + '</li>'; }).join('') + '</ul>' : '') +
        (GL.length ? GL.map(guideHtml).join('') : '<div class="p1img big">📌 <span>படம் / செயல்நூல் பக்கம் ஒட்டும் இடம்</span></div>') +
        '<details class="p1tg"' + (GL.length ? '' : ' open') + '><summary>📖 ஆசிரியர் வழிகாட்டி மூல உரை (' + esc(u.pages) + ')</summary>' +
        '<p class="muted small">' + esc(sch.meta.source) + '. செயற்பாடுகள் கட்டாயமல்ல – வகுப்புக்கேற்ப மாற்றலாம்.</p>' +
        '<div class="p1raw">' + esc(part).replace(/\[பக். (\d+)\]/g, '<span class="p1pg">பக். $1</span>') + '</div></details></td></tr></tbody></table></div>';
      env.wireBar(); env.wirePrint();
      Array.prototype.forEach.call(document.querySelectorAll('.p1sl'), function (btn, k) {
        btn.onclick = function () { GPSlides.open({ toast: env.toast }, Object.assign({ format: 'primary-guide' }, g.meta || {}, { subject: SUBJ[s].n }), GL[k], {}); };
      });
    }
  }

  /* ---------- 📘 per-period lesson plan (பாடக்குறிப்பு) – one subject block of one day, one A4 ---------- */
  function lpPart(q) {   // only the lesson's steps that fall in this period
    var steps = q.L.steps || [];
    if (q.parts === 1) return { steps: steps, part: 0, parts: 1, rep: q.rep };
    var a = q.part * q.tot / q.parts, b = (q.part + 1) * q.tot / q.parts, acc = 0, out = [];
    steps.forEach(function (x) { var m = +x.min || 0, mid = acc + m / 2; if (mid >= a && mid < b) out.push(x); acc += m; });
    if (!out.length) out = steps.slice(Math.min(steps.length - 1, q.part), q.part + 1);
    if (!out.length) out = steps.slice(-1);
    return { steps: out, part: q.part, parts: q.parts, rep: q.rep };
  }
  function lpHtml(st, p1, iso, ti, S, r) {
    var info = SUBJ[r.s], sch = S[r.s], pos = position(st, p1, sch, r.s, iso, ti, r.k), wd = wdOf(iso);
    var head = '<div class="p1h"><div><b>' + esc(st.school || 'பாடசாலை') + '</b> · தரம் ' + esc(p1.cls) + '</div><div>' + DN[wd] + ' · ' + GPTerm.lk(GPTerm.parse(iso)) + ' · ' + GPTerm.TERM_NAMES[ti] + '</div></div>' +
      '<h3 class="p1title">பாடக்குறிப்பு – ' + esc(info.f || info.n) + '</h3>';
    var meta = function (rows) { return '<table class="p1tab p1meta"><tbody>' + rows.filter(function (x) { return x[1]; }).map(function (x) { return '<tr><th>' + x[0] + '</th><td>' + x[1] + '</td></tr>'; }).join('') + '</tbody></table>'; };
    var when = r.from + ' – ' + r.to + ' (' + r.len + ' நிமிடம்)';
    var sign = '<div class="sign"><span>வகுப்பாசிரியர் ஒப்பம் : ………………</span><span>பகுதித் தலைவர் : ………………</span><span>அதிபர் : ………………</span></div>';
    var wrap = function (h) { return '<table class="sheet p1sheet p1lp"><tbody><tr><td>' + head + h + sign + '</td></tr></tbody></table>'; };
    if (!sch || !pos || pos.none || pos.review) return wrap(meta([['பாடம்', esc(info.n)], ['நேரம்', when]]) +
      '<p>' + (!sch ? 'ஆசிரியர் வழிகாட்டி இன்னும் இல்லை – கிடைத்ததும் தானாகச் சேரும்.' : pos && pos.review ? '🔁 <b>மீட்டல் / கணிப்பீடு</b> – இத்தவணை அலகுகள் முடிந்தன. முந்திய அலகுகளின் தர நியமங்களில் «தொலைவில்» உள்ள மாணவர்களுக்கு மீள் செயற்பாடு.' : 'இந்தத் தவணைக்கான பகுதி ஆ.வ. இல் இல்லை.') + '</p>' + lines(6));
    var u = pos.u, a = pos.act, g = cache[fileOf(r.s, p1) + '/' + u.code], q = locate(g, pos, r.len, r.s), L = q.L;
    var own = L && (L.observe || []).length ? L.observe : (u.standards || []);   // the lesson's own standards; the unit's list only while there is no lesson
    var std = own.map(function (x) { return '<div><b>' + esc(x.id) + '</b> ' + esc(x.t) + '</div>'; }).join('') || (u.criteria || []).map(function (c) { return '<b>' + esc(c.id) + '</b>'; }).join(' · ');
    var list = function (arr) { return (arr || []).map(esc).join(' · '); };
    if (!L) return wrap(meta([['பாடம்', esc(info.n)], ['நேரம்', when], ['அலகு', esc(u.code) + '. ' + esc(u.title)], ['செயற்பாடு', a ? esc(a.code) + (a.t ? ' – ' + esc(a.t) : '') : ''], ['கற்றற்பேறு', esc(u.lo || '')], ['செயலாற்றுகைத் தர நியமங்கள்', std]]) +
      '<p class="muted">விரிவான கற்றல்–கற்பித்தல் படிமுறைகள் தயாராகின்றன. அதுவரை ஆசிரியர் வழிகாட்டி (' + esc(a && a.p ? 'பக். ' + a.p : u.pages) + ') ஐப் பின்பற்றுக.</p>' +
      '<p class="no-print"><a href="#/p1/act/' + r.s + '/' + encodeURIComponent(u.code) + '/' + Math.max(0, pos.ai) + '">📖 ஆசிரியர் வழிகாட்டி மூல உரை →</a></p>' +
      '<p><b>கற்றல்–கற்பித்தற் செயன்முறை</b></p>' + lines(8));
    var P = lpPart(q), sum = P.steps.reduce(function (x, y) { return x + (+y.min || 0); }, 0) || 1;
    var obs = [], hasObs = P.steps.some(function (x) { return (x.observe || []).length; }), hasFig = P.steps.some(function (x) { return x.fig; });
    var body = P.steps.map(function (x) {
      var m = Math.max(1, Math.round((+x.min || 0) * r.len / sum));
      (x.observe || []).forEach(function (o) { obs.push(o); });
      return '<tr><td><b>' + esc(x.label || '') + '</b><br><small>' + m + ' நிமி</small></td>' +
        '<td>' + (x.t || []).map(esc).join('<br>') + '</td><td>' + (x.s || []).map(esc).join('<br>') + '</td>' +
        (hasFig ? '<td class="p1sf">' + (x.fig ? figHtml(x.fig, st) : '') + '</td>' : '') +
        (hasObs ? '<td class="p1ob">' + (x.observe || []).map(function (o) { return '<b>' + esc(o.id || '') + '</b> ' + esc(o.t || ''); }).join('<br>') + '</td>' : '') + '</tr>';
    }).join('');
    (L.observe || []).forEach(function (o) { obs.push(o); });
    if (!obs.length) (u.standards || []).slice(0, 3).forEach(function (x) { obs.push({ id: x.id, t: x.t }); });
    var key = iso + '#' + r.k, refl = p1.refl[key] || '';
    return wrap(meta([
        ['பாடம்', esc(info.n)], ['நேரம்', when],
        ['அலகு', esc(u.code) + '. ' + esc(u.title) + ' <small class="muted">(' + (pos.ui + 1) + '/' + pos.of + ')</small>'],
        ['செயற்பாடு', esc(L.title) + (P.parts > 1 ? ' <small>– பகுதி ' + (P.part + 1) + ' / ' + P.parts + '</small>' : '') + (P.rep ? ' <small>– மீள்பயிற்சி / விரிவாக்கம்</small>' : '')],
        ['கற்றற்பேறு', esc(L.goal || u.lo || '')], ['செயலாற்றுகைத் தர நியமங்கள்', std],
        ['சொற்றொகுதி', list(L.vocab)], ['கற்றல் வளங்கள்', list(L.res)], ['முன்னாயத்தம்', list(L.prep)]]) +
      '<p class="p1lph"><b>கற்றல்–கற்பித்தற் செயன்முறை</b></p>' +
      '<table class="p1tab p1steps p1lps"><colgroup><col style="width:15%"><col><col>' + (hasFig ? '<col style="width:20%">' : '') + (hasObs ? '<col style="width:15%">' : '') + '</colgroup><thead><tr><th>படிமுறை / நேரம்</th><th>ஆசிரியர் செயற்பாடு</th><th>மாணவர் செயற்பாடு</th>' + (hasFig ? '<th>வளம் / படம்</th>' : '') + (hasObs ? '<th>கணிப்பீடு</th>' : '') + '</tr></thead><tbody>' + body + '</tbody></table>' +
      '<div class="p1box"><b>👀 கணிப்பீடு</b> <small class="muted">அவதானித்து பதிவேட்டில் ✓ பாண்டித்தியம் / ◯ தொலைவில்</small><ul>' + obs.map(function (o) { return '<li><b>' + esc(o.id || '') + '</b> ' + esc(o.t || '') + (o.how ? ' <small class="muted">– ' + esc(o.how) + '</small>' : '') + '</li>'; }).join('') + '</ul></div>' +
      (L.help ? '<p><b>🤝 தொலைவில் உள்ளோருக்கு:</b> ' + esc(L.help) + '</p>' : '') +
      (L.home && P.part === P.parts - 1 ? '<p><b>🏠 வீட்டுச் செயற்பாடு:</b> ' + esc(L.home) + '</p>' : '') +
      '<div class="p1box"><b>✍ பிரதிபலிப்பு</b><textarea class="no-print p1lpr" data-k="' + key + '" rows="3" placeholder="என்ன நடந்தது · மாணவர் அடைவு · அடுத்த முறை மாற்றம்">' + esc(refl) + '</textarea><div class="p1rp print-only">' + (esc(refl) || lines(3)) + '</div></div>');
  }
  function lines(n) { var h = ''; for (var i = 0; i < n; i++) h += '<div class="dl"></div>'; return h; }
  function teachBlocks(iso) { return blocks(wdOf(iso)).filter(function (r) { return TEACH.indexOf(r.s) >= 0; }); }
  function loadDay(env, st, p1, S, iso, ti) {
    return Promise.all(teachBlocks(iso).map(function (r) { if (!S[r.s]) return null; var ps = position(st, p1, S[r.s], r.s, iso, ti, r.k); return ps && ps.u ? guide(env, r.s, ps.u.code, p1) : null; }));
  }
  function wireLp(st, p1) {
    Array.prototype.forEach.call(document.querySelectorAll('.p1lpr'), function (ta) {
      var t; ta.oninput = function () { clearTimeout(t); t = setTimeout(function () { if (ta.value) p1.refl[ta.dataset.k] = ta.value; else delete p1.refl[ta.dataset.k]; GPTerm.save(st); }, 500); };
    });
  }
  // #/p1/lp/<iso>/<k>  one period   ·   #/p1/lps/<iso>  every period of the day
  function lp(env, iso, k) {
    var st = env.st, p1 = p1Of(st);
    if (!p1.cls) { location.hash = '#/p1/setup'; return; }
    iso = iso || nextTeach(st, GPTerm.iso(new Date()), false) || GPTerm.iso(new Date());
    var ti = termOf(st, iso), bl = teachBlocks(iso), one = k != null && k !== '';
    env.pageSize('A4');
    if (ti < 0 || !bl.length) { location.hash = '#/p1/day/' + iso; return; }
    var pick = one ? bl.filter(function (r) { return String(r.k) === String(k); }) : bl;
    if (!pick.length) pick = bl.slice(0, 1);
    var cur = one ? bl.indexOf(pick[0]) : -1;
    var nav = '<div class="p1nav no-print"><a class="ib" href="#/p1/day/' + iso + '">◀ நாள் திட்டம்</a><b>' + DN[wdOf(iso)] + ' ' + iso.split('-').reverse().join('.') + '</b>' +
      (one && bl[cur + 1] ? '<a class="ib" href="#/p1/lp/' + iso + '/' + bl[cur + 1].k + '">அடுத்த பாடம் ▶</a>' : '<span></span>') + '</div>' +
      (one ? '<div class="p1tabs no-print">' + bl.map(function (r) { return '<a class="' + (r === pick[0] ? 'on' : '') + '" href="#/p1/lp/' + iso + '/' + r.k + '">' + r.from + ' ' + SUBJ[r.s].i + ' ' + SUBJ[r.s].n + '</a>'; }).join('') + '<a href="#/p1/lps/' + iso + '">📘 எல்லாம்</a></div>' : '');
    env.app.innerHTML = env.bar('📘 ' + (one ? SUBJ[pick[0].s].n : 'இன்றைய பாடக்குறிப்புகள்'), env.printBtns()) + '<div class="p1">' + nav + '<p class="muted">ஏற்றப்படுகிறது…</p></div>';
    env.wireBar(); env.wirePrint();
    all(env, p1).then(function (S) { return loadDay(env, st, p1, S, iso, ti).then(function () { return S; }); }).then(function (S) {
      env.app.innerHTML = env.bar('📘 ' + (one ? SUBJ[pick[0].s].n : 'இன்றைய பாடக்குறிப்புகள்'), env.printBtns()) + '<div class="p1">' + nav + pick.map(function (r) { return lpHtml(st, p1, iso, ti, S, r); }).join('') + '</div>';
      env.wireBar(); env.wirePrint(); wireLp(st, p1);
      Array.prototype.forEach.call(document.querySelectorAll('.p1sl'), function (b) { b.remove(); });
    });
  }

  /* ---------- timetable (print, A4 landscape) ---------- */
  function tt(env) {
    var st = env.st, p1 = p1Of(st);
    env.pageSize('A4 landscape');
    var rows = MODEL.map(function (r) {
      var c = [1, 2, 3, 4, 5].map(function (d) { return subjAt(r, d); });
      var same = c.every(function (x) { return x === c[0]; });
      return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + (mins(r[1]) - mins(r[0])) + '</td>' +
        (same ? '<td colspan="5" class="' + (TEACH.indexOf(c[0]) < 0 ? 'p1x' : '') + '">' + SUBJ[c[0]].n + '</td>' : c.map(function (x) { return '<td>' + SUBJ[x].n + '</td>'; }).join('')) + '</tr>';
    }).join('');
    var wk = ['tam', 'eng', 'sin', 'mat', 'rel', 'era', 'aes', 'hpe', 'co', 'asm', 'meal', 'brk'].map(function (s) {
      var m = weekly(s); return '<tr><td>' + (SUBJ[s].f || SUBJ[s].n) + '</td><td>' + Math.floor(m / 60) + ' மணி ' + (m % 60 ? m % 60 + ' நிமி' : '') + '</td></tr>'; }).join('');
    env.app.innerHTML = env.bar('🗓 நேரசூசி – ' + esc(p1.cls || 'தரம் ' + G), env.printBtns()) + '<div class="p1"><table class="sheet a4l"><tbody><tr><td>' +
      '<div class="p1h"><b>' + esc(st.school || '') + '</b><span>தரம் ' + esc(p1.cls || '1') + ' · ' + (st.year || 2027) + '</span></div>' +
      '<h3 class="p1title">நேர அட்டவணை – தரம் ' + G + ' (புதிய கல்வி மறுசீரமைப்பு)</h3>' +
      '<div class="p1ttw"><table class="p1tab p1tt"><thead><tr><th>இருந்து</th><th>வரை</th><th>நிமி</th>' + DN.slice(1, 6).map(function (d) { return '<th>' + d + '</th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table>' +
      '<table class="p1tab p1wk"><thead><tr><th>பாடம்</th><th>வாரத்துக்கு</th></tr></thead><tbody>' + wk + '</tbody></table></div>' +
      '<p class="small muted">அமைச்சின் ED/09/12/06/14 (28.10.2026) சுற்றறிக்கையை அடிப்படையாகக் கொண்ட மாதிரி. பாட நேர ஒதுக்கீடு மாறாத வகையில் வகுப்பாசிரியர் மாற்றலாம்.</p>' +
      '</td></tr></tbody></table></div>';
    env.wireBar(); env.wirePrint();
  }

  /* ---------- term plan ---------- */
  /* ---------- 📅 A3 term scheme (தவணைக் குறிப்பு), one subject + term: the same layout as the secondary scheme (GPTerm.plan).
     Page 1 = details, aims, unit / period distribution, week × period map; then the weeks, one row per period, from its lesson plan.
     #/p1/term/<subject|all>/<term> ---------- */
  function seqOf(st, p1, S, s, ti) {
    var out = [], wk = {}, wn = 0, days = teachDays(st, ti);
    days.forEach(function (iso) {
      var d = GPTerm.parse(iso), mon = new Date(d); mon.setDate(d.getDate() - d.getDay() + 1); var mk = GPTerm.iso(mon);
      if (!wk[mk]) wk[mk] = ++wn;
      blocks(wdOf(iso)).forEach(function (r) {
        if (r.s !== s) return;
        var pos = position(st, p1, S[s], s, iso, ti, r.k), e = { iso: iso, r: r, w: wk[mk], pos: pos, i: out.length };
        if (pos && pos.u && !pos.review && !pos.none) { e.u = pos.u; e.q = locate(cache[fileOf(s, p1) + '/' + pos.u.code], pos, r.len, s); e.key = pos.u.code + '#' + e.q.li; }
        out.push(e);
      });
    });
    var tot = {}, seen = {};
    out.forEach(function (e) { if (e.key) tot[e.key] = (tot[e.key] || 0) + 1; });
    out.forEach(function (e) { if (e.key) { seen[e.key] = (seen[e.key] || 0) + 1; e.d = seen[e.key]; e.of = tot[e.key]; } });
    return out;
  }
  function schemeDoc(st, p1, S, s, ti) {
    var sch = S[s], info = SUBJ[s], name = info.f || info.n, P = seqOf(st, p1, S, s, ti), pad = function (n) { return (n < 10 ? '0' : '') + n; }, lk = function (iso) { return GPTerm.lk(GPTerm.parse(iso)); };
    if (s === 'rel') name += ' – ' + (RELS[p1.rel] || '');
    var title = name + ' – தரம் ' + p1.cls + ' · ' + GPTerm.TERM_NAMES[ti] + ' ' + st.year;
    var sheet = function (h, a, b) { return '<table class="sheet a3 sc sc1"><thead><tr><td><div class="run"><span>' + esc(title) + '</span><span>தவணைக் குறிப்பு</span><span>பக்கம் ' + a + ' / ' + b + '</span></div></td></tr></thead><tbody><tr><td>' + h + '</td></tr></tbody></table>'; };
    if (!sch || !P.length || P.every(function (e) { return e.pos && e.pos.none; })) return sheet('<h1 class="sc-h1">தவணைக் குறிப்பு – ' + esc(name) + '</h1><p>' + (!P.length ? 'தவணைத் திகதிகள் இல்லை – ⚙ அமைப்புகளில் இடுக.' : 'இந்தத் தவணைக்கான ஆசிரியர் வழிகாட்டி இன்னும் இல்லை – கிடைத்ததும் தானாகச் சேரும்.') + '</p>', 1, 1);
    var us = (sch.units || []).filter(function (u) { return +u.term === ti + 1; }), ui = {}; us.forEach(function (u, i) { ui[u.code] = i % 8; });
    var weeks = [], wk = {}; P.forEach(function (e) { if (!wk[e.w]) { wk[e.w] = []; weeks.push(e.w); } wk[e.w].push(e); });
    var groups = [], cur = null; weeks.forEach(function (w) { if (!cur || cur.n + wk[w].length > 5) { cur = { n: 0, ws: [] }; groups.push(cur); } cur.ws.push(w); cur.n += wk[w].length; });
    var pages = groups.length + 1, rev = P.filter(function (e) { return !e.u; }), mn = P.reduce(function (a, e) { return a + e.r.len; }, 0), lens = P.map(function (e) { return e.r.len; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
    var ofU = function (u) { return P.filter(function (e) { return e.u === u; }); }, wt = function (a) { var x = a[0].w, y = a[a.length - 1].w; return x === y ? pad(x) : pad(x) + ' – ' + pad(y); };
    var kv = function (k, v) { return '<tr><td class="k">' + k + '</td><td>' + v + '</td></tr>'; };
    // ---------- page 1 ----------
    var h = '<div class="sc-top"><img class="lp-logo" src="img/logo.svg" alt=""><div><h1 class="sc-h1">தவணைக் குறிப்பு <small>(Scheme of Lessons)</small></h1><div class="lp-sub">' + esc(title) + '</div><div class="lp-sub">காலப்பகுதி : ' + GPTerm.termText(st.terms[ti]) + ' · ' + P.length + ' பாடவேளைகள் · ' + weeks.length + ' வாரங்கள்</div></div></div><div class="sc-3col"><div>';
    h += '<table class="kv sc-kv">' + kv('வகுப்பாசிரியரின் பெயர்', esc(st.name || '')) + kv('பாடசாலை', esc(st.school || '')) + kv('பாடமும் வகுப்பும்', esc(name) + ' – தரம் ' + esc(p1.cls)) + kv('பாடவேளை நேரம்', lens.join(' / ') + ' நிமிடம்') +
      kv('கிடைக்கும் நேரம்', (Math.round(mn / 6) / 10) + ' மணி (ஆ.வ. அலகுகள் ' + (Math.round(us.reduce(function (a, u) { return a + (+u.minutes || 0); }, 0) / 6) / 10) + ' மணி)') + '</table>';
    h += '<h3 class="tp-h3">தவணைக் குறிப்பின் நோக்கு</h3><p class="sc-p">இத்தவணைக் குறிப்பு, புதிய கல்விச் சீர்திருத்தத்தின் கீழ்த் தேசிய கல்வி நிறுவகம் வெளியிட்ட தரம் ' + G + ' ' + esc(name) + ' ஆசிரியர் வழிகாட்டியிலுள்ள கற்றற்பேறுகள், செயலாற்றுகைத் தர நியமங்கள், செயற்பாடுகள் என்பவற்றை அடிப்படையாகக் கொண்டு, அமைச்சின் மாதிரி நேரசூசிக்கு அமைய ஒழுங்கமைக்கப்பட்டுள்ளது. விளையாட்டு, செயற்பாடு, அவதானிப்பு ஆகியவற்றின் ஊடாக அறிவு, திறன், மனப்பாங்கு என்பன ஒன்றிணைந்து விருத்தியாகும் வகையில் திட்டமிடப்பட்டுள்ளது.</p>';
    h += '<table class="tp sc-lv"><thead><tr><th colspan="2">கணிப்பீட்டு மட்டங்கள்</th></tr></thead><tbody><tr><td><span class="sc-tag">✓ பாண்டித்தியம் அடைந்துள்ளார்</span></td><td>தர நியமத்தை எதிர்பார்த்தவாறு வெளிக்காட்டுகிறார்.</td></tr><tr><td><span class="sc-tag">◯ பாண்டித்தியத்திற்குத் தொலைவில்</span></td><td>மேலதிக வழிகாட்டலும் மீள் செயற்பாடும் தேவை.</td></tr></tbody></table>';
    h += '<h3 class="tp-h3">ஆதார ஆவணங்கள்</h3><ul class="sc-ul"><li>' + esc(sch.meta.source || 'ஆசிரியர் வழிகாட்டி') + '</li><li>தரம் ' + G + ' செயல்நூல்</li><li>அமைச்சின் மாதிரி நேரசூசி, தரம் 1 – 2</li></ul>';
    h += '<h3 class="tp-h3">திட்டமிடலில் பின்பற்றிய அணுகுமுறைகள்</h3><ul class="sc-ul sc-ul2"><li>விளையாட்டு, பாடல், கதை, செயன்முறை ஊடாகக் கற்றல்</li><li>குழு / சோடி / தனியாள் செயற்பாடுகளின் சமநிலை</li><li>ஒரே செயற்பாட்டுக்குப் பல நாட்கள் உரியபோது, முதலில் செயற்பாட்டின் படிகள்; பின் மீள்பயிற்சி / விரிவாக்கம்</li><li>அவதானிப்பின் ஊடான தொடர் கணிப்பீடு</li></ul></div><div>';
    var tot = 0;
    h += '<h3 class="tp-h3">அலகுகளும் பாடவேளைப் பகிர்வும்</h3><table class="tp sc-dist"><colgroup><col style="width:9%"><col style="width:35%"><col style="width:12%"><col style="width:10%"><col style="width:7%"><col style="width:10%"><col style="width:9%"><col style="width:8%"></colgroup><thead><tr><th>அலகு</th><th>அலகு / கருப்பொருள்</th><th>செயற்.</th><th>ஆ.வ. நேரம்</th><th>பா.வே.</th><th>பா.வே. இல.</th><th>வாரம்</th><th>ஆ.வ. பக்.</th></tr></thead><tbody>' + us.map(function (u) {
      var a = ofU(u), g = cache[fileOf(s, p1) + '/' + u.code], n = g ? g.lessons.length : (u.acts || []).length; tot += a.length;
      return '<tr><td class="c">' + esc(u.code) + '</td><td>' + esc(u.title) + '</td><td class="c">' + (n || '–') + '</td><td class="c">' + (Math.round((+u.minutes || 0) / 6) / 10) + ' மணி</td><td class="c">' + pad(a.length) + '</td><td class="c">' + (a.length ? pad(a[0].i + 1) + ' – ' + pad(a[a.length - 1].i + 1) : '–') + '</td><td class="c">' + (a.length ? wt(a) : '–') + '</td><td>' + esc(String(u.pages || '').replace(/^PDF\s*/, '')) + '</td></tr>'; }).join('') +
      (rev.length ? '<tr class="sc-x"><td class="c">–</td><td colspan="3">மீட்டல் / கணிப்பீடு</td><td class="c">' + pad(rev.length) + '</td><td class="c">' + pad(rev[0].i + 1) + ' – ' + pad(rev[rev.length - 1].i + 1) + '</td><td class="c">' + wt(rev) + '</td><td>–</td></tr>' : '') +
      '<tr class="sc-tot"><td></td><td><b>மொத்தம்</b></td><td></td><td></td><td class="c"><b>' + pad(tot + rev.length) + '</b></td><td class="c">01 – ' + pad(P.length) + '</td><td class="c">' + pad(weeks[0]) + ' – ' + pad(weeks[weeks.length - 1]) + '</td><td></td></tr></tbody></table>';
    var bars = us.map(function (u) { return [u.code + '. ' + u.title, ofU(u).length, 'u' + ui[u.code]]; }); if (rev.length) bars.push(['மீட்டல் / கணிப்பீடு', rev.length, 'ux']);
    var mx = Math.max.apply(null, bars.map(function (b) { return b[1]; }).concat(1));
    h += '<h3 class="tp-h3">பாடவேளைப் பகிர்வு வரைபு</h3><div class="sc-bars">' + bars.map(function (b) { return '<div class="sc-bar"><span>' + esc(b[0]) + '</span><i class="' + b[2] + '" style="width:' + Math.max(3, Math.round(b[1] / mx * 100)) + '%"></i><b>' + b[1] + '</b></div>'; }).join('') + '</div></div><div>';
    var mxd = Math.max.apply(null, weeks.map(function (w) { return wk[w].length; }));
    h += '<h3 class="tp-h3">பாடவேளை வரைபடம் (வாரம் × பாடவேளை)</h3><table class="tp sc-map"><tbody>' + weeks.map(function (w) { var c = wk[w].map(function (e) { return '<td class="sc-m ' + (e.u ? 'u' + ui[e.u.code] : 'ux') + '"><b>' + pad(e.i + 1) + '</b><span>' + (e.u ? 'அலகு ' + esc(e.u.code) : 'மீட்டல்') + '</span><small>' + lk(e.iso) + '</small></td>'; }).join(''); for (var j = wk[w].length; j < mxd; j++) c += '<td></td>'; return '<tr><th>வா. ' + pad(w) + '</th>' + c + '</tr>'; }).join('') + '</tbody></table>';
    h += GPTerm.SIGN4.replace('sc-sign', 'sc-sign sc-sign2') + '</div></div>';
    var out = sheet(h, 1, pages);
    // ---------- weeks ----------
    var clip = function (t, n) { t = String(t || ''); return t.length > n ? t.slice(0, n - 2) + '…' : t; };
    groups.forEach(function (gp, gi) {
      var es = []; gp.ws.forEach(function (w) { es = es.concat(wk[w]); });
      var wl = gp.ws.length > 1 ? pad(gp.ws[0]) + ' – ' + pad(gp.ws[gp.ws.length - 1]) : pad(gp.ws[0]);
      var g = '<div class="sc-wh"><h2>தவணைக் குறிப்பு <small>(Scheme of Work)</small> · வாரம் ' + wl + '</h2><table class="kv sc-wkv"><tr><td class="k">பாடம்</td><td>' + esc(name) + '</td><td class="k">தரம்</td><td>' + esc(p1.cls) + '</td><td class="k">பாடவேளைகள்</td><td>' + pad(es.length) + ' (' + pad(es[0].i + 1) + ' – ' + pad(es[es.length - 1].i + 1) + ')</td><td class="k">காலம்</td><td>' + lk(es[0].iso) + ' – ' + lk(es[es.length - 1].iso) + '</td></tr></table>' +
        '<div class="sc-prog">' + weeks.map(function (x) { return '<span class="' + (x < gp.ws[0] ? 'done' : gp.ws.indexOf(x) >= 0 ? 'now' : '') + '">வா.' + pad(x) + '</span>'; }).join('') + '</div></div>';
      g += '<table class="tp sc-wt"><colgroup>' + [10, 14.6, 14.6, 16.4, 3.6, 9.8, 9.5, 9.5, 6.2, 5, 2.6, 2.6].map(function (x) { return '<col style="width:' + x + '%">'; }).join('') + '</colgroup><thead><tr><th>அலகு / கற்றற்பேறு</th><th>பாடவேளையின் நோக்கு<br><small>(அறிவு, திறன், மனப்பாங்கு)</small></th><th>செயலாற்றுகைத் தர நியமம்</th><th>செயற்பாடு / தலைப்பு</th><th>நிமி.</th><th>கற்றல் வளங்கள்</th><th>கற்றல் – கற்பித்தற் படிகள்</th><th>கணிப்பீடு</th><th>உத்தேசித்த திகதி</th><th>கற்பித்த திகதி</th><th class="vt">வேறு</th><th class="vt">ஒப்பம்</th></tr></thead><tbody>';
      var last = null;
      es.forEach(function (e, k) {
        var u = e.u, cell = '', key = u ? u.code : '#' + e.i, tag = '<span class="sc-tag">பா.வே. ' + pad(e.i + 1) + '</span>', mid;
        if (key !== last) { var sp = 1; if (u) while (es[k + sp] && es[k + sp].u === u) sp++; cell = '<td rowspan="' + sp + '">' + (u ? '<b>' + esc(u.code) + '. ' + esc(u.title) + '</b>' + (u.lo ? '<div class="sc-ct">' + esc(u.lo) + '</div>' : '') : '<b>–</b>') + '</td>'; last = key; }
        if (!u) mid = '<td>முந்திய அலகுகளில் கற்றவற்றை மீட்டு, தமது அடைவை வெளிக்காட்டுவர்.</td><td>«தொலைவில்» உள்ள தர நியமங்கள்</td><td>' + tag + '<br><b>மீட்டல் / கணிப்பீடு</b></td><td class="c">' + e.r.len + '</td><td>முந்திய செயற்பாட்டுப் பொருள்கள்; செயல்நூல்</td><td>மீள் செயற்பாடு · விளையாட்டு</td><td>அவதானிப்பு – பதிவேடு</td>';
        else {
          var L = e.q.L, a = e.pos.act, ob = L ? (L.observe || []).slice(0, 3) : [], std = ob.length ? ob : (u.standards || []).slice(0, 3);
          var figs = L ? (L.steps || []).map(function (x) { return x.fig; }).filter(function (f) { return f && window.GPFig && (f.type !== 'image' || GPFig.hasArt(f)); }) : [], fig = figs.length ? figs[(e.d - 1) % figs.length] : null;   // another picture of the lesson each day
          var part = L ? lpPart(e.q) : null, rep = e.q.rep;
          mid = '<td>' + esc(L ? L.goal || '' : u.lo || '') + '</td><td>' + std.map(function (x) { return '<div><b>' + esc(x.id || '') + '</b> ' + esc(clip(x.t, 130)) + '</div>'; }).join('') + '</td>' +
            '<td>' + tag + '<br><b>' + esc(L ? L.title : a ? 'செயற்பாடு ' + a.code + (a.t ? ' – ' + a.t : '') : u.title) + '</b>' + (e.of > 1 ? '<div class="sc-act">நாள் ' + e.d + ' / ' + e.of + (rep ? ' – மீள்பயிற்சி / விரிவாக்கம்' : '') + '</div>' : '') + (L ? '' : '<div class="sc-act muted">பாடக்குறிப்பு தயாராகிறது</div>') + (fig ? '<div class="sc-fig">' + figHtml(fig, st) + '</div>' : '') + '</td>' +
            '<td class="c">' + e.r.len + '</td><td>' + esc(clip(L ? (L.res || []).join('; ') : 'செயல்நூல்', 170)) + '</td><td>' + (part ? part.steps.map(function (x) { return '• ' + esc(clip(x.label, 70)); }).join('<br>') : '—') + '</td><td>' + (ob[0] && ob[0].how ? esc(clip(ob[0].how, 120)) : 'அவதானிப்பு') + '<br><b>✓ / ◯</b></td>';
        }
        g += '<tr class="' + (u ? '' : 'sc-x') + '">' + cell + mid + '<td class="c">' + lk(e.iso) + '<br><small>' + DN[wdOf(e.iso)] + '<br>' + e.r.from + '</small></td><td></td><td></td><td></td></tr>';
      });
      out += sheet(g + '</tbody></table><div class="sc-refl"><div><b>வாராந்த மீளாய்வு / பிரதிபலிப்புக் குறிப்பு :</b><div class="dl"></div></div><div><b>பகுதித் தலைவர் / பிரதி அதிபரின் ஆலோசனை :</b><div class="dl"></div></div></div>' + GPTerm.SIGN4, gi + 2, pages);
    });
    return out;
  }
  function term(env, s, t) {
    var st = env.st, p1 = p1Of(st), ti = Math.max(0, Math.min(2, (+t || Math.max(0, termOf(st, nextTeach(st, GPTerm.iso(new Date()), false) || '')) + 1) - 1));
    if (!p1.cls) { location.hash = '#/p1/setup'; return; }
    s = s === 'all' || TEACH.indexOf(s) >= 0 ? s : TEACH[0];
    env.pageSize('A3 landscape');
    var tabs = '<div class="p1"><div class="p1tabs no-print">' + TEACH.concat('all').map(function (x) { return '<a class="' + (x === s ? 'on' : '') + '" href="#/p1/term/' + x + '/' + (ti + 1) + '">' + (x === 'all' ? '📚 எல்லாப் பாடங்களும்' : SUBJ[x].i + ' ' + SUBJ[x].n) + '</a>'; }).join('') + '</div><div class="p1tabs no-print">' +
      [0, 1, 2].map(function (k) { return '<a class="' + (k === ti ? 'on' : '') + '" href="#/p1/term/' + s + '/' + (k + 1) + '">' + GPTerm.TERM_NAMES[k] + '</a>'; }).join('') + '</div></div>';
    env.app.innerHTML = env.bar('📅 தவணைக் குறிப்பு (A3)', env.printBtns()) + tabs + '<main id="doc" class="doc"><p class="muted">ஏற்றப்படுகிறது…</p></main>';
    env.wireBar(); env.wirePrint();
    var list = s === 'all' ? TEACH : [s];
    all(env, p1).then(function (S) {
      var jobs = []; list.forEach(function (x) { if (S[x]) (S[x].units || []).forEach(function (u) { if (+u.term === ti + 1) jobs.push(guide(env, x, u.code, p1)); }); });
      return Promise.all(jobs).then(function () { return S; });
    }).then(function (S) { var d = document.getElementById('doc'); if (d && location.hash.indexOf('#/p1/term') === 0) d.innerHTML = list.map(function (x) { return schemeDoc(st, p1, S, x, ti); }).join(''); });
  }

  /* ---------- criteria register: students × standards ---------- */
  function reg(env, s, t) {
    var st = env.st, p1 = p1Of(st); s = SUBJ[s] && TEACH.indexOf(s) >= 0 ? s : 'tam'; t = +t || 1;
    env.pageSize('A4 landscape');
    scheme(env, s, p1).then(function (sch) {
      var us = sch ? sch.units.filter(function (u) { return +u.term === t; }) : [];
      var cols = [];
      us.forEach(function (u) { (u.standards && u.standards.length ? u.standards : (u.criteria || []).map(function (c) { return { id: c.id, t: c.t }; })).forEach(function (x) { cols.push({ k: u.code + '/' + x.id, id: x.id, t: x.t, u: u.code }); }); });
      var R = (p1.reg[s] = p1.reg[s] || {});
      var tabs = '<div class="p1tabs no-print">' + TEACH.map(function (x) { return '<a class="' + (x === s ? 'on' : '') + '" href="#/p1/reg/' + x + '/' + t + '">' + SUBJ[x].i + ' ' + SUBJ[x].n + '</a>'; }).join('') + '</div>' +
        '<div class="p1tabs no-print">' + [1, 2, 3].map(function (x) { return '<a class="' + (x === t ? 'on' : '') + '" href="#/p1/reg/' + s + '/' + x + '">' + GPTerm.TERM_NAMES[x - 1] + '</a>'; }).join('') + '</div>';
      var stu = p1.students.length ? p1.students : [];
      var body = !stu.length ? '<p class="p1free">மாணவர் பெயர்கள் இல்லை – <a href="#/p1/setup">⚙ இல் இடுக</a></p>' : !cols.length ? '<p class="p1free">இந்தத் தவணைக்கான தர நியமங்கள் இல்லை.</p>' :
        '<div class="p1regw"><table class="p1tab p1reg"><thead><tr><th>#</th><th>மாணவர்</th>' + cols.map(function (c, i) { return '<th title="' + esc(c.t) + '"><span>' + esc(c.id) + '</span></th>'; }).join('') + '<th>✓</th></tr></thead><tbody>' +
        stu.map(function (n, si) {
          var ok = 0;
          return '<tr><td>' + (si + 1) + '</td><td class="p1n">' + esc(n) + '</td>' + cols.map(function (c) { var v = (R[c.k] || {})[si] || ''; if (v === 'y') ok++; return '<td class="p1c ' + v + '" data-k="' + esc(c.k) + '" data-i="' + si + '">' + (v === 'y' ? '✓' : v === 'n' ? '◯' : '') + '</td>'; }).join('') + '<td><b>' + ok + '</b>/' + cols.length + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="small">✓ = பாண்டித்தியம் அடைந்துள்ளார் · ◯ = பாண்டித்தியத்திற்குத் தொலைவில் உள்ளார் · வெற்று = இன்னும் அவதானிக்கவில்லை. <span class="no-print">கட்டத்தைத் தொட்டு மாற்றுக.</span></p>' +
        '<div class="p1legend">' + cols.map(function (c) { return '<div><b>' + esc(c.id) + '</b> ' + esc(c.t) + '</div>'; }).join('') + '</div>';
      env.app.innerHTML = env.bar('✓ கணிப்பீட்டுப் பதிவேடு', env.printBtns()) + '<div class="p1">' + tabs + '<table class="sheet a4l"><tbody><tr><td>' +
        '<div class="p1h"><b>' + esc(st.school || '') + '</b><span>தரம் ' + esc(p1.cls) + ' · ' + (SUBJ[s].f || SUBJ[s].n) + ' · ' + GPTerm.TERM_NAMES[t - 1] + '</span></div>' +
        '<h3 class="p1title">தர நியமங்களுக்கான கணிப்பீட்டுப் பதிவேடு</h3>' + body + '<div class="sign"><span>வகுப்பாசிரியர் : ………………</span><span>அதிபர் : ………………</span></div></td></tr></tbody></table></div>';
      env.wireBar(); env.wirePrint();
      Array.prototype.forEach.call(document.querySelectorAll('.p1c'), function (td) {
        td.onclick = function () {
          var k = td.dataset.k, i = td.dataset.i, m = (R[k] = R[k] || {}), v = m[i] || '';
          v = v === '' ? 'y' : v === 'y' ? 'n' : ''; if (v) m[i] = v; else delete m[i];
          GPTerm.save(st); td.className = 'p1c ' + v; td.textContent = v === 'y' ? '✓' : v === 'n' ? '◯' : '';
        };
      });
    });
  }

  /* ---------- checklists ---------- */
  var LISTS = {
    'ஆண்டு தொடக்கம்': ['மாணவர் பெயர்ப் பட்டியல் (⚙ இல்)', 'வகுப்பறை மூலைகள் – வாசிப்பு, கணிதம், இயற்கை, கலை', 'செயல்நூல்கள் (எழுத்தை அறிவோம் 1–4, வாசிப்பு நூல், கணித செயற்பாட்டு நூல்) பெறப்பட்டன', 'நேரசூசி வகுப்பறையில் காட்சிப்படுத்தப்பட்டது', 'பெற்றோர் சந்திப்பு – புதிய கலைத்திட்டம், கணிப்பீட்டு முறை விளக்கம்', 'மாணவர் விபரக்கோவை (பிறப்புச் சான்றிதழ், சுகாதாரம்)', 'முதல் இரு வாரம் – பாடசாலைக்குப் பழக்கப்படுத்தும் செயற்பாடுகள்'],
    'ஒவ்வொரு வாரமும்': ['அடுத்த வாரச் செயற்பாடுகளுக்கான பொருள்கள் சேகரிப்பு', 'பதிவேட்டில் இவ்வார அவதானிப்புகள் இடப்பட்டன', 'பாண்டித்தியத்திற்குத் தொலைவில் உள்ள மாணவருக்கு மாற்றுச் செயற்பாடு', 'பிரதிபலிப்புக் குறிப்புகள் எழுதப்பட்டன'],
    'தவணை இறுதி': ['எல்லாத் தர நியமங்களுக்கும் பதிவேடு நிரப்பப்பட்டது', 'பெற்றோருக்கான முன்னேற்ற அறிக்கை (விவரணம்)', 'பிரதிபலிப்புத் தொகுப்பு', 'அடுத்த தவணை செயல்நூல்கள் / வளங்கள் தயார்'],
    'அடுத்த ஆண்டுக்கு': ['அடுத்த தரத்துக்குச் செல்லும் மாணவர் கணிப்பீட்டுச் சுருக்கம்', 'தரம் 2 வகுப்பாசிரியருக்குப் பதிவேட்டைக் கையளித்தல்', 'புதிய ஆ.வ. / செயல்நூல்கள் (தரம் 1 இற்கு) கோரிக்கை']
  };
  function chk(env) {
    var st = env.st, p1 = p1Of(st), y = st.year || 2027;
    env.pageSize('A4');
    env.app.innerHTML = env.bar('☑ செக்லிஸ்ட்', env.printBtns()) + '<div class="p1"><table class="sheet"><tbody><tr><td><div class="p1h"><b>' + esc(st.school || '') + '</b><span>தரம் ' + esc(p1.cls || '1') + ' · ' + y + '</span></div>' +
      Object.keys(LISTS).map(function (g) {
        return '<div class="p1box"><b>' + g + '</b><ul class="p1cl">' + LISTS[g].map(function (x, i) { var k = y + '|' + g + '|' + i; return '<li><label><input type="checkbox" data-c="' + esc(k) + '"' + (p1.chk[k] ? ' checked' : '') + '> ' + x + '</label></li>'; }).join('') + '</ul></div>';
      }).join('') + '</td></tr></tbody></table></div>';
    env.wireBar(); env.wirePrint();
    Array.prototype.forEach.call(document.querySelectorAll('[data-c]'), function (c) { c.onchange = function () { if (c.checked) p1.chk[c.dataset.c] = 1; else delete p1.chk[c.dataset.c]; GPTerm.save(st); }; });
  }

  function view(env, p) {
    switch (p[1]) {
      case 'setup': return setup(env);
      case 'day': return day(env, p[2]);
      case 'act': return act(env, p[2], decodeURIComponent(p[3] || ''), p[4] || 0);
      case 'tt': return tt(env);
      case 'term': return term(env, p[2], p[3]);
      case 'reg': return reg(env, p[2], p[3]);
      case 'chk': return chk(env);
      case 'bulk': return bulk(env, p[2], p[3]);
      case 'lp': return lp(env, p[2], p[3]);
      case 'lps': return lp(env, p[2]);
      default: return day(env);
    }
  }
  /* ---------- 📦 a whole term: every teaching day's A4, one after another – print / save as PDF in one go ---------- */
  function bulk(env, t, mode) {
    var st = env.st, p1 = p1Of(st), ti = Math.max(0, Math.min(2, (+t || 1) - 1));
    mode = mode === 'day' || mode === 'lp' ? mode : 'all';
    if (!p1.cls) { location.hash = '#/p1/setup'; return; }
    env.pageSize('A4');
    var days = teachDays(st, ti);
    var tabs = '<div class="p1tabs no-print">' + [0, 1, 2].map(function (k) { return '<a class="' + (k === ti ? 'on' : '') + '" href="#/p1/bulk/' + (k + 1) + '/' + mode + '">' + GPTerm.TERM_NAMES[k] + '</a>'; }).join('') + '</div>' +
      '<div class="p1tabs no-print">' + [['all', '📘 பாடக்குறிப்புகள் + நாள் திட்டம்'], ['lp', '📘 பாடக்குறிப்புகள் மட்டும்'], ['day', '🗒 நாள் திட்டம் மட்டும்']].map(function (x) { return '<a class="' + (x[0] === mode ? 'on' : '') + '" href="#/p1/bulk/' + (ti + 1) + '/' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</div>';
    env.app.innerHTML = env.bar('📦 ' + GPTerm.TERM_NAMES[ti] + ' – எல்லா நாட்களும்', env.printBtns()) + '<div class="p1">' + tabs +
      '<p class="muted small no-print" id="pbst">' + (days.length ? days.length + ' நாட்கள் ஏற்றப்படுகின்றன…' : 'இந்தத் தவணைக்குத் திகதிகள் இல்லை – ⚙ அமைப்புகளில் தவணைத் திகதிகளை இடுக.') + '</p><div id="pbdoc"></div></div>';
    env.wireBar(); env.wirePrint();
    if (!days.length) return;
    all(env, p1).then(function (S) {
      var want = {};
      days.forEach(function (iso) {
        teachBlocks(iso).forEach(function (r) {
          if (!S[r.s]) return;
          var ps = position(st, p1, S[r.s], r.s, iso, ti, r.k); if (ps && ps.u) want[r.s + '|' + ps.u.code] = guide(env, r.s, ps.u.code, p1);
        });
      });
      return Promise.all(Object.keys(want).map(function (k) { return want[k]; })).then(function () { return S; });
    }).then(function (S) {
      var box = document.getElementById('pbdoc'); if (!box) return;
      var pages = 0;
      box.innerHTML = days.map(function (iso) {
        var h = mode !== 'lp' ? (pages++, sheetHtml(st, p1, iso, wdOf(iso), ti, S)) : '';
        if (mode !== 'day') h += teachBlocks(iso).map(function (r) { pages++; return lpHtml(st, p1, iso, ti, S, r); }).join('');
        return h;
      }).join('');
      Array.prototype.forEach.call(box.querySelectorAll('.no-print, textarea, button, input'), function (x) { x.remove(); });
      var n = document.getElementById('pbst');
      if (n) n.innerHTML = '✓ ' + days.length + ' நாட்கள் · ' + pages + ' A4 பக்கங்கள் · ' + esc(GPTerm.termText(st.terms[ti])) + ' — <b>🖨 அச்சிடு</b> அல்லது <b>📄 PDF</b> (ஒரு கோப்பாக)';
    });
  }
  /* the home card: what is next today */
  function homeCard(env, el) {
    var st = env.st, p1 = p1Of(st), iso = GPTerm.iso(new Date()), wd = new Date().getDay(), now = new Date().getHours() * 60 + new Date().getMinutes();
    var nxt = wd >= 1 && wd <= 5 ? dayRows(wd).filter(function (r) { return TEACH.indexOf(r.s) >= 0 && mins(r.to) > now; })[0] : null;
    var go = nextTeach(st, iso, false), isToday = go === iso, after = isToday && !nxt ? nextTeach(st, iso, true) : null;
    var when = function (d) { return DN[wdOf(d)] + ' ' + d.split('-').reverse().join('.'); };
    var to = after || go || iso;
    var nb = isToday && nxt ? teachBlocks(iso).filter(function (b) { return b.s === nxt.s && mins(b.from) <= mins(nxt.from) && mins(b.to) >= mins(nxt.to); })[0] : null;
    el.innerHTML = '<a class="tc-start" href="' + (nb ? '#/p1/lp/' + iso + '/' + nb.k : '#/p1/day/' + to) + '"><b>🧒 தரம் ' + esc(p1.cls) + ' – ' + (isToday && nxt ? 'இன்றைய கற்றல் திட்டம்' : 'அடுத்த கற்றல் திட்டம்') + '</b><span>' +
      (isToday && nxt ? 'அடுத்து ' + nxt.from + ' · ' + SUBJ[nxt.s].n + ' – பாடக்குறிப்பு' : go ? when(to) + (to !== iso ? ' (பாடசாலை தொடங்கும் / அடுத்த நாள்)' : '') + ' – தொடுக' : 'தவணைத் திகதிகளை ⚙ இல் இடுக') + '</span></a>';
  }
  return { view: view, homeCard: homeCard, isOn: function (st) { return !!(st.p1 && st.p1.cls); }, MODEL: MODEL, weekly: weekly };
})();
