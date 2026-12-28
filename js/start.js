/* GuruPlan – first-run setup («ஆரம்ப அமைப்பு»): one question per screen, big buttons, saved only after the teacher confirms.
   Shown after the splash until st.onboarded is true. Settings (⚙) still edits everything later. */
var GPStart = (function () {
  'use strict';
  var esc = function (s) { return GPRender.esc(s); };
  var GRADES = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13'];
  var DIVS = ['', 'A', 'B', 'C', 'D', 'E', 'F'];

  /* env = {app, st, SUBJECTS, toast, done()} */
  /* class teacher, Grades 1–5: reform classes (Grade 1 from 2026, Grade 2 from 2027) use the Ministry's model timetable and the
     reform steps (GPP); Grades 3–5 stay on the current curriculum – every subject is added at once, English left to its own teacher */
  var RELS = [['isl', 'இஸ்லாம்'], ['sai', 'சைவம்'], ['chr', 'கிறிஸ்தவம்'], ['cat', 'கத்தோலிக்கம்'], ['bud', 'பௌத்தம்']];
  var PRIM = [['தமிழ்', 8], ['கணிதம்', 7], ['சுற்றாடல் சார் செயற்பாடுகள்', 7], ['சமயம்', 3], ['இரண்டாம் மொழி (சிங்களம்)', 2], ['ஆங்கிலம்', 4, 'off']];
  var REFORM_FROM = { 1: 2026, 2: 2027, 3: 2028, 4: 2029, 5: 2030 };   // the reform reaches one more primary grade each year
  function reform(g, y) { return !!REFORM_FROM[+g] && +y >= REFORM_FROM[+g]; }
  function run(env, opt) {
    opt = opt || {};
    var TM = GPTerm, st = env.st;
    var now = new Date(), y0 = !st.onboarded && now.getMonth() >= 9 ? now.getFullYear() + 1 : (+st.year || now.getFullYear()); // Oct–Dec: plan next year
    var d = { name: st.name || '', school: st.school || '', stype: st.schoolType || '', year: y0, manual: false, cal: null, classes: JSON.parse(JSON.stringify(st.classes || [])),
      terms: JSON.parse(JSON.stringify(st.terms)), ai: (function () { try { return (JSON.parse(localStorage.getItem('gp.pick') || '{}').mode) === 'skill' ? 'skill' : 'full'; } catch (e) { return 'full'; } })() };
    var cur = null; // class being added
    d.role = st.p1 && st.p1.cls ? 'ct' : ''; d.cg = st.p1 && st.p1.grade ? +st.p1.grade : 1; d.cdiv = 'A'; d.rel = (st.p1 && st.p1.rel) || 'isl'; d.eng = 'other';
    d.prim = PRIM.map(function (x) { return { s: x[0], n: x[1], on: x[2] !== 'off' }; });
    var steps;
    function plan() {
      var prim = cur && +cur.grade <= 5;   // Grades 1–5: class teacher or subject teacher? – asked right after the grade
      steps = ['welcome', 'name', 'stype', 'grade'].concat(
        d.role === 'ct' && prim ? ['role', reform(d.cg, d.year) ? 'creform' : 'csubj'] : (prim ? ['role'] : []).concat(['div', 'subject', 'tt', 'more']),
        ['confirm']);   // year and term dates are worked out; «மாற்று» on the last screen opens them. The Gemini key is asked at the first «✨ உருவாக்கு».
    }
    plan();
    var sideK = null;   // a side screen opened from «confirm» (year / terms)
    var i = opt.from ? Math.max(0, steps.indexOf(opt.from)) : 0;
    /* answers so far are kept on this phone: leaving for the Gemini key (or a call) never starts the questions again */
    var DK = 'gp.obDraft', dk = opt.from || 'start';
    (function () {
      try {
        var o = JSON.parse(localStorage.getItem(DK) || 'null');
        if (!o || o.k !== dk || Date.now() - o.t > 3 * 864e5) return;
        d = o.d; cur = o.cur; plan(); i = Math.max(0, steps.indexOf(o.step));
      } catch (e) { }
    })();
    function keep() { try { localStorage.setItem(DK, JSON.stringify({ k: dk, t: Date.now(), step: steps[i], d: d, cur: cur })); } catch (e) { } }
    function typed() { var v = val(); if (steps[i] === 'name') { d.name = v; var q = document.getElementById('obS'); if (q) d.school = q.value.trim(); } keep(); }

    function groups(list, on) { return list.map(function (x) { return '<p class="ob-gh">' + esc(x.h) + '</p><div class="chips">' + x.items.map(function (s) { return chip(s, esc(s), on === s); }).join('') + '</div>'; }).join(''); }
    function chip(v, label, on, cls) { return '<button type="button" class="chip big' + (on ? ' on' : '') + (cls ? ' ' + cls : '') + '" data-v="' + esc(v) + '">' + label + '</button>'; }
    function frame(q, body, opts) {
      opts = opts || {};
      var n = steps.indexOf(steps[i]), pct = Math.round(n / (steps.length - 1) * 100);
      env.app.innerHTML = '<div class="ob"><div class="ob-top"><img src="img/logo.svg" alt=""><b class="wm">Guru<span>Plan</span></b><span class="ob-n">' + (steps[i] === 'confirm' ? '✓ இறுதி' : 'படி ' + (n + 1)) + '</span></div>' +
        '<div class="ob-bar"><i style="width:' + pct + '%"></i></div>' +
        '<h2 class="ob-q">' + q + '</h2>' + (opts.sub ? '<p class="ob-sub">' + opts.sub + '</p>' : '') + '<div class="ob-body">' + body + '</div>' +
        '<div class="ob-nav">' + (i > 0 ? '<button class="bigbtn back" id="obBack">← பின்</button>' : '') +
        (opts.noNext ? '' : '<button class="bigbtn copy" id="obNext"' + (opts.disabled ? ' disabled' : '') + '>' + (opts.next || 'அடுத்து →') + '</button>') + '</div></div>';
      var b = document.getElementById('obBack'); if (b) b.onclick = back;
      var nx = document.getElementById('obNext'); if (nx) nx.onclick = function () { if (!opts.check || opts.check()) next(); };
      keep(); Array.prototype.forEach.call(env.app.querySelectorAll('.ob-body input:not([type=password])'), function (x) { x.addEventListener('input', typed); });
      var inp = opts.nofocus ? null : env.app.querySelector('.ob-body input'); if (inp) { inp.focus(); inp.onkeydown = function (e) { if (e.key === 'Enter' && nx) nx.click(); }; }
    }
    function go(k) { sideK = null; i = steps.indexOf(k); show(); }
    function side(k) { sideK = k; show(); }
    function next() { if (sideK) { sideK = null; return show(); } i = Math.min(i + 1, steps.length - 1); show(); }
    function back() {
      var k = steps[i];
      if (sideK) { sideK = null; return show(); }
      if (k === 'more') return go('stype');
      if (k === 'grade' && d.classes.length) { cur = null; return go('more'); }
      i = Math.max(0, i - 1); show();
    }
    function chips(sel, fn) { Array.prototype.forEach.call(env.app.querySelectorAll(sel || '.ob-body .chip'), function (c) { c.onclick = function () { fn(c.dataset.v, c); }; }); }

    function show() {
      var k = sideK || steps[i];
      window.scrollTo(0, 0);
      if (k === 'welcome') return frame('வணக்கம்! 🙏', '<p class="ob-p">GuruPlan உங்கள் பாடக்குறிப்பு, பயிற்சித் தாள், தவணைத் திட்டம் ஆகியவற்றைத் தானாகத் தயாரிக்கும்.</p><p class="ob-p">அதற்கு முன் <b>சில கேள்விகள்</b> மட்டும் – ஒரு நிமிடம் போதும். பதில்கள் இந்தத் தொலைபேசியில் மட்டும் சேமிக்கப்படும்; பின்னர் ⚙ அமைப்புகளில் மாற்றலாம்.</p><p class="ob-p">🧭 முடிந்ததும் app ஒவ்வொரு பகுதியையும் படிப்படியாகக் காட்டும்.</p><p class="ob-gh noi18n">🌐 உங்கள் இடைமுக மொழியைத் தெரிக · Choose your app language · ඔබේ යෙදුම් භාෂාව තෝරන්න</p>' + GPI18N.picker() + '<p class="small muted noi18n">பாடக்குறிப்புகள் தமிழ்மொழிமூலம் · Lesson plans stay in Tamil medium</p>' + GPInstall.card() + '<p class="ob-p"><a href="#/backup">🔄 முன்பு GuruPlan பயன்படுத்தினீர்களா? Google Drive / backup கோப்பிலிருந்து மீள ஏற்று →</a></p>', { next: 'தொடங்குவோம் →' });
      if (k === 'name') return frame('உங்கள் பெயரும் பாடசாலையும்?', '<label class="ob-l">பெயர்<input class="ob-in" id="obV" value="' + esc(d.name) + '" placeholder="எ.கா. எஸ். ஹுஸ்னி பாரிஜ்" autocomplete="name"></label><label class="ob-l">பாடசாலை<input class="ob-in" id="obS" value="' + esc(d.school) + '" placeholder="எ.கா. கமு/அல்-ஹிலால் வித்தியாலயம்"></label>',
        { sub: 'பாடக்குறிப்பிலும் தவணைத் திட்டத்திலும் அச்சிடப்படும்.', check: function () { typed(); return need(d.name, 'உங்கள் பெயரை இடுக') && need(d.school, 'பாடசாலையின் பெயரை இடுக'); } });
      if (k === 'stype') {
        frame('உங்கள் பாடசாலை வகை?', chip('ta', '<b>தமிழ்ப் பாடசாலை</b>', d.stype === 'ta', 'col') + chip('mu', '<b>முஸ்லிம் பாடசாலை</b><small>தவணைகள் பல கட்டங்களாக</small>', d.stype === 'mu', 'col') + chip('si', '<b>சிங்களப் பாடசாலை</b>', d.stype === 'si', 'col'),
          { noNext: true, sub: 'கல்வி அமைச்சின் தவணைக் கலண்டர் இதன்படி தானாக அமையும்.' });
        return chips(null, function (v) { d.stype = v; d.cal = null; next(); });
      }
      if (k === 'year') {
        var y = new Date().getFullYear(), ys = [y, y + 1];
        frame('எந்தக் கல்வியாண்டுக்கான திட்டம்?', '<div class="chips">' + ys.map(function (x) { return chip(x, x, d.year === x); }).join('') + '</div>', { sub: 'பாடத்திட்டமும் தவணைக் கலண்டரும் இதன்படி தானாக அமையும்.' });
        return chips(null, function (v) { if (d.year !== +v) { d.cal = null; d.manual = false; } d.year = +v; next(); });
      }
      if (k === 'role') {
        var g0 = +cur.grade, rf = reform(g0, d.year);
        frame('தரம் ' + g0 + ' – நீங்கள் யார்?', chip('ct', '<b>🧒 வகுப்பாசிரியர்</b><small>' + (rf ? '🆕 புதிய சீர்திருத்தம் · ' : '') + 'எல்லாப் பாடங்களும் தானாகத் தெரிவாகும் · நேரசூசி தானாக அமையும்</small>', d.role === 'ct', 'col') +
          chip('sub', '<b>📘 பாட ஆசிரியர்</b><small>ஒரு பாடம் மட்டும் (எ.கா. ஆங்கிலம்)</small>', d.role === 'sub', 'col'), { noNext: true });
        return chips(null, function (v) { d.role = v; d.cg = g0; plan(); go(v === 'ct' ? (rf ? 'creform' : 'csubj') : 'div'); });
      }
      if (k === 'creform') {
        frame('தரம் ' + d.cg + ' – வகுப்பாசிரியர் 🆕', '<p class="ob-gh">பிரிவு</p><div class="chips grid4">' + DIVS.slice(1).map(function (x) { return chip(x, d.cg + ' ' + x, d.cdiv === x, 'dv'); }).join('') + '</div>' +
          '<p class="ob-gh">சமயம் (உங்கள் வகுப்பு)</p><div class="chips">' + RELS.map(function (x) { return chip(x[0], x[1], d.rel === x[0], 'rl'); }).join('') + '</div>' +
          '<p class="ob-gh">ஆங்கிலம் யார் கற்பிப்பது?</p><div class="chips">' + [['me', 'நானே'], ['other', 'வேறு ஆசிரியர்']].map(function (x) { return chip(x[0], x[1], d.eng === x[0], 'en'); }).join('') + '</div>' +
          '<div class="ob-note">🗓 <b>நேரசூசி தானாக:</b> கல்வி அமைச்சின் மாதிரி (ED/09/12/06/14) – 7:30–11:45, வாரம் 21 மணி 15 நிமி. எல்லாப் பாடங்களும் · நியதி மதிப்பீட்டுப் பதிவேடு · ஒரு நாள் ஒரு A4. பின்னர் அச்சிடலாம் / திருத்தலாம்.</div>',
          { nofocus: true });
        chips('.ob-body .dv', function (v, c) { d.cdiv = v; Array.prototype.forEach.call(env.app.querySelectorAll('.dv'), function (x) { x.classList.toggle('on', x === c); }); });
        chips('.ob-body .rl', function (v, c) { d.rel = v; Array.prototype.forEach.call(env.app.querySelectorAll('.rl'), function (x) { x.classList.toggle('on', x === c); }); });
        chips('.ob-body .en', function (v, c) { d.eng = v; Array.prototype.forEach.call(env.app.querySelectorAll('.en'), function (x) { x.classList.toggle('on', x === c); }); });
        return;
      }
      if (k === 'csubj') {
        frame('தரம் ' + d.cg + ' – எல்லாப் பாடங்களும்', '<p class="ob-gh">பிரிவு</p><div class="chips grid4">' + DIVS.slice(1).map(function (x) { return chip(x, d.cg + ' ' + x, d.cdiv === x, 'dv'); }).join('') + '</div>' +
          '<p class="ob-gh">பாடங்கள் · வாரத்துக்குப் பாடவேளைகள்</p><div class="psl">' + d.prim.map(function (x, n) {
            return '<div class="psr' + (x.on ? '' : ' off') + '"><button type="button" class="chip ps' + (x.on ? ' on' : '') + '" data-p="' + n + '">' + esc(x.s) + '</button>' +
              '<span class="psn"><button type="button" class="stp" data-p="' + n + '" data-x="-1">−</button><b class="ttn">' + x.n + '</b><button type="button" class="stp" data-p="' + n + '" data-x="1">+</button></span></div>';
          }).join('') + '</div><div class="ob-note">ℹ மாதிரி எண்ணிக்கை – உங்கள் பாடசாலை நேரசூசிக்கு ஏற்ப மாற்றுக. ஆங்கிலத்தை நீங்களே கற்பித்தால் அதைத் தொடுக.</div>',
          { nofocus: true, check: function () { return need(d.prim.some(function (x) { return x.on && x.n; }), 'ஒரு பாடமாவது தெரிக'); } });
        chips('.ob-body .dv', function (v, c) { d.cdiv = v; Array.prototype.forEach.call(env.app.querySelectorAll('.dv'), function (x) { x.classList.toggle('on', x === c); }); });
        chips('.ob-body .ps', function (v, c) { var x = d.prim[+c.dataset.p]; x.on = !x.on; show(); });
        Array.prototype.forEach.call(env.app.querySelectorAll('.stp'), function (b) { b.onclick = function () { var x = d.prim[+b.dataset.p]; x.n = Math.max(0, Math.min(15, x.n + (+b.dataset.x))); b.parentNode.querySelector('.ttn').textContent = x.n; }; });
        return;
      }
      if (k === 'grade') {
        cur = cur || { grade: '', div: '', subject: '', pmin: 'auto', tt: {} };
        frame(d.classes.length ? 'அடுத்த வகுப்பு – எந்தத் தரம்?' : 'நீங்கள் கற்பிக்கும் வகுப்பு – எந்தத் தரம்?', '<div class="chips grid4">' + GRADES.map(function (g) { return chip(g, 'தரம் ' + g, cur.grade === g); }).join('') + '</div>', { noNext: true, sub: 'ஒவ்வொரு வகுப்பையும் தனித்தனியாகச் சேர்ப்போம்.' });
        return chips(null, function (v) { cur.grade = v; if (+v > 5 && d.role === 'ct') d.role = ''; plan(); go(+v <= 5 ? 'role' : 'div'); });
      }
      if (k === 'div') {
        frame('தரம் ' + esc(cur.grade) + ' – எந்தப் பிரிவு?', '<div class="chips grid4">' + DIVS.map(function (x) { return chip(x, x || 'பிரிவு இல்லை', cur.div === x && (x || cur._divSet)); }).join('') + '</div>' +
          '<input class="ob-in" id="obV" value="' + (DIVS.indexOf(cur.div) < 0 ? esc(cur.div) : '') + '" placeholder="வேறு (எ.கா. அறிவியல் / 8-1)" style="margin-top:.8rem">', { check: function () { var v = val(); if (v) cur.div = v; return true; } });
        return chips(null, function (v) { cur.div = v; cur._divSet = true; next(); });
      }
      if (k === 'subject') {
        var sl = GPSubjects.forGrade(cur.grade, d.year), fl = GPSubjects.flat(cur.grade, d.year);
        if (cur.subject && fl.indexOf(cur.subject) < 0 && !cur._own) cur.subject = '';
        frame('தரம் ' + esc(cur.grade) + (cur.div ? ' ' + esc(cur.div) : '') + ' – எந்தப் பாடம்?', groups(sl, cur.subject) +
          '<input class="ob-in" id="obV" value="' + (cur.subject && fl.indexOf(cur.subject) < 0 ? esc(cur.subject) : '') + '" placeholder="பட்டியலில் இல்லையெனின் இங்கே எழுதுக" style="margin-top:.8rem">',
          { sub: TM.isReform(cur.grade, d.year) ? 'தரம் ' + esc(cur.grade) + ' – ' + d.year + ' இல் புதிய கலைத்திட்டம்: module / credit அடிப்படை; பாடவேளை 40 நிமிடம் (சுற்றறிக்கை 32/2026). பட்டியலில் இல்லையெனின் கீழே எழுதுக.' : '',
            check: function () { var v = val(); if (v) { cur.subject = v; cur._own = true; } return need(cur.subject, 'பாடத்தைத் தெரிக'); } });
        return chips(null, function (v) { cur.subject = v; next(); });
      }
      if (k === 'tt') {
        var pm = TM.classPmin(cur, d.year), body = '<div class="ttg">' + [1, 2, 3, 4, 5].map(function (dd) {
          var n = +cur.tt[dd] || 0;
          return '<div class="ttr"><b>' + TM.DAYS[dd] + '</b><button class="stp" data-d="' + dd + '" data-x="-1">−</button><span class="ttn">' + n + '</span><button class="stp" data-d="' + dd + '" data-x="1">+</button></div>';
        }).join('') + '</div><p class="ob-p" id="obPw">வாரம் <b>' + TM.perWeek(cur) + '</b> பாடவேளைகள் · ஒவ்வொன்றும் ' + pm + ' நிமிடம்</p>' +
          (GPSubjects.perWeek(cur.grade, d.year, cur.subject) ? '<p class="small muted">சுற்றறிக்கை 32/2026 படி இப் பாடத்துக்கு வாரம் <b>' + GPSubjects.perWeek(cur.grade, d.year, cur.subject) + '</b> பாடவேளைகள்.</p>' : '');
        frame(esc(TM.className(cur)) + ' – நேரசூசியில் எந்த நாட்களில் எத்தனை பாடவேளை?', body, { sub: 'இதைக் கொண்டே பாடக்குறிப்பு, தவணைத் திட்டத் திகதிகள் தானாகக் கணிக்கப்படும்.', check: function () { return need(TM.perWeek(cur) > 0 ? 'ok' : '', 'குறைந்தது ஒரு நாளில் பாடவேளையை இடுக'); } });
        Array.prototype.forEach.call(env.app.querySelectorAll('.stp'), function (b) {
          b.onclick = function () { var dd = b.dataset.d; cur.tt[dd] = Math.max(0, Math.min(8, (+cur.tt[dd] || 0) + (+b.dataset.x))); b.parentNode.querySelector('.ttn').textContent = cur.tt[dd]; document.getElementById('obPw').innerHTML = 'வாரம் <b>' + TM.perWeek(cur) + '</b> பாடவேளைகள் · ஒவ்வொன்றும் ' + pm + ' நிமிடம்'; };
        });
        return;
      }
      if (k === 'more') {
        if (cur && cur.grade && cur.subject) { delete cur._divSet; delete cur._own; d.classes.push(cur); cur = null; }
        frame('வகுப்புகள் ✓', '<div class="ob-list">' + d.classes.map(function (c, n) { return '<div class="ob-li"><span>📘 ' + esc(TM.className(c)) + ' · வாரம் ' + TM.perWeek(c) + '</span><button class="del" data-del="' + n + '">✕</button></div>'; }).join('') + '</div>' +
          '<button class="bigbtn add" id="obAdd">➕ இன்னொரு வகுப்பு / பாடம்</button>', { sub: 'வேறு வகுப்புகளிலும் கற்பிக்கிறீர்களா?', disabled: !d.classes.length });
        document.getElementById('obAdd').onclick = function () { go('grade'); };
        Array.prototype.forEach.call(env.app.querySelectorAll('[data-del]'), function (b) { b.onclick = function () { d.classes.splice(+b.dataset.del, 1); if (!d.classes.length) go('grade'); else show(); }; });
        return;
      }
      if (k === 'terms') {
        var ctype = d.stype === 'mu' ? 'mu' : 'st';
        if (d.cal === null && !d.manual) {
          frame(d.year + ' தவணைகள்', '<p class="ob-p">அரசாங்கக் கலண்டரைத் தேடுகிறது…</p>', { noNext: true });
          env.getJSON('data/calendar/' + d.year + '.json').then(function (c) { d.cal = c; show(); }, function () { d.cal = false; show(); });
          return;
        }
        if (d.cal && d.cal.types && d.cal.types[ctype] && !d.manual) {
          var tmp = { terms: [] }; TM.applyCalendar(tmp, d.cal, ctype);
          frame(d.year + ' தவணைகள் – தானாக ✓', '<div class="ob-list">' + tmp.terms.map(function (t, n) { return '<div class="ob-li"><span><b>' + TM.TERM_NAMES[n] + '</b><br><small>' + TM.termText(t) + '</small></span></div>'; }).join('') + '</div>' +
            '<p class="ob-p small">+ ' + d.cal.holidays.length + ' அரச / போயா விடுமுறைகள் தானாகக் கழிக்கப்படும்.<br><small class="muted">' + esc(d.cal.source) + '</small></p>' +
            '<button class="bigbtn skip" id="obMan" style="width:100%">✎ எங்கள் பாடசாலைத் திகதிகள் வேறு – கையால் இடுக</button>',
            { sub: esc(d.cal.types[ctype].name) + ' – கல்வி அமைச்சின் சுற்றறிக்கைப்படி.', next: '✓ சரி, அடுத்து →' });
          document.getElementById('obMan').onclick = function () { d.manual = true; d.terms = tmp.terms.map(function (t) { return { start: t.start, end: t.end }; }); show(); };
          return;
        }
        frame(d.year + ' தவணைத் திகதிகள்', [0, 1, 2].map(function (t) {
          var x = d.terms[t] || (d.terms[t] = {});
          return '<div class="ob-term"><b>' + TM.TERM_NAMES[t] + '</b><label>ஆரம்பம்<input type="date" data-t="' + t + '" data-k="start" value="' + esc(x.start || '') + '"></label><label>முடிவு<input type="date" data-t="' + t + '" data-k="end" value="' + esc(x.end || '') + '"></label></div>';
        }).join(''), { sub: (d.cal === false ? d.year + ' அரசாங்கக் கலண்டர் இன்னும் app இல் இல்லை. ' : '') + 'தெரியாவிட்டால் «பின்னர் இடுகிறேன்» – ⚙ அமைப்புகளில் இடலாம்.', next: 'அடுத்து →' });
        Array.prototype.forEach.call(env.app.querySelectorAll('[data-t]'), function (el) { el.onchange = function () { d.terms[+el.dataset.t][el.dataset.k] = el.value; }; });
        var nav = env.app.querySelector('.ob-nav'), sk = document.createElement('button'); sk.className = 'bigbtn skip'; sk.textContent = 'பின்னர் இடுகிறேன்'; sk.onclick = next; nav.insertBefore(sk, nav.lastChild);
        return;
      }
      if (k === 'confirm') {
        if (d.cal === null && !d.manual) {   // the Ministry's term calendar for this year
          frame('ஒரு வினாடி…', '<p class="ob-p">அரசாங்கக் கலண்டரைத் தேடுகிறது…</p>', { noNext: true });
          env.getJSON('data/calendar/' + d.year + '.json').then(function (c) { d.cal = c; show(); }, function () { d.cal = false; show(); });
          return;
        }
        frame('சரிபார்த்து உறுதிப்படுத்துக', '<table class="ob-sum">' +
          '<tr><td>பெயர்</td><td>' + esc(d.name) + '</td></tr><tr><td>பாடசாலை</td><td>' + esc(d.school) + ' <small>(' + ({ ta: 'தமிழ்', mu: 'முஸ்லிம்', si: 'சிங்களம்' }[d.stype] || '') + ')</small></td></tr><tr><td>ஆண்டு</td><td>' + d.year + ' <button type="button" class="obch" data-side="year">மாற்று</button></td></tr>' +
          (d.role === 'ct' && reform(d.cg, d.year) ? '<tr><td>வகுப்பாசிரியர்</td><td>🧒 தரம் ' + d.cg + ' ' + esc(d.cdiv) + ' 🆕 <small>(எல்லாப் பாடங்களும் · அமைச்சின் மாதிரி நேரசூசி · ஆங்கிலம்: ' + (d.eng === 'me' ? 'நானே' : 'வேறு ஆசிரியர்') + ')</small></td></tr>' : '') +
          (d.role === 'ct' && !reform(d.cg, d.year) ? '<tr><td>வகுப்பாசிரியர்</td><td>🧒 தரம் ' + d.cg + ' ' + esc(d.cdiv) + ' <small>(' + ctClasses().map(function (c) { return esc(c.subject) + ' ' + [1, 2, 3, 4, 5].reduce(function (a, x) { return a + (+c.tt[x] || 0); }, 0); }).join(' · ') + ' பா.வே./வாரம்)</small></td></tr>' : '') +
          (d.role === 'ct' ? '' : '<tr><td>வகுப்புகள்</td><td>' + d.classes.map(function (c) { return esc(TM.className(c)) + ' <small>(' + [1, 2, 3, 4, 5].filter(function (x) { return +c.tt[x]; }).map(function (x) { return TM.DAYS[x] + (c.tt[x] > 1 ? ' ×' + c.tt[x] : ''); }).join(', ') + ' · ' + TM.classPmin(c, d.year) + ' நிமி)</small>'; }).join('<br>') + '</td></tr>') +
          '<tr><td>தவணைகள்</td><td>' + (function () { var tm = finalTerms(); return [0, 1, 2].map(function (t) { var x = tm.terms[t] || {}; return (t + 1) + ': ' + (x.start ? TM.termText(x) : '<i>பின்னர்</i>'); }).join('<br>') + (tm.calHolidays ? '<br><small>+ ' + tm.calHolidays.length + ' அரச விடுமுறைகள்</small>' : ''); })() + '<br><button type="button" class="obch" data-side="terms">மாற்று</button></td></tr>' +
          '</table>', { next: '✓ சரி, தொடங்குவோம்', sub: 'எல்லாம் சரியா? பின்னரும் ⚙ அமைப்புகளில் மாற்றலாம்.' });
        document.getElementById('obNext').onclick = save;
        Array.prototype.forEach.call(env.app.querySelectorAll('[data-side]'), function (b) { b.onclick = function () { side(b.dataset.side); }; });
        return;
      }
    }
    function finalTerms() {
      var o = { terms: JSON.parse(JSON.stringify(d.terms)) };
      if (d.cal && !d.manual) TM.applyCalendar(o, d.cal, d.stype === 'mu' ? 'mu' : 'st');
      return o;
    }
    function val() { var e = document.getElementById('obV'); return e ? e.value.trim() : ''; }
    function need(v, msg) { if (v) return true; env.toast(msg || 'தயவுசெய்து நிரப்புக'); return false; }
    function ctClasses() {   // Grades 3–5: one class per subject, the week's periods spread Mon–Fri
      var g = ('0' + d.cg).slice(-2);
      return d.prim.filter(function (x) { return x.on && x.n; }).map(function (x) {
        var tt = {}, b = Math.floor(x.n / 5), r = x.n % 5;
        for (var dd = 1; dd <= 5; dd++) tt[dd] = b + (dd <= r ? 1 : 0);
        return { grade: g, div: d.cdiv, subject: x.s, pmin: 'auto', tt: tt, ct: true };
      });
    }
    function save() {
      var tm = finalTerms();
      if (d.role === 'ct' && reform(d.cg, d.year)) {
        st.p1 = st.p1 || {}; st.p1.grade = d.cg; st.p1.cls = d.cg + ' ' + d.cdiv; st.p1.rel = d.rel; st.p1.eng = d.eng === 'me';
        d.classes = d.classes.filter(function (c) { return !c.ct; });
      } else if (d.role === 'ct') {
        d.classes = d.classes.filter(function (c) { return !c.ct; }).concat(ctClasses());
        if (st.p1) delete st.p1.cls;
      }
      st.name = d.name; st.school = d.school; st.schoolType = d.stype; st.year = d.year; st.classes = d.classes; st.terms = tm.terms; st.onboarded = true;
      if (tm.calHolidays) { st.calHolidays = tm.calHolidays; st.calYear = tm.calYear; st.calSource = tm.calSource; } else { delete st.calHolidays; }
      TM.save(st); try { localStorage.removeItem(DK); } catch (e) { }
      try { var p = JSON.parse(localStorage.getItem('gp.pick') || '{}'); p.mode = 'full'; var c = d.classes[0]; if (c) { p.grade = c.grade; p.subject = c.subject; p.cls = 0; p.lvl = ''; } localStorage.setItem('gp.pick', JSON.stringify(p)); } catch (e) { }
      env.toast('சேமிக்கப்பட்டது ✓ – GuruPlan க்கு வரவேற்கிறோம்!');
      env.done();
    }
    show();
  }
  return { run: run };
})();
