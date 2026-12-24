/**
 * GuruPlan – library inbox («📤 நூலகத்துக்குப் பகிர்»).  Google Apps Script web app, runs in the ADMIN's Google account.
 *
 * Set-up (once, ~5 minutes):
 *   1. script.google.com → New project → name «GuruPlan share» → paste this whole file → 💾 Save.
 *   2. Deploy → New deployment → type «Web app»
 *        Execute as: Me            Who has access: Anyone
 *      → Deploy → allow the permissions (Drive, Sheets) → copy the «Web app URL» (…/exec).
 *   3. Put that URL in js/config.js → shareUrl (or send it to Claude).
 *
 * Each shared lesson file is saved in the admin's Drive folder «GuruPlan_shared/inbox» and one row is added to the sheet
 * «GuruPlan_shared_log» (time, teacher, school, district, grade, subject, levels, topics, note, file link, status = new).
 * Status: «auto» = arrived with the teacher's consent and in the right format → the PC's publish run (publish.py) adds it to
 * the library as a VERSION (பதிப்பு) of that period, credited to the teacher, after the same quality checks as our own lessons.
 * To keep one out, set its status to «no»; «ok» = checked by hand.  Student data is never sent (the app sends lesson JSON only).
 * Also receives (same URL, from every app):
 *   kind «ping»     – once a day per device: random device id, grades, subjects, role, app version → sheet «users» (one row per device).
 *                     No name, school or student data. Teachers can turn it off in ⚙.
 *   kind «feedback» – a teacher's suggestion / bug / lesson correction → sheet «feedback» (status new / seen / done).
 *   The admin panel (tools/admin) reads these two sheets: put this spreadsheet's ID («GuruPlan_shared_log») in its STATS_ID.
 * Re-deploy after pasting a new version: Deploy → Manage deployments → ✎ → Version: New version → Deploy (the URL stays the same).
 */
var ROOT = 'GuruPlan_shared', INBOX = 'inbox', LOG = 'GuruPlan_shared_log', MAX = 1500000;

function folderOf_(name, parent) {
  var it = parent ? parent.getFoldersByName(name) : DriveApp.getFoldersByName(name);
  return it.hasNext() ? it.next() : (parent ? parent.createFolder(name) : DriveApp.createFolder(name));
}
function sheet_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('LOG_ID'), ss;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create(LOG);
    ss.getSheets()[0].appendRow(['received', 'teacher', 'school', 'district', 'grade', 'subject', 'levels', 'periods', 'topics', 'note', 'file', 'status', 'id']);
    DriveApp.getFileById(ss.getId()).moveTo(folderOf_(ROOT));
    props.setProperty('LOG_ID', ss.getId());
  }
  return ss.getSheets()[0];
}
function tab_(name, head) {
  var ss = sheet_().getParent(), sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(head); sh.setFrozenRows(1); }
  return sh;
}
function safe_(s, n) { var v = clean_(s, n); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function ping_(p) {
  var id = clean_(p.id, 40); if (!/^[a-z0-9]{6,40}$/.test(id)) return out_({ ok: false, error: 'id' });
  var sh = tab_('users', ['id', 'first', 'last', 'days', 'grades', 'subjects', 'role', 'ver', 'lang']);
  var now = new Date(), g = (p.grades || []).slice(0, 12).map(Number).join(','), sb = (p.subjects || []).slice(0, 12).map(function (x) { return clean_(x, 40); }).join(' | ');
  var hit = sh.getRange('A:A').createTextFinder(id).matchEntireCell(true).findNext();
  if (hit) { var r = hit.getRow(), d = +sh.getRange(r, 4).getValue() || 0; sh.getRange(r, 3, 1, 7).setValues([[now, d + 1, g, safe_(sb, 400), clean_(p.role, 6), clean_(p.ver, 20), clean_(p.lang, 4)]]); }
  else sh.appendRow([id, now, now, 1, g, safe_(sb, 400), clean_(p.role, 6), clean_(p.ver, 20), clean_(p.lang, 4)]);
  return out_({ ok: true });
}
function feedback_(p) {
  var t = clean_(p.text, 3000); if (t.length < 5) return out_({ ok: false, error: 'empty' });
  tab_('feedback', ['time', 'device', 'category', 'text', 'name', 'contact', 'grades', 'subjects', 'screen', 'ver', 'status', 'reply'])
    .appendRow([new Date(), clean_(p.id, 40), clean_(p.cat, 10), safe_(t, 3000), safe_(p.name, 80), safe_(p.contact, 80), (p.grades || []).slice(0, 12).map(Number).join(','),
      safe_((p.subjects || []).slice(0, 12).join(' | '), 400), clean_(p.from, 80), clean_(p.ver, 20), 'new', '']);
  return out_({ ok: true });
}
function clean_(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').slice(0, n || 120); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var txt = e && e.postData && e.postData.contents || '';
    if (!txt || txt.length > MAX) return out_({ ok: false, error: 'size' });
    var p = JSON.parse(txt);
    if (p.app === 'GuruPlan' && (p.kind === 'ping' || p.kind === 'feedback')) { lock.waitLock(20000); return p.kind === 'ping' ? ping_(p) : feedback_(p); }
    if (p.app !== 'GuruPlan' || p.kind !== 'share' || !p.consent || !p.data || !(p.data.lessons || []).length) return out_({ ok: false, error: 'format' });
    var m = p.data.meta || {}, ls = p.data.lessons;
    lock.waitLock(20000);
    var inbox = folderOf_(INBOX, folderOf_(ROOT));
    var name = ['g' + clean_(m.grade, 4), clean_(m.subject, 30), clean_(ls[0].lvl, 12), Utilities.formatDate(new Date(), 'Asia/Colombo', 'yyyyMMdd-HHmmss')].join('_') + '.json';
    var file = inbox.createFile(name, txt, 'application/json');
    sheet_().appendRow([new Date(), clean_(p.teacher), clean_(p.school), clean_(p.district), clean_(m.grade, 4), clean_(m.subject, 40),
      ls.map(function (L) { return clean_(L.lvl, 12); }).join(', '), ls.length, ls.map(function (L) { return clean_(L.topic_short || L.topic, 60); }).join(' | '),
      clean_(p.note, 300), file.getUrl(), 'auto', file.getId()]);
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String(err).slice(0, 200) });
  } finally {
    try { lock.releaseLock(); } catch (e) { }
  }
}
/* GET ?list=1 → lessons that may go to the library (status auto / ok);  GET ?id=<file id> → that shared file (only if listed) */
function rows_() {
  var v = sheet_().getDataRange().getValues(), out = [];
  for (var i = 1; i < v.length; i++) {
    var r = v[i], st = String(r[11] || '').toLowerCase(), id = String(r[12] || '');
    if (!id) { var m = /\/d\/([\w-]+)/.exec(String(r[10] || '')) || /id=([\w-]+)/.exec(String(r[10] || '')); id = m ? m[1] : ''; }
    if (id && (st === 'auto' || st === 'ok')) out.push({ id: id, t: r[0] instanceof Date ? r[0].toISOString() : String(r[0]), teacher: r[1], school: r[2], district: r[3], grade: r[4], subject: r[5], levels: r[6], status: st });
  }
  return out;
}
function doGet(e) {
  var q = (e && e.parameter) || {};
  try {
    if (q.list) return out_({ ok: true, items: rows_() });
    if (q.id) {
      if (!rows_().some(function (x) { return x.id === q.id; })) return out_({ ok: false, error: 'not listed' });
      return out_({ ok: true, pkg: JSON.parse(DriveApp.getFileById(q.id).getBlob().getDataAsString('UTF-8')) });
    }
  } catch (err) { return out_({ ok: false, error: String(err).slice(0, 200) }); }
  return out_({ ok: true, app: 'GuruPlan share inbox' });
}
