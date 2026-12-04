@echo off
setlocal
cd /d "%~dp0"

where npm >nul 2>&1
if errorlevel 1 (
  echo Node.js is required. Install it from https://nodejs.org then double-click this file again.
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo Installing...
  call npm install
  if errorlevel 1 (
    pause
    exit /b 1
  )
)

echo Building Stockdesk...
call npm run build
if errorlevel 1 (
  pause
  exit /b 1
)

set PORT=4173
set HOST=0.0.0.0

echo.
echo Stockdesk is opening at http://127.0.0.1:%PORT%
echo Keep this window open while the shop is running.
echo Data stays in this browser. Use Alerts - Save backup.
echo.

start "" "http://127.0.0.1:%PORT%"
npx --yes vite preview --host %HOST% --port %PORT% --strictPort
pause
