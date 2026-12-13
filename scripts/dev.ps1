# Starts the backend (port 8000) and the frontend (port 5173) in two new PowerShell windows.
# Run from anywhere:  ./scripts/dev.ps1

$root = Split-Path -Parent $PSScriptRoot

Start-Process pwsh -ArgumentList @(
  '-NoExit', '-Command',
  "Set-Location '$root\backend'; uv run uvicorn app.main:app --reload --port 8000"
)

Start-Process pwsh -ArgumentList @(
  '-NoExit', '-Command',
  "Set-Location '$root\frontend'; npm run dev"
)

Write-Host "Backend:  http://localhost:8000/api/v1/health"
Write-Host "Frontend: http://localhost:5173"
