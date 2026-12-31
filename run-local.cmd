@echo off
title WalletSim (local)
cd /d "%~dp0"
echo ============================================
echo   WalletSim - local run
echo   Close this window to stop everything.
echo ============================================
echo.

if not exist ".env" (
  echo Missing .env - copy .env.example to .env and fill it in.
  pause
  exit /b 1
)

if not exist "dist\public\index.html" (
  echo First run: building the app, this takes a moment...
  call npm run build >nul 2>&1
  if not exist "dist\public\index.html" (
    echo Build failed.
    pause
    exit /b 1
  )
)

echo Starting database and server...
echo Open http://localhost:4000 when it says ready.
echo.
node local\run.mjs
pause
