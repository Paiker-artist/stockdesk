@echo off
setlocal EnableDelayedExpansion
cd /d "%~dp0"
title Stockdesk
color 0F

echo.
echo  Stockdesk shop computer setup
echo  First run needs internet. Click Yes if Windows asks for permission.
echo  Keep this window open while the shop is running.
echo.

call :AddNodeToPath
where npm >nul 2>&1
if errorlevel 1 (
  echo  Node.js is missing. Installing it now. This can take a few minutes.
  call :InstallNode
  call :AddNodeToPath
)

where npm >nul 2>&1
if errorlevel 1 (
  echo.
  echo  Could not install Node.js automatically.
  echo  Open https://nodejs.org  install the LTS version  then double-click this file again.
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo  Downloading shop files. Stay online until this finishes.
  call npm install
  if errorlevel 1 (
    echo  Download failed. Check internet and try again.
    pause
    exit /b 1
  )
)

echo  Starting the shop...
call npm run build
if errorlevel 1 (
  echo  Could not start. Try this file again, or check internet on first run.
  pause
  exit /b 1
)

set PORT=4173
set HOST=0.0.0.0

echo.
echo  Shop is open: http://127.0.0.1:%PORT%
echo  Do not close this window.
echo.

start "" "http://127.0.0.1:%PORT%"
npx --yes vite preview --host %HOST% --port %PORT% --strictPort
pause
exit /b 0

:AddNodeToPath
if exist "%ProgramFiles%\nodejs\npm.cmd" set "PATH=%ProgramFiles%\nodejs;%PATH%"
if exist "%ProgramFiles(x86)%\nodejs\npm.cmd" set "PATH=%ProgramFiles(x86)%\nodejs;%PATH%"
if exist "%LocalAppData%\Programs\nodejs\npm.cmd" set "PATH=%LocalAppData%\Programs\nodejs;%PATH%"
exit /b 0

:InstallNode
where winget >nul 2>&1
if not errorlevel 1 (
  winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
  if not errorlevel 1 exit /b 0
)

echo  Downloading Node.js...
set "MSI=%TEMP%\stockdesk-nodejs-lts.msi"
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "try { Invoke-WebRequest -UseBasicParsing -Uri 'https://nodejs.org/dist/v22.20.0/node-v22.20.0-x64.msi' -OutFile $env:TEMP\stockdesk-nodejs-lts.msi } catch { exit 1 }"
if errorlevel 1 exit /b 1
if not exist "%MSI%" exit /b 1

echo  Installing Node.js. Click Yes on the Windows prompt.
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "Start-Process msiexec.exe -Verb RunAs -Wait -ArgumentList '/i','%MSI%','/qn','/norestart'"
if errorlevel 1 exit /b 1
exit /b 0
