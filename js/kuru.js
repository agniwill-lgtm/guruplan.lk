/* GuruPlan – «குட்டி குரு», the talking guide on every screen. Says what to touch and takes the teacher or student there.
   It understands typed or spoken Tamil / English with rules on this device (think()): grade + subject + what is wanted. No key, no cost.
   Voice: the browser's own speech service (Chrome / Google, Safari / Apple) turns speech into text – told to the user once.
   Only when the rules find nothing, and only for a teacher with a Gemini key, a button offers to ask Gemini. */
var GPKuru = (function () {
  'use strict';
  var env = null, ctx = {}, rec = null, lang = 'ta', timer = 0;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* குட்டி குரு: the GuruPlan mark come alive – the G ring is its hood, the pen nib its tuft, the G's bar a hand on the cheek, the book in its lap.
     Pupils and head are moved by look(); mouth, blink, hands by the CSS classes talk / ear / hop. Ids are unique: a gradient inside a hidden copy would not paint. */
  var uid = 0, RING = [['#F5B50A', '#c98a00', '#fff0b8', 'M102.9 60.0A43 43 0 0 1 50.3 98.9', 'M105.9 64.3A46.5 46.5 0 0 1 53.5 103.0'], ['#E2463A', '#a82a20', '#ffc2ba', 'M48.1 98.3A43 43 0 0 1 22.0 36.8', 'M43.3 100.4A46.5 46.5 0 0 1 17.2 38.8'], ['#2F6FDB', '#1c4a9e', '#c4dbff', 'M23.1 34.9A43 43 0 0 1 93.9 30.5', 'M22.4 29.7A46.5 46.5 0 0 1 94.0 25.3']];
  function bird(cls) {
    var u = 'kg' + (++uid), g = function (n) { return 'url(#' + u + n + ')'; };
    function rad(n, a, b, c) { return '<radialGradient id="' + u + n + '" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="' + a + '"/><stop offset=".5" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/></radialGradient>'; }
    function eye(x) { return '<g class="mn-eye" style="transform-origin:' + x + 'px 58px"><ellipse cx="' + x + '" cy="58" rx="10.6" ry="12.4" fill="#fff"/><g class="mn-pu"><circle cx="' + x + '" cy="59" r="8.6" fill="#2a1a10"/><circle cx="' + x + '" cy="61.6" r="5.4" fill="#8a5630"/><circle cx="' + x + '" cy="59" r="4.6" fill="#120a05"/><circle cx="' + (x - 2.7) + '" cy="54.8" r="3.3" fill="#fff"/><circle cx="' + (x + 3.2) + '" cy="62.6" r="1.6" fill="#fff"/></g></g>'; }
    function mitt(c, x, n) { return '<circle class="' + c + '" cx="' + x + '" cy="105" r="6.8" fill="' + g(n) + '"/>'; }
    return '<svg class="mn ' + (cls || '') + '" viewBox="0 0 120 130" aria-hidden="true"><defs>' + rad('f', '#fffaf0', '#ffe9cf', '#f0bf94') + rad('y', '#ffe58f', '#F5B50A', '#c98a00') + rad('r', '#ff9f94', '#E2463A', '#a82a20') + rad('g', '#86dba5', '#2E9E57', '#1a6b38') + '<filter id="' + u + 'b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.3"/></filter></defs>' +
      '<ellipse cx="60" cy="125" rx="32" ry="4" fill="#14213D" opacity=".17"/><g class="mn-all"><ellipse cx="46" cy="118" rx="10" ry="6.5" fill="' + g('g') + '"/><ellipse cx="74" cy="118" rx="10" ry="6.5" fill="' + g('g') + '"/>' +
      '<g class="mn-ring"><circle cx="60" cy="57" r="37" fill="' + g('f') + '"/><circle cx="60" cy="57" r="35.4" fill="none" stroke="#a8683a" stroke-width="4" opacity=".28" filter="' + g('b') + '"/>' +
      RING.map(function (q) { return '<path d="' + q[3] + '" fill="none" stroke="' + q[1] + '" stroke-width="19"/><path d="' + q[3] + '" fill="none" stroke="' + q[0] + '" stroke-width="14.5" transform="translate(-.6 -.9)"/><path d="' + q[4] + '" fill="none" stroke="' + q[2] + '" stroke-width="3.6" stroke-linecap="round" opacity=".85" filter="' + g('b') + '"/>'; }).join('') +
      '<g transform="translate(94.5 30) rotate(54)"><path d="M-1 -11 L13 -11 Q24 -5 30 0 Q24 5 13 11 L-1 11 Z" fill="' + g('g') + '"/><path d="M13 0H29" stroke="#fff" stroke-width="2"/><circle cx="12" r="3" fill="#fff"/><path d="M2 -7.5H12" stroke="#c8f3d6" stroke-width="2.6" stroke-linecap="round" opacity=".8"/></g></g>' +
      '<g class="mn-face"><path class="mn-bs" d="M35 46q8-1 13-7M66 39q5 6 13 7" stroke="#5b3a22" stroke-width="2.8" stroke-linecap="round" fill="none"/><path class="mn-br" d="M36 42q6-5 13-2M64 40q7-3 13 2" stroke="#5b3a22" stroke-width="2.8" stroke-linecap="round" fill="none"/>' + eye(44) + eye(71) + '<g class="mn-hap" fill="none" stroke="#2a1a10" stroke-width="4" stroke-linecap="round"><path d="M35 61q9-13 18 0M62 61q9-13 18 0"/></g><g class="mn-zz" fill="none" stroke="#2a1a10" stroke-width="3.4" stroke-linecap="round"><path d="M36 60q8 6 16 0M63 60q8 6 16 0"/></g><g class="mn-st" fill="#F5B50A" stroke="#c98a00" stroke-width="1.2" stroke-linejoin="round">' + [44, 71].map(function (x) { return '<path d="M' + x + ' 46l3.6 7.9 8.6 1-6.4 5.9 1.7 8.5-7.5-4.2-7.5 4.2 1.7-8.5-6.4-5.9 8.6-1z"/>'; }).join('') + '</g><path class="mn-te" d="M35 68q-5 8 0 10 5-2 0-10z" fill="#6fb4ff"/><ellipse cx="33" cy="72.5" rx="6" ry="3.6" fill="#ff7f8f" opacity=".6"/><ellipse cx="80" cy="72.5" rx="6" ry="3.6" fill="#ff7f8f" opacity=".6"/>' +
      '<path class="mn-sadm" d="M51 80q6.5-7 13 0" stroke="#6b2f1f" stroke-width="2.9" stroke-linecap="round" fill="none"/><ellipse class="mn-oh" cx="57.5" cy="79" rx="4.6" ry="5.6" fill="#6b1f1f"/><path class="mn-smile" d="M50.5 74q7 7.5 14 0" stroke="#6b2f1f" stroke-width="2.9" stroke-linecap="round" fill="none"/><g class="mn-mouth"><path d="M49.5 73h16q0 12-8 12t-8-12z" fill="#6b1f1f"/><path d="M52.5 81q5-4.5 10 0-1.8 4-5 4t-5-4z" fill="#ff8fa3"/></g></g>' +
      '<rect x="91" y="50" width="20" height="16" rx="8" fill="#c98a00"/><rect x="90.4" y="49" width="19.6" height="14.5" rx="7.2" fill="' + g('y') + '"/>' +
      '<g class="mn-book"><path d="M60 99Q49 92 38 96V115Q49 111 60 118 71 111 82 115V96Q71 92 60 99Z" fill="#1a6b38"/><path d="M60 97.5Q50 91 40.5 94V111.5Q50 108.5 60 115Z" fill="#fff"/><path d="M60 97.5Q70 91 79.5 94V111.5Q70 108.5 60 115Z" fill="#e9eef7"/><path d="M45 99q5-.8 10 2M45 104q5-.8 10 2M75 99q-5-.8-10 2M75 104q-5-.8-10 2" stroke="#9fb0cc" stroke-width="1.5" stroke-linecap="round" fill="none"/></g>' + mitt('mn-l', 38, 'r') + mitt('mn-r', 82, 'y') + '<g class="mn-fi"><path d="M98 88q9 2 9 12v14" fill="none" stroke="#c98a00" stroke-width="11" stroke-linecap="round"/><path d="M97.4 87.4q9 2 9 12v14" fill="none" stroke="#F5B50A" stroke-width="8.5" stroke-linecap="round"/><path d="M104.5 97v15" stroke="#ffe58f" stroke-width="2" stroke-linecap="round"/></g></g></svg>';
  }
  /* the eyes: they meet yours; they follow the finger; they glance at what is offered */
  var rest = 0;
  function look(x, y) {
    Array.prototype.forEach.call(document.querySelectorAll('.mn'), function (m) { var r = m.getBoundingClientRect(); if (!r.width) return; var dx = x == null ? 0 : x - r.left - r.width / 2, dy = x == null ? 0 : y - r.top - r.height * 0.6, d = Math.sqrt(dx * dx + dy * dy) || 1, k = Math.min(1, d / 90); m.style.setProperty('--ex', (dx / d * 4 * k).toFixed(2) + 'px'); m.style.setProperty('--eyn', (dy / d * 4 * k).toFixed(2)); m.style.setProperty('--exn', (dx / d * 4 * k).toFixed(2)); m.style.setProperty('--ey', (dy / d * 4.5 * k).toFixed(2) + 'px'); });
    clearTimeout(rest); if (x != null) rest = setTimeout(look, 1400);
  }
  function lookAt(el) { if (el) { var r = el.getBoundingClientRect(); look(r.left + r.width * 0.4, r.top + r.height / 2); } }

  /* the voice: the phone's own Tamil speech; a silent phone still shows the words */
  var loud = true; try { loud = localStorage.getItem('gp.mute') !== '1'; } catch (e) { }
  function tamil() { var V = window.speechSynthesis ? speechSynthesis.getVoices() : []; return V.filter(function (v) { return /^ta/i.test(v.lang); }).sort(function (a, b) { return /LK/i.test(b.lang) - /LK/i.test(a.lang); })[0]; }
  function hush() { try { speechSynthesis.cancel(); } catch (e) { } }
  function speak(text, who) {
    hush(); if (!loud || !window.speechSynthesis) return; var v = tamil(); if (!v) return;
    var u = new SpeechSynthesisUtterance(text.replace(/[«»]/g, '').replace(/ – /g, ', ')), m = who || document.querySelector('.mnp .mn'); u.voice = v; u.lang = v.lang; u.pitch = 1.35; u.rate = 1;
    u.onstart = function () { clearTimeout(timer); if (m) m.classList.add('talk'); }; u.onend = u.onerror = function () { if (m) m.classList.remove('talk'); }; speechSynthesis.speak(u);
  }

  /* ---------- understanding ---------- */
  var NUM = { 'ஒன்று': 1, 'முதலாம்': 1, 'இரண்டு': 2, 'மூன்று': 3, 'மூணு': 3, 'நான்கு': 4, 'நாலு': 4, 'ஐந்து': 5, 'அஞ்சு': 5, 'ஆறு': 6, 'ஏழு': 7, 'எட்டு': 8, 'ஒன்பது': 9, 'பத்து': 10, 'பதினொன்று': 11, 'பதினொன்': 11, 'பன்னிரண்டு': 12, 'பதின்மூன்று': 13, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13 };
  var SUB = [[/இணைந்த கணித|combined? ?math/, 'இணைந்த கணிதம்'], [/கணித|கணக்கு(?!ப்பதிவ|ப் பதிவ)|மேத்ஸ்|மெத்ஸ்|மாத்ஸ்|\bmath/, 'கணிதம்'], [/பௌதிக|பிசிக்ஸ்|physics/, 'பௌதிகவியல்'], [/இரசாயன|கெமிஸ்ட்|chemist/, 'இரசாயனவியல்'], [/உயிரியல்|பயோலொ|பயாலஜி|biolog/, 'உயிரியல்'], [/விஞ்ஞான|அறிவியல்|சயின்ஸ்|சைன்ஸ்|science/, 'விஞ்ஞானம்'], [/வரலாறு|வரலாற்று|ஹிஸ்டரி|history/, 'வரலாறு'], [/புவியியல்|ஜியோகிர|geograph/, 'புவியியல்'], [/குடியிய|சிவிக்|civic/, 'குடியியல் கல்வி'],
    [/ஆங்கில|இங்கிலீஷ்|english/, 'ஆங்கிலம்'], [/சிங்கள|sinhala/, 'சிங்களம்'], [/இஸ்லா|islam/, 'இஸ்லாம்'], [/சைவ|saiv/, 'சைவநெறி'], [/கத்தோலி|catholic/, 'கத்தோலிக்கம்'], [/கிறிஸ்தவ|christian/, 'கிறிஸ்தவம்'], [/தகவல் தொடர்|ஐ ?சி ?டி|ஐடி|கணினி|கம்ப்யூ|கொம்பியூ|\bict\b|\bit\b|computer/, 'தகவல் தொடர்பாடல் தொழினுட்பம்'], [/சுகாதார|ஹெல்த்|health/, 'சுகாதாரமும் உடற்கல்வியும்'], [/சித்திர|ஆர்ட்|\bart\b/, 'சித்திரம்'], [/சுற்றாடல்|environment/, 'சுற்றாடல்'], [/வணிக|கொமர்ஸ்|commerce|business/, 'வணிகக் கல்வி'], [/கணக்கீடு|account/, 'கணக்கீடு'], [/பொருளியல்|econom/, 'பொருளியல்'], [/விவசாய|agricult/, 'விவசாயம்'], [/அறபு|அரபு|அரபிக்|arabic/, 'அறபு'], [/தமிழ்(?!ில்| மொழி மூல|ல)|tamil(?! medium)/, 'தமிழ்']];
  /* what is wanted: [id, words]; the first that fits */
  var WANT = [['switchs', /மாணவர் பக்க|student (side|page|mode)/], ['switcht', /ஆசிரியர் பக்க|teacher (side|page|mode)/], ['assign', /பணி|ஒப்படை|வீட்டு ?வேலை|மாணவ(ருக்கு|ர்களுக்கு).*(அனுப்ப|கொடு)|assign|homework/], ['scheme', /ஸ்கீம்|scheme|தவணைத்? ?திட்ட|தவணைத்? ?குறிப்பு|term plan/], ['bulk', /மொத்தமா|முழுத் ?தவணை|தவணை முழு|bulk|all lessons/], ['marks', /புள்ளி(ப்|கள்|களை)? ?(பதிவ|இட|போட|பட்டிய)|மார்க்ஸ்|மார்க் ?(ஷீட்|லிஸ்ட்)|\bmarks?( ?(sheet|register|list|book))?\b(?!ing)|report card|முன்னேற்ற அறிக்கை/], ['rem', /நினைவூட்ட|ஞாபகப்|ஞாபகம்|அலாரம்|reminder|remind|to ?do/], ['potti', /போட்டி|சவால்|தரவரிசை|லீடர்|leader ?board|contest|competition|challenge|ranking/], ['maker', /(வினாத் ?தாள்|பேப்பர்|தேர்வு|தேர்வுத் ?தாள்|பரீட்சை|டெஸ்ட்|exam|test|paper).*(தயாரி|உருவாக்|செய்ய|செய்து|எடுக்க|வைக்க|போட|create|make|set)|(create|make|set) .*(paper|test|exam)/], ['paper', /வினாத்தாள்|பேப்பர்|பேப்பேர்ஸ்|தாள்கள்|கடந்தகால|past ?paper|paper|marking|model paper/], ['sheet', /பயிற்சி|செயலட்டை|worksheet|ஒர்க்ஷீட்/],
    ['arcade', /தீவு|சுடோகு|sudoku|புதிர்|puzzle|சொல் ?தேட|word ?search|தராசு|2048/], ['net', /நெட்வொர்க்|நெட்வேர்க்|வலையமைப்பு|network|router/], ['bin', /இரும|பைனரி|binary/], ['viz', /காட்சி|அனிமேஷன்|அசைவு|உருவக|சிமுலேஷன்|3 ?d|த்ரீ ?டி|animation|simulation|visual/], ['game', /விளையா|கேம்|வினாவிடை|வினாடி|குவிஸ்|க்விஸ்|game|quiz|play/], ['newl', /புதிய பாட|உருவாக்க|தயாரி|create|generate|make a lesson/], ['today', /மணிக்கு|இன்று|இன்றைய|இண்டைக்கு|நாளை|today|tomorrow/], ['week', /இந்த வார|வாராந்த|week/], ['tt', /நேரசூசி|டைம் ?டேபிள்|time ?table/],
    ['key', /ஜெமினி|gemini|\bkey\b|கீ இணை/], ['backup', /பேக்கப்|பக்கப்|backup|டிரைவ்|drive|சேமிப்பது/], ['install', /நிறுவ|இன்ஸ்டால்|install/], ['share', /பகிர|சக ஆசிரிய|share|invite/], ['set', /அமைப்பு|செட்டிங்|setting|பெயர் மாற்ற|வகுப்பு (சேர்|மாற்ற)/], ['fb', /பிழை|குறை|கருத்து|feedback|problem|wrong/], ['help', /உதவி|எப்படி|help|how/], ['lesson', /பாடக்குறிப்பு|பாடம்|லெசன்|லெஸன்|நோட்ஸ்|குறிப்பு|lesson|notes?/]];
  var STOP = /^(எனக்கு|வேண்டும்|வேணும்|தேவை|தரம்|பாடம்|பாடக்குறிப்பு|காட்டு|திற|ஒரு|நல்ல|அந்த|இந்த|பற்றி|வகுப்பு|விளையாட்டு|please|want|need|show|open|grade|lesson|give|about|find|the|for|and|full|good|game|scheme|paper)$/;

  function gradeOf(t) {
    if (/o ?\/? ?l\b|ஓ ?எல்|சாதாரண ?தர|சா\.? ?தர/.test(t)) return 11; if (/a ?\/? ?l\b|ஏ ?எல்|உயர் ?தர/.test(t)) return 12;
    var m = t.match(/(?:^|[^\d])(1[0-3]|[1-9])(?!\d|:|\s*(?:மணி|நிமிட))/); if (m) return +m[1];
    var g = 0; t.split(/\s+/).forEach(function (w) { Object.keys(NUM).forEach(function (k) { if (!g && (w === k || k.length > 3 && w.indexOf(k) === 0)) g = NUM[k]; }); }); return g;
  }
  function subjectOf(t) { for (var i = 0; i < SUB.length; i++) if (SUB[i][0].test(t)) return SUB[i][1]; return ''; }
  function real(lib, g, s) {   // the subject's own name in the library for this grade
    var L = {}; (lib.lessons || []).forEach(function (x) { if (!g || +x.grade === g) L[x.subject] = 1; }); L = Object.keys(L);
    return L.indexOf(s) >= 0 ? s : L.filter(function (x) { return x.indexOf(s.slice(0, 5)) === 0; })[0] || '';
  }
  function topic(lib, t, g, s) {
    var W = t.split(/[\s,.?!]+/).filter(function (w) { return w.length > 3 && !STOP.test(w) && !subjectOf(w) && !NUM[w] && !WANT.some(function (x) { return x[0] !== 'lesson' && x[1].test(w); }); }).map(function (w) { return w.slice(0, 6); }); if (!W.length) return [];
    return (lib.lessons || []).map(function (x) { var T = String(x.title).toLowerCase(), n = 0; if (g && +x.grade !== g || s && x.subject !== s) return null; W.forEach(function (w) { if (T.indexOf(w) >= 0) n++; }); return n ? { x: x, n: n } : null; }).filter(Boolean).sort(function (a, b) { return b.n - a.n || +a.x.grade - +b.x.grade; }).slice(0, 3);
  }
  function lp(x, k) { return '#/' + (k || 'lp') + '/' + encodeURIComponent('lib:' + x.file + '~0'); }
  function nextDay() { var d = new Date(Date.now() + 864e5); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function A(t, h, f) { return { t: t, h: h, f: f }; }
  function think(text, e, c) {
    var t = ' ' + String(text).toLowerCase().replace(/[?!«»"“”]/g, ' ').replace(/\s+/g, ' ').trim() + ' ', st = e.st || {}, lib = e.lib || {}, stu = !!e.student, g = gradeOf(t), s = subjectOf(t), w = '';
    for (var i = 0; i < WANT.length; i++) if (WANT[i][1].test(t)) { w = WANT[i][0]; break; }
    if (!w && c && c.want && (g || s)) w = c.want;                       // the answer to «எந்தத் தரம்?»
    var said = g || s; if (c) { if (!g) g = c.g || 0; if (!s) s = c.s || ''; }   // what was said before still holds
    var c0 = (st.classes || [])[0]; if (!g) g = stu ? e.grade || 0 : s || w === 'lesson' || !c0 ? 0 : +c0.grade; if (!s && !stu && c0 && g === +c0.grade) s = c0.subject;
    var rs = s ? real(lib, g, s) || s : '', gs = 'தரம் ' + g + (rs ? ' ' + rs : ''), E = encodeURIComponent(rs), out = { say: '', acts: [], ctx: { want: w, g: g, s: s } };
    function ask(q, list) { out.say = q; out.acts = list; return out; }
    function askG() { return ask('எந்தத் தரத்துக்கு?', [6, 7, 8, 9, 10, 11].map(function (n) { return A('தரம் ' + n, null, 'தரம் ' + n); })); }
    function askS() { var L = {}; (lib.lessons || []).forEach(function (x) { if (+x.grade === g) L[x.subject] = (L[x.subject] || 0) + 1; }); return ask('தரம் ' + g + ' – எந்தப் பாடம்?', Object.keys(L).sort(function (a, b) { return L[b] - L[a]; }).slice(0, 6).concat(Object.keys(L).length ? [] : ['தமிழ்', 'கணிதம்', 'விஞ்ஞானம்', 'ஆங்கிலம்', 'வரலாறு']).map(function (x) { return A(x, null, x); })); }
    var T = topic(lib, t, g, rs && real(lib, g, s) ? rs : ''), vz = GPViz.all().filter(function (v) { return GPViz.hit(v.id, t); });
    if (w === 'switchs' || w === 'switcht') return ask(w === 'switchs' ? 'மாணவர் பக்கத்துக்குப் போகலாம்.' : 'ஆசிரியர் பக்கத்துக்குப் போகலாம்.', [{ t: w === 'switchs' ? 'மாணவர் பக்கம்' : 'ஆசிரியர் பக்கம்', side: w === 'switchs' ? 's' : 't', h: '#/' }]);
    if (vz.length && (w === 'viz' || !w || w === 'lesson' && !T.length)) return ask('இதை நகர்த்திப் பாருங்கள்.', vz.slice(0, 3).map(function (v) { return A(v.t, '#/viz/' + v.id); }));
    if (w === 'arcade') return ask('மூளைத் தீவில் 8 விளையாட்டுகள் உள்ளன.', [A('மூளைத் தீவு', '#/arcade')]);
    if (w === 'net') return ask('தரவுப் பொதி எப்படிப் பயணிக்கிறது? விளையாடிப் பாருங்கள்.', [A('தரவுப் பயணம்', '#/game/net')]);
    if (w === 'bin') return ask('இரும எண்களுக்கு ஒரு விளையாட்டும் ஒரு காட்சியும் உள்ளன.', [A('0-1 வேட்டை', '#/game/bin'), A('இரும எண் காட்சி', '#/viz/binary')]);
    if (w === 'game') { if (!g) return askG(); if (!s) return askS(); return ask(gs + ' – எதை விளையாடுவோம்?', [A('மின்னல் வினா', '#/game/quiz/' + g + '/' + E), A('ஜோடி சேர்!', '#/game/pair/' + g + '/' + E), A('மறக்காதே!', '#/game/mem/' + g + '/' + E)].concat(/கணிதம்/.test(rs) ? [A('கணக்கு ஓட்டம்', '#/game/run/' + Math.min(4, Math.max(1, Math.ceil((g - 1) / 2))))] : [])); }
    if (w === 'viz') { var m = g ? GPViz.match(rs, g, '') : GPViz.all().filter(function (v) { return rs && v.g.indexOf(rs) === 0; }); return ask('ஊடாடும் காட்சிகள் இதோ.', m.slice(0, 3).map(function (v) { return A(v.t, '#/viz/' + v.id); }).concat([A('எல்லாக் காட்சிகளும்', '#/viz')])); }
    if (w === 'potti') return ask(stu ? 'இன்றைய சவாலுக்குத் தயாரா?' : 'வகுப்புக்கு ஒரு போட்டி வைக்கலாம்.', stu ? [A('இன்றைய சவால்', '#/potti/play'), A('தரவரிசை', '#/potti/board/' + (g || 8) + '/d'), A('வகுப்புப் போட்டி', '#/potti')] : [A('வகுப்புப் போட்டி', '#/potti')]);
    if (w === 'maker' && !stu) return ask('வகுப்பும் அலகும் தெரிவு செய்தால், தாளும் விடையும் தயார்.', [A('வினாத்தாள் தயாரி', '#/maker')]); if (w === 'maker') w = 'paper';
    if (w === 'paper') { if (!g) return askG(); return ask((rs ? gs : 'தரம் ' + g) + ' வினாத்தாள்கள் இங்கே.', [A('வினாத்தாளைத் திற', '#/papers/' + g + (rs ? '/' + E : ''))]); }
    if (stu) {
      if (!w && T.length || w === 'lesson' || w === 'sheet') { if (!g) return askG(); if (!s) return askS(); return ask(gs + ' – இப்படிக் கற்கலாம்.', [A('மின்னல் வினா', '#/game/quiz/' + g + '/' + E), A('தாள்களும் குறிப்புகளும்', '#/papers/' + g + '/' + E)]); }
      if (w === 'help' || w === 'fb') return ask('எந்தப் பாடம் என்று சொல்லுங்கள். விளையாட்டு, காட்சி, வினாத்தாள் காட்டுகிறேன்.', [A('விளையாட்டுகள்', '#/game'), A('காட்சிகள்', '#/viz')]);
      if (said && g && !s) return askS();
      if (said && g && s) return ask(gs + ' – இதோ.', [A('மின்னல் வினா', '#/game/quiz/' + g + '/' + E), A('தாள்கள்', '#/papers/' + g + '/' + E)]);
      return ask('சரியாகப் புரியவில்லை. இவற்றில் ஒன்றா?', [A('விளையாட்டுகள்', '#/game'), A('காட்சிகள்', '#/viz'), A('வினாத்தாள்கள்', '#/papers')]);
    }
    if (w === 'assign') return ask('செயற்பாடுகளைத் தெரிவு செய்து, இணைப்பை WhatsApp இல் அனுப்பலாம்.', [A('பணி தயாரி' + (rs && g ? ' – ' + gs : ''), '#/assign' + (g && rs ? '/' + g + '/' + E : ''))]);
    if (w === 'scheme') { var k = -1; (st.classes || []).forEach(function (x, j) { if (k < 0 && (!g || +x.grade === g) && (!rs || x.subject === rs)) k = j; });
      if (k >= 0) return ask(gs + ' தவணைத் திட்டம். எந்தத் தவணை?', [0, 1, 2].map(function (n) { return A('தவணை ' + (n + 1), '#/term/' + k + '/' + n); }));
      return ask('தவணைத் திட்டம் உங்கள் நேரசூசியைக் கொண்டு வருகிறது. முதலில் ' + (g ? gs + ' ஐ' : 'வகுப்பை') + ' உங்கள் வகுப்புகளில் சேர்க்கவும்.', [A('வகுப்பைச் சேர்', '#/settings'), A('இருக்கும் தவணைத் திட்டங்கள்', '#/term')]); }
    if (w === 'bulk') { return g && rs ? ask(gs + ' – எல்லாப் பாடக்குறிப்புகளும் ஒரே PDF இல்.', [A('தவணை 1', '#/all/' + g + '/' + E), A('வேறு தெரிவு', '#/bulk')]) : ask('வகுப்பைத் தெரிவு செய்து ஒரே PDF ஆகப் பெறலாம்.', [A('மொத்தமாகப் பதிவிறக்கு', '#/bulk')]); }
    if (w === 'sheet' || w === 'lesson' || !w && T.length) {
      var kind = w === 'sheet' ? 'ws' : 'lp', nm = kind === 'ws' ? 'பயிற்சித் தாள்' : 'பாடக்குறிப்பு';
      if (T.length) return ask(T.length > 1 ? 'இவற்றில் எது?' : 'கண்டுபிடித்துவிட்டேன்.', T.map(function (y) { return A('தரம் ' + (+y.x.grade) + ' · ' + y.x.title, lp(y.x, kind)); }));
      if (g && real(lib, g, s)) return ask(gs + ' ' + nm + 'கள் எல்லாம் இங்கே.', [A('பட்டியலைத் திற', '#/list/' + kind), A('ஒரே PDF ஆக', '#/all/' + g + '/' + E)]);
      if (g && s) return ask(gs + ' நூலகத்தில் இன்னும் இல்லை. AI மூலம் உருவாக்கலாம்.', [A('புதிய பாடக்குறிப்பு', '#/plan')]);
      return ask('தரமும் பாடமும் அல்லது தலைப்பைச் சொல்லுங்கள். உ-ம்: «தரம் 9 கணிதம் சமன்பாடுகள்».', [A('நூலகம் முழுவதும்', '#/list/' + kind)]);
    }
    var F = { newl: ['வகுப்பையும் திகதியையும் தெரிவு செய்தால் போதும்.', A('புதிய பாடக்குறிப்பு', '#/plan')], today: /நாளை|tomorrow/.test(t) ? ['நாளைய பாடங்கள் இதோ.', A('நாளை', '#/day/' + nextDay())] : ['இன்றைய பாடங்கள் இதோ.', A('இன்று', '#/today')], week: ['இந்த வாரத் திட்டம்.', A('இந்த வாரம்', '#/week/0')], marks: ['புள்ளி இட்டால் சராசரி, இடம், அறிக்கை தானாக வரும்.', A('புள்ளிப் பதிவேடு', '#/marks')], rem: ['சொல்லுங்கள், முகப்பில் நினைவூட்டுவேன்.', A('நினைவூட்டல்', '#/rem')], tt: ['நேரசூசியை இங்கே மாற்றலாம்.', A('நேரசூசி', '#/tt')], key: ['Gemini key ஐ ஒருமுறை இணைத்தால் போதும்.', A('இணைப்புகள்', '#/connect')], backup: ['தொலைபேசி மாறினாலும் தரவு பாதுகாப்பாக இருக்கும்.', A('Backup', '#/backup')], install: ['முகப்பின் மேலே «App ஆக நிறுவு» உள்ளது.', A('உதவியைத் திற', '#/help')], share: ['QR அல்லது WhatsApp மூலம் கொடுக்கலாம்.', A('சக ஆசிரியருக்குக் கொடு', '#/invite')], set: ['பெயர், பாடசாலை, வகுப்புகள் எல்லாம் இங்கே.', A('அமைப்புகள்', '#/settings')], fb: ['என்ன பிரச்சினை என்று எழுதுங்கள். நேராக உருவாக்குநருக்குச் செல்லும்.', A('கருத்து அனுப்பு', '#/feedback')], help: ['உதவிப் பக்கம் இதோ. என்ன செய்ய வேண்டும் என்றும் என்னிடம் சொல்லலாம்.', A('உதவி', '#/help')] }[w];
    if (F) return ask(F[0], [F[1]]);
    if (said && g && !s) return askS();
    if (said && !g) return askG();
    if (said) return ask(gs + ' – என்ன வேண்டும்?', [A('பாடக்குறிப்பு', null, 'பாடக்குறிப்பு'), A('தவணைத் திட்டம்', null, 'தவணைத் திட்டம்'), A('வினாத்தாள்', null, 'வினாத்தாள்'), A('விளையாட்டு', null, 'விளையாட்டு')]);
    out.ctx = c || {}; out.miss = true; return ask('சரியாகப் புரியவில்லை. இவற்றில் ஒன்றா?', [A('பாடக்குறிப்பு', '#/list/lp'), A('தவணைத் திட்டம்', '#/term'), A('வினாத்தாள்கள்', '#/papers'), A('மாணவருக்குப் பணி', '#/assign')]);
  }

  /* ---------- on screen: he lives on the bottom bar, leaps to the open tab, and stands on the button he is talking about ---------- */
  var B = null, quest = null, at = null, qT = 0, mT = 0, zT = 0, rT = 0, reading = false, W = 74, H = 82;
  function calm() { return GPUI.calm(); }
  function mount(getEnv) {
    env = getEnv; if (B || document.documentElement.classList.contains('review')) return;
    B = document.createElement('button'); B.id = 'mnB'; B.className = 'mnb no-print'; B.setAttribute('aria-label', 'குட்டி குருவிடம் கேளுங்கள்'); B.innerHTML = bird(); document.body.appendChild(B);
    B.onclick = function () { if (quest) return finish(); open(); };
    ['pointermove', 'pointerdown'].forEach(function (n) { document.addEventListener(n, function (e) { look(e.clientX, e.clientY); awake(); }, { passive: true }); });
    var sT = 0; window.addEventListener('scroll', function () { if (quest) { place(spot(quest.el)); return; } B.classList.add('duck'); clearTimeout(sT); sT = setTimeout(function () { if (!reading) { B.classList.remove('duck'); up_(); } }, 700); }, { passive: true });
    window.addEventListener('resize', function () { if (quest) place(spot(quest.el)); else seat(true); });
    document.addEventListener('click', function (e) {   // the button he stands on takes the person all the way
      if (!quest || e.target.closest('#mnB')) return; var q = quest, hit = q.el.contains(e.target); finish();
      if (hit && q.h) { e.preventDefault(); e.stopPropagation(); go(q.h); }
    }, true);
    if (window.speechSynthesis) speechSynthesis.getVoices(); awake();
    setInterval(function () { if (document.hidden || calm() || quest || !B.offsetWidth || B.matches('.duck, .m-sleep')) return; up_(); var k = Math.floor(Math.random() * 3); if (k === 0) bounce(); else mood(k === 1 ? 'happy' : 'hello', 1500); }, 16000);
  }
  function awake() { if (B && B.classList.contains('m-sleep')) { mood('wow', 700); bounce(); } clearTimeout(zT); zT = setTimeout(function () { if (B && !quest) { B.classList.add('m-sleep'); } }, 60000); }
  function show(on) {
    if (!B) return; B.hidden = !on; if (!on) { finish(true); close(); return; } quest = null; bubble('');
    reading = /^#\/(lp|ws|all|term\/|bundle|maker\/|p1\/(lp|day|term))/.test(location.hash); setTimeout(function () { seat(); B.classList.toggle('duck', reading); }, 80);
  }
  /* a place = left + bottom of the window, so the phone's address bar does not move him */
  function seat(now) {
    var t = document.querySelector('#tabs .on') , w = window.innerWidth, bar = document.getElementById('tabs'), r = t && t.getBoundingClientRect(), g = document.querySelector('.pk-go'), up = bar ? bar.offsetHeight - 9 : 4; if (g && g.offsetHeight) up += g.offsetHeight;
    var p = { x: r ? r.left + r.width / 2 - W / 2 : w - W - 6, y: up }; p.x = Math.max(2, Math.min(w - W - 2, p.x)); now ? place(p) : leap(p); up_();
  }
  function up_() { B.classList.remove('rest'); clearTimeout(rT); rT = setTimeout(function () { if (!quest) B.classList.add('rest'); }, 3800); }
  function spot(el) { var r = el.getBoundingClientRect(), w = window.innerWidth, h = window.innerHeight, over = r.top > H + 70, y = over ? h - r.top - 7 : h - r.bottom - H + 4; return { x: Math.max(2, Math.min(w - W - 2, r.left + r.width * 0.62 - W / 2)), y: Math.max(0, y), up: !over }; }
  function place(p) { at = p; B.style.left = p.x + 'px'; B.style.bottom = p.y + 'px'; B.classList.toggle('m-up', !!p.up); var b = document.getElementById('mnT'); if (b) hang(b); }
  function leap(p, then) {
    var o = at; if (o && Math.abs(o.x - p.x) < 3 && Math.abs(o.y - p.y) < 3) { if (then) then(); return; }
    place(p); if (!o || calm() || !B.animate || B.hidden) { if (then) then(); return; }
    var dx = o.x - p.x, dy = p.y - o.y, d = Math.sqrt(dx * dx + dy * dy), up = Math.min(150, 46 + d * 0.28), T = function (k, lift, sx, sy, rot) { return 'translate(' + dx * k + 'px,' + (dy * k - lift) + 'px) rotate(' + rot + 'deg) scale(' + sx + ',' + sy + ')'; }, s = dx > 0 ? -1 : 1;
    B.classList.add('fly'); var a = B.animate([{ transform: T(1, 0, 1, 1, 0) }, { transform: T(1, 0, 1.16, .78, 0), offset: .16, easing: 'cubic-bezier(.2,.7,.4,1)' }, { transform: T(.5, up, .93, 1.1, 9 * s), offset: .52, easing: 'cubic-bezier(.6,0,.8,.4)' }, { transform: T(0, 0, .96, 1.05, 0), offset: .8 }, { transform: T(0, 0, 1.18, .78, 0), offset: .88 }, { transform: T(0, 0, 1, 1, 0) }], { duration: 480 + Math.min(320, d * 0.5) });
    a.onfinish = a.oncancel = function () { B.classList.remove('fly'); if (then) then(); then = null; };
  }
  function bounce() { if (B && B.animate && !calm()) B.animate([{ transform: 'none' }, { transform: 'scale(1.12,.82)', offset: .2 }, { transform: 'translateY(-34px) scale(.95,1.08)', offset: .5 }, { transform: 'scale(1.12,.84)', offset: .8 }, { transform: 'none' }], { duration: 620 }); }
  /* feelings: happy, star, wow, sad, think, hello, sleep, point */
  function mood(m, ms, el) { el = el || B; if (!el) return; ['happy', 'star', 'wow', 'sad', 'think', 'hello', 'sleep', 'point'].forEach(function (x) { el.classList.remove('m-' + x); }); if (m) el.classList.add('m-' + m); if (el === B) clearTimeout(mT); if (m && ms) { var t = setTimeout(function () { el.classList.remove('m-' + m); }, ms); if (el === B) mT = t; } }
  function bubble(t) { var b = document.getElementById('mnT'); if (!t) { if (b) b.remove(); return; } if (!b) { b = document.createElement('div'); b.id = 'mnT'; b.className = 'mnc no-print'; b.setAttribute('role', 'status'); document.body.appendChild(b); } b.textContent = t; hang(b); }
  function hang(b) { var w = window.innerWidth, bw = Math.min(250, w - 16); b.style.maxWidth = bw + 'px'; var x = Math.max(8, Math.min(w - b.offsetWidth - 8, at.x + W / 2 - b.offsetWidth / 2)); b.style.left = x + 'px'; if (at.up) { b.style.bottom = ''; b.style.top = window.innerHeight - at.y + 4 + 'px'; } else { b.style.top = ''; b.style.bottom = at.y + H + 4 + 'px'; } b.style.setProperty('--t', Math.max(14, Math.min(b.offsetWidth - 14, at.x + W / 2 - x)) + 'px'); b.classList.toggle('under', !!at.up); }
  /* stand on a button and ask for a tap; h = where that tap should lead in the end */
  function lead(el, text, h) {
    finish(true); var r = el.getBoundingClientRect(), off = r.top < 70 || r.bottom > window.innerHeight - 70 && !el.closest('#tabs'); if (off) el.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
    setTimeout(function () { if (!document.body.contains(el)) return; B.classList.remove('duck', 'rest'); quest = { el: el, h: h }; el.classList.add('mn-here'); leap(spot(el), function () { if (!quest || quest.el !== el) return; mood('point'); bubble(text); speak(text, B); }); clearTimeout(qT); qT = setTimeout(finish, 14000); }, off && !calm() ? 480 : 30);
  }
  function finish(stay) { clearTimeout(qT); var q = quest; quest = null; Array.prototype.forEach.call(document.querySelectorAll('.mn-here'), function (e) { e.classList.remove('mn-here'); }); bubble(''); if (q) { hush(); mood(''); if (stay !== true || q.h) { seat(); if (reading) B.classList.add('duck'); } } }
  function seen(e) { var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('.mnp, #mnB, .nudge') && getComputedStyle(e).visibility !== 'hidden'; }
  function find(h) {   // the very link first, then the door that leads there
    var L = Array.prototype.filter.call(document.querySelectorAll('#app a[href^="#/"], #tabs [data-go]'), seen), top = function (e) { var r = e.getBoundingClientRect(); return r.top > 60 && r.bottom <= window.innerHeight ? 0 : 1; }, to = function (e) { return e.getAttribute('href') || e.getAttribute('data-go'); }, k = '#/' + h.split('/')[1]; L.sort(function (a, b) { return top(a) - top(b); });   // what is on the screen now comes first
    return L.filter(function (e) { return to(e) === h; })[0] || (h === '#/' ? null : L.filter(function (e) { return to(e) === k || to(e).indexOf(k + '/') === 0 && h.indexOf(to(e)) === 0; })[0] || L.filter(function (e) { return e.closest('#tabs') && to(e).indexOf(k) === 0; })[0]);
  }
  function go(h) { if (location.hash === h) window.dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = h; arrive(8); }
  function arrive(n) {   // on the new page: show where to begin
    var h = location.hash; setTimeout(function () { if (quest || document.getElementById('mnP') || document.querySelector('.nudge')) return; var P = [['#gmA', 'இதைத் தொட்டுத் தொடங்குங்கள்!'], ['.gmend [data-t="1"]', 'தனியாகவா? இதைத் தொடுங்கள்.'], ['#cGo', 'வாசித்துப் பார்த்தபின் இதைத் தொடுங்கள்.'], ['#mN', 'புதிய தேர்வைச் சேர்க்க இதைத் தொடுங்கள்.'], ['#mkGo', 'அலகுகளைத் தெரிவு செய்து இதைத் தொடுங்கள்.'], ['#asW', 'தெரிவு செய்து முடித்ததும் இதைத் தொடுங்கள்.'], ['.bar .pr', 'அச்சிட அல்லது PDF ஆக்க இதைத் தொடுங்கள்.'], ['.vzn button:nth-child(2), .vzc input', 'இதை மாற்றிப் பாருங்கள். என்ன நடக்கிறது?']], i, e; for (i = 0; i < P.length; i++) { e = Array.prototype.filter.call(document.querySelectorAll(P[i][0]), seen)[0]; if (e) return lead(e, P[i][1]); } if (n > 0) arrive(n - 1); }, 600);
  }
  /* an answer was given in a game */
  var GOOD = ['மிகச் சரி!', 'அருமை!', 'Very good!', 'சபாஷ்!', 'சூப்பர்!'], TRY = ['பரவாயில்லை, அடுத்ததில் பிடிப்போம்!', 'கிட்ட வந்துவிட்டீர்கள்!', 'தவறும் ஒரு பாடம்தான்!'];
  function cheer(ok, row, quiet) {
    if (!B) return; if (quiet) { mood(ok ? 'happy' : 'sad', 700); if (ok) bounce(); return; }
    var o = document.getElementById('mnG'); if (o) o.remove(); o = document.createElement('div'); o.id = 'mnG'; o.className = 'mng-pop no-print' + (ok ? '' : ' mng-try'); var t = ok ? (row >= 3 ? 'தொடர்ந்து ' + row + ' சரி!' : GOOD[Math.floor(Math.random() * GOOD.length)]) : TRY[Math.floor(Math.random() * TRY.length)];
    o.innerHTML = '<div class="mng-in' + (ok ? row >= 3 ? ' m-star' : ' m-happy' : ' m-sad') + '">' + (ok && !calm() ? '<div class="bits-fly">' + Array(14).join('<i></i>') + '</div>' : '') + bird('big') + '<b>' + t + '</b></div>'; o.setAttribute('role', 'status'); document.body.appendChild(o); speak(t);
    B.classList.add('away'); setTimeout(function () { o.classList.add('out'); setTimeout(function () { o.remove(); if (!document.getElementById('mnG')) B.classList.remove('away'); }, 220); }, ok ? 1250 : 1500);
  }
  function close() { var p = document.getElementById('mnP'); stop(); hush(); clearTimeout(timer); if (p) { p.classList.add('out'); setTimeout(function () { p.remove(); }, GPUI.calm() ? 0 : 180); } var b = document.getElementById('mnB'); if (b) b.classList.remove('hid'); }
  function open() {
    if (document.getElementById('mnP')) return close(); finish(true); mood(''); var e = env(), stu = GPUI.isStudent(), SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var p = document.createElement('div'); p.id = 'mnP'; p.className = 'mnp no-print'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'குட்டி குரு');
    p.innerHTML = '<div class="mnt">' + bird('big') + '<div class="mns" id="mnS" aria-live="polite"></div><div class="mnk"><button class="mnx" aria-label="மூடு">' + GPUI.ic('x') + '</button><button class="mnx" id="mnV" aria-label="குட்டி குருவின் குரல்" aria-pressed="' + loud + '">' + GPUI.ic(loud ? 'loud' : 'mute') + '</button></div></div><div class="mna" id="mnA"></div><form class="mnf">' +
      (SR ? '<button type="button" class="mnl" id="mnL" aria-label="குரல் மொழி">தமிழ்</button><button type="button" class="mnm" id="mnM" aria-label="பேசுங்கள்">' + GPUI.ic('mic') + '</button>' : '') + '<input id="mnI" autocomplete="off" enterkeyhint="go" aria-label="உங்களுக்கு என்ன வேண்டும்?" placeholder="' + (stu ? 'உ-ம்: தரம் 8 விஞ்ஞானம் விளையாட்டு' : 'உ-ம்: தரம் 9 கணிதம் வினாத்தாள்') + '"><button class="mng" aria-label="கேள்">' + GPUI.ic('go') + '</button></form>';
    document.body.appendChild(p); document.getElementById('mnB').classList.add('hid'); ctx = {};
    say(stu ? 'வணக்கம்! நான் குட்டி குரு. என்ன கற்கப் போகிறீர்கள்?' : (e.st.name ? 'வணக்கம் ' + e.st.name.split(' ')[0] + '! ' : 'வணக்கம்! ') + 'நான் குட்டி குரு. என்ன வேண்டும்? எழுதுங்கள் அல்லது சொல்லுங்கள்.', stu ? [A('ஒரு விளையாட்டு', null, 'விளையாட்டு'), A('3D காட்சி', '#/viz/solid'), A('வினாத்தாள்', null, 'வினாத்தாள்')] : [A('இன்றைய பாடம்', '#/today'), A('தவணைத் திட்டம்', null, 'தவணைத் திட்டம்'), A('மாணவருக்குப் பணி', '#/assign')]);
    document.getElementById('mnV').onclick = function () { loud = !loud; try { localStorage.setItem('gp.mute', loud ? '0' : '1'); } catch (x) { } this.innerHTML = GPUI.ic(loud ? 'loud' : 'mute'); this.setAttribute('aria-pressed', loud); if (!loud) return hush(); if (!tamil()) return e.toast('இந்தச் சாதனத்தில் தமிழ்க் குரல் இல்லை. Google Text-to-Speech இல் தமிழைச் சேர்த்தால் குட்டி குரு பேசும்.'); speak(document.getElementById('mnS').innerText); };
    document.getElementById('mnI').onfocus = function () { lookAt(this); };
    p.querySelector('.mnx').onclick = close; p.onkeydown = function (k) { if (k.key === 'Escape') close(); };
    p.querySelector('form').onsubmit = function (x) { x.preventDefault(); var i = document.getElementById('mnI'), v = i.value.trim(); if (v) { i.value = ''; i.blur(); hear(v); } };
    if (SR) { document.getElementById('mnL').onclick = function () { lang = lang === 'ta' ? 'en' : 'ta'; this.textContent = lang === 'ta' ? 'தமிழ்' : 'English'; }; document.getElementById('mnM').onclick = function () { rec ? stop() : listen(SR); }; }
  }
  function say(text, acts) {
    var S = document.getElementById('mnS'), L = document.getElementById('mnA'), m = document.querySelector('.mnp .mn'); if (!S) return;
    S.innerHTML = '<p>' + GPUI.words(esc(text)) + '</p>'; L.innerHTML = (acts || []).map(function (a, i) { return '<button data-a="' + i + '" style="--i:' + i + '"' + (a.h ? ' class="to"' : '') + '><span>' + esc(a.t) + '</span>' + (a.h ? GPUI.ic('go') : '') + '</button>'; }).join('');
    mood('', 0, m); m.classList.add('talk'); clearTimeout(timer); timer = setTimeout(function () { m.classList.remove('talk'); }, Math.min(2600, 500 + text.length * 32)); speak(text); setTimeout(function () { lookAt(L.firstElementChild); }, 700);
    L.onclick = function (e) { var b = e.target.closest('[data-a]'); if (!b) return; var a = acts[+b.dataset.a]; if (a.run) return a.run(); if (!a.h) return hear(a.f || a.t); b.classList.add('hit'); setTimeout(function () { close(); if (a.side) { try { localStorage.setItem('gp.side', a.side); } catch (x) { } } go(a.h); }, GPUI.calm() ? 0 : 200); };
  }
  function hear(v) {
    var e = env(), r = think(v, { st: e.st, lib: e.lib, student: GPUI.isStudent(), grade: GPUI.grade() }, ctx); ctx = r.ctx || {};
    if (r.miss && window.GPAI && GPAI.hasKey()) r.acts.unshift({ t: 'Gemini யிடம் கேள்', run: function () { gem(v); } });
    say(r.say, r.acts); mood(r.miss ? 'think' : 'happy', r.miss ? 2600 : 900, document.querySelector('.mnp .mn'));
    var a = r.acts[0], t = r.acts.length === 1 && a.h && !a.side && find(a.h);   // one clear answer that is on this screen: jump there and stand on it
    if (t) { hush(); setTimeout(function () { if (!document.getElementById('mnP')) return; close(); lead(t, r.say.length < 46 ? r.say + ' இதைத் தொடுங்கள்.' : a.t + ': இதைத் தொடுங்கள்.', a.h); }, 850); }
  }
  function gem(v) {
    say('Gemini யிடம் கேட்கிறேன்…', []);
    GPAI.ask('நீங்கள் இலங்கைத் தமிழ்மொழி மூல ஆசிரியருக்கான உதவியாளர். பின்வரும் கேள்விக்கு 60 சொற்களுக்குள், எளிய இலங்கைக் கல்வித் தமிழில், markdown இன்றி விடையளிக்க. உறுதியில்லாவிட்டால் அப்படியே சொல்லவும்.\nகேள்வி: ' + v, { json: false }).then(function (r) { say(String(r.text || r).replace(/[*#`]/g, '').slice(0, 700), [A('புதிய பாடக்குறிப்பு', '#/plan')]); }, function (e) { say('இப்போது Gemini பதிலளிக்கவில்லை: ' + GPAI.errText(e), []); });
  }
  function listen(SR) {
    var i = document.getElementById('mnI'), m = document.getElementById('mnM'), told = false; try { told = localStorage.getItem('gp.voice'); localStorage.setItem('gp.voice', '1'); } catch (e) { }
    if (!told) env().toast('உங்கள் குரல் உலாவியின் (Google / Apple) சேவை மூலம் எழுத்தாகும்');
    hush(); rec = new SR(); rec.lang = lang === 'ta' ? 'ta-LK' : 'en-GB'; rec.interimResults = true; rec.maxAlternatives = 1; m.classList.add('on'); document.querySelector('.mnp .mn').classList.add('ear'); i.value = ''; var last = '';
    rec.onresult = function (e) { last = Array.prototype.map.call(e.results, function (r) { return r[0].transcript; }).join(' '); i.value = last; };
    rec.onerror = function (e) { last = ''; var t = { 'not-allowed': 'Microphone அனுமதி தேவை. உலாவியின் பூட்டுக் குறியைத் தொட்டு அனுமதியுங்கள்.', 'service-not-allowed': 'இந்த உலாவியில் குரல் இயங்காது. எழுதிக் கேளுங்கள்.', network: 'குரலுக்கு இணையம் தேவை. எழுதிக் கேளுங்கள்.', 'no-speech': 'எதுவும் கேட்கவில்லை. மீண்டும் சொல்லுங்கள்.', 'language-not-supported': 'இந்தத் தொலைபேசியில் தமிழ்க் குரல் இல்லை. English தெரிவு செய்யுங்கள்.' }[e.error]; if (t) say(t, []); };
    rec.onend = function () { stop(); if (last) { i.value = ''; hear(last); } };
    try { rec.start(); } catch (e) { stop(); }
  }
  function stop() { if (rec) { var r = rec; rec = null; try { r.stop(); } catch (e) { } } var m = document.getElementById('mnM'), b = document.querySelector('.mnp .mn'); if (m) m.classList.remove('on'); if (b) b.classList.remove('ear'); }
  return { mount: mount, show: show, open: open, close: close, think: think, bird: bird, cheer: cheer, mood: mood, lead: lead };
})();
if (typeof module !== 'undefined') module.exports = GPKuru;
