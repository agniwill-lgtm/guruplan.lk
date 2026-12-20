@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo GuruPlan 1 - NOOLAGAM: ovvoru paadavelaikkum paadakkurippu (Gemini key: gemini_key.txt).
echo Paadatthittam (scheme) illaadha paadatthukku Gemini mudhalil scheme ai thayaarikkum.
echo Nirutthinaal / naal varambu mudindhaal - meendum oddinaal thodarum.
set REPO=%~dp0..\guruplan.lk
set OPT=
if exist "%REPO%\data\library.json" (
  git -C "%REPO%" pull -q --rebase --autostash >nul 2>nul
  set OPT=--repo "%REPO%"
)
rem tharam 1 (2027 seerthiruttham) - mudhanmai: seyarpaattu vazhikaatti + padangal
set G1=g01-tam g01-mat g01-era g01-isl g01-aes g01-eng g01-sin
if defined OPT for %%S in (%G1%) do (
  echo.
  echo ===== %%S - tharam 1 =====
  py gen_primary.py %%S %OPT% --out "%~dp0..\GuruPlan_library\%%S"
  if errorlevel 3 goto done
)
set FIRST=g08-sci g08-mat g09-mat g09-sci
set REST=g10-mat g11-mat g10-sci g11-sci g07-mat g07-sci g08-his g09-his g08-geo g09-geo g10-his g11-his g10-geo g11-geo g08-civ g09-civ g08-hpe g09-hpe g08-ict g09-ict g10-ict g11-ict g08-tam g09-tam g10-tam g11-tam g07-tam g08-sai g09-sai g10-sai g08-isl g09-isl g10-isl g11-isl g08-pts g09-pts g10-bac g11-bac g10-ent g11-ent g10-hec g11-hec g10-agr g11-agr g10-civ g07-hpe g07-ict g07-sai g07-isl g07-pts
for %%S in (%FIRST%) do (
  echo.
  echo ===== %%S =====
  py gen_library.py %%S %OPT% --out "%~dp0..\GuruPlan_library\%%S"
  if errorlevel 3 goto done
)
rem mudhalaam thavanai - ellaa paadangalukkum mudhalil
for %%S in (%REST%) do (
  echo.
  echo ===== %%S - thavanai 1 =====
  py gen_library.py %%S %OPT% --term 1 --out "%~dp0..\GuruPlan_library\%%S"
  if errorlevel 3 goto done
)
for %%S in (%REST%) do (
  echo.
  echo ===== %%S =====
  py gen_library.py %%S %OPT% --out "%~dp0..\GuruPlan_library\%%S"
  if errorlevel 3 goto done
)
:done
echo.
echo Mudindhadhu. Adutthu: GuruPlan_3_veliyeedu.bat (app il veliyida).
pause
