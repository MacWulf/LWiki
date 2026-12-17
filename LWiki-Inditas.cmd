@echo off
setlocal
cd /d "%~dp0"
if "%~1"=="--check" (
  node.exe --check scripts/local-luna.mjs
  exit /b
)
if not defined LWIKI_DEVICE_DIR (
  if exist "%~dp0..\AI-eszkoz\.device\devkit\dist\oauth.js" (
    set "LWIKI_DEVICE_DIR=%~dp0..\AI-eszkoz\.device"
  ) else (
    set "LWIKI_DEVICE_DIR=%~dp0.device"
  )
)
if not exist "%LWIKI_DEVICE_DIR%\devkit\dist\oauth.js" (
  node.exe device/bootstrap.mjs
  if errorlevel 1 goto failed
)
if not exist "node_modules\miniflare\package.json" (
  call npm.cmd ci
  if errorlevel 1 goto failed
)
call npm.cmd run build
if errorlevel 1 goto failed
if not exist ".wrangler" mkdir ".wrangler"
echo Hagyd nyitva ezt az ablakot, amig az LWiki-t hasznalod.
powershell.exe -NoProfile -Command "& node.exe 'scripts/local-luna.mjs' --open-browser 2>&1 | Tee-Object -FilePath '.wrangler/local-wiki.log'; exit $LASTEXITCODE"
if errorlevel 1 goto failed
exit /b 0

:failed
pause
exit /b 1
