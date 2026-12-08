@echo off
REM Pokédex Gen 1 - Quick Start Script
REM This script downloads dependencies and starts the development server

echo.
echo ========================================
echo   Pokédex Gen 1 - Development Startup
echo ========================================
echo.

REM Ensure we're in the correct directory
cd /d "%~dp0"

echo [Step 1] Checking Node.js installation...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed!
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo [Step 2] Installing dependencies...
npm install --prefer-offline
if %errorlevel% neq 0 (
    echo WARNING: npm install failed, trying with --legacy-peer-deps
    npm install --prefer-offline --legacy-peer-deps
    if %errorlevel% neq 0 (
        echo ERROR: Failed to install dependencies
        pause
        exit /b 1
    )
)

echo [Step 3] Starting development server...
echo.
npm run dev
pause
