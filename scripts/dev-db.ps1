<#
  dev-db.ps1 - helper PostgreSQL 17 lokal (biner tanpa admin, port 5433).

  Jalankan via console TERDIRI (cmd start /MIN) supaya postgres tidak ikut
  mati saat console pemanggil ditutup, dan di luar job object shell.
  Log server: %USERPROFILE%\pgsql17\data\log\server.log (logging_collector = on).

  Pemakaian:
    powershell -File scripts/dev-db.ps1 -Start    # jalankan server
    powershell -File scripts/dev-db.ps1 -Stop     # matikan server (fast)
    powershell -File scripts/dev-db.ps1 -Status   # cek apakah jalan
    powershell -File scripts/dev-db.ps1 -Init     # initdb (sekali, folder data baru)
#>
param(
  [switch]$Start,
  [switch]$Stop,
  [switch]$Status,
  [switch]$Init
)

$ErrorActionPreference = "Stop"

$PGHOME = Join-Path $env:USERPROFILE "pgsql17"
$BIN    = Join-Path $PGHOME "pgsql\bin"
$DATA   = Join-Path $PGHOME "data"
$PORT   = 5433

function Test-Running {
  $conn = Get-NetTCPConnection -LocalPort $PORT -State Listen -ErrorAction SilentlyContinue
  return [bool]$conn
}

function Wait-Ready {
  for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep 1
    if (Test-Running) { return $true }
  }
  return $false
}

if ($Init) {
  if (Test-Path (Join-Path $DATA "PG_VERSION")) {
    Write-Host "Data directory sudah ada: $DATA" -ForegroundColor Yellow
    exit 0
  }
  & (Join-Path $BIN "initdb.exe") -D $DATA -U postgres -A trust -E UTF8
  Add-Content (Join-Path $DATA "postgresql.conf") @"

# managed by banksampah dev-db.ps1
logging_collector = on
log_directory = 'log'
log_filename = 'server.log'
log_rotation_age = 1d
log_truncate_on_rotation = on
"@
  Write-Host "initdb selesai -> $DATA" -ForegroundColor Green
  exit 0
}

if ($Status) {
  if (Test-Running) { Write-Host "PostgreSQL 17 JALAN di port $PORT" -ForegroundColor Green }
  else { Write-Host "PostgreSQL 17 MATI (port $PORT)" -ForegroundColor Red; exit 1 }
  exit 0
}

if ($Start) {
  if (Test-Running) { Write-Host "Sudah jalan di port $PORT" -ForegroundColor Yellow; exit 0 }
  $pg = Join-Path $BIN "postgres.exe"
  $null = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
    CommandLine      = "cmd.exe /c start `"pg17`" /MIN `"$pg`" -D `"$DATA`" -p $PORT"
    CurrentDirectory = $PGHOME
  }
  if (Wait-Ready) {
    Write-Host "PostgreSQL 17 JALAN di port $PORT (window 'pg17' minimized; log: $DATA\log)" -ForegroundColor Green
  } else {
    Write-Host "Gagal start - cek $DATA\log" -ForegroundColor Red
    exit 1
  }
  exit 0
}

if ($Stop) {
  & (Join-Path $BIN "pg_ctl.exe") -D $DATA -m fast -w stop
  Write-Host "PostgreSQL 17 dihentikan." -ForegroundColor Green
  exit 0
}

Write-Host "Pakai -Start / -Stop / -Status / -Init"