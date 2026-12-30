/* GuruPlan – வினாத்தாள் தயாரிப்பு (#/maker, #/maker/<id>): a question paper + answers out of the library's own worksheets.
   The teacher picks class, units and marks; build() chooses questions whose answers are known and adds up to those marks, spread over the units.
   Every question can be swapped, changed, removed; own questions can be added. With the teacher's Gemini key more questions can be asked for (marked AI).
   Papers stay on this device (gp.papers, last 15). Nothing is sent anywhere. */
var GPMaker = (function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ROM = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'], KEY = 'gp.papers', S = null, pool = {}, env = null;
  var TYPES = [['s', 'சிறு தேர்வு', 20, 30], ['u', 'அலகுத் தேர்வு', 40, 60], ['t', 'தவணைப் பரீட்சை', 100, 120]];
  var PART = [['பகுதி I – குறு விடை வினாக்கள்', 'சரியான விடையைத் தெரிவு செய்க / குறிப்பிட்டவாறு விடையளிக்க.'], ['பகுதி II – சுருக்க விடை வினாக்கள்', 'வழங்கப்பட்ட இடத்தில் விடை எழுதுக.'], ['பகுதி III – அமைப்புக் கட்டுரை வினாக்கள்', 'விரிவாக விடை எழுதுக.']];
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function save(p) { var L = load().filter(function (x) { return x.id !== p.id; }); L.unshift(p); try { localStorage.setItem(KEY, JSON.stringify(L.slice(0, 15))); } catch (e) { env.toast('சாதனத்தில் இடம் இல்லை. பழைய தாள்களை நீக்குங்கள்.'); } }

  /* ---------- questions with a known answer ---------- */
  var REF = /மேலே|மேற்குறி|மேலுள்ள|முந்தைய வினா|படத்|உருவில்|உருவைக்|வரிப்பட|அட்டவணை|வரைபில்|பந்தியை|கீழே தரப்பட்டுள்ள (உரு|படம்)|இப்பரிசோதனை|வகுப்பில் (நீங்கள்|செய்த)|குழுவாக/;
  function partOf(q) { return /^(mcq|tf|match)$/.test(q.kind) ? 0 : (+q.mk || 0) >= 4 && !/^(subl|table)$/.test(q.kind) ? 2 : 1; }
  function harvest(file, unit) {
    var out = [];
    ((file && file.lessons) || []).forEach(function (L) {
      (L.att || []).forEach(function (w) {
        if (w.type !== 'ws' || !Array.isArray(w.key)) return;
        var n = 0, K = {}, dup = false, tot = 0; (w.parts || []).forEach(function (p) { tot += (p.qs || []).length; });
        w.key.forEach(function (k) { if (!Array.isArray(k) || k.length < 2) return; var i = parseInt(k[0], 10); if (K[i] != null) dup = true; K[i] = String(k[1]); });
        if (dup || Object.keys(K).length !== tot) return;      // the key must answer every question, once
        (w.parts || []).forEach(function (p) {
          (p.qs || []).forEach(function (q) {
            n++; var a = K[n], mk = +q.mk; if (!a || !(mk > 0) || q.kind === 'flow' || !q.q || GPGames.BAD.test(q.q) || (q.items || []).some(function (x) { return GPGames.BAD.test(x); })) return;
            if (q.fig && q.fig.type === 'image' && !(typeof GPFig !== 'undefined' && (GPFig.hasArt ? GPFig.hasArt(q.fig) : GPFig.bank[q.fig.id]))) return;   // the picture has not been drawn yet
            if (REF.test(q.q) && !q.fig && !(q.kind === 'table' && /அட்டவணை/.test(q.q) && !/மேலே|மேலுள்ள/.test(q.q))) return;
            var r = { q: q.q, mk: mk, kind: q.kind, a: a, u: unit, t: L.topic_short || L.topic || '' }; ['opts', 'items', 'left', 'right', 'head', 'rows', 'n', 'h', 'fig'].forEach(function (f) { if (q[f] != null) r[f] = q[f]; });
            if (r.items && /^(sub|subl|tf)$/.test(q.kind)) r.items = r.items.map(function (x) { return String(x).replace(/^\s*\(?(i{1,3}|iv|vi{0,3}|ix|x|\d|[a-eஅஆஇஈ])\)\s*/, '').replace(/^\s*\d+[.)]\s*$/, ''); });
            if (q.kind === 'mcq') { var i = GPGames.pickOpt(q.opts || [], a); if (i < 0) return; r.ai = i; }
            if (q.kind === 'tf' && !GPGames.marks(a, (q.items || []).length)) return;
            out.push(r);
          });
        });
      });
    });
    return out;
  }
  function same(a, b) { return GPGames.flat(a.q).slice(0, 80) === GPGames.flat(b.q).slice(0, 80) && String(a.items || a.opts || '') === String(b.items || b.opts || ''); }
  function uniq(L) { var out = []; L.forEach(function (q) { if (!out.some(function (x) { return same(x, q); })) out.push(q); }); return out; }
  /* choose: about 40 % / 35 % / 25 % for the three parts, units in turn, total as near to M as the questions allow */
  function build(L, M) {
    var best = null, tryN = 0, sum = function (P) { return P.reduce(function (t, q) { return t + q.mk; }, 0); };
    if (sum(L) <= M) best = L.slice();
    else while (tryN++ < 160) {
      var R = GPGames.mix(L), used = {}, P = [], tot = 0, share = [0.4, 0.35, 0.25].map(function (x) { return Math.round(x * M); });
      for (var k = 0; k < 3; k++) {
        var part = 0, C = R.filter(function (q) { return partOf(q) === k; });
        while (C.length) { C.sort(function (a, b) { return (used[a.u] || 0) - (used[b.u] || 0); }); var q = C.shift(); if (part + q.mk > share[k] + (k === 1 ? 1 : 0) || tot + q.mk > M) continue; P.push(q); used[q.u] = (used[q.u] || 0) + q.mk; part += q.mk; tot += q.mk; }
      }
      R.filter(function (q) { return P.indexOf(q) < 0; }).forEach(function (q) { if (tot + q.mk <= M) { P.push(q); tot += q.mk; } });
      if (!best || tot > sum(best)) best = P; if (tot === M) break;
    }
    return order(best);
  }
  function order(L) {
    return L.sort(function (a, b) { return partOf(a) - partOf(b) || (partOf(a) ? 0 : 'mcq tf match'.indexOf(a.kind) - 'mcq tf match'.indexOf(b.kind)) || a.mk - b.mk; });
  }

  /* ---------- page 1: what paper? ---------- */
  function units(g, s) { return (env.lib.lessons || []).filter(function (x) { return +x.grade === +g && x.subject === s; }); }
  function setup() {
    var H = {}; (env.lib.lessons || []).forEach(function (x) { (H[+x.grade] = H[+x.grade] || {})[x.subject] = 1; });
    var c = (env.st.classes || [])[0] || {}, gs = Object.keys(H).map(Number).sort(function (a, b) { return a - b; }); if (!S) S = { g: H[+c.grade] ? +c.grade : H[8] ? 8 : gs[0], s: c.subject || 'விஞ்ஞானம்', ty: 'u', mk: 40, on: null, term: 0 };
    env.app.innerHTML = env.bar('வினாத்தாள் தயாரி') + '<div class="settings mk" id="mk"></div>'; env.wireBar();
    var T = {}, el = document.getElementById('mk');
    function terms() { T = {}; var sc = (env.lib.schemes || []).filter(function (x) { return +x.grade === S.g && x.subject === S.s; })[0]; draw(); if (sc && sc.file && !/^local:/.test(sc.file)) env.getJSON(sc.file).then(function (d) { (d.levels || []).forEach(function (l) { T[l.lvl] = +l.term || 0; }); if (document.body.contains(el)) draw(); }, function () { }); }
    function termOf(x) { return T[x.lvl] || T[String(x.lvl).split(/[\/,]/)[0].trim()] || 0; }
    function draw() {
      var ss = Object.keys(H[S.g]).sort(); if (ss.indexOf(S.s) < 0) { S.s = ss[0]; S.on = null; return terms(); }
      var U = units(S.g, S.s), has = {}; U.forEach(function (x) { has[termOf(x)] = 1; }); if (S.on) S.on = S.on.filter(function (f) { return U.some(function (x) { return x.file === f; }); });
      var V = U.filter(function (x) { return !S.term || termOf(x) === S.term; }); if (!V.length) { S.term = 0; V = U; } if (!S.on) S.on = V.map(function (x) { return x.file; });
      var mine = load();
      el.innerHTML = '<div class="gmsel"><label>தரம் <select id="mkG">' + gs.map(function (g) { return '<option' + (g === S.g ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select></label><label>பாடம் <select id="mkS">' + ss.map(function (x) { return '<option' + (x === S.s ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></label></div>' +
        '<h2 class="sech">எந்த வகைத் தாள்?</h2><div class="mkt" role="group">' + TYPES.map(function (t) { return '<button type="button" data-ty="' + t[0] + '"' + (t[0] === S.ty ? ' class="on" aria-pressed="true"' : '') + '><b>' + t[1] + '</b><small>' + t[2] + ' புள்ளி</small></button>'; }).join('') + '</div><label class="mkm">மொத்தப் புள்ளி <input type="number" id="mkM" min="10" max="150" step="5" inputmode="numeric" value="' + S.mk + '"></label>' +
        '<h2 class="sech">எந்த அலகுகள்?</h2>' + (Object.keys(has).some(Number) ? '<div class="chips">' + [0, 1, 2, 3].filter(function (t) { return !t || has[t]; }).map(function (t) { return '<button type="button" class="chip' + (S.term === t ? ' on' : '') + '" data-term="' + t + '">' + (t ? 'தவணை ' + t : 'எல்லாம்') + '</button>'; }).join('') + '</div>' : '') +
        '<div class="plist">' + V.map(function (x) { return '<label class="prow pk1"><input type="checkbox" value="' + esc(x.file) + '"' + (S.on.indexOf(x.file) >= 0 ? ' checked' : '') + '><span><b>' + esc(String(x.title).replace(/\s*\(பா\.வே\.[^)]*\)\s*$/, '')) + '</b></span></label>'; }).join('') + '</div>' +
        '<button class="bigbtn gem big1 mkgo" id="mkGo"' + (S.on.length ? '' : ' disabled') + '>தாள் தயாரி</button>' +
        (mine.length ? '<h2 class="sech">என் தாள்கள்</h2><div class="plist">' + mine.map(function (p) { return '<div class="prow">' + GPUI.ic('paper') + '<a href="#/maker/' + p.id + '"><b>தரம் ' + p.g + ' ' + esc(p.s) + ' – ' + esc(p.title) + '</b><small>' + total(p) + ' புள்ளி · ' + new Date(+p.id).toLocaleDateString('en-GB') + '</small></a><button class="pdel" data-del="' + p.id + '" aria-label="நீக்கு">' + GPUI.ic('x') + '</button></div>'; }).join('') + '</div>' : '');
      document.getElementById('mkG').onchange = function () { S.g = +this.value; S.on = null; S.term = 0; terms(); }; document.getElementById('mkS').onchange = function () { S.s = this.value; S.on = null; S.term = 0; terms(); };
      document.getElementById('mkM').onchange = function () { S.mk = Math.max(10, Math.min(150, +this.value || 40)); this.value = S.mk; };
      el.onclick = function (e) {
        var b = e.target.closest('[data-ty],[data-term],[data-del]'); if (!b) return;
        if (b.dataset.ty) { S.ty = b.dataset.ty; S.mk = TYPES.filter(function (t) { return t[0] === S.ty; })[0][2]; draw(); }
        else if (b.dataset.term) { S.term = +b.dataset.term; S.on = null; draw(); }
        else if (confirm('இந்தத் தாளை நீக்கவா?')) { localStorage.setItem(KEY, JSON.stringify(load().filter(function (p) { return String(p.id) !== b.dataset.del; }))); draw(); }
      };
      el.querySelectorAll('.pk1 input').forEach(function (i) { i.onchange = function () { S.on = Array.prototype.map.call(el.querySelectorAll('.pk1 input:checked'), function (x) { return x.value; }); document.getElementById('mkGo').disabled = !S.on.length; }; });
      document.getElementById('mkGo').onclick = function () {
        var b = this; b.disabled = true; b.textContent = 'வினாக்களைத் தெரிவு செய்கிறது…'; S.mk = Math.max(10, Math.min(150, +document.getElementById('mkM').value || S.mk));
        fetchPool(S.on).then(function (L) {
          if (L.length < 3) { b.disabled = false; b.textContent = 'தாள் தயாரி'; return env.toast('இந்த அலகுகளில் போதிய வினாக்கள் இல்லை. வேறு அலகுகளையும் தெரிவு செய்யுங்கள்.'); }
          var ty = TYPES.filter(function (t) { return t[0] === S.ty; })[0], p = { id: Date.now(), g: S.g, s: S.s, ty: S.ty, want: S.mk, files: S.on.slice(), title: (S.ty === 't' && S.term ? ['', 'முதலாம்', 'இரண்டாம்', 'மூன்றாம்'][S.term] + ' ' : '') + ty[1], mins: S.mk === ty[2] ? ty[3] : Math.max(20, Math.round(S.mk * 1.3 / 10) * 10), items: build(L, S.mk) };
          save(p); location.hash = '#/maker/' + p.id;
        }, function () { b.disabled = false; b.textContent = 'தாள் தயாரி'; env.toast('வினாக்களை ஏற்ற முடியவில்லை. இணையத்தைப் பார்க்கவும்.'); });
      };
    }
    terms();
  }
  function fetchPool(F) { return Promise.all(F.map(function (f) { return pool[f] ? Promise.resolve(pool[f]) : env.getJSON(f).then(function (d) { return (pool[f] = harvest(d, f)); }); })).then(function (R) { return uniq(R.reduce(function (a, b) { return a.concat(b); }, [])); }); }
  function total(p) { return p.items.reduce(function (t, q) { return t + (+q.mk || 0); }, 0); }

  /* ---------- page 2: the paper ---------- */
  function key(q) {
    if (q.kind === 'mcq' && q.ai != null) return '<b>(' + 'abcdef'[q.ai] + ')</b> ' + GPRender.rich(q.opts[q.ai]);
    if (q.kind === 'tf') { var m = GPGames.marks(q.a, q.items.length); if (m) return m.map(function (v, i) { return '(' + ROM[i] + ') ' + (v ? '✓' : '✗'); }).join(' &nbsp; '); }
    return GPRender.rich(q.a);
  }
  function doc(p, what) {
    var st = env.st, y = new Date().getFullYear(), tot = total(p), n = 0, bw = !st.color, h = '', head = '<span>' + esc(st.school || '') + '</span><span>தரம் ' + p.g + ' – ' + esc(p.s) + '</span><span>' + esc(p.title) + '</span>';
    if (what !== 'key') {
      h = '<div class="mkh">' + (st.school ? '<h1>' + esc(st.school) + '</h1>' : '') + '<h2>' + esc(p.title) + ' – ' + (st.year || y) + '</h2><div class="mkr"><b>தரம் ' + p.g + '</b><b>' + esc(p.s) + '</b><b>நேரம்: ' + time(p.mins) + '</b><b>புள்ளிகள்: ' + tot + '</b></div></div><div class="wshead"><span>பெயர் : ………………………………………………</span><span>சுட்டெண் : ………………</span><span>பெற்ற புள்ளி : …… / ' + tot + '</span></div><p class="mki">எல்லா வினாக்களுக்கும் விடை எழுதுக.</p>';
      [0, 1, 2].forEach(function (k) {
        var L = p.items.filter(function (q) { return partOf(q) === k; }); if (!L.length) return;
        h += '<h3 class="part">' + PART[k][0] + ' <span class="mkp">(' + L.reduce(function (t, q) { return t + +q.mk; }, 0) + ' புள்ளி)</span></h3><p class="mki">' + PART[k][1] + '</p>';
        L.forEach(function (q) { n++; h += '<div class="mkq" data-i="' + p.items.indexOf(q) + '">' + GPRender.question(q, n, { bw: bw }) + '<div class="mkb no-print"><small>' + (q.gem ? 'AI – சரிபார்க்க · ' : q.own ? 'உங்கள் வினா · ' : '') + esc(q.t || '') + '</small><button data-do="swap">மாற்று</button><button data-do="edit">திருத்து</button><button data-do="del" aria-label="நீக்கு">' + GPUI.ic('x') + '</button></div></div>'; });
      });
      h = GPRender.sheet(head, h + '<p class="mke">— முடிவு —</p>', 'mkpaper');
    }
    if (what !== 'q') {
      n = 0; var r = ''; [0, 1, 2].forEach(function (k) { p.items.filter(function (q) { return partOf(q) === k; }).forEach(function (q) { n++; r += '<tr><td class="c">' + n + '</td><td>' + key(q) + '</td><td class="c">' + esc(q.mk) + '</td></tr>'; }); });
      h += GPRender.sheet(head, '<h2 class="mkk">விடைகளும் புள்ளி வழங்கும் திட்டமும்</h2><table class="grid"><thead><tr><th style="width:16mm">வினா</th><th>விடை</th><th style="width:16mm">புள்ளி</th></tr></thead><tbody>' + r + '<tr><td></td><td><b>மொத்தம்</b></td><td class="c"><b>' + tot + '</b></td></tr></tbody></table>', 'mkkey keypage');
    }
    return h;
  }
  function time(m) { return m < 60 ? m + ' நிமிடம்' : Math.floor(m / 60) + ' மணி' + (m % 60 ? ' ' + m % 60 + ' நிமிடம்' : ''); }
  function paper(id) {
    var p = load().filter(function (x) { return String(x.id) === id; })[0], what = 'q'; if (!p) { location.replace('#/maker'); return; }
    env.app.innerHTML = env.bar('தரம் ' + p.g + ' ' + esc(p.s), env.printBtns() + '<button class="ib pr" id="mkW">Word</button>') +
      '<div class="mkc no-print"><div class="mkseg" role="group"><button data-w="q" class="on">தாள்</button><button data-w="key">விடைகள்</button><button data-w="both">இரண்டும்</button></div><p id="mkI"></p><div class="mkx"><button class="btn" id="mkAll">வேறு தெரிவு</button><button class="btn" id="mkAdd">+ என் வினா</button><button class="btn" id="mkAi">AI: மேலும் வினா</button><a class="btn" href="#/potti/new/' + p.id + '">வகுப்புப் போட்டியாக்கு</a><button class="btn" id="mkM">புள்ளி இடு</button><button class="btn" id="mkT">தலைப்பு, நேரம்</button></div></div><main id="doc" class="doc"></main>'; env.wireBar(); env.wirePrint();
    var D = document.getElementById('doc');
    function draw() {
      D.innerHTML = doc(p, what); var t = total(p); document.getElementById('mkI').innerHTML = '<b>' + p.items.length + '</b> வினா · <b>' + t + '</b> புள்ளி' + (t !== p.want ? ' (நீங்கள் கேட்டது ' + p.want + (t < p.want ? '; மேலும் சேர்க்கலாம்' : '') + ')' : '') + ' · அச்சிடுமுன் ஒருமுறை வாசித்துச் சரிபாருங்கள்.';
      env.typeset(D);
    }
    function keep() { order(p.items); save(p); draw(); }
    env.app.querySelector('.mkseg').onclick = function (e) { var b = e.target.closest('[data-w]'); if (!b) return; what = b.dataset.w; this.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); };
    D.onclick = function (e) {
      var b = e.target.closest('[data-do]'); if (!b) return; var i = +b.closest('.mkq').dataset.i, q = p.items[i];
      if (b.dataset.do === 'del') { p.items.splice(i, 1); return keep(); } if (b.dataset.do === 'edit') return form(q, function (r) { p.items[i] = r; keep(); });
      b.disabled = true; fetchPool(p.files).then(function (L) {
        var C = GPGames.mix(L.concat(p.more || []).filter(function (x) { return partOf(x) === partOf(q) && !same(x, q) && !p.items.some(function (y) { return same(x, y); }); })), f = C.filter(function (x) { return x.mk === q.mk; })[0] || C.sort(function (a, c) { return Math.abs(a.mk - q.mk) - Math.abs(c.mk - q.mk); })[0];
        b.disabled = false; if (!f) return env.toast('இந்தப் பகுதிக்கு வேறு வினா இல்லை. «AI: மேலும் வினா» அல்லது «+ என் வினா» பயன்படுத்துங்கள்.'); p.items[i] = f; keep();
      }, function () { b.disabled = false; env.toast('இணையத்தைப் பார்க்கவும்.'); });
    };
    document.getElementById('mkAll').onclick = function () { var b = this; if ((p.items.some(function (q) { return q.own || q.ed; })) && !confirm('நீங்கள் சேர்த்த / திருத்திய வினாக்கள் நீங்கும். தொடரவா?')) return; b.disabled = true; fetchPool(p.files).then(function (L) { b.disabled = false; p.items = build(uniq(L.concat(p.more || [])), p.want); keep(); }, function () { b.disabled = false; env.toast('இணையத்தைப் பார்க்கவும்.'); }); };
    document.getElementById('mkAdd').onclick = function () { form({ kind: 'lines', mk: 2, q: '', a: '', n: 3, own: 1 }, function (r) { p.items.push(r); keep(); env.toast('வினா சேர்க்கப்பட்டது'); }); };
    document.getElementById('mkM').onclick = function () { GPMarks.fromPaper(env, p, total(p)); };
    document.getElementById('mkT').onclick = function () { pop('<label>தலைப்பு<input id="fT" value="' + esc(p.title) + '"></label><label>நேரம் (நிமிடம்)<input id="fM" type="number" min="10" max="240" value="' + p.mins + '"></label>', function (o) { p.title = o.querySelector('#fT').value.trim() || p.title; p.mins = +o.querySelector('#fM').value || p.mins; keep(); return true; }); };
    document.getElementById('mkW').onclick = function () { var b = this; b.disabled = true; env.typeset(D).then(function () { return env.toWord(doc(p, what), (what === 'key' ? 'விடைகள்' : 'வினாத்தாள்') + ' தரம்' + p.g + ' ' + p.s + ' ' + p.title); }).then(function () { b.disabled = false; }, function () { b.disabled = false; env.toast('Word கோப்பு உருவாகவில்லை. மீண்டும் முயலுங்கள்.'); }); };
    document.getElementById('mkAi').onclick = function () {
      var b = this; if (!GPAI.hasKey()) { try { sessionStorage.setItem('gp.back', location.hash); } catch (e) { } env.toast('இதற்கு உங்கள் Gemini key தேவை (இலவசம்). ஒருமுறை இணைத்தால் போதும்.'); location.hash = '#/connect'; return; }
      b.disabled = true; b.textContent = 'AI எழுதுகிறது…';
      Promise.all(p.files.slice(0, 6).map(function (f) { return env.getJSON(f); })).then(function (F) { return GPAI.ask(prompt(p, F), { temp: 0.6 }); }).then(function (r) {
        var N = read(r.text, p); if (!N.length) throw new Error('வினாக்கள் சரியாக வரவில்லை. மீண்டும் முயலுங்கள்.');
        p.more = uniq((p.more || []).concat(N)); var t = total(p), add = N.filter(function (q) { return !p.items.some(function (y) { return same(y, q); }); }).filter(function (q) { if (t + q.mk <= p.want) { t += q.mk; return true; } }); p.items = order(p.items.concat(add)); save(p); if (document.body.contains(D)) draw();
        env.toast(add.length ? add.length + ' AI வினாக்கள் சேர்க்கப்பட்டன. சரிபாருங்கள்.' : N.length + ' புதிய வினாக்கள் தயார். «மாற்று» அழுத்தினால் வரும்.');
      }).catch(function (e) { env.toast(GPAI.errText ? GPAI.errText(e) : e.message); }).then(function () { b.disabled = false; b.textContent = 'AI: மேலும் வினா'; });
    };
    draw();
  }

  /* ---------- small forms ---------- */
  function pop(html, ok) {
    var o = document.createElement('div'); o.className = 'nudge no-print'; o.innerHTML = '<form class="nudge-in mkf">' + html + '<div class="mkfb"><button type="button" class="btn">வேண்டாம்</button><button class="bigbtn gem">சேமி</button></div></form>'; document.body.appendChild(o);
    o.onclick = function (e) { if (e.target === o || e.target.closest('.btn')) o.remove(); }; o.querySelector('form').onsubmit = function (e) { e.preventDefault(); if (ok(o)) o.remove(); }; var f = o.querySelector('textarea,input'); if (f) f.focus();
  }
  function form(q, ok) {
    var k = q.kind, list = k === 'mcq' ? q.opts : /^(tf|sub|subl)$/.test(k) ? q.items : null, free = q.own || k === 'lines' || k === 'mcq';
    pop('<label>வினா<textarea id="fQ" rows="3" required>' + esc(q.q) + '</textarea></label>' + (q.own ? '<label>விடை வகை<select id="fK"><option value="lines">எழுதும் விடை</option><option value="mcq"' + (k === 'mcq' ? ' selected' : '') + '>பல்தேர்வு</option></select></label>' : '') +
      (list || q.own ? '<label id="fLl"' + (q.own && k !== 'mcq' ? ' hidden' : '') + '>' + (k === 'mcq' || q.own ? 'தெரிவுகள் (ஒரு வரிக்கு ஒன்று)' : 'உப வினாக்கள் (ஒரு வரிக்கு ஒன்று)') + '<textarea id="fL" rows="4">' + esc((list || []).join('\n')) + '</textarea></label>' : '') +
      '<label>விடை' + (k === 'mcq' ? ' (சரியான தெரிவை அப்படியே)' : k === 'tf' ? ' (உ-ம்: ✓ ✗ ✓)' : '') + '<textarea id="fA" rows="2">' + esc(k === 'mcq' && q.ai != null ? q.opts[q.ai] : q.a) + '</textarea></label><label>புள்ளி<input id="fM" type="number" min="1" max="30" value="' + esc(q.mk) + '"></label>', function (o) {
      var v = function (i) { var e = o.querySelector(i); return e ? e.value.trim() : ''; }, r = JSON.parse(JSON.stringify(q)), L = v('#fL').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      r.q = v('#fQ'); r.a = v('#fA'); r.mk = Math.max(1, +v('#fM') || 1); r.ed = 1; if (q.own) { r.kind = v('#fK'); if (r.kind === 'lines') { delete r.opts; delete r.ai; r.n = Math.max(2, r.mk); } }
      if (r.kind === 'mcq') { r.opts = L; r.ai = GPGames.pickOpt(L, r.a); if (L.length < 2 || L.length > 6 || r.ai < 0) { env.toast('விடை, தெரிவுகளில் ஒன்றாக இருக்க வேண்டும்.'); return false; } }
      else if (list) { r.items = L; if (r.kind === 'tf' && !GPGames.marks(r.a, L.length)) { env.toast('ஒவ்வொரு கூற்றுக்கும் ✓ அல்லது ✗ (சரி / பிழை) எழுதுங்கள்.'); return false; } }
      ok(r); return true;
    });
    var K = document.getElementById('fK'); if (K) K.onchange = function () { document.getElementById('fLl').hidden = this.value !== 'mcq'; };
  }

  /* ---------- more questions with the teacher's own key ---------- */
  function prompt(p, F) {
    var T = F.map(function (d) { return (d.lessons || []).map(function (L) { return '• ' + (L.topic || '') + '\n  பேறுகள்: ' + (L.lo || []).join(' ') + '\n  உள்ளடக்கம்: ' + (L.att || []).filter(function (a) { return a.type === 'note'; }).map(function (a) { return (a.secs || []).map(function (s) { return s.join(': '); }).join(' ') + ' ' + (a.sum || []).join(' '); }).join(' ').slice(0, 900); }).join('\n'); }).join('\n').replace(/<[^>]+>/g, '').slice(0, 14000);
    return 'நீங்கள் இலங்கைத் தமிழ்மொழி மூலத் தரம் ' + p.g + ' ' + p.s + ' ஆசிரியர். கீழுள்ள பாடப்பரப்பிலிருந்து மட்டும், வினாத்தாளுக்குப் புதிய வினாக்கள் எழுதுக: 10 பல்தேர்வு (mcq, 4 தெரிவு, 1 புள்ளி), 5 சுருக்க விடை (lines, 2–3 புள்ளி), 3 விரிவான விடை (lines, 5 புள்ளி).\n' +
      'விதிகள்: இலங்கைக் கல்வித் தமிழ்; ஒரேயொரு சரியான விடை; படம் தேவைப்படும் வினா வேண்டாம்; பாடப்பரப்பில் இல்லாத தகவல் வேண்டாம்; கணிதத்துக்கு $…$ LaTeX. ஏற்கனவே உள்ளவற்றை மீண்டும் எழுத வேண்டாம்:\n' + p.items.map(function (q) { return '- ' + String(q.q).slice(0, 90); }).join('\n') +
      '\nJSON மட்டும்: {"qs":[{"kind":"mcq","q":"…","mk":1,"opts":["…","…","…","…"],"a":"சரியான தெரிவு அப்படியே"},{"kind":"lines","q":"…","mk":3,"a":"விடை, புள்ளிப் பகிர்வுடன்"}]}\n\nபாடப்பரப்பு:\n' + T;
  }
  function read(t, p) {
    var j; try { j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); } catch (e) { return []; }
    return (j.qs || []).map(function (q) { if (!q || !q.q || !q.a) return null; var r = { kind: q.kind === 'mcq' ? 'mcq' : 'lines', q: String(q.q), a: String(q.a), mk: Math.max(1, Math.min(15, Math.round(+q.mk) || 1)), gem: 1, u: 'ai', t: '' }; if (r.kind === 'mcq') { r.opts = (q.opts || []).map(String); r.ai = GPGames.pickOpt(r.opts, r.a); if (r.ai < 0) return null; } else r.n = Math.min(12, r.mk * 2); return r; }).filter(Boolean);
  }
  function view(e, id) { env = e; return id ? paper(id) : setup(); }
  return { view: view, harvest: harvest, build: build, read: read, partOf: partOf, uniq: uniq };
})();
if (typeof module !== 'undefined') module.exports = GPMaker;
