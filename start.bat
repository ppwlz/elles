@echo off
start "elles-backend" node "C:\яяя\Elles fitness app\server-v2.js"
timeout /t 3 /nobreak >nul
start "elles-client" cmd /c "cd /d C:\яяя\Elles_fitness_app\client && npx vite --host"
timeout /t 5 /nobreak >nul
echo.
echo Backend: http://localhost:3000
echo Client:  http://localhost:5173
echo.
echo Both servers started in separate windows.
pause
