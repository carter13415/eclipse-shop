@echo off
cd /d "%~dp0"
echo Eclipse SMP Store - Starting server...
echo.
echo Open http://localhost:3000 in your browser
echo Admin panel: http://localhost:3000/admin.html
echo Password: admin123
echo.
echo Press Ctrl+C to stop the server
echo.
node server.js
pause
