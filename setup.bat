@echo off
setlocal enabledelayedexpansion

:: ═══════════════════════════════════════════════════════════════════
::  Scheduled Tasks Management API — Setup & Launch Script (Windows)
::  Author: Youssef El Chehimi
:: ═══════════════════════════════════════════════════════════════════

title Scheduled Tasks API - Setup

echo.
echo  ╔═══════════════════════════════════════════════════════╗
echo  ║     Scheduled Tasks Management API — Setup Tool       ║
echo  ╚═══════════════════════════════════════════════════════╝
echo.

:: ───────────────────────────────────────────────────────────────────
:: 1. CHECK NODE.JS
:: ───────────────────────────────────────────────────────────────────
echo [1/5] Checking Node.js...
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo  X  Node.js not found.
    echo     Please install it from https://nodejs.org ^(LTS recommended^)
    echo     Then re-run this script.
    pause
    exit /b 1
)
for /f "tokens=*" %%v in ('node -v') do set NODE_VER=%%v
echo  OK  Node.js found: %NODE_VER%

:: ───────────────────────────────────────────────────────────────────
:: 2. CHECK NPM
:: ───────────────────────────────────────────────────────────────────
echo [2/5] Checking npm...
where npm >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo  X  npm not found. Reinstall Node.js from https://nodejs.org
    pause
    exit /b 1
)
for /f "tokens=*" %%v in ('npm -v') do set NPM_VER=%%v
echo  OK  npm found: v%NPM_VER%

:: ───────────────────────────────────────────────────────────────────
:: 3. CHECK .env FILE
:: ───────────────────────────────────────────────────────────────────
echo [3/5] Checking environment configuration...
if exist ".env" (
    echo  OK  .env file found
) else (
    echo  !   .env not found — creating from template...
    (
        echo PORT=3000
        echo MONGO_URI=mongodb://localhost:27017/scheduled-tasks
        echo EMAIL_HOST=smtp.gmail.com
        echo EMAIL_PORT=587
        echo EMAIL_USER=syntecxhubbackenddevelopement@gmail.com
        echo EMAIL_PASS=irnxhbyrrourvhgp
        echo NODE_ENV=development
    ) > .env
    echo.
    echo  ┌──────────────────────────────────────────────────────┐
    echo  │  .env created. Please fill in your values:           │
    echo  │    MONGO_URI, EMAIL_HOST, EMAIL_USER, EMAIL_PASS      │
    echo  └──────────────────────────────────────────────────────┘
    echo.
    echo  Edit .env now, then press any key to continue...
    pause >nul
)

:: ───────────────────────────────────────────────────────────────────
:: 4. INSTALL DEPENDENCIES
:: ───────────────────────────────────────────────────────────────────
echo [4/5] Checking node_modules...
if exist "node_modules\.package-lock.json" (
    echo  OK  node_modules already installed — skipping npm install
) else (
    echo      Installing dependencies...
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo  X  npm install failed
        pause
        exit /b 1
    )
    echo  OK  Dependencies installed
)

:: ───────────────────────────────────────────────────────────────────
:: 5. SEED DATABASE
:: ───────────────────────────────────────────────────────────────────
echo [5/5] Seeding the database...
node src/migration/run_migration.js
if %ERRORLEVEL% NEQ 0 (
    echo  !   Seed script failed or jobs already exist — continuing
) else (
    echo  OK  Database seeded
)

:: ───────────────────────────────────────────────────────────────────
:: LAUNCH
:: ───────────────────────────────────────────────────────────────────
echo.
echo  ═══════════════════════════════════════════════════════
echo    Everything is ready. Starting the server...
echo    API:      http://localhost:3000/api/jobs
echo    Swagger:  http://localhost:3000/api-docs
echo  ═══════════════════════════════════════════════════════
echo.

:: Open Swagger in browser after 3 second delay
start "" timeout /t 3 >nul && start http://localhost:3000/api-docs

call npm run dev
pause