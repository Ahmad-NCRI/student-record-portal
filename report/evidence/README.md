# Assignment 3 — Evidence & Screenshots Folder

This folder contains genuine verification screenshots and command outputs captured from the live system.

## Included Evidence Files

| File | Description |
| :--- | :--- |
| `01_portal_signin.png` | Student Record Portal Sign-In screen (`http://localhost:3000`) |
| `02_portal_directory.png` | Student Records directory showing `System Online`, `1,000` seeded records, and sortable table |
| `03_crud_create_student_1005.png` | Live **Create** test (`#1005 Zainab Tariq`, `CS`, Semester `4`, CGPA `3.65`) with green success banner |
| `04_crud_edit_student_1005.png` | Live **Update** test (`#1005` edited to `SE`, CGPA `3.92`) with green update banner |
| `05_crud_delete_student_1005.png` | Live **Delete** test (`#1005` removed after confirmation, directory restored to `1,000 students`) |
| `06_mongos_stopped_connection_lost.png` | **Recovery Test (Down):** `mongos` (`27017`) stopped — UI gracefully shows `Service Unavailable` & `Connection Lost` + `Retry` |
| `07_mongos_restarted_recovered.png` | **Recovery Test (Up):** `mongos` restarted — UI recovers to `System Online` and `1,000 students` |
| `08_cluster_and_storage_proof.txt` | Genuine PowerShell & `mongosh` outputs: listening ports (`3000`, `5000`, `27017–27022`), `C:\mongo-cluster` folders, exact WiredTiger `.wt` file URIs, `rs.status()`, `sh.status()`, and `db.students.getShardDistribution()` (`520` on `shard1RS`, `480` on `shard2RS`) |

## Screenshots to Capture Manually on Desktop (With MongoDB Compass & Explorer)

1. **`09_compass_universitydb.png`** — Open **MongoDB Compass**, connect to `mongodb://localhost:27017`, expand `UniversityDB` → `students`, and take a screenshot (`Win + Shift + S`) showing the 1,000 documents.
2. **`10_compass_shard_split.png`** *(Optional bonus)* — Connect to `mongodb://localhost:27018` (`520` docs) and `mongodb://localhost:27022` (`480` docs) to show the shard split visually.
3. **`11_local_storage_folder.png`** — Open **File Explorer** at `C:\mongo-cluster\` (`cfg1`, `cfg2`, `cfg3`, `shard1`, `shard2`, `logs`) and take a screenshot.
4. **`12_powershell_cluster_status.png`** — Run `.\cluster-scripts\verify-cluster.ps1` in PowerShell and screenshot `sh.status()` + `db.students.getShardDistribution()`.
