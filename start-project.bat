@echo off
title Autonomous EdTech & IT Sales Engine - Auto Runner
cd /d "%~dp0"

echo ==================================================
echo   Autonomous EdTech & IT Sales Engine Launcher
echo ==================================================
echo.

:: 1. Setup .env if missing
if not exist ".env" (
    if exist ".env.example" (
        echo [INFO] Creating .env from .env.example...
        copy ".env.example" ".env" >nul
    )
)

:: 2. Setup & Start Backend (FastAPI)
echo [1/2] Checking Backend Environment...
cd backend
if not exist ".venv" (
    echo [INFO] Creating Python virtual environment...
    python -m venv .venv
)

echo [INFO] Installing/Verifying Python dependencies...
.venv\Scripts\python.exe -m pip install --upgrade pip >nul 2>&1
.venv\Scripts\pip.exe install -r requirements.txt

echo [INFO] Starting FastAPI Backend on http://localhost:8000 ...
start "EdTech Sales Engine - Backend (Port 8000)" cmd /k ".venv\Scripts\uvicorn.exe app.main:app --reload --port 8000"
cd ..

:: 3. Setup & Start Frontend (Next.js)
echo.
echo [2/2] Checking Frontend Environment...
cd frontend
if not exist "node_modules" (
    echo [INFO] Installing Frontend dependencies...
    where pnpm >nul 2>&1
    if %errorlevel%==0 (
        call pnpm install
    ) else (
        call npm install
    )
)

echo [INFO] Starting Next.js Frontend on http://localhost:3000 ...
where pnpm >nul 2>&1
if %errorlevel%==0 (
    start "EdTech Sales Engine - Frontend (Port 3000)" cmd /k "pnpm dev"
) else (
    start "EdTech Sales Engine - Frontend (Port 3000)" cmd /k "npm run dev"
)
cd ..

:: 4. Wait briefly and open browser
echo.
echo [SUCCESS] Both servers are launching in separate windows!
echo Opening http://localhost:3000 in your browser...
timeout /t 5 /nobreak >nul
start http://localhost:3000

echo.
echo You can close this launcher window now.
pause
