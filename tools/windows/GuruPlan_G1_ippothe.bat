@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ================================================================
echo  GuruPlan - THARAM 1 IPPOTHE: thavanai 1 muzhuvadhum, 7 paadangalum ore neratthil
echo  (Gemini key: gemini_key.txt) - 7 siriya saalarangal thirakkum, avai thaanaaga moodum.
echo ================================================================
set REPO=%~dp0..\guruplan.lk
set LIB=%~dp0..\GuruPlan_library
git -C "%REPO%" pull -q --rebase --autostash >nul 2>nul
del /q _g1_*.done 2>nul
echo G1_ippothe %date% %time%> _thaanaaga_lock.txt
for %%S in (g01-tam g01-mat g01-era g01-isl g01-aes g01-eng g01-sin) do (
  start "%%S" /min cmd /c "py gen_primary.py %%S --repo "%REPO%" --term 1 --workers 2 --rpm 2 --out "%LIB%\%%S" > "_g1_%%S.txt" 2>&1 & echo.> "_g1_%%S.done""
)
echo 7 paadangal thodangina. Mudiyum varai kaatthirukkiradhu...
:wait
timeout /t 20 /nobreak >nul
set N=0
for %%F in (_g1_*.done) do set /a N+=1
echo   mudindhavai: %N% / 7
if %N% LSS 7 goto wait
echo.
echo Padangal (g1-) varaigiradhu...
py gen_images.py --repo "%REPO%" --lib "%LIB%" --only g1- --limit 150
echo.
del /q _thaanaaga_lock.txt 2>nul
echo App il veliyidugiradhu...
call "%~dp0GuruPlan_3_veliyeedu.bat"
echo.
type _g1_*.txt | findstr /c:"✓" /c:"✗" /c:"புதியவை"
echo.
echo MUDINDHADHU. Claude idam "done" endru sollavum.
pause
