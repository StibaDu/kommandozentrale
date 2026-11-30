@echo off
setlocal
cd /d "%~dp0"
set "BUN=%~dp0runtime\bun.exe"
if not exist "%BUN%" set "BUN=bun"
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 4173 -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"
if errorlevel 1 (
  start "Kommandozentrale" /min "%BUN%" "src\server.ts"
  powershell -NoProfile -Command "$end=(Get-Date).AddSeconds(240); while((Get-Date) -lt $end){ if(Get-NetTCPConnection -LocalPort 4173 -State Listen -ErrorAction SilentlyContinue){ exit 0 }; Start-Sleep -Milliseconds 500 }; exit 1"
)
start "" "http://localhost:4173"
endlocal
