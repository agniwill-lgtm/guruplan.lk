@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo GuruPlan 3 - VELIYEEDU: noolagam + pothigal -^> GitHub Pages (app)
where git >nul 2>nul
if errorlevel 1 (
  echo.
  echo Git illai. https://git-scm.com/download/win il "Git for Windows" ai install seydhu, meendum oddavum.
  pause
  exit /b 1
)
set REPO=%~dp0..\guruplan.lk
if not exist "%REPO%\.git" (
  echo Mudhal murai: repo clone seygiradhu...
  git clone --branch main https://github.com/agniwill-lgtm/guruplan.lk "%REPO%"
  if errorlevel 1 ( echo Clone thoalvi - internet paarkkavum. & pause & exit /b 1 )
)
git -C "%REPO%" config remote.origin.fetch "+refs/heads/*:refs/remotes/origin/*"
for /f %%B in ('git -C "%REPO%" rev-parse --abbrev-ref HEAD 2^>nul') do set BR=%%B
if not "%BR%"=="main" (
  echo Repo sari seygiradhu ^(repair^)...
  git -C "%REPO%" fetch origin
  git -C "%REPO%" checkout -f -B main refs/remotes/origin/main
  if errorlevel 1 (
    echo Repair thoalvi - pazhaya repo ai neekki pudhidhaaga clone seygiradhu...
    rmdir /s /q "%REPO%"
    git clone --branch main https://github.com/agniwill-lgtm/guruplan.lk "%REPO%"
    if errorlevel 1 ( echo Clone thoalvi - internet paarkkavum. & pause & exit /b 1 )
  )
  git -C "%REPO%" branch -u origin/main main
)
git -C "%REPO%" config user.name >nul 2>nul || git -C "%REPO%" config user.name "GuruPlan Admin"
git -C "%REPO%" config user.email >nul 2>nul || git -C "%REPO%" config user.email "guruplan-admin@users.noreply.github.com"
py publish.py --repo "%REPO%" --lib "%~dp0..\GuruPlan_library" --packs "%~dp0..\GuruPlan_packs" --push
echo.
echo (Mudhal push il GitHub sign-in window varum - agniwill-lgtm kanakkil sign in seyyavum. Oru murai mattum.)
pause
