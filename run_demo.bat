@echo off
setlocal enabledelayedexpansion

echo ==============================================================
echo   Starting LEAD-AI EEG Alzheimer's Diagnostic Web Application
echo ==============================================================
echo.

rem Check if virtual environment exists
if not exist ".\.venv\Scripts\python.exe" (
    echo [INFO] Virtual environment .venv was not detected on this machine.
    echo.
    set /p RUN_INSTALL="Would you like to run install.bat automatically now? (Y/N): "
    if /i "!RUN_INSTALL!"=="Y" (
        call install.bat
    ) else (
        echo Please run install.bat first to set up the environment.
        pause
        exit /b 1
    )
)

if not exist ".\.venv\Scripts\python.exe" (
    echo [ERROR] Environment setup was not completed.
    pause
    exit /b 1
)

echo.
echo Starting Flask web server on http://localhost:5000 ...
start "" http://localhost:5000
.\.venv\Scripts\python.exe app.py
pause
