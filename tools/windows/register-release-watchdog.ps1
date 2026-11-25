# Register (or replace) the Task Scheduler job that runs release-watchdog.ps1 every 5 minutes and
# 2 minutes after you sign in. Safe to re-run.
#
#   powershell -ExecutionPolicy Bypass -File tools\windows\register-release-watchdog.ps1
#
# Runs as you, only while you are signed in (as the Startup shortcut does).
# Remove it: Unregister-ScheduledTask -TaskName "Lone Wolf release watchdog" -Confirm:$false

$ErrorActionPreference = 'Stop'
$repo   = (Resolve-Path "$PSScriptRoot\..\..").Path
$script = Join-Path $PSScriptRoot 'release-watchdog.ps1'

# conhost --headless keeps a PowerShell window from flashing every 5 minutes.
$action = New-ScheduledTaskAction -Execute 'conhost.exe' `
    -Argument "--headless powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$script`"" `
    -WorkingDirectory $repo
$every = New-ScheduledTaskTrigger -Once -At (Get-Date).Date `
    -RepetitionInterval (New-TimeSpan -Minutes 5)
$logon = New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"
$logon.Delay = 'PT2M'
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -DontStopIfGoingOnBatteries `
    -AllowStartIfOnBatteries -MultipleInstances IgnoreNew `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 2)

Register-ScheduledTask -TaskName 'Lone Wolf release watchdog' -Action $action -Trigger @($every, $logon) `
    -Settings $settings -Description 'Restarts the Lone Wolf release server (8765) when it stops answering' -Force | Out-Null
Write-Output "Registered 'Lone Wolf release watchdog' (log: $env:TEMP\lone-wolf-release-watchdog.log)"
