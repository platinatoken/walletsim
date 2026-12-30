@echo off
title WalletSim Telegram bridge
cd /d "%~dp0"
echo Starting bridge... close this window to stop it.
echo.
node bridge\server.mjs
echo.
echo Bridge stopped.
pause
