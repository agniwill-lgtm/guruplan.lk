/* GuruPlan – நேரசூசி: timetable grid (#/tt), «இன்று» (#/today, #/day/<yyyy-mm-dd>), «இந்த வாரம்» (#/week/<offset>).
   ✓ முடிந்தது / ⏭ தள்ளிவை are kept in st.mark[classId][date#period]; a postponed period is dropped from the term's
   slots, so every later lesson moves forward by itself (GPTerm.slots / allocate). Extra periods at term end = மீட்டல் / கணிப்பீடு. */
var GPTT = (function () {
  'use strict';
  var TM = GPTerm, esc = function (s) { return GPRender.esc(s); }, pad = function (n) { return GPRender.pad(n); };
  var COLORS = ['#2F6FDB', '#2E9E57', '#E2463A', '#C98A00', '#7B4FD0', '#0F8FA0', '#D2611C', '#5b6780'];
  var $ = function (s) { return document.querySelector(s); };

  /* periods on a weekday d (1–5): the teacher's own count (st.ppdDay), else one number for every day (st.ppd), else the
     circular's default – 8 periods; Muslim schools: Friday 4 periods (school ends 11.15 a.m. for Jumu'ah). Without d: the most on any day. */
  function ppd(st, d) {
    if (!d) return Math.max.apply(null, [1, 2, 3, 4, 5].map(function (x) { return ppd(st, x); }));
    var own = (st.ppdDay || {})[d]; if (+own) return +own;
    if (+st.ppd) return +st.ppd;
    if (+d === 5 && st.schoolType === 'mu') return 4;
    var cl = st.classes || [];
    return cl.length && cl.every(function (c) { return TM.classPmin(c, st.year) === 50; }) ? 7 : 8;
  }
  function col(st, c) { var i = (st.classes || []).indexOf(c); return COLORS[(i < 0 ? 0 : i) % COLORS.length]; }
  function byId(st, id) { return (st.classes || []).filter(function (c) { return c.id === id; })[0]; }
  function short(c) { return (parseInt(c.grade, 10) || c.grade || '') + (c.div || ''); }
  function subj(c) { var s = String(c.subject || ''); return s.length > 9 ? s.slice(0, 8) + '…' : s; }
  function syncTT(st) {
    if (!TM.gridOn(st)) return;
    [1, 2, 3, 4, 5].forEach(function (d) { var r = (st.grid || {})[d], P = ppd(st, d); if (r && r.length > P) r.length = P; }); // rows beyond the day's periods are not lessons
    (st.classes || []).forEach(function (c) {
      if (!TM.inGrid(st, c)) return; // a class not yet placed on the grid keeps its day counts
      var tt = {};
      [1, 2, 3, 4, 5].forEach(function (d) { tt[d] = ((st.grid || {})[d] || []).filter(function (x) { return x === c.id; }).length; });
      c.tt = tt;
    });
  }
  function painted(st, c) { return [1, 2, 3, 4, 5].reduce(function (a, d) { return a + ((st.grid[d] || []).filter(function (x) { return x === c.id; }).length); }, 0); }
  function today() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function termOf(st, d) {
    for (var i = 0; i < 3; i++) if (TM.ranges(st.terms[i] || {}).some(function (r) { return d >= r[0] && d <= r[1]; })) return i;
    return -1;
  }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function monday(d) { return addDays(d, -((d.getDay() + 6) % 7)); }

  /* allocation of one class in one term, cached for a render */
  function alloc(st, schemes, ci, ti, cache) {
    var k = ci + '_' + ti; if (cache[k]) return cache[k];
    var c = st.classes[ci], al = TM.allocate(st, c, schemes[ci], ti), pos = {};
    al.slots.forEach(function (s, i) { pos[s.key] = i; });
    return (cache[k] = { al: al, pos: pos, all: TM.slots(st, c, ti, true) });
  }
  function at(al, idx) {
    var r = al.rows.filter(function (x) { return idx >= x.start && idx < x.start + x.periods; })[0];
    return r ? { l: r.l, n: idx - r.start + 1, of: r.periods } : null;
  }
  /* everything taught on day d: {ti, off, list:[{c, ci, s, mark, idx, total, at}]} */
  function dayEntries(st, schemes, d, cache) {
    var key = TM.iso(d), ti = termOf(st, d), out = [];
    if (d.getDay() % 6 === 0) return { ti: ti, off: 'வார இறுதி', list: out };
    var hol = TM.holidaySet(st)[key];
    if (hol) return { ti: ti, off: hol, list: out };
    if (ti < 0) return { ti: ti, off: 'தவணைக் காலம் அல்ல', list: out };
    (st.classes || []).forEach(function (c, ci) {
      var A = alloc(st, schemes, ci, ti, cache);
      A.all.forEach(function (s) {
        if (TM.iso(s.date) !== key) return;
        var e = { c: c, ci: ci, ti: ti, s: s, mark: s.mark };
        if (s.mark !== 's') { e.idx = A.pos[s.key]; e.total = A.al.slots.length; e.need = A.al.need; e.at = at(A.al, e.idx); e.ex = A.al.extra && A.al.extra[e.idx]; e.hasScheme = !!schemes[ci]; }
        out.push(e);
      });
    });
    out.sort(function (a, b) { return (a.s.p || 99) - (b.s.p || 99) || a.ci - b.ci; });
    return { ti: ti, list: out };
  }
  function setMark(st, c, key, v) {
    st.mark = st.mark || {}; var m = st.mark[c.id] = st.mark[c.id] || {};
    if (v) m[key] = v; else delete m[key];
    TM.save(st);
  }
  function lessonText(e) {
    if (!e.hasScheme) return '<span class="muted">பாடத்திட்டம் (scheme) இணைக்கப்படவில்லை</span>';
    if (!e.at && e.ex) return '<b>' + esc(e.ex.label) + '</b> <span class="muted">(' + e.ex.rows.map(function (r) { return esc(r.l.lvl); }).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 4).join(', ') + ')</span>';
    if (!e.at) return '<b>மீட்டல் / கணிப்பீடு</b> <span class="muted">(தவணைப் பாடங்கள் முடிந்தன)</span>';
    var l = e.at.l;
    return '<b>' + esc(l.lvl) + '</b> · பா.வே. ' + e.at.n + '/' + e.at.of + ' <span class="dy-t">' + esc(l.lvl_t || '') + '</span>';
  }
  function loadSchemes(env) { return Promise.all((env.st.classes || []).map(function (c) { return env.schemeFor(c); })); }
  function findLesson(items, c, l, n) {
    return items.filter(function (x) {
      return +x.meta.grade === +c.grade && String(x.meta.subject || '').trim() === String(c.subject || '').trim() && String(x.L.lvl) === String(l.lvl) && +x.L.n === +n;
    })[0];
  }
  function cpOf(sc, l) { if (!l) return null; if (l.comp_t) return { comp: l.comp, comp_t: l.comp_t }; var x = ((sc || {}).levels || []).filter(function (y) { return y.comp === l.comp && y.comp_t; })[0]; return { comp: l.comp || '', comp_t: x ? x.comp_t : '' }; }
  function toPlan(st, e) { // prefill «ஆசிரியர் தெரிவு» and open it
    var p; try { p = JSON.parse(localStorage.getItem('gp.pick') || '{}') || {}; } catch (x) { p = {}; }
    var l = e.at.l;
    Object.assign(p, { grade: e.c.grade, subject: e.c.subject, cls: e.ci, lvl: l.lvl, lvl_t: l.lvl_t || '', unit: l.unit || '', total: e.at.of, periods: [e.at.n], term: e.ti, date: TM.iso(e.s.date) });
    try { localStorage.setItem('gp.pick', JSON.stringify(p)); } catch (x) { }
    location.hash = '#/plan';
  }
  function noClasses(env, title) {
    env.app.innerHTML = env.bar(title) + '<div class="list"><p class="muted">வகுப்புகள் இல்லை. <a href="#/start">🧭 ஆரம்ப அமைப்பு →</a></p></div>'; env.wireBar();
  }
  function dayLabel(d) { return TM.DAYS[d.getDay()] + ' · ' + TM.lk(d); }

  /* ---------- «இன்று» / ஒரு நாள் ---------- */
  function day(env, dstr) {
    var st = env.st, d = (dstr && TM.parse(dstr)) || today(), t0 = today();
    if (!(st.classes || []).length) return noClasses(env, 'இன்று');
    var isToday = +d === +t0;
    var nav = '<a class="ib" href="#/day/' + TM.iso(addDays(d, -1)) + '" aria-label="முந்திய நாள்">◀</a>' + (isToday ? '' : '<a class="ib" href="#/today">இன்று</a>') +
      '<a class="ib" href="#/day/' + TM.iso(addDays(d, 1)) + '" aria-label="அடுத்த நாள்">▶</a><a class="ib" href="#/week/' + Math.round((monday(d) - monday(t0)) / (7 * 864e5)) + '">🗓 வாரம்</a>';
    env.app.innerHTML = env.bar((isToday ? 'இன்று · ' : '') + dayLabel(d), nav) + '<div class="list" id="dl"><p class="muted">ஏற்றுகிறது…</p></div>';
    env.wireBar();
    Promise.all([loadSchemes(env), env.allLessons().catch(function () { return []; })]).then(function (r) {
      var schemes = r[0], items = r[1];
      function draw() {
        var cache = {}, de = dayEntries(st, schemes, d, cache), h = '';
        if (!TM.gridOn(st)) h += '<a class="hint" href="#/tt">🗓 நேரசூசி அட்டவணையை (பாடவேளை இலக்கங்களுடன்) அமைத்தால் வரிசை சரியாகத் தெரியும் →</a>';
        // periods left unmarked before this day (current term)
        if (de.ti >= 0 && d <= t0) {
          var due = [];
          (st.classes || []).forEach(function (c, ci) { alloc(st, schemes, ci, de.ti, cache).all.forEach(function (s) { if (s.date < d && !s.mark) due.push({ c: c, s: s }); }); });
          if (due.length) h += '<div class="due"><span>⚠ முந்திய நாட்களில் <b>' + due.length + '</b> பாடவேளைகள் குறிக்கப்படவில்லை.</span><button class="bigbtn copy" id="dueAll">✓ எல்லாம் முடிந்தது</button></div>';
          if (due.length) setTimeout(function () { var b = $('#dueAll'); if (b) b.onclick = function () { due.forEach(function (x) { setMark(st, x.c, x.s.key, 'd'); }); env.toast(due.length + ' பாடவேளைகள் ✓'); draw(); }; });
        }
        if (de.off) h += '<div class="card off"><b>🌴 ' + esc(de.off) + '</b><small>இன்று பாடவேளைகள் இல்லை</small></div>';
        else if (!de.list.length) h += '<div class="card off"><b>இந்த நாளில் உங்களுக்குப் பாடவேளைகள் இல்லை</b><small><a href="#/tt">நேரசூசியை மாற்ற →</a></small></div>';
        if (de.off || !de.list.length) {   // nothing on this day: one tap to the next day that has lessons
          for (var kk = 1; kk < 60; kk++) { var nx = addDays(d, kk), nen = dayEntries(st, schemes, nx, cache); if (!nen.off && nen.list.length) { h += '<a class="nextday" href="#/day/' + TM.iso(nx) + '"><small>அடுத்த பாடசாலை நாள்</small><b>' + dayLabel(nx) + ' →</b></a>'; break; } }
        }
        de.list.forEach(function (e, i) {
          var c = e.c, cc = col(st, c), btns = '', open = '';
          if (e.mark === 's') {
            btns = '<button class="sb undo" data-i="' + i + '" data-v="">↩ மீள்</button>';
          } else {
            btns = e.mark === 'd' ? '<button class="sb undo" data-i="' + i + '" data-v="">↩ மீள்</button>' :
              '<button class="sb ok" data-i="' + i + '" data-v="d">✓ முடிந்தது</button><button class="sb skip" data-i="' + i + '" data-v="s">⏭ தள்ளிவை</button>';
            if (e.at) {
              var L = findLesson(items, c, e.at.l, e.at.n);
              open = L ? '<a class="sb open" href="#/lp/' + encodeURIComponent(L.key) + '">📘 பாடக்குறிப்பு</a><a class="sb open ws" href="#/ws/' + encodeURIComponent(L.key) + '">📝</a>' :
                '<button class="sb make" data-mk="' + i + '">✨ உருவாக்கு</button>';
            }
          }
          h += '<div class="dy' + (e.mark ? ' m-' + e.mark : '') + '" style="--cc:' + cc + '"><div class="dy-p">' + (e.s.p || '•') + '</div><div class="dy-b">' +
            '<div class="dy-h"><b>' + esc(TM.className(c)) + '</b>' + (e.mark === 'd' ? '<span class="tag ok">✓ முடிந்தது</span>' : e.mark === 's' ? '<span class="tag sk">⏭ தள்ளிவைக்கப்பட்டது</span>' : '') + '</div>' +
            (e.mark === 's' ? '<div class="muted small">இந்தப் பாடவேளையின் பாடம் அடுத்த பாடவேளைக்கு நகர்ந்தது.</div>' :
              '<div class="dy-l">' + lessonText(e) + '</div>' + (e.total ? '<div class="small muted">' + TM.TERM_NAMES[e.ti] + ' · பாடவேளை ' + (e.idx + 1) + '/' + e.total + (e.need > e.total ? ' · <b class="bad">' + (e.need - e.total) + ' குறைவு</b>' : '') + '</div>' : '')) +
            '<div class="dy-btns">' + btns + open + '</div></div></div>';
        });
        $('#dl').innerHTML = h;
        Array.prototype.forEach.call(document.querySelectorAll('#dl [data-v]'), function (b) {
          b.onclick = function () {
            var e = de.list[+b.dataset.i]; setMark(st, e.c, e.s.key, b.dataset.v);
            env.toast(b.dataset.v === 'd' ? '✓ குறிக்கப்பட்டது' : b.dataset.v === 's' ? '⏭ தள்ளிவைக்கப்பட்டது – மீதிப் பாடங்கள் நகர்ந்தன' : '↩ மீளமைக்கப்பட்டது');
            draw();
          };
        });
        Array.prototype.forEach.call(document.querySelectorAll('#dl [data-mk]'), function (b) {
          b.onclick = function () {
            var e = de.list[+b.dataset.mk];
            if (!window.GPAI || !GPAI.hasKey()) return toPlan(st, e);   // first time: choices + key on «ஆசிரியர் தெரிவு»
            b.disabled = true; b.textContent = '⏳ உருவாக்குகிறது…';
            GPPlan.quick(env, { c: e.c, ci: e.ci, ti: e.ti, l: e.at.l, cp: cpOf(schemes[e.ci], e.at.l), total: e.at.of, ns: [e.at.n], dates: [{ n: e.at.n, date: TM.lk(e.s.date), day: TM.DAYS[e.s.date.getDay()] }] },
              function (t) { b.textContent = '⏳ ' + (t.length > 40 ? t.slice(0, 40) + '…' : t); })
              .then(function () { env.toast('✓ பாடக்குறிப்பு தயார்'); day(env, dstr); }, function (er) { b.disabled = false; b.textContent = '✨ மீண்டும்'; env.toast('✗ ' + GPAI.errText(er)); });
          };
        });
      }
      draw();
    });
  }

  /* ---------- «இந்த வாரம்» ---------- */
  function week(env, off) {
    var st = env.st; off = +off || 0;
    if (!(st.classes || []).length) return noClasses(env, 'இந்த வாரம்');
    var m0 = addDays(monday(today()), off * 7), days = [0, 1, 2, 3, 4].map(function (i) { return addDays(m0, i); });
    var nav = '<a class="ib" href="#/week/' + (off - 1) + '">◀</a>' + (off ? '<a class="ib" href="#/week/0">இவ்வாரம்</a>' : '') + '<a class="ib" href="#/week/' + (off + 1) + '">▶</a>' +
      '<a class="ib" href="#/bundle/week/' + off + '" title="இவ்வாரப் பாடக்குறிப்புகள் எல்லாம் ஒரே PDF">📦 பாடக்குறிப்புகள்</a><button class="ib pr" id="prBtn">🖨 அச்சிடு</button>';
    env.app.innerHTML = env.bar((off ? 'வாரம் ' : 'இந்த வாரம் ') + TM.lk(days[0]).slice(0, 5) + ' – ' + TM.lk(days[4]), nav) + '<main id="doc" class="doc wkdoc"><p class="muted">ஏற்றுகிறது…</p></main>';
    env.wireBar(); env.pageSize('A4 landscape');
    $('#prBtn').onclick = function () { window.print(); };
    loadSchemes(env).then(function (schemes) {
      var cache = {}, P = ppd(st), des = days.map(function (d) { return dayEntries(st, schemes, d, cache); });
      function cell(e) {
        var txt = e.mark === 's' ? '⏭ தள்ளிவைப்பு' : !e.hasScheme ? '—' : e.at ? esc(e.at.l.lvl) + ' · ' + e.at.n + '/' + e.at.of : e.ex ? esc(e.ex.label) : 'மீட்டல்';
        return '<a class="wc' + (e.mark ? ' m-' + e.mark : '') + '" style="--cc:' + col(st, e.c) + '" href="#/day/' + TM.iso(e.s.date) + '"><b>' + esc(short(e.c)) + ' ' + esc(subj(e.c)) + (e.mark === 'd' ? ' ✓' : '') + '</b><span>' + txt + '</span></a>';
      }
      var h = '<div class="wk-head"><h1>வாராந்தத் திட்டம் <small>(Weekly Plan)</small></h1><span>' + esc(st.name || '') + (st.school ? ' · ' + esc(st.school) : '') + '</span></div>' +
        '<table class="wkt"><thead><tr><th>பா.வே.</th>' + days.map(function (d, i) { return '<th>' + TM.DAYS[d.getDay()] + '<small>' + TM.lk(d).slice(0, 5) + '</small>' + (des[i].off ? '<em>' + esc(des[i].off) + '</em>' : '') + '</th>'; }).join('') + '</tr></thead><tbody>';
      for (var p = 1; p <= P; p++) {
        h += '<tr><th>' + p + '</th>' + des.map(function (de, i) { return p > ppd(st, days[i].getDay()) ? '<td class="wk-off"></td>' : '<td>' + de.list.filter(function (e) { return e.s.p === p; }).map(cell).join('') + '</td>'; }).join('') + '</tr>';
      }
      var loose = des.some(function (de) { return de.list.some(function (e) { return !e.s.p; }); });
      if (loose) h += '<tr><th>?</th>' + des.map(function (de) { return '<td>' + de.list.filter(function (e) { return !e.s.p; }).map(cell).join('') + '</td>'; }).join('') + '</tr>';
      h += '</tbody></table>';
      if (des.every(function (de) { return de.off && de.ti < 0; })) h += '<div class="warnbox no-print">இந்த வாரம் தவணைக் காலம் அல்ல. ◀ ▶ மூலம் தவணை வாரங்களுக்குச் செல்க (தவணைத் திகதிகள்: ⚙ அமைப்புகள்).</div>';
      // lessons this week, per class
      h += '<h3 class="tp-h3">இவ்வாரப் பாடப்பரப்பு</h3><table class="tp"><thead><tr><th>வகுப்பு</th><th>பாடவேளைகள்</th><th>தேர்ச்சி மட்டம் / அலகு</th></tr></thead><tbody>';
      (st.classes || []).forEach(function (c, ci) {
        var es = []; des.forEach(function (de) { de.list.forEach(function (e) { if (e.ci === ci && e.mark !== 's') es.push(e); }); });
        if (!es.length) return;
        var seen = [], txt = es.map(function (e) { var k = e.at ? e.at.l.lvl : e.ex ? e.ex.label : 'மீட்டல்'; if (seen.indexOf(k) >= 0) return ''; seen.push(k); return e.at ? '<b>' + esc(e.at.l.lvl) + '</b> ' + esc(e.at.l.lvl_t || '') : e.ex ? esc(e.ex.label) : 'மீட்டல் / கணிப்பீடு'; }).filter(Boolean).join('<br>');
        h += '<tr><td>' + esc(TM.className(c)) + '</td><td class="c">' + es.length + '</td><td>' + txt + '</td></tr>';
      });
      h += '</tbody></table><div class="sign tp-sign"><span>ஆசிரியர் ஒப்பம் : ………………………</span><span>பகுதித் தலைவர் : ………………………</span><span>அதிபர் : ………………………</span></div>';
      $('#doc').innerHTML = h;
    });
  }

  /* ---------- 📦 ஒரே PDF: இந்த வாரம் (#/bundle/week/<off>) / ஒரு வகுப்பின் தவணை (#/bundle/term/<ci>/<ti>) ---------- */
  function bundle(env, mode, a, b) {
    var st = env.st, R = GPRender, what = 'lp', withKey = false, title, days, ci, ti;
    if (!(st.classes || []).length) return noClasses(env, '📦 ஒரே PDF');
    if (mode === 'term') {
      ci = +a || 0; ti = +b || 0;
      if (!st.classes[ci]) { GPNav.swap('#/term'); return; }
      title = TM.className(st.classes[ci]) + ' · ' + TM.TERM_NAMES[ti];
    } else {
      var m0 = addDays(monday(today()), (+a || 0) * 7);
      days = [0, 1, 2, 3, 4].map(function (i) { return addDays(m0, i); });
      title = 'வாரம் ' + TM.lk(days[0]).slice(0, 5) + ' – ' + TM.lk(days[4]);
    }
    var opts = '<select class="ib" id="bxWhat"><option value="lp">📘 பாடக்குறிப்புகள்</option><option value="ws">📝 பயிற்சித் தாள்கள்</option><option value="both">📘 + 📝 இரண்டும்</option></select>' +
      '<button class="ib tg" id="bxKey" style="display:none">🔑 விடை: இல்லை</button><button class="ib pr" id="prBtn">🖨 அச்சிடு / PDF</button>';
    env.app.innerHTML = env.bar('📦 ' + esc(title), opts) + '<main id="doc" class="doc"><p class="muted pad">ஏற்றுகிறது…</p></main>';
    env.pageSize('A4');
    Promise.all([loadSchemes(env), env.allLessons().catch(function () { return []; })]).then(function (r) {
      var schemes = r[0], items = r[1], cache = {}, list = [], seen = {}, rev = 0;
      function add(c, i, s, x) {
        if (!x) { rev++; return; }
        var k = i + '|' + x.l.lvl + '|' + x.n; if (seen[k]) return; seen[k] = 1;
        list.push({ c: c, ci: i, s: s, at: x, it: findLesson(items, c, x.l, x.n) });
      }
      if (mode === 'term') {
        if (schemes[ci]) { var A = alloc(st, schemes, ci, ti, cache); A.al.slots.forEach(function (s, i) { add(st.classes[ci], ci, s, at(A.al, i)); }); }
      } else days.forEach(function (d) { dayEntries(st, schemes, d, cache).list.forEach(function (e) { if (e.mark !== 's') add(e.c, e.ci, e.s, e.at); }); });
      var have = list.filter(function (x) { return x.it; }).length;
      function makeAll() {
        var miss = list.filter(function (x) { return !x.it; }), jobs = [], cur = null;
        miss.forEach(function (x) {   // same class + level, consecutive periods → one request (≤ 3 lessons)
          if (cur && cur.ci === x.ci && cur.l === x.at.l && cur.ns.length < 3 && x.at.n === cur.ns[cur.ns.length - 1] + 1) { cur.ns.push(x.at.n); cur.dates.push({ n: x.at.n, date: TM.lk(x.s.date), day: TM.DAYS[x.s.date.getDay()] }); }
          else jobs.push(cur = { c: x.c, ci: x.ci, ti: x.s.ti != null ? x.s.ti : (mode === 'term' ? ti : termOf(st, x.s.date)), l: x.at.l, cp: cpOf(schemes[x.ci], x.at.l), total: x.at.of, ns: [x.at.n], dates: [{ n: x.at.n, date: TM.lk(x.s.date), day: TM.DAYS[x.s.date.getDay()] }] });
        });
        if (jobs.length > 6 && !confirm(miss.length + ' பாடக்குறிப்புகள் (' + jobs.length + ' Gemini அழைப்புகள்) – சில நிமிடங்கள் ஆகும். தொடரவா?')) return;
        var btn = $('#bxMake'), msg = $('#bxMsg'), done = 0, fail = 0;
        btn.disabled = true;
        (function next(i) {
          if (i >= jobs.length) { env.toast('✓ ' + done + ' உருவாக்கப்பட்டன' + (fail ? ' · ' + fail + ' தோல்வி' : '')); return bundle(env, mode, a, b); }
          var j = jobs[i];
          msg.textContent = '⏳ ' + (i + 1) + '/' + jobs.length + ' · ' + TM.className(j.c) + ' · ' + j.l.lvl + ' பா.வே. ' + j.ns.join(', ');
          GPPlan.quick(env, j, function (t) { msg.textContent = '⏳ ' + (i + 1) + '/' + jobs.length + ' · ' + t; }).then(function (d) { done += d.lessons.length; next(i + 1); }, function (er) {
            var m = GPAI.errText(er);
            if (/வரம்பு|key|இணைய/.test(m)) { msg.textContent = '✗ ' + m + ' (' + done + ' உருவாக்கப்பட்டன)'; btn.disabled = false; btn.textContent = '✨ தொடர்க'; return; }
            fail += j.ns.length; next(i + 1);
          });
        })(0);
      }
      function draw() {
        var prev = '';
        var rows = list.map(function (x, i) {
          var lv = x.ci + '|' + x.at.l.lvl, first = lv !== prev; prev = lv;
          return '<tr><td class="c">' + (i + 1) + '</td><td>' + TM.lk(x.s.date) + '</td><td>' + esc(TM.className(x.c)) + '</td><td><b>' + esc(x.at.l.lvl) + '</b> ' + (first ? esc(x.at.l.lvl_t || '') : '') + '</td><td class="c">' + x.at.n + '/' + x.at.of + '</td><td class="c">' +
            (x.it ? '✓' : '<span class="bad">இல்லை</span>') + '</td></tr>';
        }).join('');
        var h = '<table class="sheet"><tbody><tr><td><div class="bxcover"><h1>' + (mode === 'term' ? 'தவணைப் பாடக்குறிப்புகள்' : 'வாரப் பாடக்குறிப்புகள்') + '</h1><p><b>' + esc(title) + '</b>' +
          (st.name ? ' · ' + esc(st.name) : '') + (st.school ? ' · ' + esc(st.school) : '') + '</p>' +
          (list.length ? '<table class="tp"><thead><tr><th>#</th><th>திகதி</th><th>வகுப்பு</th><th>தேர்ச்சி மட்டம்</th><th>பா.வே.</th><th>பாடக்குறிப்பு</th></tr></thead><tbody>' + rows + '</tbody></table>' :
            (rev ? '<p class="muted">இக் காலத்தில் மீட்டல் / கணிப்பீட்டுப் பாடவேளைகள் மட்டும் (' + rev + ') – தவணைப் பாடங்கள் முடிந்தன.</p>' :
              '<p class="muted">இந்தக் காலத்தில் பாடவேளைகள் இல்லை (தவணைத் திகதிகள், நேரசூசி, பாடத்திட்டம் – ⚙ அமைப்புகள்).</p>')) +
          '<p class="small">பாடவேளைகள் ' + list.length + (rev && list.length ? ' + மீட்டல் / கணிப்பீடு ' + rev : '') + ' · பாடக்குறிப்பு உள்ளவை ' + have + '</p>' +
          (list.length > have ? '<div class="warnbox no-print"><p>' + (list.length - have) + ' பாடவேளைகளுக்குப் பாடக்குறிப்பு இன்னும் இல்லை.</p>' +
            (window.GPAI && GPAI.hasKey() ? '<button class="bigbtn big1" id="bxMake">✨ இல்லாத ' + (list.length - have) + ' பாடக்குறிப்புகளையும் உருவாக்கு</button><p class="small" id="bxMsg">ஒவ்வொரு தொகுதிக்கும் 1–3 நிமிடம் · திரையை மூடாதீர்கள்.</p>' :
              '<p class="small">«✨ புதிய பாடக்குறிப்பு» திரையில் Gemini key ஐ ஒருமுறை இட்டால், இங்கே ஒரே அழுத்தலில் எல்லாம் உருவாகும்.</p>') + '</div>' : '') +
          '</div></td></tr></tbody></table>';
        list.forEach(function (x) {
          if (!x.it) return;
          var meta = x.it.meta, L = x.it.L, c = x.c;
          var ctx = { bw: !st.color, teacher: st.name, school: st.school, cls: (c.grade || '') + (c.div ? ' ' + c.div : ''),
            pmin: +meta.period_min || TM.classPmin(c, meta.year || st.year), date: TM.lk(x.s.date), day: x.s.day || TM.DAYS[x.s.date.getDay()], week: x.s.week };
          if (what !== 'ws') h += R.lesson(meta, L, ctx);
          if (what !== 'lp') h += R.worksheets(meta, L, ctx, withKey);
        });
        $('#doc').innerHTML = h;
        var mk = $('#bxMake'); if (mk) mk.onclick = makeAll;
        return env.typeset ? env.typeset() : null;
      }
      draw(); env.wireBar(draw); if (env.wirePrint) env.wirePrint();
      $('#bxWhat').onchange = function (e) { what = e.target.value; $('#bxKey').style.display = what === 'lp' ? 'none' : ''; draw(); };
      $('#bxKey').onclick = function (e) { withKey = !withKey; e.target.textContent = '🔑 விடை: ' + (withKey ? 'உண்டு' : 'இல்லை'); draw(); };
    });
  }

  /* ---------- நேரசூசி அட்டவணை (grid editor) ---------- */
  function editor(env) {
    var st = env.st, brush = ((st.classes || [])[0] || {}).id || null;
    if (!(st.classes || []).length) return noClasses(env, 'நேரசூசி');
    st.grid = st.grid || {};
    // weekly target per class (from the first set-up); the grid may not silently go above it
    (st.classes || []).forEach(function (c) { if (!(+c.want > 0)) { var n = TM.inGrid(st, c) ? painted(st, c) : TM.perWeek(c); if (!(n > 0)) n = GPSubjects.perWeek(c.grade, st.year, c.subject) || 0; if (n > 0) c.want = n; } });
    function draw() {
      var P = ppd(st);
      var chips = (st.classes || []).map(function (c) {
        var n = painted(st, c), w = +c.want || 0, cls = !w ? '' : n === w ? ' okc' : n > w ? ' over' : ' under';
        return '<button class="bchip' + (brush === c.id ? ' on' : '') + cls + '" data-b="' + c.id + '" style="--cc:' + col(st, c) + '">' + esc(TM.className(c)) + ' <i>' + n + (w ? '/' + w : '') + '</i></button>';
      }).join('') + '<button class="bchip er' + (brush === null ? ' on' : '') + '" data-b="">⌫ அழிப்பான்</button>';
      var rows = (st.classes || []).map(function (c, i) {
        var n = painted(st, c), w = +c.want || 0;
        return '<div class="wantr"><span class="dot" style="background:' + col(st, c) + '"></span><b>' + esc(TM.className(c)) + '</b>' +
          '<span class="wantn">இடப்பட்டவை <b>' + n + '</b> / வாரத்துக்குத் தேவை</span>' +
          '<button class="stp" data-w="' + i + '" data-x="-1">−</button><b class="wv">' + (w || '–') + '</b><button class="stp" data-w="' + i + '" data-x="1">+</button>' +
          (w && n !== w ? '<span class="' + (n > w ? 'over' : 'under') + 't">' + (n > w ? '⚠ ' + (n - w) + ' அதிகம்' : (w - n) + ' இன்னும் இடவும்') + '</span>' : (w ? '<span class="okt">✓</span>' : '')) + '</div>';
      }).join('');
      var h = '<div class="settings"><section><h3>1. வகுப்பைத் தெரிக → 2. அதன் பாடவேளைக் கட்டங்களைத் தொடுக</h3><div class="bchips">' + chips + '</div>' +
        '<p class="small muted">வகுப்புப் பொத்தானிலுள்ள எண் = இடப்பட்டவை / வாரத்துக்குத் தேவையானவை. அதே வகுப்புள்ள கட்டத்தை மீண்டும் தொட்டால் அழியும். மாற்றங்கள் தானாகச் சேமிக்கப்படும்.</p></section>' +
        '<section class="ttwrap"><table class="ttgrid"><thead><tr><th></th>' + [1, 2, 3, 4, 5].map(function (d) { return '<th>' + TM.DAYS[d] + '</th>'; }).join('') + '</tr></thead><tbody>';
      for (var p = 1; p <= P; p++) {
        h += '<tr><th>' + p + '</th>' + [1, 2, 3, 4, 5].map(function (d) {
          if (p > ppd(st, d)) return '<td class="off" title="இந்த நாளில் பாடவேளை இல்லை"></td>';
          var c = byId(st, (st.grid[d] || [])[p - 1]);
          return '<td data-d="' + d + '" data-p="' + p + '"' + (c ? ' class="f" style="--cc:' + col(st, c) + '"' : '') + '>' + (c ? '<b>' + esc(short(c)) + '</b><span>' + esc(subj(c)) + '</span>' : '') + '</td>';
        }).join('') + '</tr>';
      }
      h += '</tbody></table></section><section><h3>வாராந்தப் பாடவேளைகள் (வகுப்புக்கு)</h3><div class="wants">' + rows + '</div>' +
        '<p class="small muted">தவணைத் திட்டமும் திகதிகளும் அட்டவணையில் இடப்பட்ட கட்டங்களைக் கொண்டே கணிக்கப்படும். தேவையை விட அதிகம் இட முயன்றால் app முதலில் கேட்கும்.</p></section>' +
        '<section><h3>நாளுக்குப் பாடவேளைகள்</h3><div class="ppdrow">' + [1, 2, 3, 4, 5].map(function (d) {
          return '<div class="ppdd"><b>' + TM.DAYS[d] + '</b><div><button class="stp" data-pd="' + d + '" data-x="-1">−</button><span>' + ppd(st, d) + '</span><button class="stp" data-pd="' + d + '" data-x="1">+</button></div></div>';
        }).join('') + '</div><div class="row"><button class="btn" data-pp="std">எல்லா நாளும் 8</button><button class="btn" data-pp="mu">முஸ்லிம் பாடசாலை (வெள்ளி 4)</button></div>' +
        '<p class="small muted">சுற்றறிக்கை 32/2026 (2027): தரம் 6 – உயர்தரம் நாளுக்கு 8 பாடவேளைகள் × 40 நிமிடம். முஸ்லிம் பாடசாலைகளில் வெள்ளி 4 பாடவேளைகள்; செவ்வாய் – வியாழன் நேரம் நீண்டால் உங்கள் பாடசாலை நேரசூசிப்படி + அழுத்துக.</p>' +
        '<div class="row"><a class="btn" href="#/today" style="text-decoration:none">📆 இன்றைய திரை →</a><button class="btn" id="clr">🧹 முழுவதும் அழி</button></div></section></div>';
      env.app.querySelector('#ttb').innerHTML = h;
      Array.prototype.forEach.call(env.app.querySelectorAll('[data-b]'), function (b) { b.onclick = function () { brush = b.dataset.b || null; draw(); }; });
      Array.prototype.forEach.call(env.app.querySelectorAll('[data-w]'), function (b) {
        b.onclick = function () { var c = st.classes[+b.dataset.w]; c.want = Math.max(1, Math.min(20, (+c.want || painted(st, c) || 0) + (+b.dataset.x))); TM.save(st); var y = window.scrollY; draw(); window.scrollTo(0, y); };
      });
      Array.prototype.forEach.call(env.app.querySelectorAll('td[data-d]'), function (td) {
        td.onclick = function () {
          var d = td.dataset.d, i = +td.dataset.p - 1, row = st.grid[d] = st.grid[d] || [];
          while (row.length <= i) row.push(null);
          var cur = row[i], y = window.scrollY;
          if (cur === brush) row[i] = null; // tap again = clear
          else {
            if (brush) {
              var c = byId(st, brush), other = byId(st, cur), n = painted(st, c), w = +c.want || 0;
              if (other && !confirm(TM.DAYS[d] + ' ' + (i + 1) + 'ம் பாடவேளையில் ஏற்கனவே ' + TM.className(other) + ' உள்ளது. ' + TM.className(c) + ' ஆல் மாற்றவா?')) return;
              if (w && n >= w) {
                if (!confirm(TM.className(c) + ' க்கு வாரம் ' + w + ' பாடவேளைகள் ஏற்கனவே இடப்பட்டுள்ளன.\n' + (n + 1) + ' ஆக அதிகரிக்கவா? (இல்லையெனில் முதலில் ஒரு கட்டத்தை அழிக்கவும்)')) return;
                c.want = n + 1;
              }
            }
            row[i] = brush;
          }
          syncTT(st); TM.save(st); draw(); window.scrollTo(0, y);
        };
      });
      function setDays(nv) { // nv = {1..5: n}; asks before boxes above the new count are cleared
        var lost = 0;
        [1, 2, 3, 4, 5].forEach(function (d) { (st.grid[d] || []).forEach(function (x, i) { if (x && i >= nv[d]) lost++; }); });
        if (lost && !confirm('குறைக்கப்பட்ட நாட்களில் ' + lost + ' கட்டங்கள் அழிக்கப்படும். தொடரவா?')) return;
        st.ppdDay = nv; st.ppd = 0; syncTT(st); TM.save(st); var y = window.scrollY; draw(); window.scrollTo(0, y);
      }
      function cur() { var o = {}; [1, 2, 3, 4, 5].forEach(function (d) { o[d] = ppd(st, d); }); return o; }
      Array.prototype.forEach.call(env.app.querySelectorAll('[data-pd]'), function (b) {
        b.onclick = function () { var o = cur(), d = b.dataset.pd; o[d] = Math.max(1, Math.min(10, o[d] + (+b.dataset.x))); setDays(o); };
      });
      Array.prototype.forEach.call(env.app.querySelectorAll('[data-pp]'), function (b) {
        b.onclick = function () { setDays(b.dataset.pp === 'mu' ? { 1: 8, 2: 8, 3: 8, 4: 8, 5: 4 } : { 1: 8, 2: 8, 3: 8, 4: 8, 5: 8 }); };
      });
      $('#clr').onclick = function () { if (confirm('முழு நேரசூசியையும் அழிக்கவா?')) { st.grid = {}; TM.save(st); draw(); } };
    }
    env.app.innerHTML = env.bar('நேரசூசி அட்டவணை', '<a class="ib" href="#/week/0">🗓 வாரம்</a>') + '<div id="ttb"></div>';
    env.wireBar(); draw();
  }
  function summary(st, c) {
    return [1, 2, 3, 4, 5].map(function (d) {
      var ps = []; ((st.grid || {})[d] || []).forEach(function (x, i) { if (x === c.id) ps.push(i + 1); });
      return ps.length ? TM.DAYS[d] + ' (' + ps.join(', ') + ')' : '';
    }).filter(Boolean).join(' · ');
  }
  /* home screen card. Teachers prepare the evening before, so:
     morning (before 13:30, today not finished) → TODAY: the next lesson, one tap to its plan; plus a line for tomorrow.
     afternoon / evening, or today all ✓, or no school today → the NEXT SCHOOL DAY: every period with ✓ plan ready / ✨ missing.
     A toggle switches between the two at any time. Below: term progress per class. */
  var homeMode = null; // null = automatic, 'today' | 'next'
  function homeCard(env, el) {
    var st = env.st;
    if (!(st.classes || []).length) { el.innerHTML = '<a class="tc-start" href="#/start"><b>👋 தொடங்குவோம்</b><span>உங்கள் வகுப்புகளை இடுக – ஒரு நிமிடம்</span></a>'; return; }
    Promise.all([loadSchemes(env), env.allLessons().catch(function () { return []; })]).then(function (r) {
      var schemes = r[0], items = r[1], cache = {}, t0 = today(), now = new Date();
      var td = dayEntries(st, schemes, t0, cache), nd = t0, ne;
      for (var k = 1; k < 21; k++) { nd = addDays(t0, k); ne = dayEntries(st, schemes, nd, cache); if (!ne.off && ne.list.length) break; }
      var tList = td.off ? [] : td.list, tLeft = tList.filter(function (e) { return !e.mark; });
      var auto = (!tList.length || !tLeft.length || now.getHours() * 60 + now.getMinutes() >= 13 * 60 + 30) ? 'next' : 'today';
      var mode = homeMode || auto;
      function planOf(e) { return e.at ? findLesson(items, e.c, e.at.l, e.at.n) : null; }
      function ready(list) { var need = list.filter(function (e) { return e.mark !== 's' && e.at; }); return { n: need.length, ok: need.filter(planOf).length }; }
      var nList = (ne && !ne.off) ? ne.list : [], nR = ready(nList);
      var isTomorrow = +nd === +addDays(t0, 1), nName = isTomorrow ? 'நாளை' : 'அடுத்த பாடசாலை நாள்';
      var h = '<div class="tc-tabs"><button type="button" class="' + (mode === 'today' ? 'on' : '') + '" data-hm="today">இன்று</button><button type="button" class="' + (mode === 'next' ? 'on' : '') + '" data-hm="next">' + nName + (nR.n && nR.ok < nR.n ? ' <i>' + (nR.n - nR.ok) + '</i>' : '') + '</button></div>';
      if (mode === 'today') {
        var done = tList.filter(function (e) { return e.mark === 'd'; }).length, next = tLeft[0];
        h += '<div class="tc-h"><b>' + esc(dayLabel(t0)) + '</b><span>' + (td.off ? '🌴 ' + esc(td.off) : tList.length + ' பாடவேளை' + (done ? ' · ✓ ' + done : '')) + '</span></div>';
        if (td.off || !tList.length) h += '<p class="small muted">இன்று பாடவேளைகள் இல்லை.</p>';
        else if (!next) h += '<p class="tc-done">🎉 இன்றைய எல்லாப் பாடவேளைகளும் முடிந்தன!</p>';
        else {
          var L = planOf(next);
          h += '<div class="tc-next" style="--cc:' + col(st, next.c) + '"><div class="tc-p">' + (next.s.p || '•') + '</div><div class="tc-b"><b>' + esc(TM.className(next.c)) + '</b>' +
            '<div class="tc-l">' + lessonText(next) + '</div></div></div><div class="tc-btns">' +
            (L ? '<a class="sb open" href="#/lp/' + encodeURIComponent(L.key) + '">📘 பாடக்குறிப்பு</a><a class="sb open ws" href="#/ws/' + encodeURIComponent(L.key) + '">📝 பயிற்சித் தாள்</a>' :
              next.at ? '<a class="sb make" href="#/today">✨ பாடக்குறிப்பு உருவாக்கு</a>' : '') +
            '<a class="sb undo" href="#/today">எல்லாம் (' + tList.length + ') →</a></div>';
        }
        if (nList.length) h += '<a class="tc-line" href="#/day/' + TM.iso(nd) + '">' + nName + ': ' + nList.length + ' பாடவேளை · தயார் ' + nR.ok + '/' + nR.n + ' →</a>';
      } else {
        h += '<div class="tc-h"><b>' + nName + ' · ' + esc(dayLabel(nd)) + '</b><span>' + (nList.length ? 'தயார் <b class="' + (nR.ok === nR.n ? 'okc' : 'warnc') + '">' + nR.ok + '/' + nR.n + '</b>' : '') + '</span></div>';
        if (!nList.length) h += '<p class="small muted">அடுத்த மூன்று வாரங்களில் பாடவேளைகள் இல்லை – <a href="#/tt">🗓 நேரசூசி</a></p>';
        else {
          h += '<div class="tc-rows">' + nList.map(function (e) {
            var L = planOf(e), tag = e.mark === 's' ? '' : !e.at ? '<span class="tc-tag">' + (e.ex ? esc(e.ex.label) : 'மீட்டல்') + '</span>' : L ? '<a class="tc-ok" href="#/lp/' + encodeURIComponent(L.key) + '">📘 ✓</a>' : '<span class="tc-miss">✨ இல்லை</span>';
            return '<div class="tc-row" style="--cc:' + col(st, e.c) + '"><span class="tc-pp">' + (e.s.p || '•') + '</span><span class="tc-rc">' + esc(short(e.c)) + ' ' + esc(subj(e.c)) + '</span><span class="tc-rl">' + (e.at ? esc(e.at.l.lvl) + ' · ' + e.at.n + '/' + e.at.of : '') + '</span>' + tag + '</div>';
          }).join('') + '</div>';
          h += '<div class="tc-btns"><a class="sb ' + (nR.ok < nR.n ? 'make' : 'open') + '" href="#/day/' + TM.iso(nd) + '">' + (nR.ok < nR.n ? '✨ இல்லாதவற்றை உருவாக்கு / திற' : (isTomorrow ? '📋 நாளைய திட்டம் →' : '📋 அந்த நாளின் திட்டம் →')) + '</a></div>';
        }
      }
      // term progress per class (taught = periods marked ✓ this term)
      var ti = termOf(st, t0);
      if (ti >= 0) {
        var rows = (st.classes || []).map(function (c, ci) {
          if (!schemes[ci]) return '';
          var A = alloc(st, schemes, ci, ti, cache), tot = A.al.slots.length, dn = A.all.filter(function (x) { return x.mark === 'd'; }).length;
          if (!tot) return '';
          var pc = Math.min(100, Math.round(dn * 100 / tot));
          return '<div class="tc-pr"><span>' + esc(short(c)) + ' ' + esc(subj(c)) + '</span><i><u style="width:' + pc + '%;background:' + col(st, c) + '"></u></i><em>' + pc + '%</em></div>';
        }).join('');
        if (rows) h += '<div class="tc-prs"><div class="small muted">' + TM.TERM_NAMES[ti] + ' – பாடத்திட்ட முன்னேற்றம்</div>' + rows + '</div>';
      }
      el.innerHTML = h;
      Array.prototype.forEach.call(el.querySelectorAll('[data-hm]'), function (b) { b.onclick = function () { homeMode = b.dataset.hm; homeCard(env, el); }; });
    }).catch(function () { el.innerHTML = ''; });
  }
  /* ---------- ✨ in the background: lessons for the next 6 school days, with the teacher's own Gemini key ---------- */
  var PF = { running: false, done: 0, total: 0, msg: '' }, PF_STOP = 'gp.auto.stop';
  function pfSay(m) { PF.msg = m; try { window.dispatchEvent(new CustomEvent('gp-auto', { detail: PF })); } catch (e) { } }
  function pfStopped() { try { return localStorage.getItem(PF_STOP) === TM.iso(today()); } catch (e) { return false; } }
  function prefill(env, o) {
    o = o || {};
    var st = env.st;
    if (PF.running || !window.GPAI || !GPAI.hasKey() || !(st.classes || []).length) return Promise.resolve(PF);
    if (window.GPNews && !GPNews.on(st, 'auto')) return Promise.resolve(PF);
    if (pfStopped() && !o.force) { pfSay('இன்றைய Gemini வரம்பு முடிந்தது – நாளை தொடரும்.'); return Promise.resolve(PF); }
    PF.running = true;
    return Promise.all([loadSchemes(env), env.allLessons().catch(function () { return []; })]).then(function (r) {
      var schemes = r[0], items = r[1], cache = {}, t0 = today(), days = [], seen = {}, miss = [], jobs = [], cur = null;
      for (var k = 0; k < 45 && days.length < (o.days || 6); k++) { var d = addDays(t0, k), de = dayEntries(st, schemes, d, cache); if (!de.off && de.list.length) days.push(de); }
      days.forEach(function (de) {
        de.list.forEach(function (e) {
          if (e.mark === 's' || e.mark === 'd' || !e.at) return;
          var key = e.ci + '|' + e.at.l.lvl + '|' + e.at.n; if (seen[key]) return; seen[key] = 1;
          if (!findLesson(items, e.c, e.at.l, e.at.n)) miss.push(e);
        });
      });
      miss.forEach(function (x) {   // same class + level, consecutive periods → one request (≤ 3 lessons)
        var dt = { n: x.at.n, date: TM.lk(x.s.date), day: TM.DAYS[x.s.date.getDay()] };
        if (cur && cur.ci === x.ci && cur.l === x.at.l && cur.ns.length < 3 && x.at.n === cur.ns[cur.ns.length - 1] + 1) { cur.ns.push(x.at.n); cur.dates.push(dt); }
        else jobs.push(cur = { c: x.c, ci: x.ci, ti: x.ti, l: x.at.l, cp: cpOf(schemes[x.ci], x.at.l), total: x.at.of, ns: [x.at.n], dates: [dt] });
      });
      jobs = jobs.slice(0, o.max || 12);
      PF.done = 0; PF.total = miss.length;
      if (!jobs.length) { pfSay(days.length ? 'அடுத்த ' + days.length + ' பாடசாலை நாட்களின் பாடக்குறிப்புகள் எல்லாம் தயார் ✓' : ''); PF.running = false; return PF; }
      return new Promise(function (res) {
        (function next(i) {
          if (i >= jobs.length || (window.GPNews && !GPNews.on(env.st, 'auto'))) { PF.running = false; pfSay('✓ ' + PF.done + ' பாடக்குறிப்புகள் தயாராயின' + (PF.done < PF.total ? ' (மீதி அடுத்த முறை)' : '')); return res(PF); }
          var j = jobs[i];
          pfSay('⏳ ' + (PF.done + 1) + '/' + PF.total + ' · ' + TM.className(j.c) + ' · ' + j.l.lvl + ' பா.வே. ' + j.ns.join(', '));
          GPPlan.quick(env, j, function () { }).then(function (d) { PF.done += (d.lessons || []).length; next(i + 1); }, function (er) {
            var m = GPAI.errText(er);
            if (/வரம்பு|quota/i.test(m)) { try { localStorage.setItem(PF_STOP, TM.iso(today())); } catch (e) { } PF.running = false; pfSay('இன்றைய Gemini வரம்பு முடிந்தது – ' + PF.done + ' தயார்; மீதி நாளை.'); return res(PF); }
            if (/key|இணைய/i.test(m)) { PF.running = false; pfSay('✗ ' + m); return res(PF); }
            next(i + 1);
          });
        })(0);
      });
    }).catch(function (e) { PF.running = false; pfSay(''); return PF; });
  }
  function prefillState() { return PF; }
  return { editor: editor, day: day, week: week, bundle: bundle, ppd: ppd, summary: summary, syncTT: syncTT, homeCard: homeCard, prefill: prefill, prefillState: prefillState };
})();
