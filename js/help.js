/* GuruPlan – ❓ உதவி (in-app guide), written separately in each interface language.
   Keep it in step with the app: when a screen changes, change the matching step here (all three languages). */
var GPHelp = (function () {
  'use strict';
  var T = {
    ta: {
      title: 'உதவி – GuruPlan ஐப் பயன்படுத்துவது எப்படி?',
      intro: 'GuruPlan உங்கள் நேரசூசியைக் கொண்டு ஒவ்வொரு நாளும் எந்த வகுப்புக்கு எந்தப் பாடம் என்று காட்டி, பாடக்குறிப்பு (NIE 01–17), பயிற்சித் தாள், தவணைத் திட்டம் (A3) ஆகியவற்றைத் தயாரிக்கும். எல்லாம் இலவசம்; உங்கள் தகவல்கள் உங்கள் தொலைபேசியில் மட்டும்.',
      sec: [
        ['🚀 முதல் நாள் – 5 படிகள்', [
          '<b>ஆரம்ப அமைப்பு</b>: பெயர், பாடசாலை, பாடசாலை வகை, ஆண்டு → ஒவ்வொரு வகுப்பும் (தரம், பிரிவு, பாடம், வாரப் பாடவேளைகள்). தவணைத் திகதிகளும் அரச விடுமுறைகளும் தானாக வரும்.',
          '<b>⚙ அமைப்புகள் → 🗓 நேரசூசி அட்டவணை</b>: மேலே வகுப்பைத் தொட்டு, அது வரும் கட்டங்களைத் தொடுக. வகுப்புப் பொத்தானில் «3/5» = 5 இல் 3 இடப்பட்டுள்ளன. தேவையை விட அதிகம் இட முயன்றால் app கேட்கும்.',
          '<b>🔑 Gemini key</b> (ஒருமுறை): முதல் முறை «✨ உருவாக்கு» அழுத்தும்போது கேட்கும். «Google பக்கத்தைத் திற» → key ஐ Copy → திரும்பி வந்து «📋 இங்கே ஒட்டு». «✓ Key வேலை செய்கிறது» என வந்தால் சரி.',
          '<b>📆 இன்று</b>: இன்றைய பாடவேளைகள் வரிசையாக. பாடக்குறிப்பு இருந்தால் 📘 / 📝; இல்லையெனின் <b>✨ உருவாக்கு</b>.',
          'பாடம் முடிந்ததும் <b>✓ முடிந்தது</b>; நடக்காவிட்டால் <b>⏭ தள்ளிவை</b> – மீதிப் பாடங்கள் தானாக நகரும்.']],
        ['✨ புதிய பாடக்குறிப்பு', [
          'முகப்பு → <b>✨ புதிய பாடக்குறிப்பு</b> → உங்கள் வகுப்பைத் தொடுக (தரம், பாடம், திகதி தானாக).',
          'தேர்ச்சி மட்டம், பாடவேளை(கள்), அணுகுமுறை, முறைகள், வகுப்பின் திறன் ஆகியவற்றைத் தெரிக; தேவையெனின் «சொந்த வேண்டுகோள்».',
          '<b>✨ உருவாக்கு</b> → 1–3 நிமிடம். பாடக்குறிப்பும் படங்களும் தயாராகி «📘 பாடக்குறிப்பு» பட்டியலில் சேமிக்கப்படும்.',
          'பிடிக்கவில்லையா? மீண்டும் <b>✨ உருவாக்கு</b> – புதிய பதிப்பு. அல்லது பாடக்குறிப்புத் திரையில் <b>🔄 முறையை மாற்று</b>.',
          'Key இல்லாமல்: «📋 prompt ஐ copy» → Gemini app இல் ஒட்டி அனுப்பு → பதிலின் code பெட்டியை Copy → முகப்பில் <b>📋 Gemini பதிலை ஒட்டு</b>.']],
        ['🖼 படங்கள்', [
          'பாடக்குறிப்பிலுள்ள வரைபடங்கள், சுற்றுகள், அட்டவணைகள் app ஆல் துல்லியமாக வரையப்படும்.',
          'உண்மைப் பொருள் படங்கள் (இதயம், மேளம், பூ…) AI ஆல் கோட்டுப் படமாக வரையப்படும். படம் வராத இடத்தில் <b>✨ AI வரை</b> அல்லது <b>📷 படம் சேர்</b> (பாடநூல் படத்தைப் புகைப்படம் எடுத்து) அழுத்துக.',
          'AI வரைந்த படத்தைப் பாடநூலுடன் ஒப்பிட்டுப் பார்க்க. மாற்ற வேண்டுமெனின் படத்தின் மேல் ↺.']],
        ['📅 தவணைத் திட்டம் / 🗓 வாரம்', [
          '<b>📅 தவணைத் திட்டம்</b> → வகுப்பு → தவணை: எல்லாத் தேர்ச்சி மட்டங்களும் திகதிகளுடன் A3 இல். «📦 பாடக்குறிப்புகள்» = அத் தவணையின் எல்லாப் பாடக்குறிப்புகளும் ஒரே PDF.',
          'பாடத்திட்டப் பொதி இல்லாத பாடத்துக்கு «✨ தவணைத் திட்டத்தை உருவாக்கு» – ஆசிரியர் வழிகாட்டியுடன் சரிபார்க்க.',
          '<b>🗓 இந்த வாரம்</b>: வாராந்தத் திட்டம் (A4 landscape) + ஒப்பங்கள்; ◀ ▶ மூலம் வாரங்கள்.']],
        ['🖨 அச்சு / PDF / Word', [
          '<b>🖨 அச்சிடு</b> → அச்சுப் பெட்டியில் «Save as PDF» = PDF கோப்பு. <b>📝 Word</b> = திருத்தக்கூடிய .doc கோப்பு.',
          '<b>⚫ B&W / 🎨 வண்ணம்</b> பொத்தான் அச்சு நிறத்தை மாற்றும்.']],
        ['🌐 மொழி', [
          'மேலே <b>🌐</b> பொத்தான் → தமிழ் / English / සිංහල. பொத்தான்களும் செய்திகளும் மாறும்; பாடக்குறிப்புகள் தமிழ்மொழிமூலமாகவே இருக்கும்.']],
        ['📱 தொலைபேசியில் app ஆக', [
          'முதல் திரையில் அல்லது முகப்பில் <b>📲 App ஆக நிறுவு</b> அழுத்துக (iPhone: Safari → Share ⬆ → Add to Home Screen). WhatsApp இல் இணைப்பைத் திறந்தால் முதலில் ⋮ → Open in Chrome. பின் இணையமின்றியும் சேமித்தவை திறக்கும்.']],
        ['❔ பிரச்சினைகள்', [
          '<b>«இன்றைய இலவச வரம்பு முடிந்தது»</b> – Google இன் நாள் வரம்பு; இலங்கை நேரம் ஏறத்தாழ பிற்பகல் 1:30 க்குப் புதுப்பிக்கப்படும். அதுவரை 📋 Copy முறை.',
          '<b>«Key ஏற்கப்படவில்லை»</b> – AI Studio இல் ஏற்கனவே உள்ள key ஐயே Copy செய்க; ஒவ்வொரு முறையும் புதிய key உருவாக்க வேண்டாம்.',
          '<b>பாடவேளைகள் அதிகமாக / குறைவாக</b> – 🗓 நேரசூசி அட்டவணையில் «இடப்பட்டவை / தேவை» எண்ணைப் பார்த்துத் திருத்துக.',
          '<b>திகதிகள் வரவில்லை</b> – ⚙ அமைப்புகளில் தவணைத் திகதிகள் («📅 அரசாங்கக் கலண்டரை ஏற்று») உள்ளதா எனப் பார்க்க.']]
      ],
      contact: 'தொடர்பு: எஸ். ஹுஸ்னி பாரிஜ் · 075 064 7358 / 078 864 7358'
    },
    en: {
      title: 'Help – how to use GuruPlan',
      tour: '🧭 Guided tour – show me step by step',
      intro: 'GuruPlan uses your timetable to show which class and lesson you have each day, and prepares lesson plans (NIE 01–17), worksheets and A3 term plans. Everything is free; your details stay on your phone. Lesson plans are written in Tamil medium.',
      sec: [
        ['🚀 First day – 5 steps', [
          '<b>First-time setup</b>: name, school, school type, year → each class (grade, division, subject, periods per week). Term dates and public holidays come automatically.',
          '<b>⚙ Settings → 🗓 Timetable grid</b>: tap a class at the top, then the boxes where it comes. «3/5» on a class button = 3 of 5 placed. If you try to place more than needed, the app asks first.',
          '<b>🔑 Gemini key</b> (once): ⚙ Settings → «🔗 Open Google AI Studio in a new tab» → copy the key → come back and press «📋 Paste». «✓ The key works» means it is fine.',
          '<b>📆 Today</b>: today\'s periods in order. If a lesson plan exists you see 📘 / 📝; otherwise press <b>✨ Create</b>.',
          'After the lesson press <b>✓ Done</b>; if it did not happen press <b>⏭ Postpone</b> – the remaining lessons move forward by themselves.']],
        ['✨ New lesson plan', [
          'Home → <b>✨ New lesson plan</b> → tap your class (grade, subject and date fill in).',
          'Choose the competency level, period(s), approach, methods and class ability; add your own request if needed.',
          '<b>✨ Create</b> → 1–3 minutes. The lesson plan and its pictures are made and saved in the «📘 Lesson plan» list.',
          'Not happy? Press <b>✨ Create</b> again for a new version, or <b>🔄 Change method</b> on the lesson plan screen.',
          'Without a key: «📋 copy the prompt» → paste and send in the Gemini app → copy the code box of the answer → Home → <b>📋 Paste Gemini answer</b>.']],
        ['🖼 Pictures', [
          'Graphs, circuits, number lines and tables in a lesson plan are drawn exactly by the app.',
          'Pictures of real things (heart, drum, flower…) are drawn by AI as line art. Where a picture is missing press <b>✨ AI draw</b> or <b>📷 Add photo</b> (take a photo of the textbook figure).',
          'Compare an AI picture with the textbook. To change it press ↺ on the picture.']],
        ['📅 Term plan / 🗓 Week', [
          '<b>📅 Term plan</b> → class → term: every competency level with dates on A3. «📦 Lesson plans» = all lesson plans of that term in one PDF.',
          'For a subject without a scheme press «✨ Create the term plan» – check it with the Teacher\'s Guide.',
          '<b>🗓 This week</b>: weekly plan (A4 landscape) with signatures; move between weeks with ◀ ▶.']],
        ['🖨 Print / PDF / Word', [
          '<b>🖨 Print</b> → choose «Save as PDF» in the print box to get a PDF. <b>📝 Word</b> = an editable .doc file.',
          'The <b>⚫ B&W / 🎨 Colour</b> button changes print colours.']],
        ['🌐 Language', [
          'The <b>🌐</b> button at the top → தமிழ் / English / සිංහල. Buttons and messages change; lesson plans stay in Tamil medium.']],
        ['📱 As an app on your phone', [
          'Press <b>📲 Install the app</b> on the first screen or on home (iPhone: Safari → Share ⬆ → Add to Home Screen). If you opened the link in WhatsApp, first ⋮ → Open in Chrome. Saved items then open even without internet.']],
        ['❔ Problems', [
          '<b>«Today\'s free limit is used up»</b> – Google\'s daily limit; it renews around 1:30 pm Sri Lanka time. Until then use 📋 Copy.',
          '<b>«Key not accepted»</b> – copy the key that is already in AI Studio; do not create a new key every time.',
          '<b>Too many / too few periods</b> – check «placed / needed» in 🗓 Timetable grid and correct it.',
          '<b>No dates</b> – check the term dates in ⚙ Settings («📅 Load the government calendar»).']]
      ],
      contact: 'Contact: S. Husni Pareej · 075 064 7358 / 078 864 7358'
    },
    si: {
      title: 'උදව් – GuruPlan භාවිත කරන්නේ කෙසේද?',
      tour: '🧭 මඟපෙන්වීමේ චාරිකාව – පියවරෙන් පියවර',
      intro: 'GuruPlan ඔබේ කාලසටහන අනුව සෑම දිනකම කුමන පන්තියට කුමන පාඩමද යන්න පෙන්වා, පාඩම් සැලසුම් (NIE 01–17), වැඩ පත්‍රිකා සහ A3 වාර සැලසුම් සකසයි. සියල්ල නොමිලේ; ඔබේ තොරතුරු ඔබේ දුරකථනයේ පමණි. පාඩම් සැලසුම් දෙමළ මාධ්‍යයෙන් ලියැවේ.',
      sec: [
        ['🚀 පළමු දිනය – පියවර 5', [
          '<b>මූලික සැකසුම</b>: නම, පාසල, පාසල් වර්ගය, වර්ෂය → එක් එක් පන්තිය (ශ්‍රේණිය, අංශය, විෂය, සතියට කාලච්ඡේද). වාර දින හා රජයේ නිවාඩු ස්වයංක්‍රීයව ලැබේ.',
          '<b>⚙ සැකසුම් → 🗓 කාලසටහන් වගුව</b>: ඉහළින් පන්තිය ඔබා, එය එන කොටු ඔබන්න. පන්ති බොත්තමේ «3/5» = 5න් 3ක් දමා ඇත. අවශ්‍ය ප්‍රමාණයට වඩා දැමීමට ගියොත් app එක අසයි.',
          '<b>🔑 Gemini key</b> (එක් වරක්): ⚙ සැකසුම් → «🔗 Google AI Studio නව tab එකක විවෘත කරන්න» → key පිටපත් කරන්න → ආපසු පැමිණ «📋 අලවන්න». «✓ Key ක්‍රියා කරයි» ලැබුණොත් හරි.',
          '<b>📆 අද</b>: අද කාලච්ඡේද පිළිවෙළින්. පාඩම් සැලැස්මක් ඇත්නම් 📘 / 📝; නැත්නම් <b>✨ සාදන්න</b>.',
          'පාඩම අවසන් වූ පසු <b>✓ අවසන්</b>; සිදු නොවූයේ නම් <b>⏭ කල් දමන්න</b> – ඉතිරි පාඩම් ස්වයංක්‍රීයව ඉදිරියට යයි.']],
        ['✨ නව පාඩම් සැලැස්ම', [
          'මුල් පිටුව → <b>✨ නව පාඩම් සැලැස්ම</b> → ඔබේ පන්තිය ඔබන්න (ශ්‍රේණිය, විෂය, දිනය ස්වයංක්‍රීයව).',
          'නිපුණතා මට්ටම, කාලච්ඡේදය(යන්), ප්‍රවේශය, ක්‍රම, පන්තියේ හැකියාව තෝරන්න; අවශ්‍ය නම් ඔබේම ඉල්ලීම.',
          '<b>✨ සාදන්න</b> → මිනිත්තු 1–3. පාඩම් සැලැස්ම හා රූප සකස් වී «📘 පාඩම් සැලැස්ම» ලැයිස්තුවේ සුරැකේ.',
          'කැමති නැද්ද? නැවත <b>✨ සාදන්න</b> – නව අනුවාදයක්. නැතහොත් <b>🔄 ක්‍රමය වෙනස් කරන්න</b>.',
          'Key නැතිව: «📋 prompt පිටපත් කරන්න» → Gemini app එකේ අලවා යවන්න → පිළිතුරේ code කොටුව පිටපත් කරන්න → <b>📋 Gemini පිළිතුර අලවන්න</b>.']],
        ['🖼 රූප', [
          'ප්‍රස්තාර, පරිපථ, සංඛ්‍යා රේඛා, වගු app එක නිවැරදිව අඳියි.',
          'සැබෑ වස්තු රූප (හදවත, බෙරය, මල…) AI මගින් රේඛා චිත්‍ර ලෙස ඇඳේ. රූපයක් නැති තැන <b>✨ AI අඳින්න</b> හෝ <b>📷 ඡායාරූපය එක් කරන්න</b> (පෙළපොතේ රූපය ඡායාරූප කර) ඔබන්න.',
          'AI රූපය පෙළපොත සමඟ සසඳන්න. වෙනස් කිරීමට රූපය මත ↺.']],
        ['📅 වාර සැලැස්ම / 🗓 සතිය', [
          '<b>📅 වාර සැලැස්ම</b> → පන්තිය → වාරය: සියලු නිපුණතා මට්ටම් දින සමඟ A3 මත. «📦 පාඩම් සැලසුම්» = එම වාරයේ සියලු පාඩම් සැලසුම් එක් PDF එකක.',
          'සැලැස්මක් නැති විෂයකට «✨ වාර සැලැස්ම සාදන්න» – ගුරු මාර්ගෝපදේශය සමඟ පරීක්ෂා කරන්න.',
          '<b>🗓 මෙම සතිය</b>: සතිපතා සැලැස්ම (A4 landscape) අත්සන් සමඟ; ◀ ▶ මගින් සති.']],
        ['🖨 මුද්‍රණය / PDF / Word', [
          '<b>🖨 මුද්‍රණය</b> → මුද්‍රණ කවුළුවේ «Save as PDF» = PDF ගොනුව. <b>📝 Word</b> = සංස්කරණය කළ හැකි .doc ගොනුව.',
          '<b>⚫ B&W / 🎨 වර්ණ</b> බොත්තම මුද්‍රණ වර්ණ වෙනස් කරයි.']],
        ['🌐 භාෂාව', [
          'ඉහළ <b>🌐</b> බොත්තම → தமிழ் / English / සිංහල. බොත්තම් හා පණිවිඩ වෙනස් වේ; පාඩම් සැලසුම් දෙමළ මාධ්‍යයෙන්ම පවතී.']],
        ['📱 දුරකථනයේ app එකක් ලෙස', [
          'පළමු තිරයේ හෝ මුල් පිටුවේ <b>📲 App එක ස්ථාපනය කරන්න</b> ඔබන්න (iPhone: Safari → Share ⬆ → Add to Home Screen). WhatsApp හි සබැඳිය විවෘත කළේ නම් පළමුව ⋮ → Open in Chrome. පසුව අන්තර්ජාලය නැතිවත් සුරැකි දේ විවෘත වේ.']],
        ['❔ ගැටලු', [
          '<b>«අද නොමිලේ සීමාව අවසන්»</b> – Google දෛනික සීමාව; ශ්‍රී ලංකා වේලාවෙන් දළ වශයෙන් ප.ව. 1:30ට අලුත් වේ. ඒ දක්වා 📋 Copy ක්‍රමය.',
          '<b>«Key පිළිගත්තේ නැත»</b> – AI Studio හි දැනටමත් ඇති key එකම පිටපත් කරන්න; සෑම වරම නව key සාදන්න එපා.',
          '<b>කාලච්ඡේද වැඩි / අඩු</b> – 🗓 කාලසටහන් වගුවේ «දැමූ / අවශ්‍ය» බලා නිවැරදි කරන්න.',
          '<b>දින නොලැබේ</b> – ⚙ සැකසුම්වල වාර දින («📅 රජයේ දින දර්ශනය පූරණය කරන්න») ඇත්දැයි බලන්න.']]
      ],
      contact: 'සම්බන්ධතා: එස්. හුස්නි පාරීජ් · 075 064 7358 / 078 864 7358'
    }
  };
  function view(env) {
    var L = T[window.GPI18N ? GPI18N.lang() : 'ta'] || T.ta;
    var h = '<div class="help noi18n"><p class="help-intro">' + L.intro + '</p>' + L.sec.map(function (s, i) {
      return '<details class="help-sec"' + (i === 0 ? ' open' : '') + '><summary>' + s[0] + '</summary><ol>' + s[1].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol></details>';
    }).join('') + '<a class="riesbox" href="https://edureformfact.moe.gov.lk/" target="_blank" rel="noopener"><span>🏛</span><div><b>சீர்திருத்தச் செய்தி உண்மையா?</b><small>கல்வி அமைச்சின் RIES தளத்தில் சரிபாருங்கள் – உறுதிப்படுத்தப்பட்ட பதிவுகளும் வினா அனுப்பும் வசதியும் · Is this reform news true? Check the Ministry\'s RIES portal</small></div></a>' +
      '<p class="small muted">' + L.contact + '</p></div>';
    env.app.innerHTML = env.bar(L.title) + '<div class="help"><a href="#" class="bigbtn gem tourbtn" data-tour>' + (L.tour || '🧭 வழிகாட்டல் சுற்றுலா – படிப்படியாகக் காட்டு') + '</a></div>' + h;
    env.wireBar();
  }
  return { view: view };
})();
