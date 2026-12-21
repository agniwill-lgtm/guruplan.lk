@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo GuruPlan - THAANAAGA AMAI (oru murai mattum double-click)
echo Kanini thirandhaalum, sleep il irundhu ezhundhaalum GuruPlan thaanaaga oddum (window theriyaadhu).
rem maraivaana launcher (window illai)
(
  echo Set S = CreateObject^("WScript.Shell"^)
  echo a = "auto" : If WScript.Arguments.Count ^> 0 Then a = WScript.Arguments^(0^)
  echo S.Run """%~dp0GuruPlan_thaanaaga.bat"" " ^& a, 0, False
) > "%~dp0_thaanaaga_launch.vbs"
rem 1) kanini thirandhadhum (Startup)
set SU=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup
del "%SU%\GuruPlan_thaanaaga.cmd" >nul 2>nul
(
  echo @echo off
  echo start "" wscript.exe "%~dp0_thaanaaga_launch.vbs" auto
) > "%SU%\GuruPlan_thaanaaga.cmd"
rem 2) ovvoru mani neramum sariparppu (sleep il irundhu ezhundha pinnum) - admin thevaiyillai
rem    battery il irundhaalum oddum, thavariya neratthai udane eedu seyyum (PowerShell; admin thevaiyillai)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0GuruPlan_thaanaaga_amai.ps1"
set OKT=%errorlevel%
if not "%OKT%"=="0" (
  schtasks /create /f /tn "GuruPlan thaanaaga" /sc hourly /mo 1 /tr "wscript.exe \"%~dp0_thaanaaga_launch.vbs\" hourly" >nul 2>nul
  if errorlevel 1 (set OKT=1) else (set OKT=0)
)
echo.
if exist "%SU%\GuruPlan_thaanaaga.cmd" (echo  [OK] Kanini thirandhadhum - Startup) else (echo  [X] Startup amaikka mudiyavillai)
if "%OKT%"=="0" (echo  [OK] Ovvoru mani neramum - Task Scheduler "GuruPlan thaanaaga") else (echo  [X] Task Scheduler amaikka mudiyavillai - Claude idam sollavum)
echo.
echo  - Naalukku max 2 murai ^(1:45 PM munbu / pin^); vivaram: _thaanaaga_log.txt
echo  - Niruttha: GuruPlan_thaanaaga_neekku.bat ; ippove oddave: GuruPlan_thaanaaga.bat
pause
