/* GuruPlan – lesson JSON checker. Same rules the Skill / prompt states; used on import now, by the generator script and server later.
   GPCheck.parse(text) → {data} | {error, hint};  GPCheck.lessons(data) → [{n, topic, warn:[...]}] */
var GPCheck = (function () {
  'use strict';
  /* SMART learning outcomes (same rules as tools/gen_library.py): observable -வர் verb, specific, one sentence */
  var VAGUE = /(விளங்கிக்\s?கொள்வ|புரிந்து\s?கொள்வ|அறிந்து\s?கொள்வ|தெரிந்து\s?கொள்வ|கற்றுக்\s?கொள்வ|உணர்ந்து\s?கொள்வ|பரிச்சயமடைவ|(?:^|[^\u0B80-\u0BFF])அறிவ|(?:^|[^\u0B80-\u0BFF])உணர்வ)(ர்|ார்)/;
  var MEND = [[/(விளங்கிக்|புரிந்து)\s?கொள்வ(ர்|ார்)/g, 'விளக்குவ$2'], [/(அறிந்து|தெரிந்து)\s?கொள்வ(ர்|ார்)/g, 'இனங்காண்ப$2'],
    [/(^|[^\u0B80-\u0BFF])அறிவ(ர்|ார்)/g, '$1இனங்காண்ப$2'], [/(^|[^\u0B80-\u0BFF])உணர்வ(ர்|ார்)/g, '$1கலந்துரையாடலில் வெளிப்படுத்துவ$2']];
  function mendLo(L) { if (Array.isArray(L.lo)) L.lo = L.lo.map(function (x) { x = String(x); MEND.forEach(function (m) { x = x.replace(m[0], m[1]); }); return x; }); return L; }
  function smart(L) {
    var w = [];
    (L.lo || []).forEach(function (x, i) {
      x = String(x).trim(); var m = VAGUE.exec(x);
      if (m) w.push('கற்றல் பேறு ' + (i + 1) + ' SMART அல்ல: அளக்க முடியாத வினை «' + m[0].replace(/^[^\u0B80-\u0BFF]/, '') + '»');
      else if (x.length < 25) w.push('கற்றல் பேறு ' + (i + 1) + ' SMART அல்ல: மிகச் சுருக்கம்');
      else if (!/ர்[.।]?\s*$/.test(x.replace(/\s*\([^()]*\)\s*\.?\s*$/, ''))) w.push('கற்றல் பேறு ' + (i + 1) + ' SMART அல்ல: மாணவர் செயல் வினையுடன் (-வர்) முடிய வேண்டும்');
    });
    return w;
  }
  var NEED = ['n', 'topic', 'comp', 'lvl', 'lo', 'act', 'meth', 'res', 'steps', 'eval', 'att'];
  function parse(txt) {
    txt = String(txt || '').replace(/^﻿/, '').trim();
    if (!txt) return { error: 'ஒட்டப்பட்ட உரை வெறுமையாக உள்ளது.' };
    var m = /```(?:json)?\s*([\s\S]*?)```/.exec(txt); if (m) txt = m[1];
    else txt = txt.replace(/^[\s\S]*?```(?:json)?\s*/, ''); // opening fence without closing (cut-off reply)
    var a = txt.indexOf('{'), b = txt.lastIndexOf('}');
    if (a < 0) return { error: 'JSON கண்டுபிடிக்க முடியவில்லை.', hint: 'Gemini பதிலில் உள்ள code பெட்டியின் «Copy» பொத்தானை அழுத்தி மீண்டும் ஒட்டுக.' };
    txt = txt.slice(a, b + 1);
    try { var j = JSON.parse(txt); }
    catch (e) {
      var open = (txt.match(/{/g) || []).length - (txt.match(/}/g) || []).length;
      return { error: 'JSON முழுமையில்லை / பிழையுள்ளது.', hint: open > 0 ? 'பதில் இடையில் வெட்டப்பட்டுள்ளது போல் தெரிகிறது. Gemini இடம் «continue / தொடர்க» எனக் கேட்டு, அல்லது ஒரு பாடவேளையை மட்டும் கேட்டு மீண்டும் முயல்க.' : 'முழுப் பதிலையும் (முதல் { முதல் கடைசி } வரை) copy செய்து ஒட்டுக.' };
    }
    if (Array.isArray(j)) j = { meta: {}, lessons: j };
    if (j && !j.lessons && j.steps) j = { meta: j.meta || {}, lessons: [j] };
    if (!j || !j.lessons || !j.lessons.length) return { error: '"lessons" பகுதி இல்லை – இது GuruPlan பாடக்குறிப்பு JSON அல்ல.' };
    return { data: j };
  }
  function lessons(d) {
    var meta = d.meta || {}, pm = +meta.period_min || 0;
    return d.lessons.map(function (L) {
      var w = smart(L);
      NEED.forEach(function (k) { if (L[k] == null || L[k] === '') w.push('«' + k + '» இல்லை'); });
      var steps = L.steps || [], sum = steps.reduce(function (a, s) { return a + (+s.min || 0); }, 0), ev = +((L.eval || {}).min) || 0;
      var p = pm || (sum + ev === 50 ? 50 : 40);
      if (sum + ev !== p) w.push('நேரம்: படிகள் ' + sum + ' + மதிப்பீடு ' + ev + ' = ' + (sum + ev) + ' (தேவை ' + p + ')');
      if (steps.length && (steps.length < 3 || steps.length > 5)) w.push('படிகள் ' + steps.length + ' (3–5 தேவை)');
      steps.forEach(function (s, i) { if (!(s.t || []).length || !(s.s || []).length) w.push('படி ' + (i + 1) + ': ஆசிரியர் / மாணவர் செயற்பாடு இல்லை'); });
      if ((L.lo || []).length && L.lo.length !== 3) w.push('கற்றல் பேறுகள் ' + L.lo.length + ' (3 தேவை)');
      var ws = (L.att || []).filter(function (a) { return a.type === 'ws'; })[0];
      if (!ws) w.push('பயிற்சித் தாள் இல்லை'); else if (!(ws.key || []).length) w.push('விடைக் குறிப்பு இல்லை');
      var figs = 0; JSON.stringify(L, function (k, v) { if (k === 'fig' && v) { figs++; if (v.type === 'diagram' && v.template === 'circuit' && (v.params && (v.params.items || []).indexOf('voltmeter') >= 0)) w.push('வோல்ற்றுமானி தொடர் சுற்றில் (தானாகத் திருத்தப்படும்)'); } return v; });
      if (figs > 6) w.push('படங்கள் ' + figs + ' (அதிகபட்சம் 6)'); else if (figs < 2) w.push('படங்கள் ' + figs + ' (குறைந்தது 3 வேண்டும்)');
      return { n: L.n, topic: L.topic_short || L.topic || '', warn: w };
    });
  }
  return { parse: parse, lessons: lessons, smart: smart, mendLo: mendLo };
})();
