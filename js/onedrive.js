/* GuruPlan – Microsoft account (OneDrive): backup / restore and «save as Word to OneDrive».
   Sign-in with Microsoft (personal, school or work account) – OAuth 2.0 code flow with PKCE, no server, no secret.
   GuruPlan sees only its own app folder (Files.ReadWrite.AppFolder → OneDrive «Apps/GuruPlan»).
   Needs GPConfig.msClientId (Azure «App registration», platform «Single-page application», redirect = the app URL);
   empty = the Microsoft buttons stay hidden. */
var GPOneDrive = (function () {
  'use strict';
  var AUTH = 'https://login.microsoftonline.com/common/oauth2/v2.0/', GRAPH = 'https://graph.microsoft.com/v1.0';
  var SCOPE = 'openid profile offline_access User.Read Files.ReadWrite.AppFolder', KEY = 'gp.ms', PK = 'gp.ms.pkce', BACKUP = 'GuruPlan_backup.json';
  function cfg() { return window.GPConfig || {}; }
  function configured() { return !!cfg().msClientId; }
  function get() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function put(o) { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(get(), o))); } catch (e) { } }
  function connected() { return configured() && !!get().rt; }
  function redirect() { return location.origin + location.pathname; }
  function b64url(buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function rnd(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return b64url(a); }

  function connect(back) {
    if (!configured()) return Promise.reject(new Error('Microsoft இணைப்பு இன்னும் அமைக்கப்படவில்லை'));
    var ver = rnd(48), state = rnd(16);
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(ver)).then(function (h) {
      try { sessionStorage.setItem(PK, JSON.stringify({ ver: ver, state: state, back: back || location.hash || '#/connect' })); } catch (e) { }
      location.href = AUTH + 'authorize?' + [['client_id', cfg().msClientId], ['response_type', 'code'], ['redirect_uri', redirect()], ['response_mode', 'query'],
        ['scope', SCOPE], ['state', state], ['code_challenge', b64url(h)], ['code_challenge_method', 'S256'], ['prompt', 'select_account']]
        .map(function (p) { return p[0] + '=' + encodeURIComponent(p[1]); }).join('&');
    });
  }
  function tokenReq(params) {
    params.client_id = cfg().msClientId; params.scope = SCOPE;
    return fetch(AUTH + 'token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&') })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (!j.access_token) { var e = new Error(j.error_description || j.error || 'sign-in'); e.ms = j.error; throw e; }
        put({ at: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000, rt: j.refresh_token || get().rt });
        return j.access_token;
      });
  }
  /* back from Microsoft sign-in: ?code=…&state=… */
  function finish() {
    var q = new URLSearchParams(location.search), code = q.get('code'), state = q.get('state'), err = q.get('error');
    if (!code && !err) return null;
    var pk = {}; try { pk = JSON.parse(sessionStorage.getItem(PK) || '{}'); sessionStorage.removeItem(PK); } catch (e) { }
    history.replaceState(null, '', location.pathname + (pk.back || '#/connect'));
    if (err || !pk.ver || pk.state !== state) return Promise.reject(new Error(q.get('error_description') || 'Microsoft sign-in நிறுத்தப்பட்டது'));
    return tokenReq({ grant_type: 'authorization_code', code: code, redirect_uri: redirect(), code_verifier: pk.ver })
      .then(function () { return api('/me').then(function (r) { return r.json(); }).catch(function () { return {}; }); })
      .then(function (me) { put({ user: me.userPrincipalName || me.mail || me.displayName || '' }); return get(); });
  }
  function token() {
    var s = get();
    if (s.at && Date.now() < (s.exp || 0) - 60000) return Promise.resolve(s.at);
    if (!s.rt) return Promise.reject(new Error('Microsoft இணைக்கப்படவில்லை'));
    return tokenReq({ grant_type: 'refresh_token', refresh_token: s.rt }).catch(function (e) { if (/invalid_grant|interaction/.test(e.ms || '')) put({ rt: '', at: '' }); throw e; });
  }
  function api(path, opt) {
    return token().then(function (t) {
      opt = opt || {}; opt.headers = Object.assign({ Authorization: 'Bearer ' + t }, opt.headers || {});
      return fetch(GRAPH + path, opt).then(function (r) { if (!r.ok && r.status !== 404) throw new Error('OneDrive ' + r.status); return r; });
    });
  }
  function name(n) { return encodeURIComponent(String(n).replace(/[\\/:*?"<>|#%]+/g, ' ').trim()); }
  function upload(n, blob) {   // small files (≤ 4 MB) – lesson plans, backups
    return api('/me/drive/special/approot:/' + name(n) + ':/content', { method: 'PUT', body: blob }).then(function (r) { return r.json(); });
  }
  function backup() {
    if (!window.GPDrive) return Promise.reject(new Error('backup'));
    var b = GPDrive.collect();
    return upload(BACKUP, new Blob([JSON.stringify(b)], { type: 'application/json' })).then(function () { put({ last: Date.now() }); return GPDrive.summary ? GPDrive.summary(b) : b; });
  }
  function restore() {
    return api('/me/drive/special/approot:/' + BACKUP + ':/content').then(function (r) { if (r.status === 404) throw new Error('OneDrive இல் backup இல்லை'); return r.json(); })
      .then(function (b) { if (!b || b.app !== 'GuruPlan') throw new Error('இது GuruPlan backup அல்ல'); GPDrive.apply(b); return b; });
  }
  function disconnect() { try { localStorage.removeItem(KEY); } catch (e) { } }
  function state() { var s = get(); return { user: s.user || '', last: s.last || 0 }; }
  function errText(e) { var m = String(e && e.message || e); return /Failed to fetch|NetworkError/.test(m) ? 'இணைய இணைப்பைச் சரிபார்க்கவும்' : m; }
  return { configured: configured, connected: connected, connect: connect, finish: finish, upload: upload, backup: backup, restore: restore, disconnect: disconnect, state: state, errText: errText };
})();
