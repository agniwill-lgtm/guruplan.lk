/* GuruPlan – lesson plan (NIE 01–17, A4) and attachment / worksheet renderer. Input: JSON v1.2 lesson + meta. */
var GPRender = (function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  // allow a few inline tags from the JSON (<b>, <i>, <u>, <br>, <sub>, <sup>)
  function rich(s) {
    return esc(s).replace(/&lt;(\/?)(b|i|u|sub|sup|strong|em)&gt;/gi, '<$1$2>').replace(/&lt;br\s*\/?&gt;/gi, '<br>');
  }
  function pad(n) { n = +n; return isNaN(n) ? '' : (n < 10 ? '0' + n : '' + n); }
  function ol(list) { return '<ol class="ol">' + (list || []).map(function (x) { return '<li>' + rich(x) + '</li>'; }).join('') + '</ol>'; }
  function ul(list, cls) { return '<ul class="ul ' + (cls || '') + '">' + (list || []).map(function (x) { return '<li>' + rich(x) + '</li>'; }).join('') + '</ul>'; }
  function sec(no, title, body, cls) {
    return '<section class="sec ' + (cls || '') + '"><h3><span class="no">' + no + '</span>' + title + '</h3><div class="sec-b">' + body + '</div></section>';
  }
  var ATT_NAME = { ws: 'பயிற்சித் தாள்', group: 'குழுச் செயற்படிவம்', board: 'கரும்பலகைத் திட்டம்', note: 'கற்றல் குறிப்பு', check: 'கணிப்பீட்டுப் பட்டியல்' };
  var SUBJ = { 'விஞ்ஞானம்': 'sci', 'கணிதம்': 'mat', 'புவியியல்': 'geo', 'வரலாறு': 'his', 'சுகாதாரமும் உடற்கல்வியும்': 'hea', 'சுகாதாரம்': 'hea',
    'தகவல் தொடர்பாடல் தொழினுட்பம்': 'ict', 'தகவல் தொழினுட்பம்': 'ict', 'செயன்முறைத் தொழினுட்பத் திறன்கள்': 'pts', 'சித்திரம்': 'art', 'அழகியல்': 'art',
    'தமிழ்': 'lan', 'தமிழ் மொழியும் இலக்கியமும்': 'lan', 'ஆங்கிலம்': 'eng', 'சிங்களம்': 'sin', 'இஸ்லாம்': 'rel', 'சைவநெறி': 'rel', 'கத்தோலிக்கம்': 'rel', 'கிறிஸ்தவம்': 'rel',
    'குடியியல் கல்வி': 'civ', 'வாழ்க்கைத் தேர்ச்சி': 'civ' };
  function subjCode(s) { return SUBJ[String(s || '').trim()] || 'x'; }
  var APP_URL = 'https://agniwill-lgtm.github.io/guruplan.lk/';
  function baseUrl() {
    try { if (/^https?:/.test(location.protocol) && !/localhost|127\.0\.0\.1/.test(location.hostname)) return location.origin + location.pathname.replace(/[^/]*$/, ''); } catch (e) { }
    return APP_URL;
  }
  function resUrl(meta, L) { return L.qr || (baseUrl() + '#res/' + (meta.grade || '') + '/' + subjCode(meta.subject) + '/' + (L.lvl || '')); }

  /* ---------- time ---------- */
  function timing(L, pmin) {
    var steps = L.steps || [], sum = steps.reduce(function (a, s) { return a + (+s.min || 0); }, 0), ev = +(L.eval && L.eval.min) || 0;
    var expS = pmin === 50 ? 42 : 35, expE = pmin === 50 ? 8 : 5, warn = [];
    if (sum + ev !== pmin) warn.push('படிகள் ' + sum + ' + மதிப்பீடு ' + ev + ' = ' + (sum + ev) + ' நிமிடம்; பாடவேளை ' + pmin + ' நிமிடம்.');
    else if (sum !== expS || ev !== expE) warn.push(pmin + ' நிமிடப் பாடவேளைக்குப் படிகள் ' + expS + ' + மதிப்பீடு ' + expE + ' எதிர்பார்க்கப்படுகிறது (இப்போது ' + sum + ' + ' + ev + ').');
    return { sum: sum, ev: ev, warn: warn };
  }
  function timeBar(L, pmin) {
    var steps = (L.steps || []).map(function (s, i) { return { t: shortLabel(s, i, L.steps.length), m: +s.min || 0 }; });
    steps.push({ t: 'மதிப்பீடு', m: +(L.eval && L.eval.min) || 0, ev: 1 });
    var tot = steps.reduce(function (a, s) { return a + s.m; }, 0) || pmin, acc = 0, ticks = '<span style="left:0">0</span>', segs = '';
    steps.forEach(function (s, i) {
      segs += '<div class="tb-seg s' + (s.ev ? 'e' : i % 4) + '" style="width:' + (s.m / tot * 100) + '%"><b>' + s.m + '′</b><span>' + esc(s.t) + '</span></div>';
      acc += s.m; ticks += '<span style="left:' + (acc / tot * 100) + '%">' + acc + (i === steps.length - 1 ? ' நிமி.' : '') + '</span>';
    });
    return '<div class="timebar"><div class="tb-ticks">' + ticks + '</div><div class="tb-row">' + segs + '</div></div>';
  }
  function shortLabel(s, i, n) {
    var l = String(s.label || '');
    if (/^படிமுறை\s*(\d+)/.test(l)) return 'படி. ' + RegExp.$1;
    return l;
  }

  /* ---------- figure helper ---------- */
  function fig(f, ctx) { return window.GPFig ? GPFig.render(f, { bw: ctx.bw, qrUrl: ctx.resUrl }) : ''; }

  /* ---------- running header (repeats on every printed page via <thead>) ---------- */
  function sheet(head, body, cls) {
    return '<table class="sheet ' + (cls || '') + '"><thead><tr><td><div class="run">' + head + '</div></td></tr></thead><tbody><tr><td>' + body + '</td></tr></tbody></table>';
  }
  function runHead(meta, L, right) {
    return '<span>பாடத் திட்டமிடல் இல. ' + pad(L.n) + '</span><span>' + esc(meta.subject) + ' – தரம் ' + esc(meta.grade) + (L.unit_name ? ' · ' + esc(L.unit_name) : '') + '</span><span>' + esc(right) + '</span>';
  }

  /* ---------- lesson plan ---------- */
  function lesson(meta, L, ctx) {
    ctx = ctx || {};
    var pmin = ctx.pmin || +meta.period_min || 40, tm = timing(L, pmin), date = ctx.date || L.date_s || '', day = ctx.day || L.day || '';
    ctx.resUrl = resUrl(meta, L);
    var h = '';
    if (tm.warn.length || L.notes) {
      h += '<div class="warnbox no-print">' + tm.warn.map(function (w) { return '<div>⚠ நேரம்: ' + esc(w) + '</div>'; }).join('') +
        (L.notes ? '<div>ℹ AI குறிப்பு: ' + rich(L.notes) + '</div>' : '') + '</div>';
    }
    h += '<div class="lp-title"><div class="lp-t1"><img class="lp-logo" src="img/logo.svg" alt=""><div><h1>பாடக் குறிப்பு <small>(Lesson Plan)</small></h1>' +
      '<div class="lp-sub">' + esc(meta.subject) + ' · தரம் ' + esc(meta.grade) + ' · ' + esc(meta.term || '') + ' ' + esc(meta.year || '') + (meta.medium ? ' · ' + esc(meta.medium) + ' மொழிமூலம்' : '') + '</div>' +
      (ctx.teacher ? '<div class="lp-sub2">' + esc(ctx.teacher) + (ctx.school ? ' · ' + esc(ctx.school) : '') + (ctx.cls ? ' · வகுப்பு ' + esc(ctx.cls) : '') + '</div>' : '') + '</div></div>' +
      '<div class="lp-no"><small>பாடத் திட்டமிடல்</small><b>' + pad(L.n) + '</b><span>' + (ctx.slot ? 'பா.வே. ' + pad(ctx.slot) + ' / ' + pad(ctx.total) + (ctx.week ? ' · வாரம் ' + pad(ctx.week) : '') : 'மட்டம் ' + esc(L.lvl) + ' – பா.வே. ' + pad(L.n) + (ctx.lvlPeriods ? ' / ' + pad(ctx.lvlPeriods) : '')) + '</span></div></div>';
    h += '<table class="kv"><tr><td class="k"><span class="no">01</span>திகதி</td><td>' + esc(date) + (day ? ' (' + esc(day) + ')' : '') + '</td><td class="k"><span class="no">02</span>பாடம்</td><td>' + esc(meta.subject) + '</td></tr>' +
      '<tr><td class="k"><span class="no">03</span>தரம்</td><td>' + esc(meta.grade) + (ctx.cls ? ' – ' + esc(ctx.cls) : '') + '</td><td class="k"><span class="no">04</span>காலம்</td><td>' + pmin + ' நிமிடம்</td></tr>' +
      '<tr><td class="k"><span class="no">05</span>அலகு / தலைப்பு</td><td colspan="3">' + rich(L.unit_name) + (L.topic ? ' / ' + rich(L.topic) : '') + '</td></tr>' +
      '<tr><td class="k"><span class="no">06</span>தேர்ச்சி</td><td colspan="3">' + esc(L.comp) + ' – ' + rich(L.comp_t) + '</td></tr>' +
      '<tr><td class="k"><span class="no">07</span>தேர்ச்சி மட்டம்</td><td colspan="3">' + esc(L.lvl) + ' – ' + rich(L.lvl_t) + '</td></tr></table>';
    h += sec('08', 'கற்றல் பேறுகள்', '<p class="lead">இப்பாடத்தின் முடிவில் மாணவர்கள்,</p>' + ol(L.lo));
    h += sec('09', 'பாடம் / செயற்பாடு', '<p>' + rich(L.act) + '</p>');
    h += sec('10', 'கற்றல் கற்பித்தல் முறைகளும் நுட்பங்களும்', '<p>' + rich(L.meth) + '</p>');
    h += sec('11', 'கற்றல் கற்பித்தல் வளங்கள்', ul(L.res, 'cols2'));
    // 12 – steps
    var figs = [], letters = 'ABCDEFGH';
    var rows = (L.steps || []).map(function (s) {
      var fref = '';
      if (s.fig) { var k = letters[figs.length]; figs.push({ k: k, s: s, f: s.fig }); fref = '<div class="figref">▸ உரு ' + k + ' (கீழே)</div>'; }
      return '<tr><td class="st"><b>' + rich(s.label) + '</b>' + (s.sub ? '<div class="sub">' + rich(s.sub) + '</div>' : '') + '<div class="min">' + pad(s.min) + ' நிமி.</div></td>' +
        '<td>' + rich(s.meth) + '</td><td>' + rich(s.res) + fref + '</td><td>' + ul(s.t) + '</td><td>' + ul(s.s) + '</td><td>' + rich(s.a) + '</td></tr>';
    }).join('');
    var stepTbl = '<table class="steps"><thead><tr><th style="width:12%">படிமுறை / நேரம்</th><th style="width:12%">கற்பித்தல் முறைகள்</th><th style="width:13%">வளங்கள்</th><th>ஆசிரியர் செயற்பாடு</th><th style="width:21%">மாணவர் செயற்பாடு</th><th style="width:13%">மதிப்பீடு</th></tr></thead><tbody>' + rows + '</tbody></table>';
    var figRow = figs.length ? '<div class="stepfigs">' + figs.map(function (x) {
      var f = Object.assign({}, x.f); f.caption = 'உரு ' + x.k + ' – ' + shortLabel(x.s) + (x.f.caption ? ': ' + x.f.caption : '');
      return '<div class="stepfig">' + fig(f, ctx) + '</div>';
    }).join('') + '</div>' : '';
    h += sec('12', 'கற்றல் கற்பித்தல் செயன்முறை', timeBar(L, pmin) + stepTbl + figRow, 'sec-steps');
    var ev = L.eval || {};
    h += sec('13', 'மதிப்பீடு, கணிப்பீடு மற்றும் பின்னூட்டல் (' + pad(ev.min) + ' நிமிடம்)',
      '<p>' + rich(ev.what) + '</p><div class="two"><div><h4>கணிப்பீட்டு நியதிகள்</h4>' + ol(L.crit) + '</div><div>' +
      (ev.fb ? '<p><b>பின்னூட்டல்:</b> ' + rich(ev.fb) + '</p>' : '') + (ev.diff ? '<p><b>வேறுபடுத்திய கற்பித்தல்:</b> ' + rich(ev.diff) + '</p>' : '') + '</div></div>');
    h += sec('14', 'தொடர் வேலை', ul(L.hw));
    var atts = L.att || [];
    h += sec('15', 'இணைப்புகள்', atts.length ? '<ol class="ol cols2">' + atts.map(function (a, i) { return '<li>இணைப்பு ' + pad(i + 1) + ' – ' + rich(a.title || ATT_NAME[a.type]) + '</li>'; }).join('') + '</ol>' : '<p>—</p>');
    h += '<div class="sign"><span>அனுமதி :</span><span>ஒப்பம் : ………………………………</span><span>திகதி : ……………………</span></div>';
    var ws = atts.filter(function (a) { return a.type === 'ws'; })[0];
    if (ws && ws.key && ws.key.length) h += keyTable(ws, 'விடைக் குறிப்பு (ஆசிரியருக்கு)');
    h += sec('16', 'பிரதிபலிப்புக் குறிப்புகள்', lines(4), 'sec-lines');
    h += sec('17', 'மேற்பார்வையாளர் குறிப்புகள்', lines(3), 'sec-lines');
    h += '<div class="resqr">' + (window.GPQR ? GPQR.svg(ctx.resUrl, 78) : '') + '<div><b>வளங்கள் – QR ஐ ஸ்கேன் செய்க</b><div>' + esc(L.src || '') + '</div><div class="url">' + esc(ctx.resUrl) + '</div></div>' +
      '<div class="brand"><img src="img/logo.svg" alt=""><span class="wm">Guru<span>Plan</span></span></div></div>';
    var out = sheet(runHead(meta, L, date + (day ? ' · ' + day : '')), h, 'lp');
    atts.forEach(function (a, i) { out += attachment(meta, L, a, i, ctx, false); });
    return out;
  }
  function lines(n) { var s = ''; for (var i = 0; i < n; i++) s += '<div class="dl"></div>'; return s; }
  function keyTable(ws, title) {
    return '<div class="keybox"><h4>' + esc(title) + '</h4><table class="key">' + ws.key.map(function (k) { return '<tr><td>' + esc(k[0]) + '</td><td>' + rich(k[1]) + '</td></tr>'; }).join('') + '</table></div>';
  }

  /* ---------- attachments ---------- */
  function attachment(meta, L, a, i, ctx, standalone) {
    var no = 'இணைப்பு ' + pad(i + 1), body = '';
    var title = '<div class="att-h"><span class="att-no">' + no + '</span><h2>' + rich(a.title || ATT_NAME[a.type] || '') + '</h2></div>';
    switch (a.type) {
      case 'ws': body = worksheet(meta, L, a, ctx); break;
      case 'group': body = group(a); break;
      case 'board': body = '<div class="board" style="grid-template-columns:repeat(' + (a.cols || []).length + ',1fr)">' + (a.cols || []).map(function (c) { return '<div>' + rich(c) + '</div>'; }).join('') + '</div>'; break;
      case 'note': body = (a.secs || []).map(function (s) { return '<h4>' + rich(s[0]) + '</h4><p>' + rich(s[1]) + '</p>'; }).join('') + (a.sum && a.sum.length ? '<div class="sumbox"><h4>பொழிப்பு</h4>' + ul(a.sum) + '</div>' : ''); break;
      case 'check': body = check(a); break;
      default: body = '<p>' + esc(JSON.stringify(a)) + '</p>';
    }
    return sheet('<span>பாடத் திட்டமிடல் இல. ' + pad(L.n) + '</span><span>' + esc(meta.subject) + ' – தரம் ' + esc(meta.grade) + '</span><span>' + no + '</span>', title + body, 'att att-' + a.type + (standalone ? ' standalone' : ''));
  }
  function group(a) {
    var h = '<div class="ghead"><span>குழு இல. : ………</span><span>குழுத் தலைவர் : ……………………………</span><span>முன்வைப்பாளர் : ……………………………</span></div>';
    if (a.instr && a.instr.length) h += '<h4>அறிவுறுத்தல்கள்</h4>' + ol(a.instr);
    var rh = +a.rh || 10;
    h += '<div class="gtables" style="grid-template-columns:repeat(' + (+a.cols || 1) + ',1fr)">' + (a.tables || []).map(function (t) {
      var cap = t[0], head = t[1] || [], n = +t[2] || 3, pre = t[3] || [];
      var rows = ''; for (var r = 0; r < n; r++) { rows += '<tr style="height:' + rh + 'mm">' + head.map(function (x, c) { return '<td>' + rich((pre[r] || [])[c] || '') + '</td>'; }).join('') + '</tr>'; }
      return '<div><div class="cap">' + rich(cap) + '</div><table class="grid"><thead><tr>' + head.map(function (x) { return '<th>' + rich(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
    }).join('') + '</div>';
    return h;
  }
  function check(a) {
    var crit = a.crit || [], n = +a.rows || 6, who = a.who || 'மாணவர்';
    var rows = ''; for (var r = 0; r < n; r++) rows += '<tr><td>' + (r + 1) + '</td><td></td>' + crit.map(function () { return '<td></td>'; }).join('') + '<td></td></tr>';
    return '<table class="grid check"><thead><tr><th>இல.</th><th>' + esc(who) + '</th>' + crit.map(function (c) { return '<th>' + rich(c) + '</th>'; }).join('') + '<th>மொத்தம்</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p class="small">✓ = அடைந்தார் · ✗ = இன்னும் இல்லை</p>';
  }
  var ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];
  function worksheet(meta, L, a, ctx) {
    var qn = 0, h = '<div class="wshead"><span>பெயர் : ………………………………………</span><span>தரம் : ' + esc(meta.grade) + ' ……</span><span>திகதி : ' + esc(ctx.date || L.date_s || '……………') + '</span><span>புள்ளிகள் : …… / ' + esc(a.total) + '</span></div>';
    (a.parts || []).forEach(function (p) {
      h += '<h3 class="part">' + rich(p.name) + '</h3>';
      (p.qs || []).forEach(function (q) { qn++; h += question(q, qn, ctx); });
    });
    return h;
  }
  function question(q, n, ctx) {
    var h = '<div class="q"><div class="q-h"><span class="qn">' + n + '.</span><span class="qt">' + rich(q.q) + '</span><span class="mk">(' + esc(q.mk) + ')</span></div><div class="q-b">';
    if (q.fig) h += fig(q.fig, ctx);
    var items = q.items || [];
    switch (q.kind) {
      case 'lines': h += lines(+q.n || 2); break;
      case 'sub': h += items.map(function (t, i) { return '<div class="subq"><span>(' + ROMAN[i] + ')</span> ' + rich(t) + lines(+q.n || 1) + '</div>'; }).join(''); break;
      case 'subl': h += items.map(function (t, i) { return '<div class="subl"><span class="rn">(' + ROMAN[i] + ')</span><span class="slt">' + rich(t) + '</span><span class="dots"></span></div>'; }).join(''); break;
      case 'tf': h += items.map(function (t, i) { return '<div class="tf"><span>(' + ROMAN[i] + ')</span> <span class="tft">' + rich(t) + '</span><span class="tfb">(&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;)</span></div>'; }).join(''); break;
      case 'mcq':
        var opts = q.opts || [], long = opts.some(function (o) { return String(o).length > 22; });
        h += '<div class="mcq ' + (long ? 'm2' : 'm4') + '">' + opts.map(function (o, i) { return '<span>(' + 'abcd'[i] + ') ' + rich(o) + '</span>'; }).join('') + '</div>'; break;
      case 'match':
        var lf = q.left || [], rt = q.right || [], m = Math.max(lf.length, rt.length), r = '';
        for (var i = 0; i < m; i++) r += '<tr><td>' + (lf[i] != null ? (i + 1) + '. ' + rich(lf[i]) : '') + '</td><td class="mb">…………</td><td>' + (rt[i] != null ? 'abcdefgh'[i] + '. ' + rich(rt[i]) : '') + '</td></tr>';
        h += '<table class="match"><thead><tr><th>A</th><th></th><th>B</th></tr></thead><tbody>' + r + '</tbody></table>'; break;
      case 'table':
        if (!q.head && q.table) { q.head = q.table.head; q.rows = q.table.rows; }   // some lessons nest them
        var head = q.head || [];
        h += '<table class="grid qtab"><thead><tr>' + head.map(function (x) { return '<th>' + rich(x) + '</th>'; }).join('') + '</tr></thead><tbody>' +
          (q.rows || []).map(function (row) { return '<tr>' + head.map(function (x, c) { return '<td>' + rich(row[c] || '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'; break;
      case 'box': h += '<div class="abox" style="height:' + (+q.h || 40) + 'mm"></div>'; break;
      default: if (items.length) h += ol(items); else h += lines(2);
    }
    return h + '</div></div>';
  }

  /* worksheet-only view: ws (+ group/board/note/check), optional key page */
  function worksheetsOnly(meta, L, ctx, withKey) {
    ctx = ctx || {}; ctx.resUrl = resUrl(meta, L);
    var out = '', atts = L.att || [];
    atts.forEach(function (a, i) { out += attachment(meta, L, a, i, ctx, true); });
    var ws = atts.filter(function (a) { return a.type === 'ws'; })[0];
    if (withKey && ws && ws.key) out += sheet('<span>' + esc(meta.subject) + ' – தரம் ' + esc(meta.grade) + '</span><span>' + rich(ws.title) + '</span><span>விடைக் குறிப்பு</span>', keyTable(ws, 'விடைக் குறிப்பு – ' + (ws.title || '')), 'att keypage');
    return out;
  }

  return { question: question, sheet: sheet, lesson: lesson, worksheets: worksheetsOnly, timing: timing, esc: esc, rich: rich, pad: pad, subjCode: subjCode, baseUrl: baseUrl };
})();
