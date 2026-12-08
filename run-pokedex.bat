@echo off
setlocal
cd /d "%~dp0"

echo Starting PokeCardPal...
node --version >nul 2>&1
if errorlevel 1 goto missing_node

if not exist node_modules (
    echo Installing locked dependencies...
    call npm ci
    if errorlevel 1 goto install_failed
)

call npm run dev
if errorlevel 1 pause
endlocal
exit /b

:missing_node
echo Node.js 22.12 or newer is required. Install it from https://nodejs.org/
pause
endlocal
exit /b 1

:install_failed
echo Dependency installation failed.
pause
endlocal
exit /b 1
