@echo off
pwsh.exe -NoLogo -NoProfile -File "%~dp0start-ai.ps1"
if errorlevel 1 pause
