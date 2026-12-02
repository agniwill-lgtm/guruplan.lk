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
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; refresh(); });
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
  return { installed: installed, card: card, pill: pill, ios: IOS, inApp: INAPP };
})();
