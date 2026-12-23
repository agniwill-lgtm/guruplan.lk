/**
 * GuruPlan – Admin / proof-check panel (Google Apps Script web app).
 *
 * Who can enter: Google itself signs the user in. Only people you share the review Sheet with (as Editor) can open the
 * panel and save; everyone else sees «அனுமதி இல்லை». To add a checker: share the Sheet with their Gmail. To remove: unshare.
 *
 * Setup (once, ~5 min):
 *  1. Google Sheets → new sheet «GuruPlan_review». Copy its ID from the address bar (between /d/ and /edit).
 *  2. script.google.com → New project → paste this file as Code.gs; File + → HTML → name it «admin», paste admin.html.
 *  3. Put the Sheet ID below (SHEET_ID).
 *  4. Deploy → New deployment → Web app → Execute as: «User accessing the web app» → Who has access: «Anyone with Google account» → Deploy.
 *     Open the /exec link it gives. (Re-deploy after edits: Manage deployments → ✎ → New version.)
 *  5. Share the Sheet (Editor) with each checker's Gmail.
 * Results: sheet «reviews» – time, email, grade, subject, level, period, file, verdict (ok / fix), note.
 */
var SHEET_ID = 'PUT-YOUR-SHEET-ID-HERE';
var SITE = 'https://agniwill-lgtm.github.io/guruplan.lk/';

function doGet() {
  return HtmlService.createHtmlOutputFromFile('admin').setTitle('GuruPlan – சரிபார்ப்பு')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function sheet_() {
  var ss = SpreadsheetApp.openById(SHEET_ID);           // throws if this user was not given access → «அனுமதி இல்லை»
  var sh = ss.getSheetByName('reviews');
  if (!sh) { sh = ss.insertSheet('reviews'); sh.appendRow(['time', 'email', 'grade', 'subject', 'level', 'period', 'file', 'verdict', 'note']); sh.setFrozenRows(1); }
  return sh;
}

/* who is this, and may they review?  {email, ok, site, reviews:{ "<file>~<i>": {v, note, by, t} }} */
function whoami() {
  var email = Session.getActiveUser().getEmail() || '';
  try {
    var sh = sheet_(), v = sh.getDataRange().getValues(), out = {};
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
