/* GuruPlan – moving between screens.
   · 🏠 the GuruPlan mark on every page goes straight home, and the phone's Back then leaves the app instead of walking through every old screen
   · next / previous day, week, lesson or term replaces the screen (one Back is enough to leave it)
   · leaving for Google AI Studio (key) and coming back opens the same screen, even when the phone has closed the app meanwhile */
var GPNav = (function () {
  'use strict';
  var RK = 'gp.resume', TTL = 60 * 60000, replacing = false, homing = false, pending = null;
  function key(h) { return String(h || '').replace(/^#\/?/, ''); }
  function isHome(h) { return key(h) === ''; }
  function depth() { var s = history.state; return s && typeof s.d === 'number' ? s.d : null; }
  function mark(d) { try { history.replaceState({ d: d }, '', location.href); } catch (e) { } }
  /* screens of the same kind – going from one to the next is not a step deeper */
  function kind(h) { var p = key(h).split('/'); return (p[0] === 'p1' ? 'p1/' + (p[1] || '') : p[0]) + '#' + p.length; }

  var last = 0;
  function swap(h) { if (key(h) === key(location.hash)) return; replacing = true; location.replace(h); }
  function home() {
    if (isHome(location.hash) && !depth()) { window.scrollTo(0, 0); return; }
    var d = depth();
    if (d > 0) { homing = true; history.go(-d); } else swap('#/');
  }
  /* a bottom button: always one step above home, so Back from any of them is the home screen */
  function tab(h) {
    var d = depth();
    if (isHome(h)) return home();
    if (key(h) === key(location.hash)) { window.scrollTo(0, 0); return; }
    if (!d) location.hash = h; else if (d === 1) swap(h);
    else { pending = h; history.go(1 - d); }
  }
  function back() { if (depth() > 0) history.back(); else swap('#/'); }

  function boot() {
    var h = location.hash;
    if (depth() == null) {
      var r = take();
      if (r && isHome(h)) { h = r.hash; if (r.back) try { sessionStorage.setItem('gp.back', r.back); } catch (e) { } try { sessionStorage.setItem('gp.splash', '1'); } catch (e) { } }
      try { history.replaceState({ d: 0 }, '', location.pathname + location.search + (isHome(h) ? '#/' : h)); } catch (e) { }
    } else take();
    last = depth() || 0;
    window.addEventListener('hashchange', function (e) {   // runs before the router (registered first)
      if (pending) {
        var t = pending; pending = null; last = depth() || 0;
        if (key(t) !== key(location.hash)) { e.stopImmediatePropagation(); swap(t); return; }
      }
      if (depth() == null) { mark(replacing ? last : last + 1); }
      replacing = false; last = depth() || 0;
      if (homing) { homing = false; if (!isHome(location.hash)) swap('#/'); }
      else if (last > 0 && isHome(location.hash)) { homing = true; history.go(-last); }   // the app itself went home: drop the old trail too
    });
    window.addEventListener('popstate', function () {
      if (pending) setTimeout(function () { if (pending) { var t = pending; pending = null; last = depth() || 0; swap(t); } }, 60);   // same address underneath: no hashchange comes
      if (homing && isHome(location.hash)) { homing = false; last = depth() || 0; } });
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
      var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || a.target) return;
      var h = a.getAttribute('href');
      if (isHome(h)) { e.preventDefault(); home(); }
      else if (kind(h) === kind(location.hash)) { e.preventDefault(); swap(h); }
    });
  }

  /* ---------- the four buttons at the bottom ---------- */
  var TABS = { today: 0, day: 0, week: 0, tt: 0, lp: 1, ws: 1, list: 1, plan: 1, all: 1, term: 2, bundle: 2, bulk: 2 }, P1T = { '': 0, day: 0, tt: 0, lps: 1, lp: 1, act: 1, term: 2, bulk: 2 };
  function tabs(st, show) {
    var el = document.getElementById('tabs');
    document.body.classList.toggle('hastabs', !!show);
    if (!show) { if (el) el.remove(); return; }
    var p = key(location.hash).split('/'), p1 = !!(window.GPP && GPP.isOn(st));
    var cur = isHome(location.hash) ? 'h' : p[0] === 'p1' ? P1T[p[1] || ''] : TABS[p[0]];
    var T = [['h', '#/', '🏠', 'முகப்பு'], [0, p1 ? '#/p1' : '#/today', '📆', 'இன்று'], [1, p1 ? '#/p1/lps' : '#/list/lp', '📘', 'பாடக்குறிப்பு'], [2, p1 ? '#/p1/term' : '#/term', '📅', 'தவணை']];
    if (GPUI.isStudent()) { cur = isHome(location.hash) ? 'h' : { game: 0, arcade: 0, viz: 1, papers: 2, potti: 3 }[p[0]]; T = [['h', '#/', '🏠', 'முகப்பு'], [3, '#/potti', '🏆', 'போட்டி'], [0, '#/game', '🎮', 'விளையாட்டு'], [1, '#/viz', '👆', 'காட்சி'], [2, '#/papers' + (GPUI.grade() ? '/' + GPUI.grade() : ''), '📄', 'தாள்கள்']]; }
    if (!el) { el = document.createElement('nav'); el.id = 'tabs'; el.className = 'tabs no-print'; document.body.appendChild(el); }
    el.classList.toggle('five', T.length > 4);
    el.innerHTML = T.map(function (t) { return '<button type="button" data-go="' + t[1] + '"' + (t[0] === cur ? ' class="on" aria-current="page"' : '') + '><i>' + t[2] + '</i><span>' + t[3] + '</span></button>'; }).join('');
    GPUI.icons(el.parentNode === document.body ? document : el);
    el.onclick = function (e) { var b = e.target.closest('[data-go]'); if (b) tab(b.dataset.go); };
  }

  /* before the teacher goes to another site: remember this screen (used once, for an hour) */
  function leaving() {
    var b = ''; try { b = sessionStorage.getItem('gp.back') || ''; } catch (e) { }
    try { localStorage.setItem(RK, JSON.stringify({ hash: location.hash || '#/', back: b, t: Date.now() })); } catch (e) { }
  }
  function take() {
    try { var r = JSON.parse(localStorage.getItem(RK) || 'null'); localStorage.removeItem(RK); return r && Date.now() - r.t < TTL ? r : null; } catch (e) { return null; }
  }
  function returned() { try { localStorage.removeItem(RK); } catch (e) { } }

  var LINK = 'https://agniwill-lgtm.github.io/guruplan.lk/';
  function text() { return 'GuruPlan – தமிழ்மொழி மூல ஆசிரியர்களுக்கான இலவச app.\n📘 பாடக்குறிப்பு · 📝 பயிற்சித் தாள் · 📅 தவணைத் திட்டம் – அச்சு / PDF.\nஇணைப்பைத் தொட்டு உங்கள் தரம், பாடத்தை இடுக:'; }
  function wa(t) { return 'https://wa.me/?text=' + encodeURIComponent(t); }
  function send(title, t, url, toast) {
    if (navigator.share) return navigator.share({ title: title, text: t, url: url }).catch(function () { });
    copy(t + '\n' + url, toast);
  }
  function copy(t, toast) {
    var ok = function () { toast('📋 copy செய்யப்பட்டது – WhatsApp / Viber இல் ஒட்டுக'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { window.prompt('Copy:', t); }); else window.prompt('Copy:', t);
  }
  /* 🎁 give the app to another teacher */
  function invite(env) {
    try { localStorage.setItem('gp.shareAsk', String(Date.now())); } catch (e) { }
    env.app.innerHTML = env.bar('🎁 சக ஆசிரியருக்குக் கொடு') + '<div class="settings"><section class="inv"><h3>GuruPlan ஐப் பகிர்</h3>' +
      '<p>அருகில் இருப்பவர்: கமராவால் இந்த QR ஐ ஸ்கேன் செய்யட்டும்.</p><div class="invqr">' + (window.GPQR ? GPQR.svg(LINK, 210) : '') + '</div>' +
      '<p class="small"><a href="' + LINK + '" target="_blank" rel="noopener">' + LINK.replace(/^https:\/\//, '') + '</a></p>' +
      '<div class="invb"><a class="bigbtn copy" id="ivWa" target="_blank" rel="noopener" href="' + wa(text() + '\n' + LINK) + '">💬 WhatsApp இல் அனுப்பு</a>' +
      (navigator.share ? '<button class="bigbtn gem" id="ivSh">📤 வேறு app இல் அனுப்பு</button>' : '') + '<button class="btn" id="ivCp">📋 இணைப்பை copy செய்</button></div></section>' +
      '<section><h3>அவர் செய்ய வேண்டியது</h3><ol class="pk-how"><li>இணைப்பைத் திறத்தல்.</li><li>சில கேள்விகளுக்கு விடையளித்தல் (பெயர், தரம், பாடம்) – ஒரு நிமிடம்.</li><li>«📲 நிறுவு» அழுத்தித் தொலைபேசியில் app ஆக வைத்தல்.</li></ol>' +
      '<p class="small muted">உங்கள் பெயர், வகுப்பு, மாணவர் விபரம், Gemini key எதுவும் பகிரப்படாது. ஒவ்வொருவரும் தமக்கான அமைப்புடன் புதிதாகத் தொடங்குவார்.</p></section></div>';
    env.wireBar();
    var b = document.getElementById('ivSh'); if (b) b.onclick = function () { send('GuruPlan', text(), LINK, env.toast); };
    document.getElementById('ivCp').onclick = function () { copy(text() + '\n' + LINK, env.toast); };
  }

  boot();
  return { home: home, back: back, swap: swap, leaving: leaving, returned: returned, invite: invite, tabs: tabs, tab: tab, waLink: function () { return wa(text() + '\n' + LINK); }, send: send, LINK: LINK };
})();
