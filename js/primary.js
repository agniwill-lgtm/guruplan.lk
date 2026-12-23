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
  function pickLesson(g, a, ai) {
    var ls = (g && g.lessons) || []; if (!ls.length) return null;
    return (a && ls.filter(function (L) { return String(L.act) === String(a.code); })[0]) || ls[Math.min(ls.length - 1, Math.max(0, +ai || 0))];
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
  function position(st, p1, sch, s, iso, ti) {
    if (!sch) return null;
    var units = (sch.units || []).filter(function (u) { return +u.term === ti + 1; });
    if (!units.length) return { none: true };
    var before = 0;
    teachDays(st, ti).forEach(function (d) {
      if (d >= iso) return;
      var first = -1;
      dayRows(wdOf(d)).forEach(function (r, k, a) { if (r.s !== s) { first = -1; return; } if (first < 0 || a[k - 1].s !== s) first = k; if (!(p1.skip || {})[d + '#' + first]) before += r.len; });
    });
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
      '<div class="p1tabs no-print"><a href="#/p1/tt">🗓 நேரசூசி</a><a href="#/p1/term">📅 தவணை</a><a href="#/p1/reg/tam/' + (ti >= 0 ? ti + 1 : 1) + '">✓ பதிவேடு</a><a href="#/p1/chk">☑ செக்லிஸ்ட்</a><a href="#/p1/setup">⚙</a></div>';
    if (wd === 0 || wd === 6 || hol || ti < 0) {
      env.app.innerHTML = env.bar('🧒 ' + esc(p1.cls)) + '<div class="p1">' + head + '<div class="p1free">' + (hol ? '🎉 ' + esc(hol) : ti < 0 ? '📅 தவணை நாள் அல்ல' : '🌤 வார இறுதி') + '<p><a class="p1go" href="#/p1/day/' + nav(1) + '">அடுத்த பாடசாலை நாள் →</a></p></div></div>';
      env.wireBar(); return;
    }
    env.app.innerHTML = env.bar('🧒 ' + esc(p1.cls), env.printBtns()) + '<div class="p1">' + head + '<p class="muted small">ஏற்றுகிறது…</p></div>';
    env.wireBar(); env.wirePrint();
    all(env, p1).then(function (S) {
      var want = [];
      dayRows(wd).forEach(function (r) { if (S[r.s]) { var ps = position(st, p1, S[r.s], r.s, iso, ti); if (ps && ps.u) want.push(guide(env, r.s, ps.u.code, p1)); } });
      return Promise.all(want).then(function () { return S; });
    }).then(function (S) {
      var sheet = sheetHtml(st, p1, iso, wd, ti, S);
      env.app.innerHTML = env.bar('🧒 ' + esc(p1.cls), env.printBtns()) + '<div class="p1">' + head + sheet + '</div>';
      env.wireBar(function () { day(env, iso); }); env.wirePrint();
      wireDay(env, iso);
    });
  }
  function sheetHtml(st, p1, iso, wd, ti, S) {
    var rows = [], obs = [], body = '';
    dayRows(wd).forEach(function (r, k) { var pr = rows[rows.length - 1]; if (pr && pr.s === r.s) { pr.to = r.to; pr.len += r.len; } else rows.push(Object.assign({ k: k }, r)); });
    rows.forEach(function (r) {
      var info = SUBJ[r.s], key = iso + '#' + r.k, skipped = p1.skip[key];
      if (TEACH.indexOf(r.s) < 0) { body += '<tr class="p1x"><td class="p1t">' + r.from + '<br>' + r.to + '</td><td colspan="3">' + info.i + ' ' + info.n + (r.s === 'eng' ? ' – வேறு ஆசிரியர்' : '') + ' <small>(' + r.len + ' நிமி)</small></td></tr>'; return; }
      var sch = S[r.s], pos = position(st, p1, sch, r.s, iso, ti), what, std = '';
      if (!sch) what = '<span class="muted">ஆசிரியர் வழிகாட்டி இன்னும் இல்லை – கிடைத்ததும் தானாகச் சேரும்.</span>';
      else if (pos.none) what = '<span class="muted">இந்தத் தவணைக்கான பகுதி ஆ.வ. இல் இல்லை.</span>';
      else if (pos.review) what = '🔁 <b>மீட்டல் / கணிப்பீடு</b> – இத்தவணை அலகுகள் முடிந்தன.';
      else {
        var u = pos.u, a = pos.act, g = cache[fileOf(r.s, p1) + '/' + u.code], L = pickLesson(g, a, pos.ai);
        var gfig = L ? (L.steps || []).map(function (x) { return x.fig; }).filter(function (f) { return f && f.type === 'image'; })[0] : null;
        what = '<b>' + esc(u.code) + '. ' + esc(u.title) + '</b> <small class="muted">(' + (pos.ui + 1) + '/' + pos.of + ')</small>' +
          (L ? '<div class="p1act">✏ ' + esc(L.title) + (L.goal ? '<br><small>' + esc(L.goal) + '</small>' : '') + '</div>' :
            a ? '<div class="p1act">செயற்பாடு ' + esc(a.code) + (a.t ? ' – ' + esc(a.t) : '') + '</div>' : '') +
          '<div class="p1ref no-print"><a href="#/p1/act/' + r.s + '/' + encodeURIComponent(u.code) + '/' + (pos.ai >= 0 ? pos.ai : 0) + '">📖 செயற்பாட்டு விளக்கம் (ஆ.வ. ' + esc(a && a.p ? 'பக். ' + a.p : u.pages) + ')</a></div>' +
          (gfig ? '<div class="p1fig">' + figHtml(gfig, st) + '</div>' : '<div class="p1img">📌 <span>படம் / செயல்நூல் பக்கம் ஒட்டும் இடம்</span></div>');
        var ss = (u.standards || []).slice(0, 2);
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
      '<table class="p1tab"><thead><tr><th>நேரம்</th><th>பாடம்</th><th>கற்றல் செயற்பாடு</th><th>அவதானிக்க வேண்டிய தர நியமம்</th></tr></thead><tbody>' + body + '</tbody></table>' +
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
  function term(env) {
    var st = env.st, p1 = p1Of(st);
    env.pageSize('A4');
    all(env, p1).then(function (S) {
      var h = [0, 1, 2].map(function (ti) {
        var days = teachDays(st, ti).length;
        return '<h3 class="p1title">' + GPTerm.TERM_NAMES[ti] + ' <small>(' + GPTerm.termText(st.terms[ti]) + ' · ' + days + ' நாள்)</small></h3>' +
          TEACH.map(function (s) {
            var sch = S[s]; if (!sch) return '';
            var us = sch.units.filter(function (u) { return +u.term === ti + 1; }); if (!us.length) return '';
            var avail = Math.round(days / 5 * weekly(s)), need = us.reduce(function (a, u) { return a + (+u.minutes || 0); }, 0);
            return '<table class="p1tab p1tp"><thead><tr><th colspan="3">' + SUBJ[s].i + ' ' + (SUBJ[s].f || SUBJ[s].n) + ' <small>· தேவை ' + Math.round(need / 60) + ' மணி / கிடைப்பது ' + Math.round(avail / 60) + ' மணி</small></th></tr></thead><tbody>' +
              us.map(function (u) { return '<tr><td>' + esc(u.code) + '</td><td>' + esc(u.title) + '</td><td>' + (Math.round((+u.minutes || 0) / 6) / 10) + ' மணி</td></tr>'; }).join('') + '</tbody></table>';
          }).join('');
      }).join('');
      env.app.innerHTML = env.bar('📅 தவணைத் திட்டம்', env.printBtns()) + '<div class="p1"><table class="sheet"><tbody><tr><td><div class="p1h"><b>' + esc(st.school || '') + '</b><span>தரம் ' + esc(p1.cls) + '</span></div>' + h + '</td></tr></tbody></table></div>';
      env.wireBar(); env.wirePrint();
    });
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
      case 'term': return term(env);
      case 'reg': return reg(env, p[2], p[3]);
      case 'chk': return chk(env);
      case 'bulk': return bulk(env, p[2]);
      default: return day(env);
    }
  }
  /* ---------- 📦 a whole term: every teaching day's A4, one after another – print / save as PDF in one go ---------- */
  function bulk(env, t) {
    var st = env.st, p1 = p1Of(st), ti = Math.max(0, Math.min(2, (+t || 1) - 1));
    if (!p1.cls) { location.hash = '#/p1/setup'; return; }
    env.pageSize('A4');
    var days = teachDays(st, ti);
    var tabs = '<div class="p1tabs no-print">' + [0, 1, 2].map(function (k) { return '<a class="' + (k === ti ? 'on' : '') + '" href="#/p1/bulk/' + (k + 1) + '">' + GPTerm.TERM_NAMES[k] + '</a>'; }).join('') + '</div>';
    env.app.innerHTML = env.bar('📦 ' + GPTerm.TERM_NAMES[ti] + ' – எல்லா நாட்களும்', env.printBtns()) + '<div class="p1">' + tabs +
      '<p class="muted small no-print" id="pbst">' + (days.length ? days.length + ' நாட்கள் ஏற்றப்படுகின்றன…' : 'இந்தத் தவணைக்குத் திகதிகள் இல்லை – ⚙ அமைப்புகளில் தவணைத் திகதிகளை இடுக.') + '</p><div id="pbdoc"></div></div>';
    env.wireBar(); env.wirePrint();
    if (!days.length) return;
    all(env, p1).then(function (S) {
      var want = {};
      days.forEach(function (iso) {
        dayRows(wdOf(iso)).forEach(function (r) {
          if (!S[r.s] || TEACH.indexOf(r.s) < 0) return;
          var ps = position(st, p1, S[r.s], r.s, iso, ti); if (ps && ps.u) want[r.s + '|' + ps.u.code] = guide(env, r.s, ps.u.code, p1);
        });
      });
      return Promise.all(Object.keys(want).map(function (k) { return want[k]; })).then(function () { return S; });
    }).then(function (S) {
      var box = document.getElementById('pbdoc'); if (!box) return;
      box.innerHTML = days.map(function (iso) { return sheetHtml(st, p1, iso, wdOf(iso), ti, S); }).join('');
      Array.prototype.forEach.call(box.querySelectorAll('.no-print, textarea, button, input'), function (x) { x.remove(); });
      var n = document.getElementById('pbst');
      if (n) n.innerHTML = '✓ ' + days.length + ' நாட்கள் · ' + esc(GPTerm.termText(st.terms[ti])) + ' — <b>🖨 அச்சிடு</b> அல்லது <b>📄 PDF</b> (ஒரு கோப்பாக)';
    });
  }
  /* the home card: what is next today */
  function homeCard(env, el) {
    var st = env.st, p1 = p1Of(st), iso = GPTerm.iso(new Date()), wd = new Date().getDay(), now = new Date().getHours() * 60 + new Date().getMinutes();
    var nxt = wd >= 1 && wd <= 5 ? dayRows(wd).filter(function (r) { return TEACH.indexOf(r.s) >= 0 && mins(r.to) > now; })[0] : null;
    el.innerHTML = '<a class="tc-start" href="#/p1/day/' + iso + '"><b>🧒 தரம் ' + esc(p1.cls) + ' – இன்றைய கற்றல் திட்டம்</b><span>' + (nxt ? 'அடுத்து ' + nxt.from + ' · ' + SUBJ[nxt.s].n : 'நாளைய திட்டத்தைப் பார்க்க தொடுக') + '</span></a>';
  }
  return { view: view, homeCard: homeCard, isOn: function (st) { return !!(st.p1 && st.p1.cls); }, MODEL: MODEL, weekly: weekly };
})();
