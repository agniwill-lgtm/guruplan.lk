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
    var p = JSON.parse(t), f = { start: start_, finish: finish_, board: board_, make: make_, open: open_, begin: begin_, submit: submit_, result: result_, drop: drop_ }[p.a];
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
