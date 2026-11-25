# Watchdog for the release server (tools/serve.py --release on 8765, the one the iPad is served).
# Task Scheduler runs it every 5 minutes (register-release-watchdog.ps1):
#
#   1. GET /api/backups answers         -> healthy. Nothing to do.
#   2. No answer and nothing on 8765    -> start it (nothing to interrupt).
#   3. No answer but 8765 is held       -> wait; after 3 checks in a row (about 15 minutes) treat it
#      as hung: end what holds the port and start it again.
#
# It starts the server by opening the Startup shortcut "Lone Wolf release server", so the command
# lives in one place (docs/reference/offline.md, Releasing).
#
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools\windows\release-watchdog.ps1 [-DryRun]
#
# Log: %TEMP%\lone-wolf-release-watchdog.log. State between runs: %TEMP%\lone-wolf-release-watchdog.state.

param([switch]$DryRun)

$ErrorActionPreference = 'Stop'
$port       = 8765
$shortcut   = Join-Path ([Environment]::GetFolderPath('Startup')) 'Lone Wolf release server.lnk'
$log        = Join-Path $env:TEMP 'lone-wolf-release-watchdog.log'
$state      = Join-Path $env:TEMP 'lone-wolf-release-watchdog.state'
$HungChecks = 3

function Write-Log([string]$message) {
    $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $message"
    if ($DryRun) { Write-Output $line } else { Add-Content -Path $log -Value $line -Encoding utf8 }
}
function Read-State {
    try { return [int](Get-Content $state -Raw) } catch { return 0 }
}
function Save-State([int]$n) {
    if (-not $DryRun) { Set-Content -Path $state -Value $n -Encoding ascii }
}

# /api/backups is answered by the release server whether or not anything is released yet.
function Test-Server {
    try {
        $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 15 "http://127.0.0.1:$port/api/backups"
        return $r.StatusCode -eq 200
    } catch { return $false }
}

function Start-Release([string]$why) {
    Write-Log "START: $why"
    if ($DryRun) { Write-Output 'DryRun: would start'; return }
    if (-not (Test-Path $shortcut)) { Write-Log "ERROR: no shortcut at $shortcut"; return }
    Start-Process -FilePath $shortcut
    Save-State 0
}

$held = @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
$n = Read-State

if (Test-Server) {
    if ($n) { Write-Log 'OK: answering again' }
    Save-State 0
    exit 0
}

if (-not $held.Count) {
    Start-Release "nothing listening on $port"
    exit 0
}

$n++
if ($n -ge $HungChecks) {
    $owners = @($held.OwningProcess | Sort-Object -Unique)
    Write-Log "RESTART: no answer for $n checks; ending pid $($owners -join ', ') on $port"
    if (-not $DryRun) {
        foreach ($p in $owners) { & taskkill.exe /T /F /PID $p 2>&1 | Out-Null }
        Start-Sleep -Seconds 2
    }
    Start-Release 'after a hang'
    exit 0
}
Write-Log "WAIT: $port held but not answering, check $n/$HungChecks"
Save-State $n
