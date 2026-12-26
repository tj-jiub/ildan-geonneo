@echo off
cd /d "%~dp0"
curl -s -o nul http://localhost:5260 && (start "" http://localhost:5260 & exit /b)
if not exist node_modules call npm ci
call npm run build
call npm run preview -- --open
