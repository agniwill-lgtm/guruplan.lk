/* GuruPlan – app shell: home → list → document (3 taps), settings, files, print/PDF. */
(function () {
  'use strict';
  var R = GPRender, TM = GPTerm, esc = R.esc, pad = R.pad;
  var $ = function (s) { return document.querySelector(s); };
  var app = $('#app'), lib = { lessons: [], schemes: [] }, builtin = [], cache = {}, st = TM.load();
  var FILES = 'gp.files';

  /* ---------- data ---------- */
  function getJSON(url) {
    if (/^local:/.test(url)) { var ls = GPAI.localScheme(url.slice(6)); if (!ls) return Promise.reject(new Error('local')); TM.normalize(ls); return Promise.resolve(ls); }
    if (cache[url]) return Promise.resolve(cache[url]);
    return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) { if (/\/schemes\//.test(url)) TM.normalize(j); cache[url] = j; return j; });
  }
  function myFiles() { try { return JSON.parse(localStorage.getItem(FILES) || '{}'); } catch (e) { return {}; } }
  function saveFiles(f) { try { localStorage.setItem(FILES, JSON.stringify(f)); return true; } catch (e) { toast('சேமிக்க இடமில்லை – பழைய கோப்புகளை நீக்குக.'); return false; } }
  function importFiles(list) {
    var f = myFiles(), n = 0, bad = [];
    var jobs = Array.prototype.map.call(list, function (file) {
      return file.text().then(function (t) {
        var r = GPCheck.parse(t);
        if (r.data) f['u' + Date.now().toString(36) + (n++)] = { name: file.name, added: Date.now(), data: r.data };
        else bad.push(file.name);
      });
    });
    return Promise.all(jobs).then(function () {
      saveFiles(f);
      if (bad.length) toast('வாசிக்க முடியாத கோப்பு: ' + bad.join(', '));
      else toast(n + ' கோப்பு சேர்க்கப்பட்டது ✓');
      return n;
    });
  }
  function addData(j, name) {
    var f = myFiles(), id = 'u' + Date.now().toString(36);
    f[id] = { name: name, added: Date.now(), data: j };
    if (!saveFiles(f)) return null;
    if (/^✨/.test(String(name || '')) && window.GPNews) setTimeout(function () { GPNews.autoShare(f[id], { st: st, toast: toast }); }, 0);   // AI-made: a version for other teachers, if agreed
    return id;
  }
  function allLessons() { // [{key, meta, L, src, title, mine}]
    var out = [], f = myFiles();
    Object.keys(f).sort(function (a, b) { return f[b].added - f[a].added; }).forEach(function (id) {
      var d = f[id].data; (d.lessons || []).forEach(function (L, i) { out.push({ key: id + '~' + i, meta: d.meta || {}, L: L, mine: true, file: f[id].name, fid: id }); });
    });
    // generated library files carry grade/subject: load only the teacher's own (built-in samples have none → always loaded)
    var mine = (st.classes || []).length ? function (e) { return !e.grade || classesFor(e).length > 0; } : function () { return true; };
    return Promise.all((lib.lessons || []).filter(mine).map(function (e) { return getJSON(e.file).then(function (d) { return { e: e, d: d }; }).catch(function () { return null; }); })).then(function (rs) {
      rs.forEach(function (r) { if (!r) return; (r.d.lessons || []).forEach(function (L, i) { out.push({ key: 'lib:' + r.e.file + '~' + i, meta: r.d.meta || {}, L: L }); }); });
      return out;
    });
  }
  function findLesson(key) {
    var k = decodeURIComponent(key), p = k.lastIndexOf('~'), id = k.slice(0, p), i = +k.slice(p + 1);
    if (id.indexOf('lib:') === 0) return getJSON(id.slice(4)).then(function (d) { return { meta: d.meta || {}, L: d.lessons[i] }; });
    var f = myFiles()[id]; return Promise.resolve(f ? { meta: f.data.meta || {}, L: f.data.lessons[i], mine: true, fid: id } : null);
  }
  function schemeFor(c) {
    var e = (lib.schemes || []).filter(function (s) { return c.scheme ? s.id === c.scheme : (+s.grade === +c.grade && s.subject === c.subject); })[0];
    return e ? getJSON(e.file).catch(function () { return null; }) : Promise.resolve(null);
  }
  function classesFor(meta) { return (st.classes || []).filter(function (c) { return +c.grade === +meta.grade && String(c.subject).trim() === String(meta.subject).trim(); }); }

  /* ---------- UI helpers ---------- */
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 3200); }
  function setColor(on) { st.color = on; TM.save(st); document.body.classList.toggle('bw', !on); }
  function pageSize(sz) { $('#pagesize').textContent = '@page{size:' + sz + ';margin:' + (sz.indexOf('A3') === 0 ? '10mm' : '9mm 10mm 10mm 10mm') + '}'; }
  function bar(title, extra) {
    return '<header class="bar no-print"><button class="ib" onclick="GPNav.back()" aria-label="பின்" title="பின்">←</button><button class="ib hm" onclick="GPNav.home()" aria-label="முகப்பு" title="முகப்பு"><img src="img/logo.svg" alt=""><span>முகப்பு</span></button><h2>' + title + '</h2><div class="bar-r">' + (extra || '') +
      '</div><details class="barm"><summary class="ib" aria-label="மேலும்" title="மேலும்">⋯</summary><div class="barm-in"><button class="ib tg" id="bwBtn" title="வண்ணம் / கறுப்பு-வெள்ளை">' + (st.color ? '🎨 வண்ணம்' : '⚫ B&amp;W') + '</button>' + GPI18N.button() + '<a class="ib" href="#/help" title="உதவி">❓ உதவி</a></div></details></header>';
  }
  function wireBar(rerender) {
    /* one screen, one job: only the main buttons stay on the bar, the rest waits behind «⋯» */
    var m = $('.barm-in'), r = $('.bar-r');
    if (m && r) {
      Array.prototype.slice.call(r.querySelectorAll('#docBtn,#odBtn,#drvBtn,#slBtn,#altBtn,#lkBtn,#pReset,#pcTop,[href^="#/share/"],[href="#/paste"],label.ib')).reverse().forEach(function (x) { m.insertBefore(x, m.firstChild); });
      r.hidden = !r.children.length;
    }
    var b = $('#bwBtn'); if (b) b.onclick = function () { setColor(!st.color); b.innerHTML = st.color ? '🎨 வண்ணம்' : '⚫ B&amp;W'; if (rerender) rerender(); };
  }
  function printBtns() { return '<button class="ib pr" id="prBtn">🖨 அச்சிடு / PDF</button>'; }
  document.addEventListener('click', function (e) { var d = document.querySelector('.barm[open]'); if (d && !e.target.closest('.barm > summary')) setTimeout(function () { d.open = false; }, 0); });
  function wirePrint() {
    var p = $('#prBtn');
    if (p) p.onclick = function () { toast('PDF வேண்டுமெனின் «Save as PDF / PDF ஆகச் சேமி» என்பதைத் தெரிக'); setTimeout(doPrint, 700); };
  }
  /* a long document (a whole term) has hundreds of pictures: print only when they are all here (at most 25 s) */
  function picsReady() {
    var im = Array.prototype.filter.call(document.images, function (i) { return !i.complete; }); if (!im.length) return Promise.resolve();
    toast('படங்கள் ஏற்றப்படுகின்றன… (' + im.length + ')');
    return Promise.race([Promise.all(im.map(function (i) { return new Promise(function (ok) { i.addEventListener('load', ok); i.addEventListener('error', ok); }); })), new Promise(function (ok) { setTimeout(ok, 25000); })]);
  }
  function doPrint() { typeset().then(picsReady).then(function () { return document.fonts ? document.fonts.ready : null; }).then(function () { window.print(); }); }
  var mjLoading = null;
  function typeset(el) {
    var doc = el && el.nodeType ? el : $('#doc'); if (!doc || doc.textContent.indexOf('$') < 0) return Promise.resolve();
    if (!mjLoading) mjLoading = new Promise(function (res) {
      window.MathJax = { tex: { inlineMath: [['$', '$'], ['\\(', '\\)']] }, svg: { fontCache: 'global' }, startup: { ready: function () { MathJax.startup.defaultReady(); res(); } } };
      var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-svg.js'; s.async = true; s.onerror = function () { res(); }; document.head.appendChild(s);
    });
    var timeout = new Promise(function (res) { setTimeout(res, 6000); });
    return Promise.race([mjLoading, timeout]).then(function () {
      if (window.MathJax && MathJax.typesetPromise) return MathJax.typesetPromise([doc]).catch(function () { plainMath(doc); });
      plainMath(doc); // offline: readable plain-text maths
    });
  }
  var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻', '+': '⁺', 'n': 'ⁿ' };
  var SUB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
  var SYM = { times: '×', div: '÷', cdot: '·', pm: '±', le: '≤', leq: '≤', ge: '≥', geq: '≥', neq: '≠', ne: '≠', approx: '≈', pi: 'π', theta: 'θ', alpha: 'α', beta: 'β',
    Omega: 'Ω', omega: 'ω', mu: 'μ', Delta: 'Δ', lambda: 'λ', degree: '°', circ: '°', rightarrow: '→', to: '→', dots: '…', ldots: '…', cdots: '⋯', infty: '∞', angle: '∠', triangle: '△', perp: '⊥', parallel: '∥' };
  function tex2plain(t) {
    for (var i = 0; i < 3; i++) t = t.replace(/\\(?:text|mathrm|textbf|mathbf|operatorname)\{([^{}]*)\}/g, '$1').replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, function (m, a, b) { var p = function (x) { return /^[\w.]+$/.test(x) ? x : '(' + x + ')'; }; return p(a) + '/' + p(b); }).replace(/\\sqrt\{([^{}]*)\}/g, '√($1)');
    t = t.replace(/\^\{?\\circ\}?/g, '°').replace(/\\([A-Za-z]+)/g, function (m, w) { return SYM[w] != null ? SYM[w] : (/^(left|right|,|;|quad)$/.test(w) ? ' ' : w); });
    t = t.replace(/\^\{([^{}]*)\}|\^(.)/g, function (m, a, b) { return (a || b).split('').map(function (c) { return SUP[c] || c; }).join(''); });
    t = t.replace(/_\{([^{}]*)\}|_(.)/g, function (m, a, b) { return (a || b).split('').map(function (c) { return SUB[c] || c; }).join(''); });
    return t.replace(/\\[,; ]/g, ' ').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
  }
  function plainMath(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n, list = [];
    while ((n = w.nextNode())) if (n.nodeValue.indexOf('$') >= 0) list.push(n);
    list.forEach(function (x) { x.nodeValue = x.nodeValue.replace(/\$([^$]+)\$/g, function (m, t) { return tex2plain(t); }); });
  }

  /* ---------- 📝 Word (.doc = Word-flavoured HTML: opens in Word, WPS, LibreOffice, Google Docs; figures as embedded PNG) ---------- */
  function svgPng(svg) {
    return new Promise(function (res, rej) {
      var r = svg.getBoundingClientRect(), w = Math.max(20, Math.round(r.width || +svg.getAttribute('width') || 300)), h = Math.max(20, Math.round(r.height || +svg.getAttribute('height') || 150));
      var c = svg.cloneNode(true); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', w); c.setAttribute('height', h);
      var img = new Image(), url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
      img.onload = function () { try { var cv = document.createElement('canvas'), k = 2; cv.width = w * k; cv.height = h * k; var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height); res({ b64: cv.toDataURL('image/png').split(',')[1], w: w, h: h }); } catch (e) { rej(e); } };
      img.onerror = function () { rej(new Error('svg')); }; img.src = url;
    });
  }
  function toWord(html, name, asBlob) {
    var box = document.createElement('div'); box.className = 'doc'; box.style.cssText = 'position:fixed;left:-99999px;top:0;width:190mm';
    box.innerHTML = html; document.body.appendChild(box); plainMath(box);
    Array.prototype.forEach.call(box.querySelectorAll('.no-print,button,script'), function (x) { x.remove(); });

    var jobs = Array.prototype.map.call(box.querySelectorAll('svg'), function (svg, i) {
      return svgPng(svg).then(function (p) { var img = document.createElement('img'), w = Math.min(p.w, 640); img.setAttribute('data-gpimg', 'data:image/png;base64,' + p.b64); img.width = w; img.height = Math.round(p.h * w / p.w); svg.parentNode.replaceChild(img, svg); }).catch(function () { });
    });
    return Promise.all(jobs).then(function () { return fetch('css/app.css').then(function (r) { return r.text(); }).catch(function () { return ''; }); }).then(function (css) {
      css = css.replace(/@media[^{]*\{([^{}]*\{[^{}]*\})*[^{}]*\}/g, '').replace(/@font-face\s*\{[^}]*\}/g, '').replace(/@page[^{]*\{[^}]*\}/g, '');
      var doc = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>' + esc(name) + '</title>' +
        '<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->' +
        '<style>' + css + '\n@page WordSection1{size:21cm 29.7cm;margin:1.4cm 1.5cm 1.4cm 1.5cm}div.WordSection1{page:WordSection1}' +
        'body,.doc{font-family:"Nirmala UI","Latha","Noto Sans Tamil",Arial,sans-serif;font-size:10.5pt;color:#000;background:#fff;width:auto;max-width:none;margin:0;padding:0;box-shadow:none}' +
        'table{border-collapse:collapse;table-layout:fixed;width:100% !important;max-width:100%}td,th{border:1px solid #444 !important;padding:3pt 4pt;vertical-align:top}div,section,header,main,p{width:auto !important;max-width:100% !important;margin-left:0 !important;margin-right:0 !important}.page,.lp,.ws{box-shadow:none;margin:0;padding:0;width:auto;min-height:0}</style></head><body><div class="WordSection1 doc">' + box.innerHTML + '</div></body></html>';
      document.body.removeChild(box);
      var blob = new Blob(['\ufeff' + doc], { type: 'application/msword' }), a = document.createElement('a');
      if (asBlob) return blob;
      a.href = URL.createObjectURL(blob); a.download = name.replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.doc'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    }, function (e) { if (box.parentNode) document.body.removeChild(box); throw e; });
  }

  /* ---------- views ---------- */
  function home() {
    pageSize('A4');
    var has = st.classes && st.classes.length;
    // one screen, no scrolling on a phone: brand bar · today card · 6 tiles (2 × 3) · small links
    app.innerHTML = '<div class="home th">' + GPUI.toggle() + '<div class="brandbar"><img src="img/logo.svg" alt="GuruPlan"><div><h1 class="wm">Guru<span>Plan</span></h1><p>ஆசிரியரின் திட்டத் துணை</p></div>' +
      '<div class="homer">' + GPI18N.button() + GPNews.bell(st) + '<a class="ib gear" href="#/help" aria-label="உதவி">❓</a><a class="ib gear" href="#/settings" aria-label="அமைப்புகள்">⚙</a></div></div>' +
      '<div class="cnchips">' + (GPAI.hasKey() ? '<a href="#/connect" class="ok">✨ AI ✓</a>' : '') +
      '<a href="' + (GPDrive.configured() ? '#/connect' : '#/backup') + '" class="' + (GPDrive.connected() ? 'ok' : 'warn') + '">' + (GPDrive.connected() ? '☁ Backup ✓' : '💾 Backup இல்லை') + '</a>' + GPInstall.pill() + '</div>' +
      '<div id="remC"></div><div class="tcard" id="tcard"><p class="small muted">ஏற்றுகிறது…</p></div><div class="autoline" id="autoLine" hidden></div>' +
      (GPP.isOn(st) ? (function () {   // Grade 1–2 class teacher (reform): their own tiles
        var t1 = GPTerm.iso(new Date()), tn = (function () { for (var k = 0; k < 3; k++) if (GPTerm.ranges(st.terms[k]).some(function (r) { return t1 <= GPTerm.iso(r[1]); })) return k + 1; return 1; })();
        return '<p class="tgh">வகுப்பாசிரியர் – தரம் ' + esc(st.p1.cls) + '</p><div class="tiles t3col">' +
          '<a class="tile t1 p1main" href="#/p1/lps"><span class="ti">📘</span><b>பாடக்குறிப்புகள்</b><small>ஒவ்வொரு பாடவேளைக்கும் · அச்சு / PDF</small></a>' +
          '<a class="tile t5" href="#/p1/tt"><span class="ti">🗓</span><b>நேரசூசி</b><small>அமைச்சின் மாதிரி · அச்சு</small></a>' +
          '<a class="tile t3" href="#/p1/term"><span class="ti">📅</span><b>தவணைக் குறிப்பு (Scheme)</b><small>ஒவ்வொரு பாடத்துக்கும் · A3 · PDF</small></a>' +
          '<a class="tile t6" href="#/p1/bulk/' + tn + '"><span class="ti">📦</span><b>தவணை முழுவதும்</b><small>எல்லா நாட்களும் · PDF</small></a>' +
          '<a class="tile t1" href="#/p1/reg/tam/' + tn + '"><span class="ti">✓</span><b>பதிவேடு</b><small>நியதி மதிப்பீடு</small></a>' +
          '<a class="tile t2" href="#/p1/chk"><span class="ti">☑</span><b>செக்லிஸ்ட்</b><small>நாள் · ஆண்டு</small></a>' +
          '<a class="tile t4" href="#/p1/setup"><span class="ti">⚙</span><b>வகுப்பு அமைப்பு</b><small>மாணவர் · சமயம்</small></a></div>';
      })() : '') +
      (GPP.isOn(st) && !has ? '' : '<p class="tgh">பாடக்குறிப்பும் தாள்களும்</p><div class="tiles">' +
      '<a class="tile t1" href="#/list/lp"><span class="ti">📘</span><b>பாடக்குறிப்பு</b><small>நூலகம் · அச்சு / PDF</small></a>' +
      '<a class="tile t2" href="#/list/ws"><span class="ti">📝</span><b>பயிற்சித் தாள்</b><small>மாணவருக்கு · விடையுடன்</small></a>' +
      '<a class="tile t4" href="#/plan"><span class="ti">✨</span><b>புதிய பாடக்குறிப்பு</b><small>வகுப்பு + திகதி · AI</small></a><a class="tile t3" href="#/maker"><span class="ti">🧾</span><b>வினாத்தாள் தயாரி</b><small>தேர்வு, பரீட்சை · விடையுடன்</small></a>' +
      '</div><p class="tgh">திட்டமிடல்</p><div class="tiles t3col">' +
      '<a class="tile t5" href="#/today"><span class="ti">📆</span><b>இன்று</b><small>✓ / ⏭</small></a>' +
      '<a class="tile t6" href="#/week/0"><span class="ti">🗓</span><b>இந்த வாரம்</b><small>வாராந்தத் திட்டம்</small></a>' +
      '<a class="tile t3" href="#/term"><span class="ti">📅</span><b>தவணைத் திட்டம்</b><small>A3 · தானாக</small></a>' +
      '<a class="tile t4 wide" href="#/bulk"><span class="ti">📦</span><b>தவணைப் பாடக்குறிப்புகள் – மொத்தமாக</b><small>ஒரு வகுப்பு · ஒரு தவணை · ஒரே PDF / Word</small></a>' +
      '</div>') + '<p class="tgh">வகுப்பும் மாணவரும்</p><div class="tiles"><a class="tile t3" href="#/marks"><span class="ti">📊</span><b>புள்ளிப் பதிவேடு</b><small>சராசரி, இடம், அறிக்கை</small></a><a class="tile t6" href="#/rem"><span class="ti">⏰</span><b>நினைவூட்டல்</b><small>செய்ய வேண்டியவை</small></a><a class="tile t1" href="#/assign"><span class="ti">📤</span><b>மாணவருக்குப் பணி</b><small>WhatsApp / QR மூலம்</small></a><a class="tile t4" href="#/potti"><span class="ti">🏆</span><b>வகுப்புப் போட்டி</b><small>குறியீடு · தானாகப் புள்ளி</small></a></div><p class="tgh">வளங்கள்</p><div class="tiles"><a class="tile t2" href="#/papers"><span class="ti">📄</span><b>வினாத்தாள் & வளங்கள்</b><small>தாள் · விடை · குறிப்பு · நூல்</small></a><a class="tile t5" href="#/game"><span class="ti">🎮</span><b>விளையாட்டு & காட்சிகள்</b><small>வினாவிடை · 3D · நகர்த்திக் கற்க</small></a></div>' +
      '<details class="hmore"><summary>⋯ மேலும்</summary><div class="hlinks">' +
      '<a href="#/paste">📋 Gemini பதிலை ஒட்டு</a>' +
      '<label><input type="file" id="fileIn" accept=".json,application/json,text/plain" multiple hidden>📁 கோப்பைத் திற</label>' +
      '<a href="#/backup">💾 Backup / மீள ஏற்று</a><a href="#/tt">🗓 நேரசூசி</a><a href="#/tools">🧰 என் கருவிகள்</a><a href="#/news">🔔 புதியவை</a><a href="#/feedback">💬 கருத்து / யோசனை</a></div></details><a class="invline" href="#/invite">🎁 சக ஆசிரியருக்குக் கொடு <small>QR · WhatsApp</small></a>' +
      '<footer class="foot">எஸ். ஹுஸ்னி பாரிஜ் · 075 064 7358</footer></div>';
    GPUI.wireToggle({ app: app, route: route }); GPUI.icons(app);
    $('#fileIn').onchange = function (e) { importFiles(e.target.files).then(function (n) { if (n) location.hash = '#/list/lp'; }); };
    GPMarks.card({ st: st, app: app, toast: toast }, $('#remC'));
    autoLine(GPTT.prefillState());
    GPNews.card({ st: st, getJSON: getJSON, toast: toast });
    if (has || GPP.isOn(st)) GPInstall.nudge(function () { if (has && !GPP.isOn(st) && window.GPTour) GPTour.maybe(); });
    if (GPP.isOn(st)) GPP.homeCard({ st: st }, $('#tcard'));
    else if (has) GPTT.homeCard(ttEnv(), $('#tcard')); else $('#tcard').innerHTML = '<a class="tc-start" href="#/start"><b>👋 தொடங்குவோம்</b><span>உங்கள் வகுப்புகளை இடுக – ஒரு நிமிடம்</span></a><a class="tc-start p1start" href="#/ct"><b>🧒 வகுப்பாசிரியரா? (தரம் 1–5)</b><span>எல்லாப் பாடங்களும் தானாக · தரம் 1, 2 புதிய சீர்திருத்தம்</span></a>';
  }
  /* 🔌 one place for everything the teacher connects: Gemini key, Google Drive */
  function connectView() {
    var back = ''; try { back = sessionStorage.getItem('gp.back') || ''; } catch (e) { }
    var ai = GPAI.hasKey(), dc = GPDrive.configured(), dr = GPDrive.connected();
    app.innerHTML = bar('🔌 இணைப்புகள்') + '<div class="settings">' +
      (back ? '<p class="pk-warn" style="margin-bottom:.7rem">இணைத்ததும் தானாகத் திரும்பும் → <a href="' + esc(back) + '">' + (back === '#/plan' ? '✨ புதிய பாடக்குறிப்பு' : 'முந்திய பக்கம்') + '</a></p>' : '') +
      '<section><h3>✨ AI (Gemini) ' + (ai ? '<span class="keyok">✓ இணைக்கப்பட்டது</span>' : '<span class="cn-no">இணைக்கப்படவில்லை</span>') + '</h3><p class="small">புதிய பாடக்குறிப்பு, தவணைத் திட்டம் உருவாக்க. நூலகப் பாடக்குறிப்புகளுக்குத் தேவையில்லை.</p>' + GPAI.keyCard('ck') +
      (ai ? '<button class="btn" id="ckDel" style="margin-top:.4rem">🗑 Key ஐ நீக்கு</button>' : '') + '</section>' +
      '<section><h3>☁ Google Drive ' + (dr ? '<span class="keyok">✓ இணைக்கப்பட்டது</span>' : dc ? '<span class="cn-no">இணைக்கப்படவில்லை</span>' : '<span class="cn-no">விரைவில்</span>') + '</h3><p class="small">தானியங்கு backup – தொலைபேசி மாறினாலும் வகுப்புகள், பாடக்குறிப்புகள் இழக்கப்படாது; Word பாடக்குறிப்புகளை Drive இல் சேமிக்கலாம்.</p>' +
      (dc ? '<a class="bigbtn gem" href="#/backup" style="text-decoration:none;display:inline-block">' + (dr ? '☁ Drive / Backup அமைப்புகள் →' : '☁ Google Drive உடன் இணை →') + '</a>' : '<p class="small muted">Admin அமைத்ததும் இங்கே ஒரு தொடுகையில் இணைக்கலாம். அதுவரை <a href="#/backup">💾 கோப்பாக backup</a>.</p>') + '</section></div>';
    var odS = GPOneDrive.state(), odC = GPOneDrive.connected();
    $('.settings').insertAdjacentHTML('beforeend', '<section><h3>Ⓜ Microsoft OneDrive ' + (odC ? '<span class="keyok">✓ ' + esc(odS.user || 'இணைக்கப்பட்டது') + '</span>' : GPOneDrive.configured() ? '<span class="cn-no">இணைக்கப்படவில்லை</span>' : '<span class="cn-no">விரைவில்</span>') + '</h3>' +
      '<p class="small">பாடசாலை / தனிப்பட்ட Microsoft கணக்கு – backup உம் Word கோப்புகளும் உங்கள் OneDrive இல் (Apps / GuruPlan folder மட்டும்).</p>' +
      (!GPOneDrive.configured() ? '' : odC ? '<div class="row"><button class="bigbtn gem" id="odBk">☁ இப்போது backup</button><button class="btn" id="odRs">⤓ மீள ஏற்று</button><button class="btn" id="odX">துண்டி</button></div>' + (odS.last ? '<p class="small muted">கடைசி backup: ' + new Date(odS.last).toLocaleString() + '</p>' : '') :
        '<button class="bigbtn gem" id="odGo">Ⓜ Microsoft கணக்குடன் இணை →</button>') + '</section>');
    if ($('#odGo')) $('#odGo').onclick = function () { GPOneDrive.connect('#/connect').catch(function (e) { toast('✗ ' + GPOneDrive.errText(e)); }); };
    if ($('#odBk')) $('#odBk').onclick = function () { var b = $('#odBk'); b.disabled = true; GPOneDrive.backup().then(function () { toast('☁ OneDrive இல் backup ✓'); connectView(); }, function (e) { b.disabled = false; toast('✗ ' + GPOneDrive.errText(e)); }); };
    if ($('#odRs')) $('#odRs').onclick = function () { if (!confirm('OneDrive backup ஐ இந்தச் சாதனத்தில் மீள ஏற்றவா? இப்போதுள்ள தரவு மாற்றப்படும்.')) return; GPOneDrive.restore().then(function () { toast('✓ மீள ஏற்றப்பட்டது'); location.hash = '#/'; location.reload(); }, function (e) { toast('✗ ' + GPOneDrive.errText(e)); }); };
    if ($('#odX')) $('#odX').onclick = function () { GPOneDrive.disconnect(); connectView(); };
    wireBar();
    GPAI.wireKeyCard('ck', function () { try { sessionStorage.removeItem('gp.back'); } catch (e) { } if (back) location.hash = back; else connectView(); });
    var d = $('#ckDel'); if (d) d.onclick = function () { if (confirm('Gemini key ஐ இந்தச் சாதனத்திலிருந்து நீக்கவா?')) { GPAI.setKey(''); connectView(); } };
  }
  function list(kind) {
    pageSize('A4');
    app.innerHTML = bar(kind === 'ws' ? 'பயிற்சித் தாள் – தெரிக' : 'பாடக்குறிப்பு – தெரிக', '<a class="ib" href="#/paste">📋 ஒட்டு</a><label class="ib"><input type="file" id="fileIn" accept=".json,application/json,text/plain" multiple hidden>📁 திற</label>') + '<div class="list" id="list"><p class="muted">ஏற்றுகிறது…</p></div>';
    wireBar(); $('#fileIn').onchange = function (e) { importFiles(e.target.files).then(function () { list(kind); }); };
    allLessons().then(function (items) {
      if (!items.length) { $('#list').innerHTML = '<p class="muted">பாடக்குறிப்புகள் இல்லை. 📋 ஒட்டு அல்லது 📁 திற மூலம் Gemini JSON ஐச் சேர்க்க.</p>'; return; }
      function card(x) {
        var L = x.L, m = x.meta;
        return '<div class="card"><a href="#/' + kind + '/' + encodeURIComponent(x.key) + '"><b>' + esc(L.topic_short || L.topic) + '</b><span>தரம் ' + esc(m.grade) + ' · ' + esc(m.subject) + ' · மட்டம் ' + esc(L.lvl) + ' · பா.வே. ' + pad(L.n) + '</span>' +
          '<small>' + esc(L.unit_name || '') + (x.mine ? ' · 📁 ' + esc(x.file) : ' · நூலகம்') + '</small></a>' + (x.mine ? '<button class="del" data-f="' + x.fid + '" title="நீக்கு">✕</button>' : '') + '</div>';
      }
      // only the teacher's own grades/subjects up front; the built-in samples (Grade 8 Science) go in a folded section
      var has = (st.classes || []).length || GPP.isOn(st), mineCls = function (x) { return classesFor(x.meta).length > 0; };
      var top = items.filter(function (x) { return x.mine || !has || mineCls(x); }), rest = items.filter(function (x) { return top.indexOf(x) < 0; });
      var h = top.map(card).join('');
      if (!top.length && GPP.isOn(st) && !(st.classes || []).length) h = '<div class="card off"><b>🧒 தரம் ' + esc(st.p1.cls) + ' – உங்கள் நாளாந்தக் கற்றல் திட்டங்கள் முகப்பில் உள்ளன.</b><small><a href="#/p1">இன்றைய திட்டம் →</a> · <a href="#/p1/bulk/1">📦 தவணை முழுவதும் →</a></small></div>';
      else if (!top.length) h = '<div class="card off"><b>உங்கள் வகுப்புகளுக்கு (' + esc((st.classes || []).map(TM.className).join(', ')) + ') இன்னும் பாடக்குறிப்புகள் இல்லை.</b>' +
        '<small>«✨ புதிய பாடக்குறிப்பு» மூலம் உருவாக்கி, Gemini பதிலை 📋 ஒட்டுக. நூலகம் படிப்படியாகச் சேர்க்கப்படும்.</small></div><a class="bigbtn" href="#/plan" style="text-decoration:none;text-align:center">✨ புதிய பாடக்குறிப்பு உருவாக்கு</a>';
      if (rest.length) h += '<details class="samples"><summary>மாதிரிப் பாடக்குறிப்புகள் (' + rest.length + ') – app எப்படி இருக்கும் எனப் பார்க்க மட்டும்</summary>' + rest.map(card).join('') + '</details>';
      $('#list').innerHTML = h;
      Array.prototype.forEach.call(document.querySelectorAll('.del'), function (b) {
        b.onclick = function () { if (!confirm('இந்தக் கோப்பை நீக்கவா?')) return; var f = myFiles(); delete f[b.dataset.f]; saveFiles(f); list(kind); };
      });
    });
  }
  function lessonView(kind, key) {
    pageSize('A4');
    var withKey = false, clsIdx = 0;
    findLesson(key).then(function (x) {
      if (!x || !x.L) { app.innerHTML = bar('கிடைக்கவில்லை') + '<p class="muted pad">பாடக்குறிப்பு கிடைக்கவில்லை.</p>'; wireBar(); return; }
      var meta = x.meta, L = x.L, cls = classesFor(meta);
      var sel = cls.length > 1 ? '<select class="ib" id="clsSel">' + cls.map(function (c, i) { return '<option value="' + i + '">' + esc(TM.className(c)) + '</option>'; }).join('') + '</select>' : '';
      var keyBtn = kind === 'ws' ? '<button class="ib tg" id="keyBtn">🔑 விடை: இல்லை</button>' : '';
      var vz = GPViz.match(meta.subject, +meta.grade, [L.topic, L.topic_short].join(' '));   // what belongs to this lesson: visuals + papers, notes, guides
      var relBtn = vz.slice(0, 2).map(function (v) { return '<a class="ib" href="#/viz/' + v.id + '" title="' + esc(v.t) + '">🎮 ' + v.i + ' காட்சி</a>'; }).join('') + '<a class="ib" href="#/papers/' + (+meta.grade || 0) + '/' + encodeURIComponent(meta.subject || '') + '" title="இப் பாடத்துக்கான வினாத்தாள், குறிப்பு, வழிகாட்டி">📚 வளங்கள்</a><a class="ib" href="#/game/quiz/' + (+meta.grade || 0) + '/' + encodeURIComponent(meta.subject || '') + '" title="இந்தப் பாடத்திலிருந்து 10 வினாக்கள்">🎮 வினாவிடை</a><a class="ib" href="#/assign/' + (+meta.grade || 0) + '/' + encodeURIComponent(meta.subject || '') + '">📤 மாணவருக்குப் பணி</a>';
      var altBtn = kind === 'lp' ? '<button class="ib" id="altBtn" title="இதே பாடப்பரப்பை வேறு கற்பித்தல் முறையில் உருவாக்க">🔄 முறையை மாற்று</button>' : '';
      var slBtn = kind === 'lp' && GPNews.on(st, 'slides') ? '<button class="ib" id="slBtn" title="வகுப்பில் காட்ட / PowerPoint">📽 ஸ்லைடு</button>' : '';
      app.innerHTML = bar(esc(L.topic_short || L.topic), sel + relBtn + slBtn + altBtn + keyBtn + printBtns() + '<button class="ib pr" id="docBtn" title="Word கோப்பாகப் பதிவிறக்கு – திருத்தக்கூடியது">📝 Word</button>' +
        (GPOneDrive.connected() ? '<button class="ib pr" id="odBtn" title="Word கோப்பாக உங்கள் OneDrive இல் (Apps/GuruPlan) சேமி">Ⓜ OneDrive</button>' : '') +
        (GPDrive.connected() ? '<button class="ib pr" id="drvBtn" title="Word கோப்பாக உங்கள் Google Drive இல் (GuruPlan folder) சேமி">☁ Drive</button>' : '') +
        (x.mine ? '<a class="ib" href="#/share/' + encodeURIComponent(x.fid) + '" title="இந்தப் பாடக்குறிப்பை GuruPlan நூலகத்துக்குப் பகிர்">📤 பகிர்</a>' : '<button class="ib" id="lkBtn" title="இந்தப் பாடக்குறிப்பின் இணைப்பை இன்னோர் ஆசிரியருக்கு அனுப்பு">🔗 அனுப்பு</button>')) + '<main id="doc" class="doc"></main>';
      var lastCtx = null;
      if ($('#lkBtn')) $('#lkBtn').onclick = function () { GPNav.send('GuruPlan', (kind === 'ws' ? '📝 பயிற்சித் தாள்' : '📘 பாடக்குறிப்பு') + ' – தரம் ' + (+meta.grade || meta.grade || '') + ' ' + (meta.subject || '') + ': ' + (L.topic_short || L.topic || ''), GPNav.LINK + '#/' + kind + '/' + encodeURIComponent(decodeURIComponent(key)), toast); };
      $('#docBtn').onclick = function () {
        var b = $('#docBtn'); b.disabled = true; b.textContent = '⏳ Word…';
        toWord(kind === 'ws' ? R.worksheets(meta, L, lastCtx, withKey) : R.lesson(meta, L, lastCtx), (kind === 'ws' ? 'பயிற்சித்தாள்' : 'பாடக்குறிப்பு') + ' தரம்' + (meta.grade || '') + ' ' + (L.lvl || '') + ' பாவே' + (L.n || ''))
          .then(function () { toast('Word கோப்பு பதிவிறக்கப்பட்டது ✓ (Word / WPS / Google Docs இல் திறக்கலாம்)'); }, function (e) { toast('Word பிழை: ' + e.message); })
          .then(function () { b.disabled = false; b.textContent = '📝 Word'; });
      };
      if ($('#odBtn')) $('#odBtn').onclick = function () {
        var b = $('#odBtn'), nm = (kind === 'ws' ? 'பயிற்சித்தாள்' : 'பாடக்குறிப்பு') + ' தரம்' + (meta.grade || '') + ' ' + (meta.subject || '') + ' ' + (L.lvl || '') + ' பா.வே' + (L.n || '');
        b.disabled = true; b.textContent = '⏳ OneDrive…';
        toWord(kind === 'ws' ? R.worksheets(meta, L, lastCtx, withKey) : R.lesson(meta, L, lastCtx), nm, true)
          .then(function (blob) { return GPOneDrive.upload(nm + '.doc', blob); })
          .then(function (f) { toast('Ⓜ OneDrive இல் சேமிக்கப்பட்டது ✓ (Apps / GuruPlan)'); if (f && f.webUrl) window.open(f.webUrl, '_blank', 'noopener'); }, function (e) { toast('✗ ' + GPOneDrive.errText(e)); })
          .then(function () { b.disabled = false; b.textContent = 'Ⓜ OneDrive'; });
      };
      if ($('#drvBtn')) $('#drvBtn').onclick = function () {
        var b = $('#drvBtn'), nm = (kind === 'ws' ? 'பயிற்சித்தாள்' : 'பாடக்குறிப்பு') + ' தரம்' + (meta.grade || '') + ' ' + (meta.subject || '') + ' ' + (L.lvl || '') + ' பா.வே' + (L.n || '');
        b.disabled = true; b.textContent = '⏳ Drive…';
        toWord(kind === 'ws' ? R.worksheets(meta, L, lastCtx, withKey) : R.lesson(meta, L, lastCtx), nm, true)
          .then(function (blob) { return GPDrive.upload(nm.replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.doc', blob, 'application/msword'); })
          .then(function (f) { toast('☁ Drive இல் சேமிக்கப்பட்டது ✓ (GuruPlan folder)'); if (f && f.webViewLink) window.open(f.webViewLink, '_blank', 'noopener'); }, function (e) { toast('✗ ' + GPDrive.errText(e)); })
          .then(function () { b.disabled = false; b.textContent = '☁ Drive'; });
      };
      function draw() {
        var c = cls[clsIdx], ctx = { bw: !st.color, teacher: st.name, school: st.school }; lastCtx = ctx;
        var pmin = +meta.period_min || (c ? TM.classPmin(c, meta.year || st.year) : TM.autoMin(meta.grade, meta.year || st.year));
        ctx.pmin = pmin;
        var p = c ? schemeFor(c) : Promise.resolve(null);
        return p.then(function (sc) {
          if (c) {
            ctx.cls = (c.grade || '') + (c.div ? ' ' + c.div : '');
            var ti = TM.termIndex(meta.term), sl = ti >= 0 && sc ? TM.lessonSlot(st, c, sc, ti, L.lvl, L.n) : null;
            if (sl) { Object.assign(ctx, sl); }
          }
          $('#doc').innerHTML = kind === 'ws' ? R.worksheets(meta, L, ctx, withKey) : R.lesson(meta, L, ctx);
          return typeset();
        });
      }
      draw(); wireBar(draw); wirePrint();
      if ($('#clsSel')) $('#clsSel').onchange = function (e) { clsIdx = +e.target.value; draw(); };
      if ($('#altBtn')) $('#altBtn').onclick = function () { altPlan(meta, L, cls[clsIdx]); };
      versions(meta, L, key, kind);
      if ($('#slBtn')) $('#slBtn').onclick = function () { GPSlides.open({ toast: toast }, meta, L, lastCtx || {}); };
      if ($('#keyBtn')) $('#keyBtn').onclick = function (e) { withKey = !withKey; e.target.textContent = '🔑 விடை: ' + (withKey ? 'உண்டு' : 'இல்லை'); draw(); };
    });
  }
  /* 📦 one place for «everything at once»: each class × term → one PDF / Word (#/bundle/term/<ci>/<ti>), this week, Grade 1–2 term */
  function bulkView() {
    var cls = st.classes || [];
    app.innerHTML = bar('📦 பாடக்குறிப்புகள் – மொத்தமாக') + '<div class="settings">' +
      '<p class="small muted">ஒரு வகுப்பின் ஒரு தவணைப் பாடக்குறிப்புகள் எல்லாம் ஒரே ஆவணமாக – 🖨 அச்சிடு / 📄 PDF / Word. இல்லாதவற்றை ✨ AI உடன் ஒரே தொடுகையில் உருவாக்கலாம்.</p>' +
      (GPP.isOn(st) ? '<section><h3>🧒 தரம் ' + esc(st.p1.cls) + ' – நாளாந்தக் கற்றல் திட்டங்கள்</h3><div class="row">' + [1, 2, 3].map(function (t) { return '<a class="bigbtn" href="#/p1/bulk/' + t + '">' + TM.TERM_NAMES[t - 1] + '</a>'; }).join('') + '</div></section>' : '') +
      cls.map(function (c, ci) {
        return '<section><h3>📘 ' + esc(TM.className(c)) + '</h3><div class="row">' + [0, 1, 2].map(function (t) { return '<a class="bigbtn" href="#/bundle/term/' + ci + '/' + t + '">' + TM.TERM_NAMES[t] + '</a>'; }).join('') + '</div></section>';
      }).join('') +
      (cls.length ? '<section><h3>🗓 இந்த வாரம் – எல்லா வகுப்புகளும்</h3><div class="row"><a class="bigbtn" href="#/bundle/week/0">இந்த வாரம்</a><a class="bigbtn" href="#/bundle/week/1">அடுத்த வாரம்</a></div></section>' : '') +
      (!cls.length && !GPP.isOn(st) ? '<p>வகுப்புகள் இல்லை. <a href="#/start">🧭 ஆரம்ப அமைப்பு →</a></p>' : '') + '</div>';
    wireBar();
  }
  /* 🔀 பதிப்புகள்: the same period made other ways – library, mine (✨), other teachers' shared versions (👩‍🏫) */
  function verLabel(x) {
    var by = (x.meta && x.meta.by) || {};
    if (x.mine) return '✨ நீங்கள் உருவாக்கியது';
    if (x.meta && x.meta.variant) return '👩‍🏫 ' + (by.name || 'ஆசிரியர்') + (by.school ? ' · ' + by.school : '');
    return '📘 GuruPlan நூலகம்';
  }
  function verHow(L) {
    var m = String(Array.isArray(L.meth) ? L.meth.join(', ') : L.meth || '').replace(/<[^>]+>/g, '').replace(/^\s*முறைகள்\s*:\s*/, '');
    var g = /«([^»]{2,50})»/.exec(String(L.act || ''));
    return (g ? '🎲 «' + g[1] + '» · ' : '') + m.slice(0, 90);
  }
  function versions(meta, L, key, kind) {
    allLessons().then(function (items) {
      var same = items.filter(function (x) { return +x.meta.grade === +meta.grade && String(x.meta.subject || '').trim() === String(meta.subject || '').trim() && String(x.L.lvl) === String(L.lvl) && +x.L.n === +L.n; });
      if (same.length < 2) return;
      var bar0 = document.querySelector('.bar .bar-r'); if (!bar0 || $('#verBtn')) return;
      var b = document.createElement('button'); b.className = 'ib'; b.id = 'verBtn'; b.title = 'இதே பாடவேளைக்கான மற்ற பதிப்புகள்'; b.textContent = '🔀 பதிப்புகள் (' + same.length + ')';
      var ref = $('#slBtn') || $('#altBtn') || $('#prBtn'); if (ref && ref.parentNode) ref.parentNode.insertBefore(b, ref); else bar0.appendChild(b);
      b.onclick = function () {
        var box = $('#verBox'); if (box) { box.remove(); return; }
        box = document.createElement('div'); box.id = 'verBox'; box.className = 'verbox no-print';
        box.innerHTML = '<b>🔀 இதே பாடவேளை – ' + same.length + ' பதிப்புகள்</b><p class="small muted">வெவ்வேறு முறைகள் / ஆசிரியர்கள் – உங்கள் வகுப்புக்குப் பொருத்தமானதைத் தெரிக.</p>' +
          same.map(function (x) { var on = x.key === key; return '<a class="vercard' + (on ? ' on' : '') + '" href="#/' + kind + '/' + encodeURIComponent(x.key) + '"><span>' + esc(verLabel(x)) + (on ? ' <i>✓ இப்போது</i>' : '') + '</span><b>' + esc(x.L.topic_short || x.L.topic || '') + '</b><small>' + esc(verHow(x.L)) + '</small></a>'; }).join('') +
          '<p class="small"><a href="#" id="verNew">🔄 இன்னொரு முறையில் உருவாக்கு →</a></p>';
        var doc = $('#doc'); doc.parentNode.insertBefore(box, doc);
        $('#verNew').onclick = function (e) { e.preventDefault(); var ab = $('#altBtn'); if (ab) ab.click(); };
      };
    }).catch(function () { });
  }
  /* 🔄 முறையை மாற்று: fill «ஆசிரியர் தெரிவு» from this lesson; the teacher only changes approach / method chips */
  function altPlan(meta, L, c) {
    var p; try { p = JSON.parse(localStorage.getItem('gp.pick') || '{}') || {}; } catch (e) { p = {}; }
    var ti = TM.termIndex(meta.term), meth = Array.isArray(L.meth) ? L.meth.join(', ') : String(L.meth || '').replace(/<[^>]+>/g, '').replace(/^\s*முறைகள்\s*:\s*/, '');
    Object.assign(p, { grade: meta.grade, subject: meta.subject, cls: c ? (st.classes || []).indexOf(c) : -1, lvl: L.lvl, lvl_t: L.lvl_t || '', unit: L.unit_name || '', total: 0,
      periods: [+L.n || 1], alt: { topic: L.topic_short || L.topic || '', meth: meth } });
    if (ti >= 0) p.term = ti;
    try { localStorage.setItem('gp.pick', JSON.stringify(p)); } catch (e) { }
    location.hash = '#/plan';
  }
  function termList() {
    pageSize('A4');
    var cl = st.classes || [];
    app.innerHTML = bar('தவணைத் திட்டம் – வகுப்பைத் தெரிக') + '<div class="list">' + (cl.length ? cl.map(function (c, i) {
      return '<div class="card term"><div><b>' + esc(TM.className(c)) + '</b><span>வாரம் ' + TM.perWeek(c) + ' பாடவேளைகள் · ' + TM.classPmin(c, st.year) + ' நிமிடம்</span></div><div class="tbtns">' +
        [0, 1, 2].map(function (t) { return '<a class="tbtn" href="#/term/' + i + '/' + t + '">' + (t + 1) + 'ம் தவணை</a>'; }).join('') + '</div></div>';
    }).join('') : '<p class="muted">வகுப்புகள் இல்லை. <a href="#/settings">அமைப்புகளில் சேர்க்க →</a></p>') + '</div>';
    wireBar();
  }

  /* ---------- #/all/<grade>/<subject>[/<term>] – every library lesson of one grade + subject, in scheme order: view / print / PDF (admin bulk) ---------- */
  function allView(g, sub, t) {
    pageSize('A4'); sub = decodeURIComponent(sub || ''); t = +t || 0;
    var what = 'lp', withKey = false;
    var e = (lib.schemes || []).filter(function (x) { return +x.grade === +g && x.subject === sub; })[0];
    app.innerHTML = bar('📚 தரம் ' + esc(g) + ' ' + esc(sub), printBtns()) + '<div class="pick no-print" style="padding-bottom:0"><section class="pk"><div class="row">' +
      '<label>தவணை<select id="alT">' + ['எல்லாத் தவணைகளும்', 'முதலாம் தவணை', 'இரண்டாம் தவணை', 'மூன்றாம் தவணை'].map(function (x, i) { return '<option value="' + i + '"' + (i === t ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label>' +
      '<label>எவை<select id="alW"><option value="lp">📘 பாடக்குறிப்புகள்</option><option value="ws">📝 பயிற்சித் தாள்கள்</option><option value="both">இரண்டும்</option></select></label>' +
      '<button class="ib" id="alK" style="background:#5b6780">🔑 விடை: இல்லை</button></div><p class="small" id="alMsg">ஏற்றப்படுகிறது…</p></section></div><main id="doc" class="doc"></main>';
    wireBar(); wirePrint();
    var files = (lib.lessons || []).filter(function (x) { return +x.grade === +g && String(x.subject).trim() === sub; });
    Promise.all([e ? getJSON(e.file).catch(function () { return null; }) : Promise.resolve(null)].concat(files.map(function (x) { return getJSON(x.file).catch(function () { return null; }); }))).then(function (r) {
      var sc = r[0], order = {}, termOf = {};
      ((sc && sc.levels) || []).forEach(function (l, i) { var k = String(l.lvl).replace(/\s+/g, ''); order[k] = i; termOf[k] = +l.term || 0; });
      var items = [];
      r.slice(1).forEach(function (d) { if (d) (d.lessons || []).forEach(function (L) { var k = String(L.lvl || '').replace(/\s+/g, ''); items.push({ meta: d.meta || {}, L: L, o: k in order ? order[k] : 999, t: termOf[k] || 0 }); }); });
      items.sort(function (a, b) { return a.o - b.o || (+a.L.n || 0) - (+b.L.n || 0); });
      function draw() {
        var list = items.filter(function (x) { return !t || x.t === t; }), h = '';
        list.forEach(function (x) {
          var ctx = { bw: !st.color, teacher: '', school: '', cls: String(g), pmin: +x.meta.period_min || 40, date: '', day: '' };
          if (what !== 'ws') h += GPRender.lesson(x.meta, x.L, ctx);
          if (what !== 'lp') h += GPRender.worksheets(x.meta, x.L, ctx, withKey);
        });
        $('#doc').innerHTML = h || '<p class="muted" style="padding:1rem">இல்லை.</p>';
        var need = sc ? (sc.levels || []).filter(function (l) { return !t || +l.term === t; }).reduce(function (a, l) { return a + (+l.periods || 0); }, 0) : 0;
        $('#alMsg').innerHTML = '<b>' + list.length + '</b> பாடக்குறிப்புகள்' + (need ? ' / scheme இல் ' + need + ' பாடவேளைகள்' + (list.length >= need ? ' ✓ முழுமை' : ' – இன்னும் ' + (need - list.length)) : '') + ' · <b>🖨 அச்சிடு</b> / <b>📄 PDF</b> = ஒரே கோப்பாக';
        return typeset();
      }
      $('#alT').onchange = function () { t = +this.value; draw(); };
      $('#alW').onchange = function () { what = this.value; draw(); };
      $('#alK').onclick = function () { withKey = !withKey; this.textContent = '🔑 விடை: ' + (withKey ? 'உண்டு' : 'இல்லை'); draw(); };
      draw();
    });
  }
  function termView(ci, ti) {
    pageSize('A3 landscape');
    var c = (st.classes || [])[ci];
    if (!c) { GPNav.swap('#/term'); return; }
    app.innerHTML = bar('தவணைத் திட்டம் · ' + esc(TM.className(c)), '<a class="ib" href="#/bundle/term/' + ci + '/' + ti + '" title="இத் தவணையின் எல்லாப் பாடக்குறிப்புகளும் ஒரே PDF">📦 பாடக்குறிப்புகள்</a>' + printBtns()) + '<main id="doc" class="doc a3doc"></main>';
    var LMc = null;
    function lessonMap() { // lvl#n → lesson, for this class's grade + subject (the teacher's own first)
      if (LMc) return Promise.resolve(LMc);
      return allLessons().then(function (all) {
        var m = {}, nk = function (v) { return String(v || '').replace(/\s+/g, ''); };
        all.forEach(function (x) { if (+x.meta.grade !== +c.grade || x.meta.subject !== c.subject || !x.L) return; var k = nk(x.L.lvl) + '#' + x.L.n; if (!m[k]) m[k] = x.L; });
        return (LMc = function (lvl, n) { return m[nk(lvl) + '#' + n] || null; });
      }).catch(function () { return (LMc = function () { return null; }); });
    }
    function draw() {
      var e0 = (lib.schemes || []).filter(function (s) { return c.scheme ? s.id === c.scheme : (+s.grade === +c.grade && s.subject === c.subject); })[0];
      var terms = e0 && !e0.custom ? getJSON('data/terms/' + e0.id + '.json').then(function (d) { return (d && d.terms) || null; }, function () { return null; }) : Promise.resolve(null);
      return Promise.all([schemeFor(c), lessonMap(), terms]).then(function (rr) {
        var sc = rr[0], LM = rr[1]; LM.terms = rr[2] || {};
        var e = (lib.schemes || []).filter(function (s) { return c.scheme ? s.id === c.scheme : (+s.grade === +c.grade && s.subject === c.subject); })[0];
        var box = '';
        if (!sc) box = '<section class="pk aibox no-print"><h3><span class="pkno">✨</span>இப் பாடத்துக்குத் தவணைத் திட்டப் பொதி இன்னும் இல்லை</h3>' +
          '<p class="small">GuruPlan இல் உள்ள ஆசிரியர் வழிகாட்டி + பாடநூல் பொதியைக் கொண்டு Gemini முழு ஆண்டுக்கான தேர்ச்சி மட்டங்களையும் பாடவேளைகளையும் தயாரிக்கும் (1–3 நிமிடம்). பின் எல்லாத் திகதிகளும் தானாக வரும்.</p>' +
          (GPAI.hasKey() ? '<button class="bigbtn gem" id="aiSch">✨ தவணைத் திட்டத்தை உருவாக்கு</button>' : GPAI.keyCard('tk') + '<button class="bigbtn gem" id="aiSch" style="margin-top:.6rem">✨ தவணைத் திட்டத்தை உருவாக்கு</button>') +
          '<p class="small" id="aiSchMsg"></p></section>';
        else if (e && e.custom) box = '<p class="small muted no-print" style="margin:.3rem 0">✨ AI உருவாக்கிய பாடத்திட்டம் (' + esc((sc.meta || {}).made || '') + ') – ஆசிரியர் வழிகாட்டியுடன் சரிபார்க்க. <a href="#" id="aiSchDel">🔄 நீக்கி மீள உருவாக்கு</a></p>';
        $('#doc').innerHTML = box + TM.plan(st, c, sc, +ti, !st.color, LM);
        typeset($('#doc'));
        GPAI.wireKeyCard('tk');
        var b = $('#aiSch'), m = $('#aiSchMsg');
        if (b) b.onclick = function () {
          if (!GPAI.hasKey()) { m.textContent = 'முதலில் Gemini key ஐ இட்டு «சேமி» அழுத்துக.'; return; }
          b.disabled = true;
          GPAI.makeScheme(lib, c.grade, c.subject, TM.perWeek(c) || 3, st.year, function (t) { m.textContent = '⏳ ' + t; })
            .then(function (r) { lib.schemes = builtin.concat(GPAI.schemeEntries()); toast('✓ ' + r.scheme.levels.length + ' தேர்ச்சி மட்டங்கள் · ' + r.scheme.meta.periods_total + ' பாடவேளைகள்'); draw(); },
              function (er) { b.disabled = false; m.textContent = '✗ ' + GPAI.errText(er); });
        };
        var d = $('#aiSchDel');
        if (d) d.onclick = function (ev) { ev.preventDefault(); if (!confirm('AI பாடத்திட்டத்தை நீக்கி மீண்டும் உருவாக்கவா?')) return; GPAI.deleteScheme(e.id); lib.schemes = builtin.concat(GPAI.schemeEntries()); draw(); };
      });
    }
    draw(); wireBar(draw); wirePrint();
  }

  /* ---------- paste (phones where the JSON file does not download) ---------- */
  function paste() {
    pageSize('A4');
    var canRead = !!(navigator.clipboard && navigator.clipboard.readText && window.isSecureContext);
    app.innerHTML = bar('Gemini பதிலை ஒட்டு') + '<div class="pick"><section class="pk">' +
      '<ol class="pk-how"><li>Gemini பதிலில் code பெட்டியின் மேலுள்ள <b>Copy</b> (⧉) ஐ அழுத்துக – அல்லது முழுப் பதிலையும் copy செய்க.</li><li>கீழே ஒட்டி <b>✓ திற</b> அழுத்துக.</li></ol>' +
      (canRead ? '<button class="bigbtn gem" id="pcRead" style="width:100%;margin:.5rem 0">📋 Clipboard இலிருந்து எடு</button>' : '') +
      '<textarea id="pcTxt" rows="10" placeholder="இங்கே நீண்டு அழுத்தி «Paste / ஒட்டு»"></textarea>' +
      '<div class="pk-btns"><button class="bigbtn copy" id="pcGo">✓ திற</button><button class="bigbtn" style="background:#5b6780" id="pcClr">✕ அழி</button></div>' +
      '<div id="pcRes"></div></section></div>';
    wireBar();
    var ta = $('#pcTxt'), res = $('#pcRes');
    function go() {
      var sc = GPAI.importScheme(ta.value); // a term-plan scheme (from a Gemini Gem) instead of lessons
      if (sc) { res.innerHTML = sc.error ? '<p class="pk-warn"><b>' + esc(sc.error) + '</b></p>' : '<p class="pk-dates">✓ தவணைத் திட்டப் பொதி சேமிக்கப்பட்டது: தரம் ' + esc(sc.grade) + ' ' + esc(sc.subject) + ' · ' + sc.levels + ' தேர்ச்சி மட்டங்கள் · ' + sc.periods + ' பாடவேளைகள். <a href="#/term">📅 தவணைத் திட்டம் →</a></p>'; return; }
      var r = GPCheck.parse(ta.value);
      if (r.error) { res.innerHTML = '<p class="pk-warn"><b>' + esc(r.error) + '</b>' + (r.hint ? '<br>' + esc(r.hint) : '') + '</p>'; return; }
      var meta = r.data.meta || {}, name = 'ஒட்டியது · தரம் ' + (meta.grade || '?') + ' ' + (meta.subject || '') + ' · ' + new Date().toLocaleDateString('en-GB');
      var id = addData(r.data, name); if (!id) return;
      var chk = GPCheck.lessons(r.data);
      res.innerHTML = '<p class="pk-dates">✓ ' + chk.length + ' பாடக்குறிப்பு சேமிக்கப்பட்டது</p>' + chk.map(function (c, i) {
        var k = encodeURIComponent(id + '~' + i);
        return '<div class="card"><div style="flex:1;padding:.7rem 1rem"><b>பா.வே. ' + pad(c.n) + ' · ' + esc(c.topic) + '</b>' +
          (c.warn.length ? '<small style="display:block;color:#b8322a">⚠ ' + c.warn.map(esc).join(' · ') + '</small>' : '<small style="display:block;color:#2E9E57">சரிபார்ப்பு ✓</small>') +
          '<div class="tbtns" style="margin-top:.5rem"><a class="tbtn" style="background:#2F6FDB" href="#/lp/' + k + '">📘 பாடக்குறிப்பு</a><a class="tbtn" style="background:#2E9E57" href="#/ws/' + k + '">📝 பயிற்சித் தாள்</a></div></div></div>';
      }).join('');
      ta.value = '';
    }
    $('#pcGo').onclick = go;
    $('#pcClr').onclick = function () { ta.value = ''; res.innerHTML = ''; ta.focus(); };
    if ($('#pcRead')) $('#pcRead').onclick = function () { navigator.clipboard.readText().then(function (t) { ta.value = t; go(); }, function () { toast('அனுமதி இல்லை – பெட்டியில் நீண்டு அழுத்தி ஒட்டுக'); ta.focus(); }); };
  }

  /* ---------- settings ---------- */
  var GRADES = ['முன்பள்ளி', '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13'];
  var SUBJECTS = GPSubjects.all();
  /* 📤 share a lesson file the teacher made (or changed) with the GuruPlan library – reviewed before it is published */
  function shareView(fid) {
    pageSize('A4');
    var f = myFiles()[fid];
    if (!f) { app.innerHTML = bar('கிடைக்கவில்லை') + '<p class="muted pad">கோப்பு கிடைக்கவில்லை.</p>'; wireBar(); return; }
    var d = f.data || {}, m = d.meta || {}, ls = d.lessons || [];
    var h = '<div class="settings"><section><h3>📤 நூலகத்துக்குப் பகிர்</h3>' +
      '<p><b>' + esc(ls.map(function (L) { return L.topic_short || L.topic; }).join(' · ')) + '</b><br><span class="small">தரம் ' + esc(m.grade || '') + ' · ' + esc(m.subject || '') + ' · ' + ls.length + ' பாடவேளை</span></p>' +
      '<p class="small">உங்கள் கற்பித்தல் முறை மற்ற ஆசிரியர்களுக்கும் பயன்படட்டும். மீளாய்வின் பின் GuruPlan நூலகத்தில் «மாற்றுப் பதிப்பு» ஆக உங்கள் பெயருடன் சேர்க்கப்படும்.</p>' +
      '<label>உங்கள் பெயர் (நூலகத்தில் காட்டப்படும்)<input id="shName" value="' + esc(st.name || '') + '"></label>' +
      '<label>பாடசாலை<input id="shSchool" value="' + esc(st.school || '') + '"></label>' +
      '<label>வலயம் / மாவட்டம் (விருப்பம்)<input id="shDist"></label>' +
      '<label>குறிப்பு (விருப்பம் – எ.கா. «குழுச் செயற்பாட்டுடன், 35 மாணவர்»)<input id="shNote"></label>' +
      '<label class="chk"><input type="checkbox" id="shOk"> இது நான் உருவாக்கிய / திருத்திய பாடக்குறிப்பு; மாணவர் தனிப்பட்ட தகவல் இல்லை; GuruPlan நூலகத்தில் என் பெயருடன் வெளியிட அனுமதிக்கிறேன்.</label>' +
      '<div class="row"><button class="bigbtn copy" id="shGo">📤 பகிர்</button></div><p class="small" id="shMsg"></p>' +
      (GPConfig.shareUrl ? '' : '<p class="small muted">(நூலகப் பெட்டி இன்னும் அமைக்கப்படவில்லை – ஒரு கோப்பு பதிவிறக்கப்படும்; அதை WhatsApp ' + esc(GPConfig.contact || '') + ' க்கு அனுப்புக.)</p>') +
      '</section></div>';
    app.innerHTML = bar('📤 பகிர்') + h; wireBar();
    $('#shGo').onclick = function () {
      var msg = $('#shMsg');
      if (!$('#shOk').checked) { msg.textContent = 'அனுமதிப் பெட்டியைத் தெரிக.'; return; }
      if (!$('#shName').value.trim()) { msg.textContent = 'உங்கள் பெயரை இடுக.'; return; }
      $('#shGo').disabled = true; msg.textContent = 'அனுப்புகிறது…';
      GPDrive.share(f, { name: $('#shName').value.trim(), school: $('#shSchool').value.trim(), district: $('#shDist').value.trim(), note: $('#shNote').value.trim() })
        .then(function (how) { msg.textContent = how === 'file' ? '✓ கோப்பு பதிவிறக்கப்பட்டது – WhatsApp ' + (GPConfig.contact || '') + ' க்கு அனுப்புக. நன்றி!' : '✓ அனுப்பப்பட்டது – மீளாய்வின் பின் நூலகத்தில் சேர்க்கப்படும். நன்றி! 🙏'; },
          function (e) { $('#shGo').disabled = false; msg.textContent = '✗ ' + GPDrive.errText(e); });
    };
  }
  function settings() {
    pageSize('A4');
    function cls(c, i) {
      var auto = TM.autoMin(c.grade, st.year);
      return '<div class="cls" data-i="' + i + '"><div class="row">' +
        '<label>தரம்<select data-k="grade">' + GRADES.map(function (g) { return '<option' + (g === c.grade ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select></label>' +
        '<label>பிரிவு<input data-k="div" value="' + esc(c.div || '') + '" placeholder="A" size="3"></label>' +
        '<label class="grow">பாடம்<input data-k="subject" list="subjL' + i + '" value="' + esc(c.subject || '') + '"><datalist id="subjL' + i + '">' + GPSubjects.flat(c.grade, st.year).map(function (x) { return '<option value="' + x + '">'; }).join('') + '</datalist></label>' +
        '<label>பாடவேளை<select data-k="pmin"><option value="auto"' + (!c.pmin || c.pmin === 'auto' ? ' selected' : '') + '>தானாக (' + auto + ')</option><option value="40"' + (c.pmin == 40 ? ' selected' : '') + '>40 நிமி</option><option value="50"' + (c.pmin == 50 ? ' selected' : '') + '>50 நிமி</option></select></label>' +
        '<label>பாடத்திட்டம்<select data-k="scheme"><option value="">தானாக</option>' + (lib.schemes || []).map(function (s) { return '<option value="' + s.id + '"' + (c.scheme === s.id ? ' selected' : '') + '>' + esc(s.title) + '</option>'; }).join('') + '</select></label>' +
        '<button class="del" data-del="' + i + '" title="நீக்கு">✕</button></div>' +
        (TM.inGrid(st, c) ? '<div class="row tt"><span>நேரசூசி: ' + esc(GPTT.summary(st, c)) + ' · <a href="#/tt">அட்டவணையில் மாற்று →</a></span>' :
        '<div class="row tt"><span>நேரசூசி (நாளுக்குப் பாடவேளைகள்):</span>' + [1, 2, 3, 4, 5].map(function (d) { return '<label>' + TM.DAYS[d] + '<input type="number" min="0" max="8" data-tt="' + d + '" value="' + (+((c.tt || {})[d]) || 0) + '"></label>'; }).join('')) +
        '<b class="pw">வாரம் ' + TM.perWeek(c) + '</b></div></div>';
    }
    app.innerHTML = bar('அமைப்புகள்') + '<div class="settings">' +
      '<section><h3>ஆசிரியர்</h3><div class="row"><label class="grow">பெயர்<input id="sName" value="' + esc(st.name) + '"></label><label class="grow">பாடசாலை<input id="sSchool" value="' + esc(st.school) + '"></label><label>ஆண்டு<input id="sYear" type="number" value="' + esc(st.year) + '" style="width:6em"></label></div></section>' +
      '<section><h3>வகுப்புகளும் நேரசூசியும்</h3><p class="small">2027 முதல் (சுற்றறிக்கை 32/2026) தரம் 6 – உயர்தரம்: 40 நிமிடம், நாளுக்கு 8 பாடவேளை. பாடசாலை வேறு நேரம் பின்பற்றினால் வகுப்புக்கு மாற்றலாம்.</p><a class="btn" href="#/tt" style="text-decoration:none;display:inline-block;margin-bottom:.5rem">🗓 நேரசூசி அட்டவணை (கிழமை × பாடவேளை)</a><div id="clsList">' + (st.classes || []).map(cls).join('') + '</div><button class="btn" id="addCls">➕ வகுப்பைச் சேர்</button></section>' +
      '<section><h3>தவணைத் திகதிகள் ' + esc(st.year) + '</h3><div class="row"><label>பாடசாலை வகை<select id="sType">' + [['ta', 'தமிழ்ப் பாடசாலை'], ['mu', 'முஸ்லிம் பாடசாலை'], ['si', 'சிங்களப் பாடசாலை']].map(function (o) { return '<option value="' + o[0] + '"' + (st.schoolType === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
        '<button class="btn" id="sCal">📅 அரசாங்கக் கலண்டரை ஏற்று (' + esc(st.year) + ')</button></div>' +
        (st.calSource && +st.calYear === +st.year ? '<p class="small muted">✓ ' + esc(st.calSource) + ' · ' + (st.calHolidays || []).length + ' அரச விடுமுறைகள்</p>' : '') +
        [0, 1, 2].map(function (t) { var x = st.terms[t]; return '<div class="row"><b class="tn">' + TM.TERM_NAMES[t] + '</b><label>ஆரம்பம்<input type="date" data-term="' + t + '" data-k="start" value="' + esc(x.start) + '"></label><label>முடிவு<input type="date" data-term="' + t + '" data-k="end" value="' + esc(x.end) + '"></label>' + (x.ranges && x.ranges.length > 1 ? '<span class="small">கட்டங்கள்: ' + esc(TM.termText(x)) + '</span>' : '') + '</div>'; }).join('') + '</section>' +
      '<section><h3>விடுமுறை நாட்கள்</h3><p class="small">போயா, அரச விடுமுறைகள், பாடசாலை நிகழ்வுகள் – சனி, ஞாயிறு தானாக விலக்கப்படும்.</p><div id="holList">' + (st.holidays || []).map(function (h, i) {
        return '<div class="row hol"><label>முதல்<input type="date" data-h="' + i + '" data-k="from" value="' + esc(h.from) + '"></label><label>வரை<input type="date" data-h="' + i + '" data-k="to" value="' + esc(h.to || '') + '"></label><label class="grow">பெயர்<input data-h="' + i + '" data-k="name" value="' + esc(h.name || '') + '"></label><button class="del" data-hdel="' + i + '">✕</button></div>';
      }).join('') + '</div><button class="btn" id="addHol">➕ விடுமுறை</button></section>' +
      '<section><h3>🔌 இணைப்புகள்</h3><p class="small">✨ AI (Gemini): <b>' + (GPAI.hasKey() ? '✓ இணைக்கப்பட்டது' : 'இல்லை') + '</b> · ☁ Google Drive: <b>' + (GPDrive.connected() ? '✓ இணைக்கப்பட்டது' : 'இல்லை') + '</b></p><a class="btn" href="#/connect" style="text-decoration:none;display:inline-block">🔌 இணைப்புகளை அமை →</a></section>' +
      '<section><h3>💾 Backup / மீள ஏற்று</h3><p class="small">' + (GPDrive.connected() ? '☁ Google Drive உடன் இணைக்கப்பட்டுள்ளது – தானாக backup ஆகிறது.' : 'உங்கள் தரவு இந்தத் தொலைபேசியில் மட்டும் உள்ளது. தொலைபேசி மாறினால் இழக்காமலிருக்க backup செய்க.') + '</p><a class="btn" href="#/backup" style="text-decoration:none;display:inline-block">💾 Backup / ☁ Google Drive →</a></section>' +
      '<section><h3>ஆரம்ப அமைப்பு</h3><a class="btn" href="#" data-tour style="text-decoration:none;display:inline-block;margin:0 .4rem .4rem 0">🧭 வழிகாட்டல் சுற்றுலா</a><a class="btn" href="#/start" style="text-decoration:none;display:inline-block">🧭 கேள்வி-கேள்வியாக மீண்டும் அமை</a></section>' +
      '<section><h3>💬 கருத்தும் பயன்பாட்டு எண்ணிக்கையும்</h3><p><a class="bigbtn" href="#/feedback">💬 கருத்து / யோசனை அனுப்பு</a></p>' +
        '<label class="chk"><input type="checkbox" id="sStats"' + (st.stats === false ? '' : ' checked') + '> 📊 அநாமதேயப் பயன்பாட்டு எண்ணிக்கை – நாளுக்கு ஒருமுறை: தரம், பாடம் மட்டும் (பெயர், பாடசாலை, மாணவர் விபரம் அனுப்பப்படா)</label></section>' +
      '<section><h3>🌐 இடைமுக மொழி</h3>' + GPI18N.picker() + '<p class="small muted">பொத்தான்கள், செய்திகள் இந்த மொழியில் வரும்; பாடக்குறிப்புகள் தமிழ்மொழிமூலமாகவே இருக்கும்.</p></section>' +
      '<section><h3>காட்சி</h3><label class="chk"><input type="checkbox" id="sColor"' + (st.color ? ' checked' : '') + '> வண்ண அச்சு (இல்லையெனின் கறுப்பு-வெள்ளை)</label></section>' +
      '<datalist id="subjL">' + SUBJECTS.map(function (s) { return '<option value="' + s + '">'; }).join('') + '</datalist>' +
      '<p class="small muted">எல்லா அமைப்புகளும் இந்தச் சாதனத்தில் மட்டும் சேமிக்கப்படுகின்றன.<a class="hid" id="admLock" href="' + esc((window.GPConfig && GPConfig.adminUrl) || '#/settings') + '" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">🔒</a></p></div>';
    wireBar();
    function commit(redraw) { TM.save(st); if (redraw) settings(); }
    GPAI.wireKeyCard('sk', function () { settings(); });
    if ($('#skDel')) $('#skDel').onclick = function () { if (confirm('Gemini key ஐ இந்தச் சாதனத்திலிருந்து நீக்கவா?')) { GPAI.setKey(''); settings(); } };
    $('#sName').oninput = function (e) { st.name = e.target.value; commit(); };
    $('#sSchool').oninput = function (e) { st.school = e.target.value; commit(); };
    $('#sYear').onchange = function (e) { st.year = +e.target.value || st.year; commit(true); };
    $('#sColor').onchange = function (e) { setColor(e.target.checked); };
    $('#addCls').onclick = function () { st.classes.push({ grade: '06', div: '', subject: '', pmin: 'auto', tt: {} }); commit(true); };
    $('#addHol').onclick = function () { st.holidays.push({ from: '', to: '', name: '' }); commit(true); };
    app.querySelectorAll('.cls').forEach(function (box) {
      var i = +box.dataset.i, c = st.classes[i];
      box.querySelectorAll('[data-k]').forEach(function (el) { el.onchange = function () { c[el.dataset.k] = el.value; commit(el.dataset.k === 'grade'); }; });
      box.querySelectorAll('[data-tt]').forEach(function (el) { el.onchange = function () { c.tt = c.tt || {}; c.tt[el.dataset.tt] = Math.max(0, +el.value || 0); c.want = TM.perWeek(c) || c.want; commit(); box.querySelector('.pw').textContent = 'வாரம் ' + TM.perWeek(c); }; });
    });
    app.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { if (confirm('இந்த வகுப்பை நீக்கவா?')) { st.classes.splice(+b.dataset.del, 1); commit(true); } }; });
    app.querySelectorAll('[data-term]').forEach(function (el) { el.onchange = function () { var x = st.terms[+el.dataset.term]; x[el.dataset.k] = el.value; delete x.ranges; delete x.auto; commit(); }; });
    $('#sType').onchange = function (e) { st.schoolType = e.target.value; commit(); };
    if ($('#admLock') && !(window.GPConfig && GPConfig.adminUrl)) $('#admLock').onclick = function (e) { e.preventDefault(); toast('admin link இன்னும் config.js இல் இல்லை'); };
    if ($('#sStats')) $('#sStats').onchange = function (e) { st.stats = e.target.checked ? undefined : false; commit(); };
    $('#sCal').onclick = function () {
      getJSON('data/calendar/' + st.year + '.json').then(function (c) { if (TM.applyCalendar(st, c, st.schoolType === 'mu' ? 'mu' : 'st')) { commit(true); toast('கலண்டர் ஏற்றப்பட்டது ✓'); } }, function () { toast(st.year + ' கலண்டர் இன்னும் app இல் இல்லை'); });
    };
    app.querySelectorAll('[data-h]').forEach(function (el) { el.onchange = function () { st.holidays[+el.dataset.h][el.dataset.k] = el.value; commit(); }; });
    app.querySelectorAll('[data-hdel]').forEach(function (b) { b.onclick = function () { st.holidays.splice(+b.dataset.hdel, 1); commit(true); }; });
  }
  function resources(g, s, lvl) {
    pageSize('A4');
    app.innerHTML = bar('வளங்கள் · தரம் ' + esc(g) + ' · ' + esc(lvl)) + '<div class="list" id="list"><p class="muted">ஏற்றுகிறது…</p></div>';
    wireBar();
    getJSON('data/resources.json').catch(function () { return {}; }).then(function (r) {
      var items = r[g + '/' + s + '/' + lvl] || r[g + '/' + s] || [];
      $('#list').innerHTML = items.length ? items.map(function (x) { return '<a class="card" href="' + esc(x.url) + '" target="_blank" rel="noopener"><b>' + esc(x.t) + '</b><small>' + esc(x.kind || '') + '</small></a>'; }).join('') :
        '<p class="muted">இந்தத் தேர்ச்சி மட்டத்துக்கான வளங்கள் விரைவில் சேர்க்கப்படும் (வள நூலகம்).</p>';
    });
  }

  /* ✨ background lessons: one quiet line under the today card */
  function autoLine(s) {
    var el = $('#autoLine'); if (!el) return;
    if (!s || !s.msg) { el.hidden = true; return; }
    el.hidden = false; el.innerHTML = '<a href="#/tools">' + (s.running ? '✨ பின்னணியில்: ' : '✨ ') + esc(s.msg) + '</a>';
  }
  window.addEventListener('gp-auto', function (e) {
    var s = e.detail; autoLine(s);
    if (!s.running && s.done && $('#tcard') && (location.hash === '' || location.hash === '#/' || location.hash === '#')) { st = TM.load(); if (!GPP.isOn(st)) GPTT.homeCard(ttEnv(), $('#tcard')); }
  });
  window.GPApp = { svgPng: svgPng, tex2plain: tex2plain, math: function (el) { return typeset(el); } };
  /* ?review=1 : opened inside the admin proof-check panel – show the lesson itself; no setup, tour, news or background work */
  var REVIEW = /[?&]review=1/.test(location.search);
  if (REVIEW) document.documentElement.classList.add('review');
  function ttEnv() { return { app: app, st: st, lib: lib, addData: addData, bar: bar, wireBar: wireBar, toast: toast, schemeFor: schemeFor, allLessons: allLessons, pageSize: pageSize, typeset: typeset, wirePrint: wirePrint }; }

  /* ---------- router ---------- */
  function route() {
    var h = location.hash.replace(/^#\/?/, ''), p = h.split('/');
    st = TM.load();
    lib.schemes = builtin.concat(GPAI.schemeEntries());
    document.body.classList.toggle('bw', !st.color);
    window.scrollTo(0, 0);
    if (!p[0]) try { sessionStorage.removeItem('gp.task'); } catch (e) { }   // home: the task is behind us
    var UE = { app: app, st: st, lib: lib, bar: bar, wireBar: wireBar, getJSON: getJSON, toast: toast, typeset: typeset, route: route }, stu = !REVIEW && GPUI.isStudent(), OPEN = { viz: 1, game: 1, papers: 1, task: 1, potti: 1, arcade: 1, help: 1, feedback: 1 };
    document.body.classList.toggle('stu', stu);
    if (!REVIEW) { GPKuru.mount(function () { UE.st = TM.load(); UE.lib = lib; return UE; }); GPKuru.show(!(p[0] === 'start' || p[0] === 'ct' || !stu && !p[0] && !st.onboarded && !(st.classes || []).length && !GPP.isOn(st))); }
    GPNav.tabs(st, stu || !REVIEW && ((st.classes || []).length || GPP.isOn(st)) && p[0] !== 'start' && p[0] !== 'ct' && !(p[0] === 'p1' && p[1] === 'setup'));
    if (p[0] === 'potti' && !GPUI.side() && !st.onboarded && !(st.classes || []).length && !GPP.isOn(st)) { try { localStorage.setItem('gp.side', 's'); } catch (e) { } return route(); }   // a class link opened by a new pupil
    if (p[0] === 'potti') { pageSize('A4'); return GPContest.view(UE, p[1], p[2], p[3]); }
    if (p[0] === 'arcade') { pageSize('A4'); return GPArcade.view(UE, p[1], p[2]); }
    if (p[0] === 'task') { pageSize('A4'); return GPUI.task(UE, p[1]); }
    if (!REVIEW && !p[0] && !GPUI.side() && !st.onboarded && !(st.classes || []).length && !GPP.isOn(st)) { pageSize('A4'); return GPUI.gate(UE); }
    if (stu && !OPEN[p[0]] && !((p[0] === 'lp' || p[0] === 'ws') && /^lib(:|%3A)/i.test(p[1] || ''))) { pageSize('A4'); return GPUI.student(UE); }
    if (p[0] === 'res') return resources(p[1], p[2], p.slice(3).join('/'));
    if (!REVIEW && window.GPStore && !GPStore.ok && !window.__gpNsSeen && p[0] !== 'help') {   // saving blocked: say so once, before the questions
      window.__gpNsSeen = true; pageSize('A4');
      app.innerHTML = GPStore.help() + '<p style="text-align:center"><a class="btn" href="#/start">இப்போதைக்குத் தொடர்க →</a></p>';
      return;
    }
    if (GPP.isOn(st) && !(st.classes || []).length) {   // Grade 1–2 class teacher only: the subject-teacher screens point to their own
      var P1 = { today: '#/p1', week: '#/p1', tt: '#/p1/tt', term: '#/p1/term' }[p[0]];
      if (P1) { GPNav.swap(P1); return; }
    }
    if (p[0] === 'p1') return GPP.view({ app: app, st: st, getJSON: getJSON, bar: bar, wireBar: wireBar, printBtns: printBtns, wirePrint: wirePrint, pageSize: pageSize, toast: toast }, p);
    if (!REVIEW && (p[0] === 'start' || p[0] === 'ct') || !REVIEW && (!st.onboarded && !(st.classes && st.classes.length) && !GPP.isOn(st) && p[0] !== 'paste' && p[0] !== 'help' && p[0] !== 'backup' && p[0] !== 'invite' && p[0] !== 'viz' && p[0] !== 'game' && !(stu && OPEN[p[0]]) && !((p[0] === 'lp' || p[0] === 'ws') && /^lib(:|%3A)/i.test(p[1] || '')))) {
      pageSize('A4');
      GPStart.run({ app: app, st: st, SUBJECTS: SUBJECTS, toast: toast, getJSON: getJSON, done: function () { if (location.hash === '#/') route(); else location.hash = '#/'; } }, p[0] === 'ct' ? { from: 'grade' } : null);
      if (!st.onboarded && !p[0]) { app.insertAdjacentHTML('afterbegin', '<div style="text-align:center;padding-top:.6rem">' + GPUI.toggle() + '</div>'); GPUI.wireToggle(UE); }
      return;
    }
    switch (p[0]) {
      case 'list': return list(p[1] === 'ws' ? 'ws' : 'lp');
      case 'lp': case 'ws': return lessonView(p[0], p.slice(1).join('/'));
      case 'all': return allView(p[1], p[2], p[3]);
      case 'term': return p[1] != null ? termView(+p[1], +(p[2] || 0)) : termList();
      case 'settings': return settings();
      case 'connect': pageSize('A4'); return connectView();
      case 'tt': pageSize('A4'); return GPTT.editor(ttEnv());
      case 'today': pageSize('A4'); return GPTT.day(ttEnv());
      case 'day': pageSize('A4'); return GPTT.day(ttEnv(), p[1]);
      case 'week': return GPTT.week(ttEnv(), p[1]);
      case 'bundle': return GPTT.bundle(ttEnv(), p[1], p[2], p[3]);
      case 'bulk': pageSize('A4'); return bulkView();
      case 'feedback': pageSize('A4'); return GPFeedback.view({ app: app, st: st, bar: bar, wireBar: wireBar });
      case 'help': pageSize('A4'); return GPHelp.view({ app: app, bar: bar, wireBar: wireBar });
      case 'backup': pageSize('A4'); return GPDrive.view({ app: app, bar: bar, wireBar: wireBar });
      case 'share': return shareView(decodeURIComponent(p[1] || ''));
      case 'invite': pageSize('A4'); return GPNav.invite({ app: app, bar: bar, wireBar: wireBar, toast: toast });
      case 'paste': return paste();
      case 'news': pageSize('A4'); return GPNews.view({ app: app, st: st, bar: bar, wireBar: wireBar, getJSON: getJSON, toast: toast });
      case 'viz': pageSize('A4'); return GPViz.view({ app: app, bar: bar, wireBar: wireBar, toast: toast }, p[1]);
      case 'game': pageSize('A4'); return GPGames.view({ app: app, st: st, lib: lib, bar: bar, wireBar: wireBar, getJSON: getJSON, toast: toast, typeset: typeset }, p[1], p[2], p[3]);
      case 'maker': pageSize('A4'); return GPMaker.view(Object.assign(UE, { printBtns: printBtns, wirePrint: wirePrint, toWord: toWord }), p[1]);
      case 'marks': pageSize('A4'); return GPMarks.view(Object.assign(UE, { printBtns: printBtns, wirePrint: wirePrint, pageSize: pageSize }), p[1], p[2], p[3]);
      case 'rem': pageSize('A4'); return GPMarks.rem(UE);
      case 'assign': pageSize('A4'); return GPUI.assign(UE, p[1], p[2]);
      case 'papers': pageSize('A4'); return GPPapers.view({ app: app, st: st, bar: bar, wireBar: wireBar, getJSON: getJSON, toast: toast }, p[1], p[2]);
      case 'tools': pageSize('A4'); return GPNews.tools(Object.assign(ttEnv(), { getJSON: getJSON }));
      case 'plan': pageSize('A4'); return GPPlan.view({ app: app, st: st, lib: lib, getJSON: getJSON, SUBJECTS: SUBJECTS, bar: bar, wireBar: wireBar, toast: toast, addData: addData });
      default: return home();
    }
  }
  window.addEventListener('hashchange', route);
  document.addEventListener('dragover', function (e) { e.preventDefault(); });
  document.addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer.files.length) importFiles(e.dataTransfer.files).then(function (n) { if (n) location.hash = '#/list/lp'; }); });
  var odBack = GPOneDrive.finish();   // returning from Microsoft sign-in
  if (odBack) odBack.then(function (s) { toast('Ⓜ Microsoft இணைக்கப்பட்டது ✓ ' + (s.user || '')); route(); }, function (e) { toast('✗ ' + GPOneDrive.errText(e)); });
  Promise.all([getJSON('data/library.json').catch(function () { return {}; }), getJSON('data/images/index.json').catch(function () { return {}; })]).then(function (r) {
    lib = r[0] || lib; builtin = (lib.schemes || []).slice(); if (window.GPFig) GPFig.setBank(r[1]); route();
  });
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(function () { });
  GPNews.watchUpdate();
  setTimeout(function () { try { GPFeedback.ping(TM.load()); } catch (e) { } }, 4000);   // 📊 anonymous daily count (⚙ to turn off)
  if (!REVIEW) setTimeout(function () { st = TM.load(); GPTT.prefill(ttEnv()); }, 6000);   // ✨ next school days, quietly, with the teacher's own key
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { st = TM.load(); GPTT.prefill(ttEnv()); } });
})();
