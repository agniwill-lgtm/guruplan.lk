/* GuruPlan – 💬 teachers' suggestions + 📊 anonymous usage count, both to the admin's own Google Apps Script
   (GPConfig.shareUrl → tools/share_endpoint.gs). No own server.
   ping:     once a day per device: a random device id (not linked to any name), the classes' grades + subjects,
             class teacher or not, app version, language. No name, school, student or lesson data. Off in ⚙ («📊 பயன்பாட்டு எண்ணிக்கை»).
   feedback: what the teacher types, a category, the screen it is about; name / phone only if they write them.
   Route #/feedback. */
var GPFeedback = (function () {
  var ID = 'gp.anon', LAST = 'gp.ping';
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function anon() { var id = ls(ID); if (!id) { id = 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); ls(ID, id); } return id; }
  function url() { return window.GPConfig && GPConfig.shareUrl; }
  function send(o) {
    o.app = 'GuruPlan';
    return fetch(url(), { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(o) });
  }
  function profile(st) {
    var gs = {}, ss = {};
    (st.classes || []).forEach(function (c) { if (c.grade) gs[+c.grade] = 1; if (c.subject) ss[String(c.subject).trim()] = 1; });
    if (st.p1 && st.p1.cls) { gs[+(st.p1.grade || 1)] = 1; ss['வகுப்பாசிரியர் (புதிய முறை)'] = 1; }
    return { grades: Object.keys(gs).map(Number).sort(function (a, b) { return a - b; }), subjects: Object.keys(ss).sort(), role: st.p1 && st.p1.cls ? 'ct' : (st.classes || []).some(function (c) { return c.ct; }) ? 'ct35' : 'sub' };
  }
  function ver() { return (window.GPConfig && GPConfig.version) || (document.documentElement.getAttribute('data-ver') || ''); }
  function ping(st) {
    if (!url() || !st || !st.onboarded || st.stats === false || /[?&]review=1/.test(location.search)) return;
    var today = new Date().toISOString().slice(0, 10);
    if (ls(LAST) === today) return;
    var p = profile(st);
    send({ kind: 'ping', id: anon(), grades: p.grades, subjects: p.subjects, role: p.role, ver: ver(), lang: ls('gp.lang') || 'ta' }).then(function () { ls(LAST, today); }, function () { });
  }
  var CATS = [['idea', '💡 யோசனை / புதிய வசதி'], ['bug', '🐞 பிழை / வேலை செய்யவில்லை'], ['lesson', '📘 பாடக்குறிப்பில் திருத்தம்'], ['other', '💬 மற்றவை']];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function view(env) {
    var st = env.st, from = ls('gp.fbFrom') || '', p = profile(st);
    env.app.innerHTML = env.bar('💬 கருத்து / யோசனை') + '<div class="pick"><section class="pk fb">' +
      '<p>GuruPlan ஐ மேம்படுத்த உங்கள் கருத்து உதவும். பிழை, புதிய வசதி, பாடக்குறிப்பில் திருத்தம் – எதுவானாலும் எழுதுக.</p>' +
      '<div class="fbcats">' + CATS.map(function (c, i) { return '<label class="chip big' + (i ? '' : ' on') + '"><input type="radio" name="fbc" value="' + c[0] + '"' + (i ? '' : ' checked') + ' hidden>' + c[1] + '</label>'; }).join('') + '</div>' +
      '<textarea id="fbTxt" rows="7" maxlength="3000" placeholder="இங்கே எழுதுக… (எ.கா. «தரம் 8 விஞ்ஞானம் 3.2 பாடவேளை 4 இல் படம் பொருந்தவில்லை»)"></textarea>' +
      '<div class="row"><label>பெயர் (விரும்பினால்)<input id="fbName" value="' + esc(st.name || '') + '"></label><label>தொலைபேசி / மின்னஞ்சல் (பதில் வேண்டுமெனில்)<input id="fbCon"></label></div>' +
      '<p class="small muted">அனுப்பப்படுவது: நீங்கள் எழுதியது, வகை, ' + (from ? 'திரை (' + esc(from) + '), ' : '') + 'உங்கள் வகுப்புகளின் தரம் / பாடம் (' + esc(p.grades.join(', ') || '—') + '). மாணவர் பெயர்களோ பாடக்குறிப்புகளோ அனுப்பப்படா.</p>' +
      '<button class="bigbtn copy" id="fbGo" style="width:100%">📨 அனுப்பு</button><div id="fbRes"></div></section></div>';
    env.wireBar();
    Array.prototype.forEach.call(document.querySelectorAll('.fbcats label'), function (l) { l.onclick = function () { Array.prototype.forEach.call(document.querySelectorAll('.fbcats label'), function (x) { x.classList.toggle('on', x === l); }); }; });
    document.getElementById('fbGo').onclick = function () {
      var t = document.getElementById('fbTxt').value.trim(), res = document.getElementById('fbRes');
      if (t.length < 5) { res.innerHTML = '<p class="pk-warn">சில சொற்களாவது எழுதுக.</p>'; return; }
      var cat = (document.querySelector('input[name=fbc]:checked') || {}).value || 'other', name = document.getElementById('fbName').value.trim(), con = document.getElementById('fbCon').value.trim();
      if (!url()) {   // no inbox yet: WhatsApp the admin
        var msg = 'GuruPlan கருத்து (' + cat + '): ' + t + (name ? '\n– ' + name : '') + (con ? ' · ' + con : '');
        var ph = String((window.GPConfig && GPConfig.contact) || '').replace(/\D/g, '').replace(/^0/, '94');
        res.innerHTML = '<p>இணைய வழிப் பெட்டி இன்னும் அமைக்கப்படவில்லை. <a class="bigbtn" target="_blank" rel="noopener" href="https://wa.me/' + ph + '?text=' + encodeURIComponent(msg) + '">WhatsApp இல் அனுப்பு</a></p>';
        return;
      }
      this.disabled = true;
      send({ kind: 'feedback', id: anon(), cat: cat, text: t.slice(0, 3000), name: name.slice(0, 80), contact: con.slice(0, 80), grades: p.grades, subjects: p.subjects, from: from, ver: ver() })
        .then(function () { res.innerHTML = '<p class="pk-dates">✓ அனுப்பப்பட்டது – நன்றி! பார்த்தபின் தேவையானவை «🔔 புதியவை» இல் அறிவிக்கப்படும்.</p>'; document.getElementById('fbTxt').value = ''; },
          function () { res.innerHTML = '<p class="pk-warn">அனுப்ப முடியவில்லை – இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயல்க.</p>'; document.getElementById('fbGo').disabled = false; });
    };
  }
  /* remember which screen the teacher came from (the last route that was not #/feedback) */
  window.addEventListener('hashchange', function (e) { var o = (e.oldURL || '').split('#')[1] || ''; if (o && o.indexOf('/feedback') < 0) ls('gp.fbFrom', '#' + o.slice(0, 80)); });
  return { ping: ping, view: view, anon: anon };
})();
