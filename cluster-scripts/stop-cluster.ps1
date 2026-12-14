param(
    [switch]$OnlyMongos
)

Write-Host "Stopping MongoDB cluster processes..." -ForegroundColor Cyan

$mongosProcs = Get-Process -Name "mongos" -ErrorAction SilentlyContinue
if ($mongosProcs) {
    $mongosProcs | Stop-Process -Force
    Write-Host "  [STOPPED] mongos (port 27017)" -ForegroundColor Yellow
} else {
    Write-Host "  [NONE] mongos is not running" -ForegroundColor DarkGray
}

if (-not $OnlyMongos) {
    $mongodProcs = Get-CimInstance Win32_Process -Filter "Name='mongod.exe'" -ErrorAction SilentlyContinue |
        Where-Object { $_.CommandLine -like "*C:\mongo-cluster*" }
    if ($mongodProcs) {
        foreach ($p in $mongodProcs) {
            Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
            Write-Host "  [STOPPED] mongod PID $($p.ProcessId)" -ForegroundColor Yellow
        }
    } else {
        Write-Host "  [NONE] No cluster mongod processes running" -ForegroundColor DarkGray
    }
}

Write-Host "Done." -ForegroundColor Green
