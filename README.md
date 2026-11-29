# GuruPlan

Free web app (PWA) for Sri Lankan teachers: view, print and save as PDF the NIE lesson plan (பாடக்குறிப்பு, sections 01–17, A4), the term plan (தவணைத் திட்டம், A3) and worksheets (பயிற்சித் தாள்), in colour or black & white.

Live: https://agniwill-lgtm.github.io/guruplan.lk/

## Structure
| Path | Purpose |
|---|---|
| `index.html`, `css/app.css` | app shell, screen + print styles |
| `js/app.js` | home → list → document (3 taps), settings, JSON import, print / PDF, maths |
| `js/render.js` | lesson plan 01–17, attachments (ws, group, board, note, check), answer key, resource QR |
| `js/figs.js` | figures: chart (bar/line/pie), 12 diagram templates, picture bank, textbook ref |
| `js/term.js` | settings, reform-grade period length (40/50), timetable, holidays, period allocation, A3 term plan |
| `js/qr.js` | QR encoder (Kazuhiko Arase, MIT) |
| `data/library.json` | index of lesson JSON files and syllabus schemes shipped with the app |
| `data/lessons/<scheme>/<lvl>.json` | library lesson plans – GuruPlan JSON v1.2, one file per competency level (made by `tools/gen_library.py`) |
| `data/schemes/*.json` | syllabus packs: competency levels + periods per grade/subject |
| `data/images/index.json` | picture bank `{ "sci-drum": {"src": "data/images/sci-drum.svg", "labels": {"A": [x%, y%]}} }` |
| `data/resources.json` | resource links for the QR page `{ "08/sci/3.5": [{"t": "...", "url": "..."}] }` |

When the syllabus changes, only JSON packs under `data/` are added or replaced.

## Scheme pack format
```json
{"meta": {"subject": "விஞ்ஞானம்", "grade": "08", "medium": "தமிழ்"},
 "levels": [{"comp": "3.0", "comp_t": "...", "lvl": "3.5", "lvl_t": "...", "unit": "அலகு 10 – மின்சுற்று", "periods": 8, "term": 3, "assess": "..."}]}
```
`term` (1–3) is optional; levels without it are used in every term.

Contact: எஸ். ஹுஸ்னி பாரிஜ் · 075 064 7358 / 078 864 7358
