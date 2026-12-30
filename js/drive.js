/* GuruPlan – 💾 backup / 📂 restore, ☁ the teacher's own Google Drive, 📤 share to the library.
   Everything the teacher made lives in this browser's localStorage. A backup is ONE JSON file holding those keys
   (never the Gemini key). It can be saved as a file (always works) or kept in the teacher's own Google Drive, folder
   «GuruPlan» (scope drive.file: GuruPlan can see only the files it created – nothing else in their Drive).
   With Drive connected, changes are backed up by themselves (a minute after the last change, while the sign-in is valid);
   on a new phone: «☁ Drive இலிருந்து மீள ஏற்று» brings everything back. */
var GPDrive = (function () {
  'use strict';
  var KEYS = ['gp.settings', 'gp.files', 'gp.schemes', 'gp.imgs', 'gp.lang', 'gp.marks', 'gp.rem', 'gp.papers', 'gp.mycon', 'gp.pid'], NEW = { 'gp.marks': 1, 'gp.rem': 1, 'gp.papers': 1, 'gp.mycon': 1, 'gp.pid': 1 }, STATE = 'gp.drive';
  var SCOPE = 'https://www.googleapis.com/auth/drive.file', API = 'https://www.googleapis.com/drive/v3', UP = 'https://www.googleapis.com/upload/drive/v3';
  var tok = null, tokExp = 0, gisP = null;
  function cfg() { return window.GPConfig || {}; }
  function configured() { return !!cfg().googleClientId; }
  function st() { try { return JSON.parse(localStorage.getItem(STATE) || '{}') || {}; } catch (e) { return {}; } }
  function setSt(o) { try { localStorage.setItem(STATE, JSON.stringify(Object.assign(st(), o))); } catch (e) { } }
  function stamp(t) { if (!t) return ''; var d = new Date(t); return d.getDate() + '.' + (d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }

  /* ---------- the backup itself ---------- */
  function collect() {
    var data = {};
    KEYS.forEach(function (k) { var v = localStorage.getItem(k); if (v != null) data[k] = v; });
    return { app: 'GuruPlan', kind: 'backup', v: 1, made: new Date().toISOString(), data: data };
  }
  function sig() { var s = 0, t = KEYS.map(function (k) { return localStorage.getItem(k) || ''; }).join('\u0001'); for (var i = 0; i < t.length; i++) s = (s * 31 + t.charCodeAt(i)) | 0; return t.length + ':' + s; }
  function summary(b) {
    var d = (b && b.data) || {}, s = {}, f = {};
    try { s = JSON.parse(d['gp.settings'] || '{}'); } catch (e) { }
    try { f = JSON.parse(d['gp.files'] || '{}'); } catch (e) { }
    return { classes: (s.classes || []).length, name: s.name || '', files: Object.keys(f).length, made: b && b.made };
  }
  function apply(b) {
    if (!b || b.app !== 'GuruPlan' || !b.data) throw new Error('இது GuruPlan backup கோப்பு அல்ல');
    KEYS.forEach(function (k) { if (b.data[k] != null) localStorage.setItem(k, b.data[k]); else if (!NEW[k]) localStorage.removeItem(k); });   // an older backup knows nothing of these: keep what is here
    setSt({ sig: sig() });
  }
  function saveFile() {
    var b = collect(), blob = new Blob([JSON.stringify(b)], { type: 'application/json' }), a = document.createElement('a'), d = new Date();
    a.href = URL.createObjectURL(blob); a.download = 'GuruPlan_backup_' + d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) + '.json';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    setSt({ fileAt: Date.now() });
  }
  function readFile(file) { return file.text().then(function (t) { var b = JSON.parse(t); if (!b || b.app !== 'GuruPlan') throw new Error('இது GuruPlan backup கோப்பு அல்ல'); return b; }); }

  /* ---------- Google sign-in (Google Identity Services, token only; nothing stored on our side) ---------- */
  function gis() {
    if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
    if (gisP) return gisP;
    gisP = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = function () { res(); }; s.onerror = function () { gisP = null; rej(new Error('NET')); };
      document.head.appendChild(s);
    });
    return gisP;
  }
  function valid() { return tok && Date.now() < tokExp - 60000; }
  /* interactive = from a button press (Google's window may open); otherwise only a silent attempt */
  function token(interactive) {
    if (valid()) return Promise.resolve(tok);
    if (!configured()) return Promise.reject(new Error('NOCFG'));
    return gis().then(function () {
      return new Promise(function (res, rej) {
        var c = google.accounts.oauth2.initTokenClient({
          client_id: cfg().googleClientId, scope: SCOPE, hint: st().email || undefined,
          callback: function (r) { if (r && r.access_token) { tok = r.access_token; tokExp = Date.now() + (+r.expires_in || 3600) * 1000; res(tok); } else rej(new Error('AUTH')); },
          error_callback: function () { rej(new Error('AUTH')); }
        });
        c.requestAccessToken({ prompt: interactive && !st().on ? 'consent' : '' });
      });
    });
  }
  function api(url, opt) {
    opt = opt || {};
    return token(!!opt.interactive).then(function (t) {
      var h = Object.assign({ Authorization: 'Bearer ' + t }, opt.headers || {});
      return fetch(url, { method: opt.method || 'GET', headers: h, body: opt.body });
    }).then(function (r) {
      if (r.status === 401) { tok = null; throw new Error('AUTH'); }
      if (!r.ok) return r.text().then(function (t) { throw new Error('HTTP ' + r.status + ' ' + t.slice(0, 120)); });
      return r;
    });
  }
  function q(s) { return encodeURIComponent(s); }
  function folder(interactive) {
    var id = st().folderId;
    var check = id ? api(API + '/files/' + id + '?fields=id,trashed', { interactive: interactive }).then(function (r) { return r.json(); }).then(function (j) { return j.trashed ? null : j.id; }, function (e) { if (e.message === 'AUTH' || e.message === 'NET') throw e; return null; }) : Promise.resolve(null);
    return check.then(function (ok) {
      if (ok) return ok;
      return api(API + '/files?q=' + q("name='GuruPlan' and mimeType='application/vnd.google-apps.folder' and trashed=false") + '&fields=files(id)', { interactive: interactive })
        .then(function (r) { return r.json(); }).then(function (j) {
          if (j.files && j.files[0]) return j.files[0].id;
          return api(API + '/files?fields=id', { method: 'POST', interactive: interactive, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'GuruPlan', mimeType: 'application/vnd.google-apps.folder' }) })
            .then(function (r) { return r.json(); }).then(function (f) { return f.id; });
        }).then(function (fid) { setSt({ folderId: fid }); return fid; });
    });
  }
  function multipart(meta, body, mime) {
    var bnd = 'gp' + Math.random().toString(36).slice(2);
    var head = '--' + bnd + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) + '\r\n--' + bnd + '\r\nContent-Type: ' + mime + '\r\n\r\n';
    return { type: 'multipart/related; boundary=' + bnd, body: new Blob([head, body, '\r\n--' + bnd + '--']) };
  }
  /* one fixed file «GuruPlan_backup.json» in the folder: updated in place */
  function backupFile(interactive) {
    return folder(interactive).then(function (fid) {
      return api(API + '/files?q=' + q("name='GuruPlan_backup.json' and '" + fid + "' in parents and trashed=false") + '&orderBy=modifiedTime desc&fields=files(id,modifiedTime)', { interactive: interactive })
        .then(function (r) { return r.json(); }).then(function (j) { return { folder: fid, file: j.files && j.files[0] }; });
    });
  }
  function backup(interactive) {
    var b = collect(), s = sig();
    return backupFile(interactive).then(function (x) {
      var m = multipart(x.file ? { name: 'GuruPlan_backup.json' } : { name: 'GuruPlan_backup.json', parents: [x.folder] }, JSON.stringify(b), 'application/json');
      var url = x.file ? UP + '/files/' + x.file.id + '?uploadType=multipart&fields=id' : UP + '/files?uploadType=multipart&fields=id';
      return api(url, { method: x.file ? 'PATCH' : 'POST', interactive: interactive, headers: { 'Content-Type': m.type }, body: m.body });
    }).then(function () { setSt({ on: true, at: Date.now(), sig: s, err: '' }); return true; },
      function (e) { setSt({ err: e.message }); throw e; });
  }
  function fetchBackup(interactive) {
    return backupFile(interactive).then(function (x) {
      if (!x.file) return null;
      return api(API + '/files/' + x.file.id + '?alt=media', { interactive: interactive }).then(function (r) { return r.json(); });
    });
  }
  function connect() {
    return token(true).then(function () {
      return api(API + '/about?fields=user(emailAddress)').then(function (r) { return r.json(); }).catch(function () { return {}; });
    }).then(function (u) { setSt({ on: true, email: (u && u.user && u.user.emailAddress) || st().email || '' }); return fetchBackup(true); });
  }
  function disconnect() {
    try { if (tok && window.google) google.accounts.oauth2.revoke(tok, function () { }); } catch (e) { }
    tok = null; setSt({ on: false, folderId: '', at: 0 });
  }
  /* any file (Word lesson plan, PDF …) into the GuruPlan folder → link to open it in Drive */
  function upload(name, blob, mime) {
    return folder(true).then(function (fid) {
      var m = multipart({ name: name, parents: [fid] }, blob, mime);
      return api(UP + '/files?uploadType=multipart&fields=id,webViewLink', { method: 'POST', interactive: true, headers: { 'Content-Type': m.type }, body: m.body });
    }).then(function (r) { return r.json(); });
  }
  /* automatic backup: every minute, if something changed and Google's sign-in is still valid (never opens a window) */
  setInterval(function () {
    var s = st();
    if (!s.on || !configured() || !valid() || s.sig === sig()) return;
    backup(false).catch(function () { });
  }, 60000);

  /* ---------- 📤 share one lesson file with the GuruPlan library (reviewed before it is published) ---------- */
  function share(entry, who) {
    var pkg = { app: 'GuruPlan', kind: 'share', v: 1, sent: new Date().toISOString(), teacher: who.name || '', school: who.school || '', district: who.district || '',
      note: who.note || '', consent: true, data: entry.data, file: entry.name || '' };
    var txt = JSON.stringify(pkg);
    if (txt.length > 1500000) return Promise.reject(new Error('BIG'));
    if (!cfg().shareUrl) { // no library inbox yet: a file the teacher can send
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' }));
      a.download = 'GuruPlan_share_' + Date.now().toString(36) + '.json'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 4000);
      return Promise.resolve('file');
    }
    // Apps Script web app: text/plain avoids a CORS pre-flight; the answer cannot be read (no-cors), so success = sent
    return fetch(cfg().shareUrl, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: txt }).then(function () { return 'sent'; });
  }

  function errText(e) {
    var m = String(e && e.message || e);
    if (m === 'AUTH') return 'Google உள்நுழைவு முடியவில்லை / ரத்துசெய்யப்பட்டது – மீண்டும் அழுத்துக.';
    if (m === 'NET' || /Failed to fetch|NetworkError/.test(m)) return 'இணைய இணைப்பு இல்லை.';
    if (m === 'NOCFG') return 'Google Drive இணைப்பு இன்னும் அமைக்கப்படவில்லை (admin).';
    if (m === 'BIG') return 'கோப்பு மிகப் பெரியது.';
    return m;
  }

  /* ---------- 💾 screen ---------- */
  function view(env) {
    var s = st(), on = configured() && s.on;
    var h = '<div class="settings bk">' +
      '<section><h3>☁ Google Drive – தானியங்கு backup</h3>' +
      (!configured() ? '<p class="small muted">Google Drive இணைப்பு விரைவில் (admin அமைக்க வேண்டும்). அதுவரை கீழேயுள்ள 💾 கோப்பு backup ஐப் பயன்படுத்துக.</p>' :
        on ? '<p class="keyok">✓ இணைக்கப்பட்டுள்ளது' + (s.email ? ': <b>' + s.email + '</b>' : '') + '</p><p class="small">கடைசி backup: <b>' + (stamp(s.at) || '–') + '</b>' + (s.err ? ' · <span class="figmsg">' + errText({ message: s.err }) + '</span>' : '') + '</p>' +
          '<div class="row"><button class="btn" id="bkNow">☁ இப்போது backup</button><button class="btn" id="bkGet">☁ Drive இலிருந்து மீள ஏற்று</button><button class="btn" id="bkOff">இணைப்பை நீக்கு</button></div>' +
          '<p class="small muted">மாற்றங்கள் ஒரு நிமிடத்தில் தானாக Drive க்குச் செல்லும் (app திறந்திருக்கும்போது). Drive இல் «GuruPlan» folder; GuruPlan உருவாக்கிய கோப்புகளை மட்டுமே அது பார்க்கும்.</p>'
        : '<p class="small">உங்கள் Gmail இன் Google Drive இல் (இலவசம், 15 GB) உங்கள் அமைப்புகள், நேரசூசி, பாடக்குறிப்புகள், படங்கள் தானாகச் சேமிக்கப்படும். தொலைபேசி மாறினாலும் எல்லாம் திரும்ப வரும்.</p>' +
          '<button class="bigbtn gem" id="bkCon">☁ Google Drive உடன் இணை</button><p class="small muted">Google கேட்கும் அனுமதி: «GuruPlan உருவாக்கும் கோப்புகள் மட்டும்». உங்கள் மற்றக் கோப்புகளை GuruPlan பார்க்காது.</p>') +
      '</section><section><h3>💾 கோப்பாக (Drive இல்லாமலும்)</h3>' +
      '<div class="row"><button class="btn" id="bkSave">💾 Backup கோப்பைச் சேமி</button><label class="btn">📂 கோப்பிலிருந்து மீள ஏற்று<input type="file" id="bkIn" accept=".json,application/json" hidden></label></div>' +
      '<p class="small muted">கோப்பை Drive / WhatsApp / email இல் வைத்திருக்கலாம். Gemini key backup இல் சேர்க்கப்படாது.' + (s.fileAt ? ' கடைசியாக: ' + stamp(s.fileAt) : '') + '</p></section>' +
      '<p class="small" id="bkMsg"></p></div>';
    env.app.innerHTML = env.bar('💾 Backup / மீள ஏற்று') + h; env.wireBar();
    var msg = document.getElementById('bkMsg');
    function say(t) { msg.textContent = t; }
    function restore(b) {
      if (!b) { say('Drive இல் backup இல்லை – இந்தச் சாதனத்தின் தரவு முதல் backup ஆக அனுப்பப்படும்.'); return backup(true).then(function () { say('✓ முதல் backup Drive இல் சேமிக்கப்பட்டது.'); view(env); }); }
      var m = summary(b);
      if (!confirm('Backup (' + stamp(Date.parse(m.made)) + '): ' + (m.name ? m.name + ' · ' : '') + m.classes + ' வகுப்புகள் · ' + m.files + ' சொந்தப் பாடக்குறிப்புக் கோப்புகள்.\nஇந்தச் சாதனத்திலுள்ளவை இதனால் மாற்றப்படும். மீள ஏற்றவா?')) { say('மீள ஏற்றப்படவில்லை.'); return; }
      apply(b); say('✓ மீள ஏற்றப்பட்டது – app மீண்டும் திறக்கிறது…'); setTimeout(function () { location.hash = '#/'; location.reload(); }, 900);
    }
    function wire(id, fn) { var b = document.getElementById(id); if (b) b.onclick = function () { b.disabled = true; Promise.resolve().then(fn).catch(function (e) { say('✗ ' + errText(e)); }).then(function () { b.disabled = false; }); }; }
    wire('bkCon', function () {
      say('Google இல் உள்நுழைக…');
      return connect().then(function (b) {
        var hasLocal = !!localStorage.getItem('gp.settings');
        if (b && (!hasLocal || confirm('Drive இல் முன்னைய backup ஒன்று உள்ளது. அதை இந்தச் சாதனத்துக்கு மீள ஏற்றவா?\n(இல்லை = இந்தச் சாதனத்தின் தரவு Drive இல் சேமிக்கப்படும்)'))) return restore(b);
        return backup(true).then(function () { say('✓ இணைக்கப்பட்டது – backup சேமிக்கப்பட்டது.'); view(env); });
      });
    });
    wire('bkNow', function () { say('அனுப்புகிறது…'); return backup(true).then(function () { say('✓ Backup Drive இல் சேமிக்கப்பட்டது.'); view(env); }); });
    wire('bkGet', function () { say('Drive இலிருந்து எடுக்கிறது…'); return fetchBackup(true).then(restore); });
    wire('bkOff', function () { if (confirm('Google Drive இணைப்பை நீக்கவா? (Drive இல் உள்ள backup அழியாது)')) { disconnect(); view(env); } });
    wire('bkSave', function () { saveFile(); say('✓ Backup கோப்பு பதிவிறக்கப்பட்டது.'); });
    document.getElementById('bkIn').onchange = function (e) { var f = e.target.files[0]; if (f) readFile(f).then(restore, function (er) { say('✗ ' + errText(er)); }); };
  }

  return { configured: configured, view: view, upload: upload, share: share, errText: errText, collect: collect, apply: apply, state: st, connected: function () { return configured() && !!st().on; } };
})();
