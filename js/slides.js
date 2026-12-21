/* GuruPlan – 📽 slides for a lesson: built from the lesson plan itself (no AI needed), shown full screen in class,
   downloadable as PowerPoint (.pptx). ✨ with the teacher's key: pictures the lesson names are drawn first. */
var GPSlides = (function () {
  'use strict';
  var PPTX = 'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js';
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function strip(s) { return String(s == null ? '' : s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); }
  function arr(x) { return Array.isArray(x) ? x : x ? [x] : []; }
  function figsIn(o) {
    var out = [];
    (function walk(x) {
      if (!x || typeof x !== 'object') return;
      if (Array.isArray(x)) return x.forEach(walk);
      if (x.type && /^(image|diagram|chart|textbook)$/.test(x.type) && (x.id || x.template || x.data || x.ref || x.desc)) { out.push(x); return; }
      Object.keys(x).forEach(function (k) { if (k !== 'meta') walk(x[k]); });
    })(o);
    return out;
  }

  /* ---------- the deck: [{k, t, sub, pts, fig, q, n}] ---------- */
  function build(meta, L, ctx) {
    var S = [], primary = (meta && meta.format === 'primary-guide') || (L && L.goal != null && !L.topic);
    ctx = ctx || {};
    if (primary) {
      S.push({ k: 'title', t: L.title || '', sub: 'தரம் 1 · ' + (meta.subject || '') + (L.unit_name ? ' · ' + L.unit_name : '') });
      if (L.goal) S.push({ k: 'goal', t: '🎯 இன்று நாம்…', pts: [L.goal] });
      if ((L.vocab || []).length) S.push({ k: 'vocab', t: '🗣 புதிய சொற்கள்', words: L.vocab.slice(0, 8) });
      (L.steps || []).forEach(function (s, i) {
        var f = figsIn(s);
        S.push({ k: 'step', t: (i + 1) + '. ' + (s.label || ''), pts: arr(s.s).slice(0, 4), fig: f[0], n: s.min });
        f.slice(1, 3).forEach(function (g) { S.push({ k: 'pic', t: s.label || '', fig: g }); });
      });
      if (L.home) S.push({ k: 'home', t: '🏠 வீட்டில் பெற்றோருடன்', pts: [L.home] });
      S.push({ k: 'end', t: '👏 நன்று!', sub: 'அடுத்த பாடத்தில் சந்திப்போம்' });
      return S;
    }
    S.push({ k: 'title', t: L.topic || L.topic_short || '', sub: [meta.grade ? 'தரம் ' + meta.grade : '', meta.subject, L.lvl ? 'தேர்ச்சி மட்டம் ' + L.lvl : '', ctx.date || L.date_s || ''].filter(Boolean).join(' · ') });
    if ((L.lo || []).length) S.push({ k: 'goal', t: '🎯 இன்று நாம் கற்பது', pts: L.lo.slice(0, 5) });
    (L.steps || []).forEach(function (s, i) {
      var f = figsIn(s);
      S.push({ k: 'step', t: (i + 1) + '. ' + (s.label || ''), pts: arr(s.s).slice(0, 4), fig: f[0], n: s.min });
      f.slice(1, 3).forEach(function (g) { S.push({ k: 'pic', t: s.label || '', fig: g }); });
    });
    if (L.act) S.push({ k: 'act', t: '🎲 செயற்பாடு', pts: [strip(L.act)] });
    var qs = [];
    (L.att || []).forEach(function (a) { (a.parts || []).forEach(function (p) { (p.qs || []).forEach(function (q) { if (q && q.q) qs.push(q); }); }); });
    if (qs.length) S.push({ k: 'game', t: '🎮 வினா விளையாட்டு', sub: qs.length > 6 ? '6 வினாக்கள் · ஒவ்வொன்றுக்கும் ⏱ 30 வினாடி' : qs.length + ' வினாக்கள் · ஒவ்வொன்றுக்கும் ⏱ 30 வினாடி' });
    qs.slice(0, 6).forEach(function (q, i) { S.push({ k: 'q', t: 'வினா ' + (i + 1), q: q.q, opts: q.opts || q.options || null, fig: figsIn(q)[0] }); });
    if ((L.hw || []).length) S.push({ k: 'home', t: '🏠 வீட்டுவேலை', pts: L.hw.map(strip).slice(0, 4) });
    S.push({ k: 'end', t: '🙏 நன்றி', sub: '' });
    return S;
  }

  function figHtml(f) { return f && window.GPFig ? GPFig.render(f, { bw: false }) : ''; }
  function slideHtml(s, i, n) {
    var body = '';
    if (s.k === 'title' || s.k === 'end' || s.k === 'game') body = '<div class="sl-center"><h1>' + esc(s.t) + '</h1>' + (s.sub ? '<p class="sl-sub">' + esc(s.sub) + '</p>' : '') + (s.k === 'game' ? '<div class="sl-big">🏆</div>' : '') + '</div>';
    else if (s.k === 'vocab') body = '<h2>' + esc(s.t) + '</h2><div class="sl-words">' + s.words.map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('') + '</div>';
    else if (s.k === 'q') body = '<h2>' + esc(s.t) + '</h2><div class="sl-row' + (s.fig ? '' : ' nofig') + '"><div class="sl-txt"><p class="sl-q">' + esc(s.q) + '</p>' +
      (s.opts ? '<ol class="sl-opts" type="a">' + arr(s.opts).map(function (o) { return '<li>' + esc(o) + '</li>'; }).join('') + '</ol>' : '') +
      '<button class="sl-timer" type="button">⏱ 30</button></div>' + (s.fig ? '<div class="sl-fig">' + figHtml(s.fig) + '</div>' : '') + '</div>';
    else body = '<h2>' + esc(s.t) + (s.n ? ' <small>' + esc(s.n) + ' நிமி</small>' : '') + '</h2><div class="sl-row' + (s.fig ? '' : ' nofig') + '">' +
      ((s.pts || []).length ? '<ul class="sl-txt">' + s.pts.map(function (p) { return '<li>' + esc(strip(p)) + '</li>'; }).join('') + '</ul>' : '') +
      (s.fig ? '<div class="sl-fig">' + figHtml(s.fig) + '</div>' : '') + '</div>';
    return '<section class="sl sl-' + s.k + '" data-i="' + i + '">' + body + '<span class="sl-no">' + (i + 1) + ' / ' + n + '</span></section>';
  }

  /* ---------- full-screen presenter ---------- */
  function open(env, meta, L, ctx) {
    var S = build(meta, L, ctx), i = 0, timer = null;
    var ov = document.createElement('div'); ov.className = 'slides'; ov.tabIndex = -1;
    ov.innerHTML = '<div class="sl-stage">' + S.map(function (s, k) { return slideHtml(s, k, S.length); }).join('') + '</div>' +
      '<div class="sl-bar"><button data-a="prev" aria-label="முந்திய">◀</button><button data-a="next" aria-label="அடுத்த">▶</button>' +
      '<span class="sl-sp"></span>' + (window.GPAI && GPAI.hasKey() ? '<button data-a="ai" title="இல்லாத படங்களை AI வரையும்">✨ படங்கள்</button>' : '') +
      '<button data-a="pptx" title="PowerPoint ஆகப் பதிவிறக்கு">📥 PowerPoint</button><button data-a="fs" title="முழுத் திரை">⛶</button><button data-a="x" aria-label="மூடு">✕</button></div>';
    document.body.appendChild(ov); document.body.classList.add('sl-on');
    function show(k) {
      i = Math.max(0, Math.min(S.length - 1, k));
      Array.prototype.forEach.call(ov.querySelectorAll('.sl'), function (el, j) { el.classList.toggle('on', j === i); });
      clearInterval(timer);
    }
    function close() { clearInterval(timer); document.removeEventListener('keydown', key); if (document.fullscreenElement) document.exitFullscreen().catch(function () { }); ov.remove(); document.body.classList.remove('sl-on'); }
    function key(e) {
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); show(i + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); show(i - 1); }
      else if (e.key === 'Escape') close();
    }
    document.addEventListener('keydown', key);
    var x0 = null;
    ov.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    ov.addEventListener('touchend', function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1)); x0 = null; });
    ov.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) { if (e.target.closest('.sl-stage') && !e.target.closest('.figbtns,label,input')) show(i + 1); return; }
      var a = b.dataset.a;
      if (b.classList.contains('sl-timer')) {
        var t = 30; clearInterval(timer); b.classList.add('run'); b.textContent = '⏱ ' + t;
        timer = setInterval(function () { t--; b.textContent = t > 0 ? '⏱ ' + t : '⏰ நேரம் முடிந்தது!'; if (t <= 0) { clearInterval(timer); b.classList.remove('run'); b.classList.add('end'); } }, 1000);
      }
      else if (a === 'prev') show(i - 1);
      else if (a === 'next') show(i + 1);
      else if (a === 'x') close();
      else if (a === 'fs') { if (document.fullscreenElement) document.exitFullscreen().catch(function () { }); else if (ov.requestFullscreen) ov.requestFullscreen().catch(function () { }); }
      else if (a === 'pptx') { b.disabled = true; b.textContent = '⏳…'; pptx(env, meta, L, S, ov).then(function () { env.toast('PowerPoint பதிவிறக்கப்பட்டது ✓'); }, function (er) { env.toast('✗ PowerPoint: ' + (er && er.message || er)); }).then(function () { b.disabled = false; b.textContent = '📥 PowerPoint'; }); }
      else if (a === 'ai') {
        var fs = S.map(function (s) { return s.fig; }).filter(function (f) { return f && f.type === 'image' && f.desc && !(window.GPFig && GPFig.hasArt(f)); });
        if (!fs.length) return env.toast('எல்லாப் படங்களும் ஏற்கனவே உள்ளன ✓');
        b.disabled = true; b.textContent = '⏳ வரைகிறது…';
        GPAI.drawFigs(fs, function () { }).then(function (n) {
          env.toast(n ? '🖼 ' + n + ' படங்கள் வரையப்பட்டன' : 'படங்கள் வரைய முடியவில்லை – 📷 மூலம் சேர்க்கலாம்');
          var st = ov.querySelector('.sl-stage'); st.innerHTML = S.map(function (s, k) { return slideHtml(s, k, S.length); }).join(''); show(i); typeset(ov);
        }, function (er) { env.toast('✗ ' + GPAI.errText(er)); }).then(function () { b.disabled = false; b.textContent = '✨ படங்கள்'; });
      }
    });
    show(0); ov.focus(); typeset(ov);
    return ov;
  }
  function typeset(el) {   // MathJax when it can load; readable plain maths (x², ½, ×) when offline
    if (el.textContent.indexOf('$') < 0) return;
    if (window.GPApp && GPApp.math) GPApp.math(el); else if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([el]).catch(function () { });
  }

  /* ---------- PowerPoint (.pptx), 16:9, pictures as PNG ---------- */
  function loadLib() {
    if (window.PptxGenJS) return Promise.resolve();
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = PPTX; s.onload = function () { res(); }; s.onerror = function () { rej(new Error('இணைய இணைப்பு தேவை')); }; document.head.appendChild(s); });
  }
  function figPng(el) {   // the picture inside a rendered slide → {data, w, h} or null
    if (!el) return Promise.resolve(null);
    var svg = el.querySelector('svg'), img = el.querySelector('img');
    if (img && img.src) return new Promise(function (res) {
      var im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = function () { try { var w = im.naturalWidth || 400, h = im.naturalHeight || 300, k = Math.min(2, 1200 / w), cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k; var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); res({ data: cv.toDataURL('image/png'), w: w, h: h }); } catch (e) { res(null); } };
      im.onerror = function () { res(null); }; im.src = img.src;
    });
    if (svg && window.GPApp && GPApp.svgPng) return GPApp.svgPng(svg).then(function (p) { return { data: 'data:image/png;base64,' + p.b64, w: p.w, h: p.h }; }, function () { return null; });
    return Promise.resolve(null);
  }
  function plain(t) { t = strip(t); return window.GPApp && GPApp.tex2plain ? t.replace(/\$([^$]+)\$/g, function (m, x) { return GPApp.tex2plain(x); }) : t.replace(/\$/g, ''); }
  function pptx(env, meta, L, S, ov) {
    return loadLib().then(function () {
      var secs = ov.querySelectorAll('.sl');
      return Promise.all(S.map(function (s, k) { return figPng(secs[k] && secs[k].querySelector('.sl-fig')); }));
    }).then(function (pics) {
      var p = new PptxGenJS(); p.layout = 'LAYOUT_WIDE'; // 13.33 × 7.5 in
      var F = 'Nirmala UI', W = 13.33;
      S.forEach(function (s, k) {
        var sl = p.addSlide(); sl.background = { color: 'FFFFFF' };
        if (s.k === 'title' || s.k === 'end' || s.k === 'game') {
          sl.background = { color: '1F3A5F' };
          sl.addText(plain(s.t), { x: 0.6, y: 2.2, w: W - 1.2, h: 1.6, fontFace: F, fontSize: 40, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle' });
          if (s.sub) sl.addText(plain(s.sub), { x: 0.6, y: 4.0, w: W - 1.2, h: 0.9, fontFace: F, fontSize: 22, color: 'DDE6F0', align: 'center' });
          return;
        }
        sl.addShape(p.ShapeType.rect, { x: 0, y: 0, w: W, h: 1.05, fill: { color: '1F3A5F' } });
        sl.addText(plain(s.t), { x: 0.5, y: 0.1, w: W - 1, h: 0.85, fontFace: F, fontSize: 28, bold: true, color: 'FFFFFF', valign: 'middle' });
        var pic = pics[k], tw = pic ? 6.4 : W - 1;
        if (s.k === 'vocab') sl.addText(s.words.map(function (w) { return { text: plain(w), options: { breakLine: true } }; }), { x: 0.8, y: 1.4, w: W - 1.6, h: 5.6, fontFace: F, fontSize: 36, bold: true, color: '1F3A5F', align: 'center', valign: 'middle' });
        else if (s.k === 'q') {
          sl.addText(plain(s.q), { x: 0.5, y: 1.4, w: tw, h: 3.2, fontFace: F, fontSize: 26, color: '222222', valign: 'top' });
          if (s.opts) sl.addText(arr(s.opts).map(function (o, j) { return { text: String.fromCharCode(97 + j) + ') ' + plain(o), options: { breakLine: true } }; }), { x: 0.7, y: 4.6, w: tw - 0.2, h: 2.4, fontFace: F, fontSize: 22, color: '333333' });
        } else if ((s.pts || []).length) sl.addText(s.pts.map(function (t) { return { text: plain(t), options: { bullet: true, breakLine: true } }; }), { x: 0.5, y: 1.4, w: tw, h: 5.7, fontFace: F, fontSize: 24, color: '222222', valign: 'top', paraSpaceAfter: 10 });
        if (pic) { var bw = 5.9, bh = 5.6, r = Math.min(bw / pic.w, bh / pic.h), w = pic.w * r, h = pic.h * r; sl.addImage({ data: pic.data, x: 7.1 + (bw - w) / 2, y: 1.35 + (bh - h) / 2, w: w, h: h }); }
        else if (s.fig && s.fig.desc && !(s.pts || []).length) sl.addText('🖼 ' + plain(s.fig.desc), { x: 1, y: 2, w: W - 2, h: 3, fontFace: F, fontSize: 22, color: '666666', align: 'center', valign: 'middle', line: { color: '999999', dashType: 'dash' } });
        sl.addText((k + 1) + ' / ' + S.length, { x: W - 1.6, y: 7.0, w: 1.3, h: 0.4, fontSize: 12, color: '888888', align: 'right' });
      });
      var nm = ('ஸ்லைடு ' + (meta.grade ? 'தரம்' + meta.grade + ' ' : '') + (meta.subject || '') + ' ' + (L.lvl || L.act || '') + ' ' + (L.topic_short || L.title || '')).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
      return p.writeFile({ fileName: nm + '.pptx' });
    });
  }
  return { open: open, build: build };
})();
