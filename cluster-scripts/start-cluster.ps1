param(
    [switch]$OnlyMongos,
    [switch]$SkipMongos
)

$ErrorActionPreference = "Stop"

function Resolve-MongoBinary {
    param([string]$Name)
    $cmd = Get-Command $Name -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $fallback = "C:\Program Files\MongoDB\Server\9.0\bin\$Name.exe"
    if (Test-Path $fallback) { return $fallback }
    throw "Could not find $Name.exe. Ensure MongoDB Server is installed and on PATH."
}

function Test-PortOpen {
    param([int]$Port)
    $conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    return ($null -ne $conn)
}

function Wait-ForPort {
    param([int]$Port, [string]$Label, [int]$TimeoutSeconds = 30)
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $deadline) {
        if (Test-PortOpen -Port $Port) {
            Write-Host "  [OK] $Label listening on localhost:$Port" -ForegroundColor Green
            return
        }
        Start-Sleep -Milliseconds 500
    }
    throw "Timed out waiting for $Label on port $Port. Check C:\mongo-cluster\logs\"
}

$mongod = Resolve-MongoBinary "mongod"
$mongos = Resolve-MongoBinary "mongos"

$dirs = @(
    "C:\mongo-cluster\cfg1",
    "C:\mongo-cluster\cfg2",
    "C:\mongo-cluster\cfg3",
    "C:\mongo-cluster\shard1",
    "C:\mongo-cluster\shard2",
    "C:\mongo-cluster\logs"
)
foreach ($d in $dirs) {
    if (-not (Test-Path $d)) {
        New-Item -ItemType Directory -Force -Path $d | Out-Null
    }
}

if (-not $OnlyMongos) {
    $nodes = @(
        @{ Name = "cfg1 (cfgRS)"; Port = 27019; Args = "--configsvr --replSet cfgRS --port 27019 --dbpath C:\mongo-cluster\cfg1 --bind_ip localhost --logpath C:\mongo-cluster\logs\cfg1.log" },
        @{ Name = "cfg2 (cfgRS)"; Port = 27020; Args = "--configsvr --replSet cfgRS --port 27020 --dbpath C:\mongo-cluster\cfg2 --bind_ip localhost --logpath C:\mongo-cluster\logs\cfg2.log" },
        @{ Name = "cfg3 (cfgRS)"; Port = 27021; Args = "--configsvr --replSet cfgRS --port 27021 --dbpath C:\mongo-cluster\cfg3 --bind_ip localhost --logpath C:\mongo-cluster\logs\cfg3.log" },
        @{ Name = "shard1 (shard1RS)"; Port = 27018; Args = "--shardsvr --replSet shard1RS --port 27018 --dbpath C:\mongo-cluster\shard1 --bind_ip localhost --logpath C:\mongo-cluster\logs\shard1.log" },
        @{ Name = "shard2 (shard2RS)"; Port = 27022; Args = "--shardsvr --replSet shard2RS --port 27022 --dbpath C:\mongo-cluster\shard2 --bind_ip localhost --logpath C:\mongo-cluster\logs\shard2.log" }
    )

    Write-Host "Starting MongoDB config servers and shard servers..." -ForegroundColor Cyan
    foreach ($node in $nodes) {
        if (Test-PortOpen -Port $node.Port) {
            Write-Host "  [SKIP] $($node.Name) already running on localhost:$($node.Port)" -ForegroundColor Yellow
        } else {
            Start-Process -FilePath $mongod -ArgumentList $node.Args -WindowStyle Minimized | Out-Null
            Wait-ForPort -Port $node.Port -Label $node.Name
        }
    }
}

if (-not $SkipMongos) {
    Write-Host "Starting mongos router..." -ForegroundColor Cyan
    if (Test-PortOpen -Port 27017) {
        Write-Host "  [SKIP] mongos already running on localhost:27017" -ForegroundColor Yellow
    } else {
        $mongosArgs = "--configdb cfgRS/localhost:27019,localhost:27020,localhost:27021 --port 27017 --bind_ip localhost --logpath C:\mongo-cluster\logs\mongos.log"
        Start-Process -FilePath $mongos -ArgumentList $mongosArgs -WindowStyle Minimized | Out-Null
        Wait-ForPort -Port 27017 -Label "mongos router"
    }
}

Write-Host "`nCluster processes are up!" -ForegroundColor Green
