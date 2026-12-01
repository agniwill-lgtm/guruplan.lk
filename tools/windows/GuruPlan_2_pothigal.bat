@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo GuruPlan 2 - POTHIGAL: Teachers Guide + Paadanool text - app kku (GuruPlan_text -^> GuruPlan_packs)
py build_packs.py "%~dp0..\GuruPlan_text" "%~dp0..\GuruPlan_packs" --grades 7,8,9,10,11
echo.
echo Mudindhadhu. Adutthu: GuruPlan_3_veliyeedu.bat
pause
