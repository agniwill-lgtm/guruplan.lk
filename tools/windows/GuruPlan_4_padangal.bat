@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo GuruPlan 4 - PADANGAL: noolaga paadakkurippugalin padangalai Gemini varaigiradhu (SVG)
echo Mudindhadhum GuruPlan_3_veliyeedu.bat ai oddavum.
py gen_images.py --repo "%~dp0..\guruplan.lk" --lib "%~dp0..\GuruPlan_library" --limit 60
pause
