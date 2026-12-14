$ErrorActionPreference = "Stop"

function Resolve-Mongosh {
    $cmd = Get-Command "mongosh" -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $fallback = "$env:LOCALAPPDATA\Programs\mongosh\mongosh.exe"
    if (Test-Path $fallback) { return $fallback }
    throw "Could not find mongosh.exe."
}

$mongosh = Resolve-Mongosh

function Invoke-MongoshFile {
    param([int]$Port, [string]$Script)
    $tmp = [System.IO.Path]::ChangeExtension([System.IO.Path]::GetTempFileName(), ".js")
    try {
        [System.IO.File]::WriteAllText($tmp, $Script, [System.Text.UTF8Encoding]::new($false))
        & $mongosh --host localhost --port $Port --quiet --file $tmp
    } finally {
        Remove-Item $tmp -Force -ErrorAction SilentlyContinue
    }
}

Write-Host "================ cfgRS (localhost:27019) ================" -ForegroundColor Cyan
Invoke-MongoshFile -Port 27019 -Script "printjson(rs.status().members.map(m => ({ _id: m._id, name: m.name, stateStr: m.stateStr, health: m.health })));"

Write-Host "`n================ shard1RS (localhost:27018) ================" -ForegroundColor Cyan
Invoke-MongoshFile -Port 27018 -Script "printjson(rs.status().members.map(m => ({ _id: m._id, name: m.name, stateStr: m.stateStr, health: m.health })));"

Write-Host "`n================ shard2RS (localhost:27022) ================" -ForegroundColor Cyan
Invoke-MongoshFile -Port 27022 -Script "printjson(rs.status().members.map(m => ({ _id: m._id, name: m.name, stateStr: m.stateStr, health: m.health })));"

Write-Host "`n================ sh.status() via mongos (27017) ================" -ForegroundColor Cyan
& $mongosh --host localhost --port 27017 --quiet --eval "sh.status()"

Write-Host "`n================ UniversityDB.students Distribution ================" -ForegroundColor Cyan
& $mongosh --host localhost --port 27017 --quiet --eval "const udb = db.getSiblingDB('UniversityDB'); print('Total count: ' + udb.students.countDocuments()); udb.students.getShardDistribution()"
