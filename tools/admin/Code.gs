/**
 * GuruPlan – Admin / proof-check panel (Google Apps Script web app).
 *
 * Who can enter: Google itself signs the user in. Only people you share the review Sheet with (as Editor) can open the
 * panel and save; everyone else sees «அனுமதி இல்லை». To add a checker: share the Sheet with their Gmail. To remove: unshare.
 *
 * Setup (once, ~3 min) – no IDs to copy:
 *  1. script.google.com → New project → paste this file as Code.gs; File + → HTML → name it «admin», paste admin.html.
 *  2. Deploy → New deployment → Web app → Execute as: «User accessing the web app» → Who has access: «Anyone with Google account» → Deploy.
 *     Open the /exec link once as the OWNER: the review Sheet «GuruPlan_review» is created in the owner's Drive.
 *     (Re-deploy after edits: Manage deployments → ✎ → New version.)
 *  3. Admins (ADMINS below) get both Sheets shared automatically on the owner's next visit. Other checkers: share «GuruPlan_review» (Editor) by hand.
 * The Sheets are found by name AND owner (OWNER below), so a stranger cannot get in by making a Sheet of the same name.
 * (SHEET_ID / STATS_ID may still be set by hand; then they are used as they are.)
 * Results: sheet «reviews» – time, email, grade, subject, level, period, file, verdict (ok / fix), note.
 */
var OWNER = 'agniwill@gmail.com';
var ADMINS = ['hfareej@gmail.com'];   // more admins: add their Gmail here; the owner's next visit shares both Sheets with them (Editor)
var SHEET_ID = '';
var STATS_ID = '';
function byName_(name) {   // a Sheet of this name owned by OWNER that this user can open (own Drive or shared with them)
  var it = DriveApp.searchFiles("title = '" + name + "' and '" + OWNER + "' in owners and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false");
  return it.hasNext() ? SpreadsheetApp.openById(it.next().getId()) : null;
}
var SITE = 'https://agniwill-lgtm.github.io/guruplan.lk/';

function doGet() {
  return HtmlService.createHtmlOutputFromFile('admin').setTitle('GuruPlan – சரிபார்ப்பு')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function sheet_() {
  var ss = SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : byName_('GuruPlan_review');   // no access → «அனுமதி இல்லை»
  if (!ss) {
    if ((Session.getActiveUser().getEmail() || '').toLowerCase() !== OWNER) throw new Error('no access');
    ss = SpreadsheetApp.create('GuruPlan_review');      // first visit by the owner
  }
  var sh = ss.getSheetByName('reviews');
  if (!sh) { sh = ss.insertSheet('reviews'); sh.appendRow(['time', 'email', 'grade', 'subject', 'level', 'period', 'file', 'verdict', 'note']); sh.setFrozenRows(1); }
  return sh;
}

/* owner's visit: make sure every admin can open both Sheets (Google may email them a «shared with you» note once) */
function shareAdmins_(review) {
  var sheets = [review, byName_('GuruPlan_shared_log')].filter(Boolean);
  sheets.forEach(function (ss) {
    var have = ss.getEditors().map(function (u) { return (u.getEmail() || '').toLowerCase(); });
    ADMINS.forEach(function (a) { a = String(a).trim().toLowerCase(); if (a && have.indexOf(a) < 0) { try { ss.addEditor(a); } catch (e) { } } });
  });
}
/* who is this, and may they review?  {email, ok, site, reviews:{ "<file>~<i>": {v, note, by, t} }} */
function whoami() {
  var email = Session.getActiveUser().getEmail() || '';
  try {
    var sh = sheet_(), v = sh.getDataRange().getValues(), out = {};
    if (email.toLowerCase() === OWNER) { try { shareAdmins_(sh.getParent()); } catch (e) { } }
    for (var i = 1; i < v.length; i++) { var k = v[i][6] + '~' + v[i][5]; out[k] = { v: v[i][7], note: v[i][8], by: v[i][1], t: v[i][0] instanceof Date ? v[i][0].toISOString() : String(v[i][0]) }; }
    return { email: email, ok: true, site: SITE, reviews: out };
  } catch (e) {
    return { email: email, ok: false, site: SITE, error: String(e).slice(0, 160) };
  }
}

/* r = {grade, subject, level, period, file, verdict:'ok'|'fix', note} */
function saveReview(r) {
  var email = Session.getActiveUser().getEmail() || '';
  if (!r || !r.file || !/^(ok|fix)$/.test(r.verdict)) throw new Error('தவறான தரவு');
  var clean = function (s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').slice(0, n || 200); };
  var row = [new Date(), email, clean(r.grade, 4), clean(r.subject, 60), clean(r.level, 20), clean(r.period, 6), clean(r.file, 160), r.verdict, clean(r.note, 1000)];
  if (/^[=+\-@]/.test(row[8])) row[8] = "'" + row[8];   // no formulas from notes
  sheet_().appendRow(row);
  return { ok: true, by: email };
}

/* 📊 users (anonymous daily ping) + 💬 teachers' feedback, from the share endpoint's spreadsheet */
function stats() {
  var ss; try { ss = STATS_ID ? SpreadsheetApp.openById(STATS_ID) : byName_('GuruPlan_shared_log'); } catch (e) { ss = null; }
  if (!ss) return { ok: false, error: '«GuruPlan_shared_log» இன்னும் இல்லை (முதல் கருத்து / பயனர் வந்ததும் தானாக உருவாகும்) அல்லது உங்களுடன் பகிரப்படவில்லை' };
  var now = Date.now(), day = 864e5, u = ss.getSheetByName('users'), f = ss.getSheetByName('feedback');
  var res = { ok: true, total: 0, d1: 0, d7: 0, d30: 0, newWeek: 0, grade: {}, subject: {}, role: {}, ver: {}, feedback: [] };
  if (u) u.getDataRange().getValues().slice(1).forEach(function (r) {
    if (!r[0]) return; res.total++;
    var last = r[2] instanceof Date ? r[2].getTime() : 0, first = r[1] instanceof Date ? r[1].getTime() : 0;
    if (now - last < day) res.d1++; if (now - last < 7 * day) res.d7++; if (now - last < 30 * day) res.d30++; if (now - first < 7 * day) res.newWeek++;
    if (now - last >= 30 * day) return;   // the breakdowns count active devices (last 30 days)
    String(r[4] || '').split(',').filter(String).forEach(function (g) { res.grade[g] = (res.grade[g] || 0) + 1; });
    String(r[5] || '').split(' | ').filter(String).forEach(function (s) { res.subject[s] = (res.subject[s] || 0) + 1; });
    res.role[r[6] || '?'] = (res.role[r[6] || '?'] || 0) + 1; res.ver[r[7] || '?'] = (res.ver[r[7] || '?'] || 0) + 1;
  });
  if (f) { var v = f.getDataRange().getValues(); for (var i = v.length - 1; i >= 1 && res.feedback.length < 300; i--) { var r = v[i];
    res.feedback.push({ row: i + 1, t: r[0] instanceof Date ? r[0].toISOString() : String(r[0]), cat: r[2], text: r[3], name: r[4], contact: r[5], grades: r[6], subjects: r[7], screen: r[8], ver: r[9], status: r[10] || 'new', reply: r[11] || '' }); } }
  return res;
}
function setFeedback(row, status, reply) {
  if (!/^(new|seen|done)$/.test(status)) throw new Error('status');
  var ss = STATS_ID ? SpreadsheetApp.openById(STATS_ID) : byName_('GuruPlan_shared_log'), sh = ss && ss.getSheetByName('feedback'); row = +row;
  if (!sh || row < 2 || row > sh.getLastRow()) throw new Error('row');
  var rp = String(reply == null ? '' : reply).replace(/[\u0000-\u001f]/g, ' ').slice(0, 500); if (/^[=+\-@]/.test(rp)) rp = "'" + rp;
  sh.getRange(row, 11, 1, 2).setValues([[status, rp]]);
  return { ok: true, by: Session.getActiveUser().getEmail() || '' };
}
