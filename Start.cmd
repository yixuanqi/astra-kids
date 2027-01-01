@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22 or newer first. & pause & exit /b 1)
if not exist node_modules\ws\index.js call npm install --ignore-scripts --omit=dev
if not exist node_modules\ws\index.js (pause & exit /b 1)
if not exist ASTRA-Kids.html node build.cjs
node launch.cjs
pause
