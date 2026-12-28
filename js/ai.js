/* GuruPlan – «✨ உருவாக்கு»: the teacher's own free Gemini API key, called straight from the phone (no server).
   - key: localStorage gp.gkey (this device only; sent only to Google)
   - model: newest «flash» model the key may use; on «daily quota» / «not available» the next one (remembered for the day)
   - packs: data/packs/gNN-xxx.json (TG + textbook text in page chunks) → the chunks that match the level / lesson go with the prompt
   - schemes made by AI for subjects without a built-in one: localStorage gp.schemes, served to the app as «local:<id>» */
var GPAI = (function () {
  'use strict';
  var API = 'https://generativelanguage.googleapis.com/v1beta/';
  var KEY = 'gp.gkey', MODELS = 'gp.gmodels', EXH = 'gp.gexh', SCH = 'gp.schemes';
  var ls = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function key() { return ls.get(KEY, '') || ''; }
  function setKey(k) { ls.set(KEY, String(k || '').trim()); ls.set(MODELS, null); }
  function hasKey() { return key().length > 20; }

  /* ---------- Gemini ---------- */
  function req(path, body, signal) {
    return fetch(API + path, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'x-goog-api-key': key() }, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined, signal: signal })
      .then(function (r) { return r.text().then(function (t) { var j; try { j = JSON.parse(t); } catch (e) { j = { raw: t }; } return { ok: r.ok, status: r.status, j: j, t: t }; }); });
  }
  function ver(n) { var m = /gemini-(\d+)(?:\.(\d+))?/.exec(n); return m ? (+m[1]) * 100 + (+(m[2] || 0)) : 0; }
  function models(force) {
    var c = ls.get(MODELS, null);
    if (!force && c && c.list && c.list.length && Date.now() - c.t < 864e5) return Promise.resolve(c.list);
    return req('models?pageSize=200').then(function (r) {
      if (!r.ok) throw new Error(r.status === 400 || r.status === 403 ? 'KEY' : 'HTTP ' + r.status);
      var all = (r.j.models || []).filter(function (m) { return (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0; }).map(function (m) { return m.name.split('/').pop(); });
      var ok = all.filter(function (n) { return /flash/.test(n) && !/lite|image|audio|tts|live|exp|embedding|thinking/.test(n); });
      ok.sort(function (a, b) { return (ver(b) - ver(a)) || ((/preview/.test(b) ? 1 : 0) - (/preview/.test(a) ? 1 : 0)) || (/-latest/.test(a) ? 1 : 0) - (/-latest/.test(b) ? 1 : 0); });
      var lite = all.filter(function (n) { return /flash-lite/.test(n) && !/image|audio|tts|live/.test(n); }).sort(function (a, b) { return ver(b) - ver(a); });
      var list = ok.concat(lite);
      if (!list.length) throw new Error('இந்த key க்கு Gemini flash model கிடைக்கவில்லை');
      ls.set(MODELS, { t: Date.now(), list: list });
      return list;
    });
  }
  function exhausted() { var e = ls.get(EXH, {}); return e.d === today() ? e.m || [] : []; }
  function markExhausted(m) { var e = exhausted(); if (e.indexOf(m) < 0) e.push(m); ls.set(EXH, { d: today(), m: e }); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ask(prompt, {json, temp, onStatus}) → {text, model, finish} */
  function ask(prompt, o) {
    o = o || {};
    var say = o.onStatus || function () { };
    return models().then(function (list) {
      var avail = list.filter(function (m) { return exhausted().indexOf(m) < 0; });
      if (!avail.length) throw new Error('QUOTA');
      var i = 0, tries = 0;
      function go() {
        var m = avail[i]; if (!m) throw new Error('QUOTA');
        say('Gemini (' + m + ') எழுதுகிறது… 1–3 நிமிடம் ஆகலாம்');
        var body = { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: o.temp != null ? o.temp : 0.7, maxOutputTokens: 65536 } };
        if (o.json !== false) body.generationConfig.responseMimeType = 'application/json';
        return req('models/' + m + ':generateContent', body).then(function (r) {
          if (r.ok) {
            var c = (r.j.candidates || [])[0] || {}, txt = ((c.content || {}).parts || []).filter(function (p) { return !p.thought; }).map(function (p) { return p.text || ''; }).join('');
            if (!txt) throw new Error('வெற்றுப் பதில் (' + (c.finishReason || JSON.stringify(r.j.promptFeedback || '')) + ')');
            return { text: txt, model: m, finish: c.finishReason || '' };
          }
          var msg = r.t || '';
          if (r.status === 429) {
            if (/limit:\s*0\b|PerDay|per day|RequestsPerDay|daily/i.test(msg)) { markExhausted(m); i++; return go(); }
            var d = /"retryDelay":\s*"(\d+)/.exec(msg), sec = d ? +d[1] + 2 : 30;
            if (++tries > 4) { i++; tries = 0; return go(); }
            say('வேக வரம்பு – ' + sec + ' வினாடி காத்திருக்கிறது…'); return sleep(sec * 1000).then(go);
          }
          if ((r.status === 404 || r.status === 400 || r.status === 403) && /not found|not supported|is not available|no longer|deprecated/i.test(msg) && !/API key/i.test(msg)) { markExhausted(m); i++; return go(); }
          if (r.status === 400 && /API key/i.test(msg) || r.status === 403) throw new Error('KEY');
          if (r.status >= 500 && ++tries <= 3) { say('Gemini சேவை தாமதம் – மீண்டும் முயல்கிறது…'); return sleep(8000 * tries).then(go); }
          throw new Error('HTTP ' + r.status + ': ' + msg.slice(0, 200));
        }, function (e) {
          if (++tries <= 2) { say('இணைய இணைப்புப் பிழை – மீண்டும் முயல்கிறது…'); return sleep(5000).then(go); }
          throw new Error('NET');
        });
      }
      return go();
    });
  }
  function errText(e) {
    var m = String((e && e.message) || e);
    if (m === 'KEY') return 'Gemini key சரியில்லை அல்லது இயங்கவில்லை. ⚙ → 🔑 Gemini key இல் மீண்டும் இடுக.';
    if (m === 'QUOTA') return 'இன்றைய இலவச Gemini வரம்பு முடிந்தது. நாளை மீண்டும் முயல்க (அல்லது 📋 Copy மூலம் Gemini app இல்).';
    if (m === 'NET') return 'இணைய இணைப்பு இல்லை – இணைப்பைச் சரிபார்த்து மீண்டும் அழுத்துக.';
    return m;
  }

  /* ---------- packs (TG + textbook) ---------- */
  var packCache = {};
  function packEntry(lib, grade, subject) {
    var s = String(subject || '').trim();
    return (lib.packs || []).filter(function (p) { return +p.grade === +grade && (p.subject === s || s.indexOf(p.subject) === 0 || p.subject.indexOf(s) === 0); })[0];
  }
  function pack(lib, grade, subject) {
    var e = packEntry(lib, grade, subject); if (!e) return Promise.resolve(null);
    if (packCache[e.file]) return Promise.resolve(packCache[e.file]);
    return fetch(e.file).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { packCache[e.file] = j; return j; }).catch(function () { return null; });
  }
  var TA = /[஀-௿]{3,}/g;
  function stems(txt) {
    var seen = {}, out = [];
    (String(txt || '').match(TA) || []).forEach(function (w) {
      if (/^(மற்றும்|பற்றி|தொடர்பான|ஆகியவற்றை|ஆகியன|இவற்றை|என்பவற்றை|மூலம்|செய்வார்|காண்பார்|ஆராய்வார்|விளக்குவார்)$/.test(w)) return;
      var s = w.slice(0, Math.min(w.length, 5)); if (!seen[s]) { seen[s] = 1; out.push(s); }
    });
    return out;
  }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  /* excerpt(pack, {lvl, words}, {tg: chars, tb: chars, sy: chars}) → text */
  function excerpt(pk, q, budget) {
    if (!pk || !pk.chunks) return '';
    var st = stems(q.words), lv = q.lvl ? String(q.lvl).split(/\s*\/\s*/).filter(Boolean) : [];
    var lre = lv.length ? new RegExp('(^|[^\\d.])(' + lv.map(esc).join('|') + ')(?![\\d])') : null;
    var scored = pk.chunks.map(function (c, i) {
      var t = c.t, s = 0;
      st.forEach(function (x) { var n = t.split(x).length - 1; s += Math.min(n, 6); });
      if (lre && lre.test(t)) s += c.k === 'tg' ? 40 : 10;
      if (lre && /தேர்ச்சி\s*மட்டம்/.test(t) && lre.test(t)) s += 30;
      return { i: i, c: c, s: s };
    });
    var out = [];
    ['tg', 'tb', 'sy'].forEach(function (k) {
      var b = budget[k] || 0; if (!b) return;
      var list = scored.filter(function (x) { return x.c.k === k && x.s > 0; }).sort(function (a, b2) { return b2.s - a.s; }), got = {}, used = 0;
      for (var j = 0; j < list.length && used < b; j++) {
        var x = list[j]; if (got[x.i]) continue;
        got[x.i] = 1; used += x.c.t.length;
        if (j === 0 && pk.chunks[x.i + 1] && pk.chunks[x.i + 1].k === k && used < b) { got[x.i + 1] = 1; used += pk.chunks[x.i + 1].t.length; } // lesson guidance runs on
      }
      var picked = Object.keys(got).map(Number).sort(function (a, b2) { return a - b2; });
      if (!picked.length) return;
      var name = { tg: 'ஆசிரியர் வழிகாட்டி', tb: 'பாடநூல்', sy: 'பாடத்திட்டம்' }[k];
      out.push('--- ' + name + ' (பகுதிகள்; PDF உரை – சில எழுத்துகள் சிதைந்திருக்கலாம்) ---\n' + picked.map(function (i) { var c = pk.chunks[i]; return '[பக். ' + c.p + '] ' + c.t.slice(0, b); }).join('\n…\n').slice(0, b + 2000));
    });
    return out.join('\n\n');
  }

  /* ---------- AI-made schemes (தவணைத் திட்டம் for every subject) ---------- */
  function schemes() { return ls.get(SCH, {}) || {}; }
  function schemeId(grade, subject) { return 'u-' + String(grade) + '-' + String(subject).replace(/\s+/g, '_'); }
  function schemeEntries() {
    var s = schemes(); return Object.keys(s).map(function (id) { var m = s[id].meta || {}; return { id: id, file: 'local:' + id, grade: m.grade, subject: m.subject, title: 'தரம் ' + m.grade + ' ' + m.subject + ' (AI · ' + (m.periods_total || '?') + ' பா.வே.)', custom: true }; });
  }
  function localScheme(id) { var s = schemes()[id]; return s ? JSON.parse(JSON.stringify(s)) : null; }
  function deleteScheme(id) { var s = schemes(); delete s[id]; ls.set(SCH, s); }
  function schemePrompt(grade, subject, perWeek, year, src) {
    return ['நீங்கள் இலங்கை NIE பாடத்திட்ட நிபுணர். கீழுள்ள ஆசிரியர் வழிகாட்டி / பாடத்திட்டம் / பாடநூல் பகுதிகளைக் கொண்டு, தரம் ' + grade + ' «' + subject + '» (தமிழ்மொழிமூலம், ' + year + ') முழு ஆண்டுக்கான தவணைத் திட்டப் பொதியை (scheme) JSON ஆகத் தருக.',
      'விதிகள்:',
      '- வழிகாட்டியிலுள்ள தேர்ச்சிகளையும் தேர்ச்சி மட்டங்களையும் (இலக்கங்கள் அப்படியே, எ.கா. "3.2") அதன் கற்பித்தல் ஒழுங்கு / அலகு வரிசைப்படி; ஒவ்வொரு மட்டத்துக்கும் வழிகாட்டி தரும் பாடவேளை எண்ணிக்கை.',
      '- வழிகாட்டி இல்லையெனின் பாடநூல் அத்தியாயங்களை அலகுகளாக்கி, பொருத்தமான தேர்ச்சி மட்டங்களை எழுதுக (lvl = "1.1", "1.2" …).',
      '- மூன்று தவணைகளுக்கும் பகிர்க ("term": 1, 2, 3). வாரம் ' + perWeek + ' பாடவேளைகள் எனின் ஆண்டுக்கு ஏறத்தாழ ' + perWeek * 34 + ' பாடவேளைகள் (வழிகாட்டி வேறு எண் தந்தால் அதுவே).',
      '- தமிழ் மட்டும் (இலங்கைக் கல்வித் தமிழ்); PDF சிதைவுகளைச் சரியான சொற்களாக எழுதுக.',
      'JSON வடிவம் (இது மட்டும்):',
      '{"meta":{"subject":"' + subject + '","grade":"' + grade + '","medium":"தமிழ்","source":"எந்த நூல், பக்கம்","status":"AI உருவாக்கியது – ஆசிரியர் வழிகாட்டியுடன் சரிபார்க்க","periods_by_term":[0,0,0],"periods_total":0},',
      ' "levels":[{"comp":"1.0","comp_t":"தேர்ச்சி வாசகம்","lvl":"1.1","lvl_t":"தேர்ச்சி மட்டம் வாசகம்","unit":"அலகு / பாடம்","periods":4,"term":1,"assess":"கணிப்பீட்டு நியதி (சுருக்கம்)","tg":{"pages":"ஆ.வ. பக். 12–14","lo":["கற்றல் பேறு"],"guide":["பாடத்திட்டமிடல் அறிவுறுத்தல் (சுருக்கம்)"],"concepts":"முக்கிய எண்ணக்கருக்கள்"}}]}',
      '"comp_t" ஒவ்வொரு தேர்ச்சியின் முதல் மட்டத்தில் மட்டும் போதும். periods_by_term = ஒவ்வொரு தவணையின் பாடவேளைக் கூட்டுத்தொகை.', '', src].join('\n');
  }
  function makeScheme(lib, grade, subject, perWeek, year, onStatus) {
    var say = onStatus || function () { };
    say('பாடநூல் / ஆசிரியர் வழிகாட்டிப் பொதியை ஏற்றுகிறது…');
    return pack(lib, grade, subject).then(function (pk) {
      var src = '';
      if (pk) {
        var tg = pk.chunks.filter(function (c) { return c.k === 'tg'; }), tb = pk.chunks.filter(function (c) { return c.k === 'tb'; }), sy = pk.chunks.filter(function (c) { return c.k === 'sy'; });
        var score = function (c) { return (c.t.split('தேர்ச்சி மட்டம்').length - 1) * 3 + (c.t.split('பாடவேளை').length - 1) * 2 + (c.t.split('தேர்ச்சி').length - 1); };
        var pickTop = function (arr, budget) { var s = arr.map(function (c, i) { return { c: c, i: i, s: score(c) }; }).sort(function (a, b) { return b.s - a.s; }), got = [], used = 0; for (var i = 0; i < s.length && used < budget; i++) { if (!s[i].s && got.length) break; got.push(s[i]); used += s[i].c.t.length; } return got.sort(function (a, b) { return a.i - b.i; }).map(function (x) { return '[பக். ' + x.c.p + '] ' + x.c.t; }).join('\n…\n'); };
        if (sy.length) src += '--- பாடத்திட்டம் ---\n' + pickTop(sy, 40000) + '\n\n';
        if (tg.length) src += '--- ஆசிரியர் வழிகாட்டி ---\n' + tg.slice(0, 6).map(function (c) { return c.t; }).join('\n').slice(0, 15000) + '\n…\n' + pickTop(tg, 90000) + '\n\n';
        if (tb.length) src += '--- பாடநூல் (உள்ளடக்கம் / அத்தியாயங்கள்) ---\n' + tb.slice(0, 4).map(function (c) { return c.t; }).join('\n').slice(0, 12000) + '\n…\n' + tb.filter(function (c, i) { return i % 6 === 0; }).map(function (c) { return '[பக். ' + c.p + '] ' + c.t.slice(0, 600); }).join('\n').slice(0, 30000);
      } else src = '(இப் பாடத்துக்கு வழிகாட்டிப் பொதி இல்லை – NIE பாடத்திட்டம் பற்றிய உங்கள் அறிவைப் பயன்படுத்தி, மட்டங்களைக் கவனமாக எழுதுக; status இல் «வழிகாட்டியுடன் சரிபார்க்க» என இடுக.)';
      return ask(schemePrompt(grade, subject, perWeek, year, src), { temp: 0.3, onStatus: say });
    }).then(function (r) {
      var t = r.text, a = t.indexOf('{'), b = t.lastIndexOf('}'), j = JSON.parse(t.slice(a, b + 1));
      if (!j.levels || !j.levels.length) throw new Error('AI பதிலில் தேர்ச்சி மட்டங்கள் இல்லை – மீண்டும் முயல்க');
      j.meta = Object.assign({}, j.meta || {}, { subject: subject, grade: String(grade), medium: 'தமிழ்', ai: r.model, made: new Date().toISOString().slice(0, 10) });
      var pbt = [0, 0, 0];
      j.levels.forEach(function (l) { l.lvl = String(l.lvl || ''); l.periods = Math.max(1, +l.periods || 1); l.term = Math.min(3, Math.max(1, +l.term || 1)); pbt[l.term - 1] += l.periods; });
      j.meta.periods_by_term = pbt; j.meta.periods_total = pbt[0] + pbt[1] + pbt[2];
      var s = schemes(), id = schemeId(grade, subject); s[id] = j;
      if (!ls.set(SCH, s)) throw new Error('சாதனத்தில் சேமிக்க இடமில்லை');
      return { id: id, scheme: j };
    });
  }

  /* a scheme JSON pasted from a Gemini Gem → saved like an AI-made one; returns null when the text is not a scheme */
  function importScheme(txt) {
    var t = String(txt || ''), a = t.indexOf('{'), b = t.lastIndexOf('}'), j;
    if (a < 0 || !/"levels"\s*:/.test(t) || /"lessons"\s*:/.test(t)) return null;
    try { j = JSON.parse(t.slice(a, b + 1)); } catch (e) { return { error: 'JSON முழுமையில்லை – Gem பதிலின் code பெட்டியை முழுமையாக Copy செய்து ஒட்டுக.' }; }
    var m = j.meta || {};
    if (!j.levels || !j.levels.length) return { error: 'தேர்ச்சி மட்டங்கள் («levels») இல்லை.' };
    if (!m.grade || !m.subject) return { error: 'meta இல் «grade», «subject» தேவை (எ.கா. "grade":"09","subject":"விஞ்ஞானம்").' };
    var pbt = [0, 0, 0];
    j.levels.forEach(function (l) { l.lvl = String(l.lvl || ''); l.periods = Math.max(1, +l.periods || 1); l.term = Math.min(3, Math.max(1, +l.term || 1)); pbt[l.term - 1] += l.periods; });
    m.grade = String(m.grade).replace(/^(\d)$/, '0$1'); m.periods_by_term = pbt; m.periods_total = pbt[0] + pbt[1] + pbt[2]; m.made = new Date().toISOString().slice(0, 10); m.ai = m.ai || 'Gemini Gem'; j.meta = m;
    var s = schemes(); s[schemeId(m.grade, m.subject)] = j;
    if (!ls.set(SCH, s)) return { error: 'சாதனத்தில் சேமிக்க இடமில்லை' };
    return { grade: m.grade, subject: m.subject, levels: j.levels.length, periods: m.periods_total };
  }

  /* ---------- lesson: fix + check (same rules as tools/gen_library.py) ---------- */
  var HARD = /இல்லை|நேரம்|படிகள்|SMART/;
  function fixLesson(L, o) {
    // o = {n, level, comp, comp_t, date_s, day}
    L.n = o.n;
    if (o.level) { L.lvl = o.level.lvl; L.lvl_t = o.level.lvl_t || L.lvl_t || ''; if (o.level.unit) L.unit_name = o.level.unit; }
    if (o.comp) { L.comp = o.comp; if (o.comp_t) L.comp_t = o.comp_t; }
    L.date_s = o.date_s || ''; L.day = o.day || '';
    GPCheck.mendLo(L);
    (L.att || []).forEach(function (a) {
      if (a && a.type === 'ws') { var mk = 0; (a.parts || []).forEach(function (p) { (p.qs || []).forEach(function (q) { mk += +q.mk || 0; }); }); if (mk) a.total = mk; }
    });
    return L;
  }
  function hardProblems(d) { return GPCheck.lessons(d).reduce(function (a, x) { return a.concat(x.warn.filter(function (w) { return HARD.test(w); }).map(function (w) { return 'பா.வே. ' + x.n + ': ' + w; })); }, []); }

  /* generate(prompt, ctx) → data {meta, lessons}; ctx = {ns:[…], meta, level, comp, comp_t, dates:{n:{date,day}}, onStatus} */
  function generate(prompt, ctx) {
    var say = ctx.onStatus || function () { };
    function once(p) {
      return ask(p, { temp: ctx.temp != null ? ctx.temp : 0.8, onStatus: say }).then(function (r) {
        var pr = GPCheck.parse(r.text);
        if (pr.error) { var e = new Error(pr.error + (r.finish === 'MAX_TOKENS' ? ' (பதில் நீளம் அதிகம் – குறைந்த பாடவேளைகளைத் தெரிக)' : '')); e.soft = true; throw e; }
        var d = pr.data; d.meta = Object.assign({}, d.meta || {}, ctx.meta);
        d.lessons = d.lessons.slice(0, ctx.ns.length).map(function (L, i) { var n = ctx.ns[i], dt = (ctx.dates || {})[n] || {}; return fixLesson(L, { n: n, level: ctx.level, comp: ctx.comp, comp_t: ctx.comp_t, date_s: dt.date, day: dt.day }); });
        d.meta.ai = r.model;
        return d;
      });
    }
    return once(prompt).then(function (d) {
      var hp = hardProblems(d);
      if (!hp.length) return autoDraw(d, say);
      say('சிறு திருத்தம் தேவை – Gemini இடம் மீண்டும் கேட்கிறது…');
      return once(prompt + '\n\n!!! முந்திய பதிலில் இப் பிழைகள் இருந்தன – திருத்தி முழு JSON ஐயும் மீண்டும் தருக:\n- ' + hp.join('\n- ')).then(function (d2) { return hardProblems(d2).length <= hp.length ? d2 : d; }, function () { return d; }).then(function (x) { return autoDraw(x, say); });
    }, function (e) {
      if (!e.soft) throw e;
      say('பதில் முழுமையில்லை – மீண்டும் கேட்கிறது…');
      return once(prompt).then(function (x) { return autoDraw(x, say); });
    });
  }

  /* ---------- pictures: «image» figures drawn as simple black-and-white SVG line art (one request for all pictures of a lesson) ---------- */
  function figPrompt(figs) {
    return ['You are an illustrator for Sri Lankan school textbooks (NIE). Draw each picture below as a clean, simple, accurate BLACK-AND-WHITE line-art SVG for printing on A4 lesson plans and worksheets.',
      'Rules for every SVG:',
      '- <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"> (other sizes allowed, landscape or portrait); white background; stroke="#000", stroke-width 1.5–2.5; fills only white, #fff, #ddd, #999 or #000; no gradients, no images, no scripts, no external links, no CSS @import.',
      '- Scientifically / mathematically correct shapes and proportions, like a textbook diagram (not cartoon). Keep it simple: 15–80 elements.',
      '- If "labels" are given, put each label (letter or Tamil word, exactly as given) in a small <text> (font-size 14–16, font-family sans-serif) with a thin leader line pointing to the correct part. No other text, no title inside the picture.',
      '- The "desc" (Tamil) says what to draw.',
      'Answer with ONE JSON object only: {"<id>": "<svg …>…</svg>", …} – one entry for every id below.',
      '', JSON.stringify(figs.map(function (f) { return { id: f.id, desc: f.desc || '', labels: f.labels || [], subject_hint: String(f.id || '').split('-')[0] }; }), null, 1)].join('\n');
  }
  /* drawFigs([fig…], onStatus) → number of pictures saved on this device */
  function drawFigs(figs, onStatus) {
    var seen = {}, todo = (figs || []).filter(function (f) { if (!f || f.type !== 'image' || !f.id || seen[f.id] || (window.GPFig && GPFig.hasArt(f))) return false; seen[f.id] = 1; return true; }).slice(0, 6);
    if (!todo.length) return Promise.resolve(0);
    return ask(figPrompt(todo), { temp: 0.4, onStatus: onStatus }).then(function (r) {
      var t = r.text, a = t.indexOf('{'), b = t.lastIndexOf('}'), j = {};
      try { j = JSON.parse(t.slice(a, b + 1)); } catch (e) { j = {}; }
      var n = 0;
      todo.forEach(function (f) {
        var url = window.GPFig ? GPFig.cleanSvg(j[f.id]) : '';
        if (url && GPFig.saveArt(f.id, { src: url, ai: r.model, t: Date.now() })) n++;
      });
      return n;
    });
  }
  function figsOf(d) {
    var out = [];
    (function walk(x) { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) return x.forEach(walk); if (x.type === 'image' && x.id && (x.desc || x.labels)) out.push(x); Object.keys(x).forEach(function (k) { if (k !== 'meta') walk(x[k]); }); })(d && d.lessons);
    return out;
  }
  /* after a lesson is made: draw its pictures too (failures are quiet – the teacher still has «✨ AI வரை» / «📷 படம் சேர்») */
  function autoDraw(d, say) {
    var f = figsOf(d).filter(function (x) { return !(window.GPFig && GPFig.hasArt(x)); });
    if (!f.length || ls.get('gp.noautoimg', false)) return Promise.resolve(d);
    (say || function () { })('🖼 படங்களை வரைகிறது (' + f.length + ')…');
    return drawFigs(f, say).then(function () { return d; }, function () { return d; });
  }

  /* real check of a key: list models + one tiny request → {ok, model, quota, msg} */
  function testKey() {
    return models(true).then(function (list) {
      var avail = list.filter(function (m) { return exhausted().indexOf(m) < 0; }), m = avail[0] || list[0];
      return req('models/' + m + ':generateContent', { contents: [{ role: 'user', parts: [{ text: 'Reply with the single word OK' }] }], generationConfig: { maxOutputTokens: 20, temperature: 0 } }).then(function (r) {
        if (r.ok) return { ok: true, model: m, msg: '✓ Key வேலை செய்கிறது – ' + m + ' தயார்.' };
        if (r.status === 429) return { ok: true, quota: true, model: m, msg: '✓ Key சரி – ஆனால் இன்றைய இலவச வரம்பு முடிந்துள்ளது (நாளை தானாகப் புதுப்பிக்கப்படும்). இன்று 📋 Copy முறையைப் பயன்படுத்தலாம்.' };
        if (r.status === 400 && /location|region|country/i.test(r.t)) return { ok: false, msg: '✗ இந்த இடத்திலிருந்து Gemini API க்கு அனுமதி இல்லை (Google கட்டுப்பாடு).' };
        if (r.status === 400 || r.status === 403) return { ok: false, bad: true, msg: '✗ Key ஏற்கப்படவில்லை – முழு key ஐயும் மீண்டும் copy செய்து ஒட்டுக.' };
        return { ok: true, model: m, msg: '✓ Key சேமிக்கப்பட்டது (Gemini சேவை தற்போது தாமதம்: HTTP ' + r.status + ').' };
      });
    }, function (e) {
      if (String(e.message) === 'KEY') return { ok: false, bad: true, msg: '✗ Key ஏற்கப்படவில்லை – முழு key ஐயும் மீண்டும் copy செய்து ஒட்டுக.' };
      return { ok: true, msg: '✓ சேமிக்கப்பட்டது (இப்போது சோதிக்க முடியவில்லை: ' + errText(e) + ')' };
    });
  }
  /* AIza… key out of whatever was pasted (quotes, spaces, «API key: …») */
  function pickKey(txt) { var m = /AIza[0-9A-Za-z_\-]{30,}/.exec(String(txt || '')); return m ? m[0] : String(txt || '').trim(); }
  var KEYURL = 'https://aistudio.google.com/apikey';
  /* key setup card (shared by #/plan and settings) */
  function keyCard(id) {
    var k = key(), saved = ls.get('gp.gkeyAt', '');
    return '<div class="aikey" id="' + id + '"><h4>🔑 இலவச Google இணைப்பு – ஒருமுறை மட்டும்</h4>' +
      (k ? '<p class="keyok">✓ இணைக்கப்பட்டுள்ளது: <code>AIza…' + hx(k.slice(-4)) + '</code>' + (saved ? ' · ' + hx(saved) : '') + ' <button class="figbtn" type="button" id="' + id + 'Test">🔍 சோதி</button></p><details class="keyhow"><summary>வேறு key இட</summary>' : '') +
      '<ol class="ks"><li><a class="bigbtn gem" target="_blank" rel="noopener" href="' + KEYURL + '" id="' + id + 'Open">Google பக்கத்தைத் திற</a><small>உங்கள் Gmail கணக்கால் உள்நுழைக.</small></li>' +
      '<li><b>Create API key</b> அழுத்தி, வரும் key ஐ <b>Copy</b> செய்க.<small>ஏற்கனவே key இருந்தால் புதிதாக வேண்டாம் – அதையே Copy செய்க. «project» கேட்டால் காட்டப்படுவதை அப்படியே தெரிக.</small></li>' +
      '<li><button class="bigbtn copy" type="button" id="' + id + 'Paste">📋 இங்கே ஒட்டு</button><small>GuruPlan க்குத் திரும்பி இதை அழுத்தினால் போதும்.</small></li></ol>' +
      '<p class="keymsg" id="' + id + 'Msg" role="status"></p>' +
      '<details class="keyhand" id="' + id + 'Hand"><summary>ஒட்டு வேலை செய்யவில்லையா?</summary><div class="row"><input class="grow" type="password" autocomplete="off" id="' + id + 'In" placeholder="AIza…">' +
      '<button class="bigbtn copy" type="button" id="' + id + 'Save">சேமி</button></div><small>பெட்டியில் நீண்டு அழுத்தி Paste → சேமி.</small></details>' +
      '<p class="small muted">கட்டணம் இல்லை, கடன் அட்டை தேவையில்லை. Key இந்தச் சாதனத்தில் மட்டும் சேமிக்கப்படும்.</p>' + (k ? '</details>' : '') + '</div>';
  }
  function hx(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function wireKeyCard(id, done) {
    var b = document.getElementById(id + 'Save'), inp = document.getElementById(id + 'In'), msg = document.getElementById(id + 'Msg');
    if (!b) return;
    var op = document.getElementById(id + 'Open'), pa = document.getElementById(id + 'Paste'), te = document.getElementById(id + 'Test');
    function hand() { var h = document.getElementById(id + 'Hand'); if (h) h.open = true; inp.focus(); }
    if (op) op.onclick = function () { GPNav.leaving(); msg.textContent = 'Key ஐ Copy செய்தபின் இங்கே திரும்பி «📋 இங்கே ஒட்டு» அழுத்துக.'; };
    document.addEventListener('visibilitychange', function vis() {   // back from AI Studio with this screen still here
      if (!document.getElementById(id + 'In')) { document.removeEventListener('visibilitychange', vis); return; }
      if (document.visibilityState === 'visible') GPNav.returned();
    });
    if (pa) pa.onclick = function () {
      if (!navigator.clipboard || !navigator.clipboard.readText) { hand(); msg.textContent = 'பெட்டியில் நீண்டு அழுத்தி Paste செய்க.'; return; }
      navigator.clipboard.readText().then(function (t) { var v = pickKey(t); if (/^AIza/.test(v)) { inp.value = v; inp.type = 'password'; b.click(); } else msg.textContent = 'Clipboard இல் Gemini key இல்லை – AI Studio இல் key ஐ Copy செய்து மீண்டும் அழுத்துக.'; },
        function () { hand(); msg.textContent = 'அனுமதி இல்லை – பெட்டியில் நீண்டு அழுத்தி Paste செய்க.'; });
    };
    inp.onpaste = function () { setTimeout(function () { var v = pickKey(inp.value); if (/^AIza/.test(v)) { inp.value = v; b.click(); } }, 30); };
    if (te) te.onclick = function () { te.disabled = true; msg.textContent = 'சோதிக்கிறது…'; testKey().then(function (r) { te.disabled = false; msg.textContent = r.msg; }); };
    b.onclick = function () {
      var v = pickKey(inp.value);
      if (!v) { msg.textContent = 'Key ஐ ஒட்டுக.'; return; }
      if (!/^[A-Za-z0-9_\-]{30,}$/.test(v)) { msg.textContent = 'இது Gemini key போல் இல்லை – AIza… என ஆரம்பிக்கும் முழு key ஐயும் ஒட்டுக.'; return; }
      if (v === key()) { msg.textContent = 'இதே key ஏற்கனவே சேமிக்கப்பட்டுள்ளது ✓'; return; }
      var old = key(); setKey(v); msg.textContent = 'சோதிக்கிறது… (சில வினாடிகள்)'; b.disabled = true;
      testKey().then(function (r) {
        b.disabled = false; msg.textContent = r.msg;
        if (r.bad) { setKey(old); return; }
        var d = new Date(); ls.set('gp.gkeyAt', d.getDate() + '.' + (d.getMonth() + 1) + '.' + d.getFullYear());
        inp.value = ''; if (done) setTimeout(done, 1200);
      });
    };
  }

  return { hasKey: hasKey, key: key, setKey: setKey, models: models, ask: ask, errText: errText, pack: pack, packEntry: packEntry, excerpt: excerpt,
    schemeEntries: schemeEntries, importScheme: importScheme, localScheme: localScheme, deleteScheme: deleteScheme, makeScheme: makeScheme, schemeId: schemeId,
    generate: generate, testKey: testKey, fixLesson: fixLesson, drawFigs: drawFigs, figsOf: figsOf, keyCard: keyCard, wireKeyCard: wireKeyCard };
})();
