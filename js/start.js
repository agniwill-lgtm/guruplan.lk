/* GuruPlan – first-run setup («ஆரம்ப அமைப்பு»): one question per screen, big buttons, saved only after the teacher confirms.
   Shown after the splash until st.onboarded is true. Settings (⚙) still edits everything later. */
var GPStart = (function () {
  'use strict';
  var esc = function (s) { return GPRender.esc(s); };
  var GRADES = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13'];
  var DIVS = ['', 'A', 'B', 'C', 'D', 'E', 'F'];

  /* env = {app, st, SUBJECTS, toast, done()} */
  function run(env) {
    var TM = GPTerm, st = env.st;
    var now = new Date(), y0 = !st.onboarded && now.getMonth() >= 9 ? now.getFullYear() + 1 : (+st.year || now.getFullYear()); // Oct–Dec: plan next year
    var d = { name: st.name || '', school: st.school || '', stype: st.schoolType || '', year: y0, manual: false, cal: null, classes: JSON.parse(JSON.stringify(st.classes || [])),
      terms: JSON.parse(JSON.stringify(st.terms)), ai: (function () { try { return (JSON.parse(localStorage.getItem('gp.pick') || '{}').mode) === 'skill' ? 'skill' : 'full'; } catch (e) { return 'full'; } })() };
    var cur = null; // class being added
    var steps = ['welcome', 'name', 'school', 'stype', 'year', 'grade', 'div', 'subject', 'tt', 'more', 'terms', 'connect', 'confirm'];
    var i = 0;

    function groups(list, on) { return list.map(function (x) { return '<p class="ob-gh">' + esc(x.h) + '</p><div class="chips">' + x.items.map(function (s) { return chip(s, esc(s), on === s); }).join('') + '</div>'; }).join(''); }
    function chip(v, label, on, cls) { return '<button type="button" class="chip big' + (on ? ' on' : '') + (cls ? ' ' + cls : '') + '" data-v="' + esc(v) + '">' + label + '</button>'; }
    function frame(q, body, opts) {
      opts = opts || {};
      var n = steps.indexOf(steps[i]), pct = Math.round(n / (steps.length - 1) * 100);
      env.app.innerHTML = '<div class="ob"><div class="ob-top"><img src="img/logo.svg" alt=""><b class="wm">Guru<span>Plan</span></b><span class="ob-n">' + (n + 1) + ' / ' + steps.length + '</span></div>' +
        '<div class="ob-bar"><i style="width:' + pct + '%"></i></div>' +
        '<h2 class="ob-q">' + q + '</h2>' + (opts.sub ? '<p class="ob-sub">' + opts.sub + '</p>' : '') + '<div class="ob-body">' + body + '</div>' +
        '<div class="ob-nav">' + (i > 0 ? '<button class="bigbtn back" id="obBack">← பின்</button>' : '') +
        (opts.noNext ? '' : '<button class="bigbtn copy" id="obNext"' + (opts.disabled ? ' disabled' : '') + '>' + (opts.next || 'அடுத்து →') + '</button>') + '</div></div>';
      var b = document.getElementById('obBack'); if (b) b.onclick = back;
      var nx = document.getElementById('obNext'); if (nx) nx.onclick = function () { if (!opts.check || opts.check()) next(); };
      var inp = opts.nofocus ? null : env.app.querySelector('.ob-body input'); if (inp) { inp.focus(); inp.onkeydown = function (e) { if (e.key === 'Enter' && nx) nx.click(); }; }
    }
    function go(k) { i = steps.indexOf(k); show(); }
    function next() { i = Math.min(i + 1, steps.length - 1); show(); }
    function back() {
      var k = steps[i];
      if (k === 'more') return go('year');
      if (k === 'grade' && d.classes.length) { cur = null; return go('more'); }
      i = Math.max(0, i - 1); show();
    }
    function chips(sel, fn) { Array.prototype.forEach.call(env.app.querySelectorAll(sel || '.ob-body .chip'), function (c) { c.onclick = function () { fn(c.dataset.v, c); }; }); }

    function show() {
      var k = steps[i];
      window.scrollTo(0, 0);
      if (k === 'welcome') return frame('வணக்கம்! 🙏', '<p class="ob-p">GuruPlan உங்கள் பாடக்குறிப்பு, பயிற்சித் தாள், தவணைத் திட்டம் ஆகியவற்றைத் தானாகத் தயாரிக்கும்.</p><p class="ob-p">அதற்கு முன் <b>சில கேள்விகள்</b> மட்டும் – ஒரு நிமிடம் போதும். பதில்கள் இந்தத் தொலைபேசியில் மட்டும் சேமிக்கப்படும்; பின்னர் ⚙ அமைப்புகளில் மாற்றலாம்.</p><p class="ob-p">🧭 முடிந்ததும் app ஒவ்வொரு பகுதியையும் படிப்படியாகக் காட்டும்.</p><p class="ob-gh noi18n">🌐 உங்கள் இடைமுக மொழியைத் தெரிக · Choose your app language · ඔබේ යෙදුම් භාෂාව තෝරන්න</p>' + GPI18N.picker() + '<a class="ob-p1" href="#/p1/setup"><b>🧒 தரம் 1 வகுப்பாசிரியரா?</b><span>புதிய சீர்திருத்தம் – இங்கே தொடங்குக →</span></a><p class="small muted noi18n">பாடக்குறிப்புகள் தமிழ்மொழிமூலம் · Lesson plans stay in Tamil medium</p>' + GPInstall.card() + '<p class="ob-p"><a href="#/backup">🔄 முன்பு GuruPlan பயன்படுத்தினீர்களா? Google Drive / backup கோப்பிலிருந்து மீள ஏற்று →</a></p>', { next: 'தொடங்குவோம் →' });
      if (k === 'name') return frame('உங்கள் பெயர் என்ன?', '<input class="ob-in" id="obV" value="' + esc(d.name) + '" placeholder="எ.கா. எஸ். ஹுஸ்னி பாரிஜ்" autocomplete="name">', { sub: 'பாடக்குறிப்பிலும் தவணைத் திட்டத்திலும் அச்சிடப்படும்.', check: function () { d.name = val(); return need(d.name); } });
      if (k === 'school') return frame('உங்கள் பாடசாலை?', '<input class="ob-in" id="obV" value="' + esc(d.school) + '" placeholder="எ.கா. கமு/அல்-ஹிலால் வித்தியாலயம்">', { check: function () { d.school = val(); return need(d.school); } });
      if (k === 'stype') {
        frame('உங்கள் பாடசாலை வகை?', chip('ta', '<b>தமிழ்ப் பாடசாலை</b>', d.stype === 'ta', 'col') + chip('mu', '<b>முஸ்லிம் பாடசாலை</b><small>தவணைகள் பல கட்டங்களாக</small>', d.stype === 'mu', 'col') + chip('si', '<b>சிங்களப் பாடசாலை</b>', d.stype === 'si', 'col'),
          { noNext: true, sub: 'கல்வி அமைச்சின் தவணைக் கலண்டர் இதன்படி தானாக அமையும்.' });
        return chips(null, function (v) { d.stype = v; d.cal = null; next(); });
      }
      if (k === 'year') {
        var y = new Date().getFullYear(), ys = [y, y + 1];
        frame('எந்தக் கல்வியாண்டுக்கான திட்டம்?', '<div class="chips">' + ys.map(function (x) { return chip(x, x, d.year === x); }).join('') + '</div>', { sub: 'பாடத்திட்டமும் தவணைக் கலண்டரும் இதன்படி தானாக அமையும்.' });
        return chips(null, function (v) { if (d.year !== +v) d.cal = null; d.year = +v; show(); });
      }
      if (k === 'grade') {
        cur = cur || { grade: '', div: '', subject: '', pmin: 'auto', tt: {} };
        frame(d.classes.length ? 'அடுத்த வகுப்பு – எந்தத் தரம்?' : 'நீங்கள் கற்பிக்கும் வகுப்பு – எந்தத் தரம்?', '<div class="chips grid4">' + GRADES.map(function (g) { return chip(g, 'தரம் ' + g, cur.grade === g); }).join('') + '</div>', { noNext: true, sub: 'ஒவ்வொரு வகுப்பையும் தனித்தனியாகச் சேர்ப்போம்.' });
        return chips(null, function (v) { cur.grade = v; next(); });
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
      if (k === 'ai') {
        frame('Gemini இல் GuruPlan Skill உங்களிடம் உள்ளதா?', chip('full', '<b>இல்லை / தெரியாது</b><small>பரிந்துரை · எந்த Gmail, Gemini, ChatGPT இலும் வேலை செய்யும்</small>', d.ai !== 'skill', 'col') +
          chip('skill', '<b>ஆம், உண்டு</b><small>சிறிய prompt</small>', d.ai === 'skill', 'col'), { noNext: true, sub: 'புதிய பாடக்குறிப்பு தயாரிக்க AI க்கு அனுப்பும் முறை. பின்னர் மாற்றலாம்.' });
        return chips(null, function (v) { d.ai = v; next(); });
      }
      if (k === 'connect') {
        var on = GPAI.hasKey();
        frame('🔌 இணைப்புகள் – ஒருமுறை மட்டும்',
          '<div class="ob-con"><h3>✨ AI (Gemini) – புதிய பாடக்குறிப்பு உருவாக்க ' + (on ? '<span class="keyok">✓ இணைக்கப்பட்டது</span>' : '') + '</h3>' + GPAI.keyCard('ob') + '</div>' +
          '<div class="ob-con"><h3>☁ Google Drive – தானியங்கு backup</h3><p class="small muted">' + (GPDrive.configured() ? 'உள்ளே சென்றபின் ⚙ → 🔌 இணைப்புகள் இல் ஒரே தொடுகையில் இணைக்கலாம்.' : 'விரைவில் – தயாரானதும் ⚙ → 🔌 இணைப்புகள் இல் தோன்றும்.') + '</p></div>' +
          '<p class="small muted">நூலகத்திலுள்ள பாடக்குறிப்புகளுக்கு இணைப்பு எதுவும் தேவையில்லை. இப்போது வேண்டாமெனின் «பின்னர்».</p>',
          { nofocus: true, sub: 'இலவசம் · கடன் அட்டை தேவையில்லை · 2 நிமிடம்', next: on ? 'அடுத்து →' : 'பின்னர் →' });
        GPAI.wireKeyCard('ob', function () { show(); });
        return;
      }
      if (k === 'confirm') {
        frame('சரிபார்த்து உறுதிப்படுத்துக', '<table class="ob-sum">' +
          '<tr><td>பெயர்</td><td>' + esc(d.name) + '</td></tr><tr><td>பாடசாலை</td><td>' + esc(d.school) + ' <small>(' + ({ ta: 'தமிழ்', mu: 'முஸ்லிம்', si: 'சிங்களம்' }[d.stype] || '') + ')</small></td></tr><tr><td>ஆண்டு</td><td>' + d.year + '</td></tr>' +
          '<tr><td>வகுப்புகள்</td><td>' + d.classes.map(function (c) { return esc(TM.className(c)) + ' <small>(' + [1, 2, 3, 4, 5].filter(function (x) { return +c.tt[x]; }).map(function (x) { return TM.DAYS[x] + (c.tt[x] > 1 ? ' ×' + c.tt[x] : ''); }).join(', ') + ' · ' + TM.classPmin(c, d.year) + ' நிமி)</small>'; }).join('<br>') + '</td></tr>' +
          '<tr><td>AI</td><td>' + (GPAI.hasKey() ? '✓ இணைக்கப்பட்டது' : '<i>பின்னர் (⚙ → 🔌 இணைப்புகள்)</i>') + '</td></tr>' +
          '<tr><td>தவணைகள்</td><td>' + (function () { var tm = finalTerms(); return [0, 1, 2].map(function (t) { var x = tm.terms[t] || {}; return (t + 1) + ': ' + (x.start ? TM.termText(x) : '<i>பின்னர்</i>'); }).join('<br>') + (tm.calHolidays ? '<br><small>+ ' + tm.calHolidays.length + ' அரச விடுமுறைகள்</small>' : ''); })() + '</td></tr>' +
          '</table>', { next: '✓ சேமித்து உள்ளே செல்', sub: 'மாற்ற வேண்டுமெனின் «← பின்».' });
        document.getElementById('obNext').onclick = save;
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
    function save() {
      var tm = finalTerms();
      st.name = d.name; st.school = d.school; st.schoolType = d.stype; st.year = d.year; st.classes = d.classes; st.terms = tm.terms; st.onboarded = true;
      if (tm.calHolidays) { st.calHolidays = tm.calHolidays; st.calYear = tm.calYear; st.calSource = tm.calSource; } else { delete st.calHolidays; }
      TM.save(st);
      try { var p = JSON.parse(localStorage.getItem('gp.pick') || '{}'); p.mode = 'full'; var c = d.classes[0]; if (c) { p.grade = c.grade; p.subject = c.subject; p.cls = 0; p.lvl = ''; } localStorage.setItem('gp.pick', JSON.stringify(p)); } catch (e) { }
      env.toast('சேமிக்கப்பட்டது ✓ – GuruPlan க்கு வரவேற்கிறோம்!');
      env.done();
    }
    show();
  }
  return { run: run };
})();
