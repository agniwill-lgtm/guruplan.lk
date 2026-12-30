/* GuruPlan – figure engine (fig v1.2)
   chart (bar | line | pie) · diagram (12 templates) · image (picture bank) · textbook (figure ref + QR)
   Every figure returns an HTML string: <figure class="fig">…</figure>. bw = black & white. */
var GPFig = (function () {
  'use strict';
  var uid = 0;
  var COL = ['#2F6FDB', '#E2463A', '#F5B50A', '#2E9E57', '#8E5CD9', '#14A3A3', '#E07B24', '#6B7A99'];
  var GREY = ['#333', '#777', '#aaa', '#555', '#999', '#ccc', '#444', '#888'];
  var NAMES = { cell: 'மின்கலம்', battery: 'மின்கலவடுக்கு', switch: 'ஆளி', bulb: 'மின்குமிழ்', ammeter: 'அம்பியர்மானி',
    voltmeter: 'வோல்ற்றுமானி', resistor: 'தடையி', rheostat: 'மாறுந்தடையி', led: 'LED', buzzer: 'இசைவொலிப்பான்', fuse: 'உருகி', motor: 'மோட்டர்' };

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function f1(n) { return Math.round(n * 10) / 10; }
  function svgOpen(w, h, cls) {
    var id = 'f' + (++uid);
    return { id: id, s: '<svg xmlns="http://www.w3.org/2000/svg" class="figsvg ' + (cls || '') + '" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" font-size="13">' +
      '<defs><marker id="' + id + 'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker>' +
      '<pattern id="' + id + 'h0" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#fff"/><path d="M0 6L6 0" stroke="#000" stroke-width="1"/></pattern>' +
      '<pattern id="' + id + 'h1" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#fff"/><circle cx="3" cy="3" r="1.1" fill="#000"/></pattern>' +
      '<pattern id="' + id + 'h2" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#fff"/><path d="M0 3H6M3 0V6" stroke="#000" stroke-width=".8"/></pattern>' +
      '<pattern id="' + id + 'h3" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#fff"/><path d="M0 0L6 6" stroke="#000" stroke-width="1"/></pattern>' +
      '</defs>' };
  }
  // fill i for series / slices: colour, or grey + pattern in B&W
  function fill(sv, i, bw) {
    if (!bw) return COL[i % COL.length];
    var k = i % 6;
    if (k === 0) return '#555';
    if (k === 1) return '#bbb';
    return 'url(#' + sv.id + 'h' + ((k - 2) % 4) + ')';
  }
  function T(x, y, s, o) {
    o = o || {};
    return '<text x="' + f1(x) + '" y="' + f1(y) + '"' + (o.a ? ' text-anchor="' + o.a + '"' : '') + (o.fs ? ' font-size="' + o.fs + '"' : '') +
      (o.w ? ' font-weight="' + o.w + '"' : '') + (o.rot ? ' transform="rotate(' + o.rot + ' ' + f1(x) + ' ' + f1(y) + ')"' : '') +
      (o.fill ? ' fill="' + o.fill + '"' : '') + ' dominant-baseline="' + (o.db || 'middle') + '">' + esc(s) + '</text>';
  }
  function L(x1, y1, x2, y2, o) {
    o = o || {};
    return '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" stroke="' + (o.c || 'currentColor') + '" stroke-width="' + (o.w || 1.5) + '"' +
      (o.dash ? ' stroke-dasharray="' + o.dash + '"' : '') + (o.arrow ? ' marker-end="url(#' + o.arrow + 'a)"' : '') + (o.arrow2 ? ' marker-start="url(#' + o.arrow2 + 'a)"' : '') + '/>';
  }
  // wrap Tamil/English text into lines of ~max chars (by grapheme-ish width)
  function wrap(s, max) {
    s = String(s); if (s.length <= max) return [s];
    var words = s.split(/\s+/), out = [], cur = '';
    words.forEach(function (w) { if ((cur + ' ' + w).trim().length > max && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
    if (cur) out.push(cur); return out;
  }
  function TW(x, y, s, max, o) { // multi-line centred text
    var ls = wrap(s, max), lh = (o && o.lh) || 15, y0 = y - (ls.length - 1) * lh / 2, r = '';
    ls.forEach(function (l, i) { r += T(x, y0 + i * lh, l, o); });
    return r;
  }
  function nice(max) {
    if (max <= 0) return { step: 1, top: 1 };
    var raw = max / 5, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    var step = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
    return { step: step, top: Math.ceil(max / step) * step };
  }
  function wrapFig(inner, fig, cls) {
    return '<figure class="fig ' + (cls || '') + '">' + inner + (fig.caption ? '<figcaption>' + esc(fig.caption) + '</figcaption>' : '') + '</figure>';
  }

  /* ---------------- charts ---------------- */
  function chart(fig, bw) {
    var kind = fig.chart || 'bar', data = fig.data || [];
    if (kind === 'pie') return pie(fig, bw);
    var W = 520, H = 300, ml = 62, mr = 20, mt = fig.title ? 34 : 16, mb = 58;
    var sv = svgOpen(W, H, 'chart'), s = sv.s;
    var pw = W - ml - mr, ph = H - mt - mb;
    var vals = data.map(function (d) { return +d[1]; });
    var mn = Math.min(0, Math.min.apply(null, vals)), mx = Math.max.apply(null, vals);
    var n = nice(mx - mn), top = mn + n.top;
    function Y(v) { return mt + ph - (v - mn) / (top - mn) * ph; }
    if (fig.title) s += T(W / 2, 16, fig.title, { a: 'middle', w: 'bold', fs: 14 });
    for (var v = mn; v <= top + 1e-9; v += n.step) {
      s += L(ml, Y(v), ml + pw, Y(v), { c: '#ccc', w: 0.7 }) + T(ml - 6, Y(v), f1(v), { a: 'end', fs: 11 });
    }
    var numericX = kind === 'line' && data.every(function (d) { return typeof d[0] === 'number'; });
    if (kind === 'bar') {
      var bw0 = pw / data.length, bwid = Math.min(54, bw0 * 0.62);
      data.forEach(function (d, i) {
        var cx = ml + bw0 * (i + 0.5), y = Y(+d[1]);
        s += '<rect x="' + f1(cx - bwid / 2) + '" y="' + f1(Math.min(y, Y(0))) + '" width="' + f1(bwid) + '" height="' + f1(Math.abs(Y(0) - y)) + '" fill="' + fill(sv, fig.multi ? i : 0, bw) + '" stroke="#000" stroke-width="' + (bw ? 1 : 0.6) + '"/>';
        s += T(cx, y - 8, d[1], { a: 'middle', fs: 11, w: 'bold' });
        s += TW(cx, mt + ph + 16, d[0], Math.max(6, Math.floor(bw0 / 8)), { a: 'middle', fs: 11, lh: 13 });
      });
    } else {
      var xs = data.map(function (d) { return +d[0]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
      var X = numericX ? function (i) { return ml + (xs[i] - x0) / ((x1 - x0) || 1) * pw; } : function (i) { return ml + pw * (i + 0.5) / data.length; };
      var pts = data.map(function (d, i) { return f1(X(i)) + ',' + f1(Y(+d[1])); }).join(' ');
      s += '<polyline points="' + pts + '" fill="none" stroke="' + (bw ? '#000' : COL[0]) + '" stroke-width="2.2"/>';
      data.forEach(function (d, i) {
        s += '<circle cx="' + f1(X(i)) + '" cy="' + f1(Y(+d[1])) + '" r="3.6" fill="' + (bw ? '#000' : COL[1]) + '"/>';
        s += T(X(i), mt + ph + 16, d[0], { a: 'middle', fs: 11 });
      });
    }
    s += L(ml, mt, ml, mt + ph, { w: 1.6 }) + L(ml, Y(0), ml + pw, Y(0), { w: 1.6 });
    if (fig.x_label) s += T(ml + pw / 2, H - 10, fig.x_label, { a: 'middle', w: 'bold', fs: 12 });
    if (fig.y_label) s += T(16, mt + ph / 2, fig.y_label, { a: 'middle', w: 'bold', fs: 12, rot: -90 });
    return wrapFig(s + '</svg>', fig, 'f-chart');
  }
  function pie(fig, bw) {
    var data = fig.data || [], W = 520, H = 280, cx = 150, cy = (fig.title ? 150 : 140), r = 110;
    var sv = svgOpen(W, H, 'chart'), s = sv.s, tot = data.reduce(function (a, d) { return a + +d[1]; }, 0) || 1, a0 = -Math.PI / 2;
    if (fig.title) s += T(W / 2, 16, fig.title, { a: 'middle', w: 'bold', fs: 14 });
    data.forEach(function (d, i) {
      var a1 = a0 + (+d[1]) / tot * 2 * Math.PI, large = a1 - a0 > Math.PI ? 1 : 0;
      var p = data.length === 1 ? '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"' :
        '<path d="M' + cx + ' ' + cy + 'L' + f1(cx + r * Math.cos(a0)) + ' ' + f1(cy + r * Math.sin(a0)) + 'A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + f1(cx + r * Math.cos(a1)) + ' ' + f1(cy + r * Math.sin(a1)) + 'Z"';
      s += p + ' fill="' + fill(sv, i, bw) + '" stroke="#000" stroke-width="1"/>';
      var am = (a0 + a1) / 2, pct = Math.round(+d[1] / tot * 1000) / 10;
      s += T(cx + r * 0.62 * Math.cos(am), cy + r * 0.62 * Math.sin(am), pct + '%', { a: 'middle', fs: 11, w: 'bold', fill: bw ? '#000' : '#fff' });
      var ly = 40 + i * 26;
      s += '<rect x="300" y="' + (ly - 8) + '" width="16" height="16" fill="' + fill(sv, i, bw) + '" stroke="#000"/>' + T(324, ly, d[0] + ' (' + d[1] + ')', { fs: 12 });
      a0 = a1;
    });
    return wrapFig(s + '</svg>', fig, 'f-chart');
  }

  /* ---------------- diagrams ---------------- */
  function numberLine(p, sv) {
    var a = +(p.from != null ? p.from : -5), b = +(p.to != null ? p.to : 5), W = 520, H = 80, m = 30, s = '';
    var X = function (v) { return m + (v - a) / (b - a) * (W - 2 * m); };
    s += L(m - 18, 40, W - m + 18, 40, { arrow: sv.id, arrow2: sv.id, w: 1.6 });
    var step = (b - a) > 24 ? Math.ceil((b - a) / 20) : 1;
    for (var v = a; v <= b; v += step) s += L(X(v), 33, X(v), 47) + T(X(v), 62, v, { a: 'middle', fs: 12 });
    (p.marks || []).forEach(function (mk) { s += '<circle cx="' + f1(X(+mk)) + '" cy="40" r="5" fill="currentColor"/>'; });
    (p.labels || []).forEach(function (lb) { if (Array.isArray(lb)) s += T(X(+lb[1]), 20, lb[0], { a: 'middle', w: 'bold' }); });
    return { w: W, h: H, s: s };
  }
  function exprFn(e) {
    var src = String(e).replace(/\s+/g, '').replace(/−/g, '-').replace(/×/g, '*');
    if (!/^[0-9x+\-*/^().]+$/.test(src)) return null;
    src = src.replace(/(\d|\))(?=x|\()/g, '$1*').replace(/x(?=\d|\()/g, 'x*').replace(/\^/g, '**');
    try { var f = new Function('x', 'return ' + src + ';'); f(1); return f; } catch (err) { return null; }
  }
  function coordPlane(p, sv) {
    var xr = p.x || [-5, 5], yr = p.y || [-5, 5], u = Math.min(440 / (xr[1] - xr[0]), 340 / (yr[1] - yr[0]), 34);
    var m = 26, W = (xr[1] - xr[0]) * u + 2 * m, H = (yr[1] - yr[0]) * u + 2 * m, s = '';
    var X = function (v) { return m + (v - xr[0]) * u; }, Y = function (v) { return m + (yr[1] - v) * u; };
    for (var i = xr[0]; i <= xr[1]; i++) s += L(X(i), Y(yr[0]), X(i), Y(yr[1]), { c: '#bbb', w: 0.6 });
    for (var j = yr[0]; j <= yr[1]; j++) s += L(X(xr[0]), Y(j), X(xr[1]), Y(j), { c: '#bbb', w: 0.6 });
    var ox = Math.min(Math.max(0, xr[0]), xr[1]), oy = Math.min(Math.max(0, yr[0]), yr[1]);
    s += L(X(xr[0]) - 10, Y(oy), X(xr[1]) + 14, Y(oy), { arrow: sv.id, w: 1.6 }) + L(X(ox), Y(yr[0]) + 10, X(ox), Y(yr[1]) - 14, { arrow: sv.id, w: 1.6 });
    s += T(X(xr[1]) + 12, Y(oy) + 13, 'x', { fs: 13, w: 'bold' }) + T(X(ox) + 10, Y(yr[1]) - 10, 'y', { fs: 13, w: 'bold' });
    var lab = (xr[1] - xr[0]) > 14 ? 2 : 1;
    for (i = xr[0]; i <= xr[1]; i++) if (i !== 0 && i % lab === 0) s += T(X(i), Y(oy) + 12, i, { a: 'middle', fs: 10 });
    for (j = yr[0]; j <= yr[1]; j++) if (j !== 0 && j % lab === 0) s += T(X(ox) - 5, Y(j), j, { a: 'end', fs: 10 });
    s += T(X(ox) - 5, Y(oy) + 11, 'O', { a: 'end', fs: 10 });
    s += '<clipPath id="' + sv.id + 'c"><rect x="' + X(xr[0]) + '" y="' + Y(yr[1]) + '" width="' + (xr[1] - xr[0]) * u + '" height="' + (yr[1] - yr[0]) * u + '"/></clipPath>';
    (p.lines || []).forEach(function (ln, k) {
      var col = k % 2 ? '#E2463A' : '#2F6FDB', m2 = /^\s*x\s*=\s*(-?[\d.]+)\s*$/.exec(ln), rhs = String(ln).split('=');
      if (m2) { s += L(X(+m2[1]), Y(yr[0]), X(+m2[1]), Y(yr[1]), { c: col, w: 2, cls: 'ln' }); }
      else if (rhs.length === 2 && /^\s*y\s*$/.test(rhs[0])) {
        var fn = exprFn(rhs[1]); if (!fn) return;
        var pts = [];
        for (var t = xr[0]; t <= xr[1] + 1e-9; t += (xr[1] - xr[0]) / 200) pts.push(f1(X(t)) + ',' + f1(Y(fn(t))));
        s += '<polyline clip-path="url(#' + sv.id + 'c)" class="ln" points="' + pts.join(' ') + '" fill="none" stroke="' + col + '" stroke-width="2"/>';
        var xl = xr[1] - (xr[1] - xr[0]) * 0.15, yl = fn(xl);
        if (yl >= yr[0] && yl <= yr[1]) s += T(X(xl) + 4, Y(yl) - 10, ln, { fs: 11, fill: col });
      }
    });
    (p.points || []).forEach(function (pt) {
      s += '<circle cx="' + f1(X(+pt[1])) + '" cy="' + f1(Y(+pt[2])) + '" r="3.8" fill="currentColor"/>' + T(X(+pt[1]) + 6, Y(+pt[2]) - 9, pt[0] + (p.show_xy ? ' (' + pt[1] + ', ' + pt[2] + ')' : ''), { fs: 12, w: 'bold' });
    });
    return { w: W, h: H, s: s };
  }
  function num(v) { var m = /-?\d+(\.\d+)?/.exec(String(v || '')); return m ? +m[0] : null; }
  function triangle(p, sv) {
    var V = p.vertices || ['A', 'B', 'C'], sd = p.sides || {}, ra = p.right_angle;
    function side(a, b) { return sd[a + b] != null ? sd[a + b] : sd[b + a]; }
    var a = num(side(V[1], V[2])), b = num(side(V[0], V[2])), c = num(side(V[0], V[1])); // opposite A, B, C
    var A, B, C;
    if (ra && V.indexOf(ra) >= 0) { // right angle at vertex ra, place it at origin
      var i = V.indexOf(ra), o = V.filter(function (x, k) { return k !== i; });
      var l1 = num(side(ra, o[0])) || 4, l2 = num(side(ra, o[1])) || 3, P = {};
      P[ra] = [0, 0]; P[o[0]] = [0, l1]; P[o[1]] = [l2, 0];
      A = P[V[0]]; B = P[V[1]]; C = P[V[2]];
    } else if (a && b && c && a + b > c && a + c > b && b + c > a) {
      B = [0, 0]; C = [a, 0]; var x = (c * c - b * b + a * a) / (2 * a); A = [x, Math.sqrt(Math.max(0, c * c - x * x))];
    } else { B = [0, 0]; C = [5, 0]; A = [1.8, 3.6]; }
    var pts = [A, B, C], xs = pts.map(function (q) { return q[0]; }), ys = pts.map(function (q) { return q[1]; });
    var mnx = Math.min.apply(null, xs), mxx = Math.max.apply(null, xs), mny = Math.min.apply(null, ys), mxy = Math.max.apply(null, ys);
    var sc = Math.min(380 / ((mxx - mnx) || 1), 230 / ((mxy - mny) || 1)), W = (mxx - mnx) * sc + 120, H = (mxy - mny) * sc + 90;
    var P2 = pts.map(function (q) { return [60 + (q[0] - mnx) * sc, H - 45 - (q[1] - mny) * sc]; });
    var cx = (P2[0][0] + P2[1][0] + P2[2][0]) / 3, cy = (P2[0][1] + P2[1][1] + P2[2][1]) / 3, s = '';
    s += '<polygon points="' + P2.map(function (q) { return f1(q[0]) + ',' + f1(q[1]); }).join(' ') + '" fill="none" stroke="currentColor" stroke-width="2"/>';
    P2.forEach(function (q, k) { var dx = q[0] - cx, dy = q[1] - cy, d = Math.hypot(dx, dy) || 1; s += T(q[0] + dx / d * 16, q[1] + dy / d * 16, V[k], { a: 'middle', w: 'bold', fs: 15 }); });
    [[0, 1], [1, 2], [0, 2]].forEach(function (e) {
      var lb = side(V[e[0]], V[e[1]]); if (lb == null || lb === '') return;
      var mx = (P2[e[0]][0] + P2[e[1]][0]) / 2, my = (P2[e[0]][1] + P2[e[1]][1]) / 2, dx = mx - cx, dy = my - cy, d = Math.hypot(dx, dy) || 1;
      s += T(mx + dx / d * 18, my + dy / d * 18, lb, { a: 'middle', fs: 12 });
    });
    if (ra && V.indexOf(ra) >= 0) {
      var k = V.indexOf(ra), q = P2[k], n1 = P2[(k + 1) % 3], n2 = P2[(k + 2) % 3], z = 13;
      var u1 = [(n1[0] - q[0]) / Math.hypot(n1[0] - q[0], n1[1] - q[1]), (n1[1] - q[1]) / Math.hypot(n1[0] - q[0], n1[1] - q[1])];
      var u2 = [(n2[0] - q[0]) / Math.hypot(n2[0] - q[0], n2[1] - q[1]), (n2[1] - q[1]) / Math.hypot(n2[0] - q[0], n2[1] - q[1])];
      s += '<path d="M' + f1(q[0] + u1[0] * z) + ' ' + f1(q[1] + u1[1] * z) + 'L' + f1(q[0] + (u1[0] + u2[0]) * z) + ' ' + f1(q[1] + (u1[1] + u2[1]) * z) + 'L' + f1(q[0] + u2[0] * z) + ' ' + f1(q[1] + u2[1] * z) + '" fill="none" stroke="currentColor" stroke-width="1.3"/>';
    }
    (p.angles ? Object.keys(p.angles) : []).forEach(function (vn) {
      var k = V.indexOf(vn); if (k < 0) return; var q = P2[k];
      s += T(q[0] + (cx - q[0]) * 0.28, q[1] + (cy - q[1]) * 0.28, p.angles[vn], { a: 'middle', fs: 11 });
    });
    return { w: W, h: H, s: s };
  }
  function angle(p) {
    var deg = +(p.deg || 60), nm = String(p.name || 'ABC'), W = 360, H = 220, B = [70, 180], r = 230, s = '';
    var rad = deg * Math.PI / 180, A = [B[0] + r * Math.cos(-rad), B[1] + r * Math.sin(-rad)], C = [B[0] + r, B[1]];
    if (deg > 90) { B = [200, 180]; A = [B[0] + 160 * Math.cos(-rad), B[1] + 160 * Math.sin(-rad)]; C = [B[0] + 150, B[1]]; }
    var lenA = Math.hypot(A[0] - B[0], A[1] - B[1]); if (A[1] < 18) { var k = (B[1] - 18) / (B[1] - A[1]); A = [B[0] + (A[0] - B[0]) * k, 18]; }
    s += L(B[0], B[1], A[0], A[1], { w: 2 }) + L(B[0], B[1], C[0], C[1], { w: 2 });
    var ar = 34, e = [B[0] + ar * Math.cos(-rad), B[1] + ar * Math.sin(-rad)];
    s += '<path d="M' + (B[0] + ar) + ' ' + B[1] + 'A' + ar + ' ' + ar + ' 0 ' + (deg > 180 ? 1 : 0) + ' 0 ' + f1(e[0]) + ' ' + f1(e[1]) + '" fill="none" stroke="currentColor" stroke-width="1.4"/>';
    if (p.show_deg !== false) s += T(B[0] + (ar + 18) * Math.cos(-rad / 2), B[1] + (ar + 18) * Math.sin(-rad / 2), deg + '°', { a: 'middle', fs: 12 });
    s += T(A[0] + 10, A[1] - 6, nm[0] || 'A', { w: 'bold', fs: 15 }) + T(B[0] - 14, B[1] + 6, nm[1] || 'B', { w: 'bold', fs: 15 }) + T(C[0] + 6, C[1] + 14, nm[2] || 'C', { w: 'bold', fs: 15 });
    return { w: W, h: H + 10, s: s };
  }
  function polygon(p) {
    var n = Math.max(3, +(p.sides || 5)), lb = p.labels || [], W = 300, H = 280, cx = 150, cy = 142, r = 105, s = '', pts = [];
    for (var i = 0; i < n; i++) { var a = -Math.PI / 2 - Math.PI / n + i * 2 * Math.PI / n; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    if (p.regular === false) pts = pts.map(function (q, i) { var k = 1 + ((i * 37) % 5 - 2) * 0.07; return [cx + (q[0] - cx) * k, cy + (q[1] - cy) * k]; });
    s += '<polygon points="' + pts.map(function (q) { return f1(q[0]) + ',' + f1(q[1]); }).join(' ') + '" fill="none" stroke="currentColor" stroke-width="2"/>';
    pts.forEach(function (q, i) { if (lb[i]) s += T(cx + (q[0] - cx) * 1.15, cy + (q[1] - cy) * 1.15, lb[i], { a: 'middle', w: 'bold', fs: 14 }); });
    if (p.side_label) pts.forEach(function (q, i) { var q2 = pts[(i + 1) % n]; s += T(cx + ((q[0] + q2[0]) / 2 - cx) * 1.13, cy + ((q[1] + q2[1]) / 2 - cy) * 1.13, p.side_label, { a: 'middle', fs: 11 }); });
    return { w: W, h: H, s: s };
  }
  function circle(p, sv, bw) {
    var W = 300, H = 270, cx = 150, cy = 135, r = 100, sh = p.show || [], s = '', O = p.centre || 'O';
    function pt(deg) { var a = deg * Math.PI / 180; return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; }
    if (sh.indexOf('sector') >= 0) { var a1 = pt(200), a2 = pt(260); s += '<path d="M' + cx + ' ' + cy + 'L' + f1(a1[0]) + ' ' + f1(a1[1]) + 'A' + r + ' ' + r + ' 0 0 0 ' + f1(a2[0]) + ' ' + f1(a2[1]) + 'Z" fill="' + (bw ? 'url(#' + sv.id + 'h0)' : '#F5B50A55') + '" stroke="currentColor" stroke-width="1.3"/>'; }
    if (sh.indexOf('segment') >= 0) { var b1 = pt(300), b2 = pt(350); s += '<path d="M' + f1(b1[0]) + ' ' + f1(b1[1]) + 'A' + r + ' ' + r + ' 0 0 1 ' + f1(b2[0]) + ' ' + f1(b2[1]) + 'Z" fill="' + (bw ? 'url(#' + sv.id + 'h1)' : '#2E9E5744') + '" stroke="currentColor"/>'; }
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="' + cx + '" cy="' + cy + '" r="3" fill="currentColor"/>' + T(cx - 4, cy + 14, O, { a: 'end', w: 'bold' });
    if (sh.indexOf('diameter') >= 0) { var d1 = pt(160), d2 = pt(340); s += L(d1[0], d1[1], d2[0], d2[1], { w: 1.8 }) + T(d1[0] - 12, d1[1], 'P', { w: 'bold' }) + T(d2[0] + 6, d2[1] + 4, 'Q', { w: 'bold' }); }
    if (sh.indexOf('radius') >= 0 || p.radius) { var r1 = pt(40); s += L(cx, cy, r1[0], r1[1], { w: 1.8 }) + T((cx + r1[0]) / 2 + 8, (cy + r1[1]) / 2 + 6, p.radius || 'r', { fs: 13 }); }
    if (sh.indexOf('chord') >= 0) { var c1 = pt(105), c2 = pt(15); s += L(c1[0], c1[1], c2[0], c2[1], { w: 1.8 }) + T(c1[0] - 6, c1[1] - 10, 'A', { w: 'bold' }) + T(c2[0] + 8, c2[1] - 4, 'B', { w: 'bold' }); }
    if (sh.indexOf('tangent') >= 0) { var t0 = pt(270); s += L(t0[0] - 120, t0[1], t0[0] + 120, t0[1], { w: 1.6 }) + T(t0[0], t0[1] + 14, 'T', { a: 'middle', w: 'bold' }); }
    return { w: W, h: H + 10, s: s };
  }

  /* circuit symbols – horizontal, centred at (x,y); length 56. Vertical = rotated 90° (text kept upright) */
  function sym(kind, x, y, vert, sv) {
    var g = '', t = '', h = 28;
    switch (kind) {
      case 'cell':
        g = L(-28, 0, -5, 0) + L(5, 0, 28, 0) + L(-5, -16, -5, 16, { w: 2 }) + L(5, -8, 5, 8, { w: 4.5 });
        t = T(x + (vert ? 14 : -11), y + (vert ? -11 : -20), '+', { a: 'middle', fs: 13, w: 'bold' }) + T(x + (vert ? 14 : 13), y + (vert ? 13 : -20), '−', { a: 'middle', fs: 13, w: 'bold' });
        break;
      case 'battery':
        g = L(-28, 0, -14, 0) + L(14, 0, 28, 0) + L(-14, -16, -14, 16, { w: 2 }) + L(-6, -8, -6, 8, { w: 4.5 }) + L(-6, 0, 2, 0, { dash: '2 2', w: 1 }) + L(6, -16, 6, 16, { w: 2 }) + L(14, -8, 14, 8, { w: 4.5 });
        break;
      case 'switch':
        g = L(-28, 0, -12, 0) + '<circle cx="-12" cy="0" r="2.6" fill="currentColor"/><circle cx="12" cy="0" r="2.6" fill="none" stroke="currentColor" stroke-width="1.5"/>' + L(-12, 0, 11, -13) + L(14.6, 0, 28, 0);
        break;
      case 'bulb':
        g = L(-28, 0, -13, 0) + L(13, 0, 28, 0) + '<circle r="13" fill="#fff" stroke="currentColor" stroke-width="1.5"/>' + L(-9.2, -9.2, 9.2, 9.2) + L(-9.2, 9.2, 9.2, -9.2);
        break;
      case 'ammeter': case 'voltmeter': case 'motor':
        g = L(-28, 0, -13, 0) + L(13, 0, 28, 0) + '<circle r="13" fill="#fff" stroke="currentColor" stroke-width="1.5"/>';
        t = T(x, y + 1, kind === 'ammeter' ? 'A' : kind === 'voltmeter' ? 'V' : 'M', { a: 'middle', fs: 14, w: 'bold' });
        break;
      case 'resistor': case 'fuse':
        g = L(-28, 0, -16, 0) + L(16, 0, 28, 0) + '<rect x="-16" y="-7" width="32" height="14" fill="#fff" stroke="currentColor" stroke-width="1.5"/>' + (kind === 'fuse' ? L(-16, 0, 16, 0, { w: 1 }) : '');
        break;
      case 'rheostat':
        g = L(-28, 0, -16, 0) + L(16, 0, 28, 0) + '<rect x="-16" y="-7" width="32" height="14" fill="#fff" stroke="currentColor" stroke-width="1.5"/>' + L(-18, 14, 18, -14, { arrow: sv.id, w: 1.3 });
        break;
      case 'led':
        g = L(-28, 0, -9, 0) + L(9, 0, 28, 0) + '<path d="M-9 -9L9 0L-9 9Z" fill="none" stroke="currentColor" stroke-width="1.5"/>' + L(9, -9, 9, 9) + L(2, -12, 10, -20, { arrow: sv.id, w: 1 }) + L(8, -10, 16, -18, { arrow: sv.id, w: 1 });
        break;
      case 'buzzer':
        g = L(-28, 0, -12, 0) + L(12, 0, 28, 0) + '<path d="M-12 0A12 12 0 0 1 12 0Z" fill="#fff" stroke="currentColor" stroke-width="1.5"/>';
        break;
      default:
        g = L(-28, 0, -14, 0) + L(14, 0, 28, 0) + '<rect x="-14" y="-10" width="28" height="20" fill="#fff" stroke="currentColor"/>';
        t = T(x, y, '?', { a: 'middle' });
    }
    return '<g transform="translate(' + f1(x) + ' ' + f1(y) + ')' + (vert ? ' rotate(90)' : '') + '" stroke="currentColor" stroke-width="1.5">' + g + '</g>' + t;
  }
  function circuit(p, sv, fig) {
    var items = (p.items || ['cell', 'switch', 'bulb']).slice(), across = Object.assign({}, p.across || {}), names = fig && fig.show_names;
    // repair legacy JSON: a voltmeter is never in the main loop – move it across the part before it
    var vi = items.indexOf('voltmeter');
    while (vi >= 0) {
      var tgt = items.slice(0, vi).reverse().filter(function (k) { return k !== 'cell' && k !== 'battery' && k !== 'switch' && k !== 'ammeter'; })[0] || 'bulb';
      across.voltmeter = across.voltmeter || tgt; items.splice(vi, 1); vi = items.indexOf('voltmeter');
    }
    var parallel = p.type === 'parallel' && p.branches && p.branches.length;
    var s = '', W, H, pos = {};
    function lab(k, x, y) { return names ? T(x, y, NAMES[k] || k, { a: 'middle', fs: 11 }) : ''; }
    function place(list, x1, x2, y, vert) { // components evenly on a straight wire, return centres
      var n = list.length, out = [], seg = (x2 - x1) / n;
      for (var i = 0; i < n; i++) out.push(x1 + seg * (i + 0.5));
      var w = '', prev = x1;
      out.forEach(function (c) { w += vert ? L(y, prev, y, c - 28) : L(prev, y, c - 28, y); prev = c + 28; });
      w += vert ? L(y, prev, y, x2) : L(prev, y, x2, y);
      return { c: out, wire: w };
    }
    function voltAcross(k, cx, cy) { // voltmeter in parallel above a horizontal component
      var top = cy - 52;
      return L(cx - 34, cy, cx - 34, top) + L(cx + 34, cy, cx + 34, top) + L(cx - 34, top, cx - 28, top) + L(cx + 28, top, cx + 34, top) +
        sym('voltmeter', cx, top, false, sv) + '<circle cx="' + (cx - 34) + '" cy="' + cy + '" r="2.4" fill="currentColor"/><circle cx="' + (cx + 34) + '" cy="' + cy + '" r="2.4" fill="currentColor"/>' + lab('voltmeter', cx, top - 22);
    }
    if (!parallel) {
      var bottom = items.filter(function (k) { return k === 'cell' || k === 'battery'; });
      var top = items.filter(function (k) { return k !== 'cell' && k !== 'battery'; });
      if (!bottom.length) bottom = ['cell'];
      var right = top.length > 4 ? top.splice(4) : [];
      W = Math.max(380, top.length * 92 + 100); H = 230 + (across.voltmeter ? 30 : 0);
      var yT = across.voltmeter ? 92 : 62, yB = H - 50, xL = 50, xR = W - 50;
      var pt = place(top, xL, xR, yT), pb = place(bottom, xL, xR, yB);
      s += pt.wire + pb.wire;
      if (right.length) { var pr = place(right, yT, yB, xR, true); s += pr.wire; pr.c.forEach(function (c, i) { s += sym(right[i], xR, c, true, sv) + lab(right[i], xR + 44, c); }); }
      else s += L(xR, yT, xR, yB);
      s += L(xL, yT, xL, yB);
      top.forEach(function (k, i) { s += sym(k, pt.c[i], yT, false, sv) + lab(k, pt.c[i], yT + 26); pos[k] = pos[k] || [pt.c[i], yT]; });
      bottom.forEach(function (k, i) { s += sym(k, pb.c[i], yB, false, sv) + lab(k, pb.c[i], yB + 28); });
      if (across.voltmeter && pos[across.voltmeter]) s += voltAcross(across.voltmeter, pos[across.voltmeter][0], pos[across.voltmeter][1]);
    } else {
      var br = p.branches, main = items.length ? items : ['cell'];
      var maxb = Math.max.apply(null, br.map(function (b) { return b.length; }));
      W = Math.max(400, maxb * 92 + 160, main.length * 92 + 100);
      var gap = 70 + (across.voltmeter ? 20 : 0), yTop = 50 + (across.voltmeter ? 40 : 0), xL2 = 50, xR2 = W - 50, xl = 110, xr = W - 110;
      H = yTop + gap * (br.length - 1) + 120;
      var yB2 = H - 46;
      br.forEach(function (b, i) {
        var y = yTop + i * gap, pl = place(b, xl, xr, y);
        s += pl.wire + '<circle cx="' + xl + '" cy="' + y + '" r="2.6" fill="currentColor"/><circle cx="' + xr + '" cy="' + y + '" r="2.6" fill="currentColor"/>';
        b.forEach(function (k, j) { s += sym(k, pl.c[j], y, false, sv) + lab(k, pl.c[j], y + 26); if (i === 0 && across.voltmeter === k) s += voltAcross(k, pl.c[j], y); });
      });
      var yLast = yTop + gap * (br.length - 1);
      s += L(xl, yTop, xl, yLast) + L(xr, yTop, xr, yLast);
      var ym = (yTop + yLast) / 2;
      s += L(xL2, ym, xl, ym) + L(xr, ym, xR2, ym) + L(xL2, ym, xL2, yB2) + L(xR2, ym, xR2, yB2);
      var pm = place(main, xL2, xR2, yB2); s += pm.wire;
      main.forEach(function (k, i) { s += sym(k, pm.c[i], yB2, false, sv) + lab(k, pm.c[i], yB2 + 28); });
    }
    return { w: W, h: H, s: s };
  }
  function box(x, y, w, h, txt, sv, bw, i, fs) {
    var fillc = bw ? '#fff' : ['#E8F0FC', '#FDECEA', '#FEF6DC', '#E6F4EC'][i % 4];
    return '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(w) + '" height="' + f1(h) + '" rx="8" fill="' + fillc + '" stroke="currentColor" stroke-width="1.5"/>' +
      TW(x + w / 2, y + h / 2, txt, Math.max(5, Math.floor(w / 9)), { a: 'middle', fs: fs || 13, lh: 15 });
  }
  function chainFlow(p, sv, bw, kind) {
    var it = p.items || [], vert = p.dir === 'v', per = vert ? 1 : Math.min(it.length, 5), rows = vert ? it.length : Math.ceil(it.length / per);
    var bw0 = 112, bh = 50, gx = 40, gy = 40;
    var W = vert ? 260 : per * bw0 + (per - 1) * gx + 30, H = rows * bh + (rows - 1) * gy + 30, s = '', P = [];
    it.forEach(function (t, i) {
      var r = vert ? i : Math.floor(i / per), c = vert ? 0 : i % per;
      if (!vert && r % 2 === 1) c = per - 1 - c; // snake
      var x = vert ? (W - bw0 * 1.4) / 2 : 15 + c * (bw0 + gx), y = 15 + r * (bh + gy), w = vert ? bw0 * 1.4 : bw0;
      P.push([x, y, w]); s += box(x, y, w, bh, t, sv, bw, i);
    });
    for (var i = 0; i < P.length - 1; i++) {
      var a = P[i], b = P[i + 1];
      if (Math.abs(a[1] - b[1]) < 1) { var dir = b[0] > a[0]; s += L(dir ? a[0] + a[2] + 3 : a[0] - 3, a[1] + bh / 2, dir ? b[0] - 3 : b[0] + b[2] + 3, b[1] + bh / 2, { arrow: sv.id, w: 1.8 }); }
      else s += L(a[0] + a[2] / 2, a[1] + bh + 3, b[0] + b[2] / 2, b[1] - 3, { arrow: sv.id, w: 1.8 });
    }
    return { w: W, h: H, s: s };
  }
  function cycle(p, sv, bw) {
    var it = p.items || [], n = it.length || 1, W = 440, H = 340, cx = 220, cy = 170, R = 120, s = '';
    var bw0 = 116, bh = 46;
    for (var i = 0; i < n; i++) {
      var a0 = -Math.PI / 2 + i * 2 * Math.PI / n, a1 = -Math.PI / 2 + (i + 1) * 2 * Math.PI / n, pad = Math.min(0.55, Math.PI / n * 0.62);
      var s0 = [cx + R * Math.cos(a0 + pad), cy + R * Math.sin(a0 + pad)], e0 = [cx + R * Math.cos(a1 - pad), cy + R * Math.sin(a1 - pad)];
      s += '<path d="M' + f1(s0[0]) + ' ' + f1(s0[1]) + 'A' + R + ' ' + R + ' 0 0 1 ' + f1(e0[0]) + ' ' + f1(e0[1]) + '" fill="none" stroke="currentColor" stroke-width="1.8" marker-end="url(#' + sv.id + 'a)"/>';
    }
    it.forEach(function (t, i) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; s += box(cx + R * Math.cos(a) - bw0 / 2, cy + R * Math.sin(a) - bh / 2, bw0, bh, t, sv, bw, i); });
    if (p.centre) s += T(cx, cy, p.centre, { a: 'middle', w: 'bold' });
    return { w: W, h: H, s: s };
  }
  function venn(p, sv, bw) {
    var sets = p.sets || ['A', 'B'], it = p.items || {}, three = sets.length >= 3, W = 440, H = three ? 340 : 260, s = '';
    var C = three ? [[175, 130], [265, 130], [220, 210]] : [[165, 130], [275, 130]], r = three ? 92 : 100;
    s += '<rect x="8" y="8" width="' + (W - 16) + '" height="' + (H - 16) + '" fill="none" stroke="currentColor" stroke-width="1.5"/>' + T(22, 26, p.universal || 'U', { w: 'bold' });
    C.forEach(function (c, i) {
      s += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + r + '" fill="' + (bw ? 'none' : COL[i] + '22') + '" stroke="currentColor" stroke-width="1.8"/>';
      var lx = c[0] + (i === 0 ? -r * 0.75 : i === 1 ? r * 0.75 : 0), ly = c[1] + (i === 2 ? r + 14 : -r * 0.78);
      s += T(lx, ly, sets[i], { a: 'middle', w: 'bold', fs: 15 });
    });
    var reg = three ? { A: [140, 105], B: [300, 105], C: [220, 255], AB: [220, 95], AC: [168, 190], BC: [272, 190], ABC: [220, 158] } : { A: [118, 130], B: [322, 130], AB: [220, 130] };
    reg.out = [W - 40, H - 30];
    Object.keys(it).forEach(function (k) {
      var key = k.replace(/[^A-Z]/g, ''), q = reg[k] || reg[key]; if (!q) return;
      var arr = [].concat(it[k]);
      arr.forEach(function (v, j) { s += T(q[0] + ((j % 2) ? 14 : -14) * (arr.length > 1 ? 1 : 0), q[1] + Math.floor(j / 2) * 16 - (arr.length > 2 ? 8 : 0), v, { a: 'middle', fs: 13 }); });
    });
    return { w: W, h: H, s: s };
  }
  function grid(p) {
    var c = +(p.cols || 16), r = +(p.rows || 8), u = Math.min(30, 480 / c), W = c * u + 2, H = r * u + 2, s = '';
    for (var i = 0; i <= c; i++) s += L(1 + i * u, 1, 1 + i * u, H - 1, { c: '#888', w: i % 5 ? 0.5 : 1 });
    for (var j = 0; j <= r; j++) s += L(1, 1 + j * u, W - 1, 1 + j * u, { c: '#888', w: j % 5 ? 0.5 : 1 });
    return { w: W, h: H, s: s };
  }
  var TPL = { number_line: numberLine, coordinate_plane: coordPlane, triangle: triangle, angle: angle, polygon: polygon, circle: circle, circuit: function (p, sv, bw, fig) { return circuit(p, sv, fig); },
    food_chain: function (p, sv, bw) { return chainFlow(p, sv, bw, 'chain'); }, flow: function (p, sv, bw) { return chainFlow(p, sv, bw, 'flow'); }, cycle: cycle, venn: venn, grid: grid };

  function diagram(fig, bw) {
    var fn = TPL[fig.template];
    if (!fn) return wrapFig('<div class="fig-missing">வரிப்படம்: ' + esc(fig.template) + '</div>', fig);
    var sv = svgOpen(10, 10), r = fn(fig.params || {}, sv, bw, fig) || {};
    var svg = sv.s.replace('viewBox="0 0 10 10" width="10" height="10"', 'viewBox="0 0 ' + f1(r.w) + ' ' + f1(r.h) + '" width="' + f1(r.w) + '" height="' + f1(r.h) + '"');
    var lbl = (fig.labels && fig.labels.length && fig.template !== 'polygon') ? '<div class="fig-labels">' + fig.labels.map(esc).join(' · ') + '</div>' : '';
    return wrapFig(svg + r.s + '</svg>' + lbl, fig, 'f-' + fig.template);
  }

  /* pictures for «image» figures, in this order:
     1) picture bank  data/images/index.json  { "sci-drum": {src:"data/images/sci-drum.svg", labels:{A:[x%,y%]}} }  (library, shared by everyone)
     2) this device   localStorage gp.imgs   { id: {src: "data:image/…"} }  – drawn by ✨ AI (SVG) or a 📷 photo the teacher added
     3) fig.svg        an SVG carried inside the lesson JSON
     4) otherwise a placeholder with «✨ AI வரை» / «📷 படம் சேர்» buttons (not printed) */
  var bank = {}, LOC = 'gp.imgs', pend = {};
  function locAll() { try { return JSON.parse(localStorage.getItem(LOC) || '{}') || {}; } catch (e) { return {}; } }
  function locGet(id) { return id ? locAll()[id] : null; }
  function locSet(id, v) {
    var a = locAll(); if (v) a[id] = v; else delete a[id];
    for (var tries = 0; tries < 30; tries++) {
      try { localStorage.setItem(LOC, JSON.stringify(a)); return true; } catch (e) { // full: drop the oldest photo, keep trying
        var ks = Object.keys(a).filter(function (k) { return k !== id; }); if (!ks.length) return false;
        ks.sort(function (x, y) { return (a[x].t || 0) - (a[y].t || 0); }); delete a[ks[0]];
      }
    }
    return false;
  }
  /* keep only safe SVG: no scripts, no event handlers, no outside links → returned as a data: URL used in <img> (never inline) */
  function cleanSvg(txt) {
    var t = String(txt || ''), a = t.indexOf('<svg'), b = t.lastIndexOf('</svg>');
    if (a < 0 || b < a) return '';
    t = t.slice(a, b + 6);
    if (typeof DOMParser !== 'undefined') {
      var doc = new DOMParser().parseFromString(t, 'image/svg+xml'), root = doc.documentElement;
      if (!root || root.nodeName !== 'svg' || doc.getElementsByTagName('parsererror').length) return '';
      Array.prototype.slice.call(root.querySelectorAll('script,foreignObject,iframe,image,use[href^="http"],a')).forEach(function (n) { n.parentNode.removeChild(n); });
      Array.prototype.slice.call(root.querySelectorAll('*')).concat([root]).forEach(function (n) {
        Array.prototype.slice.call(n.attributes).forEach(function (at) {
          var nm = at.name.toLowerCase(), v = String(at.value || '');
          if (/^on/.test(nm) || ((nm === 'href' || nm === 'xlink:href') && v.charAt(0) !== '#') || /javascript:|url\((?!#)/i.test(v)) n.removeAttribute(at.name);
        });
      });
      if (!root.getAttribute('xmlns')) root.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      if (!root.getAttribute('viewBox')) { var w = parseFloat(root.getAttribute('width')) || 400, h = parseFloat(root.getAttribute('height')) || 300; root.setAttribute('viewBox', '0 0 ' + w + ' ' + h); }
      var vb = String(root.getAttribute('viewBox')).split(/[\s,]+/).map(Number); // intrinsic size for <img>
      if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) { root.setAttribute('width', vb[2]); root.setAttribute('height', vb[3]); }
      t = new XMLSerializer().serializeToString(root);
    } else if (/<script|\bon\w+\s*=|javascript:/i.test(t)) return '';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t);
  }
  function hasArt(fig) { return !!(fig && fig.type === 'image' && ((bank[fig.id] && bank[fig.id].src) || locGet(fig.id) || fig.svg)); }
  function image(fig) {
    var b = bank[fig.id], labs = fig.labels || [], lo = locGet(fig.id);
    if (b && b.src) {
      var ov = labs.map(function (l) { var p = (b.labels || {})[l]; return p ? '<span class="img-lab" style="left:' + p[0] + '%;top:' + p[1] + '%">' + esc(l) + '</span>' : ''; }).join('');
      return wrapFig('<div class="img-wrap"><img src="' + esc(b.src) + '" alt="' + esc(fig.desc || fig.id) + '">' + ov + '</div>', fig, 'f-image');
    }
    var src = lo && lo.src ? lo.src : (fig.svg ? cleanSvg(fig.svg) : '');
    if (src) return wrapFig('<div class="img-wrap" data-imgid="' + esc(fig.id || '') + '"><img src="' + esc(src) + '" alt="' + esc(fig.desc || fig.id) + '">' +
      (lo ? '<button class="figbtn fig-x no-print" type="button" data-figdel="' + esc(fig.id) + '" title="படத்தை மாற்று">↺</button>' : '') + '</div>' +
      (lo && lo.ai ? '<div class="fig-labels no-print">✨ AI வரைந்தது – பாடநூல் படத்துடன் ஒப்பிட்டுச் சரிபார்க்க</div>' : ''), fig, 'f-image');
    if (fig.id) pend[fig.id] = fig;
    return wrapFig('<div class="img-ph" data-imgid="' + esc(fig.id || '') + '"><div class="img-ph-id">🖼 ' + esc(fig.desc || fig.id || '') + '</div>' +
      '<div class="img-ph-say">படத்தை இங்கே ஒட்டுக / வரைக</div>' + (labs.length && labs.every(function (l) { return String(l).length < 3; }) ? '<div class="img-ph-labs">' + labs.map(function (l) { return '<b>' + esc(l) + '</b>'; }).join(' ') + '</div>' : '') +
      (fig.id ? '<div class="figbtns no-print"><button class="figbtn" type="button" data-figai="' + esc(fig.id) + '">✨ AI வரை</button>' +
        '<label class="figbtn">📷 படம் சேர்<input type="file" accept="image/*" data-figup="' + esc(fig.id) + '" hidden></label></div>' +
        '<div class="small no-print figmsg"></div>' : '') + '</div>', fig, 'f-image');
  }
  /* after a picture is added: redraw every figure with that id on the screen */
  function refresh(id) {
    var fig = pend[id] || { type: 'image', id: id };
    Array.prototype.forEach.call(document.querySelectorAll('[data-imgid="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]'), function (el) {
      var f = el.closest('figure.fig'); if (f) f.outerHTML = image(fig);
    });
  }
  function photo(file, id) {
    return new Promise(function (res, rej) {
      var rd = new FileReader();
      rd.onerror = function () { rej(new Error('read')); };
      rd.onload = function () {
        var im = new Image();
        im.onerror = function () { rej(new Error('img')); };
        im.onload = function () {
          var M = 1000, k = Math.min(1, M / Math.max(im.width, im.height)), c = document.createElement('canvas');
          c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
          var url = c.toDataURL('image/jpeg', 0.72);
          if (!locSet(id, { src: url, t: Date.now() })) return rej(new Error('space'));
          res();
        };
        im.src = rd.result;
      };
      rd.readAsDataURL(file);
    });
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('[data-figai]'), d = e.target.closest && e.target.closest('[data-figdel]');
      if (d) { if (confirm('இந்தப் படத்தை நீக்கி மீண்டும் வரையவா / புதிய படம் சேர்க்கவா?')) { var id0 = d.dataset.figdel; locSet(id0, null); refresh(id0); } return; }
      if (!a) return;
      var id = a.dataset.figai, fig = pend[id], box = a.closest('.img-ph'), msg = box && box.querySelector('.figmsg');
      if (!window.GPAI || !GPAI.hasKey()) { if (msg) msg.innerHTML = '🔑 முதலில் Gemini key தேவை – <a href="#/settings">⚙ அமைப்புகள்</a>. அல்லது 📷 படம் சேர்க்கவும்.'; return; }
      a.disabled = true; if (msg) msg.textContent = '⏳ வரைகிறது… (30 வினாடி – 1 நிமிடம்)';
      GPAI.drawFigs([fig]).then(function (n) { if (n) refresh(id); else { a.disabled = false; if (msg) msg.textContent = 'வரைய முடியவில்லை – மீண்டும் அழுத்துக அல்லது 📷 படம் சேர்க்கவும்.'; } },
        function (er) { a.disabled = false; if (msg) msg.textContent = '✗ ' + GPAI.errText(er); });
    });
    document.addEventListener('change', function (e) {
      var inp = e.target; if (!inp || !inp.dataset || !inp.dataset.figup || !inp.files || !inp.files[0]) return;
      var id = inp.dataset.figup, box = inp.closest('.img-ph'), msg = box && box.querySelector('.figmsg');
      photo(inp.files[0], id).then(function () { refresh(id); }, function (er) { if (msg) msg.textContent = er.message === 'space' ? 'சாதனத்தில் இடமில்லை – சிறிய படத்தைத் தெரிக.' : 'படத்தைத் திறக்க முடியவில்லை.'; });
    });
  }
  function textbook(fig, opt) {
    var qr = (opt && opt.qrUrl && window.GPQR) ? GPQR.svg(opt.qrUrl, 56) : '';
    return wrapFig('<div class="tb-ref"><span class="tb-ic">📖</span><span class="tb-t">' + esc(fig.ref || '') + '</span>' + qr + '</div>', fig, 'f-textbook');
  }

  function render(fig, opt) {
    opt = opt || {};
    if (!fig || typeof fig !== 'object') return '';
    try {
      switch (fig.type) {
        case 'chart': return chart(fig, opt.bw);
        case 'diagram': return diagram(fig, opt.bw);
        case 'image': return image(fig);
        case 'textbook': return textbook(fig, opt);
      }
    } catch (e) { console.error(e); return '<div class="fig-missing">படம் வரைய முடியவில்லை (' + esc(fig.type) + ')</div>'; }
    return '';
  }
  return { render: render, bank: bank, setBank: function (b) { Object.keys(b || {}).forEach(function (k) { bank[k] = b[k]; }); }, names: NAMES,
    hasArt: hasArt, cleanSvg: cleanSvg, saveArt: function (id, v) { return locSet(id, v); }, refresh: refresh };
})();
