@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required. Install Node.js LTS from https://nodejs.org/
  pause
  exit /b 1
)
if not exist "dist\index.html" (
  echo Build files not found. Extract the entire ZIP archive first.
  pause
  exit /b 1
)
echo Starting Ascension 0.5 on http://127.0.0.1:5173/
node server.mjs --open
pause
