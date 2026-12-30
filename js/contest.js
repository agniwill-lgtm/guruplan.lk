/* GuruPlan – 🏆 போட்டி (#/potti)
   #/potti               the student's page: today's challenge, streak, class code          (teacher: own class competitions)
   #/potti/play          today's 10 questions, the same for the whole grade in Sri Lanka (data/daily/gNN.json)
   #/potti/board/<g>/<w> leaderboard: w = d | w | m
   #/potti/new[/<paper>] a teacher makes a class competition        #/potti/<CODE> play it / see the class list
   The phone never sends a score: tools/potti_endpoint.gs (GPConfig.contestUrl) marks the answers. While that address is empty the daily
   challenge works on this phone alone. No names: a device number (gp.pid) and a name the app gives; in class a சுட்டெண். */
var GPContest = (function () {
  'use strict';
  var env = null, tick = 0, esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function pid() { var p = ls('gp.pid'); if (!/^[a-z0-9]{32}$/.test(p || '')) { var a = new Uint8Array(16); crypto.getRandomValues(a); p = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); ls('gp.pid', p); } return p; }
  function on() { return !!(window.GPConfig && GPConfig.contestUrl); }
  function api(a, b) {
    if (!on()) return Promise.reject(new Error('off')); var c = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (c) c.abort(); }, 30000);
    return fetch(GPConfig.contestUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ a: a, pid: pid() }, b)), signal: c ? c.signal : undefined }).then(function (r) { return r.json(); }).then(function (j) { clearTimeout(t); if (j.ok) return j; var e = new Error(j.e || 'x'); e.d = j; throw e; }, function (e) { clearTimeout(t); throw new Error('net'); });
  }
  var ERR = { off: 'இந்தப் பகுதி விரைவில் திறக்கும்.', net: 'இணைய இணைப்பு இல்லை. சற்றுப் பின் முயலுங்கள்.', done: 'இதில் ஏற்கனவே பங்குபற்றியாயிற்று.', over: 'இந்தப் போட்டி முடிந்துவிட்டது.', code: 'இந்தக் குறியீடு சரியில்லை. ஆசிரியரிடம் மீண்டும் கேளுங்கள்.', moves: 'இந்த ஆட்டத்தைச் சரிபார்க்க முடியவில்லை.', late: 'நேரம் கடந்துவிட்டது.', noday: 'இன்றைய வினாக்கள் இன்னும் தயாராகவில்லை.', number: 'சுட்டெண் 1 முதல் 99 வரை இருக்க வேண்டும்.', ticket: 'இந்த முயற்சி செல்லாது. மீண்டும் தொடங்குங்கள்.' };
  function why(e) { return ERR[e.message] || 'இப்போது முடியவில்லை. சற்றுப் பின் முயலுங்கள்.'; }
  function today() { return new Date(Date.now() + 198e5).toISOString().slice(0, 10); }   // Colombo, UTC+5:30
  function log() { return ls('gp.potti') || {}; }
  function streak() { var L = log(), n = 0, t = Date.now() + 198e5, d = function (i) { return new Date(t - i * 864e5).toISOString().slice(0, 10); }, i = L[d(0)] ? 0 : 1; while (L[d(i)]) { n++; i++; } return n; }
  function time(s) { s = Math.round(s); return s < 60 ? s + ' வி' : Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function page(t, x) { clearInterval(tick); env.app.innerHTML = env.bar(t, x || '') + '<div class="settings pt" id="pt"></div>'; env.wireBar(); return document.getElementById('pt'); }
  function file(g) { return 'data/daily/g' + ('0' + g).slice(-2) + '.json'; }

  /* ---------- today's challenge on the student's home ---------- */
  function card(e, el, g) {
    env = e; var t = log()[today()], n = streak(), done = t && t.g === g; if (g < 3 || g > 11) { el.innerHTML = ''; return; }
    el.innerHTML = '<a class="ptc' + (done ? ' dn' : '') + '" href="#/potti' + (done ? '/board/' + g + '/d' : '/play') + '">' + GPUI.ic('cup') + '<span><b>இன்றைய சவால்</b><small>' + (done ? 'இன்று ' + t.c + ' / 10. தரவரிசையைப் பார்க்க' : 'தரம் ' + g + ' · 10 வினா · ஒரே ஒரு முயற்சி') + '</small></span>' + (n ? '<em title="தொடர்ந்து வந்த நாட்கள்">' + GPUI.ic('fire') + n + '</em>' : GPUI.ic('go')) + '</a>';
  }
  function home() {
    if (!GPUI.isStudent()) return teacher(); var g = GPUI.grade(), el = page('போட்டி'), L = log(), n = streak(), k = Object.keys(L), B = [[3, '3 நாள்'], [7, 'ஒரு வாரம்'], [30, 'ஒரு மாதம்']], mx = Math.max(n, (ls('gp.smax') || 0)); ls('gp.smax', mx);
    if (!g) { location.replace('#/'); return; }
    el.innerHTML = '<div id="ptC"></div><h2 class="sech">வகுப்புப் போட்டி</h2><form class="ptj"><input id="ptK" maxlength="6" autocapitalize="characters" autocomplete="off" placeholder="ஆசிரியர் தந்த குறியீடு" aria-label="குறியீடு"><button class="bigbtn gem">சேர்</button></form>' +
      '<h2 class="sech">என் பயணம்</h2><div class="ptn"><div><b>' + n + '</b><small>தொடர் நாட்கள்</small></div><div><b>' + k.length + '</b><small>விளையாடிய நாட்கள்</small></div><div><b>' + k.reduce(function (t, d) { return t + L[d].c * 10; }, 0) + '</b><small>மொத்தப் புள்ளி</small></div></div><div class="ptb">' + B.map(function (b) { return '<span class="' + (mx >= b[0] ? 'got' : '') + '">' + GPUI.ic('star') + b[1] + '</span>'; }).join('') + '</div>' +
      '<h2 class="sech">தரம் ' + g + ' – இலங்கைத் தரவரிசை</h2><div id="ptL"></div><h2 class="sech">விதிகள்</h2><ul class="ptr"><li>ஒரு நாளைக்கு ஒரே ஒரு முயற்சி. தரத்தில் எல்லோருக்கும் ஒரே வினாக்கள்.</li><li>ஒரு சரியான விடைக்கு 10 புள்ளி. புள்ளி சமமானால் விரைவாக முடித்தவர் முன்னே.</li><li>உங்கள் உண்மைப் பெயர் தேவையில்லை; app ஒரு போட்டிப் பெயர் தரும்.</li></ul>';
    card(env, document.getElementById('ptC'), g); list(document.getElementById('ptL'), g, 'd', 5); join(el);
  }
  function join(el) { el.querySelector('.ptj').onsubmit = function (e) { e.preventDefault(); var c = document.getElementById('ptK').value.trim().toUpperCase(); if (!/^[A-Z2-9]{6}$/.test(c)) return env.toast('குறியீடு 6 எழுத்துகள் கொண்டது.'); location.hash = '#/potti/' + c; }; }

  /* ---------- the leaderboard ---------- */
  function list(el, g, w, max, game) {   // game = [id, level]: the board of a puzzle game instead of a grade's

    el.innerHTML = '<p class="muted">தரவரிசை வருகிறது…</p>';
    return api(game ? 'gboard' : 'board', game ? { g: game[0], l: game[1], w: w } : { g: g, w: w }).then(function (b) {
      if (!document.body.contains(el)) return; var top = max ? b.top.slice(0, max) : b.top;
      el.innerHTML = (top.length ? '<ol class="lb">' + top.map(function (x, i) { return '<li class="' + (i < 3 ? 'm' + (i + 1) : '') + (x.me ? ' me' : '') + '" style="--i:' + i + '"><i>' + (i + 1) + '</i><b>' + esc(x.n) + (x.me ? ' (நீங்கள்)' : '') + '</b><span>' + x.p + '</span><small>' + time(x.s) + '</small></li>'; }).join('') + '</ol>' : '<p class="ptq">இன்னும் யாரும் விளையாடவில்லை. முதல் இடம் காத்திருக்கிறது!</p>') +
        (b.me > top.length ? '<p class="lbm">உங்கள் இடம் <b>' + b.me + '</b> / ' + b.total + ' · ' + b.my.p + ' புள்ளி</p>' : '') + (max && !game ? '<a class="btn" href="#/potti/board/' + g + '/w">முழுத் தரவரிசை</a>' : b.total ? '<p class="small muted">பங்குபற்றியோர் ' + b.total + '</p>' : '');
    }, function (e) { if (document.body.contains(el)) el.innerHTML = '<p class="ptq">' + (e.message === 'off' ? 'இலங்கைத் தரவரிசை விரைவில் திறக்கும். அதுவரை தினமும் விளையாடி உங்கள் தொடர் நாட்களைக் கூட்டுங்கள்.' : why(e)) + '</p>'; });
  }
  function board(g, w) {
    g = Math.max(3, Math.min(11, +g || GPUI.grade() || 8)); w = /^[dwm]$/.test(w || '') ? w : 'd'; var el = page('தரவரிசை – தரம் ' + g);
    el.innerHTML = '<div class="gmsel"><label>தரம் <select id="lbG">' + [3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (x) { return '<option' + (x === g ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label></div><div class="mkseg" role="group">' + [['d', 'இன்று'], ['w', 'இந்த வாரம்'], ['m', 'இந்த மாதம்']].map(function (x) { return '<button data-w="' + x[0] + '"' + (x[0] === w ? ' class="on" aria-pressed="true"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div><div id="lbL" style="margin-top:1rem"></div>';
    var L = document.getElementById('lbL'); el.querySelector('.mkseg').onclick = function (e) { var b = e.target.closest('[data-w]'); if (!b) return; w = b.dataset.w; this.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); list(L, g, w); };
    document.getElementById('lbG').onchange = function () { location.hash = '#/potti/board/' + this.value + '/' + w; }; list(L, g, w);
  }

  /* ---------- answering: one after the other, no peeking at what is right until the end ---------- */
  function run(el, Q, mins, done) {
    var A = [], i = 0, t0 = Date.now(), end = mins ? t0 + mins * 6e4 : 0, shut = false; clearInterval(tick);
    function clock() { var c = document.getElementById('ptT'); if (!document.body.contains(el)) return clearInterval(tick); var s = end ? (end - Date.now()) / 1000 : (Date.now() - t0) / 1000; if (end && s <= 0) { while (A.length < Q.length) A.push(-1); return fin(); } if (c) { c.textContent = time(Math.max(0, s)); c.classList.toggle('low', !!end && s < 30); } }
    function fin() { if (shut) return; shut = true; clearInterval(tick); el.onclick = null; done(A, Math.round((Date.now() - t0) / 1000)); }
    function ask() {
      var x = Q[i]; el.innerHTML = '<div class="gmbar"><span>' + (i + 1) + ' / ' + Q.length + '</span><span id="ptT"></span></div><div class="prog"><i style="--p:' + i / Q.length + ';animation:none"></i></div>' + (x.s ? '<p class="small muted">' + esc(x.s) + '</p>' : '') + '<p class="gmq">' + GPRender.rich(x.q) + '</p><div class="gmo">' + x.o.map(function (o, k) { return '<button data-k="' + k + '">' + GPRender.rich(o) + '</button>'; }).join('') + '</div>'; env.typeset(el); clock();
      el.onclick = function (e) { var b = e.target.closest('[data-k]'); if (!b || shut) return; el.onclick = null; b.classList.add('on'); A.push(+b.dataset.k); setTimeout(function () { if (shut || !document.body.contains(el)) return; if (++i < Q.length) ask(); else fin(); }, GPUI.calm() ? 0 : 260); };
    }
    tick = setInterval(clock, 500); ask();
  }
  function review(Q, A, K) { return '<details class="ptv"><summary>வினாக்களும் சரியான விடைகளும்</summary>' + Q.map(function (q, i) { var ok = A[i] === K[i]; return '<div class="' + (ok ? 'y' : 'n') + '"><p>' + (i + 1) + '. ' + GPRender.rich(q.q) + '</p><p>' + (ok ? '✓ ' : '✗ ') + (ok ? '' : (A[i] < 0 ? 'விடையளிக்கவில்லை' : GPRender.rich(q.o[A[i]])) + ' → ') + '<b>' + GPRender.rich(q.o[K[i]]) + '</b></p></div>'; }).join('') + '<p class="small">ஒரு விடை தவறு என்று நினைக்கிறீர்களா? <a href="#/feedback">எங்களுக்குச் சொல்லுங்கள்</a></p></details>'; }
  function play() {
    var g = GPUI.grade() || +((env.st.classes || [])[0] || {}).grade || 8, el = page('இன்றைய சவால் – தரம் ' + g), d = today(), had = log()[d]; if (g < 3 || g > 11) { el.innerHTML = '<p class="ptq">இன்றைய சவால் தரம் 3 முதல் 11 வரை உண்டு.</p>'; return; }
    if (had && had.g === g) { el.innerHTML = '<p class="ptq">இன்றைய சவாலை முடித்துவிட்டீர்கள்: <b>' + had.c + ' / 10</b>. நாளை புதிய வினாக்கள்!</p><a class="bigbtn gem" style="display:block" href="#/potti/board/' + g + '/d">தரவரிசை</a>'; return; }
    el.innerHTML = '<div class="gmend">' + GPKuru.bird('big') + '<p><b>10 வினாக்கள். ஒரே ஒரு முயற்சி.</b><br>சரியான விடை முக்கியம்; பின்னர் வேகம்.</p><button class="bigbtn gem" id="gmA">தொடங்கு</button></div>';
    document.getElementById('gmA').onclick = function () {
      var b = this; b.disabled = true; b.textContent = 'தயாராகிறது…';
      (on() ? api('start', { g: g }) : Promise.resolve({ day: d })).then(null, function (e) { if (e.message === 'net') return { day: d, off: 1 }; throw e; }).then(function (s) { return env.getJSON(file(g)).then(function (f) { var Q = f.days[s.day]; if (!Q) throw new Error('noday'); return [s, Q]; }, function () { throw new Error('noday'); }); }).then(function (r) {
        var s = r[0], Q = r[1]; if (s.off) env.toast('இணையம் இல்லை. இன்றைய புள்ளி தரவரிசையில் சேராது.');
        run(el, Q, 0, function (A, secs) {
          var K = Q.map(function (q) { return q.a; }), c = A.filter(function (a, i) { return a === K[i]; }).length, L = log(); L[s.day] = { g: g, c: c, s: secs }; var ks = Object.keys(L).sort(); while (ks.length > 120) delete L[ks.shift()]; ls('gp.potti', L);
          function end(line, again) { var n = streak(); el.innerHTML = '<div class="gmend"><div class="' + (c >= 8 ? 'm-star' : c >= 5 ? 'm-happy' : '') + '">' + GPKuru.bird(c >= 8 ? 'big hop' : 'big') + '</div><p class="pts">' + c + ' / ' + Q.length + '</p><p>' + line + '</p><p>தொடர்ந்து <b>' + n + '</b> ' + (n === 1 ? 'நாள்' : 'நாட்கள்') + '. நாளை புதிய வினாக்கள்!</p></div>' + (again ? '<button class="bigbtn gem" id="ptS" style="width:100%">மீண்டும் அனுப்பு</button>' : '<a class="bigbtn gem" style="display:block" href="#/potti/board/' + g + '/d">தரவரிசை</a>') + review(Q, A, K); env.typeset(el); if (again) document.getElementById('ptS').onclick = send; }
          function send() { el.innerHTML = '<p class="ptq">விடைகளை அனுப்புகிறது…</p>'; api('finish', { tk: s.tk, ans: A }).then(function (r) { end(r.flag === 'fast' ? 'மிக மிக வேகம்! வினாவை வாசித்து விடையளித்தால்தான் தரவரிசையில் வரும்.' : r.flag === 'grade' ? 'நீங்கள் வேறு தரத்தில் பதிவாகியுள்ளீர்கள். இந்தப் புள்ளி தரவரிசையில் சேராது.' : 'உங்கள் போட்டிப் பெயர் <b>' + esc(r.nick) + '</b> · ' + time(r.secs)); GPKuru.cheer(c >= 5, 0, true); }, function (e) { end(why(e), e.message === 'net'); }); }
          if (s.tk) send(); else { end('நேரம் ' + time(secs)); GPKuru.cheer(c >= 5, 0, true); }
        });
      }).catch(function (e) { if (e.message === 'done' && e.d) { var L = log(); L[d] = { g: g, c: e.d.correct, s: e.d.secs }; ls('gp.potti', L); return play(); } b.disabled = false; b.textContent = 'தொடங்கு'; env.toast(why(e)); });
    };
  }

  /* ---------- class competition: teacher ---------- */
  function mine() { return ls('gp.mycon') || []; }
  function link(c) { return GPNav.LINK + '#/potti/' + c; }
  function teacher() {
    var el = page('வகுப்புப் போட்டி'), M = mine(), now = Date.now();
    el.innerHTML = '<p>வினாக்களைத் தெரிவு செய்து குறியீடு அனுப்புங்கள். மாணவர் தம் தொலைபேசியில் எழுதுவர்; புள்ளி தானாகக் கணக்கிடப்பட்டு வரிசையாக வரும்.</p><a class="bigbtn gem" id="ptN" style="display:block" href="#/potti/new">புதிய போட்டி</a>' + (on() ? '' : '<p class="ptq">வகுப்புப் போட்டி விரைவில் திறக்கும். இப்போதே வினாக்களைத் தெரிவு செய்து பார்க்கலாம்.</p>') +
      (M.length ? '<h2 class="sech">என் போட்டிகள்</h2><div class="plist">' + M.map(function (c) { return '<a class="prow" href="#/potti/' + c.code + '">' + GPUI.ic('cup') + '<span><b>' + esc(c.title) + '</b><small>' + c.code + ' · ' + (c.until > now ? 'நடக்கிறது' : 'முடிந்தது') + '</small></span>' + GPUI.ic('go') + '</a>'; }).join('') + '</div>' : '') + '<h2 class="sech">இலங்கைத் தரவரிசை</h2><a class="prow" href="#/potti/board">' + GPUI.ic('cup') + '<span><b>இன்றைய சவால்</b><small>தரம் 3–11 · தர வாரியாக</small></span>' + GPUI.ic('go') + '</a>';
  }
  function fromPaper(p) { var out = []; p.items.forEach(function (q) { if (q.fig) return; if (q.kind === 'mcq' && q.ai != null) out.push({ q: q.q, o: q.opts, a: q.ai }); if (q.kind === 'tf') { var m = GPGames.marks(q.a, q.items.length); if (m) q.items.forEach(function (s, i) { out.push({ q: s, o: ['✓ சரி', '✗ பிழை'], a: m[i] ? 0 : 1 }); }); } }); return out; }
  function make(pap) {
    var H = {}, LL = (env.lib.lessons || []).filter(function (x) { return !x.variant; }), c = (env.st.classes || [])[0] || {}, o = { g: 8, s: '', n: 10, m: 10, d: 1, on: null, Q: null, bank: [] }, el = page('புதிய வகுப்புப் போட்டி'); LL.forEach(function (x) { (H[+x.grade] = H[+x.grade] || {})[x.subject] = 1; });
    var p = pap && (ls('gp.papers') || []).filter(function (x) { return String(x.id) === pap; })[0]; o.g = p ? p.g : H[+c.grade] ? +c.grade : 8; o.s = p ? p.s : c.subject || 'விஞ்ஞானம்'; if (p) { o.Q = fromPaper(p).slice(0, 30); o.m = Math.max(5, o.Q.length); if (o.Q.length < 3) { o.Q = null; env.toast('இந்தத் தாளில் பல்தேர்வு வினாக்கள் போதாது. இங்கே தெரிவு செய்யுங்கள்.'); } }
    function U() { return LL.filter(function (x) { return +x.grade === o.g && x.subject === o.s; }); }
    function draw() {
      if (o.Q) return check(); var ss = Object.keys(H[o.g]).sort(); if (ss.indexOf(o.s) < 0) o.s = ss[0]; var L = U(); if (!o.on) o.on = L.map(function (x) { return x.file; });
      el.innerHTML = '<div class="gmsel"><label>தரம் <select id="cG">' + Object.keys(H).map(Number).sort(function (a, b) { return a - b; }).map(function (g) { return '<option' + (g === o.g ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select></label><label>பாடம் <select id="cS">' + ss.map(function (x) { return '<option' + (x === o.s ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></label></div>' +
        '<h2 class="sech">எத்தனை வினா?</h2><div class="mkt">' + [10, 15, 20].map(function (n) { return '<button type="button" data-n="' + n + '"' + (n === o.n ? ' class="on"' : '') + '><b>' + n + ' வினா</b><small>' + n + ' நிமிடம்</small></button>'; }).join('') + '</div><details class="sites"><summary>அலகுகள் (' + o.on.length + ' / ' + L.length + ')</summary><div class="plist">' + L.map(function (x) { return '<label class="prow pk1"><input type="checkbox" value="' + esc(x.file) + '"' + (o.on.indexOf(x.file) >= 0 ? ' checked' : '') + '><span><b>' + esc(String(x.title).replace(/\s*\(பா\.வே\.[^)]*\)\s*$/, '')) + '</b></span></label>'; }).join('') + '</div></details><button class="bigbtn gem mkgo" id="mkGo" style="width:100%;margin-top:1rem">வினாக்களைத் தெரிவு செய்</button>';
      document.getElementById('cG').onchange = function () { o.g = +this.value; o.on = null; draw(); }; document.getElementById('cS').onchange = function () { o.s = this.value; o.on = null; draw(); };
      el.onclick = function (e) { var b = e.target.closest('[data-n]'); if (b) { o.n = o.m = +b.dataset.n; draw(); } }; el.onchange = function (e) { if (e.target.closest('.pk1')) { o.on = Array.prototype.map.call(el.querySelectorAll('.pk1 input:checked'), function (x) { return x.value; }); el.querySelector('.sites summary').textContent = 'அலகுகள் (' + o.on.length + ' / ' + L.length + ')'; } };
      document.getElementById('mkGo').onclick = function () {
        var b = this; if (!o.on.length) return env.toast('ஓர் அலகையாவது தெரிவு செய்யுங்கள்.'); b.disabled = true; Promise.all(o.on.map(function (f) { return env.getJSON(f).then(GPGames.harvest, function () { return { q: [] }; }); })).then(function (R) {
          var seen = {}; o.bank = GPGames.mix(R.reduce(function (a, h) { return a.concat(h.q); }, []).filter(function (q) { var k = GPGames.flat(q.q); if (seen[k]) return false; return (seen[k] = true); })); o.bank.sort(function (a, b) { return (a.tf ? 1 : 0) - (b.tf ? 1 : 0); }); var mc = o.bank.filter(function (q) { return !q.tf; }), tf = o.bank.filter(function (q) { return q.tf; }), k = Math.min(mc.length, Math.max(Math.ceil(o.n * 0.6), o.n - tf.length));
          b.disabled = false; if (o.bank.length < 5) return env.toast('இந்த அலகுகளில் போதிய வினாக்கள் இல்லை.'); o.Q = mc.slice(0, k).concat(tf.slice(0, o.n - k)); check();
        });
      };
    }
    function check() {
      el.onchange = null; el.innerHTML = '<label class="fl">போட்டியின் பெயர்<input id="cT" maxlength="80" value="' + esc(o.t || 'தரம் ' + o.g + ' ' + o.s + ' போட்டி') + '"></label><div class="gmsel two"><label>நேரம் (நிமிடம்)<input id="cM" type="number" min="2" max="120" value="' + o.m + '"></label><label>திறந்திருக்கும்<select id="cD">' + [[1, '1 நாள்'], [3, '3 நாட்கள்'], [7, '1 வாரம்']].map(function (d) { return '<option value="' + d[0] + '"' + (d[0] === o.d ? ' selected' : '') + '>' + d[1] + '</option>'; }).join('') + '</select></label></div><h2 class="sech">' + o.Q.length + ' வினாக்கள் – ஒருமுறை வாசித்துப் பாருங்கள்</h2><div class="ptv">' + o.Q.map(function (q, i) { return '<div><p>' + (i + 1) + '. ' + GPRender.rich(q.q) + '</p><p>✓ <b>' + GPRender.rich(q.o[q.a]) + '</b></p><button class="btn" data-x="' + i + '" aria-label="நீக்கு">' + (o.bank.length > o.Q.length ? 'மாற்று' : 'நீக்கு') + '</button></div>'; }).join('') + '</div><button class="bigbtn gem mkgo" id="cGo" style="width:100%">போட்டியைத் தொடங்கு</button>'; env.typeset(el); window.scrollTo(0, 0);
      function keep() { o.t = document.getElementById('cT').value.trim(); o.m = +document.getElementById('cM').value || 10; o.d = +document.getElementById('cD').value; }
      el.onclick = function (e) { var b = e.target.closest('[data-x]'); if (!b) return; keep(); var i = +b.dataset.x, y = window.scrollY, n = GPGames.mix(o.bank.filter(function (q) { return o.Q.indexOf(q) < 0; }))[0]; if (n) o.Q[i] = n; else if (o.Q.length > 3) o.Q.splice(i, 1); check(); window.scrollTo(0, y); };
      document.getElementById('cGo').onclick = function () { keep(); var b = this; b.disabled = true; b.textContent = 'உருவாகிறது…'; api('make', { g: o.g, s: o.s, title: o.t, mins: o.m, days: o.d, qs: o.Q.map(function (q) { return { q: q.q, o: q.o, a: q.a }; }) }).then(function (r) { ls('gp.mycon', [{ code: r.code, title: o.t, until: r.until }].concat(mine()).slice(0, 40)); location.hash = '#/potti/' + r.code; }, function (e) { b.disabled = false; b.textContent = 'போட்டியைத் தொடங்கு'; env.toast(why(e)); }); };
    }
    draw();
  }
  function control(code) {
    var el = page('வகுப்புப் போட்டி', '<button class="ib" id="cR">புதுப்பி</button>'); el.innerHTML = '<p class="muted">முடிவுகள் வருகின்றன…</p>'; document.getElementById('cR').onclick = function () { control(code); };
    api('result', { code: code }).then(function (r) {
      var msg = r.title + '\nகுறியீடு: ' + code + '\n' + r.n + ' வினா · ' + r.mins + ' நிமிடம். உங்கள் சுட்டெண்ணை இட்டுத் தொடங்குங்கள்.', hard = r.per ? r.per.map(function (n, i) { return [n, i]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 3) : [];
      el.innerHTML = '<h1 class="tkh">' + esc(r.title) + '</h1><p class="ptk">' + code + '</p><p class="small muted" style="text-align:center">' + r.n + ' வினா · ' + r.mins + ' நிமிடம் · ' + (r.over ? 'முடிந்தது' : new Date(r.until).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' வரை') + '</p>' + (r.over ? '' : '<button class="bigbtn gem" id="cW" style="width:100%">' + GPUI.ic('send') + ' மாணவருக்கு அனுப்பு</button><div class="invqr">' + (window.GPQR ? GPQR.svg(link(code), 170) : '') + '</div>') +
        '<h2 class="sech">முடிவுகள் (' + r.list.length + ')</h2>' + (r.list.length ? '<ol class="lb cl">' + r.list.map(function (x, i) { return '<li class="' + (i < 3 && !x.f ? 'm' + (i + 1) : '') + '" style="--i:' + Math.min(i, 12) + '"><i>' + (i + 1) + '</i><b>சுட்டெண் ' + x.no + (x.f ? ' <u>மிக வேகம்</u>' : '') + '</b><span>' + x.c + ' / ' + r.n + '</span><small>' + time(x.s) + '</small><button data-no="' + x.no + '" aria-label="சுட்டெண் ' + x.no + ' நீக்கு">' + GPUI.ic('x') + '</button></li>'; }).join('') + '</ol><p class="small muted">வேறொருவர் தவறான சுட்டெண்ணில் எழுதியிருந்தால் நீக்குங்கள்; அந்த மாணவர் மீண்டும் எழுதலாம்.</p><button class="btn" id="cB">புள்ளிப் பதிவேட்டில் சேர்</button><h2 class="sech">அதிகம் பிழைத்த வினாக்கள்</h2><div class="ptv">' + hard.map(function (h) { return '<div><p>' + GPRender.rich(r.qs[h[1]]) + '</p><p>சரி: <b>' + h[0] + ' / ' + r.list.length + '</b></p></div>'; }).join('') + '</div>' : '<p class="ptq">இன்னும் யாரும் எழுதவில்லை.</p>'); env.typeset(el);
      var cb = document.getElementById('cB'); if (cb) cb.onclick = function () { GPMarks.fromContest(env, r); };
      var w = document.getElementById('cW'); if (w) w.onclick = function () { GPNav.send(r.title, msg, link(code), env.toast); };
      el.onclick = function (e) { var b = e.target.closest('[data-no]'); if (!b || !confirm('சுட்டெண் ' + b.dataset.no + ' இன் முடிவை நீக்கவா?')) return; b.disabled = true; api('drop', { code: code, no: +b.dataset.no }).then(function () { control(code); }, function (x) { b.disabled = false; env.toast(why(x)); }); };
    }, function (e) { el.innerHTML = '<p class="ptq">' + why(e) + '</p>'; });
  }
  /* ---------- class competition: student ---------- */
  function sit(code) {
    var el = page('வகுப்புப் போட்டி'); el.innerHTML = '<p class="muted">போட்டி திறக்கிறது…</p>';
    function shown(r, extra) { el.innerHTML = (extra || '') + '<h2 class="sech">' + esc(r.title) + ' – வரிசை</h2><ol class="lb">' + r.list.map(function (x, i) { return '<li class="' + (i < 3 ? 'm' + (i + 1) : '') + (x.me ? ' me' : '') + '" style="--i:' + Math.min(i, 12) + '"><i>' + (i + 1) + '</i><b>சுட்டெண் ' + x.no + (x.me ? ' (நீங்கள்)' : '') + '</b><span>' + x.c + ' / ' + r.n + '</span><small>' + time(x.s) + '</small></li>'; }).join('') + '</ol><button class="btn" id="cU">புதுப்பி</button>'; document.getElementById('cU').onclick = function () { api('result', { code: code }).then(function (q) { shown(q, extra); }, function (e) { env.toast(why(e)); }); }; env.typeset(el); }
    api('result', { code: code }).then(function (r) { shown(r); }, function () {
      api('open', { code: code }).then(function (c) {
        if (c.over) throw new Error('over');
        el.innerHTML = '<div class="gmend">' + GPKuru.bird('big') + '<h1 class="tkh">' + esc(c.title) + '</h1><p>' + c.n + ' வினா · ' + c.mins + ' நிமிடம் · ஒரே ஒரு முயற்சி</p><form class="ptj"><input id="cN" type="number" inputmode="numeric" min="1" max="99" required placeholder="உங்கள் சுட்டெண்" aria-label="சுட்டெண்"><button class="bigbtn gem">தொடங்கு</button></form><p class="small">தொடங்கியதும் நேரம் ஓடும். உங்கள் சுட்டெண்ணைச் சரியாக இடுங்கள்.</p></div>';
        el.querySelector('form').onsubmit = function (e) {
          e.preventDefault(); var b = this.querySelector('button'), no = +document.getElementById('cN').value; b.disabled = true;
          api('begin', { code: code, no: no }).then(function (s) {
            run(el, s.qs, s.mins, function (A) {
              (function send() { el.innerHTML = '<p class="ptq">விடைகளை அனுப்புகிறது…</p>'; api('submit', { tk: s.tk, ans: A }).then(function (r) { var x = '<div class="gmend"><div class="' + (r.correct >= r.of * 0.8 ? 'm-star' : r.correct >= r.of / 2 ? 'm-happy' : '') + '">' + GPKuru.bird('big hop') + '</div><p class="pts">' + r.correct + ' / ' + r.of + '</p><p>' + time(r.secs) + '</p></div>' + review(s.qs, A, r.right); return api('result', { code: code }).then(function (q) { shown(q, x); }, function () { el.innerHTML = x; env.typeset(el); }); }, function (e) { el.innerHTML = '<p class="ptq">' + why(e) + '</p>' + (e.message === 'net' ? '<button class="bigbtn gem" id="ptS">மீண்டும் அனுப்பு</button>' : ''); var q = document.getElementById('ptS'); if (q) q.onclick = send; }); })();
            });
          }, function (e) { b.disabled = false; env.toast(e.message === 'done' ? 'இந்தச் சுட்டெண்ணில் ஏற்கனவே எழுதப்பட்டுள்ளது. ஆசிரியரிடம் சொல்லுங்கள்.' : why(e)); });
        };
      }).catch(function (e) { el.innerHTML = '<p class="ptq">' + why(e) + '</p><a class="btn" href="#/potti">போட்டிப் பக்கம்</a>'; });
    });
  }
  function view(e, a, b, c) {
    env = e; clearInterval(tick); a = a || ''; if (a === 'play') return play(); if (a === 'board') return board(b, c); if (a === 'new') return GPUI.isStudent() ? home() : make(b);
    if (/^[A-Z2-9]{6}$/i.test(a)) { a = a.toUpperCase(); return mine().some(function (x) { return x.code === a; }) && !GPUI.isStudent() ? control(a) : sit(a); } return home();
  }
  return { view: view, card: card, streak: streak, api: api, on: on, why: why, list: list };
})();
