/* GuruPlan – «புதியவை» (what's new), one-touch update, «என் கருவிகள்» (teacher picks the tools they use). */
var GPNews = (function () {
  'use strict';
  var SEEN = 'gp.news.seen', SHOWN = 'gp.news.day', WA = '94750647358';
  var items = null, waiting = null;
  try { if (localStorage.getItem('gp.settings') == null && localStorage.getItem(SEEN) == null) localStorage.setItem('gp.news.fresh', '1'); } catch (e) { }   // first ever open
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function get(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function ext(u) { return /^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

  /* ---------- tools the teacher has switched on (st.tools) ---------- */
  var TOOLS = [
    { k: 'auto', i: '✨', t: 'அடுத்த நாட்களின் பாடக்குறிப்புகள் தானாக', s: 'நேரசூசிக்கு ஏற்ப அடுத்த 6 பாடசாலை நாட்களுக்கு – உங்கள் Gemini key உடன், app திறந்திருக்கும்போது பின்னணியில்.', def: true },
    { k: 'slides', i: '📽', t: 'பாடத்துக்கான ஸ்லைடுகள்', s: 'பாடக்குறிப்பின் மேலே «📽 ஸ்லைடு» பொத்தான் – வகுப்பில் காட்ட / PowerPoint.', def: true },
    { k: 'share', i: '👩‍🏫', t: 'நான் உருவாக்குபவை மற்ற ஆசிரியர்களுக்கும்', s: 'உங்கள் ✨ பாடக்குறிப்புகள் நூலகத்தில் «பதிப்பாக» உங்கள் பெயருடன் சேரும். மாணவர் தகவல் அனுப்பப்படாது.', def: false },
    { k: 'p1', i: '🧒', t: 'தரம் 1 வகுப்பாசிரியர்', s: 'ஒரு நாள் ஒரு A4, பதிவேடு, checklist (2027).', link: '#/p1/setup' },
    { k: 'remind', i: '⏰', t: 'பாடத்துக்கு 5 நிமிடம் முன் நினைவூட்டல்', s: 'விரைவில்', soon: true },
    { k: 'journal', i: '✍', t: 'பாடம் முடிந்ததும் பிரதிபலிப்புக் குறிப்பு', s: 'விரைவில் (தரம் 1 இல் ஏற்கனவே உள்ளது)', soon: true }
  ];
  function on(st, k) {
    var t = (st && st.tools) || {};
    if (k === 'p1') return !!(window.GPP && GPP.isOn(st));
    if (t[k] != null) return !!t[k];
    var x = TOOLS.filter(function (y) { return y.k === k; })[0];
    return !!(x && x.def);
  }
  function setOn(st, k, v) { st.tools = st.tools || {}; st.tools[k] = !!v; GPTerm.save(st); }

  /* ---------- news ---------- */
  function load(getJSON) {
    if (items) return Promise.resolve(items);
    return (getJSON ? getJSON('data/news.json') : fetch('data/news.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }))
      .then(function (j) { items = (j && j.items) || []; return items; }, function () { return (items = []); });
  }
  function grades(st) {
    var g = (st.classes || []).map(function (c) { return parseInt(c.grade, 10); });
    if (window.GPP && GPP.isOn(st)) g.push(1);
    return g;
  }
  function relevant(st, x) { return !x.g || !x.g.length || x.g.some(function (n) { return grades(st).indexOf(+n) >= 0; }); }
  function seen() { return get(SEEN, null); }
  function unseen(st) {
    var s = seen() || [];
    return (items || []).filter(function (x) { return relevant(st, x) && s.indexOf(x.id) < 0; });
  }
  function markSeen(ids) { var s = seen() || []; ids.forEach(function (id) { if (s.indexOf(id) < 0) s.push(id); }); set(SEEN, s); }
  /* a brand-new teacher has nothing «new» – everything is new; start counting from today */
  function firstRun(st) {
    var fresh = get('gp.news.fresh', 0);
    if (seen() == null || fresh) { try { localStorage.removeItem('gp.news.fresh'); } catch (e) { } if (fresh) markSeen((items || []).map(function (x) { return x.id; })); else set(SEEN, []); }
  }

  function bell(st) {
    var n = items ? unseen(st).length : 0;
    return '<a class="ib gear bell" href="#/news" aria-label="புதியவை">🔔' + (n ? '<i>' + n + '</i>' : '') + '</a>';
  }
  /* one small card at the bottom of the home screen – at most one new item a day */
  function card(env) {
    var st = env.st;
    return load(env.getJSON).then(function () {
      firstRun(st);
      var b = document.querySelector('.bell'); if (b) b.outerHTML = bell(st);
      var u = unseen(st); if (!u.length) return;
      if (document.querySelector('.tour, .nudge') || window.GPInstall && !GPInstall.installed() && !get('gp.instAsk', 0)) { setTimeout(function () { if (location.hash === '' || location.hash === '#/' || location.hash === '#') card(env); }, 4000); return; }   // first-time tour on screen: wait
      var shown = get(SHOWN, {}); if (shown.d === today() && shown.id !== u[0].id) return;
      var x = u[0]; set(SHOWN, { d: today(), id: x.id });
      var old = document.getElementById('newsCard'); if (old) old.remove();
      var el = document.createElement('div'); el.id = 'newsCard'; el.className = 'newscard';
      var tool = x.tool && !on(st, x.tool) && x.tool !== 'p1';
      el.innerHTML = '<span class="nc-i">' + esc(x.i || '🆕') + '</span><div class="nc-b"><b>புதிது: ' + esc(x.t) + '</b><small>' + esc(x.s) + '</small><div class="nc-btns">' +
        (tool ? '<button class="nc-add">➕ சேர்</button>' : '') + (x.go ? '<a class="nc-go" href="' + esc(x.go) + '"' + ext(x.go) + '>பார்க்க →</a>' : '') + '<button class="nc-ok">சரி</button></div></div>';
      document.body.appendChild(el);
      function close() { markSeen([x.id]); el.remove(); var b2 = document.querySelector('.bell'); if (b2) b2.outerHTML = bell(st); }
      el.querySelector('.nc-ok').onclick = close;
      var g = el.querySelector('.nc-go'); if (g) g.onclick = close;
      var a = el.querySelector('.nc-add'); if (a) a.onclick = function () { setOn(st, x.tool, true); env.toast('✓ சேர்க்கப்பட்டது'); close(); };
      window.addEventListener('hashchange', function rm() { el.remove(); window.removeEventListener('hashchange', rm); });
    });
  }
  function view(env) {
    var st = env.st;
    env.app.innerHTML = env.bar('🔔 புதியவை', '<a class="ib" href="#/tools">🧰 என் கருவிகள்</a>') + '<div class="settings" id="nlist"><p class="muted">ஏற்றுகிறது…</p></div>';
    env.wireBar();
    load(env.getJSON).then(function () {
      var u = unseen(st).map(function (x) { return x.id; });
      var list = (items || []).filter(function (x) { return relevant(st, x); });
      document.getElementById('nlist').innerHTML = (list.length ? list.map(function (x) {
        return '<section class="nitem' + (u.indexOf(x.id) >= 0 ? ' new' : '') + '"><span class="nc-i">' + esc(x.i || '🆕') + '</span><div><b>' + esc(x.t) + '</b>' + (u.indexOf(x.id) >= 0 ? ' <span class="tag ok">புதிது</span>' : '') +
          '<p class="small">' + esc(x.s) + '</p><p class="small muted">' + esc(x.d) + (x.go ? ' · <a href="' + esc(x.go) + '"' + ext(x.go) + '>பார்க்க →</a>' : '') + '</p></div></section>';
      }).join('') : '<p class="muted">இன்னும் எதுவுமில்லை.</p>') + askBox();
      markSeen(u);
    });
  }
  function askBox() {
    var msg = encodeURIComponent('GuruPlan – எனக்கு இந்த வசதி வேண்டும்: ');
    return '<section class="askbox"><b>💡 உங்களுக்கு ஒரு வசதி வேண்டுமா?</b><p class="small">ஒரு வரியில் எழுதி அனுப்புங்கள் – அதிகம் கேட்கப்படுவதை முதலில் சேர்ப்போம்.</p>' +
      '<a class="bigbtn" target="_blank" rel="noopener" href="https://wa.me/' + WA + '?text=' + msg + '">💬 WhatsApp இல் அனுப்பு</a></section>';
  }
  function tools(env) {
    var st = env.st;
    function draw() {
      env.app.innerHTML = env.bar('🧰 என் கருவிகள்', '<a class="ib" href="#/news">🔔 புதியவை</a>') + '<div class="settings">' +
        '<p class="small muted">தேவையானதை மட்டும் இயக்குங்கள் – முகப்பு எளிமையாக இருக்கும்.</p>' +
        TOOLS.map(function (x) {
          var o = on(st, x.k), extra = '';
          if (x.k === 'auto') extra = autoNote(st);
          var ctl = x.soon ? '<span class="tag">விரைவில்</span>' : x.link ? '<a class="sb open" href="' + x.link + '">' + (o ? '⚙ அமைப்பு' : '➕ அமை') + '</a>' :
            '<button class="tgl' + (o ? ' on' : '') + '" data-k="' + x.k + '" aria-pressed="' + o + '"><i></i></button>';
          return '<section class="tool' + (x.soon ? ' soon' : '') + '"><span class="nc-i">' + x.i + '</span><div class="tl-b"><b>' + esc(x.t) + '</b><p class="small">' + esc(x.s) + '</p>' + extra + '</div>' + ctl + '</section>';
        }).join('') + askBox() + '</div>';
      env.wireBar();
      Array.prototype.forEach.call(document.querySelectorAll('.tgl'), function (b) {
        b.onclick = function () { var k = b.dataset.k, v = !on(st, k); setOn(st, k, v); env.toast(v ? '✓ இயக்கப்பட்டது' : 'நிறுத்தப்பட்டது'); if (k === 'auto' && v && window.GPTT && GPTT.prefill) GPTT.prefill(env); draw(); };
      });
    }
    draw();
  }
  function autoNote(st) {
    var w = [];
    if (!(window.GPAI && GPAI.hasKey())) w.push('<a href="#/connect">✨ Gemini key இணைக்கவும்</a>');
    if (!(st.classes || []).length) w.push('<a href="#/start">வகுப்புகளை இடுக</a>');
    else if (!GPTerm.gridOn(st)) w.push('<a href="#/tt">🗓 நேரசூசியை இடுக</a>');
    var s = window.GPTT && GPTT.prefillState ? GPTT.prefillState() : null;
    return (w.length ? '<p class="small bad">தேவை: ' + w.join(' · ') + '</p>' : '') + (s && s.msg ? '<p class="small muted">' + esc(s.msg) + '</p>' : '');
  }

  /* ---------- 👩‍🏫 AI-made lessons → library inbox as versions (asked once; never student data) ---------- */
  var asking = false;
  function autoShare(entry, env) {
    var st = env.st, t = (st && st.tools) || {};
    if (!window.GPConfig || !GPConfig.shareUrl || !window.GPDrive) return;   // no inbox yet: nothing is sent, no file is saved
    if (t.share === false) return;
    function send() { GPDrive.share(entry, { name: st.name || '', school: st.school || '', district: '', note: 'தானாக – ' + (entry.name || '') }).catch(function () { }); }
    if (t.share === true) return send();
    if (asking || document.getElementById('shareAsk')) return;
    asking = true;
    var el = document.createElement('div'); el.id = 'shareAsk'; el.className = 'newscard';
    el.innerHTML = '<span class="nc-i">👩‍🏫</span><div class="nc-b"><b>மற்ற ஆசிரியர்களுக்கும் பயன்படட்டுமா?</b><small>நீங்கள் உருவாக்கும் ✨ பாடக்குறிப்புகள் GuruPlan நூலகத்தில் «பதிப்பாக» உங்கள் பெயர், பாடசாலையுடன் சேரும். மாணவர் தகவல் அனுப்பப்படாது. «🧰 என் கருவிகள்» இல் எப்போதும் மாற்றலாம்.</small>' +
      '<div class="nc-btns"><button class="nc-add" data-y="1">✓ ஆம், பகிர்</button><button class="nc-ok" data-y="0">வேண்டாம்</button></div></div>';
    document.body.appendChild(el);
    el.onclick = function (e) {
      var b = e.target.closest('[data-y]'); if (!b) return;
      var y = b.dataset.y === '1'; setOn(st, 'share', y); el.remove(); asking = false;
      if (y) { send(); env.toast('👩‍🏫 நன்றி! உங்கள் பதிப்பு நூலகத்துக்கு அனுப்பப்பட்டது'); }
    };
  }

  /* ---------- one-touch update: when a new version takes over, say so instead of needing two restarts ---------- */
  function watchUpdate() {
    if (!('serviceWorker' in navigator) || !/^https?:/.test(location.protocol)) return;
    var had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!had) { had = true; return; }   // first install – nothing old on screen
      if (waiting) return;
      waiting = document.createElement('button'); waiting.className = 'updbar';
      waiting.innerHTML = '🆕 GuruPlan புதுப்பிக்கப்பட்டது – <b>தொடவும்</b>';
      waiting.onclick = function () { location.reload(); };
      document.body.appendChild(waiting);
    });
    function check() { navigator.serviceWorker.getRegistration().then(function (r) { if (r) r.update().catch(function () { }); }).catch(function () { }); }
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') check(); });
    setTimeout(check, 4000);
  }

  return { card: card, bell: bell, view: view, tools: tools, on: on, setOn: setOn, watchUpdate: watchUpdate, load: load, autoShare: autoShare };
})();
