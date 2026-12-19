Write-Host "==============================================================" -ForegroundColor Cyan
Write-Host "  Starting LEAD-AI EEG Alzheimer's Diagnostic Web Application" -ForegroundColor Green
Write-Host "==============================================================" -ForegroundColor Cyan

if (-not (Test-Path ".\.venv\Scripts\python.exe")) {
    Write-Host "Error: Virtual environment .venv not found!" -ForegroundColor Red
    pause
    exit 1
}

Write-Host "Starting Flask server on http://localhost:5000 ..." -ForegroundColor Yellow
Start-Process "http://localhost:5000"
& ".\.venv\Scripts\python.exe" app.py
