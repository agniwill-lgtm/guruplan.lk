/* GuruPlan – 📄 வினாத்தாள் நிலையம் (#/papers): links to past papers, model papers and marking schemes.
   data/papers.json is refreshed by tools/papers_watch.py on the PC. Links only – every file stays on the site that published it.
   Term test papers (grades 1–13): the button opens the other site's own search for that grade and subject.
   📁 the teacher's own Drive folders / links stay on this device (st.links). */
var GPPapers = (function () {
  'use strict';
  var SRC = { eth: 'e-தக்சலாவ · கல்வி அமைச்சு', tg: 'tamilguru.lk', lk: 'lkedu.lk', ak: 'NIE · e-akaram.edu.lk', pp: 'pastpapers.wiki' };
  var KIND = { q: '📄', m: '✅', b: '📄✅', w: '📝' }, KT = { q: 'வினாத்தாள்', m: 'புள்ளித்திட்டம் / விடை', b: 'வினா + விடை', w: 'செயற்பத்திரம்' };
  var SUBJ = [['தமிழ்', 'Tamil'], ['கணிதம்', 'Maths'], ['விஞ்ஞானம்', 'Science'], ['ஆங்கிலம்', 'English'], ['வரலாறு', 'History'], ['புவியியல்', 'Geography'], ['குடியியற் கல்வி', 'Civic Education'], ['சைவநெறி', 'Saivaneri'], ['இஸ்லாம்', 'Islam'],
    ['கத்தோலிக்கம்', 'Catholicism'], ['கிறிஸ்தவம்', 'Christianity'], ['தகவல் தொடர்பாடல் தொழினுட்பம்', 'ICT'], ['சுகாதாரம்', 'Health'], ['சிங்களம்', 'Sinhala Second Language'], ['சித்திரம்', 'Art'], ['மனைப் பொருளியல்', 'Home Economics'],
    ['வணிகக் கல்வி', 'Business Studies'], ['செயன்முறைத் தொழினுட்பம்', 'PTS'], ['விவசாயம்', 'Agriculture'], ['சுற்றாடல்', 'Environment'], ['சங்கீதம்', 'Music'], ['நடனம்', 'Dance'], ['நாடகமும் அரங்கியலும்', 'Drama'], ['தமிழ் இலக்கிய நயம்', 'Tamil Literature']];
  var SUBA = [['இணைந்த கணிதம்', 'Combined Maths'], ['பௌதிகவியல்', 'Physics'], ['இரசாயனவியல்', 'Chemistry'], ['உயிரியல்', 'Biology'], ['கணக்கீடு', 'Accounting'], ['வணிகக் கல்வி', 'Business Studies'], ['பொருளியல்', 'Economics'], ['தகவல் தொடர்பாடல் தொழினுட்பம்', 'ICT'],
    ['தமிழ்', 'Tamil'], ['புவியியல்', 'Geography'], ['அரசியல் விஞ்ஞானம்', 'Political Science'], ['வரலாறு', 'History'], ['இஸ்லாமிய நாகரிகம்', 'Islamic Civilization'], ['இந்து நாகரிகம்', 'Hindu Civilization'], ['தொழினுட்பத்துக்கான விஞ்ஞானம்', 'SFT'], ['பொறியியல் தொழினுட்பம்', 'ET'], ['உயிர்முறைமைகள் தொழினுட்பம்', 'BST']];
  /* categories set by tools/papers_watch.py → category(); older entries fall back to k */
  var CAT = { paper: ['📄', 'வினாத்தாள்'], mark: ['✅', 'விடை'], work: ['📝', 'செயலட்டை'], note: ['📒', 'குறிப்பு'], book: ['📗', 'பாடநூல்'], guide: ['📘', 'ஆசிரியர் வழிகாட்டி'], syl: ['📋', 'பாடத்திட்டம்'] };
  function cat(x) { return CAT[x.c] ? x.c : { w: 'work', m: 'mark' }[x.k] || 'paper'; }
  function fresh(x) { return x.d && Date.now() - new Date(x.d).getTime() < 14 * 864e5; }
  var ui = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* «தமிழ் மொழியும் இலக்கியமும்» and «தமிழ்» are one subject here */
  function norm(s) {
    s = String(s || '').replace(/\s+/g, ' ').trim();
    if (/^தமிழ்(?! இலக்கிய நய)/.test(s)) return 'தமிழ்'; if (/^கத்தோலி/.test(s)) return 'கத்தோலிக்கம்'; if (/^ஆங்கில/.test(s)) return 'ஆங்கிலம்'; if (/^உயிர்\s?முறைமை/.test(s)) return 'உயிர்முறைமைகள் தொழினுட்பம்';
    if (/^தகவல்/.test(s)) return 'தகவல் தொடர்பாடல் தொழினுட்பம்'; if (/^சுகாதார/.test(s)) return 'சுகாதாரமும் உடற்கல்வியும்';
    if (/^குடியிய/.test(s)) return 'குடியியற் கல்வி'; if (/^சிங்கள/.test(s)) return 'சிங்களம்'; if (/^வணிக(மும்|க் கல்வி)/.test(s)) return 'வணிகக் கல்வி'; if (/^விவசாய(மும்|ம்$)/.test(s)) return 'விவசாயம்'; if (/^சுற்றாடல்/.test(s)) return 'சுற்றாடல்'; if (/^செயன்முறை/.test(s)) return 'செயன்முறைத் தொழினுட்பம்'; return s;
  }
  function guess(st) {   // open on what this teacher teaches
    var c = (st.classes || [])[0], g = c ? parseInt(c.grade, 10) : st.p1 && st.p1.cls ? +(st.p1.grade || 1) : 10;
    if (isNaN(g)) g = 10;
    return { tab: g >= 12 ? 'al' : g >= 10 ? 'ol' : 'tt', g: g, s: c ? norm(c.subject) : '', k: '' };
  }
  function safe(u) { return /^https?:\/\//i.test(u) ? u : ''; }
  function view(env, a, b) {
    var st = env.st; if (!ui) ui = guess(st);
    if (a === 'new') ui.tab = 'new'; else if (+a) { ui = { tab: 'tt', g: +a, s: norm(decodeURIComponent(b || '')), k: '' }; } else if (ui.tab === 'new') ui = guess(st);
    env.app.innerHTML = env.bar('📚 வினாத்தாள் & வளங்கள்') + '<div class="settings papers" id="pp"><p class="muted">ஏற்றுகிறது…</p></div>'; env.wireBar();
    env.getJSON('data/papers.json').catch(function () { return { items: [], off: 1 }; }).then(function (j) {
      if (!document.getElementById('pp')) return;
      j.items.forEach(function (x) { x.sn = norm(x.s); });
      draw(env, j);
    });
  }
  function chips(list, cur, attr) { return '<div class="chips">' + list.map(function (x) { return '<button class="chip' + (x[0] === cur ? ' on' : '') + '" data-' + attr + '="' + esc(x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>'; }
  /* once a subject is chosen the long list folds to one line, so the papers are on the screen */
  function subj(names, cur) { return cur ? '<div class="chips psub"><button class="chip on" data-s="' + esc(cur) + '">' + esc(cur) + '</button><button class="chip" data-s="' + esc(cur) + '">↺ வேறு பாடம்</button></div>' : '<p class="small muted">பாடத்தைத் தொடவும்</p>' + chips(names, '', 's'); }
  function draw(env, j) {
    var el = document.getElementById('pp'), st = env.st, h = '';
    h += '<div class="ptabs">' + [['ol', 'சா.தரம்', 'O/L'], ['al', 'உயர்தரம்', 'A/L'], ['tt', 'தரம் 1–13', 'தாள் · நூல்'], ['my', '📁 என்', 'Drive']].map(function (t) { return '<button data-tab="' + t[0] + '"' + (ui.tab === t[0] ? ' class="on"' : '') + '><b>' + t[1] + '</b><small>' + t[2] + '</small></button>'; }).join('') + '</div>';
    var N = j.items.filter(fresh); if (N.length && ui.tab !== 'new') h += '<button class="chip" data-tab="new" style="margin-bottom:.6rem">🆕 புதிதாகச் சேர்ந்தவை: ' + N.length + '</button>';
    h += ui.tab === 'new' ? news(N) : ui.tab === 'tt' ? term(j) : ui.tab === 'my' ? mine(st) : papers(j);
    el.innerHTML = h;
    el.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; var d = b.dataset;
      if (d.tab) { ui.tab = d.tab; ui.k = ''; } else if (d.s != null) { ui.s = norm(ui.s) === norm(d.s) ? '' : d.s; ui.k = ''; } else if (d.k != null) ui.k = d.k; else if (d.g) { ui.g = +d.g; }
      else if (d.del) { if (!confirm('இந்த இணைப்பை நீக்கவா?')) return; st.links.splice(+d.del, 1); GPTerm.save(st); }
      else if (d.add) { return addLink(env, j); } else return;
      draw(env, j);
    };
  }
  function papers(j) {
    var all = j.items.filter(function (x) { return x.l === ui.tab; }), subs = {};
    if (!all.length) return '<p class="muted">' + (j.off ? 'இணையம் இல்லை – இணைந்ததும் மீண்டும் திறக்கவும்.' : 'இன்னும் இல்லை.') + '</p>';
    all.forEach(function (x) { subs[x.sn] = (subs[x.sn] || 0) + 1; });
    var names = Object.keys(subs); ui.s = norm(ui.s); if (!subs[ui.s]) ui.s = '';
    var h = subj(names.map(function (n) { return [n, n]; }), ui.s);
    if (ui.s) {
      var L = all.filter(function (x) { return x.sn === ui.s; });
      h += kinds(L); L = pick(L).sort(function (a, b) { return (b.d || '').localeCompare(a.d || '') || (a.y ? b.y ? b.y - a.y : 1 : b.y ? -1 : 0); });
      h += '<div class="plist">' + L.map(row).join('') + '</div>';
    }
    return h + '<p class="tgh">🏛 உத்தியோகபூர்வம்</p><div class="plist"><a class="prow" target="_blank" rel="noopener" href="https://doenets.lk/pastpapers"><i>🏛</i><span><b>பரீட்சைத் திணைக்களம் – கடந்தகால வினாத்தாள்கள்</b><small>doenets.lk</small></span><em>↗</em></a>' +
      '<a class="prow" target="_blank" rel="noopener" href="https://doenets.lk/examcalendar"><i>📅</i><span><b>பரீட்சை நாட்காட்டி</b><small>doenets.lk</small></span><em>↗</em></a></div>' + note();
  }
  function kinds(L) {
    var n = {}; L.forEach(function (x) { var c = cat(x); n[c] = (n[c] || 0) + 1; }); var K = Object.keys(CAT).filter(function (c) { return n[c]; });
    if (!n[ui.k]) ui.k = ''; return K.length < 2 ? '' : '<div class="pkk">' + chips([['', 'எல்லாம் ' + L.length]].concat(K.map(function (c) { return [c, CAT[c][0] + ' ' + CAT[c][1] + ' ' + n[c]]; })), ui.k, 'k') + '</div>';
  }
  function pick(L) { return L.filter(function (x) { return !ui.k || cat(x) === ui.k; }); }
  function news(N) {
    if (!N.length) return '<p class="muted">கடந்த 14 நாட்களில் புதியவை இல்லை.</p>';
    return '<p class="tgh">🆕 கடந்த 14 நாட்களில் சேர்ந்தவை</p>' + kinds(N) + '<div class="plist">' + pick(N).sort(function (a, b) { return b.d.localeCompare(a.d) || (a.g || 0) - (b.g || 0); }).slice(0, 80).map(row).join('') + '</div>' + note();
  }
  function row(x) {
    var isNew = fresh(x), c = CAT[cat(x)];
    return '<a class="prow" target="_blank" rel="noopener" href="' + esc(safe(x.u)) + '"><i>' + (x.k === 'b' ? KIND.b : c[0]) + '</i><span><b>' + (isNew ? '🆕 ' : '') + esc(x.t) + '</b><small>' + (x.k === 'b' ? KT.b : c[1]) + ' · ' + (x.l !== 'tt' ? esc(x.s) + ' · ' : '') + (SRC[x.o] || '') + '</small></span><em>↗</em></a>';
  }
  function term(j) {
    var g = [], i; for (i = 1; i <= 13; i++) g.push([String(i), String(i)]);
    var S = (ui.g >= 12 ? SUBA : SUBJ).slice(), seen = {}; S.forEach(function (x) { seen[norm(x[0])] = 1; });
    j.items.forEach(function (x) { if (x.l === 'tt' && +x.g === ui.g && !seen[x.sn] && !/^(ஏனையவை|எல்லாப்)/.test(x.sn)) { seen[x.sn] = 1; S.push([x.sn, x.sn]); } });   // a subject only this grade has (grade 6 modules …)
    if (ui.s && !seen[norm(ui.s)]) S.push([ui.s, ui.s]);
    var cur = S.filter(function (x) { return norm(x[0]) === norm(ui.s); })[0];
    var h = '<p class="small muted">தரம்</p>' + chips(g, String(ui.g), 'g') + '<div style="height:.7rem"></div>' + subj(S.map(function (x) { return [x[0], x[0]]; }), cur ? cur[0] : '');
    if (cur) {
      var gg = (ui.g < 10 ? '0' : '') + ui.g, q = 'Grade ' + gg + ' ' + cur[1] + ' Term Test Paper Tamil Medium', e = encodeURIComponent;
      var L = j.items.filter(function (x) { return x.l === 'tt' && (+x.g === ui.g || x.g === 12 && ui.g === 13) && (x.sn === norm(cur[0]) || x.s === 'எல்லாப் பாடங்களும்'); }).sort(function (a, b) { return (b.d || '').localeCompare(a.d || '') || b.y - a.y; });
      var vz = window.GPViz ? GPViz.match(cur[0], ui.g, '') : []; if (vz.length) h += '<p class="tgh">🎮 ஊடாடும் காட்சிகள்</p><div class="chips">' + vz.map(function (x) { return '<a class="chip" href="#/viz/' + x.id + '">' + x.i + ' ' + esc(x.t) + '</a>'; }).join('') + '</div>';
      if (L.length) h += '<p class="tgh">📚 தரம் ' + ui.g + ' · ' + esc(cur[0]) + '</p>' + kinds(L) + '<div class="plist">' + pick(L).map(row).join('') + '</div>';
      h += '<p class="tgh">🔎 தரம் ' + ui.g + ' · ' + esc(cur[0]) + ' – தவணைப் பரீட்சைத் தாள்கள்</p><div class="plist">' +
        [['https://www.lkedu.lk/grade/' + (ui.g > 11 ? 'al' : ui.g === 11 ? 'ol' : 'grade-' + ui.g), 'lkedu.lk – தரம் ' + ui.g + ' பக்கம்', 'தமிழ்மொழி மூலம் மட்டும் · தாள்கள், குறிப்புகள், செயலட்டைகள்'],
          ['https://pastpapers.wiki/?s=' + e(q), 'pastpapers.wiki இல் தேடு', 'மாகாண, வலய, பாடசாலைத் தாள்கள்'], ['https://e-kalvi.com/?s=' + e(q), 'e-kalvi.com இல் தேடு', 'தமிழ்மொழி மூலத் தாள்கள்'],
          ['https://www.google.com/search?q=' + e('தரம் ' + ui.g + ' ' + cur[0] + ' தவணைப் பரீட்சை வினாத்தாள் pdf'), 'Google இல் தேடு', 'தமிழில்; Drive கோப்புகளும் வரும்']].map(function (x) {
          return '<a class="prow" target="_blank" rel="noopener" href="' + esc(x[0]) + '"><i>🔎</i><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span><em>↗</em></a>'; }).join('') + '</div>';
    }
    h += '<p class="tgh">🗂 மேலும் தளங்கள்</p><div class="plist">' + [['https://govdoc.lk/areas/northern-province', 'வட மாகாணத் தவணைத் தாள்கள்', 'govdoc.lk'], ['https://wiki.edustutor.com/provider/provincial-department-of-education/', 'மாகாணக் கல்வித் திணைக்களத் தாள்கள்', 'wiki.edustutor.com']].map(function (x) {
      return '<a class="prow" target="_blank" rel="noopener" href="' + x[0] + '"><i>🗂</i><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span><em>↗</em></a>'; }).join('') + '</div>';
    return h + note();
  }
  function mine(st) {
    var L = st.links || [];
    return '<p class="small">உங்களிடமுள்ள Google Drive, OneDrive, Telegram அல்லது இணையதள இணைப்புகளை இங்கே சேமியுங்கள். இவை <b>உங்கள் தொலைபேசியில் மட்டும்</b> இருக்கும்.</p>' +
      '<div class="plist">' + L.map(function (x, i) { return '<div class="prow"><i>📁</i><a target="_blank" rel="noopener" href="' + esc(safe(x.u)) + '"><b>' + esc(x.t) + '</b><small>' + esc(x.u.replace(/^https?:\/\//, '').slice(0, 40)) + '…</small></a><button class="pdel" data-del="' + i + '" aria-label="நீக்கு">🗑</button></div>'; }).join('') + '</div>' +
      '<label class="fl">பெயர்<input id="plT" placeholder="உ-ம்: தரம் 10 விஞ்ஞானம் தாள்கள்"></label><label class="fl">இணைப்பு (link)<input id="plU" inputmode="url" placeholder="https://drive.google.com/…"></label><button class="bigbtn gem" data-add="1">➕ சேமி</button>';
  }
  function addLink(env, j) {
    var t = document.getElementById('plT').value.trim(), u = document.getElementById('plU').value.trim();
    if (u && !/^https?:/i.test(u) && /^[\w-]+(\.[\w-]+)+(\/|$)/.test(u)) u = 'https://' + u;
    if (!safe(u)) return env.toast('சரியான இணைப்பை ஒட்டவும் (https://…)');
    env.st.links = env.st.links || []; env.st.links.push({ t: t || 'என் இணைப்பு', u: u }); GPTerm.save(env.st); env.toast('✓ சேமிக்கப்பட்டது'); draw(env, j);
  }
  function note() { return '<p class="small muted pnote">GuruPlan இணைப்புகளை மட்டும் தருகிறது. தாள்களின் உரிமை அவற்றை வெளியிட்டவர்களுடையது.</p>'; }
  return { view: view };
})();
