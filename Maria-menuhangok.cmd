@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0generate-elevenlabs.ps1" -Navigation
if errorlevel 1 echo Generation failed. Send the error, NOT your API key.
pause
