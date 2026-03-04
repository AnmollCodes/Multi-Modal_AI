@echo off
echo ==========================================================
echo   Multi-Modal DocIntel: Premium Launch Sequence (React+3D)
echo ==========================================================

echo [1/5] Checking Python Environment...
if not exist "venv" (
    echo Creating virtual environment...
    python -m venv venv
)
call venv\Scripts\activate
echo Environment Active.

echo [2/5] Installing Backend Dependencies...
pip install -r requirements.txt > nul
echo Backend Ready.

echo [3/5] Starting API Server (Port 8000)...
start "API Server" cmd /k "venv\Scripts\activate & uvicorn app.main:app --host 0.0.0.0 --port 8000"

echo waiting for API...
timeout /t 5 > nul

echo [4/5] Installing Frontend Dependencies (One-time)...
cd web
if not exist "node_modules" (
    echo Installing node modules...
    call npm install > nul
)

echo [5/5] Launching Premium UI (Port 5173)...
echo The browser should open automatically...
call npm run dev -- --host

pause
