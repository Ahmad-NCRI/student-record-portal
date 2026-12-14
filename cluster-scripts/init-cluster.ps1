$ErrorActionPreference = "Stop"

function Resolve-Mongosh {
    $cmd = Get-Command "mongosh" -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $fallback = "$env:LOCALAPPDATA\Programs\mongosh\mongosh.exe"
    if (Test-Path $fallback) { return $fallback }
    throw "Could not find mongosh.exe. Ensure MongoDB Shell is installed and on PATH."
}

$mongosh = Resolve-Mongosh

function Invoke-MongoshEval {
    param([int]$Port, [string]$Script)
    $tmp = [System.IO.Path]::ChangeExtension([System.IO.Path]::GetTempFileName(), ".js")
    try {
        [System.IO.File]::WriteAllText($tmp, $Script, [System.Text.UTF8Encoding]::new($false))
        $out = & $mongosh --host localhost --port $Port --quiet --file $tmp 2>&1
        if ($LASTEXITCODE -ne 0) {
            throw "mongosh failed on port ${Port}:`n$($out -join "`n")"
        }
        return ($out -join "`n")
    } finally {
        Remove-Item $tmp -Force -ErrorAction SilentlyContinue
    }
}

Write-Host "1/4 Initializing cfgRS (localhost:27019, 27020, 27021)..." -ForegroundColor Cyan
$cfgInit = @'
try {
  const s = rs.status();
  print("cfgRS already initialized (myState=" + s.myState + ")");
} catch (e) {
  const res = rs.initiate({
    _id: "cfgRS",
    configsvr: true,
    members: [
      { _id: 0, host: "localhost:27019" },
      { _id: 1, host: "localhost:27020" },
      { _id: 2, host: "localhost:27021" }
    ]
  });
  printjson(res);
}
for (let i = 0; i < 40; i++) {
  const hello = db.hello();
  if (hello.isWritablePrimary) {
    print("cfgRS PRIMARY ready: " + hello.primary);
    break;
  }
  sleep(500);
}
'@
Write-Host (Invoke-MongoshEval -Port 27019 -Script $cfgInit)

Write-Host "`n2/4 Initializing shard1RS (localhost:27018) and shard2RS (localhost:27022)..." -ForegroundColor Cyan
$shard1Init = @'
try {
  const s = rs.status();
  print("shard1RS already initialized (myState=" + s.myState + ")");
} catch (e) {
  printjson(rs.initiate({ _id: "shard1RS", members: [{ _id: 0, host: "localhost:27018" }] }));
}
for (let i = 0; i < 30; i++) {
  if (db.hello().isWritablePrimary) { print("shard1RS PRIMARY ready"); break; }
  sleep(500);
}
'@
Write-Host (Invoke-MongoshEval -Port 27018 -Script $shard1Init)

$shard2Init = @'
try {
  const s = rs.status();
  print("shard2RS already initialized (myState=" + s.myState + ")");
} catch (e) {
  printjson(rs.initiate({ _id: "shard2RS", members: [{ _id: 0, host: "localhost:27022" }] }));
}
for (let i = 0; i < 30; i++) {
  if (db.hello().isWritablePrimary) { print("shard2RS PRIMARY ready"); break; }
  sleep(500);
}
'@
Write-Host (Invoke-MongoshEval -Port 27022 -Script $shard2Init)

Write-Host "`nWaiting for mongos router on localhost:27017..." -ForegroundColor Cyan
& (Join-Path $PSScriptRoot "start-cluster.ps1") -OnlyMongos

Write-Host "`n3/4 Registering shards and sharding UniversityDB.students via mongos (27017)..." -ForegroundColor Cyan
$mongosSetup = @'
const existing = db.adminCommand({ listShards: 1 }).shards.map(s => s._id);
if (!existing.includes("shard1RS")) {
  printjson(sh.addShard("shard1RS/localhost:27018"));
} else {
  print("shard1RS already added");
}
if (!existing.includes("shard2RS")) {
  printjson(sh.addShard("shard2RS/localhost:27022"));
} else {
  print("shard2RS already added");
}

printjson(sh.enableSharding("UniversityDB"));

const udb = db.getSiblingDB("UniversityDB");
udb.students.createIndex({ studentId: "hashed" });

const cfg = db.getSiblingDB("config");
const collDoc = cfg.collections.findOne({ _id: "UniversityDB.students" });
if (!collDoc) {
  printjson(sh.shardCollection("UniversityDB.students", { studentId: "hashed" }));
} else {
  print("UniversityDB.students already sharded");
}
'@
Write-Host (Invoke-MongoshEval -Port 27017 -Script $mongosSetup)

Write-Host "`n4/4 Seeding 1,000 sample students (if collection is empty)..." -ForegroundColor Cyan
$seedScript = @'
const udb = db.getSiblingDB("UniversityDB");
const currentCount = udb.students.countDocuments();
if (currentCount > 0) {
  print("Skipping seed: UniversityDB.students already has " + currentCount + " documents.");
} else {
  const batch = [];
  for (let i = 1; i <= 1000; i++) {
    batch.push({
      studentId: i,
      name: "Student " + i,
      department: i % 2 === 0 ? "CS" : "SE",
      semester: (i % 8) + 1,
      email: "student" + i + "@example.edu",
      cgpa: Number((2 + Math.random() * 2).toFixed(2))
    });
  }
  const res = udb.students.insertMany(batch);
  print("Inserted documents: " + Object.keys(res.insertedIds).length);
}
'@
Write-Host (Invoke-MongoshEval -Port 27017 -Script $seedScript)
Write-Host "`nCluster initialization & seeding complete!" -ForegroundColor Green
