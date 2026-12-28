/* GuruPlan – «📲 App ஆக நிறுவு»: put GuruPlan on the phone's home screen from the first screen.
   Android / desktop Chrome & Edge: the browser's own install box (beforeinstallprompt), one tap.
   iPhone / iPad (Safari): no install box exists → short steps (Share ⬆ → Add to Home Screen).
   Opened inside WhatsApp / Facebook / Instagram: those in-app browsers cannot install → «Open in Chrome» steps.
   Loaded early (before other scripts) so the browser's install event is not missed. */
var GPInstall = (function () {
  'use strict';
  var deferred = null, KEY = 'gp.instLater';
  var ua = navigator.userAgent || '';
  var IOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var INAPP = /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)|MicroMessenger/i.test(ua);
  /* Android: GuruPlan belongs in Chrome (only there is «install» one tap, and it then stays one app).  Samsung Internet, Firefox,
     Opera, Mi Browser, WhatsApp / Facebook … → the same address is opened in Chrome. */
  var ANDROID = /android/i.test(ua);
  function isChrome() {
    var b = navigator.userAgentData && navigator.userAgentData.brands;
    if (b && b.length) return b.some(function (x) { return x.brand === 'Google Chrome'; });
    return /Chrome\/\d/.test(ua) && !/SamsungBrowser|OPR\/|Opera|EdgA|Firefox|MiuiBrowser|UCBrowser|HuaweiBrowser|VivoBrowser|HeyTapBrowser|DuckDuckGo|YaBrowser|Silk|; wv\)/i.test(ua) && !INAPP;
  }
  function chromeUrl() {
    var at = location.host + location.pathname;
    return 'intent://' + at + '#Intent;scheme=' + location.protocol.replace(':', '') + ';package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(location.protocol + '//' + at + '?stay=1') + ';end';
  }
  var OTHER = ANDROID && !isChrome();
  /* a new teacher only: nothing is saved in this browser yet, so nothing can be lost by moving */
  function toChrome() {
    var st = {}; try { st = JSON.parse(localStorage.getItem('gp.settings') || '{}'); } catch (e) { }
    if (!OTHER || installed() || st.onboarded || (st.classes || []).length || /[?&](stay|review)=1/.test(location.search) || !/^#?\/?$/.test(location.hash)) return;
    try { if (sessionStorage.getItem('gp.toChrome')) return; sessionStorage.setItem('gp.toChrome', '1'); } catch (e) { }
    sheet('<img src="img/icon-192.png" alt=""><h3>GuruPlan ஐ Chrome இல் திறக்கிறோம்</h3><p>Chrome இல் ஒரே தொடுகையில் app ஆக நிறுவலாம். தானாகத் திறக்காவிட்டால் கீழே அழுத்துக.</p><a class="bigbtn gem" href="' + chromeUrl() + '">Chrome இல் திற →</a>' +
      '<button type="button" class="btn nudge-x" data-x>Chrome இல்லை – இங்கேயே தொடர்க</button>');
    setTimeout(function () { try { location.href = chromeUrl(); } catch (e) { } }, 900);   // some browsers allow this without a tap; the button is there for the rest
  }
  document.addEventListener('DOMContentLoaded', toChrome);
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; refresh(); var o = document.querySelector('.nudge-st'); if (o) { o.outerHTML = '<button type="button" class="bigbtn gem" id="ndGo">📲 நிறுவு</button>'; wireGo(); } });
  window.addEventListener('appinstalled', function () {
    deferred = null; try { localStorage.setItem('gp.installed', '1'); } catch (e) { } refresh();
  });
  function installed() {
    return (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: minimal-ui)').matches)) || navigator.standalone === true;
  }
  function later() { try { return Date.now() < +(localStorage.getItem(KEY) || 0); } catch (e) { return false; } }
  /* how to install here, as steps */
  function steps() {
    if (INAPP) return '<b>இந்த உலாவியில் (WhatsApp / Facebook) நிறுவ முடியாது.</b><ol><li>மேல் வலது <b>⋮</b> (அல்லது <b>…</b>) அழுத்துக.</li><li><b>Open in Chrome</b> / <b>Open in browser</b> தெரிக.</li><li>Chrome இல் மீண்டும் <b>📲 App ஆக நிறுவு</b> அழுத்துக.</li></ol>';
    if (IOS) return '<ol><li>Safari இல் கீழே உள்ள <b>Share ⬆</b> பொத்தானை அழுத்துக.</li><li><b>Add to Home Screen</b> (முகப்புத் திரையில் சேர்) தெரிக.</li><li>மேலே <b>Add</b> அழுத்துக.</li></ol>';
    return '<ol><li>Chrome இல் மேல் வலது <b>⋮</b> அழுத்துக.</li><li><b>Install app</b> அல்லது <b>Add to Home screen</b> தெரிக.</li><li><b>Install</b> அழுத்துக.</li></ol>';
  }
  /* big card for the first screen */
  function card() {
    if (installed()) return '';
    return '<div class="inst" data-instcard><div class="inst-h"><span>📲</span><div><b>GuruPlan ஐ app ஆக நிறுவுக</b><small>தொலைபேசியின் முகப்புத் திரையில் ஐகான் · ஒரு தொடுகையில் திறக்கும் · இணையமின்றியும் வேலை செய்யும்</small></div></div>' +
      '<button type="button" class="bigbtn gem" data-install>📲 App ஆக நிறுவு</button><div class="inst-steps" hidden></div></div>';
  }
  /* small pill for the home screen */
  function pill() {
    if (installed() || later()) return '';
    return '<a href="#" class="instpill" data-install>📲 App ஆக நிறுவு</a>';
  }
  function refresh() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-instcard], .instpill'), function (el) { if (installed()) el.remove(); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-install]');
    if (!b) return;
    e.preventDefault();
    if (deferred) {
      var d = deferred; deferred = null;
      d.prompt();
      (d.userChoice || Promise.resolve({})).then(function (r) { if (r && r.outcome !== 'accepted') { try { localStorage.setItem(KEY, Date.now() + 3 * 864e5); } catch (er) { } } refresh(); });
      return;
    }
    var box = b.parentNode.querySelector('.inst-steps');
    if (!box) { // the pill: show the steps in a small dialog
      box = document.createElement('div'); box.className = 'inst-pop';
      box.innerHTML = '<div class="inst-pop-in"><b>📲 GuruPlan ஐ நிறுவ</b>' + steps() + '<button type="button" class="btn" data-instclose>சரி</button></div>';
      document.body.appendChild(box);
      box.onclick = function (ev) { if (ev.target === box || ev.target.hasAttribute('data-instclose')) box.remove(); };
      return;
    }
    box.innerHTML = steps(); box.hidden = false;
  });
  /* ---------- the sheet that comes up by itself on the home screen ----------
     1) not installed → «install» (one tap); «later» = asked again after 2 days, then every 5
     2) installed, or already asked, and the teacher has used GuruPlan on 3 days → «give it to a colleague» (once in 30 days) */
  function g(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function s(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function sheet(html, onclose) {
    var el = document.createElement('div'); el.className = 'nudge'; el.innerHTML = '<div class="nudge-in" role="dialog">' + html + '</div>';
    document.body.appendChild(el);
    function close() { if (!el) return; el.remove(); el = null; window.removeEventListener('hashchange', close); if (onclose) onclose(); }
    window.addEventListener('hashchange', close);
    el.addEventListener('click', function (e) { if (e.target === el || e.target.closest('[data-x]')) close(); });
    return { el: el, close: close };
  }
  function askInstall(done) {
    var n = g('gp.instAsk', 0), chrome = chromeUrl();
    s('gp.instAsk', n + 1); s(KEY, Date.now() + (n ? 5 : 2) * 864e5);
    var one = !!deferred, way = INAPP && ANDROID;
    var x = sheet('<img src="img/icon-192.png" alt=""><h3>GuruPlan ஐ உங்கள் தொலைபேசியில் வைத்திருங்கள்</h3><p>முகப்புத் திரையில் ஐகான் வரும். அடுத்த முறை ஒரே தொடுகையில் திறக்கலாம் – இணையம் இல்லாவிட்டாலும்.</p>' +
      (way ? '<p class="small">WhatsApp / Facebook உள்ளே நிறுவ முடியாது – முதலில் Chrome இல் திறக்கவும்.</p><a class="bigbtn gem" href="' + chrome + '">Chrome இல் திற →</a>' :
        one ? '<button type="button" class="bigbtn gem" id="ndGo">📲 நிறுவு</button>' : '<div class="nudge-st">' + steps() + '</div>') +
      '<button type="button" class="btn nudge-x" data-x>' + (one || way ? 'பின்னர்' : 'சரி') + '</button>', done);
    open = x; wireGo();
  }
  var open = null;
  function wireGo() {
    var b = document.getElementById('ndGo'), x = open; if (!b || !x) return;
    b.onclick = function () {
      var d = deferred; deferred = null; if (!d) return x.close();
      d.prompt(); (d.userChoice || Promise.resolve()).then(x.close, x.close);
    };
  }
  function askShare(done) {
    s('gp.shareAsk', Date.now());
    sheet('<div class="nudge-i">🎁</div><h3>GuruPlan உங்களுக்கு உதவுகிறதா?</h3><p>உங்கள் பாடசாலையில் இன்னொரு ஆசிரியருக்கும் அனுப்புங்கள்.</p>' +
      '<a class="bigbtn copy" target="_blank" rel="noopener" data-x href="' + GPNav.waLink() + '">💬 WhatsApp இல் அனுப்பு</a><button type="button" class="btn nudge-x" data-x>இப்போது வேண்டாம்</button>', done);
  }
  function dayCount() {
    var t = new Date().toDateString(), d = g('gp.days', { n: 0, d: '' });
    if (d.d !== t) { d = { n: d.n + 1, d: t }; s('gp.days', d); }
    return d.n;
  }
  function atHome() { return /^#?\/?$/.test(location.hash) && !document.querySelector('.nudge, .tour, .slides'); }
  /* called whenever the home screen of a set-up teacher is drawn; done() runs when nothing is (or no longer) shown */
  function nudge(done) {
    var n = dayCount(), inst = installed() || g('gp.installed', 0);
    var what = !inst && !later() ? askInstall : n >= 3 && Date.now() - g('gp.shareAsk', 0) > 30 * 864e5 ? askShare : null;
    if (!what) return done && done();
    setTimeout(function () { if (atHome()) what(done); }, 1200);
  }
  return { nudge: nudge, installed: installed, card: card, pill: pill, ios: IOS, inApp: INAPP };
})();
