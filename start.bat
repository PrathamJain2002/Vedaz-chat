@echo off
echo Starting Vedaz Chatbot Development Environment...
echo.

echo Installing dependencies...
call npm run install:all

echo.
echo Starting MongoDB (make sure MongoDB is running on localhost:27017)
echo Starting backend server...
start "Backend Server" cmd /k "npm run dev:server"

echo.
echo Waiting for backend to start...
timeout /t 5 /nobreak >nul

echo.
echo Starting mobile app...
start "Mobile App" cmd /k "npm run dev:mobile"

echo.
echo Development environment started!
echo Backend: http://localhost:3000
echo Mobile: Expo development server
echo.
echo Press any key to exit...
pause >nul
