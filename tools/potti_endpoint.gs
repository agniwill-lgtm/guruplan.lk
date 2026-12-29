/**
 * GuruPlan – போட்டி (competitions).  Google Apps Script web app in the ADMIN's Google account.  The phone never reports a score:
 * it sends the chosen options, and THIS script marks them.
 *
 * Set-up (once, ~3 minutes):
 *   1. script.google.com → New project → name «GuruPlan potti» → paste this whole file over what is there → 💾 Save.
 *   2. Deploy → New deployment → ⚙ «Web app» → Execute as: Me · Who has access: Anyone → Deploy → allow (Sheets, external service).
 *   3. Copy the «Web app URL» (…/exec) and send it to Claude (js/config.js → contestUrl).
 *
 * Data: spreadsheet «GuruPlan_potti»: p_2027_01 (one sheet a month: plays), players, contests, entries.
 * Privacy: no name, school, phone or e-mail is asked or kept. A student is a scrambled device id with a name the app gives («நீல மயில் 27»);
 * in a class competition a number (சுட்டெண்) that only the teacher can match to a pupil.
 * Against false scores: marking here; a signed start ticket; one play per device, grade and day; a device belongs to one grade for 30 days;
 * full marks faster than a person can read are kept but not shown (flag). To remove an entry, write «no» in its flag column.
 */
var SITE = 'https://agniwill-lgtm.github.io/guruplan.lk/', TZ = 'Asia/Colombo', N = 10;
var ADJ = ['நீல', 'பச்சை', 'வெள்ளை', 'பொன்', 'வேக', 'துணிவான', 'புத்திசாலி', 'சுறுசுறுப்பான', 'அமைதியான', 'மின்னும்', 'சிறந்த', 'உற்சாக'];
var ANI = ['மயில்', 'கிளி', 'யானை', 'முயல்', 'மான்', 'புலி', 'சிங்கம்', 'அணில்', 'ஆமை', 'குருவி', 'கழுகு', 'டொல்பின்', 'வண்ணத்துப்பூச்சி', 'மீன்கொத்தி', 'சிறுத்தை', 'அன்னம்'];

function doPost(e) {
  try {
    var t = e && e.postData && e.postData.contents || ''; if (!t || t.length > 60000) return out_({ ok: false, e: 'size' });
    var p = JSON.parse(t), f = { start: start_, finish: finish_, board: board_, make: make_, open: open_, begin: begin_, submit: submit_, result: result_, drop: drop_, gstart: gstart_, gend: gend_, gboard: gboard_ }[p.a];
    return out_(f ? f(p) : { ok: false, e: 'action' });
  } catch (err) { return out_({ ok: false, e: String(err && err.message || err).slice(0, 80) }); }
}
function doGet() { return out_({ ok: true, app: 'GuruPlan potti' }); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- basics ---------- */
function props_() { return PropertiesService.getScriptProperties(); }
function secret_() { var s = props_().getProperty('S'); if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); props_().setProperty('S', s); } return s; }
function b64_(b) { return Utilities.base64EncodeWebSafe(b).replace(/=+$/, ''); }
function sign_(s) { return b64_(Utilities.computeHmacSha256Signature(s, secret_())).slice(0, 27); }
function hash_(s) { return b64_(Utilities.computeHmacSha256Signature('id:' + s, secret_())).slice(0, 16).replace(/[-_]/g, 'x'); }
function ticket_(a) { var s = a.join('|'); return s + '|' + sign_(s); }
function read_(t, kind) { var a = String(t || '').split('|'), s = a.pop(); if (a[0] !== kind || sign_(a.join('|')) !== s) throw new Error('ticket'); return a; }
function day_(ms) { return Utilities.formatDate(new Date(ms), TZ, 'yyyy-MM-dd'); }
function pid_(p) { var x = String(p.pid || ''); if (!/^[a-z0-9]{24,64}$/.test(x)) throw new Error('pid'); return hash_(x); }
function nick_(h) { var n = 0, i; for (i = 0; i < h.length; i++) n = (n * 31 + h.charCodeAt(i)) % 1000003; return ADJ[n % ADJ.length] + ' ' + ANI[Math.floor(n / 12) % ANI.length] + ' ' + (10 + Math.floor(n / 192) % 90); }
function ss_() {
  var id = props_().getProperty('SS'), ss = null; if (id) try { ss = SpreadsheetApp.openById(id); } catch (e) { }
  if (!ss) { ss = SpreadsheetApp.create('GuruPlan_potti'); props_().setProperty('SS', ss.getId()); } return ss;
}
function tab_(name, head) { var ss = ss_(), sh = ss.getSheetByName(name); if (!sh) { sh = ss.insertSheet(name); sh.appendRow(head); sh.setFrozenRows(1); } return sh; }
var PLAY = ['time', 'day', 'grade', 'id', 'nick', 'correct', 'secs', 'flag'];
function plays_(day) { return tab_('p_' + day.slice(0, 7).replace('-', '_'), PLAY); }
function rows_(sh) { var n = sh.getLastRow(); return n > 1 ? sh.getRange(2, 1, n - 1, sh.getLastColumn()).getValues() : []; }
function dstr_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v).replace(/^'/, ''); }
function locked_(f) { var l = LockService.getScriptLock(); l.waitLock(20000); try { return f(); } finally { l.releaseLock(); } }
function grade_(g) { g = +g; if (!(g >= 3 && g <= 11)) throw new Error('grade'); return g; }

/* ---------- the daily challenge ---------- */
function key_(g, day) {
  var c = CacheService.getScriptCache(), k = 'k' + g + day, v = c.get(k); if (v) return JSON.parse(v);
  var r = UrlFetchApp.fetch(SITE + 'data/daily/g' + ('0' + g).slice(-2) + '.json?d=' + day, { muteHttpExceptions: true }); if (r.getResponseCode() !== 200) throw new Error('noday');
  var q = JSON.parse(r.getContentText()).days[day]; if (!q) throw new Error('noday'); v = q.map(function (x) { return x.a; }); c.put(k, JSON.stringify(v), 21600); return v;
}
function start_(p) {
  var g = grade_(p.g), now = Date.now(), day = day_(now), h = pid_(p); key_(g, day);
  var had = rows_(plays_(day)).filter(function (r) { return r[3] === h && +r[2] === g && dstr_(r[1]) === day; })[0];
  if (had) return { ok: false, e: 'done', correct: +had[5], secs: +had[6], nick: had[4] };
  return { ok: true, day: day, nick: nick_(h), tk: ticket_(['d', g, day, h, now]) };
}
function finish_(p) {
  var a = read_(p.tk, 'd'), g = +a[1], day = a[2], h = a[3], now = Date.now(), secs = Math.round((now - +a[4]) / 1000), K = key_(g, day), A = p.ans; if (pid_(p) !== h) throw new Error('ticket');
  if (!Array.isArray(A) || A.length !== K.length) throw new Error('answers'); if (secs > 1800 || day_(now) !== day && secs > 900) return { ok: false, e: 'late' };
  var ok = K.map(function (k, i) { return A[i] === k; }), n = ok.filter(Boolean).length;
  return locked_(function () {
    var sh = plays_(day); if (rows_(sh).some(function (r) { return r[3] === h && +r[2] === g && dstr_(r[1]) === day; })) return { ok: false, e: 'done' };
    var pl = tab_('players', ['id', 'grade', 'since']), P = rows_(pl), at = -1, flag = ''; P.some(function (r, i) { if (r[0] === h) { at = i; return true; } });
    if (at < 0) pl.appendRow(["'" + h, g, new Date(now)]); else if (+P[at][1] !== g) { if (now - new Date(P[at][2]).getTime() < 30 * 864e5) flag = 'grade'; else pl.getRange(at + 2, 2, 1, 2).setValues([[g, new Date(now)]]); }
    if (!flag && secs < n * 2.5) flag = 'fast';
    sh.appendRow([new Date(now), "'" + day, g, "'" + h, nick_(h), n, secs, flag]); CacheService.getScriptCache().removeAll(['b' + g + 'd' + day, 'b' + g + 'w' + day, 'b' + g + 'm' + day]);
    return { ok: true, correct: n, of: K.length, secs: secs, nick: nick_(h), flag: flag };
  });
}
/* w: d = today, w = this week (from Monday), m = this month. Points: 10 a right answer; equal points: the quicker one first */
function board_(p) {
  var g = grade_(p.g), w = { d: 'd', w: 'w', m: 'm' }[p.w] || 'd', now = Date.now(), day = day_(now), c = CacheService.getScriptCache(), k = 'b' + g + w + day, L = c.get(k);
  if (L) L = JSON.parse(L); else {
    var from = day; if (w === 'm') from = day.slice(0, 8) + '01'; if (w === 'w') { var u = +Utilities.formatDate(new Date(now), TZ, 'u'); from = day_(now - (u - 1) * 864e5); }
    var R = rows_(plays_(day)); if (from.slice(0, 7) !== day.slice(0, 7)) R = R.concat(rows_(plays_(from)));
    var S = {}; R.forEach(function (r) { var d = dstr_(r[1]); if (+r[2] !== g || r[7] || d < from || d > day) return; var s = S[r[3]] = S[r[3]] || { h: r[3], n: r[4], p: 0, s: 0, d: 0 }; s.p += r[5] * 10; s.s += +r[6]; s.d++; });
    L = Object.keys(S).map(function (x) { return S[x]; }).sort(function (a, b) { return b.p - a.p || a.s - b.s; }).slice(0, 500); try { c.put(k, JSON.stringify(L), 60); } catch (e) { }
  }
  var me = 0, h = p.pid ? pid_(p) : ''; L.some(function (x, i) { if (x.h === h) { me = i + 1; return true; } });
  return { ok: true, day: day, total: L.length, me: me, my: me ? { p: L[me - 1].p, s: L[me - 1].s, d: L[me - 1].d } : null, nick: h ? nick_(h) : '', top: L.slice(0, 20).map(function (x) { return { n: x.n, p: x.p, s: x.s, d: x.d, me: x.h === h ? 1 : 0 }; }) };
}

/* ---------- puzzle games for everyone: the server gives the seed, plays the moves again (GPCore, below) and works out the score ---------- */
var GAM = ['time', 'day', 'game', 'level', 'id', 'nick', 'score', 'secs', 'flag'];
function games_(day) { return tab_('g_' + day.slice(0, 7).replace('-', '_'), GAM); }
function gl_(p) { var g = String(p.g || ''), l = +p.l; if (!Object.prototype.hasOwnProperty.call(GPCore.LV, g) || GPCore.LV[g].indexOf(l) < 0) throw new Error('game'); return [g, l]; }
function gstart_(p) { var x = gl_(p), seed = Math.floor(Math.random() * 4294967295) + 1; return { ok: true, seed: seed, tk: ticket_(['g', x[0], x[1], seed, pid_(p), Date.now()]) }; }
function gend_(p) {
  var a = read_(p.tk, 'g'), g = a[1], l = +a[2], h = a[4], now = Date.now(), secs = Math.round((now - +a[5]) / 1000), day = day_(now); if (pid_(p) !== h) throw new Error('ticket'); if (secs > 7200) return { ok: false, e: 'late' };
  var c = GPCore.check(g, +a[3], l, p.log, secs); if (!(c.s >= 0)) return { ok: false, e: 'moves' }; var flag = c.fast ? 'fast' : '';
  return locked_(function () {
    var ca = CacheService.getScriptCache(), k = 't' + sign_(p.tk); if (ca.get(k)) return { ok: false, e: 'done' }; ca.put(k, '1', 7300);
    var sh = games_(day), R = rows_(sh), at = -1; R.some(function (r, i) { if (r[4] === h && r[2] === g && +r[3] === l && dstr_(r[1]) === day && !r[8]) { at = i; return true; } });   // one row a day: the best
    if (flag) sh.appendRow([new Date(now), "'" + day, g, l, "'" + h, nick_(h), c.s, secs, flag]);
    else if (at < 0) sh.appendRow([new Date(now), "'" + day, g, l, "'" + h, nick_(h), c.s, secs, '']); else if (c.s > +R[at][6]) sh.getRange(at + 2, 7, 1, 2).setValues([[c.s, secs]]);
    ca.removeAll(['q' + g + l + 'd' + day, 'q' + g + l + 'w' + day, 'q' + g + l + 'm' + day]); return { ok: true, score: c.s, secs: secs, nick: nick_(h), flag: flag };
  });
}
function gboard_(p) {   // the best game of each player in the time asked for
  var x = gl_(p), w = { d: 'd', w: 'w', m: 'm' }[p.w] || 'w', now = Date.now(), day = day_(now), c = CacheService.getScriptCache(), k = 'q' + x[0] + x[1] + w + day, L = c.get(k);
  if (L) L = JSON.parse(L); else {
    var from = day; if (w === 'm') from = day.slice(0, 8) + '01'; if (w === 'w') from = day_(now - (+Utilities.formatDate(new Date(now), TZ, 'u') - 1) * 864e5);
    var R = rows_(games_(day)); if (from.slice(0, 7) !== day.slice(0, 7)) R = R.concat(rows_(games_(from))); var S = {};
    R.forEach(function (r) { var d = dstr_(r[1]); if (r[2] !== x[0] || +r[3] !== x[1] || r[8] || d < from || d > day) return; var s = S[r[4]]; if (!s || +r[6] > s.p) S[r[4]] = { h: r[4], n: r[5], p: +r[6], s: +r[7] }; });
    L = Object.keys(S).map(function (y) { return S[y]; }).sort(function (a, b) { return b.p - a.p || a.s - b.s; }).slice(0, 500); try { c.put(k, JSON.stringify(L), 60); } catch (e) { }
  }
  var me = 0, h = p.pid ? pid_(p) : ''; L.some(function (y, i) { if (y.h === h) { me = i + 1; return true; } });
  return { ok: true, total: L.length, me: me, my: me ? { p: L[me - 1].p, s: L[me - 1].s } : null, top: L.slice(0, 20).map(function (y) { return { n: y.n, p: y.p, s: y.s, me: y.h === h ? 1 : 0 }; }) };
}

/* ---------- a teacher's class competition: the answers stay here ---------- */
var CON = ['code', 'made', 'grade', 'subject', 'title', 'mins', 'until', 'owner', 'qs', 'key'], ENT = ['time', 'code', 'no', 'device', 'correct', 'secs', 'answers', 'flag'];
function con_(code) { code = String(code || '').toUpperCase(); if (!/^[A-Z2-9]{6}$/.test(code)) throw new Error('code'); var r = rows_(tab_('contests', CON)).filter(function (x) { return x[0] === code; })[0]; if (!r) throw new Error('code'); return r; }
function txt_(s, n) { s = String(s == null ? '' : s).slice(0, n); return /^[=+\-@]/.test(s) ? "'" + s : s; }
function make_(p) {
  var g = +p.g, Q = p.qs; if (!(g >= 1 && g <= 13) || !Array.isArray(Q) || Q.length < 3 || Q.length > 30) throw new Error('questions'); var K = [];
  Q = Q.map(function (q) { var o = (q.o || []).map(function (x) { return String(x).slice(0, 300); }), a = +q.a; if (!q.q || o.length < 2 || o.length > 6 || !(a >= 0 && a < o.length)) throw new Error('questions'); K.push(a); return { q: String(q.q).slice(0, 900), o: o }; });
  var J = JSON.stringify(Q); if (J.length > 48000) throw new Error('long');
  return locked_(function () {
    var sh = tab_('contests', CON), have = rows_(sh).map(function (r) { return r[0]; }), code, A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; do { code = ''; while (code.length < 6) code += A.charAt(Math.floor(Math.random() * A.length)); } while (have.indexOf(code) >= 0);
    var days = Math.max(1, Math.min(14, +p.days || 1)), until = Date.now() + days * 864e5; sh.appendRow(["'" + code, new Date(), g, txt_(p.s, 60), txt_(p.title, 80), Math.max(2, Math.min(120, +p.mins || 10)), until, "'" + pid_(p), "'" + J, "'" + JSON.stringify(K)]);
    return { ok: true, code: code, until: until };
  });
}
function pub_(r) { return { ok: true, code: r[0], g: +r[2], s: r[3], title: r[4], mins: +r[5], until: +r[6], n: JSON.parse(String(r[9]).replace(/^'/, '')).length, over: Date.now() > +r[6] }; }
function open_(p) { return pub_(con_(p.code)); }
function no_(p) { var n = +p.no; if (!(n >= 1 && n <= 99) || n % 1) throw new Error('number'); return n; }
function entry_(code, n, h) { return rows_(tab_('entries', ENT)).filter(function (r) { return r[1] === code && r[7] !== 'no' && (+r[2] === n || r[3] === h); })[0]; }
function begin_(p) {
  var r = con_(p.code), n = no_(p), h = pid_(p); if (Date.now() > +r[6]) return { ok: false, e: 'over' }; if (entry_(r[0], n, h)) return { ok: false, e: 'done' };
  var o = pub_(r); o.qs = JSON.parse(String(r[8]).replace(/^'/, '')); o.tk = ticket_(['c', r[0], n, h, Date.now()]); return o;
}
function submit_(p) {
  var a = read_(p.tk, 'c'), r = con_(a[1]), n = +a[2], h = a[3], K = JSON.parse(String(r[9]).replace(/^'/, '')), A = p.ans, secs = Math.round((Date.now() - +a[4]) / 1000); if (pid_(p) !== h) throw new Error('ticket'); if (!Array.isArray(A) || A.length !== K.length) throw new Error('answers');
  if (secs > +r[5] * 60 + 60) return { ok: false, e: 'late' }; var c = K.filter(function (k, i) { return A[i] === k; }).length;
  return locked_(function () { if (entry_(r[0], n, h)) return { ok: false, e: 'done' }; tab_('entries', ENT).appendRow([new Date(), "'" + r[0], n, "'" + h, c, secs, JSON.stringify(A), secs < c * 2.5 ? 'fast' : '']); return { ok: true, correct: c, of: K.length, secs: secs, right: K }; });
}
/* the class list: for the teacher who made it, and for a pupil who has played */
function result_(p) {
  var r = con_(p.code), h = pid_(p), own = r[7] === h, E = rows_(tab_('entries', ENT)).filter(function (x) { return x[1] === r[0] && x[7] !== 'no'; }), mine = E.filter(function (x) { return x[3] === h; })[0]; if (!own && !mine) throw new Error('notyet');
  var L = E.filter(function (x) { return own || !x[7]; }).sort(function (a, b) { return b[4] - a[4] || a[5] - b[5]; }).map(function (x) { return { no: +x[2], c: +x[4], s: +x[5], f: own ? x[7] : '', me: x[3] === h ? 1 : 0 }; }), o = pub_(r); o.list = L; o.own = own ? 1 : 0;
  if (own) { var K = JSON.parse(String(r[9]).replace(/^'/, '')); o.per = K.map(function (k, i) { return E.filter(function (x) { return JSON.parse(x[6])[i] === k; }).length; }); o.qs = JSON.parse(String(r[8]).replace(/^'/, '')).map(function (q) { return q.q; }); }
  return o;
}
function drop_(p) {   // the teacher removes an entry (wrong number, somebody else played) → that number may play again
  var r = con_(p.code), n = no_(p); if (r[7] !== pid_(p)) throw new Error('owner');
  return locked_(function () { var sh = tab_('entries', ENT); rows_(sh).forEach(function (x, i) { if (x[1] === r[0] && +x[2] === n) sh.getRange(i + 2, 8).setValue('no'); }); return { ok: true }; });
}

/* ==== GPCore: js/arcade-core.js, copied by tools/make_endpoint.py – do not edit here ==== */
/* GuruPlan – the rules of the puzzle games, without any screen. The SAME text stands at the end of tools/potti_endpoint.gs:
   the phone plays from a seed and keeps a log of moves; the server plays the log again and works out the score. Change both together
   (tools/make_endpoint.py does it). check() returns the score, or -1 if the log is not a real game. */
var GPCore = (function () {
  function rng(s) { s = s >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = imul(t ^ (t >>> 15), t | 1); t ^= t + imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function imul(a, b) { var ah = (a >>> 16) & 0xffff, al = a & 0xffff, bh = (b >>> 16) & 0xffff, bl = b & 0xffff; return ((al * bl) + (((ah * bl + al * bh) << 16) >>> 0) | 0); }
  function int(r, n) { return Math.floor(r() * n); }
  function mix(r, a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = int(r, i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }
  function graph(w) { return String(w).match(/[\u0B85-\u0BB9][\u0BBE-\u0BCD\u0BD7]*/g) || []; }
  function same(a, b) { return a.length === b.length && a.every(function (x, i) { return x === b[i]; }); }

  /* words with a clue: general school vocabulary, all grades */
  var W = [['ஒளித்தொகுப்பு', 'தாவரம் உணவு தயாரிக்கும் செயன்முறை'], ['ஆவியாதல்', 'திரவம் வாயுவாக மாறுதல்'], ['ஒடுங்கல்', 'வாயு திரவமாக மாறுதல்'], ['காந்தம்', 'இரும்பை ஈர்க்கும் பொருள்'], ['வெப்பமானி', 'வெப்பநிலையை அளக்கும் கருவி'], ['அம்பியர்', 'மின்னோட்டத்தின் அலகு'], ['நியூட்டன்', 'விசையின் அலகு'], ['இதயம்', 'குருதியைப் பாய்ச்சும் அங்கம்'], ['சிறுநீரகம்', 'குருதியை வடிகட்டும் அங்கம்'], ['நுரையீரல்', 'சுவாசத்துக்கான அங்கம்'],
    ['மகரந்தம்', 'பூவின் கேசரத்தில் உள்ள தூள்'], ['பாசில்', 'பாறையில் பதிந்த பழங்கால உயிரின் எச்சம்'], ['செவ்வாய்', 'சிவப்புக் கோள்'], ['வியாழன்', 'சூரியத் தொகுதியின் மிகப் பெரிய கோள்'], ['கிரகணம்', 'சூரியன் அல்லது சந்திரன் மறைக்கப்படுதல்'], ['ஒட்சிசன்', 'எரிவதற்கு உதவும் வாயு'], ['இரும்பு', 'துருப்பிடிக்கும் உலோகம்'], ['முக்கோணி', 'மூன்று பக்கங்களைக் கொண்ட தளவுரு'], ['செவ்வகம்', 'நான்கு செங்கோணங்களைக் கொண்ட தளவுரு'], ['விட்டம்', 'வட்டத்தின் மையத்தினூடாகச் செல்லும் நாண்'],
    ['சுற்றளவு', 'உருவைச் சுற்றியுள்ள மொத்த நீளம்'], ['பரப்பளவு', 'உரு மூடும் இடத்தின் அளவு'], ['பின்னம்', 'முழுமையின் பகுதியைக் காட்டும் எண்'], ['சதவீதம்', 'நூற்றுக்கு எவ்வளவு என்பது'], ['இடையம்', 'வரிசைப்படுத்திய தரவின் நடுப் பெறுமானம்'], ['நிகழ்தகவு', 'ஒன்று நடப்பதற்கான வாய்ப்பின் அளவு'], ['சமன்பாடு', 'இரு பக்கமும் சமமான கூற்று'], ['நதி', 'கடலைச் சேரும் நீரோட்டம்'], ['தீவு', 'நான்கு பக்கமும் நீரால் சூழப்பட்ட நிலம்'], ['மகாவலி', 'இலங்கையின் மிக நீண்ட கங்கை'],
    ['பருத்தித்துறை', 'இலங்கையின் வட முனை'], ['தேயிலை', 'மலைநாட்டின் முக்கிய ஏற்றுமதிப் பயிர்'], ['இறப்பர்', 'பாலிலிருந்து பெறும் நெகிழும் பொருள்'], ['பருவக்காற்று', 'பருவத்துக்கேற்பத் திசை மாறும் காற்று'], ['சீகிரியா', 'காசியப்பனின் குன்றுக் கோட்டை'], ['பொலனறுவை', 'பராக்கிரமபாகுவின் தலைநகர்'], ['அரசியலமைப்பு', 'நாட்டின் அடிப்படைச் சட்டம்'], ['வாக்குரிமை', 'தேர்தலில் பங்குபற்றும் உரிமை'], ['திருக்குறள்', 'வள்ளுவர் இயற்றிய நூல்'], ['பாரதியார்', '«பாப்பாப் பாட்டு» பாடிய கவிஞர்'],
    ['எழுவாய்', 'வாக்கியத்தில் செயலைச் செய்பவர்'], ['பயனிலை', 'வாக்கியத்தை முடிக்கும் சொல்'], ['உவமை', 'ஒன்றை இன்னொன்றுடன் ஒப்பிடல்'], ['கணினி', 'தரவைச் செயற்படுத்தும் சாதனம்'], ['விசைப்பலகை', 'எழுத்துகளை உள்ளிடும் சாதனம்'], ['மென்பொருள்', 'கணினிக்கான கட்டளைகளின் தொகுதி'], ['இணையம்', 'உலகளாவிய வலையமைப்பு'], ['கடவுச்சொல்', 'கணக்கைப் பாதுகாக்கும் இரகசியச் சொல்'], ['புரதம்', 'உடல் வளர்ச்சிக்குத் தேவையான போசணை'], ['காபோவைதரேற்று', 'உடலுக்குச் சக்தி தரும் போசணை']];
  /* year, event (well-known dates only) */
  var E = [[1505, 'போர்த்துக்கேயர் இலங்கைக்கு வருகை'], [1656, 'ஒல்லாந்தர் கொழும்பைக் கைப்பற்றல்'], [1796, 'பிரித்தானியர் கரையோரத்தைக் கைப்பற்றல்'], [1815, 'கண்டி ஒப்பந்தம்'], [1848, 'மாத்தளைக் கிளர்ச்சி'], [1931, 'டொனமூர் அரசியலமைப்பு'], [1945, 'இலங்கையில் இலவசக் கல்வி'], [1948, 'இலங்கை சுதந்திரம் பெறல்'], [1972, 'இலங்கை குடியரசாதல்'], [1978, 'இலங்கையின் இரண்டாம் குடியரசு அரசியலமைப்பு'],
    [1070, 'முதலாம் விஜயபாகு சோழரை வெளியேற்றல்'], [1215, 'மக்னா கார்ட்டா'], [1492, 'கொலம்பசு அமெரிக்காவை அடைதல்'], [1776, 'அமெரிக்க சுதந்திரப் பிரகடனம்'], [1789, 'பிரெஞ்சுப் புரட்சி தொடங்கல்'], [1876, 'தொலைபேசி கண்டுபிடிப்பு'], [1903, 'முதல் வானூர்திப் பறப்பு'], [1914, 'முதலாம் உலகப் போர் தொடங்கல்'], [1939, 'இரண்டாம் உலகப் போர் தொடங்கல்'], [1957, 'முதல் செயற்கைக் கோள் ஏவப்படல்'], [1969, 'மனிதன் சந்திரனில் இறங்கல்'], [2004, 'இந்து சமுத்திர சுனாமி']];
  var FILL = ['க', 'கு', 'ட', 'த', 'தி', 'ப', 'பு', 'ம', 'மா', 'ர', 'ரு', 'ல', 'லை', 'வ', 'வி', 'ன', 'ந', 'ச', 'சி', 'ள', 'ண', 'ற', 'று', 'ய', 'க்', 'ம்', 'ல்', 'ன்', 'ர்', 'த்'];

  var G = {};
  /* 4×4 tiles that double; log = string of 0 up 1 right 2 down 3 left */
  G.dbl = {
    make: function (seed) { var r = rng(seed), s = { b: range(16).map(function () { return 0; }), score: 0, r: r }; G.dbl.add(s); G.dbl.add(s); return s; },
    add: function (s) { var f = []; s.b.forEach(function (v, i) { if (!v) f.push(i); }); if (!f.length) return -1; var k = f[int(s.r, f.length)]; s.b[k] = s.r() < 0.9 ? 2 : 4; return k; },
    move: function (s, d) {   // changes s; returns {gain, merged:[cells], add} or null if nothing moves
      var n = s.b.slice(), gain = 0, m = [], ok = false, i, j;
      for (i = 0; i < 4; i++) { var idx = range(4).map(function (j) { return d === 0 ? j * 4 + i : d === 2 ? (3 - j) * 4 + i : d === 3 ? i * 4 + j : i * 4 + 3 - j; }), v = idx.map(function (k) { return s.b[k]; }).filter(Boolean), o = []; for (j = 0; j < v.length; j++) { if (v[j] === v[j + 1]) { o.push(v[j] * 2); gain += v[j] * 2; m.push(idx[o.length - 1]); j++; } else o.push(v[j]); } for (j = 0; j < 4; j++) { n[idx[j]] = o[j] || 0; if (n[idx[j]] !== s.b[idx[j]]) ok = true; } }
      if (!ok) return null; s.b = n; s.score += gain; return { gain: gain, merged: m, add: G.dbl.add(s) };
    },
    over: function (s) { return s.b.every(function (v, i) { return v && (i % 4 === 3 || s.b[i + 1] !== v) && (i > 11 || s.b[i + 4] !== v); }); },
    check: function (seed, l, log) { if (typeof log !== 'string' || !/^[0-3]{1,20000}$/.test(log)) return -1; var s = G.dbl.make(seed); for (var i = 0; i < log.length; i++) if (!G.dbl.move(s, +log[i])) return -1; return s.score; }, pace: 0.09
  };
  /* sudoku 6 (2×3) or 9 (3×3); the solution comes straight from the seed */
  G.sud = {
    sol: function (seed, l) { var n = l === 9 ? 9 : 6, bh = n === 9 ? 3 : 2, bw = 3, r = rng(seed), ord = function (g, k) { return [].concat.apply([], mix(r, range(k)).map(function (b) { return mix(r, range(g)).map(function (x) { return b * g + x; }); })); }, R = ord(bh, n / bh), C = ord(bw, n / bw), D = mix(r, range(n)), o = []; R.forEach(function (a) { C.forEach(function (c) { o.push(D[(bw * (a % bh) + Math.floor(a / bh) + c) % n] + 1); }); }); return o; },
    count: function (b, n, bh, lim) { var best = -1, bo = null, i, v; for (i = 0; i < b.length; i++) if (!b[i]) { var o = []; for (v = 1; v <= n; v++) if (G.sud.fits(b, i, v, n, bh)) o.push(v); if (!bo || o.length < bo.length) { best = i; bo = o; } if (!o.length) return 0; } if (best < 0) return 1; var t = 0; for (i = 0; i < bo.length && t < lim; i++) { b[best] = bo[i]; t += G.sud.count(b, n, bh, lim - t); } b[best] = 0; return t; },
    fits: function (b, i, v, n, bh) { var r = Math.floor(i / n), c = i % n, k; for (k = 0; k < n; k++) if (b[r * n + k] === v || b[k * n + c] === v) return false; var r0 = r - r % bh, c0 = c - c % 3; for (k = 0; k < n; k++) if (b[(r0 + Math.floor(k / 3)) * n + c0 + k % 3] === v) return false; return true; },
    make: function (seed, l) { var s = G.sud.sol(seed, l), n = l === 9 ? 9 : 6, bh = n === 9 ? 3 : 2, b = s.slice(), left = n === 9 ? 45 : 20; mix(rng(seed ^ 77), range(n * n)).forEach(function (i) { if (!left) return; var v = b[i]; b[i] = 0; if (G.sud.count(b.slice(), n, bh, 2) !== 1) b[i] = v; else left--; }); return { n: n, bh: bh, given: b, sol: s }; },
    check: function (seed, l, log, secs) { return Array.isArray(log) && same(log, G.sud.sol(seed, l)) ? (l === 9 ? Math.max(300, 3000 - secs * 2) : Math.max(100, 1000 - secs * 2)) : -1; }, min: { 6: 18, 9: 60 }
  };
  /* numbers slide into the gap; log = tapped cells */
  G.sld = {
    make: function (seed, l) { var n = l === 4 ? 4 : 3, r = rng(seed), b; do { b = mix(r, range(n * n)); var inv = 0; b.forEach(function (x, i) { b.slice(i + 1).forEach(function (y) { if (x && y && x > y) inv++; }); }); var row = n - Math.floor(b.indexOf(0) / n), good = n % 2 ? inv % 2 === 0 : (inv + row) % 2 === 1; if (!good) { var p = b[0] && b[1] ? [0, 1] : [n * n - 2, n * n - 1], t = b[p[0]]; b[p[0]] = b[p[1]]; b[p[1]] = t; } } while (G.sld.done({ b: b, n: n })); return { n: n, b: b }; },
    tap: function (s, i) { var z = s.b.indexOf(0), n = s.n; if (!(i >= 0 && i < n * n) || Math.abs(Math.floor(i / n) - Math.floor(z / n)) + Math.abs(i % n - z % n) !== 1) return false; s.b[z] = s.b[i]; s.b[i] = 0; return true; },
    done: function (s) { return s.b.every(function (v, i) { return v === (i + 1) % (s.n * s.n); }); },
    check: function (seed, l, log, secs) { if (!Array.isArray(log) || log.length > 5000) return -1; var s = G.sld.make(seed, l); for (var i = 0; i < log.length; i++) if (!G.sld.tap(s, log[i])) return -1; return G.sld.done(s) ? (l === 4 ? Math.max(200, 3000 - log.length * 4 - secs * 2) : Math.max(50, 1000 - log.length * 5 - secs * 2)) : -1; }, pace: 0.09
  };
  /* lamps: a tap turns the lamp and its neighbours */
  G.lit = {
    make: function (seed, l) { var n = l === 5 ? 5 : 4, r = rng(seed), s = { n: n, b: range(n * n).map(function () { return 0; }) }, k = n === 5 ? 8 : 5; while (!s.b.some(Boolean)) mix(r, range(n * n)).slice(0, k).forEach(function (i) { G.lit.tap(s, i); }); return s; },
    tap: function (s, i) { var n = s.n; if (!(i >= 0 && i < n * n) || i % 1) return false; var c = i % n; [i, i - n, i + n, c ? i - 1 : -1, c < n - 1 ? i + 1 : -1].forEach(function (k) { if (k >= 0 && k < n * n) s.b[k] ^= 1; }); return true; },
    check: function (seed, l, log, secs) { if (!Array.isArray(log) || log.length > 2000) return -1; var s = G.lit.make(seed, l); for (var i = 0; i < log.length; i++) if (!G.lit.tap(s, log[i])) return -1; return s.b.some(Boolean) ? -1 : l === 5 ? Math.max(150, 2000 - log.length * 12 - secs * 2) : Math.max(50, 1000 - log.length * 12 - secs * 2); }, pace: 0.1
  };
  /* word search 8×8, six words; log = [[from, to], …] */
  G.wrd = {
    make: function (seed) {
      var n = 8, D = [[0, 1], [1, 0], [1, 1], [1, -1]];
      for (var t = 0; ; t++) { var r = rng(seed + t * 7919), g = range(n * n).map(function () { return ''; }), P = [], L = mix(r, range(W.length)).filter(function (i) { var k = graph(W[i][0]).length; return k >= 3 && k <= 7; });
        while (P.length < 6 && L.length) { var i = L.pop(), w = graph(W[i][0]), ok = false; for (var a = 0; a < 40 && !ok; a++) { var d = D[int(r, 4)], y = int(r, n), x = int(r, n), ey = y + d[0] * (w.length - 1), ex = x + d[1] * (w.length - 1); if (ey >= n || ex >= n || ex < 0) continue; if (w.every(function (c, k) { var v = g[(y + d[0] * k) * n + x + d[1] * k]; return !v || v === c; })) { w.forEach(function (c, k) { g[(y + d[0] * k) * n + x + d[1] * k] = c; }); P.push({ w: W[i][0], c: W[i][1], a: y * n + x, b: ey * n + ex, k: w.length }); ok = true; } } }
        if (P.length === 6) return { n: n, g: g.map(function (c) { return c || FILL[int(r, FILL.length)]; }), words: P }; }
    },
    line: function (n, a, b) { var y = Math.floor(b / n) - Math.floor(a / n), x = b % n - a % n, k = Math.max(Math.abs(x), Math.abs(y)); if (!k || x && y && Math.abs(x) !== Math.abs(y)) return [a]; return range(k + 1).map(function (i) { return a + i * (y / k * n + x / k); }); },
    check: function (seed, l, log, secs) { if (!Array.isArray(log) || log.length > 6) return -1; var s = G.wrd.make(seed), hit = {}; log.forEach(function (p) { s.words.forEach(function (w, i) { if (p && (p[0] === w.a && p[1] === w.b || p[0] === w.b && p[1] === w.a)) hit[i] = 1; }); }); return Object.keys(hit).length === 6 ? Math.max(200, 1200 - secs * 4) : -1; }, min: { 1: 8 }
  };
  /* letters to order: eight words, 150 s; log = the words made ('' = passed) */
  G.jum = {
    make: function (seed) { var r = rng(seed), L = mix(r, range(W.length)).filter(function (i) { var k = graph(W[i][0]).length; return k >= 3 && k <= 7; }).slice(0, 8); return { q: L.map(function (i) { var g = graph(W[i][0]), m, t = 0; do m = mix(r, g); while (same(m, g) && ++t < 9); return { w: W[i][0], c: W[i][1], g: m }; }) }; },
    check: function (seed, l, log, secs) { if (!Array.isArray(log) || log.length > 8) return -1; var s = G.jum.make(seed), n = 0; log.forEach(function (w, i) { if (w && w === s.q[i].w) n++; }); return n ? n * 100 + (n === 8 ? Math.max(0, 150 - secs) * 3 : 0) : 0; }, min: { 1: 6 }
  };
  /* scales: ax + b = cx + d; the same thing is taken from both pans. log = one string a round: x (one x), 1, 5, d (divide) */
  G.bal = {
    make: function (seed) { var r = rng(seed); return range(5).map(function (i) { var x = 1 + int(r, 9), c = i < 2 ? 0 : 1 + int(r, 3), a = c + 1 + int(r, i < 1 ? 1 : 3), b = 1 + int(r, 8), d = (a - c) * x + b; if (i > 3) { b += 5; d += 5; } return { a: a, b: b, c: c, d: d, x: x }; }); },
    step: function (e, o) { if (o === 'x' && e.a && e.c) { e.a--; e.c--; } else if (o === '1' && e.b >= 1 && e.d >= 1) { e.b--; e.d--; } else if (o === '5' && e.b >= 5 && e.d >= 5) { e.b -= 5; e.d -= 5; } else if (o === 'd' && !e.c && !e.b && e.a > 1) { e.d /= e.a; e.a = 1; } else return false; return true; },
    done: function (e) { return e.a === 1 && !e.b && !e.c; },
    check: function (seed, l, log, secs) { if (!Array.isArray(log) || log.length !== 5) return -1; var E5 = G.bal.make(seed), n = 0; for (var i = 0; i < 5; i++) { if (typeof log[i] !== 'string' || log[i].length > 60) return -1; for (var k = 0; k < log[i].length; k++) { n++; if (!G.bal.step(E5[i], log[i][k])) return -1; } if (!G.bal.done(E5[i])) return -1; } return Math.max(100, 1200 - secs * 4); }, pace: 0.15
  };
  /* which came first: four rounds of five; log = orders of card numbers */
  G.ord = {
    make: function (seed) { var r = rng(seed), L = mix(r, range(E.length)); return range(4).map(function (i) { return L.slice(i * 5, i * 5 + 5).map(function (k) { return { y: E[k][0], t: E[k][1] }; }); }); },
    right: function (R) { return range(5).sort(function (a, b) { return R[a].y - R[b].y; }); },
    check: function (seed, l, log, secs) { if (!Array.isArray(log) || log.length !== 4) return -1; var s = G.ord.make(seed), n = 0; for (var i = 0; i < 4; i++) { var o = log[i]; if (!Array.isArray(o) || !same(o.slice().sort(), range(5))) return -1; G.ord.right(s[i]).forEach(function (k, j) { if (o[j] === k) n++; }); } return n * 50 + (n === 20 ? Math.max(0, 180 - secs) * 2 : 0); }, min: { 1: 10 }
  };
  var LV = { dbl: [1], sud: [6, 9], sld: [3, 4], lit: [4, 5], wrd: [1], jum: [1], bal: [1], ord: [1] };
  /* score of a finished game, and whether it was quicker than a person can be */
  function check(id, seed, l, log, secs) {
    if (!LV.hasOwnProperty(id) || LV[id].indexOf(l) < 0) return { s: -1 }; var s = G[id].check(seed, l, log, secs), n = typeof log === 'string' ? log.length : id === 'bal' && s >= 0 ? log.join('').length : log && log.length || 0;
    return { s: s, fast: !!(G[id].min && secs < G[id].min[l] || G[id].pace && secs < n * G[id].pace) };
  }
  return { G: G, LV: LV, check: check, graph: graph, words: W, events: E };
})();
