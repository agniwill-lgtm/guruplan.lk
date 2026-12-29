/* GuruPlan – 🎮 ஊடாடும் காட்சிகள் (#/viz, #/viz/<id>): small visuals to move with a finger. No AI, no internet, nothing stored.
   A link to one visual opens for a student without any set-up. Every visual: draw(v) → SVG, controls = ranges / buttons, a line of maths under it and a question to think about. */
var GPViz = (function () {
  'use strict';
  function R(k, t, a, b, v, s) { return { k: k, t: t, a: a, b: b, v: v, s: s || 1 }; }
  function svg(w, h, s) { return '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img">' + s + '</svg>'; }
  function T(x, y, s, o) { o = o || {}; return '<text x="' + x + '" y="' + y + '" text-anchor="' + (o.a || 'middle') + '" font-size="' + (o.z || 14) + '" fill="' + (o.c || '#14213D') + '" font-weight="' + (o.w || 400) + '">' + s + '</text>'; }
  function L(x1, y1, x2, y2, c, w, x) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (c || '#14213D') + '" stroke-width="' + (w || 1.5) + '" stroke-linecap="round" ' + (x || '') + '/>'; }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function bar(y, n, d, c) { var s = '', w = 320 / d, i; for (i = 0; i < d; i++) s += '<rect x="' + (20 + i * w) + '" y="' + y + '" width="' + w + '" height="54" fill="' + (i < n ? c : '#fff') + '" stroke="#14213D"/>'; return s; }
  var B = '#2F6FDB', G = '#2E9E57', O = '#E2463A', Y = '#F5B50A';
  var V = [
    { id: 'frac', i: '🍰', t: 'பின்னங்களை ஒப்பிடுதல்', g: 'கணிதம் · தரம் 3–7', q: 'ஒரே அளவு நிழலிட, இரண்டாவது பின்னத்தை எப்படி மாற்றலாம்? சமவலுப் பின்னம் ஒன்றைக் கண்டுபிடியுங்கள்.',
      c: [R('a', 'தொகுதி 1', 0, 12, 1), R('b', 'பகுதி 1', 1, 12, 2), R('c', 'தொகுதி 2', 0, 12, 2), R('d', 'பகுதி 2', 1, 12, 5)],
      draw: function (v) { v.a = Math.min(v.a, v.b); v.c = Math.min(v.c, v.d); return svg(360, 170, bar(10, v.a, v.b, B) + bar(96, v.c, v.d, G) + T(180, 82, v.a + '/' + v.b, { w: 700, c: B }) + T(180, 167, v.c + '/' + v.d, { w: 700, c: G })); },
      say: function (v) { var x = v.a * v.d, y = v.c * v.b, m = v.b * v.d / gcd(v.b, v.d); return v.a + '/' + v.b + ' ' + (x > y ? '>' : x < y ? '<' : '=') + ' ' + v.c + '/' + v.d + (v.b !== v.d ? ' &nbsp;·&nbsp; பொதுப் பகுதி ' + m + ': ' + v.a * m / v.b + '/' + m + ', ' + v.c * m / v.d + '/' + m : ''); } },
    { id: 'line', i: '↔️', t: 'எண்கோட்டில் கூட்டல், கழித்தல்', g: 'கணிதம் · தரம் 6–8', q: 'மறை எண்ணைக் கூட்டும்போது அம்பு எந்தப் பக்கம் செல்கிறது? ஏன்?',
      c: [R('a', 'தொடக்கம்', -10, 10, 3), R('b', 'கூட்டும் எண்', -10, 10, -5)],
      draw: function (v) { var s = '', i, X = function (n) { return 180 + n * 8.2; }, e = v.a + v.b; s += L(8, 90, 352, 90); for (i = -20; i <= 20; i++) { s += L(X(i), i % 5 ? 86 : 82, X(i), i % 5 ? 94 : 98); if (i % 5 === 0) s += T(X(i), 116, i, { z: 12 }); }
        if (v.b) { var d = v.b > 0 ? 1 : -1, m = (X(v.a) + X(e)) / 2; s += '<path d="M' + X(v.a) + ' 84 Q' + m + ' ' + (84 - 14 - Math.abs(v.b) * 4) + ' ' + X(e) + ' 84" fill="none" stroke="' + (d > 0 ? G : O) + '" stroke-width="3"/><path d="M' + X(e) + ' 86 l' + (-d * 9) + ' -4 l' + (d * 2) + ' -7z" fill="' + (d > 0 ? G : O) + '"/>' + T(m, 24, (v.b > 0 ? '+' : '−') + Math.abs(v.b), { w: 700, c: d > 0 ? G : O }); }
        return svg(360, 125, s + '<circle cx="' + X(v.a) + '" cy="90" r="5" fill="' + B + '"/><circle cx="' + X(e) + '" cy="90" r="6" fill="' + Y + '" stroke="#14213D"/>'); },
      say: function (v) { var n = function (x) { return x < 0 ? '(−' + -x + ')' : x; }; return n(v.a) + ' + ' + n(v.b) + ' = <b>' + String(v.a + v.b).replace('-', '−') + '</b>'; } },
    { id: 'clock', i: '🕒', t: '12, 24 மணிநேரக் கடிகாரம்', g: 'கணிதம் · தரம் 3–6', q: 'பாடசாலை முடியும் நேரத்தை 24 மணிநேர முறையில் எப்படி எழுதுவீர்கள்?',
      c: [R('h', 'மணி', 0, 23, 13), R('m', 'நிமிடம்', 0, 59, 30)],
      draw: function (v) { var s = '<circle cx="110" cy="110" r="98" fill="#fff" stroke="#14213D" stroke-width="3"/>', i, a, P = function (g, r) { a = (g - 90) * Math.PI / 180; return [110 + r * Math.cos(a), 110 + r * Math.sin(a)]; }, p, q; for (i = 0; i < 60; i++) { p = P(i * 6, 95); q = P(i * 6, i % 5 ? 90 : 85); s += L(p[0], p[1], q[0], q[1], '#14213D', i % 5 ? 1 : 2.5); } for (i = 1; i <= 12; i++) { p = P(i * 30, 73); s += T(p[0], p[1] + 5, i, { z: 15, w: 700 }); }
        p = P((v.h % 12 + v.m / 60) * 30, 46); q = P(v.m * 6, 70); s += L(110, 110, p[0], p[1], B, 6) + L(110, 110, q[0], q[1], O, 4) + '<circle cx="110" cy="110" r="5" fill="#14213D"/>'; var n = v.h < 6 || v.h >= 18;
        return svg(360, 220, s + '<rect x="232" y="62" width="118" height="52" rx="10" fill="#14213D"/>' + T(291, 97, pad(v.h) + ':' + pad(v.m), { z: 28, w: 700, c: '#fff' }) + T(291, 150, n ? '🌙' : '☀️', { z: 28 })); },
      say: function (v) { return '24 மணிநேரம்: <b>' + pad(v.h) + ':' + pad(v.m) + '</b> &nbsp;·&nbsp; 12 மணிநேரம்: <b>' + (v.h % 12 || 12) + ':' + pad(v.m) + ' ' + (v.h < 12 ? 'மு.ப.' : 'பி.ப.') + '</b>'; } },
    { id: 'angle', i: '📐', t: 'கோணங்களின் வகைகள்', g: 'கணிதம் · தரம் 5–8', q: 'வகுப்பறையில் செங்கோணம், கூர்ங்கோணம், விரிகோணம் ஒவ்வொன்றும் எங்கே உள்ளன?',
      c: [R('a', 'கோணம்', 0, 360, 60)],
      draw: function (v) { var r = v.a * Math.PI / 180, cx = 180, cy = 120, x = cx + 100 * Math.cos(r), y = cy - 100 * Math.sin(r), ax = cx + 34 * Math.cos(r), ay = cy - 34 * Math.sin(r), s = ''; if (v.a === 360) s = '<circle cx="180" cy="120" r="34" fill="#F5B50A55" stroke="' + Y + '" stroke-width="3"/>'; else if (v.a === 90) s = '<path d="M180 100h20v20" fill="none" stroke="' + Y + '" stroke-width="3"/>'; else if (v.a) s = '<path d="M' + cx + ' ' + cy + 'H' + (cx + 34) + 'A34 34 0 ' + (v.a > 180 ? 1 : 0) + ' 0 ' + ax + ' ' + ay + 'Z" fill="#F5B50A55" stroke="' + Y + '" stroke-width="3"/>'; return svg(360, 240, s + L(cx, cy, cx + 120, cy, B, 5) + L(cx, cy, x, y, O, 5) + '<circle cx="180" cy="120" r="5" fill="#14213D"/>' + T(30, 30, v.a + '°', { z: 24, w: 700, a: 'start' })); },
      say: function (v) { var a = v.a; return '<b>' + (a === 0 ? 'கோணம் இல்லை' : a < 90 ? 'கூர்ங்கோணம்' : a === 90 ? 'செங்கோணம்' : a < 180 ? 'விரிகோணம்' : a === 180 ? 'நேர்கோணம்' : a < 360 ? 'பின்வளைகோணம்' : 'முழுச் சுற்று') + '</b>'; } },
    { id: 'graph', i: '📈', t: 'நேர்கோட்டு வரைபு y = mx + c', g: 'கணிதம் · தரம் 9–11', q: 'c ஐ மட்டும் மாற்றினால் கோட்டுக்கு என்ன நடக்கும்? m ஐ மட்டும் மாற்றினால்?',
      c: [R('m', 'படித்திறன் m', -4, 4, 1, 0.5), R('c', 'வெட்டுத்துண்டு c', -5, 5, 2)],
      draw: function (v) { var s = '', i, X = function (n) { return 130 + n * 20; }, Q = function (n) { return 130 - n * 20; }; for (i = -6; i <= 6; i++) { s += L(X(i), 10, X(i), 250, '#d5ddec', 1) + L(10, Q(i), 250, Q(i), '#d5ddec', 1); if (i && i % 2 === 0) s += T(X(i), 144, i, { z: 10 }) + T(122, Q(i) + 4, i, { z: 10 }); } s += L(8, 130, 252, 130) + L(130, 8, 130, 252) + T(248, 124, 'x') + T(140, 18, 'y');
        s += '<clipPath id="vgc"><rect x="10" y="10" width="240" height="240"/></clipPath>' + L(X(-7), Q(-7 * v.m + v.c), X(7), Q(7 * v.m + v.c), O, 3.5, 'clip-path="url(#vgc)"'); if (Math.abs(v.c) <= 6) s += '<circle cx="130" cy="' + Q(v.c) + '" r="5" fill="' + B + '"/>'; return svg(260, 260, s); },
      say: function (v) { var m = v.m === 1 ? 'x' : v.m === -1 ? '−x' : v.m === 0 ? '' : String(v.m).replace('-', '−') + 'x', c = v.c ? (m ? (v.c > 0 ? ' + ' : ' − ') + Math.abs(v.c) : String(v.c).replace('-', '−')) : m ? '' : '0'; return '<b>y = ' + m + c + '</b> &nbsp;·&nbsp; y அச்சை (0, ' + String(v.c).replace('-', '−') + ') இல் வெட்டும்'; } },
    { id: 'matter', i: '🧊', t: 'திண்மம், திரவம், வாயு – துணிக்கைகள்', g: 'விஞ்ஞானம் · தரம் 6–8', q: 'வெப்பநிலை கூடும்போது துணிக்கைகளின் அசைவுக்கும் இடைவெளிக்கும் என்ன நடக்கிறது?', live: 1,
      c: [R('t', 'நீரின் வெப்பநிலை (°C)', -20, 120, -10)],
      draw: function (v, k) { var s = '<rect x="20" y="10" width="320" height="180" rx="8" fill="#fff" stroke="#14213D" stroke-width="3"/>', i, st = v.t < 0 ? 0 : v.t < 100 ? 1 : 2, x, y, z = (k || 0) / 1000, c = [B, '#1aa3c4', O][st], h; for (i = 0; i < 40; i++) { h = (i * 7919 % 97) / 97;
          if (st === 0) { var a = 0.8 + (v.t + 20) / 14; x = 90 + (i % 10) * 20 + a * Math.sin(z * 14 + i); y = 118 + Math.floor(i / 10) * 20 + a * Math.cos(z * 13 + i * 2); }
          else if (st === 1) { x = 180 + 140 * Math.sin(z * (0.25 + v.t / 260) * (0.6 + h) + i * 1.7); y = 180 - 8 - (i % 5) * 17 - 5 * Math.sin(z * 2 + i); }
          else { var W = 300, H = 160, p = z * (70 + v.t * 0.5) * (0.6 + h); x = 30 + Math.abs((p + i * 53) % (2 * W) - W); y = 20 + Math.abs((p * 0.8 + i * 37) % (2 * H) - H); }
          s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="8" fill="' + c + '" fill-opacity=".85"/>'; } return svg(360, 200, s); },
      say: function (v) { return v.t < 0 ? '<b>திண்மம் (பனிக்கட்டி)</b> – நெருக்கமாக, ஒழுங்காக; இருந்த இடத்திலேயே அதிரும்' : v.t === 0 ? '<b>0 °C – உருகுநிலை</b>: பனிக்கட்டி நீராகும்' : v.t < 100 ? '<b>திரவம் (நீர்)</b> – நெருக்கமாக, ஒழுங்கின்றி; ஒன்றன்மேல் ஒன்று வழுக்கும்' : v.t === 100 ? '<b>100 °C – கொதிநிலை</b>: நீர் ஆவியாகும்' : '<b>வாயு (நீராவி)</b> – வெகு தொலைவில்; எல்லாப் பக்கமும் வேகமாக அசையும்'; } },
    { id: 'circuit', i: '💡', t: 'எளிய மின்சுற்று', g: 'விஞ்ஞானம் · தரம் 6–10', q: 'கலங்களைக் கூட்டினால் ஒளிர்வு என்ன ஆகும்? குமிழ்களைத் தொடராகக் கூட்டினால்?',
      c: [R('n', 'உலர் கலங்கள் (1.5 V)', 1, 4, 2), R('b', 'தொடராக உள்ள குமிழ்கள்', 1, 3, 1), R('s', 'ஆளி (0 திறந்தது · 1 மூடியது)', 0, 1, 1)],
      draw: function (v) { var s = '<rect x="50" y="50" width="260" height="130" fill="none" stroke="#14213D" stroke-width="3"/>', i, p = v.s ? Math.min(1, Math.pow(v.n / v.b, 2) / 9 + 0.12) : 0, x, w = v.n * 34; s += '<rect x="' + (180 - w / 2 - 2) + '" y="170" width="' + (w + 4) + '" height="20" fill="#eef1f6"/>'; for (i = 0; i < v.n; i++) { x = 180 - w / 2 + i * 34; s += '<rect x="' + x + '" y="168" width="28" height="24" rx="3" fill="' + Y + '" stroke="#14213D"/><rect x="' + (x + 28) + '" y="175" width="5" height="10" fill="#14213D"/>'; }
        for (i = 0; i < v.b; i++) { x = 180 + (i - (v.b - 1) / 2) * 76; if (p) s += '<circle cx="' + x + '" cy="50" r="' + (22 + p * 22) + '" fill="' + Y + '" fill-opacity="' + (p * 0.55).toFixed(2) + '"/>'; s += '<circle cx="' + x + '" cy="50" r="18" fill="' + (p ? 'rgba(255,214,60,' + (0.25 + p * 0.75).toFixed(2) + ')' : '#fff') + '" stroke="#14213D" stroke-width="2.5"/>' + L(x - 12, 38, x + 12, 62) + L(x - 12, 62, x + 12, 38); }
        s += '<rect x="302" y="92" width="16" height="46" fill="#eef1f6"/><circle cx="310" cy="92" r="4"/><circle cx="310" cy="138" r="4"/>' + (v.s ? L(310, 92, 310, 138, G, 4) : L(310, 138, 334, 100, O, 4)); return svg(360, 205, s); },
      say: function (v) { return v.s ? 'மொத்த அழுத்தம் <b>' + (v.n * 1.5) + ' V</b> &nbsp;·&nbsp; ஒரு குமிழுக்கு <b>' + (v.n * 1.5 / v.b).toFixed(2).replace(/\.?0+$/, '') + ' V</b>' : '<b>சுற்று திறந்துள்ளது</b> – மின்னோட்டம் இல்லை, குமிழ் ஒளிராது'; } }
  ];
  var timer = 0;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function url(x) { return GPNav.LINK + '#/viz/' + x.id; }
  function view(env, id) {
    cancelAnimationFrame(timer); var x = V.filter(function (y) { return y.id === id; })[0];
    return x ? one(env, x) : list(env);
  }
  function list(env) {
    env.app.innerHTML = env.bar('🎮 ஊடாடும் காட்சிகள்') + '<div class="settings"><p class="small">விரலால் நகர்த்திப் பாருங்கள். இணையம் இல்லாமலும் இயங்கும். வகுப்பறைத் திரையிலும் மாணவர் தொலைபேசியிலும் பயன்படுத்தலாம்.</p><div class="plist">' + V.map(function (x) {
      return '<a class="prow" href="#/viz/' + x.id + '"><i style="font-size:1.6rem">' + x.i + '</i><span><b>' + x.t + '</b><small>' + x.g + '</small></span><em>›</em></a>'; }).join('') + '</div></div>'; env.wireBar();
  }
  function one(env, x) {
    var v = {}; x.c.forEach(function (c) { v[c.k] = c.v; });
    env.app.innerHTML = env.bar(x.i + ' ' + x.t, '<button class="ib" id="vzS">🔗 மாணவருக்கு அனுப்பு</button>') + '<div class="settings viz"><p class="small muted">' + x.g + '</p><div class="vzb" id="vzD"></div><p class="vzs" id="vzT" aria-live="polite"></p>' + x.c.map(function (c) {
      return '<div class="vzc"><label for="vz_' + c.k + '">' + c.t + ' <output id="vo_' + c.k + '"></output></label><div><button type="button" data-k="' + c.k + '" data-d="-1" aria-label="குறை">−</button><input type="range" id="vz_' + c.k + '" min="' + c.a + '" max="' + c.b + '" step="' + c.s + '" value="' + c.v + '"><button type="button" data-k="' + c.k + '" data-d="1" aria-label="கூட்டு">+</button></div></div>'; }).join('') + '<p class="vzq">🤔 ' + x.q + '</p><a class="btn" href="#/viz">🎮 மற்றக் காட்சிகள்</a></div>';
    env.wireBar();
    var D = document.getElementById('vzD'), S = document.getElementById('vzT');
    function show() { D.innerHTML = x.draw(v, performance.now()); S.innerHTML = x.say(v); x.c.forEach(function (c) { var e = document.getElementById('vz_' + c.k); if (+e.value !== v[c.k]) e.value = v[c.k]; document.getElementById('vo_' + c.k).textContent = String(v[c.k]).replace('-', '−'); }); }
    x.c.forEach(function (c) { document.getElementById('vz_' + c.k).oninput = function () { v[c.k] = +this.value; show(); }; });
    env.app.querySelector('.viz').onclick = function (e) { var b = e.target.closest('[data-d]'); if (!b) return; var c = x.c.filter(function (y) { return y.k === b.dataset.k; })[0]; v[c.k] = Math.max(c.a, Math.min(c.b, v[c.k] + b.dataset.d * c.s)); show(); };
    document.getElementById('vzS').onclick = function () { GPNav.send(x.t, x.i + ' ' + x.t + ' – நகர்த்திப் பார்த்துக் கற்றுக்கொள்ளுங்கள்:', url(x), env.toast); };
    show();
    if (x.live && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) (function tick(k) { if (!document.body.contains(D)) return; D.innerHTML = x.draw(v, k); timer = requestAnimationFrame(tick); })(performance.now());
  }
  /* which visuals belong to a lesson: its words decide; without words, the subject and grade */
  var KEY = { frac: /^(?!.*அட்சரகணித).*பின்ன(ம்|ங்|த்)/, line: /திசைகொண்ட|எண்கோ(டு|ட்)|மறை எண்|நிறைவெண்/, clock: /கடிகார|நேரம் (வாசி|காட்)|24 மணி/, angle: /கோணம்|கோணங்கள்|முக்கோண/, graph: /நேர்கோட்டு வரைபு|படித்திறன்|சார்புகளின் வரைபு|வரைபுகள்/, matter: /திண்ம.*(திரவ|வாயு)|சடப்பொருளின் நிலை|துணிக்கை|நிலை மாற்ற/, circuit: /மின்சுற்று|மின் சுற்று|மின்குமிழ்|உலர் ?கல|மின்னோட்ட/ };
  function match(subject, grade, words) {
    return V.filter(function (x) {
      if (x.g.split(' · ')[0] !== String(subject).trim() && !/சுற்றாடல்/.test(subject)) return false;
      if (words) return KEY[x.id].test(words);
      var r = x.g.match(/(\d+)–(\d+)/); return x.g.split(' · ')[0] === subject && +grade >= +r[1] && +grade <= +r[2];
    });
  }
  return { view: view, match: match };
})();
