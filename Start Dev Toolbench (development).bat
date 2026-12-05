@echo off
setlocal EnableExtensions
title Dev Toolbench Launcher
cd /d "%~dp0"

echo ==================================================
echo   Dev Toolbench - Development Launcher
echo ==================================================
echo.

REM 1. Ensure Python virtual environment and backend dependencies exist (optional for offline tools)
if not exist "backend\.venv\Scripts\python.exe" (
    where python >nul 2>&1
    if not errorlevel 1 (
        echo [Setup] Creating Python virtual environment for network/XML tools...
        python -m venv "backend\.venv"
        if not errorlevel 1 (
            "backend\.venv\Scripts\python.exe" -m pip install -r "backend\requirements.txt"
        )
    )
)

REM 2. Ensure frontend node_modules exist
if not exist "frontend\node_modules" (
    echo [Setup] Installing frontend packages...
    where npm >nul 2>&1
    if errorlevel 1 (
        echo [Error] Node.js / npm was not found in PATH. Please install Node.js 18+ and retry.
        pause
        exit /b 1
    )
    call npm --prefix frontend install
    if errorlevel 1 (
        echo [Error] Failed to install frontend dependencies.
        pause
        exit /b 1
    )
)

REM 3. Start Backend Server (port 8001) if venv exists and not already listening
if exist "backend\.venv\Scripts\python.exe" (
    netstat -ano | findstr ":8001 " | findstr "LISTENING" >nul 2>&1
    if errorlevel 1 (
        echo [Start] Starting FastAPI Backend on http://127.0.0.1:8001 ...
        start "Dev Toolbench Backend (8001)" /min /d "%~dp0" "backend\.venv\Scripts\python.exe" -m uvicorn backend.main:app --host 127.0.0.1 --port 8001
    ) else (
        echo [OK] Backend already running on http://127.0.0.1:8001
    )
)

REM 4. Start Frontend Server (port 5173) if not already listening
netstat -ano | findstr ":5173 " | findstr "LISTENING" >nul 2>&1
if errorlevel 1 (
    echo [Start] Starting Vite Frontend on http://127.0.0.1:5173 ...
    start "Dev Toolbench Frontend (5173)" /min /d "%~dp0" cmd /c "npm --prefix frontend run dev -- --host 127.0.0.1 --port 5173"
) else (
    echo [OK] Frontend already running on http://127.0.0.1:5173
)

REM 5. Wait for Frontend readiness, then launch default browser
echo [Wait] Waiting for http://127.0.0.1:5173/ to become ready...
powershell -NoProfile -Command "for ($i=0; $i -lt 30; $i++) { try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:5173/' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } } catch {}; Start-Sleep -Milliseconds 500 }; exit 1" >nul 2>&1

if /I "%~1" NEQ "--no-open" (
    echo [Open] Opening http://127.0.0.1:5173/ in your browser...
    start "" "http://127.0.0.1:5173/"
)

:MENU
echo.
echo --------------------------------------------------
echo   Dev Toolbench is running:
echo     App URL : http://127.0.0.1:5173/
echo     API URL : http://127.0.0.1:8001/
echo --------------------------------------------------
echo   [O] Open browser again
echo   [S] Stop Dev Toolbench servers and exit
echo   [Q] Keep running in background and close window
echo.
choice /c OSQ /n /m "Select an option (O/S/Q): "
if errorlevel 3 goto END_KEEP
if errorlevel 2 goto STOP_SERVERS
if errorlevel 1 (
    start "" "http://127.0.0.1:5173/"
    goto MENU
)

:STOP_SERVERS
echo.
echo [Stop] Stopping servers on ports 8001 and 5173...
powershell -NoProfile -Command "$ports = @(8001, 5173); foreach ($p in $ports) { Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue } }" >nul 2>&1
echo [Done] Servers stopped.
timeout /t 2 >nul
exit /b 0

:END_KEEP
exit /b 0
