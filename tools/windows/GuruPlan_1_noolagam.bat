@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo GuruPlan 1 - NOOLAGAM: ovvoru paadavelaikkum paadakkurippu (Gemini key: gemini_key.txt).
echo Nirutthinaal / naal varambu mudindhaal - meendum oddinaal thodarum.
for %%S in (g08-sci g08-mat g09-mat) do (
  echo.
  echo ===== %%S =====
  py gen_library.py %%S --out "%~dp0..\GuruPlan_library\%%S"
  if errorlevel 3 goto done
)
:done
echo.
echo Mudindhadhu. Adutthu: GuruPlan_3_veliyeedu.bat (app il veliyida).
pause
