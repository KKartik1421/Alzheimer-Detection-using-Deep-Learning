@echo off
setlocal enabledelayedexpansion

echo ==============================================================
echo   LEAD-AI: Automated Environment Setup & Dependency Installer
echo ==============================================================
echo.

rem 1. Find a Python the project supports (3.10, 3.11 or 3.12)
set "PY="
for %%V in (3.12 3.11 3.10) do (
    if not defined PY (
        py -%%V -c "" >nul 2>&1 && set "PY=py -%%V"
    )
)
if not defined PY (
    python -c "import sys; sys.exit(not ((3,10) <= sys.version_info[:2] <= (3,12)))" >nul 2>&1 && set "PY=python"
)
if not defined PY (
    echo [ERROR] Python 3.10, 3.11 or 3.12 was not found.
    echo         Newer versions such as 3.13 do not work with this project yet.
    echo.
    echo To fix this:
    echo   1. Download Python 3.12 from https://www.python.org/downloads/
    echo   2. Run the installer and check the box: "Add Python to PATH"
    echo   3. Re-run this install.bat file.
    echo.
    pause
    exit /b 1
)

echo [Step 1/4] Found Python:
%PY% --version
echo.

rem 2. Create virtual environment
echo [Step 2/4] Setting up local virtual environment (.venv)...
if not exist ".venv\Scripts\python.exe" (
    %PY% -m venv .venv
    if errorlevel 1 (
        echo [ERROR] Failed to create virtual environment!
        pause
        exit /b 1
    )
    echo Virtual environment created successfully.
) else (
    echo Virtual environment already exists.
)
echo.

rem 3. Upgrade pip
echo [Step 3/4] Upgrading pip installer...
.\.venv\Scripts\python.exe -m pip install --upgrade pip --quiet
echo.

rem 4. Install dependencies
echo [Step 4/4] Installing PyTorch (CPU) and project dependencies...
echo This will take 1-3 minutes depending on your internet speed. Please wait...
echo.

.\.venv\Scripts\python.exe -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

if errorlevel 1 (
    echo.
    echo [WARNING] Some packages may have reported issues. Let's verify essential imports...
)

echo.
echo Verifying installation...
.\.venv\Scripts\python.exe -c "import torch, flask, mne, transformers; print('All critical libraries imported cleanly!')"
if errorlevel 1 (
    echo [ERROR] Verification failed. Please check the error messages above.
    pause
    exit /b 1
)

echo.
echo ==============================================================
echo   [SUCCESS] Environment setup is completely finished!
echo.
echo   To launch the web application now or anytime in the future,
echo   simply double-click:
echo.
echo      run_demo.bat
echo ==============================================================
echo.
pause
