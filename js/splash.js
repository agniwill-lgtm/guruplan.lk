/* GuruPlan splash – the pen writes the «G», the disc pops, the book opens (from the prototype). Once per session; tap to skip. */
(function () {
  'use strict';
  try { if (sessionStorage.getItem('gp.splash')) return; sessionStorage.setItem('gp.splash', '1'); } catch (e) { }
  var C = { b: '#2F6FDB', r: '#E2463A', y: '#F5B50A', g: '#2E9E57' };
  function pt(a, r) { r = r || 38; return [60 + r * Math.cos(a * Math.PI / 180), 60 - r * Math.sin(a * Math.PI / 180)]; }
  function arcCW(a0, a1) { var p = pt(a0), q = pt(a1); return 'M' + p[0].toFixed(2) + ' ' + p[1].toFixed(2) + ' A38 38 0 ' + ((a0 - a1) > 180 ? 1 : 0) + ' 1 ' + q[0].toFixed(2) + ' ' + q[1].toFixed(2); }
  var BOOK = '<path class="pg" d="M58.8 50.5 Q52.5 45.8 46.1 50.25 A17 17 0 0 0 47.0 70.9 Q53.2 67.6 58.8 72 Z" fill="#fff" style="transform-origin:60px 60px"/><path class="pg" d="M61.2 50.5 Q67.5 45.8 73.9 50.25 A17 17 0 0 1 73.0 70.9 Q66.8 67.6 61.2 72 Z" fill="#fff" style="transform-origin:60px 60px"/>';
  var NIB = '<path d="M0 -6.5 L9 -6.5 Q15.5 -3 19 0 Q15.5 3 9 6.5 L0 6.5 Z" fill="' + C.g + '"/><path d="M7.5 0 L19 0" stroke="#fff" stroke-width="1.6"/><circle cx="7.5" r="2" fill="#fff"/>';
  var SEGS = [['y', 360, 254], ['r', 250, 145], ['b', 141, 38]];
  var sp = document.createElement('div');
  sp.id = 'splash';
  sp.innerHTML = '<svg viewBox="0 0 120 120" aria-hidden="true">' +
    '<path id="mp" d="M81 60 L98 60 ' + arcCW(360, 38).replace(/^M[^A]+/, '') + '" fill="none" stroke="none"/>' +
    '<path class="cb" d="M81 60 L104.5 60" stroke="' + C.y + '" stroke-width="12"/>' +
    SEGS.map(function (s) { return '<path class="sg" d="' + arcCW(s[1], s[2]) + '" fill="none" stroke="' + C[s[0]] + '" stroke-width="13"/>'; }).join('') +
    '<circle class="disc" cx="60" cy="60" r="23" fill="' + C.g + '" style="transform-origin:60px 60px"/>' + BOOK +
    '<g class="nib">' + NIB + '</g></svg><div class="wm">Guru<span>Plan</span></div><p class="tag">ஆசிரியரின் திட்டத் துணை</p>';
  document.body.appendChild(sp);
  var L = sp.querySelector('svg'), closed = false;
  function close() { if (closed) return; closed = true; sp.classList.add('out'); setTimeout(function () { sp.remove(); }, 500); }
  function finish() {
    sp.classList.add('done');
    L.querySelectorAll('.sg,.cb').forEach(function (e) { e.style.strokeDashoffset = 0; });
    L.querySelectorAll('.disc,.pg').forEach(function (e) { e.style.transform = 'none'; });
    var p = pt(38); L.querySelector('.nib').setAttribute('transform', 'translate(' + p[0].toFixed(2) + ' ' + p[1].toFixed(2) + ') rotate(52)');
    setTimeout(close, 900);
  }
  sp.addEventListener('click', function () { finish(); close(); });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { finish(); return; }
  var mp = L.querySelector('#mp'), M = mp.getTotalLength(), nib = L.querySelector('.nib'), cb = L.querySelector('.cb');
  var sg = [].slice.call(L.querySelectorAll('.sg')), lens = sg.map(function (e) { return e.getTotalLength(); });
  var k = 0.6632, starts = [17, 17 + 110 * k, 17 + 219 * k];
  [cb].concat(sg).forEach(function (e, i) { var l = i ? lens[i - 1] : 23.5; e.style.strokeDasharray = l; e.style.strokeDashoffset = l; });
  L.querySelectorAll('.disc').forEach(function (e) { e.style.transform = 'scale(0)'; });
  L.querySelectorAll('.pg').forEach(function (e) { e.style.transform = 'scaleX(0)'; });
  var T = 1800, t0 = performance.now();
  function step(now) {
    if (sp.classList.contains('done')) return;
    var t = Math.min(1, (now - t0) / T), e = 1 - Math.pow(1 - t, 2.2), l = e * M;
    cb.style.strokeDashoffset = 23.5 * (1 - Math.min(1, l / 17));
    sg.forEach(function (s, i) { s.style.strokeDashoffset = lens[i] - Math.max(0, Math.min(lens[i], l - starts[i])); });
    var p = mp.getPointAtLength(l), q = mp.getPointAtLength(Math.min(M, l + 0.8)), a = l >= M - 0.9 ? 52 : Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
    nib.setAttribute('transform', 'translate(' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ') rotate(' + a.toFixed(1) + ')');
    if (t < 1) requestAnimationFrame(step);
    else {
      var d = L.querySelector('.disc'); d.style.transition = 'transform .35s cubic-bezier(.3,1.4,.5,1)'; d.style.transform = 'scale(1)';
      setTimeout(function () { L.querySelectorAll('.pg').forEach(function (g) { g.style.transition = 'transform .35s'; g.style.transform = 'scaleX(1)'; }); }, 300);
      setTimeout(finish, 750);
    }
  }
  requestAnimationFrame(step);
})();
