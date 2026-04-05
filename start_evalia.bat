@echo off
echo ===================================================
echo     Starting Evalia (IAAPAS) Application Suite     
echo ===================================================
echo.

echo Starting Evalia Backend (Port 5000)...
start "Evalia Backend Node Server" cmd /k "cd server && npm run dev"

echo Starting Evalia Frontend UI (Port 5173)...
start "Evalia Frontend Vite Server" cmd /k "cd client && npm run dev"

echo.
echo Servers are launching in separate windows.
echo Please wait a few seconds, then open:
echo http://localhost:5173
echo.
pause
