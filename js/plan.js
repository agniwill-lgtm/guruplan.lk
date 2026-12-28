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
  var ABILITY = [
    { k: 'mixed', t: 'கலப்புத் திறன்', d: 'வேறுபடுத்தப்பட்ட செயற்பாடுகள் – அடிப்படை / மேலதிகப் பணிகள்' },
    { k: 'avg', t: 'சராசரி', d: 'பாடநூல் மட்டத்தில், படிப்படியாக' },
    { k: 'high', t: 'உயர் அடைவு', d: 'சவாலான சிந்தனை வினாக்கள், ஆழமான பிரயோகம்' },
    { k: 'low', t: 'அடைவு குறைந்தோர் அதிகம்', d: 'சிறு படிகள், அதிக உதாரணங்கள், மீட்டல், எளிய மொழி, ஊக்கப்படுத்தல்' }
  ];
  var ANGLES = ['அன்றாட வாழ்க்கை / உள்ளூர்ச் சூழல் உதாரணம்', 'சிறு கதை அல்லது நிகழ்வு', 'விளையாட்டு / போட்டி', 'புதிர் அல்லது சவால் வினா', 'படம் / வரைபடம் / பொருள் காட்சி', 'சிறு செயன்முறை அல்லது பரிசோதனை', 'குழு விவாதம் / பாத்திரமேற்றல்'];
  var GRADES = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13'];

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) { return {}; } }
  function save(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { } }
  function guessTerm(st) {
    var now = new Date();
    for (var i = 0; i < 3; i++) { var t = st.terms[i] || {}, a = GPTerm.parse(t.start), b = GPTerm.parse(t.end); if (a && b && now >= a && now <= b) return i; }
    var m = now.getMonth(); return m < 4 ? 0 : m < 8 ? 1 : 2;
  }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

  function buildPrompt(p, st, l, cp, pm, tot, ds, rules, api, ex) {
    var per = p.periods.slice().sort(function (a, b) { return a - b; });
    var ap = APPROACHES.filter(function (a) { return a.k === p.approach; })[0] || APPROACHES[0];
    var full = true; // always the full rules: no Gemini Gem / Skill needed (teachers never set one up)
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
    lines.push('• கற்றல் பேறுகள்: 3 உம் கட்டாயமாக SMART – இப் பாடவேளைக்கு மட்டுமான குறிப்பான உள்ளடக்கம், அவதானிக்க / சோதிக்கக்கூடிய மாணவர் செயல் வினை (-வர்: எழுதுவர், கணிப்பர், விளக்குவர், இனங்காண்பர் …; «விளங்கிக்கொள்வர், அறிவர், உணர்வர்» வேண்டாம்), இயலுமான இடத்தில் நிபந்தனை / அளவுகோல்; ஒவ்வொன்றும் மதிப்பீட்டில் அல்லது பயிற்சித் தாளில் சோதிக்கப்பட வேண்டும்.');
    var ab = ABILITY.filter(function (a) { return a.k === p.ability; })[0];
    if (ab) lines.push('• வகுப்பின் திறன்: ' + ab.t + ' – ' + ab.d + ' (படிகள், "eval.diff", பயிற்சித் தாளில் பிரதிபலிக்க)');
    if (p.note.trim()) lines.push('• ஆசிரியரின் சொந்த வேண்டுகோள் (கட்டாயம் பின்பற்றுக): ' + p.note.trim().replace(/\s*\n\s*/g, ' '));
    if (api && p.ver > 1) lines.push('• பதிப்பு ' + p.ver + ': இதே பாடப்பரப்புக்கு முன்னர் உருவாக்கியவற்றிலிருந்து வேறுபட்டதாக – புதிய ஆரம்பச் செயற்பாடு (' + ANGLES[(p.ver * 3) % ANGLES.length] + '), புதிய உதாரணங்கள், புதிய பயிற்சி வினாக்கள்.');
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
        if (tg.raw) lines.push('ஆசிரியர் வழிகாட்டி உரை (அட்டவணை / செயற்பாட்டுப் பக்கங்கள்; இம் மட்டத்துக்குரியதை மட்டும் கொள்க):', tg.raw);
        lines.push('மொத்தம் ' + tot + ' பாடவேளைகளுக்குரிய இவ்வுள்ளடக்கத்தை வரிசையாகப் பகிர்ந்து, கேட்கப்பட்ட பாடவேளை(களு)க்குரிய பகுதியை மட்டும் எழுதுக.');
      } else lines.push('(Skill இலுள்ள TG இல் இப் பக்கங்களைப் பார்க்க.)');
    }
    if (ex) lines.push('', 'கீழுள்ள பகுதிகள் GuruPlan இலுள்ள NIE ஆசிரியர் வழிகாட்டி / பாடநூலிலிருந்து (தமிழ்) தானாகத் தெரியப்பட்டவை. பாடப்பரப்பு, சொற்கள், உதாரணங்கள், செயற்பாடுகள் இவற்றுக்கு இசைவாக இருக்க வேண்டும்; பொருந்தாத பகுதிகளைப் புறக்கணிக்க. "src" இல் பக்கங்களைக் குறிப்பிடுக.', ex);
    if (api) lines.push('', 'பதில்: ஒரே JSON object மட்டும் ({"meta":{...},"lessons":[' + per.length + ' பொருள்' + (per.length > 1 ? 'கள்' : '') + ']}) – வேறு உரை வேண்டாம். "date_s", "day" புலங்களை app நிரப்பும்.');
    if (full) lines.push('', rules || '(விதிகள் ஏற்றப்படவில்லை – இணைய இணைப்பைச் சரிபார்த்து மீண்டும் திறக்க)');
    return lines.join('\n');
  }

  /* env = {app, st, lib, getJSON, SUBJECTS, bar, wireBar, toast} */
  function view(env) {
    var st = env.st, p = Object.assign({ grade: '08', subject: 'விஞ்ஞானம்', cls: -1, lvl: '', lvl_t: '', unit: '', total: 0, periods: [1], pmin: 'auto',
      term: guessTerm(st), date: '', day: '', approach: 'student', meth: ['குழுச் செயற்பாடு', 'கலந்துரையாடல்', 'வினாக்கட்டல்'], tech: ['மூளைச்சலவை'], note: '', mode: 'skill', ability: 'mixed', ver: 0 }, load());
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
    /* 📅 date → level + period(s) from the teacher's timetable and term plan */
    function byDate() { var c = myClass(); return c && scheme && p.day ? GPTerm.atDate(st, c, scheme, p.day) : null; }
    function applyDate() {
      var r = byDate(); if (!r) return;
      if (r.ti >= 0) p.term = r.ti;
      var its = r.items.filter(function (x) { return x.l; });
      if (!its.length) return;
      var lv = its[0].l.lvl;
      p.lvl = String(lv);
      p.periods = its.filter(function (x) { return String(x.l.lvl) === String(lv); }).map(function (x) { return x.n; });
    }
    function isoOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function dayBox() {
      var c = myClass(); if (!c) return '';
      var t = new Date(), tm = new Date(); tm.setDate(t.getDate() + 1);
      var body = '<div class="row">' + chip('day', isoOf(t), 'இன்று', p.day === isoOf(t)) + chip('day', isoOf(tm), 'நாளை', p.day === isoOf(tm)) +
        '<label>அல்லது திகதி<input type="date" id="pDay" value="' + esc(p.day) + '"></label></div>';
      if (!scheme) body += '<p class="small muted">' + (schemeEntry() ? 'பாடத்திட்டம் ஏற்றப்படுகிறது…' : 'இப் பாடத்துக்குத் தேர்ச்சி மட்டப் பட்டியல் இன்னும் சேர்க்கப்படவில்லை – கீழே கையால் இடுக.') + '</p>';
      else if (p.day) {
        var r = byDate(), d = GPTerm.parse(p.day), hd = d ? GPTerm.lk(d) + ' ' + GPTerm.DAYS[d.getDay()] : '';
        if (!r.items.length) body += '<p class="pk-warn">📅 ' + esc(hd) + ': ' + esc(r.off) + '</p>';
        else body += '<div class="pk-dates">📅 <b>' + esc(hd) + '</b>' + r.items.map(function (x, i) {
          var same = i > 0 && r.items[i - 1].l && x.l && r.items[i - 1].l === x.l;
          return '<div>' + (x.p ? 'பாடவேளை ' + x.p + ' → ' : '→ ') + (x.l ? '<b>' + esc(x.l.lvl) + '</b> · பா.வே. ' + x.n + '/' + x.of + (same ? '' : ' – ' + esc(x.l.lvl_t || '')) : '<b>மீட்டல் / கணிப்பீடு</b> (தவணைப் பாடங்கள் முடிந்தன)') + '</div>';
        }).join('') + '<small class="muted">நேரசூசியிலிருந்தும் தவணைத் திட்டத்திலிருந்தும் தானாக நிரப்பப்பட்டது – கீழே மாற்றலாம்.</small></div>';
      }
      return sec('📅', 'எந்த நாளுக்கு?', body, 'தேர்ச்சி மட்டமும் பாடவேளையும் தானாக');
    }
    function chip(group, val, label, on, extra) { return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-g="' + group + '" data-v="' + esc(val) + '"' + (extra || '') + '>' + label + '</button>'; }
    function sec(no, title, body, sub) { return '<section class="pk"><h3><span class="pkno">' + no + '</span>' + title + (sub ? ' <small>' + sub + '</small>' : '') + '</h3>' + body + '</section>'; }

    function prompt(api, ex) { var l = level(); return buildPrompt(p, st, l, compOf(l), pmin(), total(), dates(), rules, api, ex); }

    var asking = false; try { asking = !GPAI.hasKey() && Date.now() - (+localStorage.getItem('gp.needKey') || 0) < 36e5; } catch (e) { }
    function draw() {
      save(p);
      var se = schemeEntry(), c = myClass(), pm = pmin(), auto0 = c ? GPTerm.classPmin(c, st.year) : GPTerm.autoMin(p.grade, st.year), tot = total();
      var inSkill = SKILL_SRC.some(function (s) { return +s.grade === +p.grade && s.subject === p.subject; });
      var h = '';
      if (p.alt) h += '<section class="pk altban"><h3><span class="pkno">🔄</span>முறையை மாற்று <small>«' + esc(p.alt.topic) + '»</small></h3>' +
        (p.alt.meth ? '<p class="small">தற்போதைய முறைகள்: ' + esc(p.alt.meth) + '</p>' : '') +
        '<p class="small"><b>5 அணுகுமுறை</b>, <b>6 கற்பித்தல் முறைகள்</b> இல் புதியவற்றைத் தெரிந்து, கீழே <b>📋 Copy</b> அழுத்துக. மற்ற விபரங்கள் ஏற்கனவே நிரப்பப்பட்டுள்ளன.</p>' +
        '<button type="button" class="chip" data-g="alt" data-v="">✕ சாதாரண முறைக்கு</button></section>';
      // ★ class → 📅 day → everything else fills itself
      if ((st.classes || []).length) h += sec('★', 'எந்த வகுப்புக்கு?', '<div class="chips">' + st.classes.map(function (k, i) { return chip('cls', i, esc(GPTerm.className(k)), p.cls === i); }).join('') + '</div>', c ? '' : 'தெரிந்தால் மற்றவை தானாக');
      if (c) {
        h += dayBox();
        h += '<p class="small muted" style="margin:.2rem .3rem .8rem">தரம் ' + esc(p.grade) + ' · ' + esc(p.subject) + ' – «' + esc(GPTerm.className(c)) + '» இலிருந்து. வேறு தரம் / பாடம் வேண்டுமெனில் வகுப்பை மீண்டும் தொட்டு நீக்குக.</p>';
      } else {
        h += sec(1, 'தரம்', '<div class="chips">' + GRADES.map(function (g) { return chip('grade', g, g, p.grade === g); }).join('') + '</div>');
        h += sec(2, 'பாடம்', GPSubjects.forGrade(p.grade, st.year).map(function (x) { return '<p class="small muted" style="margin:.5rem 0 .3rem">' + esc(x.h) + '</p><div class="chips">' + x.items.map(function (s) { return chip('subject', s, esc(s), p.subject === s); }).join('') + '</div>'; }).join(''));
      }
      // competency level + periods: a summary card when the date filled them, the full controls otherwise (or on ✎)
      var l0 = level(), bd = byDate(), auto = !!(l0 && bd && bd.items.some(function (x) { return x.l === l0; }));
      var lvBody;
      if (scheme) {
        var opts = '', grp = null;
        (scheme.levels || []).forEach(function (l) {
          var g = (l.term ? GPTerm.TERM_NAMES[+l.term - 1] + ' · ' : '') + (l.comp ? 'தேர்ச்சி ' + l.comp : '') + (compOf(l) && compOf(l).comp_t ? ' – ' + compOf(l).comp_t : '');
          if (g !== grp) { opts += (grp !== null ? '</optgroup>' : '') + '<optgroup label="' + esc(g.slice(0, 90)) + '">'; grp = g; }
          opts += '<option value="' + esc(l.lvl) + '"' + (l0 === l ? ' selected' : '') + '>' + esc(l.lvl) + ' – ' + esc((l.lvl_t || l.unit || '').slice(0, 70)) + ' (' + (+l.periods || '?') + ' பா.வே.)</option>';
        });
        if (grp !== null) opts += '</optgroup>';
        lvBody = '<select id="pLvlSel" class="lvsel"><option value="">— தேர்ச்சி மட்டத்தைத் தெரிக (' + (scheme.levels || []).length + ') —</option>' + opts + '</select>';
      } else {
        lvBody = '<p class="small muted">' + (se ? 'பாடத்திட்டம் ஏற்றப்படுகிறது…' : 'ℹ இந்தப் பாடத்துக்குத் தேர்ச்சி மட்டப் பட்டியல் இன்னும் app இல் சேர்க்கப்படவில்லை (விரைவில்). விரும்பினால் கையால் இடுக – வெறுமையாக விட்டாலும் AI பொருத்தமானதைத் தெரியும்.') + '</p>' +
          '<div class="row"><label>மட்ட இலக்கம்<input id="pLvl" value="' + esc(p.lvl) + '" placeholder="3.5" size="5"></label>' +
          '<label class="grow">தேர்ச்சி மட்டம் / பாடப்பரப்பு<input id="pLvlT" value="' + esc(p.lvl_t) + '" placeholder="ஆசிரியர் வழிகாட்டியிலுள்ளவாறு"></label>' +
          '<label>மொத்தப் பாடவேளை<input id="pTot" type="number" min="1" max="40" value="' + (+p.total || '') + '"></label></div>';
      }
      var lvCard = l0 ? '<div class="lvcard"><b>' + esc(l0.lvl) + '</b> ' + esc(l0.lvl_t || '') +
        (compOf(l0) ? '<small>தேர்ச்சி ' + esc(compOf(l0).comp) + ' – ' + esc(compOf(l0).comp_t) + '</small>' : '') +
        '<small>' + (l0.unit ? esc(l0.unit) + ' · ' : '') + 'பா.வே. <b>' + p.periods.join(', ') + '</b> / ' + (+l0.periods || '?') + ' · ' + GPTerm.TERM_NAMES[+p.term] + ' · ' + pm + ' நிமிடம்</small></div>' : '';
      if (auto && !p.edit) {
        h += sec('📘', 'இந்தப் பாடம்', lvCard + '<div class="row" style="margin-top:.5rem">' + chip('edit', '1', '✎ மட்டம் / பாடவேளையை மாற்று', false) + '</div>');
      } else {
        var n = Math.max(tot, 1), perChips = '';
        for (var i = 1; i <= n; i++) perChips += chip('per', i, i, p.periods.indexOf(i) >= 0);
        if (!tot) perChips = [1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return chip('per', i, i, p.periods.indexOf(i) >= 0); }).join('');
        h += sec('📘', 'தேர்ச்சி மட்டமும் பாடவேளையும்', lvBody + lvCard +
          '<p class="small muted" style="margin:.7rem 0 .3rem">பாடவேளை' + (tot ? ' (மொத்தம் ' + tot + ')' : '') + ' – பல தெரியலாம்</p><div class="chips">' + perChips + '</div>' +
          '<div class="row"><span class="small">நேரம்:</span>' + chip('pmin', 'auto', 'தானாக (' + auto0 + ')', p.pmin === 'auto') + chip('pmin', '40', '40 நிமி', p.pmin === '40') + chip('pmin', '50', '50 நிமி', p.pmin === '50') + '</div>' +
          '<div class="row"><span class="small">தவணை:</span>' + [0, 1, 2].map(function (t) { return chip('term', t, GPTerm.TERM_NAMES[t], +p.term === t); }).join('') + '</div>' +
          (c ? '' : datesBox()) + (p.edit && auto ? '<div class="row">' + chip('edit', '0', '✓ சரி', false) + '</div>' : ''));
      }
      // teaching approach etc. – folded, last choices kept
      var ap0 = APPROACHES.filter(function (a) { return a.k === p.approach; })[0] || APPROACHES[0], ab0 = ABILITY.filter(function (a) { return a.k === p.ability; })[0] || ABILITY[0];
      h += '<details class="pk pkadv" id="pAdv"' + (p.adv ? ' open' : '') + '><summary><span class="pkno">⚙</span><b>கற்பித்தல் முறை</b> <small>விருப்பம் · மாற்றத் தொடுக</small>' +
        '<span class="advsum">' + esc(ap0.t) + ' · ' + esc(p.meth.slice(0, 3).join(', ') || '—') + (p.meth.length > 3 ? ' +' + (p.meth.length - 3) : '') + ' · ' + esc(ab0.t) + (p.note.trim() ? ' · ✎ வேண்டுகோள்' : '') + '</span></summary>' +
        '<h4>அணுகுமுறை</h4><div class="chips">' + APPROACHES.map(function (a) { return chip('ap', a.k, '<b>' + a.t + '</b><small>' + a.d + '</small>', p.approach === a.k, ' style="flex-direction:column;align-items:flex-start"'); }).join('') + '</div>' +
        '<h4>கற்பித்தல் முறைகள் <small>பல தெரியலாம்</small></h4><div class="chips">' + METHODS.map(function (m) { return chip('meth', m, esc(m), p.meth.indexOf(m) >= 0); }).join('') + '</div>' +
        '<h4>நுட்பங்கள்</h4><div class="chips">' + TECHS.map(function (m) { return chip('tech', m, esc(m), p.tech.indexOf(m) >= 0); }).join('') + '</div>' +
        '<h4>வகுப்பின் திறன்</h4><div class="chips">' + ABILITY.map(function (a) { return chip('ab', a.k, '<b>' + a.t + '</b><small>' + a.d + '</small>', p.ability === a.k, ' style="flex-direction:column;align-items:flex-start"'); }).join('') + '</div>' +
        '<h4>சொந்த வேண்டுகோள்</h4><textarea id="pNote" rows="3" placeholder="எ.கா. 35 மாணவர்; கற்றலில் இடர்ப்பாடுடைய 4 பேர்; ஆய்வுகூடம் இல்லை; பாடல் ஒன்றுடன் ஆரம்பிக்க">' + esc(p.note) + '</textarea>' +
        '<p class="privacy">🔒 மாணவர் பெயர், தொலைபேசி எண் போன்ற தனிப்பட்ட தகவல்களை இங்கே இட வேண்டாம் – இவை AI க்கு அனுப்பப்படும்.</p>' +
        '<details class="pk-alt"><summary>📋 Key இல்லாமல்: prompt ஐ copy செய்து Gemini app / வேறு AI இல்</summary>' +
        '<textarea id="pOut" rows="8" readonly>' + esc(prompt()) + '</textarea>' +
        '<div class="pk-btns"><button class="bigbtn copy" id="pCopy">📋 Copy</button><a class="bigbtn gem" href="' + GEMINI + '" target="_blank" rel="noopener">✨ Gemini திற</a></div>' +
        '<ol class="pk-how"><li><b>Copy</b> அழுத்துக.</li><li>Gemini / ChatGPT / Claude இல் ஒட்டி அனுப்புக.</li><li>பதிலிலுள்ள code பெட்டியின் <b>Copy</b> ஐ அழுத்தி, <a href="#/paste"><b>📋 Gemini பதிலை ஒட்டு</b></a> இல் ஒட்டுக.</li></ol></details></details>';
      var hasPack = !!GPAI.packEntry(env.lib, p.grade, p.subject), key = GPAI.hasKey();
      h += '<div id="pRes" class="pres"></div>' +
        '<div class="pk-go"><p class="small muted">' + (key ? (hasPack ? '📚 ஆசிரியர் வழிகாட்டி + பாடநூல் பொதியுடன்' : (l0 && l0.tg ? '📚 ஆசிரியர் வழிகாட்டிப் பகுதியுடன்' : 'பொதி இல்லை – AI தனது அறிவுடன்; ஆ.வ. உடன் சரிபார்க்க')) + ' · 1–3 நிமிடம்' : 'முதல் முறை மட்டும் இலவச Google இணைப்பு கேட்கப்படும் – 2 நிமிடம்') + '</p>' +
        '<button class="bigbtn gem big1" id="pGen">' + '✨ உருவாக்கு' + (p.periods.length > 1 ? ' (' + p.periods.length + ' பாடவேளைகள்)' : '') + '</button></div>';
      env.app.innerHTML = env.bar('புதிய பாடக்குறிப்பு – ஆசிரியர் தெரிவு', '<button class="ib" id="pReset" title="மீளமை">↺</button>') + '<div class="pick">' + h + '</div>';
      env.wireBar();
      wire();
      if (asking && !key) askKey();
    }
    /* first «உருவாக்கு»: the free Google key is asked right here, and the lesson is made as soon as it is pasted */
    function askKey(go) {
      var res = document.getElementById('pRes'); if (!res) return;
      asking = true; try { localStorage.setItem('gp.needKey', String(Date.now())); } catch (e) { }
      res.innerHTML = '<div class="askkey"><p><b>இன்னும் ஒரே ஒரு படி.</b> பாடக்குறிப்பை எழுதுவது Google இன் Gemini. அதை ஒருமுறை இணைத்தால் போதும் – பின் இது மீண்டும் கேட்கப்படாது.</p>' + GPAI.keyCard('pk') + '</div>';
      GPAI.wireKeyCard('pk', function () { asking = false; try { localStorage.removeItem('gp.needKey'); } catch (e) { } if (!document.getElementById('pRes')) return; draw(); generate(); });
      if (go) try { res.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { }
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
          if (g === 'cls') { var k = st.classes[+v]; if (p.cls === +v) p.cls = -1; else { p.cls = +v; p.edit = false; if (!p.day) p.day = todayISO(); if (k.grade !== p.grade || k.subject !== p.subject) { p.grade = k.grade; p.subject = k.subject; return reloadScheme(true, true); } applyDate(); } }
          else if (g === 'grade') { if (p.grade === v) return; p.grade = v; p.cls = -1; var fl = GPSubjects.flat(v, st.year); if (fl.indexOf(p.subject) < 0) p.subject = fl[0]; return reloadScheme(true); }
          else if (g === 'subject') { if (p.subject === v) return; p.subject = v; p.cls = -1; return reloadScheme(true); }
          else if (g === 'lvl') { p.lvl = v; p.periods = [1]; }
          else if (g === 'day') { p.day = v; p.edit = false; applyDate(); }
          else if (g === 'edit') { p.edit = v === '1'; }
          else if (g === 'per') { var x = +v, at = p.periods.indexOf(x); if (at >= 0) { if (p.periods.length > 1) p.periods.splice(at, 1); } else p.periods.push(x); p.periods.sort(function (a, b) { return a - b; }); }
          else if (g === 'pmin') p.pmin = v;
          else if (g === 'term') p.term = +v;
          else if (g === 'ap') p.approach = v;
          else if (g === 'ab') p.ability = v;
          else if (g === 'mode') p.mode = v;
          else if (g === 'meth' || g === 'tech') { var arr = p[g], j = arr.indexOf(v); if (j >= 0) arr.splice(j, 1); else arr.push(v); }
          var y = window.scrollY; draw(); window.scrollTo(0, y);
        };
      });
      var bind = function (id, k, num, redraw) { var el = document.getElementById(id); if (el) el[redraw ? 'onchange' : 'oninput'] = function () { p[k] = num ? (+el.value || 0) : el.value; if (redraw) { var y = window.scrollY; draw(); window.scrollTo(0, y); } else refreshOut(); }; };
      var ls = document.getElementById('pLvlSel');
      if (ls) ls.onchange = function () { p.alt = null; p.lvl = ls.value; p.periods = [1]; var l = level(); if (l && l.term) p.term = +l.term - 1; var y = window.scrollY; draw(); window.scrollTo(0, y); };
      var dd = document.getElementById('pDay');
      if (dd) dd.onchange = function () { p.day = dd.value; p.edit = false; applyDate(); var y = window.scrollY; draw(); window.scrollTo(0, y); };
      bind('pLvl', 'lvl'); bind('pLvlT', 'lvl_t'); bind('pTot', 'total', true, true); bind('pDate', 'date', false, true); bind('pNote', 'note');
      document.getElementById('pCopy').onclick = function () { copy(document.getElementById('pOut').value); };
      var adv = document.getElementById('pAdv'); if (adv) adv.ontoggle = function () { p.adv = adv.open; save(p); };
      document.getElementById('pGen').onclick = function () { if (!GPAI.hasKey()) return askKey(true); generate(); };
      document.getElementById('pReset').onclick = function () { if (!confirm('தெரிவுகளை மீளமைக்கவா?')) return; try { localStorage.removeItem(KEY); } catch (e) { } view(env); };
    }
    function generate() {
      var btn = document.getElementById('pGen'), res = document.getElementById('pRes');
      if (!GPAI.hasKey()) return askKey(true);
      if (!rules) { res.innerHTML = '<p class="pk-warn">விதிகள் இன்னும் ஏற்றப்படவில்லை – இணைய இணைப்புடன் சில வினாடிகளில் மீண்டும் அழுத்துக.</p>'; return; }
      var l = level(), cp = compOf(l), per = p.periods.slice().sort(function (a, b) { return a - b; }), pm = pmin();
      var lv = l || (p.lvl || p.lvl_t ? { lvl: p.lvl, lvl_t: p.lvl_t, unit: p.unit } : null);
      p.ver = (+p.ver || 0) + 1; save(p);
      btn.disabled = true;
      var say = function (t) { res.innerHTML = '<p class="pk-dates">⏳ ' + esc(t) + '</p>'; };
      try { res.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { }
      say('பாடநூல் / ஆசிரியர் வழிகாட்டிப் பகுதிகளைத் தெரிகிறது…');
      var dmap = {}; dates().forEach(function (d) { dmap[d.n] = d; });
      GPAI.pack(env.lib, p.grade, p.subject).then(function (pk) {
        var words = [(lv && lv.lvl_t) || '', (lv && lv.unit) || p.unit || '', l && l.tg ? (l.tg.concepts || '') + ' ' + (l.tg.lo || []).join(' ') : '', p.note].join(' ');
        var ex = pk ? GPAI.excerpt(pk, { lvl: lv && lv.lvl, words: words }, l && l.tg ? { tg: 9000, tb: 16000 } : { tg: 22000, tb: 16000, sy: 4000 }) : '';
        return GPAI.generate(prompt(true, ex), {
          ns: per, level: lv, comp: cp ? cp.comp : '', comp_t: cp ? cp.comp_t : '', dates: dmap, onStatus: say,
          meta: { subject: p.subject, grade: p.grade, year: String(st.year), term: GPTerm.TERM_NAMES[+p.term], medium: 'தமிழ்', period_min: pm, source: 'GuruPlan ✨ ' + (pk ? 'ஆ.வ. + பாடநூல் பொதி' : 'AI') + ' · பதிப்பு ' + p.ver }
        });
      }).then(function (d) {
        var name = '✨ தரம் ' + p.grade + ' ' + p.subject + ' · ' + (lv && lv.lvl ? lv.lvl + ' · ' : '') + 'பா.வே. ' + per.join(',') + ' · பதிப்பு ' + p.ver;
        var id = env.addData(d, name);
        if (!id) throw new Error('சாதனத்தில் சேமிக்க இடமில்லை – பழைய கோப்புகளை நீக்குக');
        var chk = GPCheck.lessons(d);
        res.innerHTML = '<p class="pk-dates">✓ ' + chk.length + ' பாடக்குறிப்பு தயார் (' + esc(d.meta.ai || '') + ') – «📘 பாடக்குறிப்பு» பட்டியலிலும் சேமிக்கப்பட்டது.</p>' + chk.map(function (c, i) {
          var k = encodeURIComponent(id + '~' + i);
          return '<div class="card"><div style="flex:1;padding:.7rem 1rem"><b>பா.வே. ' + pad(c.n) + ' · ' + esc(c.topic) + '</b>' +
            (c.warn.length ? '<small style="display:block;color:#b8322a">⚠ ' + c.warn.map(esc).join(' · ') + '</small>' : '<small style="display:block;color:#2E9E57">சரிபார்ப்பு ✓</small>') +
            '<div class="tbtns" style="margin-top:.5rem"><a class="tbtn" style="background:#2F6FDB" href="#/lp/' + k + '">📘 பாடக்குறிப்பு</a><a class="tbtn" style="background:#2E9E57" href="#/ws/' + k + '">📝 பயிற்சித் தாள்</a></div></div></div>';
        }).join('') + '<p class="small muted">பிடிக்கவில்லையா? தெரிவுகளை மாற்றி அல்லது அப்படியே மீண்டும் <b>✨ உருவாக்கு</b> – புதிய பதிப்பு வரும்.</p>';
      }).catch(function (e) {
        res.innerHTML = '<p class="pk-warn"><b>✗ ' + esc(GPAI.errText(e)) + '</b></p>';
      }).then(function () { btn.disabled = false; btn.textContent = '✨ மீண்டும் உருவாக்கு (புதிய பதிப்பு)'; });
    }
    function copy(txt) {
      var done = function () { env.toast('Copy ஆனது ✓ – இனி Gemini இல் ஒட்டுக'); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(done, fallback); else fallback();
      function fallback() { var o = document.getElementById('pOut'); o.removeAttribute('readonly'); o.select(); o.setSelectionRange(0, txt.length); try { document.execCommand('copy'); done(); } catch (e) { env.toast('நீண்டு அழுத்தி Copy செய்க'); } o.setAttribute('readonly', ''); }
    }
    function reloadScheme(resetLvl, byDay) {
      if (resetLvl) { p.lvl = ''; p.lvl_t = ''; p.total = 0; p.periods = [1]; }
      var se = schemeEntry(); scheme = null; draw();
      if (se) env.getJSON(se.file).then(function (j) { scheme = j; if (p.lvl && !level()) p.lvl = ''; if (byDay || (!p.lvl && p.cls >= 0)) applyDate(); var y = window.scrollY; draw(); window.scrollTo(0, y); }).catch(function () { });
    }
    reloadScheme(false);
  }
  /* ✨ one-tap: generate lessons for a class / level / periods straight from «இன்று» / «வாரம்» (teacher's last choices from gp.pick).
     spec = {c, ci, ti, l, cp:{comp, comp_t}, total, ns:[n…], dates:[{n, date, day}]};  env = {st, lib, addData}  → Promise(data) */
  var rulesP = null;
  function quick(env, spec, onStatus) {
    var st = env.st, last = load(), c = spec.c;
    var p = { grade: c.grade, subject: c.subject, lvl: spec.l.lvl, lvl_t: spec.l.lvl_t || '', unit: spec.l.unit || '', periods: spec.ns.slice(), term: spec.ti, date: '',
      approach: last.approach || 'mixed', meth: (last.meth && last.meth.length ? last.meth : ['குழுச் செயற்பாடு', 'கலந்துரையாடல்', 'வினாக்கட்டல்']),
      tech: (last.tech || []).filter(function (x) { return TECHS.indexOf(x) >= 0; }), ability: last.ability || 'mixed', note: last.note || '', ver: 1, mode: 'full' };
    var pm = c.pmin && c.pmin !== 'auto' ? +c.pmin : GPTerm.classPmin(c, st.year);
    var say = onStatus || function () { };
    if (!rulesP) rulesP = fetch('data/prompt/rules-full.txt').then(function (r) { if (!r.ok) throw new Error('rules'); return r.text(); }).catch(function (e) { rulesP = null; throw new Error('விதிகள் ஏற்றப்படவில்லை – இணைய இணைப்பைச் சரிபார்க்க'); });
    var dmap = {}; (spec.dates || []).forEach(function (d) { dmap[d.n] = d; });
    return Promise.all([rulesP, GPAI.pack(env.lib, c.grade, c.subject)]).then(function (r) {
      var rules = r[0], pk = r[1], l = spec.l;
      var words = [l.lvl_t || '', l.unit || '', l.tg ? (l.tg.concepts || '') + ' ' + (l.tg.lo || []).join(' ') : '', p.note].join(' ');
      var ex = pk ? GPAI.excerpt(pk, { lvl: l.lvl, words: words }, l.tg ? { tg: 9000, tb: 16000 } : { tg: 22000, tb: 16000, sy: 4000 }) : '';
      return GPAI.generate(buildPrompt(p, st, l, spec.cp, pm, spec.total, spec.dates || [], rules, true, ex), {
        ns: p.periods, level: l, comp: spec.cp ? spec.cp.comp : '', comp_t: spec.cp ? spec.cp.comp_t : '', dates: dmap, onStatus: say,
        meta: { subject: c.subject, grade: c.grade, year: String(st.year), term: GPTerm.TERM_NAMES[+spec.ti], medium: 'தமிழ்', period_min: pm, source: 'GuruPlan ✨ ' + (pk ? 'ஆ.வ. + பாடநூல் பொதி' : 'AI') }
      });
    }).then(function (d) {
      var id = env.addData(d, '✨ ' + GPTerm.className(c) + ' · ' + spec.l.lvl + ' · பா.வே. ' + p.periods.join(','));
      if (!id) throw new Error('சாதனத்தில் சேமிக்க இடமில்லை – பழைய கோப்புகளை நீக்குக');
      return d;
    });
  }
  return { view: view, quick: quick, METHODS: METHODS, TECHS: TECHS, APPROACHES: APPROACHES };
})();
