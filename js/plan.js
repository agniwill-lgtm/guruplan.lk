/* GuruPlan – «ஆசிரியர் தெரிவு»: grade → subject → competency level → period(s) → approach → methods → Gemini prompt + Copy.
   The METHODS / TECHNIQUES / APPROACHES lists here are the same lists as in the Gemini Skill (SKILL.md §6) – keep both in step. */
var GPPlan = (function () {
  'use strict';
  var esc = function (s) { return GPRender.esc(s); }, pad = function (n) { return GPRender.pad(n); };
  var KEY = 'gp.pick';
  var GEMINI = 'https://gemini.google.com/app';
  var SKILL = '/guruplan-lesson-planner';
  // sources that are inside the Skill today (others: Skill writes «notes» – the teacher may attach the TG pages)
  var SKILL_SRC = [{ grade: '08', subject: 'விஞ்ஞானம்' }];

  var APPROACHES = [
    { k: 'student', t: 'மாணவர் மையம்', d: 'பெரும்பாலான நேரம் மாணவர் செயற்பாடு; ஆசிரியர் வழிப்படுத்துநர்' },
    { k: 'teacher', t: 'ஆசிரியர் மையம்', d: 'ஆசிரியர் விளக்கம் / செய்துகாட்டல்; வினாக்கள் மூலம் மாணவர் பங்கேற்பு' },
    { k: 'mixed', t: 'கலப்பு', d: 'ஆசிரியர் அறிமுகம் → மாணவர் செயற்பாடு → ஆசிரியர் தொகுப்பு' }
  ];
  var METHODS = ['குழுச் செயற்பாடு', 'செயற்பாட்டு முறை', 'செய்துகாட்டல்', 'கண்டறிதல் முறை', 'கலந்துரையாடல்', 'பரிசோதனை முறை', 'வினாக்கட்டல்',
    'நடிப்பு / பாத்திரமேற்றல்', 'கள ஆய்வு', 'செயற்றிட்ட முறை', 'பிரசினம் தீர்த்தல்', '5E மாதிரி', 'விரிவுரை கலந்த கலந்துரையாடல்', 'கதை கூறல்', 'விளையாட்டு முறை'];
  var TECHS = ['மூளைச்சலவை', 'இணைந்து கற்றல்', 'சிந்தி–இணை–பகிர்', 'நிலையச் சுழற்சி', 'எண்ணக்கரு வரைபடம்', 'சக மதிப்பீடு', 'வெளியேறும் அட்டை'];
  var GRADES = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13'];

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) { return {}; } }
  function save(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { } }
  function guessTerm(st) {
    var now = new Date();
    for (var i = 0; i < 3; i++) { var t = st.terms[i] || {}, a = GPTerm.parse(t.start), b = GPTerm.parse(t.end); if (a && b && now >= a && now <= b) return i; }
    var m = now.getMonth(); return m < 4 ? 0 : m < 8 ? 1 : 2;
  }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

  /* env = {app, st, lib, getJSON, SUBJECTS, bar, wireBar, toast} */
  function view(env) {
    var st = env.st, p = Object.assign({ grade: '08', subject: 'விஞ்ஞானம்', cls: -1, lvl: '', lvl_t: '', unit: '', total: 0, periods: [1], pmin: 'auto',
      term: guessTerm(st), date: '', approach: 'student', meth: ['குழுச் செயற்பாடு', 'கலந்துரையாடல்', 'வினாக்கட்டல்'], tech: ['மூளைச்சலவை'], note: '', mode: 'skill' }, load());
    // older picks kept «வினாக்கட்டல்» in techniques – it now lives in METHODS
    p.tech = (p.tech || []).filter(function (x) { return TECHS.indexOf(x) >= 0; });
    var scheme = null, rules = '';
    fetch('data/prompt/rules-full.txt', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { rules = t; refreshOut(); }).catch(function () { });

    function schemeEntry() { return (env.lib.schemes || []).filter(function (s) { return +s.grade === +p.grade && s.subject === p.subject; })[0]; }
    function myClass() { return p.cls >= 0 ? (st.classes || [])[p.cls] : null; }
    function pmin() { var c = myClass(); return p.pmin !== 'auto' ? +p.pmin : (c ? GPTerm.classPmin(c, st.year) : GPTerm.autoMin(p.grade, st.year)); }
    function level() { return scheme ? (scheme.levels || []).filter(function (l) { return String(l.lvl) === String(p.lvl); })[0] : null; }
    function total() { var l = level(); return l ? +l.periods || 0 : +p.total || 0; }
    function compOf(l) { if (!l || !scheme) return null; var c = l.comp_t ? l : (scheme.levels || []).filter(function (x) { return x.comp === l.comp && x.comp_t; })[0]; return c ? { comp: c.comp, comp_t: c.comp_t } : null; }
    function dates() { // [{n, date, day}] from settings when a class is chosen and the scheme is known
      var c = myClass(); if (!c || !scheme || !p.lvl) return [];
      return p.periods.map(function (n) { var s = GPTerm.lessonSlot(st, c, scheme, +p.term, p.lvl, n); return s && s.date ? { n: n, date: s.date, day: s.day } : null; }).filter(Boolean);
    }
    function chip(group, val, label, on, extra) { return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-g="' + group + '" data-v="' + esc(val) + '"' + (extra || '') + '>' + label + '</button>'; }
    function sec(no, title, body, sub) { return '<section class="pk"><h3><span class="pkno">' + no + '</span>' + title + (sub ? ' <small>' + sub + '</small>' : '') + '</h3>' + body + '</section>'; }

    function prompt() {
      var l = level(), cp = compOf(l), pm = pmin(), tot = total(), per = p.periods.slice().sort(function (a, b) { return a - b; });
      var ap = APPROACHES.filter(function (a) { return a.k === p.approach; })[0] || APPROACHES[0], ds = dates();
      var full = p.mode === 'full';
      var lines = [full ? 'நீங்கள் «GuruPlan Lesson Planner». கீழுள்ள GuruPlan விதிகளையும் FORMAT ஐயும் முழுமையாகப் பின்பற்றுக.' : SKILL, '',
        'பின்வரும் விபரங்களுக்கு GuruPlan JSON பாடக்குறிப்பையும் (NIE 01–17) பயிற்சித் தாளையும் தயாரிக்கவும்.', '',
        '• தரம்: ' + p.grade, '• பாடம்: ' + p.subject, '• மொழிமூலம்: தமிழ்',
        '• ஆண்டு / தவணை: ' + st.year + ' · ' + GPTerm.TERM_NAMES[+p.term]];
      if (cp) lines.push('• தேர்ச்சி: ' + cp.comp + ' – ' + cp.comp_t);
      lines.push('• தேர்ச்சி மட்டம்: ' + (p.lvl || '(ஆசிரியர் வழிகாட்டியிலிருந்து பொருத்தமானதைத் தெரிக)') + ((l && l.lvl_t) || p.lvl_t ? ' – ' + ((l && l.lvl_t) || p.lvl_t) : ''));
      if ((l && l.unit) || p.unit) lines.push('• அலகு / பாடப்பரப்பு: ' + ((l && l.unit) || p.unit));
      lines.push('• பாடவேளை(கள்): ' + per.join(', ') + (tot ? ' (மொத்தம் ' + tot + ' பாடவேளைகளில்)' : '') +
        ' → "lessons" இல் ' + per.length + ' பொருள்' + (per.length > 1 ? 'கள், "n" = ' + per.join(', ') + '; உள்ளடக்கம் பாடவேளைக்குப் பாடவேளை தொடர வேண்டும் (மீளாமல்)' : ', "n" = ' + per[0]));
      lines.push('• பாடவேளை நேரம்: ' + pm + ' நிமிடம் → meta.period_min = ' + pm + ' (படிகள் ' + (pm === 50 ? 42 : 35) + ' + மதிப்பீடு ' + (pm === 50 ? 8 : 5) + ')');
      if (ds.length) lines.push('• திகதி: ' + ds.map(function (d) { return 'பா.வே. ' + d.n + ' – ' + d.date + ' (' + d.day + ')'; }).join('; '));
      else if (p.date) { var d = GPTerm.parse(p.date); if (d) lines.push('• திகதி: ' + GPTerm.lk(d) + ' (' + GPTerm.DAYS[d.getDay()] + ')' + (per.length > 1 ? ' – அடுத்த பாடவேளைகளுக்கு அடுத்தடுத்த பாடசாலை நாட்கள்' : '')); }
      if (p.alt) lines.push('• மாற்றுப் பதிப்பு: தற்போதைய பாடக்குறிப்பு «' + p.alt.topic + '»' + (p.alt.meth ? ' (' + p.alt.meth + ')' : '') + ' – இதே பாடப்பரப்பையும் தேர்ச்சி மட்டத்தையும் வைத்து, கீழே தெரிந்த அணுகுமுறை / முறைகளில் புதிதாக எழுதுக; முந்திய பதிப்பின் செயற்பாடுகளையும் வினாக்களையும் மீண்டும் பயன்படுத்த வேண்டாம்.');
      lines.push('• அணுகுமுறை: ' + ap.t + ' – ' + ap.d);
      if (p.meth.length) lines.push('• முறைகள்: ' + p.meth.join(', '));
      if (p.tech.length) lines.push('• நுட்பங்கள்: ' + p.tech.join(', '));
      if (p.note.trim()) lines.push('• ஆசிரியர் குறிப்பு: ' + p.note.trim().replace(/\s*\n\s*/g, ' '));
      lines.push('', (full ? 'கீழுள்ள GuruPlan விதிகளையும் FORMAT ஐயும்' : 'Skill இன் SKILL.md, GuruPlan_Lesson_Format.txt விதிகளை') + ' முழுமையாகப் பின்பற்றுக. தெரிந்த அணுகுமுறைக்கேற்ப படிகளின் நேரத்தைப் பகிர்ந்து, தெரிந்த முறைகளையும் நுட்பங்களையும் "meth" இலும் ஒவ்வொரு படியின் "meth" இலும் பயன்படுத்துக. ஒரு வரி தமிழ், பின் ஒரே ```json block மட்டும்.');
      var tg = l && l.tg;
      if (tg) {
        lines.push('', '--- ஆசிரியர் வழிகாட்டிப் பகுதி (' + tg.pages + ') – இதையே மூலமாகக் கொள்க ---');
        if (full) {
          if ((tg.lo || []).length) lines.push('கற்றல் பேறுகள் (முழு மட்டத்துக்கு; இப் பாடவேளை(களு)க்குப் பொருத்தமானவற்றைத் தெரிக):', tg.lo.map(function (x) { return '- ' + x; }).join('\n'));
          if ((tg.guide || []).length) lines.push('பாடத்திட்டமிடலுக்கான அறிவுறுத்தல்கள்:', tg.guide.map(function (x) { return '- ' + x; }).join('\n'));
          if (tg.concepts) lines.push('முக்கிய எண்ணக்கருக்கள்: ' + tg.concepts);
          if (tg.inputs) lines.push('தரவிருத்தி உள்ளீடுகள்: ' + tg.inputs);
          if ((tg.assess || []).length) lines.push('கணிப்பீடும் மதிப்பீடும்:', tg.assess.map(function (x) { return '- ' + x; }).join('\n'));
          lines.push('மொத்தம் ' + tot + ' பாடவேளைகளுக்குரிய இவ்வுள்ளடக்கத்தை வரிசையாகப் பகிர்ந்து, கேட்கப்பட்ட பாடவேளை(களு)க்குரிய பகுதியை மட்டும் எழுதுக.');
        } else lines.push('(Skill இலுள்ள TG இல் இப் பக்கங்களைப் பார்க்க.)');
      }
      if (full) lines.push('', rules || '(விதிகள் ஏற்றப்படவில்லை – இணைய இணைப்பைச் சரிபார்த்து மீண்டும் திறக்க)');
      return lines.join('\n');
    }

    function draw() {
      save(p);
      var se = schemeEntry(), c = myClass(), pm = pmin(), auto = c ? GPTerm.classPmin(c, st.year) : GPTerm.autoMin(p.grade, st.year), tot = total();
      var inSkill = SKILL_SRC.some(function (s) { return +s.grade === +p.grade && s.subject === p.subject; });
      var h = '';
      if (p.alt) h += '<section class="pk altban"><h3><span class="pkno">🔄</span>முறையை மாற்று <small>«' + esc(p.alt.topic) + '»</small></h3>' +
        (p.alt.meth ? '<p class="small">தற்போதைய முறைகள்: ' + esc(p.alt.meth) + '</p>' : '') +
        '<p class="small"><b>5 அணுகுமுறை</b>, <b>6 கற்பித்தல் முறைகள்</b> இல் புதியவற்றைத் தெரிந்து, கீழே <b>📋 Copy</b> அழுத்துக. மற்ற விபரங்கள் ஏற்கனவே நிரப்பப்பட்டுள்ளன.</p>' +
        '<button type="button" class="chip" data-g="alt" data-v="">✕ சாதாரண முறைக்கு</button></section>';
      // my classes (quick pick)
      if ((st.classes || []).length) h += sec('★', 'என் வகுப்புகள்', '<div class="chips">' + st.classes.map(function (k, i) { return chip('cls', i, esc(GPTerm.className(k)), p.cls === i); }).join('') + '</div>', 'தெரிந்தால் நேரமும் திகதியும் தானாக');
      h += sec(1, 'தரம்', '<div class="chips">' + GRADES.map(function (g) { return chip('grade', g, g, p.grade === g); }).join('') + '</div>');
      h += sec(2, 'பாடம்', GPSubjects.forGrade(p.grade, st.year).map(function (x) { return '<p class="small muted" style="margin:.5rem 0 .3rem">' + esc(x.h) + '</p><div class="chips">' + x.items.map(function (s) { return chip('subject', s, esc(s), p.subject === s); }).join('') + '</div>'; }).join('') +
        (inSkill ? '' : '<p class="pk-warn">இந்தப் பாடத்தின் ஆசிரியர் வழிகாட்டி இன்னும் Skill இல் இல்லை – Gemini «notes» இல் குறிப்பிடும். தேவையெனின் TG பக்கங்களை Gemini chat இல் இணைக்கவும்.</p>'));
      // competency level
      var lvBody;
      if (scheme) {
        lvBody = '<div class="lvls">' + (scheme.levels || []).map(function (l) {
          return '<button type="button" class="lv' + (String(l.lvl) === String(p.lvl) ? ' on' : '') + '" data-g="lvl" data-v="' + esc(l.lvl) + '"><b>' + esc(l.lvl) + '</b><span>' + esc(l.lvl_t || '') + '</span><small>' + esc(l.unit || '') + (l.unit ? ' · ' : '') + (+l.periods || '?') + ' பா.வே.</small></button>';
        }).join('') + '</div>' + (scheme.meta && scheme.meta.status ? '<p class="small muted">' + esc(scheme.meta.status) + '</p>' : '');
      } else {
        lvBody = '<div class="row"><label>மட்ட இலக்கம்<input id="pLvl" value="' + esc(p.lvl) + '" placeholder="3.5" size="5"></label>' +
          '<label class="grow">தேர்ச்சி மட்டம் / பாடப்பரப்பு<input id="pLvlT" value="' + esc(p.lvl_t) + '" placeholder="ஆசிரியர் வழிகாட்டியிலுள்ளவாறு"></label>' +
          '<label>மொத்தப் பாடவேளை<input id="pTot" type="number" min="1" max="40" value="' + (+p.total || '') + '"></label></div>' +
          '<p class="small muted">' + (se ? 'பாடத்திட்டப் பொதி ஏற்றப்படுகிறது…' : 'இந்தப் பாடத்துக்கு பாடத்திட்டப் பொதி இன்னும் இல்லை – மட்டத்தைக் கையால் இடுக (வெறுமையாக விட்டால் Gemini தெரியும்).') + '</p>';
      }
      h += sec(3, 'தேர்ச்சி மட்டம்', lvBody);
      // periods
      var n = Math.max(tot, 1), perChips = '';
      for (var i = 1; i <= Math.max(n, 1); i++) perChips += chip('per', i, i, p.periods.indexOf(i) >= 0);
      if (!tot) perChips = [1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return chip('per', i, i, p.periods.indexOf(i) >= 0); }).join('');
      h += sec(4, 'பாடவேளை', '<div class="chips">' + perChips + '</div>' +
        '<div class="row"><span class="small">நேரம்:</span>' + chip('pmin', 'auto', 'தானாக (' + auto + ')', p.pmin === 'auto') + chip('pmin', '40', '40 நிமி', p.pmin === '40') + chip('pmin', '50', '50 நிமி', p.pmin === '50') + '</div>' +
        '<div class="row"><span class="small">தவணை:</span>' + [0, 1, 2].map(function (t) { return chip('term', t, GPTerm.TERM_NAMES[t], +p.term === t); }).join('') + '</div>' +
        datesBox(), (tot ? 'மொத்தம் ' + tot + ' · ' : '') + pm + ' நிமிடம் · பல தெரியலாம்');
      h += sec(5, 'அணுகுமுறை', '<div class="chips">' + APPROACHES.map(function (a) { return chip('ap', a.k, '<b>' + a.t + '</b><small>' + a.d + '</small>', p.approach === a.k, ' style="flex-direction:column;align-items:flex-start"'); }).join('') + '</div>');
      h += sec(6, 'கற்பித்தல் முறைகள்', '<div class="chips">' + METHODS.map(function (m) { return chip('meth', m, esc(m), p.meth.indexOf(m) >= 0); }).join('') + '</div>' +
        '<p class="small muted" style="margin:.6rem 0 .3rem">நுட்பங்கள்</p><div class="chips">' + TECHS.map(function (m) { return chip('tech', m, esc(m), p.tech.indexOf(m) >= 0); }).join('') + '</div>', 'பல தெரியலாம்');
      h += sec(7, 'மேலதிகக் குறிப்பு', '<textarea id="pNote" rows="2" placeholder="எ.கா. 35 மாணவர்; கற்றலில் இடர்ப்பாடுடைய 4 பேர்; ஆய்வுகூடம் இல்லை">' + esc(p.note) + '</textarea>' +
        '<p class="privacy">🔒 மாணவர் பெயர், தொலைபேசி எண் போன்ற தனிப்பட்ட தகவல்களை இங்கே இட வேண்டாம் – இவை AI க்கு அனுப்பப்படும்.</p>', 'விருப்பம்');
      h += sec(8, 'எந்த AI?', '<div class="chips">' + chip('mode', 'skill', '<b>என்னிடம் GuruPlan Skill உண்டு</b><small>சிறிய prompt · Gemini</small>', p.mode !== 'full', ' style="flex-direction:column;align-items:flex-start"') +
        chip('mode', 'full', '<b>Skill இல்லை / வேறு AI</b><small>முழு விதிகளுடன் · எந்த Gmail, Gemini, ChatGPT, Claude</small>', p.mode === 'full', ' style="flex-direction:column;align-items:flex-start"') + '</div>');
      h += '<section class="pk out"><h3><span class="pkno">✓</span>Gemini prompt</h3><textarea id="pOut" rows="12" readonly>' + esc(prompt()) + '</textarea>' +
        '<div class="pk-btns"><button class="bigbtn copy" id="pCopy">📋 Copy</button><a class="bigbtn gem" href="' + GEMINI + '" target="_blank" rel="noopener">✨ Gemini திற</a></div>' +
        '<ol class="pk-how"><li><b>Copy</b> அழுத்துக.</li><li>' + (p.mode === 'full' ? 'Gemini / ChatGPT / Claude இல் ஒட்டி அனுப்புக (விதிகள் prompt உடனேயே உள்ளன; முடிந்தால் TG பக்கங்களையும் இணைக்க).' : 'Gemini இல் ஒட்டி அனுப்புக (Skill <code>' + SKILL + '</code> தானாக இயங்கும்).') + '</li><li>பதிலிலுள்ள code பெட்டியின் <b>Copy</b> ஐ அழுத்தி, GuruPlan இல் <a href="#/paste"><b>📋 Gemini பதிலை ஒட்டு</b></a> இல் ஒட்டுக (அல்லது JSON கோப்பு கிடைத்தால் 📁 திற).</li></ol></section>';
      env.app.innerHTML = env.bar('புதிய பாடக்குறிப்பு – ஆசிரியர் தெரிவு', '<button class="ib" id="pReset" title="மீளமை">↺</button>') + '<div class="pick">' + h + '</div>';
      env.wireBar();
      wire();
    }
    function datesBox() {
      var ds = dates(), c = myClass();
      if (ds.length) return '<p class="pk-dates">📅 ' + ds.map(function (d) { return 'பா.வே. ' + d.n + ': <b>' + d.date + '</b> ' + d.day; }).join(' · ') + '</p>';
      return '<div class="row"><label>திகதி (விருப்பம்)<input type="date" id="pDate" value="' + esc(p.date) + '"></label>' +
        (c ? '<span class="small muted">தவணைத் திகதிகளும் நேரசூசியும் அமைப்புகளில் இருந்தால் திகதி தானாக வரும்.</span>' : '') + '</div>';
    }
    function refreshOut() { var o = document.getElementById('pOut'); if (o) o.value = prompt(); save(p); }
    function wire() {
      Array.prototype.forEach.call(env.app.querySelectorAll('[data-g]'), function (b) {
        b.onclick = function () {
          var g = b.dataset.g, v = b.dataset.v;
          if (g === 'alt' || g === 'grade' || g === 'subject' || g === 'lvl' || g === 'cls') { if (g === 'alt' || p.alt) { p.alt = null; if (g === 'alt') { var y0 = window.scrollY; draw(); window.scrollTo(0, y0); return; } } }
          if (g === 'cls') { var k = st.classes[+v]; if (p.cls === +v) p.cls = -1; else { p.cls = +v; if (k.grade !== p.grade || k.subject !== p.subject) { p.grade = k.grade; p.subject = k.subject; return reloadScheme(true); } } }
          else if (g === 'grade') { if (p.grade === v) return; p.grade = v; p.cls = -1; var fl = GPSubjects.flat(v, st.year); if (fl.indexOf(p.subject) < 0) p.subject = fl[0]; return reloadScheme(true); }
          else if (g === 'subject') { if (p.subject === v) return; p.subject = v; p.cls = -1; return reloadScheme(true); }
          else if (g === 'lvl') { p.lvl = v; p.periods = [1]; }
          else if (g === 'per') { var x = +v, at = p.periods.indexOf(x); if (at >= 0) { if (p.periods.length > 1) p.periods.splice(at, 1); } else p.periods.push(x); p.periods.sort(function (a, b) { return a - b; }); }
          else if (g === 'pmin') p.pmin = v;
          else if (g === 'term') p.term = +v;
          else if (g === 'ap') p.approach = v;
          else if (g === 'mode') p.mode = v;
          else if (g === 'meth' || g === 'tech') { var arr = p[g], j = arr.indexOf(v); if (j >= 0) arr.splice(j, 1); else arr.push(v); }
          var y = window.scrollY; draw(); window.scrollTo(0, y);
        };
      });
      var bind = function (id, k, num, redraw) { var el = document.getElementById(id); if (el) el[redraw ? 'onchange' : 'oninput'] = function () { p[k] = num ? (+el.value || 0) : el.value; if (redraw) { var y = window.scrollY; draw(); window.scrollTo(0, y); } else refreshOut(); }; };
      bind('pLvl', 'lvl'); bind('pLvlT', 'lvl_t'); bind('pTot', 'total', true, true); bind('pDate', 'date', false, true); bind('pNote', 'note');
      document.getElementById('pCopy').onclick = function () { copy(document.getElementById('pOut').value); };
      document.getElementById('pReset').onclick = function () { if (!confirm('தெரிவுகளை மீளமைக்கவா?')) return; try { localStorage.removeItem(KEY); } catch (e) { } view(env); };
    }
    function copy(txt) {
      var done = function () { env.toast('Copy ஆனது ✓ – இனி Gemini இல் ஒட்டுக'); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(done, fallback); else fallback();
      function fallback() { var o = document.getElementById('pOut'); o.removeAttribute('readonly'); o.select(); o.setSelectionRange(0, txt.length); try { document.execCommand('copy'); done(); } catch (e) { env.toast('நீண்டு அழுத்தி Copy செய்க'); } o.setAttribute('readonly', ''); }
    }
    function reloadScheme(resetLvl) {
      if (resetLvl) { p.lvl = ''; p.lvl_t = ''; p.total = 0; p.periods = [1]; }
      var se = schemeEntry(); scheme = null; draw();
      if (se) env.getJSON(se.file).then(function (j) { scheme = j; if (p.lvl && !level()) p.lvl = ''; var y = window.scrollY; draw(); window.scrollTo(0, y); }).catch(function () { });
    }
    reloadScheme(false);
  }
  return { view: view, METHODS: METHODS, TECHS: TECHS, APPROACHES: APPROACHES };
})();
