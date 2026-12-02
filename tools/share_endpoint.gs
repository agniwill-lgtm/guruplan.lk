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
 * Review: open the file, check it, set status to ok / no. Accepted files are added to the library (Claude / publish).
 * Nothing is published automatically.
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
    ss.getSheets()[0].appendRow(['received', 'teacher', 'school', 'district', 'grade', 'subject', 'levels', 'periods', 'topics', 'note', 'file', 'status']);
    DriveApp.getFileById(ss.getId()).moveTo(folderOf_(ROOT));
    props.setProperty('LOG_ID', ss.getId());
  }
  return ss.getSheets()[0];
}
function clean_(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').slice(0, n || 120); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var txt = e && e.postData && e.postData.contents || '';
    if (!txt || txt.length > MAX) return out_({ ok: false, error: 'size' });
    var p = JSON.parse(txt);
    if (p.app !== 'GuruPlan' || p.kind !== 'share' || !p.consent || !p.data || !(p.data.lessons || []).length) return out_({ ok: false, error: 'format' });
    var m = p.data.meta || {}, ls = p.data.lessons;
    lock.waitLock(20000);
    var inbox = folderOf_(INBOX, folderOf_(ROOT));
    var name = ['g' + clean_(m.grade, 4), clean_(m.subject, 30), clean_(ls[0].lvl, 12), Utilities.formatDate(new Date(), 'Asia/Colombo', 'yyyyMMdd-HHmmss')].join('_') + '.json';
    var file = inbox.createFile(name, txt, 'application/json');
    sheet_().appendRow([new Date(), clean_(p.teacher), clean_(p.school), clean_(p.district), clean_(m.grade, 4), clean_(m.subject, 40),
      ls.map(function (L) { return clean_(L.lvl, 12); }).join(', '), ls.length, ls.map(function (L) { return clean_(L.topic_short || L.topic, 60); }).join(' | '),
      clean_(p.note, 300), file.getUrl(), 'new']);
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String(err).slice(0, 200) });
  } finally {
    try { lock.releaseLock(); } catch (e) { }
  }
}
function doGet() { return out_({ ok: true, app: 'GuruPlan share inbox' }); }
