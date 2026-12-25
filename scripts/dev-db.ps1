<#
  dev-db.ps1 - helper PostgreSQL 17 lokal (biner tanpa admin, port 5433).

  Pemakaian:
    powershell -File scripts/dev-db.ps1 -Start    # jalankan server
    powershell -File scripts/dev-db.ps1 -Stop     # matikan server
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
$LOG    = Join-Path $PGHOME "server.log"

function Test-Running {
  $conn = Get-NetTCPConnection -LocalPort $PORT -State Listen -ErrorAction SilentlyContinue
  return [bool]$conn
}

if ($Init) {
  if (Test-Path (Join-Path $DATA "PG_VERSION")) {
    Write-Host "Data directory sudah ada: $DATA" -ForegroundColor Yellow
    exit 0
  }
  & (Join-Path $BIN "initdb.exe") -D $DATA -U postgres -A trust -E UTF8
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
  $pgCtl = Join-Path $BIN "pg_ctl.exe"
  Start-Process -FilePath $pgCtl `
    -ArgumentList @("-D", "`"$DATA`"", "-l", "`"$LOG`"", "-o", "`"-p $PORT`"", "-w", "start") `
    -WindowStyle Hidden -Wait
  if (Test-Running) { Write-Host "PostgreSQL 17 JALAN di port $PORT (log: $LOG)" -ForegroundColor Green }
  else { Write-Host "Gagal start - cek $LOG" -ForegroundColor Red; exit 1 }
  exit 0
}

if ($Stop) {
  & (Join-Path $BIN "pg_ctl.exe") -D $DATA -m fast -w stop
  Write-Host "PostgreSQL 17 dihentikan." -ForegroundColor Green
  exit 0
}

Write-Host "Pakai -Start / -Stop / -Status / -Init"