@echo off
cd /d "%~dp0"
title ULTIMO REFUGIO - servidor local
set PORT=8000

where py >nul 2>nul
if %errorlevel%==0 (
  start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:%PORT%/"
  py -m http.server %PORT%
  goto fin
)

where python >nul 2>nul
if %errorlevel%==0 (
  start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:%PORT%/"
  python -m http.server %PORT%
  goto fin
)

where npx >nul 2>nul
if %errorlevel%==0 (
  start "" cmd /c "timeout /t 3 /nobreak >nul & start http://localhost:%PORT%/"
  npx --yes serve -l %PORT% .
  goto fin
)

echo No se encontro Python ni Node.js.
echo Abre esta carpeta en VS Code y usa la extension Live Server sobre index.html.

:fin
pause
