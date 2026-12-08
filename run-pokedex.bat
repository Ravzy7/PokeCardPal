@echo off
REM ============================================================================
REM Pokédex Gen 1 - Quick Launch Script
REM Purpose: Download dependencies and start the app up in one command
REM ============================================================================

echo.
echo ========================================
echo   Pokédex Gen 1 - Fast Startup
echo ========================================
echo.

REM Ensure we're in the correct directory
cd /d "%~dp0"

echo [Step 1] Checking Node.js installation...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed!
    echo Please install from https://nodejs.org/
    pause
    exit /b 1
)

echo [Step 2] Installing dependencies...
npm install --prefer-offline
if %errorlevel% neq 0 (
    echo WARNING: Trying with legacy peer deps...
    npm install --prefer-offline --legacy-peer-deps
)

echo.
echo [Step 3] Starting Pokédex dev server...
echo Open http://localhost:5173 in your browser
echo.
npm run dev

pause
