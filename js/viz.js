/* GuruPlan – 🎮 ஊடாடும் காட்சிகள் (#/viz, #/viz/<id>): small visuals to move with a finger, some in 3D. No AI, no internet, nothing stored.
   A link to one visual opens for a student without any set-up. Every visual: draw(v) → SVG, controls = ranges / buttons, a line of maths under it and a question to think about. */
var GPViz = (function () {
  'use strict';
  function R(k, t, a, b, v, s) { return { k: k, t: t, a: a, b: b, v: v, s: s || 1 }; }
  function N(k, t, n, v) { return { k: k, t: t, a: 0, b: n.length - 1, v: v, s: 1, n: n }; }   // a choice of names
  var ICT = 'தகவல் தொடர்பாடல் தொழினுட்பம்', EL = ['ஐதரசன் H', 'ஈலியம் He', 'இலிதியம் Li', 'பெரிலியம் Be', 'போரன் B', 'காபன் C', 'நைதரசன் N', 'ஒட்சிசன் O', 'புளோரின் F', 'நேயன் Ne', 'சோடியம் Na', 'மகனீசியம் Mg', 'அலுமினியம் Al', 'சிலிக்கன் Si', 'பொசுபரசு P', 'கந்தகம் S', 'குளோரீன் Cl', 'ஆகன் Ar', 'பொற்றாசியம் K', 'கல்சியம் Ca'];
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
      say: function (v) { return v.s ? 'மொத்த அழுத்தம் <b>' + (v.n * 1.5) + ' V</b> &nbsp;·&nbsp; ஒரு குமிழுக்கு <b>' + (v.n * 1.5 / v.b).toFixed(2).replace(/\.?0+$/, '') + ' V</b>' : '<b>சுற்று திறந்துள்ளது</b> – மின்னோட்டம் இல்லை, குமிழ் ஒளிராது'; } },
    /* ---- 3D: turned with a finger (drag) ---- */
    { id: 'solid', i: '🧊', t: 'திண்மங்கள் – 3D', g: 'கணிதம் · தரம் 3–11', q: 'முகங்கள் + உச்சிகள் − விளிம்புகள் = ? ஒவ்வொரு தளமுகத் திண்மத்துக்கும் கணக்கிட்டுப் பாருங்கள்.', live: 1, drag: 1, wide: 'திண்ம|முப்பரிமாண|உருளை|கூம்பு|கூம்பக|அரியம்|சதுரமுகி|\\bcube|solid|3 ?d|த்ரீ ?டி',
      c: [N('k', 'திண்மம்', ['சதுரமுகி', 'கனவுரு', 'முக்கோண அரியம்', 'சதுரக் கூம்பகம்', 'நான்முகி', 'உருளை', 'கூம்பு', 'கோளம்'], 0)],
      draw: function (v) { return svg(360, 260, solid(v.k, v.rx, v.ry)); },
      say: function (v) { var d = [[6, 12, 8], [6, 12, 8], [5, 9, 6], [5, 8, 5], [4, 6, 4]][v.k]; return d ? 'முகங்கள் <b>' + d[0] + '</b> &nbsp;·&nbsp; விளிம்புகள் <b>' + d[1] + '</b> &nbsp;·&nbsp; உச்சிகள் <b>' + d[2] + '</b>' : ['<b>2</b> வட்டத் தளமுகங்கள், <b>1</b> வளைமுகம்', '<b>1</b> வட்டத் தளமுகம், <b>1</b> வளைமுகம், <b>1</b> உச்சி', '<b>1</b> வளைமுகம் மட்டும்; விளிம்பும் உச்சியும் இல்லை'][v.k - 5]; } },
    { id: 'atom', i: '⚛️', t: 'அணுவின் அமைப்பு – 3D', g: 'விஞ்ஞானம் · தரம் 9–11', q: 'சோடியம் (11), குளோரீன் (17) ஆகியவற்றின் வெளி ஓட்டில் எத்தனை இலத்திரன்கள்? அதனால் எது இலத்திரனை இழக்கும்?', live: 1, drag: 1, wide: 'அணு|இலத்திரன்|atom|electron',
      c: [R('z', 'அணுவெண் Z', 1, 20, 11)],
      draw: function (v, k) { var e = shells(v.z), s = [], z = (k || 0) / 1000, j, i, a, p, o; for (j = 0; j < e.length; j++) { var r = 42 + j * 24, path = ''; for (a = 0; a <= 48; a++) { p = P3([r * Math.cos(a * Math.PI / 24), 0, r * Math.sin(a * Math.PI / 24)], v.rx, v.ry); path += (a ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); } s.push([-999, '<path d="' + path + '" fill="none" stroke="#9fb0cc" stroke-width="1.4"/>']);
          for (i = 0; i < e[j]; i++) { a = i * 2 * Math.PI / e[j] + z * (1.1 - j * 0.2); p = P3([r * Math.cos(a), 0, r * Math.sin(a)], v.rx, v.ry); o = 1 + p[2] / 400; s.push([p[2], '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (5.5 * o).toFixed(1) + '" fill="' + B + '"/>']); } }
        s.push([0, '<circle cx="180" cy="130" r="20" fill="' + O + '"/>' + T(180, 135, '+' + v.z, { c: '#fff', w: 700 })]); return svg(360, 260, s.sort(function (x, y) { return x[0] - y[0]; }).map(function (x) { return x[1]; }).join('')); },
      say: function (v) { return '<b>' + EL[v.z - 1] + '</b> &nbsp;·&nbsp; இலத்திரன் நிலையமைப்பு <b>' + shells(v.z).join(', ') + '</b>'; } },
    { id: 'moon', i: '🌙', t: 'சந்திரனின் கலைகள்', g: 'விஞ்ஞானம் · தரம் 6–9', q: 'பௌர்ணமியன்று சூரியன், புவி, சந்திரன் எந்த ஒழுங்கில் உள்ளன? அமாவாசையன்று?', wide: 'சந்திர|நிலா|பிறை|பௌர்ணமி|அமாவாசை|moon',
      c: [R('d', 'அமாவாசையிலிருந்து நாட்கள்', 0, 29, 7)],
      draw: function (v) { var a = v.d / 29.5 * 2 * Math.PI, mx = 130 - 74 * Math.cos(a), my = 115 + 74 * Math.sin(a), k = Math.cos(a), R0 = 46, wax = v.d < 14.75, rx = Math.abs(k) * R0;
        var lit = 'M285 ' + (115 - R0) + ' A' + R0 + ' ' + R0 + ' 0 0 ' + (wax ? 1 : 0) + ' 285 ' + (115 + R0) + ' A' + rx.toFixed(1) + ' ' + R0 + ' 0 0 ' + ((k > 0) === wax ? 0 : 1) + ' 285 ' + (115 - R0) + 'Z';
        return svg(360, 230, '<rect width="360" height="230" rx="10" fill="#101a33"/>' + [40, 78, 116, 154, 192].map(function (y) { return L(8, y, 34, y, Y, 3) + '<path d="M34 ' + (y - 5) + 'l9 5-9 5z" fill="' + Y + '"/>'; }).join('') + '<circle cx="130" cy="115" r="74" fill="none" stroke="#4a5b86" stroke-dasharray="3 5"/>' + half(130, 115, 20, '#3f8fe0', '#1b3f6b') + half(mx, my, 10, '#f3f0e2', '#4b4f5e') + T(130, 152, 'புவி', { c: '#c9d6f2', z: 12 }) +
          '<circle cx="285" cy="115" r="' + R0 + '" fill="#2b3350"/><path d="' + lit + '" fill="#f7f2dc"/>' + T(285, 184, 'புவியிலிருந்து', { c: '#c9d6f2', z: 12 }) + T(30, 216, 'சூரிய ஒளி', { c: Y, z: 12, a: 'start' })); },
      say: function (v) { var d = v.d; return '<b>' + (d === 0 || d === 29 ? 'அமாவாசை' : d < 7 ? 'வளர்பிறை' : d < 9 ? 'முதற் கால் (அரைச் சந்திரன்)' : d < 14 ? 'வளர்பிறை (அரைக்கு மேல்)' : d < 16 ? 'பௌர்ணமி' : d < 22 ? 'தேய்பிறை (அரைக்கு மேல்)' : d < 24 ? 'இறுதிக் கால் (அரைச் சந்திரன்)' : 'தேய்பிறை') + '</b> &nbsp;·&nbsp; ஒளிரும் பகுதி ' + Math.round((1 - Math.cos(d / 29.5 * 2 * Math.PI)) * 50) + '%'; } },
    { id: 'wave', i: '🌊', t: 'அலை: வீச்சம், மீடிறன், அலைநீளம்', g: 'விஞ்ஞானம் · தரம் 9–11', q: 'கதி மாறாதிருக்க மீடிறனை இரட்டித்தால் அலைநீளத்துக்கு என்ன நடக்கும்?', live: 1, wide: 'அலை(?!கு)|மீடிறன்|வீச்சம்|ஒலியின்|wave|frequency|sound',
      c: [R('a', 'வீச்சம் (cm)', 1, 6, 4), R('f', 'மீடிறன் (Hz)', 1, 5, 2)],
      draw: function (v, k) { var s = L(10, 100, 350, 100, '#9fb0cc', 1.2, 'stroke-dasharray="4 4"'), d = '', x, z = (k || 0) / 1000, l = 240 / v.f, y = function (x) { return 100 - v.a * 12 * Math.sin((x - 20) / l * 2 * Math.PI - z * v.f * 1.6); }; for (x = 10; x <= 350; x += 3) d += (x > 10 ? 'L' : 'M') + x + ' ' + y(x).toFixed(1); s += '<path d="' + d + '" fill="none" stroke="' + B + '" stroke-width="3.5"/>'; for (x = 40; x <= 340; x += 60) s += '<circle cx="' + x + '" cy="' + y(x).toFixed(1) + '" r="5" fill="' + O + '"/>';
        return svg(360, 215, s + L(20, 192, 20 + l, 192, G, 3) + L(20, 186, 20, 198, G, 3) + L(20 + l, 186, 20 + l, 198, G, 3) + T(Math.max(60, 20 + l / 2), 212, 'அலைநீளம்', { z: 12, c: G })); },
      say: function (v) { return 'கதி 12 cm s⁻¹ &nbsp;·&nbsp; அலைநீளம் = கதி ÷ மீடிறன் = 12 ÷ ' + v.f + ' = <b>' + +(12 / v.f).toFixed(2) + ' cm</b>'; } },
    { id: 'proj', i: '🏏', t: 'எறியத்தின் பாதை', g: 'பௌதிகவியல் · தரம் 12–13', q: 'கிடைவீச்சு மிகக் கூடியதாக இருப்பது எந்தக் கோணத்தில்? 30° க்கும் 60° க்கும் கிடைவீச்சு எப்படி ஒப்பிடுகிறது?', live: 1, wide: 'எறிய|எறிபொருள்|projectile|பந்து எறி',
      c: [R('u', 'தொடக்க வேகம் (m s⁻¹)', 5, 20, 18), R('g', 'கோணம் (°)', 10, 80, 45, 5)],
      draw: function (v, k) { var a = v.g * Math.PI / 180, ux = v.u * Math.cos(a), uy = v.u * Math.sin(a), T0 = 2 * uy / 10, X = function (m) { return 20 + m * 8; }, Q = function (m) { return 180 - m * 8; }, d = '', t, n, tt = ((k || 0) / 1000) % (T0 + 0.6), s = L(10, 180, 352, 180, G, 4); if (tt > T0) tt = T0; for (n = 0; n <= 40; n++) { t = T0 * n / 40; d += (n ? 'L' : 'M') + X(ux * t).toFixed(1) + ' ' + Q(uy * t - 5 * t * t).toFixed(1); } for (n = 10; n <= 40; n += 10) s += L(X(n), 180, X(n), 187) + T(X(n), 201, n + ' m', { z: 11 });
        var x = X(ux * tt), y = Q(uy * tt - 5 * tt * tt), vy = uy - 10 * tt; return svg(360, 208, s + '<path d="' + d + '" fill="none" stroke="#9fb0cc" stroke-width="2" stroke-dasharray="5 5"/>' + L(x, y, x + ux * 2.2, y, B, 3) + L(x, y, x, y - vy * 2.2, O, 3) + '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="7" fill="' + Y + '" stroke="#14213D"/>'); },
      say: function (v) { var a = v.g * Math.PI / 180, uy = v.u * Math.sin(a); return 'கிடைவீச்சு <b>' + (v.u * v.u * Math.sin(2 * a) / 10).toFixed(1) + ' m</b> &nbsp;·&nbsp; உயர்வு <b>' + (uy * uy / 20).toFixed(1) + ' m</b> &nbsp;·&nbsp; நேரம் <b>' + (uy / 5).toFixed(1) + ' s</b> <small>(g = 10 m s⁻²)</small>'; } },
    { id: 'binary', i: '🔢', t: 'இரும எண்கள்', g: ICT + ' · தரம் 6–12', q: '8 பிட்டுகளால் காட்டக்கூடிய மிகப் பெரிய எண் எது? இன்னொரு பிட் சேர்த்தால்?', wide: 'இரும|பைனரி|எண் முறை|binary|\\bbits?\\b',
      c: [R('n', 'தசம எண்', 0, 255, 13)], tap: function (v, e) { var b = e.target.closest('[data-bit]'); if (b) { v.n ^= +b.getAttribute('data-bit'); return true; } },
      draw: function (v) { var s = '', i, w, x; for (i = 0; i < 8; i++) { w = 128 >> i; x = 8 + i * 43.5; var on = v.n & w; s += T(x + 20, 26, w, { z: 13, c: on ? B : '#5b6780', w: 700 }) + '<g data-bit="' + w + '" style="cursor:pointer"><rect x="' + x + '" y="36" width="39" height="66" rx="8" fill="' + (on ? Y : '#fff') + '" stroke="#14213D" stroke-width="2"/>' + T(x + 19.5, 80, on ? 1 : 0, { z: 28, w: 700 }) + '</g>'; } return svg(360, 112, s); },
      say: function (v) { var a = [], i; for (i = 128; i; i >>= 1) if (v.n & i) a.push(i); return (a.length > 1 ? a.join(' + ') + ' = ' : '') + '<b>' + v.n + '</b><sub>10</sub> = <b>' + v.n.toString(2) + '</b><sub>2</sub> &nbsp;·&nbsp; பதினறும எண் <b>' + v.n.toString(16).toUpperCase() + '</b><br><small>பிட்டைத் தொட்டு 0 / 1 ஆக மாற்றலாம்</small>'; } },
    { id: 'logic', i: '🔀', t: 'தர்க்கப் படலைகள்', g: ICT + ' · தரம் 10–12', q: 'இரண்டு ஆளிகளும் மூடினால் மட்டும் எரியும் விளக்குக்கு எந்தப் படலை பொருந்தும்?', wide: 'படலை|தர்க்க|logic|gate',
      c: [N('k', 'படலை', ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR'], 0), R('a', 'உள்ளீடு A', 0, 1, 1), R('b', 'உள்ளீடு B', 0, 1, 0)],
      draw: function (v) { var o = gate(v), n = v.k === 2, c = function (x) { return x ? G : '#8a96ad'; }, s = L(40, n ? 90 : 62, 130, n ? 90 : 62, c(v.a), 5) + T(24, n ? 96 : 68, 'A', { w: 700, z: 18 }) + (n ? '' : L(40, 118, 130, 118, c(v.b), 5) + T(24, 124, 'B', { w: 700, z: 18 })) + L(220, 90, 290, 90, c(o), 5);
        s += '<path d="' + (n ? 'M128 46 L212 90 L128 134Z' : v.k === 0 || v.k === 3 ? 'M128 40 H172 A50 50 0 0 1 172 140 H128Z' : 'M122 40 Q190 40 222 90 Q190 140 122 140 Q148 90 122 40Z') + '" fill="#fff" stroke="#14213D" stroke-width="3"/>' + (v.k === 5 ? '<path d="M112 40 Q138 90 112 140" fill="none" stroke="#14213D" stroke-width="3"/>' : '') + (v.k === 2 || v.k === 3 || v.k === 4 ? '<circle cx="' + (n ? 219 : 229) + '" cy="90" r="7" fill="#fff" stroke="#14213D" stroke-width="3"/>' : '') + T(n ? 152 : 170, 96, ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR'][v.k], { w: 700, z: 15 });
        return svg(360, 180, s + (o ? '<circle cx="316" cy="90" r="36" fill="' + Y + '" fill-opacity=".35"/>' : '') + '<circle cx="316" cy="90" r="24" fill="' + (o ? Y : '#fff') + '" stroke="#14213D" stroke-width="3"/>' + T(316, 98, o, { z: 22, w: 700 })); },
      say: function (v) { return (v.k === 2 ? 'NOT ' + v.a : v.a + ' ' + ['AND', 'OR', '', 'NAND', 'NOR', 'XOR'][v.k] + ' ' + v.b) + ' = <b>' + gate(v) + '</b><br><small>' + ['இரண்டும் 1 ஆயின் மட்டும் 1', 'ஒன்றாவது 1 ஆயின் 1', 'உள்ளீட்டுக்கு எதிரானது (B பயன்படாது)', 'AND இன் எதிர்', 'OR இன் எதிர்', 'இரண்டும் வேறுபட்டால் 1'][v.k] + '</small>'; } }
  ];
  /* small 3D: turn by rx, ry (radians), light perspective, painter's order */
  function P3(p, rx, ry) { var x = p[0] * Math.cos(ry) + p[2] * Math.sin(ry), z = -p[0] * Math.sin(ry) + p[2] * Math.cos(ry), y = p[1] * Math.cos(rx) - z * Math.sin(rx), w; z = p[1] * Math.sin(rx) + z * Math.cos(rx); w = 520 / (520 - z); return [180 + x * w, 130 - y * w, z]; }
  function solid(k, rx, ry) {
    var V3 = [], F = [], i, j, n = 28, a, h = 72, curved = k > 4;
    function box(a, b, c) { V3 = [[-a, -b, -c], [a, -b, -c], [a, b, -c], [-a, b, -c], [-a, -b, c], [a, -b, c], [a, b, c], [-a, b, c]]; F = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]]; }
    if (k === 0) box(62, 62, 62); else if (k === 1) box(92, 44, 56);
    else if (k === 2) { V3 = [[-58, -46, -78], [58, -46, -78], [0, 56, -78], [-58, -46, 78], [58, -46, 78], [0, 56, 78]]; F = [[0, 2, 1], [3, 4, 5], [0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5]]; }
    else if (k === 3) { V3 = [[-66, -52, -66], [66, -52, -66], [66, -52, 66], [-66, -52, 66], [0, 78, 0]]; F = [[0, 1, 2, 3], [1, 0, 4], [2, 1, 4], [3, 2, 4], [0, 3, 4]]; }
    else if (k === 4) { V3 = [[62, 62, 62], [-62, -62, 62], [-62, 62, -62], [62, -62, -62]]; F = [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]]; }
    else if (k === 5 || k === 6) { var lo = [], up = []; for (i = 0; i < n; i++) { a = i * 2 * Math.PI / n; lo.push(i); V3.push([60 * Math.cos(a), -h, 60 * Math.sin(a)]); } for (i = 0; i < n; i++) { a = i * 2 * Math.PI / n; up.push(n + i); V3.push(k === 5 ? [60 * Math.cos(a), h, 60 * Math.sin(a)] : [0, h + 6, 0]); } F.push(lo); if (k === 5) F.push(up.slice().reverse()); for (i = 0; i < n; i++) { j = (i + 1) % n; F.push(k === 5 ? [i, n + i, n + j, j] : [i, n + i, j]); } }
    else { var m = 9, r = 78; n = 20; for (j = 0; j <= m; j++) for (i = 0; i < n; i++) { a = i * 2 * Math.PI / n; var b = j * Math.PI / m; V3.push([r * Math.sin(b) * Math.cos(a), r * Math.cos(b), r * Math.sin(b) * Math.sin(a)]); } for (j = 0; j < m; j++) for (i = 0; i < n; i++) { a = (i + 1) % n; F.push(j === 0 ? [i, (j + 1) * n + a, (j + 1) * n + i] : j === m - 1 ? [j * n + i, j * n + a, (j + 1) * n] : [j * n + i, j * n + a, (j + 1) * n + a, (j + 1) * n + i]); } }
    var Q = V3.map(function (p) { return P3(p, rx, ry); });
    return F.map(function (f, q) {
      var A = Q[f[0]], M = Q[f[1]], C = Q[f[2]], ux = M[0] - A[0], uy = A[1] - M[1], uz = M[2] - A[2], wx = C[0] - A[0], wy = A[1] - C[1], wz = C[2] - A[2], nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      var li = Math.max(0, (-nx * 0.35 + ny * 0.6 + nz * 0.72) / len), z = f.reduce(function (t, i) { return t + Q[i][2]; }, 0) / f.length, flat = curved && f.length > 4, c = curved && !flat ? [47, 111, 219] : [[47, 111, 219], [245, 181, 10], [46, 158, 87], [226, 70, 58], [120, 92, 200], [26, 163, 196]][curved ? 1 : q % 6], g = 0.55 + 0.5 * li, rgb = 'rgb(' + c.map(function (x) { return Math.min(255, Math.round(x * g)); }) + ')';
      return [z, '<path d="M' + f.map(function (i) { return Q[i][0].toFixed(1) + ' ' + Q[i][1].toFixed(1); }).join('L') + 'Z" fill="' + rgb + '" stroke="' + (curved && !flat ? rgb : '#14213D') + '" stroke-width="' + (curved && !flat ? 0.8 : 2) + '" stroke-linejoin="round"/>'];
    }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; }).join('');
  }
  function half(x, y, r, a, b) { return '<path d="M' + x + ' ' + (y - r) + 'A' + r + ' ' + r + ' 0 0 0 ' + x + ' ' + (y + r) + 'Z" fill="' + a + '"/><path d="M' + x + ' ' + (y - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + x + ' ' + (y + r) + 'Z" fill="' + b + '"/>'; }
  function shells(z) { return [2, 8, 8, 2].map(function (c) { var n = Math.min(c, z); z -= n; return n; }).filter(Boolean); }
  function gate(v) { var a = v.a, b = v.b; return [a & b, a | b, 1 - a, 1 - (a & b), 1 - (a | b), a ^ b][v.k]; }
  var timer = 0;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function url(x) { return GPNav.LINK + '#/viz/' + x.id; }
  function view(env, id) {
    cancelAnimationFrame(timer); var x = V.filter(function (y) { return y.id === id; })[0];
    return x ? one(env, x) : list(env);
  }
  function first(x) { var v = { rx: 0.45, ry: 0.6 }; x.c.forEach(function (c) { v[c.k] = c.v; }); return v; }
  function thumb(x) { return x.draw(first(x), 400).replace('role="img"', 'aria-hidden="true"').replace(/vgc/g, 'vgc_' + x.id); }
  function card(x) { return '<a class="vzk" href="#/viz/' + x.id + '"><span>' + thumb(x) + '</span><b>' + x.t + '</b><small>' + x.g + '</small></a>'; }
  function list(env) {
    env.app.innerHTML = env.bar('ஊடாடும் காட்சிகள்') + '<div class="settings"><p class="small">விரலால் நகர்த்திப் பாருங்கள். இணையம் இல்லாமலும் இயங்கும்.</p><div class="vzg">' + V.map(card).join('') + '</div></div>'; env.wireBar();
  }
  function seen(x) { try { var b = JSON.parse(localStorage.getItem('gp.best') || '{}'); if (!b['viz' + x.id]) { b['viz' + x.id] = 1; localStorage.setItem('gp.best', JSON.stringify(b)); } } catch (e) { } }
  function one(env, x) {
    var v = first(x), stu = GPUI.isStudent(), tk = GPUI.taskLink(), calm = GPUI.calm(), held = false, touched = 0;
    env.app.innerHTML = env.bar(x.t, '<button class="ib" id="vzS">' + GPUI.ic('send') + (stu ? ' நண்பருக்கு' : ' மாணவருக்கு அனுப்பு') + '</button>') + '<div class="settings viz"><p class="small muted">' + x.g + (x.drag ? ' · படத்தை விரலால் திருப்புங்கள்' : '') + '</p><div class="vzb' + (x.drag ? ' drag' : '') + '" id="vzD"></div><p class="vzs" id="vzT" aria-live="polite"></p>' + x.c.map(function (c) {
      if (c.n) return '<div class="vzc"><b class="vzl">' + c.t + '</b><div class="vzn" role="group" aria-label="' + c.t + '">' + c.n.map(function (n, i) { return '<button type="button" data-k="' + c.k + '" data-set="' + i + '">' + n + '</button>'; }).join('') + '</div></div>';
      if (c.a === 0 && c.b === 1) return '<div class="vzc vz1"><b class="vzl">' + c.t.split(' (0')[0] + '</b><button type="button" class="tog" role="switch" data-k="' + c.k + '" data-flip="1" aria-label="' + esc(c.t) + '"><i></i></button></div>';
      return '<div class="vzc"><label for="vz_' + c.k + '">' + c.t + ' <output id="vo_' + c.k + '"></output></label><div><button type="button" data-k="' + c.k + '" data-d="-1" aria-label="குறை">−</button><input type="range" id="vz_' + c.k + '" min="' + c.a + '" max="' + c.b + '" step="' + c.s + '" value="' + c.v + '"><button type="button" data-k="' + c.k + '" data-d="1" aria-label="கூட்டு">+</button></div></div>'; }).join('') +
      '<p class="vzq"><b>சிந்தியுங்கள்</b> ' + x.q + '</p>' + (tk ? '<a class="bigbtn gem" style="display:block" href="' + tk + '">பணிக்குத் திரும்பு</a>' : '<a class="btn" href="#/viz">எல்லாக் காட்சிகளும்</a>') + '</div>'; env.wireBar();
    var D = document.getElementById('vzD'), S = document.getElementById('vzT'), W = env.app.querySelector('.viz');
    function show() {
      D.innerHTML = x.draw(v, performance.now()); S.innerHTML = x.say(v);
      x.c.forEach(function (c) { var e = document.getElementById('vz_' + c.k); if (e) { if (+e.value !== v[c.k]) e.value = v[c.k]; document.getElementById('vo_' + c.k).textContent = String(v[c.k]).replace('-', '−'); return; }
        Array.prototype.forEach.call(W.querySelectorAll('[data-k="' + c.k + '"]'), function (b) { if (b.dataset.flip) b.setAttribute('aria-checked', v[c.k] ? 'true' : 'false'); else { b.classList.toggle('on', +b.dataset.set === v[c.k]); b.setAttribute('aria-pressed', +b.dataset.set === v[c.k]); } }); });
    }
    function used() { if (++touched === 1) seen(x); }
    x.c.forEach(function (c) { var e = document.getElementById('vz_' + c.k); if (e) e.oninput = function () { v[c.k] = +this.value; used(); show(); }; });
    W.onclick = function (e) {
      if (x.tap && x.tap(v, e)) { used(); return show(); }
      var b = e.target.closest('button[data-k]'); if (!b) return; var c = x.c.filter(function (y) { return y.k === b.dataset.k; })[0]; used();
      if (b.dataset.set) v[c.k] = +b.dataset.set; else if (b.dataset.flip) v[c.k] = 1 - v[c.k]; else v[c.k] = Math.max(c.a, Math.min(c.b, v[c.k] + b.dataset.d * c.s)); show();
    };
    if (x.drag) {
      var px, py; D.onpointerdown = function (e) { held = true; px = e.clientX; py = e.clientY; used(); try { D.setPointerCapture(e.pointerId); } catch (z) { } };
      D.onpointermove = function (e) { if (!held) return; v.ry += (e.clientX - px) / 90; v.rx = Math.max(-1.5, Math.min(1.5, v.rx + (e.clientY - py) / 90)); px = e.clientX; py = e.clientY; if (calm) show(); };
      D.onpointerup = D.onpointercancel = function () { held = false; };
    }
    document.getElementById('vzS').onclick = function () { GPNav.send(x.t, x.t + ' – நகர்த்திப் பார்த்துக் கற்றுக்கொள்ளுங்கள்:', url(x), env.toast); };
    show();
    if (x.live && !calm) (function tick(k) { if (!document.body.contains(D)) return; if (x.drag && !held && !touched) v.ry += 0.008; D.innerHTML = x.draw(v, k); timer = requestAnimationFrame(tick); })(performance.now());
  }
  /* which visuals belong to a lesson: its words decide; without words, the subject and grade */
  var KEY = { solid: /திண்மங்கள்|திண்ம உரு|முப்பரிமாண/, atom: /அணு(வின்| அமைப்பு|க் கட்டமைப்பு)|(கலவை|மூலகம்).*அணு/, moon: /சந்திர(ன்|னி)|பிறை/, wave: /அலை(கள்|களும்|யின்|நீளம்)|மீடிறன்/, proj: /எறிய(ம்|த்|ங்)|எறிபொருள்/, binary: /இரும|எண் முறை/, logic: /படலை(கள்)?/, frac: /^(?!.*அட்சரகணித).*பின்ன(ம்|ங்|த்)/, line: /திசைகொண்ட|எண்கோ(டு|ட்)|மறை எண்|நிறைவெண்/, clock: /கடிகார|நேரம் (வாசி|காட்)|24 மணி/, angle: /கோணம்|கோணங்கள்|முக்கோண/, graph: /நேர்கோட்டு வரைபு|படித்திறன்|சார்புகளின் வரைபு|வரைபுகள்/, matter: /திண்ம.*(திரவ|வாயு)|சடப்பொருளின் நிலை|துணிக்கை|நிலை மாற்ற/, circuit: /மின்சுற்று|மின் சுற்று|மின்குமிழ்|உலர் ?கல|மின்னோட்ட/ };
  function match(subject, grade, words) {
    return V.filter(function (x) {
      if (x.g.split(' · ')[0] !== String(subject).trim() && !/சுற்றாடல்/.test(subject)) return false;
      if (words) return KEY[x.id].test(words);
      var r = x.g.match(/(\d+)–(\d+)/); return x.g.split(' · ')[0] === subject && +grade >= +r[1] && +grade <= +r[2];
    });
  }
  /* does a sentence typed or spoken by someone ask for this one? (wider words than KEY) */
  function hit(id, t) { var x = get(id); return !!x && (KEY[id].test(t) || !!x.wide && new RegExp(x.wide).test(t)); }
  function get(id) { return V.filter(function (y) { return y.id === id; })[0]; }
  return { view: view, match: match, get: get, hit: hit, card: card, all: function () { return V; } };
})();
