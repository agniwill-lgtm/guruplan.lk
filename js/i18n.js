/* GuruPlan – interface language (தமிழ் / English / සිංහල).
   The app is written in Tamil; for English or Sinhala this file translates what the teacher SEES on screen (buttons, titles,
   messages, dialogs) after each screen is drawn. Lesson plans, worksheets, term plans (everything inside table.sheet),
   text boxes and the prompts sent to Gemini stay in Tamil – the content language does not change.
   Language: localStorage gp.lang = 'ta' | 'en' | 'si'.  Add a phrase: one line «தமிழ்|English|සිංහල» in DICT below. */
var GPI18N = (function () {
  'use strict';
  var KEY = 'gp.lang', LANGS = [['ta', 'தமிழ்', 'த'], ['en', 'English', 'EN'], ['si', 'සිංහල', 'සි']];
  var lang = 'ta';
  try { lang = localStorage.getItem(KEY) || 'ta'; } catch (e) { }
  if (!/^(ta|en|si)$/.test(lang)) lang = 'ta';

  /* ---- dictionary: Tamil | English | Sinhala ---- */
  var DICT = [
    // common words (also used inside longer messages)
    'தரம்|Grade|ශ්‍රේණිය', 'பாடம்|Subject|විෂය', 'பாடங்கள்|Subjects|විෂයයන්', 'வகுப்பு|Class|පන්තිය', 'வகுப்புகள்|Classes|පන්ති',
    'பிரிவு|Division|අංශය', 'பாடவேளை|Period|කාලච්ඡේදය', 'பாடவேளைகள்|periods|කාලච්ඡේද', 'பா.வே.|P.|කා.', 'பா.வே|P.|කා.',
    'நிமிடம்|minutes|මිනිත්තු', 'நிமி|min|මිනි.', 'வாரம்|Week|සතිය', 'தவணை|Term|වාරය', 'தவணைகள்|Terms|වාර',
    'முதலாம் தவணை|First term|පළමු වාරය', 'இரண்டாம் தவணை|Second term|දෙවන වාරය', 'மூன்றாம் தவணை|Third term|තෙවන වාරය',
    '1ம் தவணை|Term 1|1 වන වාරය', '2ம் தவணை|Term 2|2 වන වාරය', '3ம் தவணை|Term 3|3 වන වාරය',
    'ஞாயிறு|Sunday|ඉරිදා', 'திங்கள்|Monday|සඳුදා', 'செவ்வாய்|Tuesday|අඟහරුවාදා', 'புதன்|Wednesday|බදාදා', 'வியாழன்|Thursday|බ්‍රහස්පතින්දා', 'வெள்ளி|Friday|සිකුරාදා', 'சனி|Saturday|සෙනසුරාදා',
    'இன்று|Today|අද', 'இந்த வாரம்|This week|මෙම සතිය', 'இவ்வாரம்|This week|මෙම සතිය', 'திகதி|Date|දිනය', 'நேரம்|Time|කාලය',
    'மட்டம்|Level|මට්ටම', 'தேர்ச்சி|Competency|නිපුණතාව', 'தேர்ச்சி மட்டம்|Competency level|නිපුණතා මට්ටම', 'தேர்ச்சி மட்டங்கள்|Competency levels|නිපුණතා මට්ටම්',
    'அலகு|Unit|ඒකකය', 'பாடப்பரப்பு|Topic|විෂය කරුණ', 'மொத்தம்|Total|එකතුව', '=உண்டு|Yes|ඇත', '=இல்லை|No|නැත', '=ஆம்|Yes|ඔව්',
    'பாடக்குறிப்பு|Lesson plan|පාඩම් සැලැස්ම', 'பாடக்குறிப்புகள்|Lesson plans|පාඩම් සැලසුම්', 'பயிற்சித் தாள்|Worksheet|වැඩ පත්‍රිකාව', 'பயிற்சித்தாள்|Worksheet|වැඩ පත්‍රිකාව', 'பயிற்சித் தாள்கள்|Worksheets|වැඩ පත්‍රිකා',
    'தவணைத் திட்டம்|Term plan|වාර සැලැස්ම', 'நேரசூசி|Timetable|කාලසටහන', 'நேரசூசி அட்டவணை|Timetable grid|කාලසටහන් වගුව', 'அமைப்புகள்|Settings|සැකසුම්',
    'நூலகம்|Library|පුස්තකාලය', 'பாடத்திட்டம்|Syllabus / scheme|විෂය නිර්දේශය', 'ஆசிரியர் வழிகாட்டி|Teacher\'s Guide|ගුරු මාර්ගෝපදේශය', 'பாடநூல்|Textbook|පෙළපොත',
    'ஆசிரியர்|Teacher|ගුරුවරයා', 'பாடசாலை|School|පාසල', 'பெயர்|Name|නම', 'ஆண்டு|Year|වර්ෂය', 'ஆரம்பம்|Start|ආරම්භය', 'முடிவு|End|අවසානය', '=முதல்|From|සිට', '=வரை|To|දක්වා',
    'விடுமுறை|Holiday|නිවාඩුව', 'விடுமுறைகள்|Holidays|නිවාඩු', 'கணிப்பீடு|Assessment|ඇගයීම', 'மீட்டல்|Revision|පුනරීක්ෂණය', 'குறிப்பு|Note|සටහන', '=தேவை|needed|අවශ්‍යයි',
    'தானாக|Automatic|ස්වයංක්‍රීය', '=அடுத்து|Next|ඊළඟ', '=பின்|Back|ආපසු', '=பின்னர்|Later|පසුව', '=சேமி|Save|සුරකින්න', '=நீக்கு|Delete|මකන්න', 'பதிப்பு|Version|අනුවාදය', '=விருப்பம்|optional|විකල්ප',
    'தமிழ்|Tamil|දෙමළ', 'சிங்களம்|Sinhala|සිංහල', 'முஸ்லிம்|Muslim|මුස්ලිම්', 'ஆங்கிலம்|English|ඉංග්‍රීසි', 'வகுப்பின் திறன்|Class ability|පන්තියේ හැකියාව',
    '=குறைவு|short|අඩුයි', '=அதிகம்|too many|වැඩියි', '=தோல்வி|failed|අසාර්ථකයි', 'உருவாக்கப்பட்டன|created|සාදන ලදී', 'ஏற்றுகிறது…|Loading…|පූරණය වෙමින්…', 'சோதிக்கிறது…|Checking…|පරීක්ෂා කරමින්…',
    // home
    'ஆசிரியரின் திட்டத் துணை|The teacher\'s planning companion|ගුරුවරයාගේ සැලසුම් සහායකයා',
    'இன்றைய பாடவேளைகள் · ✓ முடிந்தது / ⏭ தள்ளிவை|Today\'s periods · ✓ done / ⏭ postpone|අද කාලච්ඡේද · ✓ අවසන් / ⏭ කල් දමන්න',
    'வாராந்தத் திட்டம் · நேரசூசி|Weekly plan · timetable|සතිපතා සැලැස්ම · කාලසටහන', 'மாணவருக்கு · விடைக் குறிப்புடன்|For students · with answer key|සිසුන්ට · පිළිතුරු සමඟ',
    'A3 · திகதிகள் தானாக|A3 · dates filled automatically|A3 · දින ස්වයංක්‍රීයව', 'புதிய பாடக்குறிப்பு|New lesson plan|නව පාඩම් සැලැස්ම',
    'தெரிவுகள் → ✨ உருவாக்கு|Choose → ✨ Create|තෝරන්න → ✨ සාදන්න', 'தெரிவுகள் → Gemini · ஒருமுறை key|Choose → Gemini · key once|තෝරන්න → Gemini · එක් වරක් key',
    '📋 Gemini பதிலை ஒட்டு|📋 Paste Gemini answer|📋 Gemini පිළිතුර අලවන්න', 'Gemini பதிலை ஒட்டு|Paste Gemini answer|Gemini පිළිතුර අලවන්න',
    'Copy செய்த JSON ஐ ஒட்டித் திறக்க (தொலைபேசிக்குச் சிறந்தது)|Paste the copied JSON to open it (best on phones)|පිටපත් කළ JSON අලවා විවෘත කරන්න (දුරකථනයට සුදුසුයි)',
    '📁 JSON கோப்பைத் திற|📁 Open JSON file|📁 JSON ගොනුව විවෘත කරන්න',
    'முதலில் அமைப்புகளில் உங்கள் வகுப்புகளையும் நேரசூசியையும் இடுக|First add your classes and timetable in Settings|පළමුව සැකසුම්වල ඔබේ පන්ති හා කාලසටහන ඇතුළත් කරන්න',
    'எஸ். ஹுஸ்னி பாரிஜ்|S. Husni Pareej|එස්. හුස්නි පාරීජ්',
    // lists
    'பயிற்சித் தாள் – தெரிக|Worksheet – choose|වැඩ පත්‍රිකාව – තෝරන්න', 'பாடக்குறிப்பு – தெரிக|Lesson plan – choose|පාඩම් සැලැස්ම – තෝරන්න',
    '📋 ஒட்டு|📋 Paste|📋 අලවන්න', '📁 திற|📁 Open|📁 විවෘත කරන්න', 'உங்கள் வகுப்புகளுக்கு|For your classes|ඔබේ පන්ති සඳහා', 'மாதிரிப் பாடக்குறிப்புகள்|Sample lesson plans|ආදර්ශ පාඩම් සැලසුම්',
    'இன்னும் பாடக்குறிப்புகள் இல்லை|no lesson plans yet|තවම පාඩම් සැලසුම් නැත', '✨ புதிய பாடக்குறிப்பு உருவாக்கு|✨ Create a new lesson plan|✨ නව පාඩම් සැලැස්මක් සාදන්න',
    'பாடக்குறிப்புகள் இல்லை.|No lesson plans.|පාඩම් සැලසුම් නැත.', 'இந்தக் கோப்பை நீக்கவா?|Delete this file?|මෙම ගොනුව මකන්නද?', 'பாடக்குறிப்பு கிடைக்கவில்லை|Lesson plan not found|පාඩම් සැලැස්ම හමු නොවීය', 'கிடைக்கவில்லை|Not found|හමු නොවීය',
    '🔄 முறையை மாற்று|🔄 Change method|🔄 ක්‍රමය වෙනස් කරන්න', '🔑 விடை|🔑 Answers|🔑 පිළිතුරු', '🖨 அச்சிடு|🖨 Print|🖨 මුද්‍රණය', '🎨 வண்ணம்|🎨 Colour|🎨 වර්ණ',
    'அச்சுப் பெட்டியில் «Save as PDF / PDF ஆகச் சேமி» என்பதைத் தெரிக|In the print box choose «Save as PDF»|මුද්‍රණ කවුළුවේ «Save as PDF» තෝරන්න',
    'Word கோப்பு பதிவிறக்கப்பட்டது ✓ (Word / WPS / Google Docs இல் திறக்கலாம்)|Word file downloaded ✓ (open in Word / WPS / Google Docs)|Word ගොනුව බාගත විය ✓ (Word / WPS / Google Docs හි විවෘත කළ හැක)',
    'கோப்பு சேர்க்கப்பட்டது ✓|File added ✓|ගොනුව එක් කළා ✓', 'வாசிக்க முடியாத கோப்பு|Unreadable file|කියවිය නොහැකි ගොනුවකි', 'சேமிக்க இடமில்லை – பழைய கோப்புகளை நீக்குக|No space to save – delete old files|සුරැකීමට ඉඩ නැත – පැරණි ගොනු මකන්න',
    // term plan
    'தவணைத் திட்டம் – வகுப்பைத் தெரிக|Term plan – choose a class|වාර සැලැස්ම – පන්තිය තෝරන්න', 'வகுப்புகள் இல்லை|No classes|පන්ති නැත', 'அமைப்புகளில் சேர்க்க|Add in Settings|සැකසුම්වල එක් කරන්න',
    '📦 பாடக்குறிப்புகள்|📦 Lesson plans|📦 පාඩම් සැලසුම්', 'இப் பாடத்துக்குத் தவணைத் திட்டப் பொதி இன்னும் இல்லை|This subject has no term-plan scheme yet|මෙම විෂයට තවම වාර සැලසුම් පැකේජයක් නැත',
    '✨ தவணைத் திட்டத்தை உருவாக்கு|✨ Create the term plan|✨ වාර සැලැස්ම සාදන්න', '✨ AI உருவாக்கிய பாடத்திட்டம்|✨ AI-made scheme|✨ AI සෑදූ සැලැස්ම', '🔄 நீக்கி மீள உருவாக்கு|🔄 Delete and remake|🔄 මකා නැවත සාදන්න',
    'முதலில் Gemini key ஐ இட்டு «சேமி» அழுத்துக|First paste your Gemini key and press «Save»|පළමුව Gemini key අලවා «සුරකින්න» ඔබන්න', 'AI பாடத்திட்டத்தை நீக்கி மீண்டும் உருவாக்கவா?|Delete the AI scheme and make it again?|AI සැලැස්ම මකා නැවත සාදන්නද?',
    // paste
    '✓ திற|✓ Open|✓ විවෘත කරන්න', '📋 Clipboard இலிருந்து எடு|📋 Take from clipboard|📋 Clipboard එකෙන් ගන්න', '✕ அழி|✕ Clear|✕ මකන්න', 'பாடக்குறிப்பு சேமிக்கப்பட்டது|Lesson plan saved|පාඩම් සැලැස්ම සුරකින ලදී', 'சரிபார்ப்பு ✓|Checked ✓|පරීක්ෂා කළා ✓',
    'கீழே ஒட்டி|Paste below and press|පහතින් අලවා ඔබන්න', 'அழுத்துக|press|ඔබන්න', 'அனுமதி இல்லை – பெட்டியில் நீண்டு அழுத்தி ஒட்டுக|No permission – long-press the box and paste|අවසරය නැත – කොටුව දිගු වේලා ඔබා අලවන්න',
    // settings
    'முன்பள்ளி|Pre-school|පෙර පාසල', 'அட்டவணையில் மாற்று|Change on the grid|වගුවේ වෙනස් කරන්න', 'நேரசூசி (நாளுக்குப் பாடவேளைகள்)|Timetable (periods per day)|කාලසටහන (දිනකට කාලච්ඡේද)',
    'வகுப்புகளும் நேரசூசியும்|Classes and timetable|පන්ති හා කාලසටහන', 'சீர்திருத்த வகுப்புகள் 50 நிமிடம் (7 பாடவேளை), ஏனையவை 40 நிமிடம் (8 பாடவேளை) – தேவையெனின் மாற்றலாம்|Reform classes: 50 minutes (7 periods), others 40 minutes (8 periods) – you can change this|ප්‍රතිසංස්කරණ පන්ති මිනිත්තු 50 (කාලච්ඡේද 7), අනෙක් ඒවා මිනිත්තු 40 (කාලච්ඡේද 8) – අවශ්‍ය නම් වෙනස් කළ හැක',
    '🗓 நேரசூசி அட்டவணை (கிழமை × பாடவேளை)|🗓 Timetable grid (day × period)|🗓 කාලසටහන් වගුව (දිනය × කාලච්ඡේදය)', '➕ வகுப்பைச் சேர்|➕ Add class|➕ පන්තියක් එක් කරන්න',
    'தவணைத் திகதிகள்|Term dates|වාර දින', 'பாடசாலை வகை|School type|පාසල් වර්ගය', 'தமிழ்ப் பாடசாலை|Tamil school|දෙමළ පාසල', 'முஸ்லிம் பாடசாலை|Muslim school|මුස්ලිම් පාසල', 'சிங்களப் பாடசாலை|Sinhala school|සිංහල පාසල', 'தமிழ் / சிங்களப் பாடசாலை|Tamil / Sinhala school|දෙමළ / සිංහල පාසල',
    '📅 அரசாங்கக் கலண்டரை ஏற்று|📅 Load the government calendar|📅 රජයේ දින දර්ශනය පූරණය කරන්න', 'அரச விடுமுறைகள்|Public holidays|රජයේ නිවාඩු', 'கட்டங்கள்|Phases|අදියර', 'விடுமுறை நாட்கள்|Holidays|නිවාඩු දින',
    'போயா, அரச விடுமுறைகள், பாடசாலை நிகழ்வுகள் – சனி, ஞாயிறு தானாக விலக்கப்படும்|Poya, public holidays, school events – Saturdays and Sundays are skipped automatically|පෝය, රජයේ නිවාඩු, පාසල් උත්සව – සෙනසුරාදා, ඉරිදා ස්වයංක්‍රීයව ඉවත් වේ',
    '➕ விடுமுறை|➕ Holiday|➕ නිවාඩුව', '✨ Gemini (பாடக்குறிப்பு உருவாக்க)|✨ Gemini (to create lesson plans)|✨ Gemini (පාඩම් සැලසුම් සෑදීමට)', '🗑 Key ஐ நீக்கு|🗑 Remove key|🗑 Key ඉවත් කරන්න',
    'ஆரம்ப அமைப்பு|First-time setup|මූලික සැකසුම', '🧭 கேள்வி-கேள்வியாக மீண்டும் அமை|🧭 Set up again, question by question|🧭 ප්‍රශ්නයෙන් ප්‍රශ්නය නැවත සකසන්න', 'காட்சி|Display|දර්ශනය',
    'வண்ண அச்சு (இல்லையெனின் கறுப்பு-வெள்ளை)|Colour printing (otherwise black & white)|වර්ණ මුද්‍රණය (නැතිනම් කළු-සුදු)', 'எல்லா அமைப்புகளும் இந்தச் சாதனத்தில் மட்டும் சேமிக்கப்படுகின்றன|All settings are saved on this device only|සියලු සැකසුම් මෙම උපාංගයේ පමණක් සුරැකේ',
    'Gemini key ஐ இந்தச் சாதனத்திலிருந்து நீக்கவா?|Remove the Gemini key from this device?|මෙම උපාංගයෙන් Gemini key ඉවත් කරන්නද?', 'இந்த வகுப்பை நீக்கவா?|Delete this class?|මෙම පන්තිය මකන්නද?',
    'கலண்டர் ஏற்றப்பட்டது ✓|Calendar loaded ✓|දින දර්ශනය පූරණය විය ✓', 'கலண்டர் இன்னும் app இல் இல்லை|The calendar is not in the app yet|දින දර්ශනය තවම app එකේ නැත', 'மொழி|Language|භාෂාව', 'இடைமுக மொழி|App language|යෙදුම් භාෂාව',
    'வளங்கள் · தரம்|Resources · Grade|සම්පත් · ශ්‍රේණිය', 'இந்தத் தேர்ச்சி மட்டத்துக்கான வளங்கள் விரைவில் சேர்க்கப்படும் (வள நூலகம்)|Resources for this competency level will be added soon (resource library)|මෙම නිපුණතා මට්ටමට සම්පත් ඉක්මනින් එක් කෙරේ',
    '← பின்|← Back|← ආපසු', '💬 கருத்தும் பயன்பாட்டு எண்ணிக்கையும்|💬 Feedback and usage count|💬 අදහස් සහ භාවිත ගණන', '💬 கருத்து / யோசனை அனுப்பு|💬 Send feedback / an idea|💬 අදහසක් / යෝජනාවක් යවන්න', '📊 அநாமதேயப் பயன்பாட்டு எண்ணிக்கை – நாளுக்கு ஒருமுறை: தரம், பாடம் மட்டும் (பெயர், பாடசாலை, மாணவர் விபரம் அனுப்பப்படா)|📊 Anonymous usage count – once a day: grade and subject only (no name, school or student details are sent)|📊 නිර්නාමික භාවිත ගණන – දිනකට වරක්: ශ්‍රේණිය හා විෂය පමණි (නම, පාසල, සිසු විස්තර යවනු නොලැබේ)', '💬 கருத்து / யோசனை|💬 Feedback / idea|💬 අදහස් / යෝජනා', '📨 அனுப்பு|📨 Send|📨 යවන්න', 'கருத்து / யோசனை|Feedback / idea|අදහස් / යෝජනා', '🌐 இடைமுக மொழி|🌐 App language|🌐 යෙදුම් භාෂාව', 'பொத்தான்கள், செய்திகள் இந்த மொழியில் வரும்; பாடக்குறிப்புகள் தமிழ்மொழிமூலமாகவே இருக்கும்.|Buttons and messages appear in this language; lesson plans stay in Tamil medium.|බොත්තම් හා පණිවිඩ මෙම භාෂාවෙන් පෙනේ; පාඩම් සැලසුම් දෙමළ මාධ්‍යයෙන්ම පවතී.',
    // bottom buttons, install / share sheet, simpler set-up
    "முகப்பு|Home|මුල් පිටුව",
    "மேலும்|More|තවත්",
    "🖨 அச்சிடு / PDF|🖨 Print / PDF|🖨 මුද්‍රණය / PDF",
    "🔗 அனுப்பு|🔗 Send|🔗 යවන්න",
    "மாற்று|Change|වෙනස් කරන්න",
    "பின்னர்|Later|පසුව",
    "📲 நிறுவு|📲 Install|📲 ස්ථාපනය",
    "GuruPlan ஐ உங்கள் தொலைபேசியில் வைத்திருங்கள்|Keep GuruPlan on your phone|GuruPlan ඔබේ දුරකථනයේ තබාගන්න",
    "முகப்புத் திரையில் ஐகான் வரும். அடுத்த முறை ஒரே தொடுகையில் திறக்கலாம் – இணையம் இல்லாவிட்டாலும்.|You get an icon on the home screen. Next time it opens with one tap – even without internet.|මුල් තිරයේ අයිකනයක් එයි. ඊළඟ වතාවේ එක් ස්පර්ශයකින් විවෘත වේ – අන්තර්ජාලය නැතිව වුවද.",
    "GuruPlan உங்களுக்கு உதவுகிறதா?|Is GuruPlan helping you?|GuruPlan ඔබට උපකාරීද?",
    "உங்கள் பாடசாலையில் இன்னொரு ஆசிரியருக்கும் அனுப்புங்கள்.|Send it to another teacher at your school.|ඔබේ පාසලේ තවත් ගුරුවරයෙකුට යවන්න.",
    "💬 WhatsApp இல் அனுப்பு|💬 Send on WhatsApp|💬 WhatsApp හි යවන්න",
    "இப்போது வேண்டாம்|Not now|දැන් එපා",
    "🎁 சக ஆசிரியருக்குக் கொடு|🎁 Give it to a colleague|🎁 සගයෙකුට දෙන්න",
    "உங்கள் பெயரும் பாடசாலையும்?|Your name and school?|ඔබේ නම සහ පාසල?",
    "✓ சரி, தொடங்குவோம்|✓ OK, let's start|✓ හරි, පටන් ගනිමු",
    "எல்லாம் சரியா? பின்னரும் ⚙ அமைப்புகளில் மாற்றலாம்.|All correct? You can change it later in ⚙ Settings.|සියල්ල හරිද? පසුව ⚙ සැකසුම් තුළ වෙනස් කළ හැක.",
    "🔑 இலவச Google இணைப்பு – ஒருமுறை மட்டும்|🔑 Free Google connection – only once|🔑 නොමිලේ Google සම්බන්ධතාව – එක් වරක් පමණි",
    "Google பக்கத்தைத் திற|Open the Google page|Google පිටුව විවෘත කරන්න",
    "உங்கள் Gmail கணக்கால் உள்நுழைக.|Sign in with your Gmail account.|ඔබේ Gmail ගිණුමෙන් පිවිසෙන්න.",
    "📋 இங்கே ஒட்டு|📋 Paste here|📋 මෙහි අලවන්න",
    "GuruPlan க்குத் திரும்பி இதை அழுத்தினால் போதும்.|Come back to GuruPlan and just tap this.|GuruPlan වෙත ආපසු පැමිණ මෙය ඔබන්න.",
    "ஒட்டு வேலை செய்யவில்லையா?|Paste not working?|ඇලවීම ක්‍රියා නොකරයිද?",
    "முதல் முறை மட்டும் இலவச Google இணைப்பு கேட்கப்படும் – 2 நிமிடம்|The first time only, a free Google connection is asked – 2 minutes|පළමු වරට පමණක් නොමිලේ Google සම්බන්ධතාවක් අසයි – විනාඩි 2",
    "GuruPlan ஐ Chrome இல் திறக்கிறோம்|Opening GuruPlan in Chrome|GuruPlan Chrome හි විවෘත කරමු",
    "Chrome இல் ஒரே தொடுகையில் app ஆக நிறுவலாம். தானாகத் திறக்காவிட்டால் கீழே அழுத்துக.|In Chrome it installs as an app with one tap. If it does not open by itself, tap below.|Chrome හි එක් ස්පර්ශයකින් app එකක් ලෙස ස්ථාපනය කළ හැක. ස්වයංක්‍රීයව විවෘත නොවේ නම් පහත ඔබන්න.",
    "Chrome இல் திற →|Open in Chrome →|Chrome හි විවෘත කරන්න →",
    "Chrome இல்லை – இங்கேயே தொடர்க|No Chrome – continue here|Chrome නැත – මෙහිම ඉදිරියට",
    // onboarding
    'வணக்கம்! 🙏|Welcome! 🙏|ආයුබෝවන්! 🙏', 'GuruPlan உங்கள் பாடக்குறிப்பு, பயிற்சித் தாள், தவணைத் திட்டம் ஆகியவற்றைத் தானாகத் தயாரிக்கும்.|GuruPlan prepares your lesson plans, worksheets and term plans for you.|GuruPlan ඔබේ පාඩම් සැලසුම්, වැඩ පත්‍රිකා සහ වාර සැලසුම් ස්වයංක්‍රීයව සකසයි.',
    '🧭 முடிந்ததும் app ஒவ்வொரு பகுதியையும் படிப்படியாகக் காட்டும்.|🧭 When done, the app will show you each part step by step.|🧭 අවසන් වූ පසු යෙදුම එක් එක් කොටස පියවරෙන් පියවර පෙන්වයි.', '🧭 வழிகாட்டல் சுற்றுலா|🧭 Guided tour|🧭 මඟපෙන්වීමේ චාරිකාව',
    'அதற்கு முன்|Before that, just|ඊට පෙර', 'சில கேள்விகள்|a few questions|ප්‍රශ්න කිහිපයක්', 'மட்டும் – ஒரு நிமிடம் போதும். பதில்கள் இந்தத் தொலைபேசியில் மட்டும் சேமிக்கப்படும்; பின்னர் ⚙ அமைப்புகளில் மாற்றலாம்.|– one minute is enough. Answers are saved on this phone only; you can change them later in ⚙ Settings.|පමණි – විනාඩියක් ප්‍රමාණවත්. පිළිතුරු මෙම දුරකථනයේ පමණක් සුරැකේ; පසුව ⚙ සැකසුම්වල වෙනස් කළ හැක.',
    'தொடங்குவோம் →|Let\'s start →|අපි පටන් ගනිමු →', 'அடுத்து →|Next →|ඊළඟ →', 'உங்கள் பெயர் என்ன?|What is your name?|ඔබේ නම කුමක්ද?', 'பாடக்குறிப்பிலும் தவணைத் திட்டத்திலும் அச்சிடப்படும்.|It is printed on lesson plans and term plans.|පාඩම් සැලසුම් හා වාර සැලසුම්වල මුද්‍රණය වේ.',
    'உங்கள் பாடசாலை?|Your school?|ඔබේ පාසල?', 'உங்கள் பாடசாலை வகை?|Your school type?|ඔබේ පාසල් වර්ගය?', 'தவணைகள் பல கட்டங்களாக|terms in several parts|වාර අදියර කිහිපයකින්',
    'கல்வி அமைச்சின் தவணைக் கலண்டர் இதன்படி தானாக அமையும்.|The Ministry of Education term calendar is set from this.|අධ්‍යාපන අමාත්‍යාංශයේ වාර දින දර්ශනය මේ අනුව සැකසේ.',
    'எந்தக் கல்வியாண்டுக்கான திட்டம்?|Plan for which school year?|කුමන අධ්‍යයන වර්ෂය සඳහාද?', 'சீர்திருத்த வகுப்புகளின் பாடவேளை நேரம் (40 / 50 நிமி) இதன்படி தானாக அமையும்.|Period length of reform classes (40 / 50 min) is set from this.|ප්‍රතිසංස්කරණ පන්තිවල කාලච්ඡේද දිග (මිනි. 40 / 50) මේ අනුව සැකසේ.',
    'அடுத்த வகுப்பு – எந்தத் தரம்?|Next class – which grade?|ඊළඟ පන්තිය – කුමන ශ්‍රේණියද?', 'நீங்கள் கற்பிக்கும் வகுப்பு – எந்தத் தரம்?|The class you teach – which grade?|ඔබ උගන්වන පන්තිය – කුමන ශ්‍රේණියද?', 'ஒவ்வொரு வகுப்பையும் தனித்தனியாகச் சேர்ப்போம்.|We add each class one by one.|එක් එක් පන්තිය වෙන වෙනම එක් කරමු.',
    'எந்தப் பிரிவு?|which division?|කුමන අංශයද?', 'பிரிவு இல்லை|No division|අංශයක් නැත', 'எந்தப் பாடம்?|which subject?|කුමන විෂයද?', 'பாடத்தைத் தெரிக|Choose the subject|විෂය තෝරන්න',
    'நேரசூசியில் எந்த நாட்களில் எத்தனை பாடவேளை?|how many periods on which days?|කුමන දිනවල කාලච්ඡේද කීයද?', 'இதைக் கொண்டே பாடக்குறிப்பு, தவணைத் திட்டத் திகதிகள் தானாகக் கணிக்கப்படும்.|Lesson plan and term-plan dates are worked out from this.|පාඩම් හා වාර සැලසුම් දින මේ අනුව ගණනය වේ.',
    'குறைந்தது ஒரு நாளில் பாடவேளையை இடுக|Add a period on at least one day|අවම වශයෙන් එක් දිනකට කාලච්ඡේදයක් දමන්න', 'பாடவேளைகள் · ஒவ்வொன்றும்|periods · each|කාලච්ඡේද · එකක්',
    'வகுப்புகள் ✓|Classes ✓|පන්ති ✓', '➕ இன்னொரு வகுப்பு / பாடம்|➕ Another class / subject|➕ තවත් පන්තියක් / විෂයයක්', 'வேறு வகுப்புகளிலும் கற்பிக்கிறீர்களா?|Do you teach other classes too?|ඔබ වෙනත් පන්තිවලටත් උගන්වනවාද?',
    'அரசாங்கக் கலண்டரைத் தேடுகிறது…|Looking for the government calendar…|රජයේ දින දර්ශනය සොයමින්…', 'தவணைகள் – தானாக ✓|Terms – automatic ✓|වාර – ස්වයංක්‍රීය ✓', 'அரச / போயா விடுமுறைகள் தானாகக் கழிக்கப்படும்|Public / Poya holidays are skipped automatically|රජයේ / පෝය නිවාඩු ස්වයංක්‍රීයව අඩු වේ',
    '✎ எங்கள் பாடசாலைத் திகதிகள் வேறு – கையால் இடுக|✎ Our school dates differ – enter by hand|✎ අපේ පාසල් දින වෙනස් – අතින් ඇතුළත් කරන්න', 'கல்வி அமைச்சின் சுற்றறிக்கைப்படி|as per the Ministry of Education circular|අධ්‍යාපන අමාත්‍යාංශ චක්‍රලේඛය අනුව', '✓ சரி, அடுத்து|✓ OK, next|✓ හරි, ඊළඟ',
    'அரசாங்கக் கலண்டர் இன்னும் app இல் இல்லை|The government calendar is not in the app yet|රජයේ දින දර්ශනය තවම app එකේ නැත', 'பின்னர் இடுகிறேன்|I\'ll add later|පසුව දමන්නම්',
    'Gemini இல் GuruPlan Skill உங்களிடம் உள்ளதா?|Do you have the GuruPlan Skill in Gemini?|ඔබට Gemini හි GuruPlan Skill තිබේද?', 'இல்லை / தெரியாது|No / don\'t know|නැත / නොදනිමි', 'ஆம், உண்டு|Yes, I have|ඔව්, ඇත', 'சிறிய prompt|short prompt|කෙටි prompt',
    'பரிந்துரை · எந்த Gmail, Gemini, ChatGPT இலும் வேலை செய்யும்|Recommended · works with any Gmail, Gemini, ChatGPT|නිර්දේශිතයි · ඕනෑම Gmail, Gemini, ChatGPT සමඟ ක්‍රියා කරයි',
    'புதிய பாடக்குறிப்பு தயாரிக்க AI க்கு அனுப்பும் முறை. பின்னர் மாற்றலாம்|How new lesson plans are sent to AI. You can change it later|නව පාඩම් සැලසුම් AI වෙත යවන ආකාරය. පසුව වෙනස් කළ හැක',
    'சரிபார்த்து உறுதிப்படுத்துக|Check and confirm|පරීක්ෂා කර තහවුරු කරන්න', '✓ சேமித்து உள்ளே செல்|✓ Save and go in|✓ සුරකා ඇතුළු වන්න', 'தயவுசெய்து நிரப்புக|Please fill this in|කරුණාකර පුරවන්න',
    'சேமிக்கப்பட்டது ✓ – GuruPlan க்கு வரவேற்கிறோம்!|Saved ✓ – welcome to GuruPlan!|සුරැකිණි ✓ – GuruPlan වෙත සාදරයෙන් පිළිගනිමු!', 'முழு prompt (Skill தேவையில்லை)|Full prompt (no Skill needed)|සම්පූර්ණ prompt (Skill අවශ්‍ය නැත)', 'GuruPlan Skill உண்டு|Has GuruPlan Skill|GuruPlan Skill ඇත',
    'பட்டியலில் இல்லையெனின் இங்கே எழுதுக|If not in the list, write it here|ලැයිස්තුවේ නැත්නම් මෙහි ලියන්න', 'உங்கள் இடைமுக மொழியைத் தெரிக|Choose your app language|ඔබේ යෙදුම් භාෂාව තෝරන්න',
    // plan (teacher's choices)
    'புதிய பாடக்குறிப்பு – ஆசிரியர் தெரிவு|New lesson plan – teacher\'s choices|නව පාඩම් සැලැස්ම – ගුරු තේරීම්', 'என் வகுப்புகள்|My classes|මගේ පන්ති', 'தெரிந்தால் நேரமும் திகதியும் தானாக|pick one – time and date fill in automatically|තෝරාගත් විට කාලය හා දිනය ස්වයංක්‍රීයව',
    'அணுகுமுறை|Approach|ප්‍රවේශය', 'கற்பித்தல் முறைகள்|Teaching methods|ඉගැන්වීමේ ක්‍රම', 'நுட்பங்கள்|Techniques|ශිල්පීය ක්‍රම', 'பல தெரியலாம்|you may choose several|කිහිපයක් තෝරා ගත හැක', 'சொந்த வேண்டுகோள்|Your own request|ඔබේම ඉල්ලීම',
    'மாணவர் மையம்|Student-centred|ශිෂ්‍ය කේන්ද්‍රීය', 'ஆசிரியர் மையம்|Teacher-centred|ගුරු කේන්ද්‍රීය', 'கலப்பு|Mixed|මිශ්‍ර', 'சராசரி|Average|සාමාන්‍ය', 'உயர் அடைவு|High achieving|ඉහළ සාධන', 'அடைவு குறைந்தோர் அதிகம்|Many low achievers|අඩු සාධන සිසුන් වැඩි', 'கலப்புத் திறன்|Mixed ability|මිශ්‍ර හැකියා',
    'பெரும்பாலான நேரம் மாணவர் செயற்பாடு; ஆசிரியர் வழிப்படுத்துநர்|Mostly student activity; the teacher guides|වැඩි කාලයක් සිසු ක්‍රියාකාරකම්; ගුරුවරයා මඟ පෙන්වයි',
    'ஆசிரியர் விளக்கம் / செய்துகாட்டல்; வினாக்கள் மூலம் மாணவர் பங்கேற்பு|Teacher explains / demonstrates; students take part through questions|ගුරු පැහැදිලි කිරීම / ආදර්ශනය; ප්‍රශ්න මගින් සිසු සහභාගිත්වය',
    'ஆசிரியர் அறிமுகம் → மாணவர் செயற்பாடு → ஆசிரியர் தொகுப்பு|Teacher introduces → student activity → teacher sums up|ගුරු හැඳින්වීම → සිසු ක්‍රියාකාරකම → ගුරු සාරාංශය',
    'குழுச் செயற்பாடு|Group work|කණ්ඩායම් ක්‍රියාකාරකම', 'செயற்பாட்டு முறை|Activity method|ක්‍රියාකාරකම් ක්‍රමය', 'செய்துகாட்டல்|Demonstration|ආදර්ශනය', 'கண்டறிதல் முறை|Discovery method|සොයාගැනීමේ ක්‍රමය', 'கலந்துரையாடல்|Discussion|සාකච්ඡාව',
    'பரிசோதனை முறை|Experiment method|පරීක්ෂණ ක්‍රමය', 'வினாக்கட்டல்|Questioning|ප්‍රශ්න කිරීම', 'நடிப்பு / பாத்திரமேற்றல்|Drama / role play|රංගනය / චරිත නිරූපණය', 'கள ஆய்வு|Field study|ක්ෂේත්‍ර අධ්‍යයනය', 'செயற்றிட்ட முறை|Project method|ව්‍යාපෘති ක්‍රමය',
    'பிரசினம் தீர்த்தல்|Problem solving|ගැටලු විසඳීම', '5E மாதிரி|5E model|5E ආකෘතිය', 'விரிவுரை கலந்த கலந்துரையாடல்|Lecture with discussion|දේශන සහිත සාකච්ඡාව', 'கதை கூறல்|Storytelling|කතන්දර කීම', 'விளையாட்டு முறை|Game method|ක්‍රීඩා ක්‍රමය',
    'மூளைச்சலவை|Brainstorming|මොළයට කුණාටු', 'இணைந்து கற்றல்|Cooperative learning|සහයෝගී ඉගෙනුම', 'சிந்தி–இணை–பகிர்|Think–pair–share|සිතන්න–යුගල–බෙදාගන්න', 'நிலையச் சுழற்சி|Station rotation|මධ්‍යස්ථාන භ්‍රමණය', 'எண்ணக்கரு வரைபடம்|Concept map|සංකල්ප සිතියම', 'சக மதிப்பீடு|Peer assessment|සම වයස් ඇගයීම', 'வெளியேறும் அட்டை|Exit card|පිටවීමේ කාඩ්පත',
    '🔒 மாணவர் பெயர், தொலைபேசி எண் போன்ற தனிப்பட்ட தகவல்களை இங்கே இட வேண்டாம் – இவை AI க்கு அனுப்பப்படும்.|🔒 Do not enter personal details such as student names or phone numbers – this is sent to AI.|🔒 සිසුන්ගේ නම්, දුරකථන අංක වැනි පුද්ගලික තොරතුරු මෙහි නොදමන්න – මේවා AI වෙත යවනු ලැබේ.',
    'பாடக்குறிப்பை உருவாக்கு|Create the lesson plan|පාඩම් සැලැස්ම සාදන්න', '✨ உருவாக்கு|✨ Create|✨ සාදන්න', '✨ மீண்டும் உருவாக்கு (புதிய பதிப்பு)|✨ Create again (new version)|✨ නැවත සාදන්න (නව අනුවාදය)', '✨ மீண்டும்|✨ Again|✨ නැවත', '✨ தொடர்க|✨ Continue|✨ ඉදිරියට',
    '📚 ஆசிரியர் வழிகாட்டி + பாடநூல் பொதி சேர்க்கப்படும் – பாடத்திட்டத்துக்கு இசைவாக.|📚 The Teacher\'s Guide + textbook pack is included – in line with the syllabus.|📚 ගුරු මාර්ගෝපදේශය + පෙළපොත් පැකේජය එක් කෙරේ – විෂය නිර්දේශයට අනුකූලව.',
    'ஒவ்வொரு முறையும் வேறுபட்ட பதிப்பு வரும்.|Each time you get a different version.|සෑම වරම වෙනස් අනුවාදයක් ලැබේ.', 'அல்லது 📋 prompt ஐ copy செய்து Gemini app / வேறு AI இல் (key இல்லாமல்)|or 📋 copy the prompt into the Gemini app / another AI (no key)|නැතහොත් 📋 prompt පිටපත් කර Gemini app / වෙනත් AI එකක (key නැතිව)',
    'என்னிடம் GuruPlan Skill உண்டு|I have the GuruPlan Skill|මට GuruPlan Skill ඇත', 'Skill இல்லை / வேறு AI|No Skill / another AI|Skill නැත / වෙනත් AI', '✨ Gemini திற|✨ Open Gemini|✨ Gemini විවෘත කරන්න',
    'Copy ஆனது ✓ – இனி Gemini இல் ஒட்டுக|Copied ✓ – now paste it in Gemini|පිටපත් විය ✓ – දැන් Gemini හි අලවන්න', 'நீண்டு அழுத்தி Copy செய்க|Long-press and copy|දිගු වේලා ඔබා පිටපත් කරන්න', 'தெரிவுகளை மீளமைக்கவா?|Reset the choices?|තේරීම් යළි සකසන්නද?',
    'பாடநூல் / ஆசிரியர் வழிகாட்டிப் பகுதிகளைத் தெரிகிறது…|Choosing textbook / Teacher\'s Guide parts…|පෙළපොත / ගුරු මාර්ගෝපදේශ කොටස් තෝරමින්…', 'பாடக்குறிப்பு தயார்|lesson plan(s) ready|පාඩම් සැලැස්ම සූදානම්', '✓ பாடக்குறிப்பு தயார்|✓ Lesson plan ready|✓ පාඩම් සැලැස්ම සූදානම්',
    'பிடிக்கவில்லையா? தெரிவுகளை மாற்றி அல்லது அப்படியே மீண்டும்|Not happy? Change the choices, or just press again|කැමති නැද්ද? තේරීම් වෙනස් කර හෝ එලෙසම නැවත', 'புதிய பதிப்பு வரும்.|– a new version comes.|– නව අනුවාදයක් ලැබේ.',
    'தவணைத் திகதிகளும் நேரசூசியும் அமைப்புகளில் இருந்தால் திகதி தானாக வரும்.|If term dates and timetable are in Settings, the date comes automatically.|වාර දින හා කාලසටහන සැකසුම්වල ඇත්නම් දිනය ස්වයංක්‍රීයව ලැබේ.',
    'முறையை மாற்று|Change method|ක්‍රමය වෙනස් කරන්න', 'தற்போதைய முறைகள்|Current methods|වත්මන් ක්‍රම', '✕ சாதாரண முறைக்கு|✕ Back to normal|✕ සාමාන්‍ය ක්‍රමයට',
    'வேறுபடுத்தப்பட்ட செயற்பாடுகள் – அடிப்படை / மேலதிகப் பணிகள்|Differentiated activities – basic / extra tasks|වෙනස් කළ ක්‍රියාකාරකම් – මූලික / අතිරේක කාර්ය', 'பாடநூல் மட்டத்தில், படிப்படியாக|At textbook level, step by step|පෙළපොත් මට්ටමින්, පියවරෙන් පියවර',
    'சவாலான சிந்தனை வினாக்கள், ஆழமான பிரயோகம்|Challenging thinking questions, deeper application|අභියෝගාත්මක චින්තන ප්‍රශ්න, ගැඹුරු යෙදීම', 'சிறு படிகள், அதிக உதாரணங்கள், மீட்டல், எளிய மொழி, ஊக்கப்படுத்தல்|Small steps, more examples, revision, simple language, encouragement|කුඩා පියවර, වැඩි උදාහරණ, පුනරීක්ෂණය, සරල භාෂාව, දිරිගැන්වීම',
    'அன்றாட வாழ்க்கை / உள்ளூர்ச் சூழல் உதாரணம்|Everyday life / local example|එදිනෙදා ජීවිතය / ප්‍රාදේශීය උදාහරණය', 'சிறு கதை அல்லது நிகழ்வு|Short story or event|කෙටි කතාවක් හෝ සිදුවීමක්', 'விளையாட்டு / போட்டி|Game / competition|ක්‍රීඩාව / තරගය', 'புதிர் அல்லது சவால் வினா|Puzzle or challenge question|ප්‍රහේලිකාව හෝ අභියෝග ප්‍රශ්නය',
    'படம் / வரைபடம் / பொருள் காட்சி|Picture / diagram / object display|රූපය / රූප සටහන / වස්තු ප්‍රදර්ශනය', 'சிறு செயன்முறை அல்லது பரிசோதனை|Short activity or experiment|කෙටි ක්‍රියාකාරකමක් හෝ පරීක්ෂණයක්', 'குழு விவாதம் / பாத்திரமேற்றல்|Group debate / role play|කණ්ඩායම් විවාදය / චරිත නිරූපණය',
    'மட்ட இலக்கம்|Level number|මට්ටම් අංකය', 'தேர்ச்சி மட்டம் / பாடப்பரப்பு|Competency level / topic|නිපුණතා මට්ටම / විෂය කරුණ', 'மொத்தப் பாடவேளை|Total periods|මුළු කාලච්ඡේද', 'பாடத்திட்டப் பொதி ஏற்றப்படுகிறது…|Loading the scheme…|සැලැස්ම පූරණය වෙමින්…', 'ஆசிரியர் வழிகாட்டியிலுள்ளவாறு|as in the Teacher\'s Guide|ගුරු මාර්ගෝපදේශයේ පරිදි',
    'இப் பாடத்துக்குப் பொதி இன்னும் இல்லை – Gemini தனது அறிவைப் பயன்படுத்தும்; ஆசிரியர் வழிகாட்டியுடன் சரிபார்க்க.|No pack for this subject yet – Gemini uses its own knowledge; check with the Teacher\'s Guide.|මෙම විෂයට තවම පැකේජයක් නැත – Gemini තම දැනුම භාවිත කරයි; ගුරු මාර්ගෝපදේශය සමඟ පරීක්ෂා කරන්න.',
    '📚 ஆசிரியர் வழிகாட்டிப் பகுதி சேர்க்கப்படும்.|📚 The Teacher\'s Guide part is included.|📚 ගුරු මාර්ගෝපදේශ කොටස එක් කෙරේ.', 'சிறிய prompt · Gemini|short prompt · Gemini|කෙටි prompt · Gemini', 'முழு விதிகளுடன் · Gemini, ChatGPT, Claude|with full rules · Gemini, ChatGPT, Claude|සම්පූර්ණ නීති සමඟ · Gemini, ChatGPT, Claude',
    'எ.கா.|e.g.|උදා.', 'ஆ.வ.|TG|ගු.මා.',
    // Gemini messages
    'இன்றைய இலவச Gemini வரம்பு முடிந்தது. நாளை மீண்டும் முயல்க (அல்லது 📋 Copy மூலம் Gemini app இல்).|Today\'s free Gemini limit is used up. Try again tomorrow (or use 📋 Copy with the Gemini app).|අද නොමිලේ Gemini සීමාව අවසන්. හෙට නැවත උත්සාහ කරන්න (නැතහොත් 📋 Copy මගින් Gemini app එකේ).',
    'இணைய இணைப்பு இல்லை – இணைப்பைச் சரிபார்த்து மீண்டும் அழுத்துக.|No internet – check the connection and press again.|අන්තර්ජාලය නැත – සම්බන්ධතාව පරීක්ෂා කර නැවත ඔබන්න.',
    'Gemini key சரியில்லை அல்லது இயங்கவில்லை. ⚙ → 🔑 Gemini key இல் மீண்டும் இடுக.|The Gemini key is wrong or not working. Enter it again in ⚙ → 🔑 Gemini key.|Gemini key වැරදියි හෝ ක්‍රියා නොකරයි. ⚙ → 🔑 Gemini key හි නැවත ඇතුළත් කරන්න.',
    'Gemini சேவை தாமதம் – மீண்டும் முயல்கிறது…|Gemini is slow – trying again…|Gemini සේවාව ප්‍රමාදයි – නැවත උත්සාහ කරමින්…', 'இணைய இணைப்புப் பிழை – மீண்டும் முயல்கிறது…|Connection error – trying again…|සම්බන්ධතා දෝෂයක් – නැවත උත්සාහ කරමින්…',
    'எழுதுகிறது… 1–3 நிமிடம் ஆகலாம்|is writing… may take 1–3 minutes|ලියමින්… මිනිත්තු 1–3ක් ගත විය හැක', 'வேக வரம்பு|Speed limit|වේග සීමාව', 'வினாடி காத்திருக்கிறது…|seconds waiting…|තත්පර රැඳී සිටිමින්…',
    'சிறு திருத்தம் தேவை – Gemini இடம் மீண்டும் கேட்கிறது…|Small fix needed – asking Gemini again…|කුඩා නිවැරදි කිරීමක් – Gemini වෙතින් නැවත අසමින්…', 'பதில் முழுமையில்லை – மீண்டும் கேட்கிறது…|Answer incomplete – asking again…|පිළිතුර අසම්පූර්ණයි – නැවත අසමින්…',
    'பாடநூல் / ஆசிரியர் வழிகாட்டிப் பொதியை ஏற்றுகிறது…|Loading the textbook / Teacher\'s Guide pack…|පෙළපොත / ගුරු මාර්ගෝපදේශ පැකේජය පූරණය කරමින්…', 'பதில் நீளம் அதிகம் – குறைந்த பாடவேளைகளைத் தெரிக|Answer too long – choose fewer periods|පිළිතුර දිගු වැඩියි – කාලච්ඡේද අඩුවෙන් තෝරන්න',
    // key card
    '🔑 உங்கள் இலவச Gemini key – ஒருமுறை மட்டும்|🔑 Your free Gemini key – only once|🔑 ඔබේ නොමිලේ Gemini key – එක් වරක් පමණි', 'Key பெறுவது எப்படி? (2 நிமிடம்)|How to get a key? (2 minutes)|Key ලබා ගන්නේ කෙසේද? (මිනිත්තු 2)', 'புதிய key இடுவது எப்படி?|How to add a new key?|නව key එකක් දමන්නේ කෙසේද?',
    '🔗 Google AI Studio ஐப் புதிய tab இல் திற|🔗 Open Google AI Studio in a new tab|🔗 Google AI Studio නව tab එකක විවෘත කරන්න', '(aistudio.google.com/apikey) – உங்கள் Gmail இல் உள்நுழைக.|(aistudio.google.com/apikey) – sign in with your Gmail.|(aistudio.google.com/apikey) – ඔබේ Gmail මගින් ඇතුළු වන්න.',
    'ஏற்கனவே key பட்டியலில் இருந்தால் புதிதாக உருவாக்க வேண்டாம்|If a key is already in the list, do not create a new one|ලැයිස්තුවේ දැනටමත් key එකක් ඇත්නම් අලුතින් සාදන්න එපා', '– அந்த key ஐத் தொட்டு|– tap that key and|– එම key එක ඔබා', 'செய்க.|it.|කරන්න.',
    'பட்டியல் வெறுமையாக இருந்தால் மட்டும்|Only if the list is empty, press|ලැයිස්තුව හිස් නම් පමණක්', 'அழுத்துக. «project» கேட்டால் காட்டப்படும் project ஐ (Default Gemini Project) அப்படியே தெரிக.|. If it asks for a «project», just choose the one shown (Default Gemini Project).|ඔබන්න. «project» ඉල්ලුවොත් පෙන්වන project එක (Default Gemini Project) එලෙසම තෝරන්න.',
    'இந்தப் பக்கத்துக்குத் திரும்பி|Come back to this page and press|මෙම පිටුවට ආපසු පැමිණ', 'அழுத்துக (அல்லது பெட்டியில் நீண்டு அழுத்தி Paste) →|(or long-press the box and Paste) →|ඔබන්න (නැතහොත් කොටුව දිගු වේලා ඔබා Paste) →',
    '📋 ஒட்டு|📋 Paste|📋 අලවන්න', '✓ Key சேமிக்கப்பட்டுள்ளது:|✓ Key saved:|✓ Key සුරකා ඇත:', '🔍 சோதி|🔍 Test|🔍 පරීක්ෂා කරන්න',
    'இலவசம் – கட்டணம் இல்லை, கடன் அட்டை தேவையில்லை. Key இந்தச் சாதனத்தில் மட்டும் சேமிக்கப்படும்; Google க்கு மட்டுமே அனுப்பப்படும்.|Free – no payment, no credit card. The key is saved on this device only and sent only to Google.|නොමිලේ – ගෙවීමක් නැත, ණය කාඩ්පතක් අවශ්‍ය නැත. Key මෙම උපාංගයේ පමණක් සුරැකේ; Google වෙත පමණක් යවනු ලැබේ.',
    'Key இந்தச் சாதனத்தில் மட்டும் சேமிக்கப்பட்டுள்ளது; Google க்கு மட்டுமே அனுப்பப்படும்.|The key is saved on this device only and sent only to Google.|Key මෙම උපාංගයේ පමණක් සුරැකේ; Google වෙත පමණක් යවනු ලැබේ.',
    'Key ஐ copy செய்தபின் இங்கே திரும்பி «📋 ஒட்டு» அழுத்துக.|After copying the key, come back here and press «📋 Paste».|Key පිටපත් කළ පසු මෙහි ආපසු පැමිණ «📋 අලවන්න» ඔබන්න.',
    'Clipboard இல் Gemini key இல்லை – AI Studio இல் key ஐ Copy செய்து மீண்டும் அழுத்துக.|No Gemini key in the clipboard – copy the key in AI Studio and press again.|Clipboard එකේ Gemini key නැත – AI Studio හි key පිටපත් කර නැවත ඔබන්න.',
    'அனுமதி இல்லை – பெட்டியில் நீண்டு அழுத்தி Paste செய்க.|No permission – long-press the box and Paste.|අවසරය නැත – කොටුව දිගු වේලා ඔබා Paste කරන්න.', 'பெட்டியில் நீண்டு அழுத்தி Paste செய்க.|Long-press the box and Paste.|කොටුව දිගු වේලා ඔබා Paste කරන්න.',
    'Key ஐ ஒட்டுக.|Paste the key.|Key අලවන්න.', 'இது Gemini key போல் இல்லை – AIza… என ஆரம்பிக்கும் முழு key ஐயும் ஒட்டுக.|This does not look like a Gemini key – paste the whole key starting with AIza….|මෙය Gemini key එකක් ලෙස නොපෙනේ – AIza… යනුවෙන් ආරම්භ වන සම්පූර්ණ key එක අලවන්න.',
    'இதே key ஏற்கனவே சேமிக்கப்பட்டுள்ளது ✓|This key is already saved ✓|මෙම key දැනටමත් සුරකා ඇත ✓', 'சோதிக்கிறது… (சில வினாடிகள்)|Checking… (a few seconds)|පරීක්ෂා කරමින්… (තත්පර කිහිපයක්)',
    '✓ Key வேலை செய்கிறது –|✓ The key works –|✓ Key ක්‍රියා කරයි –', 'தயார்.|ready.|සූදානම්.',
    '✓ Key சரி – ஆனால் இன்றைய இலவச வரம்பு முடிந்துள்ளது (நாளை தானாகப் புதுப்பிக்கப்படும்). இன்று 📋 Copy முறையைப் பயன்படுத்தலாம்.|✓ The key is fine – but today\'s free limit is used up (it renews by itself tomorrow). Today you can use the 📋 Copy method.|✓ Key හරි – නමුත් අද නොමිලේ සීමාව අවසන් (හෙට ස්වයංක්‍රීයව අලුත් වේ). අද 📋 Copy ක්‍රමය භාවිත කළ හැක.',
    '✗ Key ஏற்கப்படவில்லை – முழு key ஐயும் மீண்டும் copy செய்து ஒட்டுக.|✗ Key not accepted – copy the whole key again and paste.|✗ Key පිළිගත්තේ නැත – සම්පූර්ණ key එක නැවත පිටපත් කර අලවන්න.',
    '✗ இந்த இடத்திலிருந்து Gemini API க்கு அனுமதி இல்லை (Google கட்டுப்பாடு).|✗ Gemini API is not allowed from this location (Google restriction).|✗ මෙම ස්ථානයෙන් Gemini API භාවිතයට අවසර නැත (Google සීමාව).',
    // pictures
    '✨ AI வரை|✨ AI draw|✨ AI අඳින්න', '📷 படம் சேர்|📷 Add photo|📷 ඡායාරූපය එක් කරන්න', '⏳ வரைகிறது… (30 வினாடி – 1 நிமிடம்)|⏳ Drawing… (30 seconds – 1 minute)|⏳ අඳිමින්… (තත්පර 30 – මිනිත්තු 1)',
    '✨ AI வரைந்தது – பாடநூல் படத்துடன் ஒப்பிட்டுச் சரிபார்க்க|✨ Drawn by AI – check against the textbook picture|✨ AI ඇන්දා – පෙළපොතේ රූපය සමඟ සසඳා පරීක්ෂා කරන්න',
    'வரைய முடியவில்லை – மீண்டும் அழுத்துக அல்லது 📷 படம் சேர்க்கவும்.|Could not draw – press again or 📷 add a photo.|ඇඳීමට නොහැකි විය – නැවත ඔබන්න හෝ 📷 ඡායාරූපයක් එක් කරන්න.',
    'இந்தப் படத்தை நீக்கி மீண்டும் வரையவா / புதிய படம் சேர்க்கவா?|Remove this picture to redraw it / add a new one?|මෙම රූපය ඉවත් කර නැවත අඳින්නද / නව රූපයක් එක් කරන්නද?', '🖼 படங்களை வரைகிறது|🖼 Drawing the pictures|🖼 රූප අඳිමින්',
    'சாதனத்தில் இடமில்லை – சிறிய படத்தைத் தெரிக.|No space on the device – choose a smaller picture.|උපාංගයේ ඉඩ නැත – කුඩා රූපයක් තෝරන්න.', 'படத்தைத் திறக்க முடியவில்லை.|Could not open the picture.|රූපය විවෘත කළ නොහැකි විය.',
    // today / week / timetable
    '🧭 ஆரம்ப அமைப்பு|🧭 First-time setup|🧭 මූලික සැකසුම', '✓ எல்லாம் முடிந்தது|✓ All done|✓ සියල්ල අවසන්', 'இன்று பாடவேளைகள் இல்லை|No periods today|අද කාලච්ඡේද නැත', 'இந்த நாளில் உங்களுக்குப் பாடவேளைகள் இல்லை|You have no periods on this day|මෙම දිනයේ ඔබට කාලච්ඡේද නැත',
    'நேரசூசியை மாற்ற|Change the timetable|කාලසටහන වෙනස් කරන්න', '↩ மீள்|↩ Undo|↩ ආපසු', '✓ முடிந்தது|✓ Done|✓ අවසන්', '⏭ தள்ளிவை|⏭ Postpone|⏭ කල් දමන්න', '⏭ தள்ளிவைக்கப்பட்டது|⏭ Postponed|⏭ කල් දැමිණි', '✓ குறிக்கப்பட்டது|✓ Marked|✓ සලකුණු කළා', '↩ மீளமைக்கப்பட்டது|↩ Undone|↩ යළි සැකසිණි',
    '⏭ தள்ளிவைக்கப்பட்டது – மீதிப் பாடங்கள் நகர்ந்தன|⏭ Postponed – the remaining lessons moved forward|⏭ කල් දැමිණි – ඉතිරි පාඩම් ඉදිරියට ගියේය', 'இந்தப் பாடவேளையின் பாடம் அடுத்த பாடவேளைக்கு நகர்ந்தது|This period\'s lesson moved to the next period|මෙම කාලච්ඡේදයේ පාඩම ඊළඟ කාලච්ඡේදයට ගියේය',
    '⏳ உருவாக்குகிறது…|⏳ Creating…|⏳ සාදමින්…', 'வார இறுதி|Weekend|සති අන්තය', 'தவணைக் காலம் அல்ல|Not a term period|වාර කාලයක් නොවේ', 'தவணைக் காலம்|Term period|වාර කාලය', 'பாடத்திட்டம் (scheme) இணைக்கப்படவில்லை|No scheme linked|සැලැස්මක් (scheme) සම්බන්ධ කර නැත', 'மீட்டல் / கணிப்பீடு|Revision / assessment|පුනරීක්ෂණය / ඇගයීම',
    '🗓 நேரசூசி அட்டவணையை (பாடவேளை இலக்கங்களுடன்) அமைத்தால் வரிசை சரியாகத் தெரியும்|Set up the 🗓 timetable grid (with period numbers) to see the right order|🗓 කාලසටහන් වගුව (කාලච්ඡේද අංක සමඟ) සැකසූ විට නිවැරදි පිළිවෙළ පෙනේ',
    '⚠ முந்திய நாட்களில்|⚠ On earlier days|⚠ පෙර දිනවල', 'பாடவேளைகள் குறிக்கப்படவில்லை|periods not marked|කාලච්ඡේද සලකුණු කර නැත', 'வாராந்தத் திட்டம்|Weekly plan|සතිපතා සැලැස්ම', 'இவ்வாரப் பாடப்பரப்பு|This week\'s topics|මෙම සතියේ විෂය කරුණු',
    'இந்த வாரம் தவணைக் காலம் அல்ல. ◀ ▶ மூலம் தவணை வாரங்களுக்குச் செல்க (தவணைத் திகதிகள்: ⚙ அமைப்புகள்)|This week is not in a term. Use ◀ ▶ to go to term weeks (term dates: ⚙ Settings)|මෙම සතිය වාර කාලයක් නොවේ. ◀ ▶ මගින් වාර සතිවලට යන්න (වාර දින: ⚙ සැකසුම්)',
    '📦 ஒரே PDF|📦 One PDF|📦 එක් PDF එකක්', '📘 + 📝 இரண்டும்|📘 + 📝 both|📘 + 📝 දෙකම', 'தவணைப் பாடக்குறிப்புகள்|Term lesson plans|වාර පාඩම් සැලසුම්', 'வாரப் பாடக்குறிப்புகள்|Weekly lesson plans|සතිපතා පාඩම් සැලසුම්', 'பாடக்குறிப்பு உள்ளவை|with lesson plans|පාඩම් සැලසුම් ඇති',
    'பாடவேளைகளுக்குப் பாடக்குறிப்பு இன்னும் இல்லை|periods have no lesson plan yet|කාලච්ඡේදවලට තවම පාඩම් සැලසුම් නැත', 'பாடக்குறிப்புகளையும் உருவாக்கு|lesson plans too – create|පාඩම් සැලසුම් ද සාදන්න', '✨ இல்லாத|✨ Create the missing|✨ නැති',
    'ஒவ்வொரு தொகுதிக்கும் 1–3 நிமிடம் · திரையை மூடாதீர்கள்|1–3 minutes per batch · do not close the screen|එක් කාණ්ඩයකට මිනිත්තු 1–3 · තිරය වසන්න එපා',
    'இந்தக் காலத்தில் பாடவேளைகள் இல்லை (தவணைத் திகதிகள், நேரசூசி, பாடத்திட்டம் – ⚙ அமைப்புகள்)|No periods in this time (term dates, timetable, scheme – ⚙ Settings)|මෙම කාලයේ කාලච්ඡේද නැත (වාර දින, කාලසටහන, සැලැස්ම – ⚙ සැකසුම්)',
    '1. வகுப்பைத் தெரிக → 2. அதன் பாடவேளைக் கட்டங்களைத் தொடுக|1. Choose a class → 2. tap its period boxes|1. පන්තිය තෝරන්න → 2. එහි කාලච්ඡේද කොටු ඔබන්න', '⌫ அழிப்பான்|⌫ Eraser|⌫ මකනය',
    'வகுப்புப் பொத்தானிலுள்ள எண் = இடப்பட்டவை / வாரத்துக்குத் தேவையானவை. அதே வகுப்புள்ள கட்டத்தை மீண்டும் தொட்டால் அழியும். மாற்றங்கள் தானாகச் சேமிக்கப்படும்.|The number on a class button = placed / needed per week. Tap a box of the same class again to clear it. Changes are saved automatically.|පන්ති බොත්තමේ අංකය = දැමූ / සතියට අවශ්‍ය. එම පන්තියේ කොටුව නැවත ඔබුවොත් මැකේ. වෙනස්කම් ස්වයංක්‍රීයව සුරැකේ.',
    'வாராந்தப் பாடவேளைகள் (வகுப்புக்கு)|Periods per week (per class)|සතියකට කාලච්ඡේද (පන්තියකට)', 'இடப்பட்டவை|placed|දැමූ', 'வாரத்துக்குத் தேவை|needed per week|සතියට අවශ්‍ය', 'இன்னும் இடவும்|more to place|තව දැමිය යුතුය',
    'தவணைத் திட்டமும் திகதிகளும் அட்டவணையில் இடப்பட்ட கட்டங்களைக் கொண்டே கணிக்கப்படும். தேவையை விட அதிகம் இட முயன்றால் app முதலில் கேட்கும்.|The term plan and dates are worked out from the boxes on the grid. If you try to place more than needed, the app asks first.|වාර සැලැස්ම හා දින වගුවේ කොටු අනුව ගණනය වේ. අවශ්‍ය ප්‍රමාණයට වඩා දැමීමට උත්සාහ කළොත් app එක පළමුව අසයි.',
    'நாளுக்குப் பாடவேளைகள்|Periods per day|දිනකට කාලච්ඡේද', '7 (சீர்திருத்தம் · 50 நிமி)|7 (reform · 50 min)|7 (ප්‍රතිසංස්කරණ · මිනි. 50)', '8 (40 நிமி)|8 (40 min)|8 (මිනි. 40)', '📆 இன்றைய திரை|📆 Today screen|📆 අද තිරය', '🧹 முழுவதும் அழி|🧹 Clear all|🧹 සියල්ල මකන්න',
    'முழு நேரசூசியையும் அழிக்கவா?|Clear the whole timetable?|සම්පූර්ණ කාලසටහනම මකන්නද?', 'ம் பாடவேளையில் ஏற்கனவே|period already has|කාලච්ඡේදයේ දැනටමත්', 'உள்ளது.|.|ඇත.', 'ஆல் மாற்றவா?|– replace with it?|– එයින් ප්‍රතිස්ථාපනය කරන්නද?',
    'க்கு வாரம்|has|සඳහා සතියට', 'பாடவேளைகள் ஏற்கனவே இடப்பட்டுள்ளன.|periods per week placed already.|කාලච්ඡේද දැනටමත් දමා ඇත.', 'ஆக அதிகரிக்கவா? (இல்லையெனில் முதலில் ஒரு கட்டத்தை அழிக்கவும்)|– increase to this? (otherwise clear a box first)|දක්වා වැඩි කරන්නද? (නැතිනම් පළමුව කොටුවක් මකන්න)',
    'பாடவேளைகளுக்கு மேலுள்ள|– boxes above this number:|ට ඉහළ කොටු', 'கட்டங்கள் அழிக்கப்படும். தொடரவா?|will be cleared. Continue?|මැකේ. ඉදිරියට යන්නද?',
    'ஆசிரியர் ஒப்பம்|Teacher\'s signature|ගුරු අත්සන', 'பகுதித் தலைவர்|Section head|අංශ ප්‍රධානී', 'அதிபர்|Principal|විදුහල්පති', 'வகுப்பு|Class|පන්තිය',
    'நாளுக்குப் பாடவேளைகள்|Periods per day|දිනකට කාලච්ඡේද', 'எல்லா நாளும் 8|8 every day|සෑම දිනකම 8', 'முஸ்லிம் பாடசாலை (வெள்ளி 4)|Muslim school (Friday 4)|මුස්ලිම් පාසල (සිකුරාදා 4)', 'இந்த நாளில் பாடவேளை இல்லை|No period on this day|මෙම දිනයේ කාලච්ඡේදයක් නැත',
    'சுற்றறிக்கை 32/2026 (2027): தரம் 6 – உயர்தரம் நாளுக்கு 8 பாடவேளைகள் × 40 நிமிடம். முஸ்லிம் பாடசாலைகளில் வெள்ளி 4 பாடவேளைகள்; செவ்வாய் – வியாழன் நேரம் நீண்டால் உங்கள் பாடசாலை நேரசூசிப்படி + அழுத்துக.|Circular 32/2026 (2027): Grade 6 – A/L, 8 periods × 40 minutes a day. Muslim schools have 4 periods on Friday; if Tuesday–Thursday run longer, press + to match your school timetable.|චක්‍රලේඛ 32/2026 (2027): 6 ශ්‍රේණිය – උසස් පෙළ, දිනකට කාලච්ඡේද 8 × මිනිත්තු 40. මුස්ලිම් පාසල්වල සිකුරාදා කාලච්ඡේද 4; අඟහරුවාදා – බ්‍රහස්පතින්දා කාලය දිගු නම් ඔබේ පාසල් කාලසටහනට අනුව + ඔබන්න.',
    'குறைக்கப்பட்ட நாட்களில்|On the reduced days,|අඩු කළ දිනවල', 'கட்டங்கள் அழிக்கப்படும். தொடரவா?|boxes will be cleared. Continue?|කොටු මැකේ. ඉදිරියට යන්නද?',
    '2027 முதல் (சுற்றறிக்கை 32/2026) தரம் 6 – உயர்தரம்: 40 நிமிடம், நாளுக்கு 8 பாடவேளை. பாடசாலை வேறு நேரம் பின்பற்றினால் வகுப்புக்கு மாற்றலாம்|From 2027 (circular 32/2026) Grade 6 – A/L: 40 minutes, 8 periods a day. If your school follows other times, change it per class|2027 සිට (චක්‍රලේඛ 32/2026) 6 ශ්‍රේණිය – උසස් පෙළ: මිනිත්තු 40, දිනකට කාලච්ඡේද 8. පාසල වෙනත් වේලාවක් අනුගමනය කරයි නම් පන්තියට වෙනස් කළ හැක',
    'பாடத்திட்டமும் தவணைக் கலண்டரும் இதன்படி தானாக அமையும்.|The syllabus and term calendar are set from this.|විෂය නිර්දේශය හා වාර දින දර්ශනය මේ අනුව සැකසේ.',
    'சுற்றறிக்கை 32/2026 படி இப் பாடத்துக்கு வாரம்|Circular 32/2026: this subject has|චක්‍රලේඛ 32/2026 අනුව මෙම විෂයට සතියට', 'பாடவேளைகள்.|periods a week.|කාලච්ඡේද.',
    // backup / drive / share
    '💾 Backup / மீள ஏற்று|💾 Backup / restore|💾 උපස්ථ / ප්‍රතිස්ථාපනය', '💾 Backup / ☁ Google Drive →|💾 Backup / ☁ Google Drive →|💾 උපස්ථ / ☁ Google Drive →',
    '☁ Google Drive உடன் இணைக்கப்பட்டுள்ளது – தானாக backup ஆகிறது.|☁ Connected to Google Drive – backing up automatically.|☁ Google Drive සමඟ සම්බන්ධයි – ස්වයංක්‍රීයව උපස්ථ වේ.',
    'உங்கள் தரவு இந்தத் தொலைபேசியில் மட்டும் உள்ளது. தொலைபேசி மாறினால் இழக்காமலிருக்க backup செய்க.|Your data is only on this phone. Back it up so you do not lose it if you change phones.|ඔබේ දත්ත මෙම දුරකථනයේ පමණි. දුරකථනය වෙනස් කළොත් නැති නොවීමට උපස්ථ කරන්න.',
    '☁ Google Drive backup ✓|☁ Google Drive backup ✓|☁ Google Drive උපස්ථ ✓', '💾 உங்கள் தரவுக்கு backup இல்லை – Google Drive உடன் இணைக்க / கோப்பாகச் சேமிக்க →|💾 Your data has no backup – connect Google Drive / save a file →|💾 ඔබේ දත්තවලට උපස්ථයක් නැත – Google Drive සම්බන්ධ කරන්න / ගොනුවක් සුරකින්න →',
    '☁ Google Drive – தானியங்கு backup|☁ Google Drive – automatic backup|☁ Google Drive – ස්වයංක්‍රීය උපස්ථ', '☁ Google Drive உடன் இணை|☁ Connect Google Drive|☁ Google Drive සම්බන්ධ කරන්න',
    'Google Drive இணைப்பு விரைவில் (admin அமைக்க வேண்டும்). அதுவரை கீழேயுள்ள 💾 கோப்பு backup ஐப் பயன்படுத்துக.|Google Drive connection coming soon (admin set-up). Until then use the 💾 file backup below.|Google Drive සම්බන්ධතාව ඉක්මනින් (admin සැකසිය යුතුය). ඒ දක්වා පහත 💾 ගොනු උපස්ථය භාවිත කරන්න.',
    'உங்கள் Gmail இன் Google Drive இல் (இலவசம், 15 GB) உங்கள் அமைப்புகள், நேரசூசி, பாடக்குறிப்புகள், படங்கள் தானாகச் சேமிக்கப்படும். தொலைபேசி மாறினாலும் எல்லாம் திரும்ப வரும்.|Your settings, timetable, lesson plans and pictures are saved automatically in your Gmail\'s Google Drive (free, 15 GB). Even if you change phones, everything comes back.|ඔබේ සැකසුම්, කාලසටහන, පාඩම් සැලසුම් හා රූප ඔබේ Gmail හි Google Drive හි (නොමිලේ, 15 GB) ස්වයංක්‍රීයව සුරැකේ. දුරකථනය වෙනස් කළත් සියල්ල නැවත ලැබේ.',
    'Google கேட்கும் அனுமதி: «GuruPlan உருவாக்கும் கோப்புகள் மட்டும்». உங்கள் மற்றக் கோப்புகளை GuruPlan பார்க்காது.|Google asks for: «only the files GuruPlan creates». GuruPlan cannot see your other files.|Google අසන අවසරය: «GuruPlan සාදන ගොනු පමණි». GuruPlan ඔබේ අනෙක් ගොනු නොබලයි.',
    '✓ இணைக்கப்பட்டுள்ளது|✓ Connected|✓ සම්බන්ධයි', 'கடைசி backup:|Last backup:|අවසාන උපස්ථය:', '☁ இப்போது backup|☁ Back up now|☁ දැන් උපස්ථ කරන්න', '☁ Drive இலிருந்து மீள ஏற்று|☁ Restore from Drive|☁ Drive වෙතින් ප්‍රතිස්ථාපනය', 'இணைப்பை நீக்கு|Disconnect|සම්බන්ධතාව ඉවත් කරන්න',
    'மாற்றங்கள் ஒரு நிமிடத்தில் தானாக Drive க்குச் செல்லும் (app திறந்திருக்கும்போது). Drive இல் «GuruPlan» folder; GuruPlan உருவாக்கிய கோப்புகளை மட்டுமே அது பார்க்கும்.|Changes go to Drive within a minute (while the app is open). Folder «GuruPlan» in Drive; GuruPlan sees only the files it created.|වෙනස්කම් මිනිත්තුවකින් Drive වෙත යයි (app විවෘතව ඇති විට). Drive හි «GuruPlan» ෆෝල්ඩරය; GuruPlan තමා සෑදූ ගොනු පමණක් බලයි.',
    '💾 கோப்பாக (Drive இல்லாமலும்)|💾 As a file (also without Drive)|💾 ගොනුවක් ලෙස (Drive නැතිවත්)', '💾 Backup கோப்பைச் சேமி|💾 Save backup file|💾 උපස්ථ ගොනුව සුරකින්න', '📂 கோப்பிலிருந்து மீள ஏற்று|📂 Restore from file|📂 ගොනුවෙන් ප්‍රතිස්ථාපනය',
    'கோப்பை Drive / WhatsApp / email இல் வைத்திருக்கலாம். Gemini key backup இல் சேர்க்கப்படாது.|Keep the file in Drive / WhatsApp / email. The Gemini key is not included in the backup.|ගොනුව Drive / WhatsApp / email හි තබා ගත හැක. Gemini key උපස්ථයට ඇතුළත් නොවේ.',
    'Google இல் உள்நுழைக…|Sign in to Google…|Google වෙත පිවිසෙන්න…', '✓ இணைக்கப்பட்டது – backup சேமிக்கப்பட்டது.|✓ Connected – backup saved.|✓ සම්බන්ධයි – උපස්ථය සුරැකිණි.', '✓ Backup Drive இல் சேமிக்கப்பட்டது.|✓ Backup saved in Drive.|✓ උපස්ථය Drive හි සුරැකිණි.', '✓ Backup கோப்பு பதிவிறக்கப்பட்டது.|✓ Backup file downloaded.|✓ උපස්ථ ගොනුව බාගත විය.',
    '✓ மீள ஏற்றப்பட்டது – app மீண்டும் திறக்கிறது…|✓ Restored – the app is reopening…|✓ ප්‍රතිස්ථාපනය විය – app නැවත විවෘත වෙමින්…', 'மீள ஏற்றப்படவில்லை.|Not restored.|ප්‍රතිස්ථාපනය නොකළා.',
    'இந்தச் சாதனத்திலுள்ளவை இதனால் மாற்றப்படும். மீள ஏற்றவா?|What is on this device will be replaced. Restore?|මෙම උපාංගයේ ඇති දේ ප්‍රතිස්ථාපනය වේ. ප්‍රතිස්ථාපනය කරන්නද?', 'சொந்தப் பாடக்குறிப்புக் கோப்புகள்|own lesson-plan files|තමන්ගේ පාඩම් සැලසුම් ගොනු',
    'Google உள்நுழைவு முடியவில்லை / ரத்துசெய்யப்பட்டது – மீண்டும் அழுத்துக.|Google sign-in failed / was cancelled – press again.|Google පිවිසීම අසාර්ථකයි / අවලංගු විය – නැවත ඔබන්න.', 'இணைய இணைப்பு இல்லை.|No internet.|අන්තර්ජාලය නැත.',
    '🔄 முன்பு GuruPlan பயன்படுத்தினீர்களா? Google Drive / backup கோப்பிலிருந்து மீள ஏற்று →|🔄 Used GuruPlan before? Restore from Google Drive / a backup file →|🔄 මීට පෙර GuruPlan භාවිත කළාද? Google Drive / උපස්ථ ගොනුවෙන් ප්‍රතිස්ථාපනය →',
    '☁ Drive இல் சேமிக்கப்பட்டது ✓ (GuruPlan folder)|☁ Saved in Drive ✓ (GuruPlan folder)|☁ Drive හි සුරැකිණි ✓ (GuruPlan ෆෝල්ඩරය)',
    '📤 நூலகத்துக்குப் பகிர்|📤 Share to the library|📤 පුස්තකාලයට බෙදාගන්න', '📤 பகிர்|📤 Share|📤 බෙදාගන්න',
    'உங்கள் கற்பித்தல் முறை மற்ற ஆசிரியர்களுக்கும் பயன்படட்டும். மீளாய்வின் பின் GuruPlan நூலகத்தில் «மாற்றுப் பதிப்பு» ஆக உங்கள் பெயருடன் சேர்க்கப்படும்.|Let your teaching approach help other teachers too. After review it is added to the GuruPlan library as an «alternative version» with your name.|ඔබේ ඉගැන්වීමේ ක්‍රමය අනෙක් ගුරුවරුන්ටත් ප්‍රයෝජනවත් වේවා. සමාලෝචනයෙන් පසු ඔබේ නම සමඟ GuruPlan පුස්තකාලයට «විකල්ප අනුවාදයක්» ලෙස එක් කෙරේ.',
    'உங்கள் பெயர் (நூலகத்தில் காட்டப்படும்)|Your name (shown in the library)|ඔබේ නම (පුස්තකාලයේ පෙන්වයි)', 'வலயம் / மாவட்டம் (விருப்பம்)|Zone / district (optional)|කලාපය / දිස්ත්‍රික්කය (විකල්ප)', 'குறிப்பு (விருப்பம் – எ.கா. «குழுச் செயற்பாட்டுடன், 35 மாணவர்»)|Note (optional – e.g. «with group work, 35 students»)|සටහන (විකල්ප – උදා. «කණ්ඩායම් ක්‍රියාකාරකම් සමඟ, සිසුන් 35»)',
    'இது நான் உருவாக்கிய / திருத்திய பாடக்குறிப்பு; மாணவர் தனிப்பட்ட தகவல் இல்லை; GuruPlan நூலகத்தில் என் பெயருடன் வெளியிட அனுமதிக்கிறேன்.|This is a lesson plan I made / edited; it has no personal student data; I allow GuruPlan to publish it in the library with my name.|මෙය මා සෑදූ / සංස්කරණය කළ පාඩම් සැලැස්මකි; සිසුන්ගේ පුද්ගලික තොරතුරු නැත; මගේ නම සමඟ GuruPlan පුස්තකාලයේ ප්‍රකාශ කිරීමට අවසර දෙමි.',
    'அனுமதிப் பெட்டியைத் தெரிக.|Tick the permission box.|අවසර කොටුව සලකුණු කරන්න.', 'உங்கள் பெயரை இடுக.|Enter your name.|ඔබේ නම ඇතුළත් කරන්න.', 'அனுப்புகிறது…|Sending…|යවමින්…',
    '✓ அனுப்பப்பட்டது – மீளாய்வின் பின் நூலகத்தில் சேர்க்கப்படும். நன்றி! 🙏|✓ Sent – it will be added to the library after review. Thank you! 🙏|✓ යවන ලදී – සමාලෝචනයෙන් පසු පුස්තකාලයට එක් කෙරේ. ස්තූතියි! 🙏',
    // home v2
    'பாடவேளைகள் · ✓ / ⏭|periods · ✓ / ⏭|කාලච්ඡේද · ✓ / ⏭', 'NIE 01–17 · அச்சு / PDF|NIE 01–17 · print / PDF|NIE 01–17 · මුද්‍රණය / PDF', 'மாணவருக்கு · விடையுடன்|for students · with answers|සිසුන්ට · පිළිතුරු සමඟ', 'உங்கள் முறையில் · AI|your way · AI|ඔබේ ක්‍රමයට · AI',
    'எல்லாம்|All|සියල්ල', 'அடுத்த பாடசாலை நாள்|Next school day|ඊළඟ පාසල් දිනය', '🎉 இன்றைய எல்லாப் பாடவேளைகளும் முடிந்தன!|🎉 All of today\'s periods are done!|🎉 අද සියලු කාලච්ඡේද අවසන්!',
    '📝 பயிற்சித் தாள்|📝 Worksheet|📝 වැඩ පත්‍රිකාව', '📘 பாடக்குறிப்பு|📘 Lesson plan|📘 පාඩම් සැලැස්ම', '✨ பாடக்குறிப்பு உருவாக்கு|✨ Create lesson plan|✨ පාඩම් සැලැස්ම සාදන්න',
    'பாடத்திட்ட முன்னேற்றம்|syllabus progress|විෂය නිර්දේශ ප්‍රගතිය', '(தவணைப் பாடங்கள் முடிந்தன)|(term lessons finished)|(වාර පාඩම් අවසන්)', '💾 Backup இல்லை|💾 No backup|💾 උපස්ථයක් නැත', '📁 கோப்பு|📁 File|📁 ගොනුව',
    'பாடவேளைகள் இல்லை –|No periods –|කාලච්ඡේද නැත –', '🗓 நேரசூசியை அமைக்க|🗓 set the timetable|🗓 කාලසටහන සකසන්න', '👋 தொடங்குவோம்|👋 Let\'s start|👋 පටන් ගනිමු', 'உங்கள் வகுப்புகளை இடுக – ஒரு நிமிடம்|Add your classes – one minute|ඔබේ පන්ති ඇතුළත් කරන්න – විනාඩියක්',
    'அச்சு|print|මුද්‍රණය', 'தவணைப் பாடங்கள் முடிந்தன|term lessons finished|වාර පාඩම් අවසන්',
    // install
    '📲 App ஆக நிறுவு|📲 Install the app|📲 App එක ස්ථාපනය කරන්න', 'GuruPlan ஐ app ஆக நிறுவுக|Install GuruPlan as an app|GuruPlan app එකක් ලෙස ස්ථාපනය කරන්න',
    'தொலைபேசியின் முகப்புத் திரையில் ஐகான் · ஒரு தொடுகையில் திறக்கும் · இணையமின்றியும் வேலை செய்யும்|An icon on your home screen · opens in one tap · works offline too|දුරකථනයේ මුල් තිරයේ අයිකනයක් · එක් ස්පර්ශයකින් විවෘත වේ · අන්තර්ජාලය නැතිවත් ක්‍රියා කරයි',
    '📲 GuruPlan ஐ நிறுவ|📲 To install GuruPlan|📲 GuruPlan ස්ථාපනය කිරීමට', 'சரி|OK|හරි',
    'இந்த உலாவியில் (WhatsApp / Facebook) நிறுவ முடியாது.|It cannot be installed in this browser (WhatsApp / Facebook).|මෙම බ්‍රව්සරයේ (WhatsApp / Facebook) ස්ථාපනය කළ නොහැක.',
    'மேல் வலது|Top right|ඉහළ දකුණේ', 'அழுத்துக.|press it.|ඔබන්න.', 'தெரிக.|choose it.|තෝරන්න.', 'Chrome இல் மீண்டும்|In Chrome, press|Chrome හි නැවත',
    'Safari இல் கீழே உள்ள|In Safari, press the|Safari හි පහළ ඇති', 'பொத்தானை அழுத்துக.|button at the bottom.|බොත්තම ඔබන්න.', '(முகப்புத் திரையில் சேர்) தெரிக.|(add to home screen).|(මුල් තිරයට එක් කරන්න) තෝරන්න.', 'மேலே|At the top press|ඉහළින්',
    'Chrome இல் மேல் வலது|In Chrome, top right, press|Chrome හි ඉහළ දකුණේ', 'அல்லது|or|හෝ',
    'நாளை|Tomorrow|හෙට', 'தயார்|ready|සූදානම්', '✨ இல்லாதவற்றை உருவாக்கு / திற|✨ Create the missing / open|✨ නැති ඒවා සාදන්න / විවෘත කරන්න', '📋 நாளைய திட்டம் →|📋 Tomorrow\'s plan →|📋 හෙට සැලැස්ම →', '📋 அந்த நாளின் திட்டம் →|📋 That day\'s plan →|📋 එදින සැලැස්ම →',
    '✨ இல்லை|✨ missing|✨ නැත', 'இன்று பாடவேளைகள் இல்லை.|No periods today.|අද කාලච්ඡේද නැත.', 'அடுத்த மூன்று வாரங்களில் பாடவேளைகள் இல்லை –|No periods in the next three weeks –|ඉදිරි සති තුනේ කාලච්ඡේද නැත –', '🗓 நேரசூசி|🗓 Timetable|🗓 කාලසටහන',
    // help
    '❓ உதவி|❓ Help|❓ උදව්', 'உதவி|Help|උදව්', 'உதவி – GuruPlan ஐப் பயன்படுத்துவது எப்படி?|Help – how to use GuruPlan|උදව් – GuruPlan භාවිත කරන්නේ කෙසේද?',
    // subjects
    'விஞ்ஞானம்|Science|විද්‍යාව', 'கணிதம்|Mathematics|ගණිතය', 'வரலாறு|History|ඉතිහාසය', 'புவியியல்|Geography|භූගෝල විද්‍යාව', 'குடியியல் கல்வி|Civic Education|පුරවැසි අධ්‍යාපනය', 'சுகாதாரமும் உடற்கல்வியும்|Health and Physical Education|සෞඛ්‍ය හා ශාරීරික අධ්‍යාපනය',
    'தகவல் தொடர்பாடல் தொழினுட்பம்|ICT|තොරතුරු හා සන්නිවේදන තාක්ෂණය', 'செயன்முறைத் தொழினுட்பத் திறன்கள்|Practical and Technical Skills|ප්‍රායෝගික හා තාක්ෂණික කුසලතා', 'சைவநெறி|Saivism|ශෛව ධර්මය', 'இஸ்லாம்|Islam|ඉස්ලාම් ධර්මය', 'கத்தோலிக்கம்|Catholicism|කතෝලික ධර්මය', 'கிறிஸ்தவம்|Christianity|ක්‍රිස්තු ධර්මය', 'பௌத்தம்|Buddhism|බුද්ධ ධර්මය',
    'சித்திரம்|Art|චිත්‍ර', 'சங்கீதம்|Music|සංගීතය', 'நடனம்|Dance|නර්තනය', 'நாடகமும் அரங்கியலும்|Drama and Theatre|නාට්‍ය හා රංග කලාව', 'தமிழ் மொழியும் இலக்கியமும்|Tamil Language and Literature|දෙමළ භාෂාව හා සාහිත්‍යය', 'சிங்களம் (இரண்டாம் மொழி)|Sinhala (second language)|සිංහල (දෙවන භාෂාව)',
    'சிங்களம் (இரண்டாம் தேசிய மொழி)|Sinhala (second national language)|සිංහල (දෙවන ජාතික භාෂාව)', 'வாழ்க்கைக்கான தொழினுட்பம்|Technology for Life|ජීවිතය සඳහා තාක්ෂණය', 'அழகியல் கல்வி|Aesthetic Education|සෞන්දර්ය අධ්‍යාපනය', 'தொழில்முனைவும் நிதிசார் அறிவும்|Entrepreneurship and Financial Literacy|ව්‍යවසායකත්වය හා මූල්‍ය සාක්ෂරතාව',
    'சமயமும் விழுமியக் கல்வியும்|Religion and Value Education|ආගම හා සාරධර්ම අධ්‍යාපනය', 'தாய்மொழி – தமிழ்|Mother tongue – Tamil|මව් භාෂාව – දෙමළ', 'அடிப்படை விஞ்ஞானமும் சுற்றாடல் செயற்பாடுகளும்|Basic Science and Environment Activities|මූලික විද්‍යාව හා පරිසර ක්‍රියාකාරකම්', 'சமயம்|Religion|ආගම',
    'பிரதான பாடங்கள்|Main subjects|ප්‍රධාන විෂයයන්', 'ஏனைய பாடங்கள்|Other subjects|වෙනත් විෂයයන්', 'அழகியல்|Aesthetics|සෞන්දර්ය', 'கட்டாயப் பாடங்கள்|Compulsory subjects|අනිවාර්ය විෂයයන්', 'தொகுதி I|Basket I|කාණ්ඩය I', 'தொகுதி II|Basket II|කාණ්ඩය II', 'தொகுதி III|Basket III|කාණ්ඩය III',
    'சுற்றாடல் சார்ந்த செயற்பாடுகள்|Environment Related Activities|පරිසරය ආශ්‍රිත ක්‍රියාකාරකම්', 'முன்பள்ளிச் செயற்பாடுகள்|Pre-school activities|පෙර පාසල් ක්‍රියාකාරකම්', 'அத்தியாவசியக் கற்றல் (புதிய கலைத்திட்டம்)|Essential learning (new curriculum)|අත්‍යවශ්‍ය ඉගෙනුම (නව විෂයමාලාව)',
    'அத்தியாவசியக் கற்றல் – 14 பாடங்கள் (புதிய கலைத்திட்டம்)|Essential learning – 14 subjects (new curriculum)|අත්‍යවශ්‍ය ඉගෙනුම – විෂයයන් 14 (නව විෂයමාලාව)', 'மேலதிகக் கற்றல் / குறுக்குத் திறன் தொகுதிகள் (பெயர்கள் உறுதிப்படுத்த)|Additional learning / transversal skill modules (names to be confirmed)|අතිරේක ඉගෙනුම / හරස් කුසලතා මොඩියුල (නම් තහවුරු කළ යුතුය)',
    'வணிகமும் கணக்கீட்டுக் கல்வியும்|Business and Accounting Studies|ව්‍යාපාර හා ගිණුම්කරණ අධ්‍යයනය', 'பொருளியல்|Economics|ආර්ථික විද්‍යාව', 'விஞ்ஞானப் பிரிவு|Science stream|විද්‍යා අංශය', 'வர்த்தகப் பிரிவு|Commerce stream|වාණිජ අංශය', 'கலைப் பிரிவு|Arts stream|කලා අංශය', 'தொழினுட்பப் பிரிவு|Technology stream|තාක්ෂණ අංශය',
    'இணைந்த கணிதம்|Combined Mathematics|සංයුක්ත ගණිතය', 'பௌதிகவியல்|Physics|භෞතික විද්‍යාව', 'இரசாயனவியல்|Chemistry|රසායන විද්‍යාව', 'உயிரியல்|Biology|ජීව විද්‍යාව', 'கணக்கீடு|Accounting|ගිණුම්කරණය', 'வணிகக் கல்வி|Business Studies|ව්‍යාපාර අධ්‍යයනය', 'பொதுப் பாடங்கள்|Common subjects|පොදු විෂයයන්',
    'ஒரு தொடுகை|one tap|එක් ස්පර්ශයක්', 'திட்டமிடல்|Planning|සැලසුම්', 'மொத்தமாக|all at once|එකවර', 'ஒரே PDF / Word|one PDF / Word|එක් PDF / Word', 'இணைப்புகள்|Connections|සම්බන්ධතා', 'என் கருவிகள்|My tools|මගේ මෙවලම්', 'புதியவை|What\'s new|අලුත් දේ', 'எல்லா வகுப்புகளும்|all classes|සියලු පන්ති', 'AI ஐ இணை → பின் உருவாக்கு|Connect AI → then create|AI සම්බන්ධ කරන්න → පසුව සාදන්න', 'இணைக்கப்படவில்லை|not connected|සම්බන්ධ කර නැත', 'இணைக்கப்பட்டது|connected|සම්බන්ධයි', 'விரைவில்|coming soon|ඉක්මනින්', 'எந்த வகுப்புக்கு?|For which class?|කුමන පන්තියටද?', 'தெரிந்தால் மற்றவை|once chosen, the rest is|තේරූ පසු ඉතිරිය', 'மட்டமும் பாடவேளையும்|level and period|මට්ටම හා කාලච්ඡේදය', 'நீங்கள் யார்?|who are you?|ඔබ කවුද?', 'வகுப்பாசிரியர்|Class teacher|පන්ති භාර ගුරුවරයා', 'பாட ஆசிரியர்|Subject teacher|විෂය ගුරුවරයා', 'எல்லாப் பாடங்களும் தானாகத் தெரிவாகும்|all subjects are chosen automatically|සියලු විෂයයන් ස්වයංක්‍රීයව තෝරේ', 'நேரசூசி தானாக அமையும்|the timetable is set automatically|කාලසටහන ස්වයංක්‍රීයව සැකසේ', 'ஒரு பாடம் மட்டும் (எ.கா. ஆங்கிலம்)|one subject only (e.g. English)|එක් විෂයයක් පමණි (උදා. ඉංග්‍රීසි)', 'புதிய சீர்திருத்தம்|new reform|නව ප්‍රතිසංස්කරණය', 'தற்போதைய|current|වර්තමාන', 'ஆங்கிலம் யார் கற்பிப்பது?|Who teaches English?|ඉංග්‍රීසි උගන්වන්නේ කවුද?', 'நானே|Myself|මමම', 'வேறு ஆசிரியர்|another teacher|වෙනත් ගුරුවරයෙක්', 'தவணை முழுவதும்|Whole term|මුළු වාරයම', 'எல்லா நாட்களும்|all days|සියලු දින', 'நியதி மதிப்பீடு|criterion assessment|නිර්ණායක ඇගයීම', 'செக்லிஸ்ட்|Checklist|පිරික්සුම් ලැයිස්තුව', 'வகுப்பு அமைப்பு|Class setup|පන්ති සැකසුම', 'அமைச்சின் மாதிரி|Ministry model|අමාත්‍යාංශ ආකෘතිය', 'அலகுகள் · மணிகள்|units · hours|ඒකක · පැය', 'பாடக்குறிப்புகள் – மொத்தமாக|Lesson plans – all at once|පාඩම් සැලසුම් – එකවර', 'இன்றைய கற்றல் திட்டம்|today\'s learning plan|අද ඉගෙනුම් සැලැස්ම', 'நாளாந்தக் கற்றல் திட்டம்|Daily learning plan|දෛනික ඉගෙනුම් සැලැස්ම', 'சீர்திருத்தச் செய்தி உண்மையா?|Is this reform news true?|මෙම ප්‍රතිසංස්කරණ පුවත සත්‍යද?', 'ஸ்லைடு|Slides|ස්ලයිඩ', 'பதிப்புகள்|Versions|අනුවාද', 'மற்ற ஆசிரியர்களுக்கும் பயன்படட்டுமா?|Share with other teachers?|අනෙක් ගුරුවරුන්ටද ප්‍රයෝජනවත් වේද?', 'வசதி வேண்டுமா?|Need a feature?|පහසුකමක් අවශ්‍යද?', 'WhatsApp இல் அனுப்பு|Send on WhatsApp|WhatsApp මඟින් යවන්න', 'புதுப்பிக்கப்பட்டது – தொடவும்|updated – tap|යාවත්කාලීන විය – ස්පර්ශ කරන්න', 'ஒரு|one|එක්',
    // two sides, tasks, visuals
    'வினாத்தாள் தயாரி|Make a question paper|ප්‍රශ්න පත්‍රයක් සාදන්න', 'தேர்வு, பரீட்சை · விடையுடன்|Tests and exams, with answers|පරීක්ෂණ, පිළිතුරු සමඟ', 'பாடக்குறிப்பும் தாள்களும்|Lesson plans and papers|පාඩම් සැලසුම් සහ පත්‍ර', 'தாள் தயாரி|Make the paper|පත්‍රය සාදන්න', 'என் தாள்கள்|My papers|මගේ පත්‍ර', 'விடைகள்|Answers|පිළිතුරු', 'இரண்டும்|Both|දෙකම',
    'போட்டி|Contest|තරගය', 'வகுப்புப் போட்டி|Class contest|පන්ති තරගය', 'இன்றைய சவால்|Today\'s challenge|අද අභියෝගය', 'தரவரிசை|Leaderboard|ශ්‍රේණිගත කිරීම', 'இந்த மாதம்|This month|මෙම මාසය',
    'புள்ளிப் பதிவேடு|Marks register|ලකුණු ලේඛනය', 'நினைவூட்டல்|Reminders|සිහිකැඳවීම්', 'வகுப்பும் மாணவரும்|Class and students|පන්තිය සහ සිසුන්', 'சராசரி, இடம், அறிக்கை|Average, rank, report|සාමාන්‍යය, ස්ථානය, වාර්තාව', 'செய்ய வேண்டியவை|Things to do|කළ යුතු දේ', '+ புதிய தேர்வு|+ New test|+ නව පරීක්ෂණය',
    'மூளைத் தீவு|Brain Island|මොළ දූපත',
    'மாணவர்|Student|ශිෂ්‍ය', 'GuruPlan இல் நீங்கள் யார்?|Who are you on GuruPlan?|GuruPlan හි ඔබ කවුද?', 'பாடக்குறிப்பு, தவணைத் திட்டம், வினாத்தாள்|Lesson plans, term plans, papers|පාඩම් සැලසුම්, වාර සැලසුම්, ප්‍රශ්න පත්‍ර', 'விளையாட்டு, காட்சி, பயிற்சி|Games, visuals, practice|ක්‍රීඩා, දර්ශන, අභ්‍යාස', 'எப்போது வேண்டுமானாலும் மாற்றலாம்.|You can switch at any time.|ඕනෑම විට මාරු කළ හැක.',
    'நீங்கள் எந்தத் தரம்?|Which grade are you in?|ඔබ කුමන ශ්‍රේණියේද?', 'இன்று என்ன கற்போம்?|What shall we learn today?|අද මොනවා ඉගෙන ගනිමුද?', 'விளையாட்டு|Games|ක්‍රීඩා', 'தாள்கள்|Papers|ප්‍රශ්න පත්‍ර', 'நகர்த்திக் கற்க|Move and learn|චලනය කර ඉගෙනීම', 'ஊடாடும் காட்சிகள்|Interactive visuals|අන්තර්ක්‍රියාකාරී දර්ශන', 'வளங்களும் மாணவரும்|Resources and students|සම්පත් සහ සිසුන්',
    'மாணவருக்குப் பணி|Task for students|සිසුන්ට කාර්යයක්', 'செயற்பாடுகளைத் தெரிவு செய்து WhatsApp / QR மூலம்|Choose activities, send by WhatsApp / QR|ක්‍රියාකාරකම් තෝරා WhatsApp / QR මඟින්', 'உங்கள் பணி|Your task|ඔබේ කාර්යය', 'மின்னல் வினா|Quick quiz|ඉක්මන් ප්‍රශ්න', 'ஜோடி சேர்!|Match pairs|යුගල ගළපන්න', 'மறக்காதே!|Memory cards|මතක කාඩ්', 'கணக்கு ஓட்டம்|Maths sprint|ගණිත ධාවනය', 'தரவுப் பயணம்|Packet journey|දත්ත ගමන', '0-1 வேட்டை|Binary hunt|ද්විමය දඩයම', 'வினாத்தாள்களும் குறிப்புகளும்|Papers and notes|ප්‍රශ්න පත්‍ර සහ සටහන්', 'மீண்டும்|Again|නැවත', 'மற்ற விளையாட்டுகள்|Other games|වෙනත් ක්‍රීඩා'
  ];
  var MAP = { en: {}, si: {} }, KEYS = [];
  DICT.forEach(function (row) { var p = row.split('|'); if (p.length < 3) return; var ex = p[0].charAt(0) === '=', k = norm(ex ? p[0].slice(1) : p[0]); MAP.en[k] = p[1]; MAP.si[k] = p[2]; if (!ex) KEYS.push(k); }); // «=» = whole text only
  KEYS.sort(function (a, b) { return b.length - a.length; });
  function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }
  function reEsc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  var RE = null;
  function re() {
    if (RE) return RE;
    var TA = '஀-௿';
    try { RE = new RegExp('(?<![' + TA + '])(' + KEYS.map(reEsc).join('|') + ')(?![' + TA + '])', 'g'); }
    catch (e) { RE = new RegExp('(' + KEYS.map(reEsc).join('|') + ')', 'g'); } // very old browsers: no look-behind
    return RE;
  }
  var HAS_TA = /[஀-௿]/;
  function tr(s) {
    if (lang === 'ta' || s == null) return s;
    var str = String(s); if (!HAS_TA.test(str)) return str;
    var m = MAP[lang], k = norm(str);
    if (m[k] != null) { var lead = /^\s*/.exec(str)[0], tail = /\s*$/.exec(str)[0]; return lead + m[k] + tail; }
    return str.replace(re(), function (x) { return m[norm(x)] != null ? m[norm(x)] : x; });
  }
  var SKIP = 'table.sheet, textarea, script, style, code, .noi18n, [contenteditable], .lp-doc, #doc';
  function skip(el) { return el && el.closest && el.closest(SKIP); }
  function applyTo(root) {
    if (lang === 'ta' || !root) return;
    if (root.nodeType === 3) { if (!skip(root.parentNode)) { var v0 = root.nodeValue, t0 = tr(v0); if (t0 !== v0) root.nodeValue = t0; } return; }
    if (root.nodeType !== 1 || skip(root)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: function (n) { if (n.nodeType === 1) return n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP; return HAS_TA.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP; }
    }), list = [], n;
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (t) { var v = t.nodeValue, x = tr(v); if (x !== v) t.nodeValue = x; });
    var els = [root].concat(Array.prototype.slice.call(root.querySelectorAll('[placeholder],[title],[aria-label],input[type=button],input[type=submit]')));
    els.forEach(function (e) {
      if (skip(e)) return;
      ['placeholder', 'title', 'aria-label'].forEach(function (a) { var v = e.getAttribute && e.getAttribute(a); if (v && HAS_TA.test(v)) e.setAttribute(a, tr(v)); });
      if ((e.type === 'button' || e.type === 'submit') && HAS_TA.test(e.value)) e.value = tr(e.value);
    });
  }
  /* watch the screen: whatever the app draws is translated straight away */
  var obs = null, queue = [], pending = false;
  function flush() { pending = false; var q = queue; queue = []; q.forEach(applyTo); if (HAS_TA.test(document.title)) document.title = tr(document.title); }
  function watch() {
    if (obs || lang === 'ta' || typeof MutationObserver === 'undefined') return;
    obs = new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === 'characterData') queue.push(m.target);
        else Array.prototype.forEach.call(m.addedNodes, function (x) { queue.push(x); });
      });
      if (!pending) { pending = true; (window.queueMicrotask || setTimeout)(flush); }
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    applyTo(document.body); flush();
  }
  // dialogs
  var _c = window.confirm, _a = window.alert;
  window.confirm = function (m) { return _c.call(window, tr(m)); };
  window.alert = function (m) { return _a.call(window, tr(m)); };

  function set(l) {
    if (!/^(ta|en|si)$/.test(l) || l === lang) return;
    try { localStorage.setItem(KEY, l); } catch (e) { }
    if (window.GPStore && !GPStore.ok) {   // nothing survives a reload here: change in place instead of looping back to the first screen
      lang = l; if (lang !== 'ta') watch();
      window.dispatchEvent(new HashChangeEvent('hashchange')); return;
    }
    location.reload(); // simplest and safe: every screen is drawn again in the new language
  }
  function short() { return LANGS.filter(function (x) { return x[0] === lang; })[0][2]; }
  /* 🌐 button for the top bar; tapping opens the three choices */
  function button() { return '<button class="ib langbtn noi18n" type="button" data-langmenu aria-label="Language / மொழி / භාෂාව">🌐 ' + short() + '</button>'; }
  /* three big choices (first-run screen, settings) */
  function picker() { return '<div class="langpick noi18n">' + LANGS.map(function (x) { return '<button type="button" class="chip big' + (x[0] === lang ? ' on' : '') + '" data-setlang="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
  document.addEventListener('click', function (e) {
    var s = e.target.closest && e.target.closest('[data-setlang]');
    if (s) { e.preventDefault(); e.stopPropagation(); set(s.dataset.setlang); return; }
    var b = e.target.closest && e.target.closest('[data-langmenu]'), old = document.getElementById('langMenu');
    if (old && !(e.target.closest && e.target.closest('#langMenu'))) old.parentNode.removeChild(old);
    if (!b) return;
    if (old) return;
    var r = b.getBoundingClientRect(), m = document.createElement('div');
    m.id = 'langMenu'; m.className = 'langmenu noi18n';
    m.style.top = (r.bottom + window.scrollY + 4) + 'px'; m.style.right = Math.max(6, document.documentElement.clientWidth - r.right) + 'px';
    m.innerHTML = LANGS.map(function (x) { return '<button type="button" data-setlang="' + x[0] + '"' + (x[0] === lang ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('');
    document.body.appendChild(m);
  }, true);
  if (lang !== 'ta') {
    document.documentElement.lang = lang;
    if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch);
  }
  return { lang: function () { return lang; }, set: set, t: tr, apply: applyTo, button: button, picker: picker };
})();
