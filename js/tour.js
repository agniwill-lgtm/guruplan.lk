/* GuruPlan – 🧭 வழிகாட்டல் சுற்றுலா (in-app guided tour with spotlight + arrow bubble).
   Runs once by itself after the first setup (localStorage gp.tour), and again from ❓ உதவி / ⚙ அமைப்புகள் ([data-tour]).
   Each step: route (hash to open first), sel (element(s) to point at, first visible wins),
   soft (show in the middle if the element is missing instead of skipping), t: [ta, en, si]. */
var GPTour = (function () {
  'use strict';
  var S = [
    { route: '#/', t: ['👋 வணக்கம்! GuruPlan ஐ ஒரு நிமிடத்தில் சுற்றிப் பார்ப்போம்.<br><b>அடுத்து →</b> அழுத்துக. வேண்டாமெனின் மேலே <b>தவிர் ✕</b>.',
      '👋 Welcome! Let\'s take a one-minute tour of GuruPlan.<br>Tap <b>Next →</b>. Not now? Tap <b>Skip ✕</b> at the top.',
      '👋 ආයුබෝවන්! GuruPlan විනාඩියකින් බලමු.<br><b>ඊළඟ →</b> ඔබන්න. දැන් එපා නම් ඉහළ <b>මඟහරින්න ✕</b>.'] },
    { route: '#/', sel: '#tcard', t: ['<b>இன்று / நாளை</b> அட்டை. பகலில் அடுத்த பாடம்; மாலையில் (1:30 பின்) <b>நாளைய பாடவேளைகளும் «தயார் 3/3»</b> உம் தானாக வரும் – இரவே தயாராகலாம்.',
      'The <b>Today / Tomorrow</b> card. In the day it shows your next lesson; after 1:30 pm it shows <b>tomorrow\'s periods and "ready 3/3"</b> so you can prepare the night before.',
      '<b>අද / හෙට</b> කාඩ්පත. දවල්ට ඊළඟ පාඩම; ප.ව. 1:30 න් පසු <b>හෙට කාලච්ඡේද සහ "සූදානම් 3/3"</b> – රාත්‍රියේම සූදානම් විය හැක.'] },
    { route: '#/', sel: '.tile.t5', t: ['<b>📆 இன்று</b> – நேரசூசிப்படி இன்றைய எல்லாப் பாடவேளைகளும். ஒவ்வொன்றிலும் 📘 பாடக்குறிப்பு, 📝 பயிற்சித் தாள் ஒரு தொடுகையில்.',
      '<b>📆 Today</b> – all of today\'s periods from your timetable, each with 📘 lesson plan and 📝 worksheet one tap away.',
      '<b>📆 අද</b> – කාලසටහන අනුව අද සියලු කාලච්ඡේද; එක් එක් එකේ 📘 පාඩම් සැලැස්ම, 📝 වැඩ පත්‍රිකාව එක් ස්පර්ශයකින්.'] },
    { route: '#/today', sel: '.sb.ok', soft: true, t: ['பாடம் முடிந்ததும் <b>✓ முடிந்தது</b>; நடக்காவிட்டால் <b>⏭ தள்ளிவை</b>. மீதிப் பாடம் தானாக அடுத்த பாடவேளைக்கு நகரும்.',
      'After the lesson tap <b>✓ Done</b>; if it didn\'t happen tap <b>⏭ Postpone</b>. The rest moves to the next period by itself.',
      'පාඩම අවසන් වූ විට <b>✓ අවසන්</b>; නොවූයේ නම් <b>⏭ කල් දමන්න</b>. ඉතිරිය ඊළඟ කාලච්ඡේදයට ස්වයංක්‍රීයව යයි.'] },
    { route: '#/', sel: '.tile.t6', t: ['<b>🗓 இந்த வாரம்</b> – வாராந்தத் திட்டம் (A4), ஒப்பங்களுடன் அச்சிடலாம்.',
      '<b>🗓 This week</b> – the weekly plan (A4), ready to print with signatures.',
      '<b>🗓 මෙම සතිය</b> – සතිපතා සැලැස්ම (A4), අත්සන් සමඟ මුද්‍රණය කළ හැක.'] },
    { route: '#/', sel: '.tile.t1', t: ['<b>📘 பாடக்குறிப்பு</b> – நூலகத்தில் தயாரான NIE 01–17 பாடக்குறிப்புகள். Key எதுவும் தேவையில்லை.',
      '<b>📘 Lesson plans</b> – ready-made NIE 01–17 lesson plans from the library. No key needed.',
      '<b>📘 පාඩම් සැලසුම්</b> – පුස්තකාලයේ සූදානම් NIE 01–17 පාඩම් සැලසුම්. යතුරක් අවශ්‍ය නැත.'] },
    { route: '#/list/lp', sel: '#list .card', soft: true, t: ['இதோ <b>நூலகம்</b>. ஒன்றைத் தொட்டால் திறக்கும் – திகதி, உங்கள் பெயர், பாடசாலை தானாக நிரம்பும். பின் <b>🖨 அச்சு / PDF / Word</b>.',
      'This is the <b>library</b>. Tap one to open it – date, your name and school fill in by themselves. Then <b>🖨 Print / PDF / Word</b>.',
      'මෙය <b>පුස්තකාලය</b>. එකක් ස්පර්ශ කළ විට විවෘත වේ – දිනය, ඔබේ නම, පාසල ස්වයංක්‍රීයව. ඉන්පසු <b>🖨 මුද්‍රණය / PDF / Word</b>.'] },
    { route: '#/', sel: '.tile.t2', t: ['<b>📝 பயிற்சித் தாள்</b> – மாணவருக்கு அச்சிட; ஆசிரியருக்கு விடையுடன்.',
      '<b>📝 Worksheets</b> – print for students; a copy with answers for you.',
      '<b>📝 වැඩ පත්‍රිකා</b> – සිසුන්ට මුද්‍රණයට; ගුරුවරයාට පිළිතුරු සමඟ.'] },
    { route: '#/', sel: '.tile.t3', t: ['<b>📅 தவணைத் திட்டம்</b> – முழுத் தவணையும் A3 இல்; விடுமுறைகள் கழித்துத் திகதிகள் தானாக.',
      '<b>📅 Term plan</b> – the whole term on A3, dates worked out with holidays removed.',
      '<b>📅 වාර සැලැස්ම</b> – සම්පූර්ණ වාරය A3 මත; නිවාඩු අඩු කර දින ස්වයංක්‍රීයව.'] },
    { route: '#/', sel: '.tile.t4', t: ['<b>✨ புதிய பாடக்குறிப்பு</b> – நூலகத்தில் இல்லாததை உங்கள் முறையில் AI (Gemini) மூலம் உருவாக்க.',
      '<b>✨ New lesson plan</b> – make one your own way with AI (Gemini) when it isn\'t in the library.',
      '<b>✨ නව පාඩම් සැලැස්ම</b> – පුස්තකාලයේ නැති විට ඔබේ ක්‍රමයට AI (Gemini) මඟින් සාදන්න.'] },
    { route: '#/plan', sel: '.pk-go', t: ['<b>✨ புதிய பாடக்குறிப்பு</b>: வகுப்பைத் தொட்டு திகதியைத் தெரிந்தால் தேர்ச்சி மட்டமும் பாடவேளையும் தானாக. கீழேயுள்ள <b>✨ உருவாக்கு</b> – 1–3 நிமிடத்தில் பாடக்குறிப்பும் படங்களும். முறைகளை மாற்ற <b>⚙ கற்பித்தல் முறை</b>.',
      '<b>✨ New lesson plan</b>: tap your class and pick the date – competency level and period fill in by themselves. Tap <b>✨ Create</b> below – plan and pictures in 1–3 minutes. To change methods open <b>⚙ Teaching method</b>.',
      '<b>✨ නව පාඩම් සැලැස්ම</b>: පන්තිය සහ දිනය තෝරන්න – මට්ටම සහ කාලච්ඡේදය ස්වයංක්‍රීයව. පහත <b>✨ සාදන්න</b>.'] },
    { route: '#/connect', sel: '.aikey', t: ['🔌 <b>இணைப்புகள்</b> – முதல் முறை மட்டும் இலவச Gemini key: «🔗 Google AI Studio திற» → key ஐ Copy → இங்கே <b>📋 ஒட்டு</b>. முகப்பில் <b>✨ AI ✓</b> என வரும்.',
      '🔌 <b>Connections</b> – only the first time, a free Gemini key: "🔗 Open Google AI Studio" → copy the key → <b>📋 Paste</b> here. Home then shows <b>✨ AI ✓</b>.',
      '🔌 <b>සම්බන්ධතා</b> – පළමු වරට පමණක් නොමිලේ Gemini යතුරක්: "🔗 Google AI Studio" → Copy → මෙහි <b>📋 අලවන්න</b>.'] },
    { route: '#/backup', sel: '#bkCon', soft: true, t: ['☁ <b>Google Drive உடன் இணை</b> – ஒருமுறை. பின் வகுப்புகள், பாடக்குறிப்புகள் தானாக backup ஆகும்; தொலைபேசி மாறினாலும் மீள ஏற்கலாம்.',
      '☁ <b>Connect Google Drive</b> – once. Your classes and lesson plans then back up by themselves and can be restored on a new phone.',
      '☁ <b>Google Drive සමඟ සම්බන්ධ කරන්න</b> – එක් වරක්. පන්ති, පාඩම් සැලසුම් ස්වයංක්‍රීයව backup වේ; නව දුරකථනයක ප්‍රතිස්ථාපනය කළ හැක.'] },
    { route: '#/', sel: '.instpill', t: ['<b>📲 App ஆக நிறுவு</b> – முகப்புத் திரையில் ஐகான்; இணையம் இல்லாமலும் திறக்கும்.',
      '<b>📲 Install app</b> – an icon on your home screen; opens even without internet.',
      '<b>📲 යෙදුම ස්ථාපනය</b> – මුල් තිරයේ අයිකනයක්; අන්තර්ජාලය නැතිවත් විවෘත වේ.'] },
    { route: '#/', sel: '.homer .langbtn', t: ['<b>🌐</b> இடைமுக மொழி – தமிழ் / English / සිංහල. பாடக்குறிப்புகள் தமிழிலேயே இருக்கும்.',
      '<b>🌐</b> App language – Tamil / English / Sinhala. Lesson plans stay in Tamil.',
      '<b>🌐</b> යෙදුම් භාෂාව – දෙමළ / English / සිංහල. පාඩම් සැලසුම් දෙමළෙන්ම.'] },
    { route: '#/', sel: '.homer a[href="#/help"]', t: ['<b>❓ உதவி</b> – எப்போதும் இங்கே. இந்தச் சுற்றுலாவையும் இங்கிருந்து மீண்டும் பார்க்கலாம்.',
      '<b>❓ Help</b> – always here. You can replay this tour from here too.',
      '<b>❓ උදව්</b> – සැමවිටම මෙහි. මෙම චාරිකාව නැවත මෙතැනින් බැලිය හැක.'] },
    { route: '#/', sel: '.homer a[href="#/settings"]', t: ['<b>⚙ அமைப்புகள்</b> – வகுப்புகள், நேரசூசி அட்டவணை, தவணைத் திகதிகளை மாற்ற.',
      '<b>⚙ Settings</b> – change classes, the timetable grid and term dates.',
      '<b>⚙ සැකසුම්</b> – පන්ති, කාලසටහන, වාර දින වෙනස් කිරීමට.'] },
    { route: '#/', end: true, t: ['✓ <b>தயார்!</b> தினமும் இரண்டே வேலை:<br>🌙 இரவில் <b>நாளை</b> அட்டையைப் பார்த்துத் தயாராகுக.<br>🏫 பாடசாலையில் பாடம் முடிய <b>✓</b>.<br>மிகுதியை GuruPlan பார்த்துக்கொள்ளும்.',
      '✓ <b>All set!</b> Just two things a day:<br>🌙 At night, check the <b>Tomorrow</b> card and prepare.<br>🏫 At school, tap <b>✓</b> after each lesson.<br>GuruPlan takes care of the rest.',
      '✓ <b>සූදානම්!</b> දිනකට කාර්ය දෙකක් පමණි:<br>🌙 රාත්‍රියේ <b>හෙට</b> කාඩ්පත බලා සූදානම් වන්න.<br>🏫 පාසලේ පාඩම අවසන් වූ විට <b>✓</b>.<br>ඉතිරිය GuruPlan බලාගනී.'] }
  ];
  var BTN = {
    ta: { next: 'அடுத்து →', back: '← பின்', skip: 'தவிர் ✕', done: '✓ தொடங்குவோம்', title: '🧭 வழிகாட்டல்' },
    en: { next: 'Next →', back: '← Back', skip: 'Skip ✕', done: '✓ Let\'s start', title: '🧭 Guided tour' },
    si: { next: 'ඊළඟ →', back: '← පෙර', skip: 'මඟහරින්න ✕', done: '✓ අරඹමු', title: '🧭 මඟපෙන්වීම' }
  };
  var i = 0, dir = 1, box, spot, bub, top, timer, back;

  function lang() { var l = window.GPI18N ? GPI18N.lang() : 'ta'; return BTN[l] ? l : 'ta'; }
  function li() { return { ta: 0, en: 1, si: 2 }[lang()]; }
  function seen() { try { return !!localStorage.getItem('gp.tour'); } catch (e) { return true; } }
  function mark() { try { localStorage.setItem('gp.tour', String(Date.now())); } catch (e) { } }
  function visible(el) { var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; }
  function find(sel) { if (!sel) return null; var l = document.querySelectorAll(sel); for (var k = 0; k < l.length; k++) if (visible(l[k])) return l[k]; return null; }

  function start() {
    stop(true);
    back = location.hash || '#/';
    i = 0; dir = 1;
    box = document.createElement('div'); box.className = 'tour noi18n';
    box.innerHTML = '<div class="tour-catch"></div><div class="tour-spot"></div><div class="tour-top"><b></b><span></span><button type="button" class="tour-skip"></button></div>' +
      '<div class="tour-bub" role="dialog" aria-live="polite"><i class="tour-ar"></i><div class="tour-tx"></div><div class="tour-nav"><button type="button" class="tour-back"></button><button type="button" class="tour-next"></button></div></div>';
    document.body.appendChild(box);
    spot = box.querySelector('.tour-spot'); bub = box.querySelector('.tour-bub'); top = box.querySelector('.tour-top');
    box.querySelector('.tour-skip').onclick = function () { stop(); };
    box.querySelector('.tour-next').onclick = function () { if (i >= S.length - 1) return stop(); dir = 1; i++; show(); };
    box.querySelector('.tour-back').onclick = function () { if (i > 0) { dir = -1; i--; show(); } };
    window.addEventListener('resize', place); window.addEventListener('scroll', place, { passive: true }); window.addEventListener('keydown', key);
    show();
  }
  function key(e) { if (!box) return; if (e.key === 'Escape') stop(); else if (e.key === 'ArrowRight' || e.key === 'Enter') box.querySelector('.tour-next').click(); else if (e.key === 'ArrowLeft') box.querySelector('.tour-back').click(); }
  function stop(silent) {
    clearTimeout(timer);
    window.removeEventListener('resize', place); window.removeEventListener('scroll', place); window.removeEventListener('keydown', key);
    if (box && box.parentNode) box.parentNode.removeChild(box);
    var was = !!box; box = null;
    if (!silent && was) { mark(); if (location.hash !== '#/' && location.hash !== '') location.hash = '#/'; }
  }
  function show() {
    if (!box) return;
    var s = S[i], B = BTN[lang()];
    box.querySelector('.tour-top b').textContent = B.title;
    box.querySelector('.tour-top span').textContent = (i + 1) + ' / ' + S.length;
    box.querySelector('.tour-skip').textContent = B.skip;
    box.querySelector('.tour-back').textContent = B.back;
    box.querySelector('.tour-back').style.visibility = i ? 'visible' : 'hidden';
    box.querySelector('.tour-next').textContent = i === S.length - 1 ? B.done : B.next;
    box.classList.add('busy');
    var hash = location.hash || '#/';
    if (s.route && hash !== s.route && !(s.route === '#/' && hash === '#')) location.hash = s.route;
    var t0 = Date.now();
    (function wait() {
      if (!box) return;
      var el = find(s.sel);
      if (s.sel && !el && Date.now() - t0 < 2500) { timer = setTimeout(wait, 120); return; }
      if (s.sel && !el && !s.soft) { // nothing to point at here – go on in the same direction
        var n = i + dir; if (n < 0 || n >= S.length) n = i; if (n !== i) { i = n; return show(); }
      }
      box.querySelector('.tour-tx').innerHTML = s.t[li()];
      if (el) { el.scrollIntoView({ block: 'center', behavior: 'auto' }); }
      else window.scrollTo(0, 0);
      box._el = el;
      timer = setTimeout(function () { box && box.classList.remove('busy'); place(); }, 160);
    })();
  }
  function place() {
    if (!box) return;
    var el = box._el, vw = window.innerWidth, vh = window.innerHeight, pad = 6;
    // a target at the very top would hide under the tour bar – move the bar to the bottom then
    var low = !!(el && document.body.contains(el) && el.getBoundingClientRect().top < top.offsetHeight + 8);
    top.classList.toggle('low', low);
    var tb = low ? 0 : top.offsetHeight, bb = low ? top.offsetHeight : 0;
    var bw = Math.min(360, vw - 24); bub.style.width = bw + 'px';
    var ar = bub.querySelector('.tour-ar');
    if (!el || !document.body.contains(el)) {
      spot.style.cssText = 'left:50%;top:50%;width:0;height:0';
      bub.className = 'tour-bub mid';
      bub.style.left = ((vw - bw) / 2) + 'px'; bub.style.top = Math.max(tb + 12, (vh - bub.offsetHeight) / 2) + 'px';
      return;
    }
    var r = el.getBoundingClientRect();
    spot.style.cssText = 'left:' + (r.left - pad) + 'px;top:' + (r.top - pad) + 'px;width:' + (r.width + pad * 2) + 'px;height:' + (r.height + pad * 2) + 'px';
    var bh = bub.offsetHeight, below = vh - r.bottom, above = r.top - tb, y, cls;
    below -= bb;
    if (below >= bh + 24 || below >= above) { y = Math.min(r.bottom + pad + 14, vh - bb - bh - 8); cls = 'dn'; }
    else { y = Math.max(r.top - pad - 14 - bh, tb + 8); cls = 'up'; }
    var x = Math.max(12, Math.min(vw - bw - 12, r.left + r.width / 2 - bw / 2));
    bub.className = 'tour-bub ' + cls; bub.style.left = x + 'px'; bub.style.top = y + 'px';
    ar.style.left = Math.max(16, Math.min(bw - 30, r.left + r.width / 2 - x - 9)) + 'px';
  }
  /* first time after setup: start by itself on the home screen */
  function maybe() { if (!seen() && !box) setTimeout(function () { if (!seen() && !box && (location.hash === '' || location.hash === '#/' || location.hash === '#')) start(); }, 700); }
  document.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-tour]'); if (t) { e.preventDefault(); start(); } });
  return { start: start, stop: stop, maybe: maybe, seen: seen };
})();
