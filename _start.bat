@echo off
start "ELLES-Backend" /D "%cd%" node "%~dp0server-v2.js"
timeout /t 3 /nobreak >nul
start "ELLES-Client" /D "%cd%\client" /SEPARATE npx vite --host
timeout /t 5 /nobreak >nul
echo.
echo ========================================
echo  ELLES servers started!
echo  Client: http://localhost:5173
echo  Backend: http://localhost:3000
echo ========================================
echo.
echo You can close this window.
echo To stop servers, close their windows.
