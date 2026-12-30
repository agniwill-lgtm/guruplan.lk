/* GuruPlan – two sides of one app.
   gp.side = 't' (ஆசிரியர்) | 's' (மாணவர்), chosen once on the gate and switched at the top of home. gp.sg = the student's grade. No password, no account, no name.
   Teacher → student: #/assign makes a link (grade, subject, activities, a short note – all inside the link itself); #/task/<…> is what the student opens;
   the result goes back as a WhatsApp message the student sends. Nothing passes through a server.
   Look: exercise-book paper + ink for teachers, the green board for students; one line-icon set instead of emoji on the main screens. */
var GPUI = (function () {
  'use strict';
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var I = {
    loud: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>',
    book: '<path d="M4 5.5C6.5 4 9.5 4 12 5.500V20c-2.5-1.5-5.5-1.5-8 0zM20 5.500C17.5 4 14.5 4 12 5.500V20c2.5-1.5 5.5-1.5 8 0z"/>',
    sheet: '<path d="M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7"/>', pen: '<path d="M4 20l1-4L16.5 4.500l3 3L8 19zM14 7l3 3"/>', day: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>',
    week: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9.3 10v10M14.7 10v10"/>', term: '<path d="M3 5h18v14H3zM3 9.500h18M8 5v14M12 13h6M12 16h4"/>', box: '<path d="M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9"/>',
    paper: '<path d="M5 3h10v14H5zM8 7h4M8 10h4M9 17v4h10V7h-4"/>', play: '<path d="M7 8h10a4 4 0 0 1 4 4v3a3 3 0 0 1-5.5 1.500L14 15h-4l-1.5 1.500A3 3 0 0 1 3 15v-3a4 4 0 0 1 4-4zM7.5 11v3M6 12.500h3M16 11.500v.01M17.5 13.500v.01"/>',
    home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.600l2.1 2.100M16.3 16.300l2.1 2.100M5.6 18.400l2.1-2.100M16.3 7.700l2.1-2.1"/>',
    bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21h4"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.500a2.5 2.5 0 1 1 3.5 2.300c-.7.3-1 .9-1 1.700M12 17v.01"/>', list: '<path d="M5 6l1.5 1.500L9 5M5 12l1.5 1.500L9 11M5 18l1.5 1.500L9 17M12 6.500h8M12 12.500h8M12 18.500h8"/>',
    send: '<path d="M4 12l16-8-5 16-3.5-6.500zM11.5 13.500L20 4"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.500a6.5 6.5 0 0 0 13 0M12 18v3"/>', cube: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.5 8-4.500M12 12v9"/>', star: '<path d="M12 3.500l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.4 9.800l6-.800z"/>',
    exam: '<path d="M5 3h14v18H5zM8.5 8l1.2 1.2L12 7M14 8h2M8.5 13l1.2 1.2L12 12M14 13h2M8.5 17.5h7.5"/>',
    puz: '<path d="M4 8h4.5a2 2 0 1 1 3.5 0H17v5a2 2 0 1 1 0 3.5V21H4z"/>', dbl: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/><path d="M14 5h5v5M19 5l-5 5M10 19H5v-5"/>', sud: '<path d="M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18M6 5v2M18 17v2"/>', sld: '<path d="M3 3h18v18H3zM12 3v9M3 12h18M15 16.5h4M17 14.5l2 2-2 2"/>', lit: '<path d="M9 17a6 6 0 1 1 6 0v2H9zM10 22h4"/>', wrd: '<circle cx="10" cy="10" r="6"/><path d="M14.5 14.5L21 21M7.5 10h5"/>', jum: '<path d="M3 7h7v7H3zM14 4h7v7h-7zM12 15h7v6h-7z"/>', bal: '<path d="M12 4v16M7 20h10M4 7h16M4 7l-2.5 6h5zM20 7l-2.5 6h5z"/>', ord: '<path d="M4 6h9M4 12h9M4 18h9M18 4v15M15.5 16.5L18 19l2.5-2.5"/>',
    marks: '<path d="M4 20V4M4 20h16M8 16v-4M12.5 16V7M17 16v-6"/>', clock: '<circle cx="12" cy="13" r="8"/><path d="M12 8.5V13l3 2M5 4L2.5 6.5M19 4l2.5 2.5"/>',
    cup: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 5.5H4.5c0 3.5 1.5 5 3.8 5M16 5.5h3.5c0 3.5-1.5 5-3.8 5M12 14v3M8.5 20h7M10 20c0-2 .8-3 2-3s2 1 2 3"/>', fire: '<path d="M12 3c1 3.5 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.5 1 2.2 1.8 2.5C10.5 8.5 11 5.5 12 3z"/>',
    kid: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21c.8-4.5 3.8-7 7.5-7s6.7 2.5 7.5 7"/>', board: '<path d="M3 4h18v12H3zM8 21l2-5M16 21l-2-5M7 8h6M7 11.500h9"/>', back: '<path d="M15 5l-7 7 7 7"/>', go: '<path d="M5 12h14M13 6l6 6-6 6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.700l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.700l1-1"/>', cards: '<path d="M4 7h10v13H4zM8 7V4h12v13h-6"/>', sum: '<path d="M5 8h6M8 5v6M14 8h5M5.5 14.500l5 5M10.5 14.500l-5 5M14 15.500h5M14 18.500h5"/>', net: '<circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="18" r="2.2"/><path d="M11 7l-5 9M13 7l5 9M7.2 18h9.6"/>', bits: '<path d="M7 5v6M5.5 6L7 5M15 5a2 3 0 1 0 .01 0M9 14a2 3 0 1 0 .01 0M17 13.500v6M15.5 14.500l1.5-1"/>'
  };
  var MAP = { '📘': 'book', '📝': 'sheet', '✨': 'pen', '📆': 'day', '🗓': 'week', '📅': 'term', '📦': 'box', '📄': 'paper', '🎮': 'play', '🧾': 'exam', '🏆': 'cup', '📊': 'marks', '⏰': 'clock', '✓': 'list', '☑': 'day', '⚙': 'gear', '🏠': 'home', '❓': 'help', '🔔': 'bell', '📤': 'send', '⚡': 'bolt', '🔗': 'link', '🃏': 'cards', '🧮': 'sum', '👆': 'cube', '🌐': 'net', '🔢': 'bits' };
  function ic(n) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + (I[n] || '') + '</svg>'; }
  function icons(root) {   // the home tiles, the bottom bar and the top buttons get line icons; the words stay
    Array.prototype.forEach.call((root || document).querySelectorAll('.tile .ti, .tabs i, .homer .gear, .homer a, .homer button'), function (e) {
      if (e.querySelector('svg')) return; var m = MAP[e.textContent.replace(/\uFE0F/g, '').trim()]; if (m) e.innerHTML = ic(m) + (e.dataset.n || '');
    });
  }
  function side() { return ls('gp.side') || ''; }
  function isStudent() { return side() === 's'; }
  function grade() { return +ls('gp.sg') || 0; }
  function words(s) { if (window.GPI18N && GPI18N.lang && GPI18N.lang() !== 'ta') return s; return s.split(' ').map(function (w, i) { return '<span class="wd" style="--i:' + i + '">' + w + '</span>'; }).join(' '); }

  /* ---------- the gate: first visit ---------- */
  function gate(env) {
    env.app.innerHTML = '<div class="gate"><img src="img/logo.svg" alt="" width="56" height="56"><h1>' + words('GuruPlan இல் நீங்கள் யார்?') + '</h1><div class="gates">' +
      '<button class="gt" data-s="t">' + ic('board') + '<b>ஆசிரியர்</b><small>பாடக்குறிப்பு, தவணைத் திட்டம், வினாத்தாள்</small></button>' +
      '<button class="gt st" data-s="s">' + ic('kid') + '<b>மாணவர்</b><small>விளையாட்டு, காட்சி, பயிற்சி</small></button></div><p class="small">எப்போது வேண்டுமானாலும் மாற்றலாம்.</p></div>';
    env.app.querySelector('.gates').onclick = function (e) { var b = e.target.closest('[data-s]'); if (!b) return; ls('gp.side', b.dataset.s); b.classList.add('go'); setTimeout(env.route, calm() ? 0 : 260); };
  }
  function calm() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function toggle() { var s = isStudent(); return '<div class="sw" role="group" aria-label="பக்கம்"><button data-side="t"' + (s ? '' : ' class="on" aria-pressed="true"') + '>ஆசிரியர்</button><button data-side="s"' + (s ? ' class="on" aria-pressed="true"' : '') + '>மாணவர்</button></div>'; }
  function wireToggle(env) { var w = env.app.querySelector('.sw'); if (w) w.onclick = function (e) { var b = e.target.closest('[data-side]'); if (!b || b.classList.contains('on')) return; ls('gp.side', b.dataset.side); w.classList.add(b.dataset.side); env.route(); }; }

  /* ---------- student home ---------- */
  function student(env) {
    var g = grade(), b = {}, stars = 0; try { b = JSON.parse(ls('gp.best') || '{}'); } catch (e) { } Object.keys(b).forEach(function (k) { if (k.indexOf('viz') !== 0) stars += Math.round(b[k] / 20); });
    env.app.innerHTML = '<div class="home sh"><header class="shh"><div class="shr">' + toggle() + '<span class="stars" title="நட்சத்திரங்கள்">' + ic('star') + '<b id="shS">' + stars + '</b></span></div><h1>' + words(g ? 'இன்று என்ன கற்போம்?' : 'நீங்கள் எந்தத் தரம்?') + '</h1>' +
      '<div class="gr' + (g ? ' mini' : '') + '">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(function (n) { return '<button data-gr="' + n + '"' + (n === g ? ' class="on" aria-pressed="true"' : '') + '>' + n + '</button>'; }).join('') + '</div></header><div id="shP"></div><div id="shB"></div></div>';
    wireToggle(env);
    env.app.querySelector('.gr').onclick = function (e) { var x = e.target.closest('[data-gr]'); if (x) { ls('gp.sg', x.dataset.gr); student(env); } };
    var on = env.app.querySelector('.gr .on'); if (on && on.scrollIntoView) on.parentNode.scrollLeft = on.offsetLeft - on.parentNode.clientWidth / 2;
    if (g) GPContest.card(env, document.getElementById('shP'), g);
    if (g) GPGames.panel(env, document.getElementById('shB'), g);
    if (stars && !calm()) { var el = document.getElementById('shS'), t0 = performance.now(); (function f(t) { var k = Math.min(1, (t - t0) / 600); el.textContent = Math.round(stars * k); if (k < 1) requestAnimationFrame(f); })(t0); }
  }

  /* ---------- teacher → student ---------- */
  function pack(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unpack(s) { try { return JSON.parse(decodeURIComponent(escape(atob(String(s).replace(/-/g, '+').replace(/_/g, '/'))))); } catch (e) { return null; } }
  function items(o) {
    var N = { quiz: ['bolt', 'மின்னல் வினா'], pair: ['link', 'ஜோடி சேர்!'], mem: ['cards', 'மறக்காதே!'], run: ['sum', 'கணக்கு ஓட்டம்'], net: ['net', 'தரவுப் பயணம்'], bin: ['bits', '0-1 வேட்டை'] }, l = Math.min(4, Math.max(1, Math.ceil((o.g - 1) / 2)));
    return (o.a || []).slice(0, 12).map(function (a) {
      if (/^viz:/.test(a)) { var v = GPViz.get(a.slice(4)); return v && { id: a, i: 'cube', t: v.t, h: '#/viz/' + v.id, k: 'viz' + v.id }; }
      return N[a] && { id: a, i: N[a][0], t: N[a][1], h: '#/game/' + a + (a === 'run' ? '/' + l : /net|bin/.test(a) ? '' : '/' + o.g + '/' + encodeURIComponent(o.s)), k: a === 'run' ? 'run' + l : /net|bin/.test(a) ? a : a + o.g + o.s };
    }).filter(Boolean);
  }
  function assign(env, g, s) {
    try { s = decodeURIComponent(s || ''); } catch (e) { s = ''; } var c = (env.st.classes || [])[0] || {}, o = { g: +g || +c.grade || 8, s: s || c.subject || 'விஞ்ஞானம்', a: ['quiz'], n: '' }, H = {};
    (env.lib.lessons || []).forEach(function (x) { (H[+x.grade] = H[+x.grade] || {})[x.subject] = 1; }); if (!H[o.g]) o.g = 8;
    env.app.innerHTML = env.bar('மாணவருக்குப் பணி') + '<div class="settings" id="as"></div>'; env.wireBar();
    (function draw() {
      var S = Object.keys(H[o.g]).sort(); if (S.indexOf(o.s) < 0) o.s = S[0];
      var all = ['quiz', 'pair', 'mem'].concat(/கணிதம்/.test(o.s) ? ['run'] : [], /^தகவல்/.test(o.s) ? ['net', 'bin'] : [], GPViz.match(o.s, o.g, '').map(function (v) { return 'viz:' + v.id; })), L = items({ g: o.g, s: o.s, a: all });
      o.a = o.a.filter(function (x) { return all.indexOf(x) >= 0; });
      var el = document.getElementById('as'), url = GPNav.LINK + '#/task/' + pack(o);
      el.innerHTML = '<div class="gmsel"><label>தரம் <select id="asG">' + Object.keys(H).map(Number).sort(function (a, b) { return a - b; }).map(function (n) { return '<option' + (n === o.g ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label><label>பாடம் <select id="asS">' + S.map(function (x) { return '<option' + (x === o.s ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></label></div>' +
        '<div class="plist">' + L.map(function (x) { return '<label class="prow pk1"><input type="checkbox" value="' + esc(x.id) + '"' + (o.a.indexOf(x.id) >= 0 ? ' checked' : '') + '>' + ic(x.i) + '<span><b>' + esc(x.t) + '</b></span></label>'; }).join('') + '</div>' +
        '<label class="fl">மாணவருக்கு ஒரு வரி (விரும்பினால்)<input id="asN" maxlength="120" value="' + esc(o.n) + '" placeholder="உ-ம்: வெள்ளிக்கிழமைக்குள் செய்யுங்கள்"></label>' +
        (o.a.length ? '<button class="bigbtn gem" id="asW">' + ic('send') + ' WhatsApp / app இல் அனுப்பு</button><div class="invqr">' + (window.GPQR && url.length < 900 ? GPQR.svg(url, 190) : '') + '</div><p class="small muted" style="text-align:center">வகுப்பில் இருந்தால் இந்த QR ஐ ஸ்கேன் செய்யலாம். <a href="#/task/' + pack(o) + '">மாணவர் காண்பதைப் பார்க்க</a></p>' : '<p class="muted">குறைந்தது ஒன்றைத் தெரிவு செய்க.</p>');
      document.getElementById('asG').onchange = function () { o.g = +this.value; draw(); }; document.getElementById('asS').onchange = function () { o.s = this.value; draw(); };
      document.getElementById('asN').onchange = function () { o.n = this.value.trim(); draw(); };
      el.querySelector('.plist').onchange = function () { o.a = Array.prototype.map.call(el.querySelectorAll('.pk1 input:checked'), function (x) { return x.value; }); draw(); };
      var w = document.getElementById('asW'); if (w) w.onclick = function () { o.n = document.getElementById('asN').value.trim(); GPNav.send('GuruPlan பணி', 'தரம் ' + o.g + ' ' + o.s + ' – ' + o.a.length + ' செயற்பாடுகள்.' + (o.n ? ' ' + o.n : ''), GPNav.LINK + '#/task/' + pack(o), env.toast); };
    })();
  }
  function task(env, code) {
    var o = unpack(code), L = o && o.g && o.s ? items(o) : []; if (!L.length) { env.app.innerHTML = env.bar('பணி') + '<p class="muted pad">இந்த இணைப்பு முழுமையாக இல்லை. ஆசிரியரிடம் மீண்டும் கேளுங்கள்.</p>'; env.wireBar(); return; }
    if (!side()) ls('gp.side', 's'); if (isStudent() && !grade()) ls('gp.sg', String(+o.g)); try { sessionStorage.setItem('gp.task', code); } catch (e) { }
    var b = {}; try { b = JSON.parse(ls('gp.best') || '{}'); } catch (e) { } var done = L.filter(function (x) { return b[x.k]; }).length;
    env.app.innerHTML = env.bar('தரம் ' + (+o.g) + ' ' + esc(o.s)) + '<div class="settings"><h1 class="tkh">' + words('உங்கள் பணி') + '</h1>' + (o.n ? '<p class="tkn">' + esc(String(o.n).slice(0, 160)) + '</p>' : '') + '<div class="prog" role="img" aria-label="' + done + ' / ' + L.length + '"><i style="--p:' + done / L.length + '"></i></div><div class="plist">' +
      L.map(function (x) { return '<a class="prow' + (b[x.k] ? ' dn' : '') + '" href="' + x.h + '">' + ic(b[x.k] ? 'list' : x.i) + '<span><b>' + esc(x.t) + '</b><small>' + (b[x.k] ? (x.i === 'cube' ? 'பார்த்தாயிற்று' : 'சிறந்த புள்ளி ' + b[x.k]) : 'தொடங்கத் தொடுக') + '</small></span>' + ic('go') + '</a>'; }).join('') + '</div>' +
      (done ? '<a class="bigbtn gem" style="display:block" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent('GuruPlan பணி – தரம் ' + o.g + ' ' + o.s + '\n' + L.map(function (x) { return (b[x.k] ? '✓ ' : '– ') + x.t + (b[x.k] && x.i !== 'cube' ? ': ' + b[x.k] : ''); }).join('\n') + '\nபெயர்: ') + '">' + ic('send') + ' முடிவை ஆசிரியருக்கு அனுப்பு</a><p class="small muted">WhatsApp திறக்கும்; உங்கள் பெயரைச் சேர்த்து அனுப்புங்கள்.</p>' : '') + '</div>';
    env.wireBar();
  }
  function taskLink() { try { var c = sessionStorage.getItem('gp.task'); return c ? '#/task/' + c : ''; } catch (e) { return ''; } }
  return { ic: ic, icons: icons, words: words, side: side, isStudent: isStudent, grade: grade, gate: gate, toggle: toggle, wireToggle: wireToggle, student: student, assign: assign, task: task, taskLink: taskLink, calm: calm, unpack: unpack };
})();
