/* GuruPlan – can this browser keep the teacher's data?
   Everything (classes, timetable, language, key) lives in localStorage. Some phones block it: cookies / site data turned off,
   Incognito, or the page opened inside WhatsApp / Facebook's own browser. Then every save failed silently and the app kept
   going back to the first question («சுற்றிச் சுற்றி refresh»).
   This file runs first: it tests localStorage, and when it does not work it puts an in-memory store in its place (the app works
   until the tab is closed) and sets GPStore.ok = false so the screens can show how to fix it. */
var GPStore = (function () {
  'use strict';
  var ok = false, why = '';
  try {
    var k = '__gp_test__';
    window.localStorage.setItem(k, '1');
    ok = window.localStorage.getItem(k) === '1';
    window.localStorage.removeItem(k);
    if (!ok) why = 'read';
  } catch (e) { ok = false; why = (e && e.name) || 'blocked'; }

  if (!ok) {
    var mem = {};
    var fake = {
      getItem: function (x) { return Object.prototype.hasOwnProperty.call(mem, x) ? mem[x] : null; },
      setItem: function (x, v) { mem[x] = String(v); },
      removeItem: function (x) { delete mem[x]; },
      clear: function () { mem = {}; },
      key: function (i) { return Object.keys(mem)[i] || null; }
    };
    Object.defineProperty(fake, 'length', { get: function () { return Object.keys(mem).length; } });
    try { Object.defineProperty(window, 'localStorage', { value: fake, configurable: true }); } catch (e) { }
  }

  var ua = navigator.userAgent || '';
  var inApp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)/.test(ua);
  var android = /Android/i.test(ua);
  var here = location.href.replace(/^https?:\/\//, '');
  var chromeLink = android ? 'intent://' + here.replace(/#.*$/, '') + '#Intent;scheme=https;package=com.android.chrome;end' : location.href;

  /* the one screen a teacher sees when saving is blocked – big, few words, pictures of the taps */
  function help() {
    return '<div class="nostore">' +
      '<b class="ns-h">⚠ இந்த browser உங்கள் விபரங்களைச் சேமிக்க அனுமதிக்கவில்லை</b>' +
      '<p class="ns-p">அதனால் app ஒவ்வொரு முறையும் முதலிலிருந்து தொடங்குகிறது. கீழே உள்ளதைச் செய்யுங்கள்:</p>' +
      (inApp || android ? '<a class="ns-big" href="' + chromeLink + '">🌐 Chrome இல் திறக்கவும்</a>' : '') +
      '<ol class="ns-steps">' +
      '<li><span>1</span><div>Chrome இல் முகவரிக்கு அருகிலுள்ள <b>🔒 / ⓘ</b> ஐத் தொடுக</div></li>' +
      '<li><span>2</span><div><b>Cookies and site data</b> (குக்கீகள்) → <b>Allow / அனுமதி</b></div></li>' +
      '<li><span>3</span><div>Incognito (மறைநிலை) tab அல்லாமல் சாதாரண tab இல் திறக்கவும்</div></li>' +
      '</ol>' +
      '<button type="button" class="ns-big ns-re" onclick="location.reload()">🔄 சரிசெய்த பின் மீண்டும் திறக்க</button>' +
      '<p class="ns-s">இப்போதைக்கு app வேலை செய்யும்; ஆனால் tab ஐ மூடினால் உங்கள் தெரிவுகள் மறந்துபோகும்.</p>' +
      '</div>';
  }
  return { ok: ok, why: why, inApp: inApp, help: help };
})();
