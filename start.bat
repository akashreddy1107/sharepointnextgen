@echo off
title NexGate - Starting...
echo.
echo  ============================================
echo   NexGate - AI Migration Suite
echo   Free ^& Open Source Alternative to Sharegate
echo  ============================================
echo.

:: Check Python
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found. Please install Python 3.10+ from python.org
    pause & exit /b 1
)

:: Check Node
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found. Please install from nodejs.org
    pause & exit /b 1
)

:: Install backend deps
echo [1/4] Installing backend dependencies...
cd /d "%~dp0backend"
pip install -r requirements.txt -q

:: Install frontend deps
echo [2/4] Installing frontend dependencies...
cd /d "%~dp0frontend"
call npm install --silent

:: Start backend
echo [3/4] Starting backend API on http://localhost:5206 ...
cd /d "%~dp0backend"
start "NexGate Backend" cmd /k "python main.py"

timeout /t 3 /nobreak >nul

:: Start frontend
echo [4/4] Starting frontend on http://localhost:5173 ...
cd /d "%~dp0frontend"
start "NexGate Frontend" cmd /k "npm run dev"

timeout /t 4 /nobreak >nul

:: Open browser
echo.
echo  ============================================
echo   NexGate is running!
echo   Open: http://localhost:5173
echo  ============================================
echo.
start http://localhost:5173
pause
