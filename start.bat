@echo off
title Multi-Agent Actor-Critic Framework for Traffic Signal Control
color 0A

echo.
echo  ============================================================
echo   Multi-Agent Actor-Critic Framework for Traffic Signal Control
echo   MADDPG + MARL + SUMO Simulation + Deep Reinforcement Learning
echo  ============================================================
echo.

:: ── Backend setup ──────────────────────────────────────────
if not exist "backend\venv\Scripts\activate.bat" (
    echo  [1/5] Creating Python virtual environment...
    cd backend
    python -m venv venv
    if errorlevel 1 ( echo  ERROR: Python not found. Install from python.org && pause && exit /b 1 )
    cd ..
    echo  [1/5] Done.
) else (
    echo  [1/5] Virtual environment exists. Skipping.
)

echo  [2/5] Installing backend dependencies...
cd backend
call venv\Scripts\activate.bat
pip install -r requirements.txt -q --no-warn-script-location
echo  [2/5] Done.
cd ..

:: ── Start backend ──────────────────────────────────────────
echo  [3/5] Starting FastAPI backend on port 8000...
start "MAAC-TSC Backend" cmd /k "title MAAC-TSC Backend && cd /d %CD%\backend && call venv\Scripts\activate.bat && echo Starting server... && python main.py"

:: Wait for backend to start
timeout /t 4 /nobreak >nul

:: ── Frontend setup ─────────────────────────────────────────
if not exist "frontend\node_modules\react" (
    echo  [4/5] Installing frontend npm packages (first run only)...
    cd frontend
    npm install
    cd ..
    echo  [4/5] Done.
) else (
    echo  [4/5] Frontend packages installed. Skipping.
)

:: ── Start frontend ─────────────────────────────────────────
echo  [5/5] Starting React frontend on port 3000...
start "MAAC-TSC Frontend" cmd /k "title MAAC-TSC Frontend && cd /d %CD%\frontend && npm run dev"

timeout /t 3 /nobreak >nul

echo.
echo  ============================================================
echo   Both servers are starting in separate windows.
echo.
echo   Backend  : http://localhost:8000
echo   API Docs : http://localhost:8000/docs
echo   Dashboard: http://localhost:3000
echo  ============================================================
echo.
echo  Opening dashboard in 5 seconds...
timeout /t 5 /nobreak >nul
start http://localhost:3000
echo.
echo  Press any key to close this window.
pause >nul
