@echo off
rem Double-click this to open the app on Windows. The first time, it downloads what it needs.
cd /d "%~dp0desktop"
where npm >nul 2>nul
if errorlevel 1 (
  echo This needs Node.js. Install it from https://nodejs.org, then open this file again.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Setting up. This takes a few minutes the first time.
  call npm install
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
call npm start
if errorlevel 1 pause
