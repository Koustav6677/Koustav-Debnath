@echo off
title JEE Streak - Offline Mode
cd /d "%~dp0"
if not exist "node_modules" (
  echo Installing dependencies first time only...
  call npm install
)
if not exist "dist\index.html" (
  echo Building offline app bundle...
  call npm run build
)
echo Starting JEE Streak locally on http://localhost:3000 ...
start "" "http://localhost:3000"
set NODE_ENV=production
npx tsx server.ts
pause
