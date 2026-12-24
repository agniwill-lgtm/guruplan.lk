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
rem 24.12: tharam 3-5 (aarambam, ellaa paadangalum), uyartharam 12-13 (pradhaana paadangal), matra idainilai paadangal
set PRIM=g03-tam g03-mat g03-env g03-eng g03-sin g03-isl g03-sai g03-chr g03-cat g04-tam g04-mat g04-env g04-eng g04-sin g04-isl g04-sai g04-chr g04-cat g05-tam g05-mat g05-env g05-eng g05-sin g05-isl g05-sai g05-chr g05-cat
set AL=g12-cmt g12-phy g12-che g12-bio g12-acc g12-bus g12-eco g12-ict g12-tam g12-geo g12-pol g12-his g12-isn g12-hin g12-log g12-egt g12-sft g12-bst g12-agr g12-gen g13-cmt g13-phy g13-che g13-bio g13-acc g13-bus g13-eco g13-ict g13-tam g13-geo g13-pol g13-his g13-isn g13-hin g13-log g13-egt g13-sft g13-bst g13-agr g13-gen
set SEC=g07-art g07-bha g07-cat g07-chr g07-civ g07-geo g07-his g07-sin g08-art g08-bha g08-cat g08-chr g08-sin g09-art g09-bha g09-chr g09-dra g09-sin g10-aqu g10-art g10-bha g10-cat g10-chr g10-dcn g10-dee g10-dme g10-dra g10-hpe g10-lit g10-med g10-mus g10-sin g11-aqu g11-art g11-bha g11-cat g11-chr g11-civ g11-dcn g11-dee g11-dme g11-dra g11-hpe g11-med g11-sai g11-sin
set ALL=%FIRST% %REST% %PRIM% %AL% %SEC%

rem tharam 2 / 6 (2027 pudhiya paadatthittam) aavanangal: NIE / EPD il naal thorum thedal (naalukku oru murai)
py nie_watch.py %OPT% --lib "%~dp0..\GuruPlan_library" --downloader "%~dp0..\guruplan_downloader_v4.py"

rem 24.12 (oru murai): tharam 3, 4, 5, 12, 13 - tamil aasiriyar vazhikaatti / paadanool / paadatthittam pathivirakkam + text + packs
rem (meendum seyya: GuruPlan_generator\_puthiya_tharangal.done ai neekkavum)
if defined OPT if not exist "%~dp0_puthiya_tharangal.done" (
  echo.
  echo ===== tharam 3-5, 12-13 aavanangal pathivirakkam =====
  py "%~dp0..\guruplan_downloader_v4.py" --grades 3 4 5 12 13 --lang tamil --output "%~dp0..\GuruPlan" --extract-text
  py build_packs.py "%~dp0..\GuruPlan_text" "%REPO%\data\packs" --grades 3,4,5,12,13
  if not errorlevel 1 echo %date% %time% > "%~dp0_puthiya_tharangal.done"
)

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
rem thavanai kurippu: ovvoru alahukkum kalaichcholgal (Gemini - oru paadatthukku oru azhaippu)
if defined OPT (
  echo.
  echo ===== kalaichcholgal =====
  py gen_terms.py --repo "%REPO%" --limit 12
  if errorlevel 3 goto done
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
