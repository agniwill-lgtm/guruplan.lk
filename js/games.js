/* GuruPlan – 🎮 விளையாட்டு & காட்சிகள் (#/game): study games made from the library's own worksheets and glossaries, the visuals of viz.js, and links to free sites.
   quiz  #/game/quiz/<தரம்>/<பாடம்>    multiple choice + true/false whose answer is certain in the worksheet key; alone or two teams
   pair  #/game/pair/<தரம்>/<பாடம்>    matching sets of the worksheets
   mem   #/game/mem/<தரம்>/<பாடம்>     memory cards: Tamil term ↔ English term (data/terms)
   run   #/game/run/<1–4>              60 seconds of arithmetic
   net   #/game/net                    lead a data packet to the server along the quickest routers (IT)
   bin   #/game/bin                    make decimal numbers with bits, 60 seconds (IT)
   No names, no accounts; only the best score is kept on this device (gp.best). A link opens for a student without set-up. */
var GPGames = (function () {
  'use strict';
  var G = [['quiz', '⚡', 'மின்னல் வினா', '10 வினா · தனியாக அல்லது 2 அணி'], ['pair', '🔗', 'ஜோடி சேர்!', 'பொருத்தமானதைத் தொடுக'], ['mem', '🃏', 'மறக்காதே!', 'தமிழ் ↔ ஆங்கிலக் கலைச்சொல்'], ['run', '🧮', 'கணக்கு ஓட்டம்', '60 விநாடி · 4 நிலை'], ['net', '🌐', 'தரவுப் பயணம்', 'வலையமைப்பு · விரைவான பாதை'], ['bin', '🔢', '0-1 வேட்டை', '0, 1 மட்டும் · 60 விநாடி']];
  var ICT = 'தகவல் தொடர்பாடல் தொழினுட்பம்', ICO = { quiz: 'bolt', pair: 'link', mem: 'cards', run: 'sum', net: 'net', bin: 'bits' };
  var SITES = [['https://blockly.games/', '🧩', 'Blockly Games', 'நிரலாக்கம்: கட்டங்களை இணைத்து · ஆரம்பநிலை'], ['https://www.csunplugged.org/', '📦', 'CS Unplugged', 'கணினி இன்றியே கணினி அறிவியல் · ஆசிரியருக்கு · ஆங்கிலம்'], ['https://phet.colorado.edu/ta/simulations/filter?type=html', '🔬', 'PhET உருவகங்கள்', 'விஞ்ஞானம், கணிதம் · பல தமிழில் · இலவசம்'], ['https://www.geogebra.org/', '📐', 'GeoGebra', 'கேத்திரகணிதம், வரைபு · தரம் 6–13'], ['https://polypad.amplify.com/p', '🧩', 'Polypad', 'பின்னம், எண், வடிவம் · பதிவு தேவையில்லை'],
    ['https://toytheater.com/', '🧸', 'Toy Theater', 'ஆரம்பப் பிரிவு · ஆங்கிலம் · விளம்பரம் உண்டு'], ['https://academy.tamilcube.com/games-arcade/', '🔤', 'Tamilcube', 'தமிழ் எழுத்து, சொல் விளையாட்டு · சிறுவர்']];
  /* PhET pages that exist in Tamil: slug, name, subject, grades */
  var PHET = [['number-line-operations', 'எண்கோடு: கூட்டல், கழித்தல்', 'கணிதம்', 6, 8], ['number-compare', 'எண் ஒப்பீடு', 'கணிதம்', 1, 4], ['number-pairs', 'எண் சோடிகள்', 'கணிதம்', 1, 4], ['ratio-and-proportion', 'விகிதம்', 'கணிதம்', 6, 10], ['quadrilateral', 'நாற்பக்கல்', 'கணிதம்', 7, 11], ['mean-share-and-balance', 'இடை', 'கணிதம்', 7, 11],
    ['density', 'அடர்த்தி', 'விஞ்ஞானம்', 7, 11], ['buoyancy-basics', 'மிதத்தல்', 'விஞ்ஞானம்', 7, 11], ['gases-intro', 'வாயுக்கள்', 'விஞ்ஞானம்', 7, 11], ['geometric-optics-basics', 'வில்லைகளும் ஆடிகளும்', 'விஞ்ஞானம்', 8, 11], ['magnet-and-compass', 'காந்தமும் திசையறிகருவியும்', 'விஞ்ஞானம்', 6, 9], ['generator', 'மின்பிறப்பாக்கி', 'விஞ்ஞானம்', 9, 11], ['energy-skate-park', 'சக்தி நிலைமாற்றம்', 'விஞ்ஞானம்', 9, 11], ['natural-selection', 'இயற்கைத் தேர்வு', 'விஞ்ஞானம்', 10, 13], ['my-solar-system', 'ஞாயிற்றுத் தொகுதி', 'விஞ்ஞானம்', 6, 11], ['greenhouse-effect', 'பச்சைவீட்டு விளைவு', 'விஞ்ஞானம்', 8, 11], ['waves-intro', 'அலைகள்', 'விஞ்ஞானம்', 9, 11],
    ['vector-addition', 'காவிகளின் கூட்டல்', 'பௌதிகவியல்', 12, 13], ['gas-properties', 'வாயுக்களின் இயல்பு', 'இரசாயனவியல்', 12, 13], ['membrane-transport', 'மென்சவ்வுக் கடத்தல்', 'உயிரியல்', 12, 13]];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var BAD = /^\s*\(?(கூற்று|வாக்கியம்|வினா)\s*[(\d ivx]+\)?\s*$|சுற்றுப்பாதைத் தளத்திற்கு எத்தனை பாகை/;   // meaningless alone, or a key found wrong (same list in tools/build_daily.py)
  function flat(s) { return String(s == null ? '' : s).replace(/\\text\s*\{([^}]*)\}/g, '$1').replace(/[\s$\\{}«»"'’‘().,:;]/g, '').toLowerCase(); }

  /* ---------- questions out of a worksheet: only when the key leaves no doubt ---------- */
  function harvest(file) {
    var out = { q: [], pair: [] }, sane = function (q) { return !BAD.test(q.q); };
    ((file && file.lessons) || []).forEach(function (L) {
      (L.att || []).forEach(function (w) {
        if (w.type !== 'ws' || !Array.isArray(w.key)) return;
        var K = {}, n = 0, dup = false; w.key.forEach(function (k) { if (!Array.isArray(k) || k.length < 2) return; var i = parseInt(k[0], 10); if (K[i] != null) dup = true; K[i] = String(k[1]); });
        if (dup) return;
        (w.parts || []).forEach(function (p) {
          (p.qs || []).forEach(function (q) {
            n++; var a = K[n]; if (!a || q.fig || q.img) return;
            var ref = /படத்|வரிப்பட|அட்டவணை|வரைபில்|மேலே|மேற்குறி|கீழுள்ள (படம்|வரை)/.test(q.q || '');
            if (q.kind === 'mcq' && !ref) { var i = pickOpt(q.opts || [], a); if (i >= 0) out.q.push({ q: q.q, o: q.opts, a: i, t: L.topic_short || L.topic }); }
            else if (q.kind === 'tf' && !ref) { var v = marks(a, (q.items || []).length); if (v) q.items.forEach(function (s, j) { out.q.push({ q: s, o: ['✓ சரி', '✗ பிழை'], a: v[j] ? 0 : 1, tf: 1, t: L.topic_short || L.topic }); }); }
            else if (q.kind === 'match') { var P = pairs(q.left || [], q.right || [], a); if (P) out.pair.push({ q: q.q, p: P, t: L.topic_short || L.topic }); }
          });
        });
      });
    });
    out.q = out.q.filter(sane); return out;
  }
  function pickOpt(o, a) {
    var f = o.map(flat), x = flat(a), hit = [], i;
    if (o.length < 2 || f.some(function (s, j) { return !s || f.indexOf(s) !== j; })) return -1;
    for (i = 0; i < f.length; i++) if (f[i] === x) return i;
    var m = String(a).match(/^\s*\(?([a-dA-D])\)?(?=[\s).–-]|$)/); if (m && m[1].toLowerCase().charCodeAt(0) - 97 < o.length && x.length < 3) return m[1].toLowerCase().charCodeAt(0) - 97;
    for (i = 0; i < f.length; i++) if (f[i].length > 2 && x.indexOf(f[i]) === 0) hit.push(i);   // «விடை – காரணம்»
    if (hit.length > 1) hit = hit.filter(function (j) { return !hit.some(function (k) { return k !== j && f[k].indexOf(f[j]) === 0; }); });
    return hit.length === 1 ? hit[0] : -1;
  }
  function marks(a, n) { var m = String(a).match(/[✓✔✗✘×]|சரி|பிழை/g) || []; if (m.length !== n || !n) return null; return m.map(function (c) { return c === '✓' || c === '✔' || c === 'சரி'; }); }
  function pairs(l, r, a) {
    if (l.length < 3 || l.length !== r.length || r.map(flat).some(function (s, i, A) { return !s || A.indexOf(s) !== i; })) return null;
    var seg = String(a).split(/[;\n]| \/ /), used = {}, P = [], m, re = /(\d+)\s*[-–—→:.)]+\s*\(?([a-h])\)?/gi, c = {};
    while ((m = re.exec(a))) c[+m[1] - 1] = m[2].toLowerCase().charCodeAt(0) - 97;
    if (Object.keys(c).length === l.length) { P = l.map(function (x, i) { used[c[i]] = 1; return [x, r[c[i]]]; }); return Object.keys(used).length === l.length && P.every(function (p) { return p[1] != null; }) ? P : null; }
    if (seg.length < l.length) return null;
    l.forEach(function (x) {
      var fx = flat(x), s = seg.filter(function (y) { return flat(y).indexOf(fx) === 0; }); if (s.length !== 1) return;
      var rest = flat(s[0]).slice(fx.length), h = r.map(function (y, j) { return j; }).filter(function (j) { return rest.replace(/^[-–—→=]+|உடன்/g, '') === flat(r[j]); });
      if (h.length === 1 && !used[h[0]]) { used[h[0]] = 1; P.push([x, r[h[0]]]); }
    });
    return P.length === l.length ? P : null;
  }

  /* ---------- shared bits ---------- */
  var tick = 0, C = null;   // C = chosen class {g, s}
  function best(k, v) { var b = {}; try { b = JSON.parse(localStorage.getItem('gp.best') || '{}'); } catch (e) { } if (v != null && v > (b[k] || 0)) { b[k] = v; try { localStorage.setItem('gp.best', JSON.stringify(b)); } catch (e) { } } return b[k] || 0; }
  function have(env) { var m = {}; (env.lib.lessons || []).forEach(function (x) { var g = +x.grade; (m[g] = m[g] || {})[x.subject] = 1; }); return m; }
  function files(env, g, s) { return (env.lib.lessons || []).filter(function (x) { return +x.grade === +g && x.subject === s; }).map(function (x) { return x.file; }); }
  function link(k, g, s) { return '#/game/' + k + (g ? '/' + g + (s ? '/' + encodeURIComponent(s) : '') : ''); }
  function head(env, t, share) {
    env.app.innerHTML = env.bar(t, share ? '<button class="ib" id="gmS">' + GPUI.ic('send') + (GPUI.isStudent() ? ' நண்பருக்கு' : ' மாணவருக்கு அனுப்பு') + '</button>' : '') + '<div class="settings gm" id="gm"></div>'; env.wireBar();
    if (share) document.getElementById('gmS').onclick = function () { GPNav.send('GuruPlan', t + ' – விளையாடிக் கற்றுக்கொள்ளுங்கள்:', GPNav.LINK + share, env.toast); };
    return document.getElementById('gm');
  }
  function load(env, g, s, want) {   // a few lesson files at a time until there is enough
    var F = mix(files(env, g, s)), out = { q: [], pair: [] };
    function step() { if (!F.length || want(out)) return Promise.resolve(out); return Promise.all(F.splice(0, 5).map(function (f) { return env.getJSON(f).then(harvest, function () { return null; }); })).then(function (R) { R.forEach(function (h) { if (h) { out.q = out.q.concat(h.q); out.pair = out.pair.concat(h.pair); } }); return step(); }); }
    return step();
  }
  function done(el, env, k, key, pts, line, again) {
    var b0 = best(key), b = best(key, pts), nw = pts > b0 && pts, tk = GPUI.taskLink(); if (nw) line += '<br>உங்கள் புதிய சிறந்த புள்ளி!'; else if (b) line += '<br><small>சிறந்த புள்ளி: ' + b + '</small>';
    el.innerHTML = '<div class="gmend' + (nw ? ' best' : '') + '">' + (nw && !GPUI.calm() ? '<div class="bits-fly" aria-hidden="true">' + Array(14).join('<i></i>') + '<i></i></div>' : '') + (window.GPKuru ? '<div class="' + (nw ? 'm-star' : pts ? 'm-happy' : '') + '">' + GPKuru.bird(nw ? 'big hop' : 'big') + '</div>' : '') + '<p>' + line + '</p>' + (tk ? '<a class="bigbtn gem" href="' + tk + '" style="display:block">பணிக்குத் திரும்பு</a>' : '') + '<button class="' + (tk ? 'btn' : 'bigbtn gem') + '" id="gmA">மீண்டும்</button> <a class="btn" href="#/game">மற்ற விளையாட்டுகள்</a></div>';
    document.getElementById('gmA').onclick = again;
  }
  function none(el, g, s) { el.innerHTML = '<p>தரம் ' + esc(g) + ' ' + esc(s) + ' பாடத்துக்கு இந்த விளையாட்டுக்குப் போதிய வினாக்கள் இன்னும் இல்லை. பாடக்குறிப்புகள் கூடக் கூட இதுவும் வளரும்.</p><a class="bigbtn gem" style="text-decoration:none;display:inline-block" href="#/game">← வேறு பாடம்</a>'; }

  /* ---------- the page ---------- */
  function menu(env) {
    var H = have(env), gs = Object.keys(H).map(Number).sort(function (a, b) { return a - b; }), c = (env.st.classes || [])[0];
    if (!C) C = c && H[+c.grade] ? { g: +c.grade, s: c.subject } : { g: H[8] ? 8 : gs[0], s: 'விஞ்ஞானம்' };
    if (GPUI.isStudent() && GPUI.grade()) C.g = GPUI.grade();
    panel(env, head(env, 'விளையாட்டு & காட்சிகள்'), C.g, gs);
  }
  /* games + visuals + sites of one class; gs = grades to choose from (the student's home already knows the grade) */
  function panel(env, el, g, gs) {
    var H = have(env), c0 = (env.st && env.st.classes || [])[0]; if (!C) C = { g: g, s: g < 6 ? 'கணிதம்' : c0 && +c0.grade === g ? c0.subject : 'விஞ்ஞானம்' }; C.g = g;
    (function draw() {
      var TOP = ['கணிதம்', 'விஞ்ஞானம்', 'தமிழ்', 'ஆங்கிலம்'], S = Object.keys(H[C.g] || {}).sort(function (a, b) { var x = TOP.indexOf(a), y = TOP.indexOf(b); return (x < 0 ? 9 : x) - (y < 0 ? 9 : y) || a.localeCompare(b); }); if (S.indexOf(C.s) < 0) C.s = S.indexOf('விஞ்ஞானம்') >= 0 ? 'விஞ்ஞானம்' : S.indexOf('கணிதம்') >= 0 ? 'கணிதம்' : S[0] || '';
      var ph = PHET.filter(function (x) { return x[2] === C.s && C.g >= x[3] && C.g <= x[4]; }), vz = GPViz.match(C.s, C.g, ''), it = C.s === ICT, more = vz.length ? [] : GPViz.all().filter(function (v) { var r = v.g.match(/(\d+)–(\d+)/); return C.g >= +r[1] && C.g <= +r[2]; }).slice(0, 4);
      var L = G.filter(function (x) { return x[0] === 'run' ? !it && (C.g < 6 || /கணிதம்/.test(C.s) || !S.length) : x[0] === 'net' || x[0] === 'bin' ? C.g >= 6 : !!C.s; }); if (it) L.sort(function (a, b) { return /net|bin/.test(b[0]) - /net|bin/.test(a[0]); });
      el.innerHTML = (gs ? '<div class="gmsel"><label>தரம் <select id="gmG">' + gs.map(function (g) { return '<option' + (g === C.g ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select></label></div>' : '') +
        (S.length ? '<div class="subs" role="group" aria-label="பாடம்">' + S.map(function (s) { return '<button type="button" data-s="' + esc(s) + '"' + (s === C.s ? ' class="on" aria-pressed="true"' : '') + '>' + esc(s) + '</button>'; }).join('') + '</div>' : '<p class="muted">தரம் ' + C.g + ' பாடங்களுக்கான வினாக்கள் இன்னும் இல்லை. கீழே உள்ளவற்றை முயலுங்கள்.</p>') +
        '<a class="ptl" href="#/arcade">' + GPArt.island(GPKuru.bird('big')) + '<span><b>மூளைத் தீவு</b><small>8 புதிர் விளையாட்டுகள் · எல்லா வயதினருக்கும்</small></span></a><div class="gml" style="margin-top:.55rem">' + L.map(function (x, i) { var k = x[0] === 'run' ? 'run' + lev(C.g) : /net|bin/.test(x[0]) ? x[0] : x[0] + C.g + C.s, b = best(k); return '<a class="gmk" style="--i:' + i + '" href="' + (x[0] === 'run' ? link('run', lev(C.g)) : /net|bin/.test(x[0]) ? link(x[0]) : link(x[0], C.g, C.s)) + '"><span class="gmi">' + GPArt.scene(x[0]) + '</span><span><b>' + x[2] + '</b><small>' + x[3] + '</small></span>' + (b ? '<em>' + b + '</em>' : GPUI.ic('go')) + '</a>'; }).join('') + '</div>' +
        '<h2 class="sech">நகர்த்திக் கற்க</h2><div class="vzg row">' + vz.concat(more).map(GPViz.card).join('') + '</div><a class="btn" href="#/viz">எல்லாக் காட்சிகளும் (' + GPViz.all().length + ')</a>' +
        (ph.length ? '<h2 class="sech">PhET – ' + esc(C.s) + ' (தமிழில்)</h2><div class="chips">' + ph.map(function (x) { return '<a class="chip" target="_blank" rel="noopener" href="https://phet.colorado.edu/ta/simulations/' + x[0] + '">' + x[1] + ' ↗</a>'; }).join('') + '</div>' : '') +
        (gs ? '' : '<a class="gmk pp" href="#/papers/' + C.g + (C.s ? '/' + encodeURIComponent(C.s) : '') + '">' + GPUI.ic('paper') + '<span><b>வினாத்தாள்களும் குறிப்புகளும்</b><small>தரம் ' + C.g + '</small></span>' + GPUI.ic('go') + '</a>') +
        '<details class="sites"><summary>இலவசக் கற்றல் தளங்கள் (' + SITES.length + ')</summary><div class="plist">' + SITES.map(function (x) { return '<a class="prow" target="_blank" rel="noopener" href="' + x[0] + '"><span><b>' + x[2] + '</b><small>' + x[3] + '</small></span><em>↗</em></a>'; }).join('') + '</div></details>';
      var sg = document.getElementById('gmG'); if (sg) sg.onchange = function () { C.g = +this.value; if (GPUI.isStudent()) try { localStorage.setItem('gp.sg', this.value); } catch (e) { } draw(); };
      var sb = el.querySelector('.subs'); if (sb) { sb.onclick = function (e) { var b = e.target.closest('[data-s]'); if (b) { var x = sb.scrollLeft; C.s = b.dataset.s; draw(); el.querySelector('.subs').scrollLeft = x; } }; var on = sb.querySelector('.on'); if (on && on.offsetLeft > sb.clientWidth - 60) sb.scrollLeft = on.offsetLeft - 40; }
    })();
  }
  function lev(g) { return Math.min(4, Math.max(1, Math.ceil((g - 1) / 2))); }

  /* ---------- the packet game: 6 rounds; the learner is the router ---------- */
  var ND = [[36, 120], [112, 46], [112, 194], [196, 82], [196, 160], [268, 40], [268, 200], [330, 120]], NE = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [1, 5], [3, 5], [2, 6], [4, 6], [3, 7], [4, 7], [5, 7], [6, 7]];
  var FACT = ['Router: ஒவ்வொரு பொதியையும் அடுத்த சாதனத்துக்கு வழிகாட்டும் சாதனம்.', 'தரவு சிறு பொதிகளாகப் (packets) பிரிக்கப்பட்டே அனுப்பப்படும்.', 'IP முகவரி: வலையமைப்பில் ஒவ்வொரு சாதனத்தையும் அடையாளம் காட்டும் எண்.', 'ஒரு பாதை செயலிழந்தாலும் பொதி வேறு பாதையில் செல்லலாம்.', 'DNS: «moe.gov.lk» போன்ற பெயரை IP முகவரியாக மாற்றும் சேவை.', 'HTTPS: உலாவிக்கும் சேவையகத்துக்கும் இடையிலான தரவை மறைகுறியாக்கும்.'];
  function net() {   // costs in ms + broken links, always with a way through
    for (;;) { var E = NE.map(function (e) { return { a: e[0], b: e[1], w: 5 * (1 + Math.floor(Math.random() * 9)), x: false }; }), d = Math.floor(Math.random() * 3) + 1; while (d--) E[Math.floor(Math.random() * E.length)].x = true; var m = way(E); if (m < 1e9 && E.filter(function (e) { return !e.x && (e.a === 0 || e.b === 0); }).length > 1) return { E: E, min: m }; }
  }
  function way(E) { var D = ND.map(function (_, i) { return i ? 1e9 : 0; }), k; for (k = 0; k < 8; k++) E.forEach(function (e) { if (e.x) return; D[e.b] = Math.min(D[e.b], D[e.a] + e.w); D[e.a] = Math.min(D[e.a], D[e.b] + e.w); }); return D[7]; }
  function packet(env) {
    var el = head(env, 'தரவுப் பயணம்', link('net')), rd = 0, pts = 0; round();
    function round() {
      var N = net(), at = 0, sum = 0, been = [0], busy = false; draw();
      function edge(i, j) { return N.E.filter(function (e) { return !e.x && (e.a === i && e.b === j || e.a === j && e.b === i); })[0]; }
      function draw() {
        var s = N.E.map(function (e) { var A = ND[e.a], B = ND[e.b], mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, i = been.indexOf(e.a), j = been.indexOf(e.b), u = i >= 0 && j >= 0 && Math.abs(i - j) === 1; return '<line x1="' + A[0] + '" y1="' + A[1] + '" x2="' + B[0] + '" y2="' + B[1] + '" class="' + (e.x ? 'cut' : u ? 'used' : '') + '"/>' + (e.x ? '<path class="xx" d="M' + (mx - 6) + ' ' + (my - 6) + 'l12 12m0-12l-12 12"/>' : '<rect x="' + (mx - 13) + '" y="' + (my - 9) + '" width="26" height="18" rx="5"/><text x="' + mx + '" y="' + (my + 4.5) + '">' + e.w + '</text>'); }).join('');
        s += ND.map(function (p, i) { var can = i !== at && been.indexOf(i) < 0 && edge(at, i); return '<g data-n="' + i + '"' + (can ? ' role="button" tabindex="0" aria-label="' + (i === 7 ? 'சேவையகம்' : 'Router ' + i) + ', ' + edge(at, i).w + ' ms"' : '') + ' class="nd' + (can ? ' can' : '') + (been.indexOf(i) >= 0 ? ' was' : '') + '"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i % 7 ? 17 : 25) + '"/><text x="' + p[0] + '" y="' + (p[1] + 5) + '">' + (i === 0 ? 'நீங்கள்' : i === 7 ? 'Server' : 'R' + i) + '</text></g>'; }).join('');
        el.innerHTML = '<div class="gmbar"><span>' + (rd + 1) + ' / 6</span><span>இதுவரை <b>' + sum + ' ms</b></span><span>புள்ளி ' + pts + '</span></div><p class="gmq" style="font-size:1rem">பொதியைச் சேவையகத்துக்கு <b>மிகக் குறைந்த நேரத்தில்</b> கொண்டு செல்லுங்கள். மஞ்சள் வளையமுள்ள Router ஐத் தொடுக.</p><svg class="net" viewBox="0 0 366 236">' + s + '<g class="pk" id="pk" style="transform:translate(' + ND[at][0] + 'px,' + (ND[at][1] - 30) + 'px)"><rect x="-13" y="-9" width="26" height="18" rx="3"/><path d="M-13 -8L0 3 13 -8"/></g></svg><div id="gmN" aria-live="polite"></div>';
      }
      function end(ok) {
        el.onclick = el.onkeydown = null; var full = ok && sum === N.min; if (ok) pts += full ? 20 : 10; GPKuru.cheer(full, 0);
        document.getElementById('gmN').innerHTML = '<p class="gmm">' + (!ok ? 'வழி முடிந்தது. இந்த Router இலிருந்து செல்லப் பாதை இல்லை.' : full ? 'மிக விரைவான பாதை! ' + sum + ' ms' : 'சேர்ந்தது: ' + sum + ' ms. மிக விரைவான பாதை ' + N.min + ' ms.') + '</p><p class="vzq">' + FACT[rd] + '</p><button class="bigbtn gem" id="gmX">' + (rd < 5 ? 'அடுத்த பொதி' : 'முடிவு') + '</button>';
        document.getElementById('gmX').onclick = function () { if (++rd < 6) round(); else done(el, env, 'net', 'net', pts, '<b>' + pts + '</b> / 120 புள்ளி', function () { rd = pts = 0; round(); }); };
      }
      function step(e) {
        var g = e.target.closest('.can'); if (!g || busy) return; var i = +g.getAttribute('data-n'), w = edge(at, i).w; busy = true;
        document.getElementById('pk').style.transform = 'translate(' + ND[i][0] + 'px,' + (ND[i][1] - 30) + 'px)';
        setTimeout(function () { if (!document.body.contains(el)) return; busy = false; sum += w; at = i; been.push(i); draw(); if (at === 7) end(true); else if (!el.querySelector('.can')) end(false); }, GPUI.calm() ? 0 : 420);
      }
      el.onclick = step; el.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); step(e); } };
    }
  }
  /* ---------- bits ---------- */
  function bits(env) {
    var el = head(env, '0-1 வேட்டை', link('bin'));
    (function start() {
      clearInterval(tick); el.innerHTML = '<div class="gmend"><p>தசம எண்ணைக் காட்டும்படி பிட்டுகளைத் தொட்டு <b>1</b> ஆக்குங்கள். 60 விநாடிகள்.</p><p class="small muted">உ-ம்: 5 = 4 + 1 = 101</p><button class="bigbtn gem" id="gmA">தொடங்கு</button></div>'; el.onclick = null;
      document.getElementById('gmA').onclick = function () {
        var end = Date.now() + 60000, ok = 0, q = 0, v = 0, n = 4, lock = false;
        el.innerHTML = '<div class="gmbar"><span id="gmT">60</span><span id="gmP">0 சரி</span></div><p class="gmq gmbig" id="gmQ" aria-live="polite"></p><div class="bits" id="gmO"></div><p class="gmm" style="text-align:center" id="gmV"></p>'; next();
        tick = setInterval(function () { if (!document.body.contains(el)) return clearInterval(tick); var t = Math.ceil((end - Date.now()) / 1000); if (t <= 0) { clearInterval(tick); el.onclick = null; return done(el, env, 'bin', 'bin', ok * 10, '<b>' + ok + '</b> எண்கள் · புள்ளி <b>' + ok * 10 + '</b>', start); } document.getElementById('gmT').textContent = t; }, 200);
        function next() { n = ok < 4 ? 4 : ok < 9 ? 5 : 6; var o = q; while (q === o) q = 1 + Math.floor(Math.random() * ((1 << n) - 1)); v = 0; lock = false; show(); }
        function show() { document.getElementById('gmQ').textContent = q; var h = ''; for (var i = n - 1; i >= 0; i--) h += '<button data-w="' + (1 << i) + '" class="' + (v & 1 << i ? 'on' : '') + '" aria-pressed="' + !!(v & 1 << i) + '"><small>' + (1 << i) + '</small>' + (v & 1 << i ? 1 : 0) + '</button>'; document.getElementById('gmO').innerHTML = h; document.getElementById('gmV').textContent = 'இப்போது: ' + v; }
        el.onclick = function (e) { var b = e.target.closest('[data-w]'); if (!b || lock) return; v ^= +b.dataset.w; show(); if (v === q) { lock = true; ok++; GPKuru.cheer(true, 0, true); document.getElementById('gmP').textContent = ok + ' சரி'; document.getElementById('gmO').classList.add('win'); setTimeout(function () { var o = document.getElementById('gmO'); if (o) { o.classList.remove('win'); next(); } }, 450); } };
      };
    })();
  }

  /* ---------- ⚡ quiz ---------- */
  function quiz(env, g, s) {
    var el = head(env, 'தரம் ' + (+g) + ' ' + s, link('quiz', g, s)), team = 1; el.innerHTML = '<p class="muted">வினாக்கள் தயாராகின்றன…</p>';
    load(env, g, s, function (o) { return o.q.length >= 60; }).then(function (o) {
      if (!document.body.contains(el)) return; if (o.q.length < 5) return none(el, g, s);
      function start() { el.innerHTML = '<div class="gmend"><p>10 வினாக்கள். எப்படி விளையாடுவீர்கள்?</p><button class="bigbtn gem" data-t="1">தனியாக</button> <button class="bigbtn gem" data-t="2">2 அணிகள்</button></div>'; el.onclick = function (e) { var b = e.target.closest('[data-t]'); if (b) { team = +b.dataset.t; play(); } }; }
      function play() {
        var tf = 0, Q = mix(o.q).filter(function (x) { return !x.tf || ++tf <= 4; }).slice(0, 10), i = 0, sc = [0, 0], row = 0; ask();
        function ask() {
          var x = Q[i], w = team === 2 ? i % 2 : 0, ord = x.tf ? [0, 1] : mix(x.o.map(function (_, k) { return k; })), open = true;
          el.innerHTML = '<div class="gmbar"><span>' + (i + 1) + ' / ' + Q.length + '</span>' + (team === 2 ? '<span class="tm a' + (w ? '' : ' on') + '">அணி 1: ' + sc[0] + '</span><span class="tm b' + (w ? ' on' : '') + '">அணி 2: ' + sc[1] + '</span>' : '<span>புள்ளி ' + sc[0] + '</span><span>' + (row > 1 ? 'தொடர் ' + row : '') + '</span>') + '</div><p class="small muted">' + esc(x.t) + (x.tf ? ' · சரியா? பிழையா?' : '') + '</p><p class="gmq">' + GPRender.rich(x.q) + '</p><div class="gmo">' + ord.map(function (k) { return '<button data-k="' + k + '">' + GPRender.rich(x.o[k]) + '</button>'; }).join('') + '</div><div id="gmN" aria-live="polite"></div>';
          env.typeset(el);
          el.onclick = function (e) {
            var b = e.target.closest('[data-k]'); if (!b || !open) return; open = false; var ok = +b.dataset.k === x.a;
            if (ok) { row++; sc[w] += 10; } else { row = 0; b.classList.add('no'); }
            el.querySelector('[data-k="' + x.a + '"]').classList.add('yes'); GPKuru.cheer(ok, row);
            document.getElementById('gmN').innerHTML = '<p class="gmm">' + (ok ? 'மிகச் சரி!' : 'சரியான விடை பச்சையில்.') + '</p><button class="bigbtn gem" id="gmX">' + (i + 1 < Q.length ? 'அடுத்தது →' : 'முடிவு') + '</button>';
            document.getElementById('gmX').onclick = function () { if (++i < Q.length) ask(); else { el.onclick = null; done(el, env, 'quiz', team === 2 ? 'x' : 'quiz' + (+g) + s, team === 2 ? 0 : sc[0], team === 2 ? 'அணி 1: <b>' + sc[0] + '</b> &nbsp; அணி 2: <b>' + sc[1] + '</b><br>' + (sc[0] === sc[1] ? 'சமநிலை!' : 'அணி ' + (sc[0] > sc[1] ? 1 : 2) + ' வெற்றி!') : '<b>' + sc[0] / 10 + ' / ' + Q.length + '</b> சரி', start); } };
          };
        }
      }
      start();
    });
  }
  /* ---------- 🔗 pairs ---------- */
  function pair(env, g, s) {
    var el = head(env, 'தரம் ' + (+g) + ' ' + s, link('pair', g, s)); el.innerHTML = '<p class="muted">தயாராகிறது…</p>';
    load(env, g, s, function (o) { return o.pair.length >= 8; }).then(function (o) {
      if (!document.body.contains(el)) return; if (!o.pair.length) return none(el, g, s);
      (function play() {
        var S = mix(o.pair).slice(0, 3), i = 0, bad = 0, tot = S.reduce(function (n, x) { return n + x.p.length; }, 0); round();
        function round() {
          var x = S[i], a = null, left = x.p.length, R = mix(x.p.map(function (_, k) { return k; }));
          el.innerHTML = '<div class="gmbar"><span>' + (i + 1) + ' / ' + S.length + '</span><span>தவறு: ' + bad + '</span></div><p class="small muted">' + esc(x.t) + '</p><p class="gmq" style="font-size:1rem">இடப்பக்கம் ஒன்றைத் தொட்டு, அதற்குரிய வலப்பக்கத்தைத் தொடுக.</p><div class="gmp"><div>' + x.p.map(function (p, k) { return '<button data-l="' + k + '">' + GPRender.rich(p[0]) + '</button>'; }).join('') + '</div><div>' + R.map(function (k) { return '<button data-r="' + k + '">' + GPRender.rich(x.p[k][1]) + '</button>'; }).join('') + '</div></div>';
          env.typeset(el);
          el.onclick = function (e) {
            var b = e.target.closest('button'); if (!b || b.disabled) return;
            if (b.dataset.l != null) { if (a) a.classList.remove('on'); a = b; b.classList.add('on'); return; }
            if (b.dataset.r == null) return; if (!a) return env.toast('முதலில் இடப்பக்கத்தைத் தொடுக');
            if (a.dataset.l === b.dataset.r) { [a, b].forEach(function (y) { y.className = 'yes'; y.disabled = true; }); a = null; GPKuru.cheer(true, 0, left > 1); if (!--left) setTimeout(function () { if (!document.body.contains(el)) return; if (++i < S.length) round(); else { el.onclick = null; done(el, env, 'pair', 'pair' + (+g) + s, Math.max(0, tot * 10 - bad * 5), '<b>' + tot + '</b> சோடிகள் · தவறு <b>' + bad + '</b><br>புள்ளி: <b>' + Math.max(0, tot * 10 - bad * 5) + '</b>', play); } }, 700); }
            else { bad++; GPKuru.cheer(false, 0, true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 500); }
          };
        }
      })();
    });
  }
  /* ---------- 🃏 memory ---------- */
  function mem(env, g, s) {
    var el = head(env, 'தரம் ' + (+g) + ' ' + s, link('mem', g, s)), sc = (env.lib.schemes || []).filter(function (x) { return +x.grade === +g && x.subject === s; })[0]; el.innerHTML = '<p class="muted">தயாராகிறது…</p>';
    (sc ? env.getJSON('data/terms/' + sc.id + '.json') : Promise.reject()).then(function (d) {
      var T = [], a = {}, b = {}; Object.keys(d.terms || {}).forEach(function (k) { (d.terms[k] || []).forEach(function (t) { var e = String(t[1] || '').toLowerCase(); if (t[0] && t[1] && t[0].length < 26 && t[1].length < 26 && !a[t[0]] && !b[e]) { a[t[0]] = b[e] = 1; T.push(t); } }); });
      if (!document.body.contains(el)) return; if (T.length < 6) return none(el, g, s);
      (function play() {
        var P = mix(T).slice(0, 6), D = mix(P.reduce(function (x, t, i) { return x.concat([[i, t[0]], [i, t[1]]]); }, [])), up = [], got = 0, mv = 0;
        el.innerHTML = '<div class="gmbar"><span>தமிழ்ச் சொல்லுக்கு ஆங்கிலச் சொல்லைக் கண்டுபிடிக்க</span><span id="gmM">0</span></div><div class="gmc">' + D.map(function (c, i) { return '<button data-i="' + i + '" aria-label="அட்டை ' + (i + 1) + '">?</button>'; }).join('') + '</div>';
        el.onclick = function (e) {
          var b = e.target.closest('[data-i]'); if (!b || b.classList.contains('up') || up.length > 1) return; var c = D[+b.dataset.i]; b.textContent = c[1]; b.classList.add('up'); up.push([b, c]);
          if (up.length < 2) return; document.getElementById('gmM').textContent = ++mv;
          if (up[0][1][0] === up[1][1][0]) { up.forEach(function (u) { u[0].classList.add('yes'); }); GPKuru.cheer(true, 0, true); up = []; if (++got === 6) setTimeout(function () { if (!document.body.contains(el)) return; el.onclick = null; var p = Math.max(10, 120 - mv * 5); done(el, env, 'mem', 'mem' + (+g) + s, p, '<b>' + mv + '</b> முயற்சிகள் · புள்ளி <b>' + p + '</b><br><span class="small">' + P.map(function (t) { return esc(t[0]) + ' = ' + esc(t[1]); }).join(' · ') + '</span>', play); }, 800); }
          else setTimeout(function () { up.forEach(function (u) { u[0].textContent = '?'; u[0].classList.remove('up'); }); up = []; }, 1100);
        };
      })();
    }).catch(function () { if (document.body.contains(el)) none(el, g, s); });
  }
  /* ---------- 🧮 sprint ---------- */
  function sum(l) {
    function r(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
    var a, b, k = r(1, l < 2 ? 2 : l < 3 ? 4 : 5);
    if (l === 1) { a = r(1, 10); b = r(1, 10); return k === 1 ? [a + ' + ' + b, a + b] : [(a + b) + ' − ' + b, a]; }
    if (l === 2) { if (k === 1) { a = r(10, 89); b = r(5, 60); return [a + ' + ' + b, a + b]; } if (k === 2) { a = r(20, 99); b = r(5, a - 5); return [a + ' − ' + b, a - b]; } a = r(2, 10); b = r(2, 10); return k === 3 ? [a + ' × ' + b, a * b] : [(a * b) + ' ÷ ' + b, a]; }
    if (l === 3) { if (k < 3) { a = r(3, 15); b = r(3, 12); return k === 1 ? [a + ' × ' + b, a * b] : [(a * b) + ' ÷ ' + b, a]; } if (k === 3) { a = r(-15, 15); b = r(1, 15); return [n(a) + ' + (−' + b + ')', a - b]; } if (k === 4) { a = r(-12, 12); b = r(1, 12); return [n(a) + ' − ' + b, a - b]; } a = [10, 20, 25, 50, 75][r(0, 4)]; b = r(1, 12) * 20; return [b + ' இன் ' + a + '%', b * a / 100]; }
    if (k === 1) { a = r(-12, 12) || 3; b = r(2, 12); return [n(a) + ' × (−' + b + ')', -a * b]; } if (k === 2) { a = r(4, 20); return [a + '²', a * a]; } if (k === 3) { a = r(2, 15); return ['√' + a * a, a]; } if (k === 4) { a = r(2, 9); b = r(-10, 10); return [a + 'x = ' + n(a * b) + ' &nbsp; x = ?', b]; } a = r(2, 6); b = r(1, 9); var x = r(-6, 9); return [a + 'x + ' + b + ' = ' + n(a * x + b) + ' &nbsp; x = ?', x];
  }
  function n(x) { return x < 0 ? '−' + -x : String(x); }
  function run(env, l) {
    l = Math.min(4, Math.max(1, +l || 1)); var el = head(env, 'கணக்கு ஓட்டம் – நிலை ' + l, link('run', l));
    (function start() {
      clearInterval(tick); el.innerHTML = '<div class="chips">' + [1, 2, 3, 4].map(function (i) { return '<a class="chip' + (i === l ? ' on' : '') + '" href="#/game/run/' + i + '">நிலை ' + i + '</a>'; }).join('') + '</div><div class="gmend"><p>60 விநாடிகளில் எத்தனை சரி?</p><button class="bigbtn gem" id="gmA">தொடங்கு</button></div>';
      document.getElementById('gmA').onclick = function () {
        var end = Date.now() + 60000, ok = 0, no = 0, q = null;
        el.innerHTML = '<div class="gmbar"><span id="gmT">60</span><span id="gmP">0</span></div><p class="gmq gmbig" id="gmQ" aria-live="polite"></p><div class="gmo two" id="gmO"></div>'; next();
        tick = setInterval(function () { if (!document.body.contains(el)) return clearInterval(tick); var t = Math.ceil((end - Date.now()) / 1000); if (t <= 0) { clearInterval(tick); el.onclick = null; return done(el, env, 'run', 'run' + l, ok * 10, 'சரி <b>' + ok + '</b> · பிழை <b>' + no + '</b><br>புள்ளி: <b>' + ok * 10 + '</b>', start); } document.getElementById('gmT').textContent = '' + t; }, 200);
        function next() { q = sum(l); var o = [q[1]], d; while (o.length < 4) { d = q[1] + [-10, -2, -1, 1, 2, 3, 10, -q[1] * 2][Math.floor(Math.random() * 8)]; if (o.indexOf(d) < 0 && (l > 2 || d >= 0)) o.push(d); } document.getElementById('gmQ').innerHTML = q[0]; document.getElementById('gmO').innerHTML = mix(o).map(function (x) { return '<button data-v="' + x + '">' + n(x) + '</button>'; }).join(''); }
        el.onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b || !q) return; var y = +b.dataset.v === q[1]; b.classList.add(y ? 'yes' : 'no'); GPKuru.cheer(y, 0, true); if (y) ok++; else { no++; var r = el.querySelector('[data-v="' + q[1] + '"]'); if (r) r.classList.add('yes'); } document.getElementById('gmP').textContent = '' + ok; q = null; setTimeout(function () { if (document.getElementById('gmQ')) next(); }, y ? 180 : 800); };
      };
    })();
  }
  function view(env, k, g, s) {
    clearInterval(tick); try { s = decodeURIComponent(s || ''); } catch (e) { s = ''; }
    if (k === 'run') return run(env, g); if (k === 'net') return packet(env); if (k === 'bin') return bits(env); if (g && s) { C = { g: +g, s: s }; if (k === 'quiz') return quiz(env, g, s); if (k === 'pair') return pair(env, g, s); if (k === 'mem') return mem(env, g, s); } return menu(env);
  }
  return { view: view, pickOpt: pickOpt, marks: marks, BAD: BAD, flat: flat, mix: mix, panel: panel, harvest: harvest, sum: sum, net: net, way: way };
})();
if (typeof module !== 'undefined') module.exports = GPGames;
