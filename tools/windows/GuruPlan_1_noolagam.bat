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
rem ================================================================
rem  Varisai (21.12.2026, 22.12 thiruttham): aasiriyarukku mudhalil thevaiyaanavai mudhalil.
rem  Paadam paadamaaga alla - ellaa paadangalum ore neratthil, vaaram vaaramaaga:
rem  vaaram 1 (ellaa paadangalum) - vaaram 2 - ... - vaaram 13.
rem  1) tharam 1 (2027 seerthiruttham) thavanai 1   2) matra vahuppukal thavanai 1
rem  3) tharam 1 thavanai 2, 3   4) matra vahuppukal thavanai 2, 3
rem ================================================================
set G1=g01-tam g01-mat g01-era g01-isl g01-aes g01-eng g01-sin
set FIRST=g08-sci g08-mat g09-mat g09-sci
set REST=g10-mat g11-mat g10-sci g11-sci g07-mat g07-sci g08-his g09-his g08-geo g09-geo g10-his g11-his g10-geo g11-geo g08-civ g09-civ g08-hpe g09-hpe g08-ict g09-ict g10-ict g11-ict g08-tam g09-tam g10-tam g11-tam g07-tam g08-sai g09-sai g10-sai g08-isl g09-isl g10-isl g11-isl g08-pts g09-pts g10-bac g11-bac g10-ent g11-ent g10-hec g11-hec g10-agr g11-agr g10-civ g07-hpe g07-ict g07-sai g07-isl g07-pts
set ALL=%FIRST% %REST%

rem tharam 2 / 6 (2027 pudhiya paadatthittam) aavanangal: NIE / EPD il naal thorum thedal (naalukku oru murai)
py nie_watch.py %OPT% --lib "%~dp0..\GuruPlan_library" --downloader "%~dp0..\guruplan_downloader_v4.py"

if defined OPT for %%W in (1 2 3 4 5 6 7 8 9 10 11 12 13) do for %%S in (%G1%) do (
  echo.
  echo ===== tharam 1 - thavanai 1 - vaaram %%W - %%S =====
  py gen_primary.py %%S %OPT% --term 1 --upto-week %%W --workers 3 --out "%~dp0..\GuruPlan_library\%%S"
  if errorlevel 3 goto done
)
rem VIDHI (22.12): tharam 1 thavanai 1 MUZHUMAIYAAGA - paadakkurippugalum ELLAA padangalum - mudhalil; adhan pin matravai paravalaaga
if defined OPT (
  echo.
  echo ===== tharam 1 - padangal =====
  py gen_images.py %OPT% --lib "%~dp0..\GuruPlan_library" --only g1- --limit 1000
)
for %%W in (1 2 3 4 5 6 7 8 9 10 11 12 13) do for %%S in (%ALL%) do (
  echo.
  echo ===== thavanai 1 - vaaram %%W - %%S =====
  py gen_library.py %%S %OPT% --term 1 --upto-week %%W --out "%~dp0..\GuruPlan_library\%%S"
  if errorlevel 3 goto done
)
for %%T in (2 3) do (
  if defined OPT for %%W in (1 2 3 4 5 6 7 8 9 10 11 12 13) do for %%S in (%G1%) do (
    echo.
    echo ===== tharam 1 - thavanai %%T - vaaram %%W - %%S =====
    py gen_primary.py %%S %OPT% --term %%T --upto-week %%W --workers 3 --out "%~dp0..\GuruPlan_library\%%S"
    if errorlevel 3 goto done
  )
  for %%W in (1 2 3 4 5 6 7 8 9 10 11 12 13) do for %%S in (%ALL%) do (
    echo.
    echo ===== thavanai %%T - vaaram %%W - %%S =====
    py gen_library.py %%S %OPT% --term %%T --upto-week %%W --out "%~dp0..\GuruPlan_library\%%S"
    if errorlevel 3 goto done
  )
)
:done
echo.
echo Mudindhadhu. Adutthu: GuruPlan_3_veliyeedu.bat (app il veliyida).
pause
