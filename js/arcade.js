/* GuruPlan – புதிர் அரங்கம் (#/arcade, #/arcade/<game>/<level>): eight puzzle games for every age. Rules and scores: js/arcade-core.js.
   Online the seed comes from the server and the moves go back to it (js/contest.js api); offline the game is played for the phone's own best (gp.best). */
var GPArcade = (function () {
  'use strict';
  var C = GPCore.G, env = null, tick = 0;
  var L = [['sud', 'எண் கோட்டை', 'சுடோகு: ஒவ்வொரு வரிசையிலும் ஓர் எண் ஒருமுறை', 0], ['dbl', 'டபுள் டமால்!', 'ஒரே எண்களை மோதி இரட்டியுங்கள்', 0], ['sld', 'நழுவும் நம்பர்', 'எண்களை வரிசைப்படுத்துங்கள்', 0], ['lit', 'லைட் ஆஃப்!', 'எல்லா விளக்குகளையும் அணையுங்கள்', 0],
    ['wrd', 'சொல் வேட்டை', 'குறிப்பைக் கொண்டு 6 தமிழ்ச் சொற்கள்', 1], ['jum', 'எழுத்துக் கூத்து', 'கலைந்த எழுத்துகளைச் சொல்லாக்குங்கள்', 1], ['bal', 'தராசு மாயம்', 'சமன்பாடு: பெட்டிக்குள் மறைந்த x எவ்வளவு?', 1], ['ord', 'காலப் பயணம்', 'வரலாற்று நிகழ்வுகளை வரிசைப்படுத்துங்கள்', 1]];
  var LN = { sud: { 6: 'எளிது 6×6', 9: 'முழு 9×9' }, sld: { 3: '3×3', 4: '4×4' }, lit: { 4: '4×4', 5: '5×5' } };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function best(k, v) { var b = {}; try { b = JSON.parse(localStorage.getItem('gp.best') || '{}'); if (v > (b[k] || 0)) { b[k] = v; localStorage.setItem('gp.best', JSON.stringify(b)); } } catch (e) { } return b[k] || 0; }
  function bestOf(id) { return Math.max.apply(null, GPCore.LV[id].map(function (l) { return best('a_' + id + l); })); }
  function page(t, x) { clearInterval(tick); document.onkeydown = null; env.app.innerHTML = env.bar(t, x || '') + '<div class="settings gm ar" id="ar"></div>'; env.wireBar(); return document.getElementById('ar'); }
  function time(s) { return Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2); }
  function hall() {
    var el = page('மூளைத் தீவு'); function part(k) { return '<div class="arg">' + L.filter(function (x) { return x[3] === k; }).map(function (x, i) { var b = bestOf(x[0]); return '<a class="arc c' + (k * 4 + i) + '" href="#/arcade/' + x[0] + '" style="--i:' + (k * 4 + i) + '">' + GPArt.scene(x[0]) + '<b>' + x[1] + '</b><small>' + (b ? 'சிறந்த புள்ளி ' + b : x[2]) + '</small></a>'; }).join('') + '</div>'; }
    el.innerHTML = GPArt.island(GPKuru.bird('big')) + '<h2 class="sech">எல்லோருக்கும்</h2>' + part(0) + '<h2 class="sech">கற்றுக்கொண்டே விளையாட</h2>' + part(1);
  }
  function game(id, lv) {
    var x = L.filter(function (y) { return y[0] === id; })[0]; if (!x) return hall(); var LV = GPCore.LV[id], l = LV.indexOf(+lv) >= 0 ? +lv : LV[0], key = 'a_' + id + l, el = page(x[1], '<button class="ib" id="arS">' + GPUI.ic('send') + ' நண்பருக்கு</button>');
    document.getElementById('arS').onclick = function () { GPNav.send('GuruPlan – ' + x[1], x[1] + ': என் புள்ளியை முறியடிக்க முடியுமா?' + (best(key) ? ' (' + best(key) + ')' : ''), GPNav.LINK + '#/arcade/' + id + '/' + l, env.toast); };
    el.innerHTML = '<div class="gaw">' + GPArt.scene(id, 1) + '</div><p class="gat">' + x[2] + '</p>' + (LV.length > 1 ? '<div class="mkt two">' + LV.map(function (v) { return '<button type="button" data-l="' + v + '"' + (v === l ? ' class="on"' : '') + '><b>' + LN[id][v] + '</b></button>'; }).join('') + '</div>' : '') + '<button class="bigbtn gem" id="gmA" style="width:100%;margin-top:.8rem">தொடங்கு</button><p class="small muted">' + HELP[id] + '</p><h2 class="sech">இந்த வாரம் முன்னணியில்</h2><div id="arB"></div>';
    el.onclick = function (e) { var b = e.target.closest('[data-l]'); if (b && +b.dataset.l !== l) location.replace('#/arcade/' + id + '/' + b.dataset.l); };
    GPContest.list(document.getElementById('arB'), 0, 'w', 10, [id, l]);
    document.getElementById('gmA').onclick = function () {
      var b = this; b.disabled = true; b.textContent = 'தயாராகிறது…'; var off = function () { return { seed: Math.floor(Math.random() * 4294967295) + 1 }; };
      GPContest.api('gstart', { g: id, l: l }).then(null, off).then(function (s) {
        if (!document.body.contains(el)) return; el.onclick = null; var t0 = Date.now(), over = false; el.innerHTML = '<div class="gmbar"><span id="arT">0:00</span><span id="arI"></span></div><div id="arG"></div>'; window.scrollTo(0, 0);
        clearInterval(tick); tick = setInterval(function () { var t = document.getElementById('arT'); if (!t || !document.body.contains(el)) { clearInterval(tick); document.onkeydown = null; return; } t.textContent = time((Date.now() - t0) / 1000); }, 500);
        PLAY[id](document.getElementById('arG'), C[id].make(s.seed, l), function (t) { var i = document.getElementById('arI'); if (i) i.innerHTML = t; }, function (log, extra) {
          if (over || !document.body.contains(el)) return; over = true; clearInterval(tick); document.onkeydown = null; var secs = Math.round((Date.now() - t0) / 1000), r = GPCore.check(id, s.seed, l, log, secs), b0 = best(key); if (r.s > 0) best(key, r.s); finish(r.s, secs, r.s > b0 && r.s > 0, s.tk, log, extra || '');
        }, l);
      });
    };
    function finish(sc, secs, nw, tk, log, extra) {
      el.innerHTML = '<div class="gmend' + (nw ? ' best' : '') + '">' + (nw && !GPUI.calm() ? '<div class="bits-fly" aria-hidden="true">' + Array(14).join('<i></i>') + '</div>' : '') + '<div class="' + (nw ? 'm-star' : 'm-happy') + '">' + GPKuru.bird('big hop') + '</div><p class="pts">' + Math.max(0, sc) + '</p><p>' + (nw ? 'உங்கள் புதிய சிறந்த புள்ளி!' : 'சிறந்த புள்ளி ' + best(key)) + ' · ' + time(secs) + '</p><p class="small" id="arN"></p></div>' + extra + '<button class="bigbtn gem" id="gmA" style="width:100%">மீண்டும் விளையாடு</button> <a class="btn" href="#/arcade">தீவுக்குத் திரும்பு</a><h2 class="sech">இந்த வாரம் முன்னணியில்</h2><div id="arB"></div>';
      document.getElementById('gmA').onclick = function () { game(id, l); }; var B = document.getElementById('arB'), N = document.getElementById('arN'); window.scrollTo(0, 0);
      if (!tk) { N.textContent = GPContest.on() ? 'இணையம் இல்லாமல் விளையாடியது; தரவரிசையில் சேராது.' : ''; return GPContest.list(B, 0, 'w', 10, [id, l]); }
      GPContest.api('gend', { tk: tk, log: log }).then(function (r) { if (r.score >= 0) el.querySelector('.pts').textContent = r.score; N.innerHTML = r.flag ? 'மிக மிக வேகம்; இது தரவரிசையில் சேராது.' : 'உங்கள் போட்டிப் பெயர் <b>' + esc(r.nick) + '</b>'; }, function (e) { N.textContent = GPContest.why(e); }).then(function () { if (document.body.contains(B)) GPContest.list(B, 0, 'w', 10, [id, l]); });
    }
  }
  var HELP = { sud: 'ஒவ்வொரு வரிசை, நிரல், தடித்த கட்டத்திலும் ஒவ்வோர் எண்ணும் ஒருமுறை மட்டும் வர வேண்டும். விரைவாக முடித்தால் கூடுதல் புள்ளி.', dbl: 'விரலால் தள்ளுங்கள். ஒரே எண்கள் மோதினால் இணைந்து இரட்டிக்கும். இடம் தீர்ந்தால் ஆட்டம் முடியும்.', sld: 'காலி இடத்துக்கு அருகிலுள்ள எண்ணைத் தொட்டால் நகரும். 1 முதல் வரிசைப்படுத்துங்கள்.', lit: 'ஒரு விளக்கைத் தொட்டால் அதுவும் அருகிலுள்ளவையும் மாறும். குறைந்த தொடுகையில் எல்லாவற்றையும் அணையுங்கள்.', wrd: 'சொல்லின் முதல் எழுத்தையும் கடைசி எழுத்தையும் தொடுங்கள். நேராகவும் சாய்வாகவும் இருக்கும்.', jum: 'குறிப்பை வாசித்து எழுத்துகளைச் சரியான ஒழுங்கில் தொடுங்கள். 8 சொற்கள்.', bal: 'இரு தட்டிலிருந்தும் ஒரே அளவை நீக்கினால் சமநிலை மாறாது. ஒரு தட்டில் x மட்டும் இருக்கச் செய்யுங்கள்.', ord: 'பழையது முதல் புதியது வரை தொடுங்கள். 4 சுற்றுகள்.' };
  var PLAY = {
    dbl: function (el, s, info, end) {
      var log = '', sx, sy, lock = false; el.innerHTML = '<div class="db" id="db" tabindex="0" aria-label="இரட்டிப்பு ஆட்டப் பலகை"></div><div class="dbk"><button data-d="3" aria-label="இடம்">←</button><button data-d="0" aria-label="மேல்">↑</button><button data-d="2" aria-label="கீழ்">↓</button><button data-d="1" aria-label="வலம்">→</button></div><button class="btn" id="dbE">முடித்துக்கொள்</button>'; var B = document.getElementById('db');
      function draw(m, a) { B.innerHTML = s.b.map(function (v, i) { return '<i class="v' + Math.min(11, v ? Math.round(Math.log(v) / Math.LN2) : 0) + (m && m.indexOf(i) >= 0 ? ' mg' : i === a ? ' nw' : '') + '">' + (v || '') + '</i>'; }).join(''); info('<b>' + s.score + '</b> புள்ளி'); }
      function go(d) { if (lock) return; var r = C.dbl.move(s, d); if (!r) return; log += d; draw(r.merged, r.add); if (r.gain >= 128) GPKuru.cheer(true, 0, true); if (C.dbl.over(s)) { lock = true; setTimeout(function () { end(log); }, 900); } }
      B.ontouchstart = function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }; B.ontouchmove = function (e) { e.preventDefault(); }; B.ontouchend = function (e) { var x = e.changedTouches[0].clientX - sx, y = e.changedTouches[0].clientY - sy; if (Math.max(Math.abs(x), Math.abs(y)) > 22) go(Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0); };
      el.querySelector('.dbk').onclick = function (e) { var b = e.target.closest('[data-d]'); if (b) go(+b.dataset.d); }; document.onkeydown = function (e) { var d = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[e.key]; if (d != null && !e.target.closest('input')) { e.preventDefault(); go(d); } };
      document.getElementById('dbE').onclick = function () { if (log && confirm('ஆட்டத்தை முடிக்கவா?')) end(log); }; draw();
    },
    sud: function (el, s, info, end) {
      var n = s.n, b = s.given.slice(), at = b.indexOf(0); el.innerHTML = '<div class="su n' + n + '" id="su"></div><div class="suk">' + b.slice(0, n).map(function (_, i) { return '<button data-v="' + (i + 1) + '">' + (i + 1) + '</button>'; }).join('') + '<button data-v="0" aria-label="அழி">' + GPUI.ic('x') + '</button></div><p class="gmm" id="suM" aria-live="polite"></p>'; var B = document.getElementById('su');
      function draw() { var left = 0; B.innerHTML = b.map(function (v, i) { if (!v) left++; var r = Math.floor(i / n), c = i % n, ar = Math.floor(at / n), ac = at % n, t = b.slice(); t[i] = 0; var bad = v && !s.given[i] && !C.sud.fits(t, i, v, n, s.bh); return '<button data-i="' + i + '" class="' + (s.given[i] ? 'g' : '') + (i === at ? ' at' : r === ar || c === ac ? ' ln' : '') + (v && v === b[at] ? ' eq' : '') + (bad ? ' bad' : '') + (c % 3 === 2 && c < n - 1 ? ' br' : '') + (r % s.bh === s.bh - 1 && r < n - 1 ? ' bb' : '') + '" aria-label="வரிசை ' + (r + 1) + ' நிரல் ' + (c + 1) + (v ? ' எண் ' + v : ' காலி') + '">' + (v || '') + '</button>'; }).join(''); info(left + ' மீதி'); document.getElementById('suM').textContent = ''; return left; }
      function put(v) { if (s.given[at]) return; b[at] = v; if (!draw()) { if (b.every(function (x, i) { return x === s.sol[i]; })) setTimeout(function () { end(b); }, 500); else document.getElementById('suM').textContent = 'எங்கோ பிழை உள்ளது. சிவப்பு எண்களைப் பாருங்கள்.'; } }
      B.onclick = function (e) { var x = e.target.closest('[data-i]'); if (x) { at = +x.dataset.i; draw(); } }; el.querySelector('.suk').onclick = function (e) { var x = e.target.closest('[data-v]'); if (x) put(+x.dataset.v); };
      document.onkeydown = function (e) { if (e.target.closest('input')) return; var m = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (m && at + m >= 0 && at + m < n * n) { e.preventDefault(); at += m; draw(); } else if (/^[1-9]$/.test(e.key) && +e.key <= n) put(+e.key); else if (e.key === 'Backspace') put(0); }; draw();
    },
    sld: function (el, s, info, end) {
      var log = [], n = s.n; el.innerHTML = '<div class="slp" id="sl" style="--n:' + n + '">' + s.b.map(function (v) { return v ? '<button data-v="' + v + '">' + v + '</button>' : ''; }).join('') + '</div>'; var B = document.getElementById('sl');
      function draw() { s.b.forEach(function (v, i) { if (v) { var b = B.querySelector('[data-v="' + v + '"]'); b.style.transform = 'translate(' + i % n * 100 + '%,' + Math.floor(i / n) * 100 + '%)'; b.classList.toggle('ok', v === i + 1); } }); info(log.length + ' நகர்வு'); }
      B.onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b) return; var i = s.b.indexOf(+b.dataset.v); if (C.sld.tap(s, i)) { log.push(i); draw(); if (C.sld.done(s)) { B.onclick = null; setTimeout(function () { end(log); }, 700); } } }; draw();
    },
    lit: function (el, s, info, end) {
      var log = [], n = s.n; el.innerHTML = '<div class="li" id="li" style="--n:' + n + '">' + s.b.map(function (_, i) { return '<button data-i="' + i + '">' + GPUI.ic('lit') + '</button>'; }).join('') + '</div>'; var B = document.getElementById('li');
      function draw() { s.b.forEach(function (v, i) { var b = B.children[i]; b.classList.toggle('on', !!v); b.setAttribute('aria-label', 'விளக்கு ' + (i + 1) + (v ? ' எரிகிறது' : ' அணைந்தது')); }); info(s.b.filter(Boolean).length + ' எரிகிறது · ' + log.length + ' தொடுகை'); }
      B.onclick = function (e) { var b = e.target.closest('[data-i]'); if (!b) return; var i = +b.dataset.i; C.lit.tap(s, i); log.push(i); draw(); if (!s.b.some(Boolean)) { B.onclick = null; setTimeout(function () { end(log); }, 700); } }; draw();
    },
    wrd: function (el, s, info, end) {
      var log = [], hit = {}, from = -1; el.innerHTML = '<div class="ws8" id="wsB">' + s.g.map(function (c, i) { return '<button data-i="' + i + '">' + c + '</button>'; }).join('') + '</div><ul class="wsl" id="wsL"></ul>'; var B = document.getElementById('wsB');
      function list() { document.getElementById('wsL').innerHTML = s.words.map(function (w, i) { return '<li class="' + (hit[i] ? 'ok' : '') + '">' + (hit[i] ? '<b>' + w.w + '</b> ' : '') + w.c + (hit[i] ? '' : ' <small>(' + w.k + ' எழுத்து)</small>') + '</li>'; }).join(''); info(Object.keys(hit).length + ' / 6'); }
      B.onclick = function (e) {
        var b = e.target.closest('[data-i]'); if (!b) return; var i = +b.dataset.i; if (from < 0) { from = i; b.classList.add('at'); return; } var a = from; from = -1; B.children[a].classList.remove('at'); if (a === i) return; var ok = -1;
        s.words.forEach(function (w, k) { if (!hit[k] && (w.a === a && w.b === i || w.a === i && w.b === a)) ok = k; }); var L = C.wrd.line(8, a, i);
        if (ok >= 0) { hit[ok] = 1; log.push([a, i]); L.forEach(function (k) { B.children[k].classList.add('ok'); }); GPKuru.cheer(true, 0, true); list(); if (log.length === 6) { B.onclick = null; setTimeout(function () { end(log); }, 800); } } else { L.forEach(function (k) { B.children[k].classList.add('nop'); }); setTimeout(function () { L.forEach(function (k) { B.children[k].classList.remove('nop'); }); }, 350); }
      }; list();
    },
    jum: function (el, s, info, end) {
      var i = 0, log = []; (function next() {
        if (i >= 8) return end(log, '<div class="ptv">' + s.q.map(function (q, k) { return '<div class="' + (log[k] === q.w ? 'y' : 'n') + '"><p><b>' + q.w + '</b></p><p>' + q.c + '</p></div>'; }).join('') + '</div>'); var q = s.q[i], P = []; info((i + 1) + ' / 8');
        el.innerHTML = '<p class="gmq" style="text-align:center">' + q.c + '</p><div class="jo" id="jo"></div><div class="jk" id="jk">' + q.g.map(function (c, k) { return '<button data-k="' + k + '">' + c + '</button>'; }).join('') + '</div><button class="btn" id="jp">தெரியவில்லை</button>'; var O = document.getElementById('jo'), K = document.getElementById('jk');
        function draw() { O.innerHTML = q.g.map(function (_, k) { return P[k] != null ? '<button data-u="' + k + '">' + q.g[P[k]] + '</button>' : '<span></span>'; }).join(''); Array.prototype.forEach.call(K.children, function (b, k) { b.disabled = P.indexOf(k) >= 0; }); }
        K.onclick = function (e) { var b = e.target.closest('[data-k]'); if (!b || b.disabled) return; P.push(+b.dataset.k); draw(); if (P.length === q.g.length) { var w = P.map(function (k) { return q.g[k]; }).join(''); if (w === q.w) { log.push(w); i++; O.classList.add('ok'); K.onclick = O.onclick = null; GPKuru.cheer(true, 0, true); setTimeout(next, 650); } else { O.classList.add('nop'); setTimeout(function () { O.classList.remove('nop'); P = []; draw(); }, 450); } } };
        O.onclick = function (e) { var b = e.target.closest('[data-u]'); if (b) { P.splice(+b.dataset.u, 1); draw(); } }; document.getElementById('jp').onclick = function () { log.push(''); i++; env.toast('விடை: ' + q.w); next(); }; draw();
      })();
    },
    bal: function (el, E, info, end) {
      var i = 0, log = ['', '', '', '', '']; function side(a, b) { return (a ? (a > 1 ? a : '') + 'x' : '') + (b ? (a ? ' + ' : '') + b : '') || '0'; }
      function pan(cx, a, b) { var it = [], k, s = ''; for (k = 0; k < a; k++) it.push('x'); for (k = 0; k < Math.floor(b / 5); k++) it.push('5'); for (k = 0; k < b % 5; k++) it.push('1'); it.forEach(function (t, k) { var row = Math.floor(k / 5), x = cx - 52 + k % 5 * 26 - 12 + (row % 2 ? 0 : 0), y = 128 - row * 26; s += t === 'x' ? '<path d="M' + x + ' ' + (y + 24) + 'q-3-12 6-16l-2-5h16l-2 5q9 4 6 16z" fill="#2F6FDB"/><text x="' + (x + 12) + '" y="' + (y + 20) + '" fill="#fff">x</text>' : '<rect x="' + (x + 1) + '" y="' + (y + 2) + '" width="22" height="22" rx="' + (t === '5' ? 4 : 11) + '" fill="' + (t === '5' ? '#C5382D' : '#F5B50A') + '"/><text x="' + (x + 12) + '" y="' + (y + 18) + '" fill="' + (t === '5' ? '#fff' : '#14213D') + '">' + t + '</text>'; }); return s + '<path d="M' + (cx - 74) + ' 154h148q-10 14-30 14h-88q-20 0-30-14z" fill="#14213D"/>'; }
      (function round() {
        var e = E[i], x0 = e.x; info((i + 1) + ' / 5'); el.innerHTML = '<svg class="bl" viewBox="0 0 360 250" id="bl"></svg><p class="blq" id="blq" aria-live="polite"></p><div class="blk"><button data-o="x">இரு பக்கமும் − x</button><button data-o="1">இரு பக்கமும் − 1</button><button data-o="5">இரு பக்கமும் − 5</button><button data-o="d" id="blD"></button></div>';
        function draw() { document.getElementById('bl').innerHTML = '<path d="M92 40L22 154M92 40l70 114M268 40l-70 114M268 40l70 114" fill="none" stroke="#cfc7b4" stroke-width="3"/><path d="M180 34V232M130 236h100M88 40h184" stroke="#14213D" stroke-width="8" stroke-linecap="round" fill="none"/>' + pan(92, e.a, e.b) + pan(268, e.c, e.d); document.getElementById('blq').textContent = side(e.a, e.b) + ' = ' + side(e.c, e.d); el.querySelectorAll('[data-o]').forEach(function (b) { b.disabled = !C.bal.step({ a: e.a, b: e.b, c: e.c, d: e.d }, b.dataset.o); }); var D = document.getElementById('blD'); D.textContent = e.a > 1 && !e.b && !e.c ? 'இரு பக்கமும் ÷ ' + e.a : 'இரு பக்கமும் ÷'; }
        el.onclick = function (v) { var b = v.target.closest('[data-o]'); if (!b || b.disabled) return; C.bal.step(e, b.dataset.o); log[i] += b.dataset.o; draw(); if (C.bal.done(e)) { el.onclick = null; el.querySelectorAll('[data-o]').forEach(function (b) { b.disabled = true; }); document.getElementById('blq').innerHTML = 'x = <b>' + x0 + '</b> ✓'; GPKuru.cheer(true, 0, true); setTimeout(function () { if (++i < 5) round(); else end(log); }, 1100); } }; draw();
      })();
    },
    ord: function (el, s, info, end) {
      var i = 0, log = []; (function round() {
        var R = s[i], P = [], right = C.ord.right(R); info((i + 1) + ' / 4'); el.innerHTML = '<p class="gmq" style="font-size:1.05rem">முதலில் நடந்தது முதல் வரிசையாகத் தொடுங்கள்</p><div class="orl" id="orl">' + R.map(function (x, k) { return '<button data-k="' + k + '"><i></i><span>' + x.t + '</span><em></em></button>'; }).join('') + '</div><div id="orN"></div>'; var B = document.getElementById('orl');
        function draw() { Array.prototype.forEach.call(B.children, function (b, k) { var p = P.indexOf(k); b.classList.toggle('on', p >= 0); b.querySelector('i').textContent = p >= 0 ? p + 1 : ''; }); document.getElementById('orN').innerHTML = P.length === 5 ? '<button class="bigbtn gem" id="orX" style="width:100%">சரிபார்</button>' : ''; var x = document.getElementById('orX'); if (x) x.onclick = check; }
        B.onclick = function (e) { var b = e.target.closest('[data-k]'); if (!b) return; var k = +b.dataset.k, p = P.indexOf(k); if (p >= 0) P.splice(p, 1); else P.push(k); draw(); };
        function check() { B.onclick = null; log.push(P.slice()); var ok = 0; Array.prototype.forEach.call(B.children, function (b, k) { var g = right.indexOf(k) === P.indexOf(k); if (g) ok++; b.classList.add(g ? 'yes' : 'nop'); b.querySelector('em').textContent = R[k].y; b.style.order = right.indexOf(k); }); GPKuru.cheer(ok === 5, 0, ok !== 5 && ok > 0); document.getElementById('orN').innerHTML = '<p class="gmm">' + ok + ' / 5 சரியான இடத்தில்</p><button class="bigbtn gem" id="orX" style="width:100%">' + (i < 3 ? 'அடுத்த சுற்று' : 'முடிவு') + '</button>'; document.getElementById('orX').onclick = function () { if (++i < 4) round(); else end(log); }; }
        draw();
      })();
    }
  };
  function view(e, id, l) { env = e; clearInterval(tick); return id ? game(id, l) : hall(); }
  return { view: view, list: L };
})();
