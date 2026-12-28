# LEAD-AI: Automated Environment Setup & Dependency Installer for PowerShell
Write-Host "==============================================================" -ForegroundColor Cyan
Write-Host "  LEAD-AI: Automated Environment Setup & Dependency Installer" -ForegroundColor Cyan
Write-Host "==============================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Find a Python the project supports (3.10, 3.11 or 3.12)
$py = $null
foreach ($v in '3.12', '3.11', '3.10') {
    if (-not $py -and (Get-Command py -ErrorAction SilentlyContinue)) {
        try { & py "-$v" -c "" 2>$null; if ($LASTEXITCODE -eq 0) { $py = @('py', "-$v") } } catch {}
    }
}
if (-not $py -and (Get-Command python -ErrorAction SilentlyContinue)) {
    try { & python -c "import sys; sys.exit(not ((3,10) <= sys.version_info[:2] <= (3,12)))" 2>$null; if ($LASTEXITCODE -eq 0) { $py = @('python') } } catch {}
}
if (-not $py) {
    Write-Host "[ERROR] Python 3.10, 3.11 or 3.12 was not found." -ForegroundColor Red
    Write-Host "Newer versions such as 3.13 do not work with this project yet."
    Write-Host "Download Python 3.12 from https://www.python.org/downloads/"
    Write-Host "Make sure to check the box: 'Add Python to PATH' during setup."
    Read-Host "Press Enter to exit..."
    exit 1
}
$pyExe = $py[0]
$pyArgs = @($py | Select-Object -Skip 1)
Write-Host "[Step 1/4] Found $(& $pyExe @pyArgs --version)" -ForegroundColor Green

# 2. Virtual Environment
Write-Host "`n[Step 2/4] Setting up local virtual environment (.venv)..." -ForegroundColor Yellow
if (-not (Test-Path ".\.venv\Scripts\python.exe")) {
    & $pyExe @pyArgs -m venv .venv
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERROR] Could not create the virtual environment." -ForegroundColor Red
        Read-Host "Press Enter to exit..."
        exit 1
    }
    Write-Host "Virtual environment created successfully." -ForegroundColor Green
} else {
    Write-Host "Virtual environment already exists." -ForegroundColor Gray
}

# 3. Pip Upgrade
Write-Host "`n[Step 3/4] Upgrading pip..." -ForegroundColor Yellow
& .\.venv\Scripts\python.exe -m pip install --upgrade pip --quiet

# 4. Dependencies
Write-Host "`n[Step 4/4] Installing PyTorch (CPU) and project dependencies..." -ForegroundColor Yellow
Write-Host "This will take 1-3 minutes depending on your internet connection. Please wait..." -ForegroundColor Gray
& .\.venv\Scripts\python.exe -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
& .\.venv\Scripts\python.exe -m pip install -r requirements.txt

# Verification
Write-Host "`nVerifying installation..." -ForegroundColor Yellow
& .\.venv\Scripts\python.exe -c "import torch, flask, mne, transformers; print('All critical libraries imported cleanly!')"
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Setup did not finish. Please check the messages above." -ForegroundColor Red
    Read-Host "Press Enter to exit..."
    exit 1
}

Write-Host "`n==============================================================" -ForegroundColor Cyan
Write-Host "  [SUCCESS] Environment setup is completely finished!" -ForegroundColor Green
Write-Host "  To launch the web application now, simply run:" -ForegroundColor White
Write-Host "     .\run_demo.ps1   (or double-click run_demo.bat)" -ForegroundColor Yellow
Write-Host "==============================================================" -ForegroundColor Cyan
Read-Host "Press Enter to finish..."
