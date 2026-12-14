# Assignment 3 — Report, Live Demo & Viva Preparation Guide

Use this guide for your **Word/PDF report**, **Live Demo**, and **Viva** with your instructor.

---

## 1. Submission Checklist (What You Must Submit)

1. **Word / PDF Report** containing:
   - Architecture diagram & port table (Section 2 below)
   - Setup steps & explanation of each component
   - **Cluster Screenshots** (run `.\cluster-scripts\verify-cluster.ps1`):
     - `cfgRS` status (showing 1 `PRIMARY` + 2 `SECONDARY`)
     - `shard1RS` status (`PRIMARY`)
     - `shard2RS` status (`PRIMARY`)
     - `sh.status()` through `mongos` (`localhost:27017`)
     - `db.students.getShardDistribution()` (`520` docs on `shard1RS`, `480` docs on `shard2RS`, `1,000` total)
   - **API Endpoint List** with sample Request & Response JSON (Section 3 below)
   - **CRUD Screenshots** from `http://localhost:3000`:
     - **Create:** Add Student modal + green success banner
     - **Read:** Student directory table + Student Profile view (`Find ID` / Eye button)
     - **Update:** Edit Student modal + updated profile
     - **Delete:** Delete confirmation dialog + updated count
   - **Completed Test Table** (9 test cases in Section 4 below, with Expected, Actual, and Pass/Fail)
2. **Source Code + READMEs** (already created):
   - `backend/` + `backend/README.md` (`.env` excluded via `.gitignore`)
   - `frontend/` + `frontend/README.md` (`.env.local` excluded via `.gitignore`)
3. **Live Demo + Viva**

---

## 2. Architecture & Port Table

| Component | Role | Replica Set Name | Port | Data Folder |
| :--- | :--- | :--- | :--- | :--- |
| **Config Server 1** | Stores cluster metadata & chunk routing map | `cfgRS` | `27019` | `C:\mongo-cluster\cfg1` |
| **Config Server 2** | Config replica set member (metadata consensus) | `cfgRS` | `27020` | `C:\mongo-cluster\cfg2` |
| **Config Server 3** | Config replica set member (metadata consensus) | `cfgRS` | `27021` | `C:\mongo-cluster\cfg3` |
| **Shard 1 Server** | Stores ~52% of `UniversityDB.students` (520 docs) | `shard1RS` | `27018` | `C:\mongo-cluster\shard1` |
| **Shard 2 Server** | Stores ~48% of `UniversityDB.students` (480 docs) | `shard2RS` | `27022` | `C:\mongo-cluster\shard2` |
| **`mongos` Router** | Single entry point for backend & `mongosh` queries | *(stateless)* | `27017` | *(none)* |
| **Express API** | REST backend connected to `mongodb://localhost:27017` | — | `5000` | `backend/` |
| **Next.js UI** | Student Record Portal consuming the REST API | — | `3000` | `frontend/` |

**Database & Sharding Configuration:**
- **Database:** `UniversityDB`
- **Collection:** `students` (sharded), `departments` (managed departments)
- **Shard Key:** `{ studentId: "hashed" }`

---

## 3. API Endpoint List & Sample Request / Response JSON

### `GET /api/health`
**Response (`200 OK`):**
```json
{
  "status": "ok",
  "api": "running",
  "mongodb": {
    "connected": true,
    "status": "connected",
    "database": "UniversityDB",
    "collection": "students"
  },
  "timestamp": "2026-12-04T15:36:57.805Z"
}
```

### `GET /api/students?search=Student&department=CS&page=1&limit=10`
**Response (`200 OK`):**
```json
{
  "students": [
    {
      "studentId": 2,
      "name": "Student 2",
      "department": "CS",
      "semester": 3,
      "email": "student2@example.edu",
      "cgpa": 3.99
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 500,
    "totalPages": 50
  },
  "departments": ["CS", "SE"]
}
```

### `GET /api/students/:studentId`
**Response (`200 OK`):**
```json
{
  "student": {
    "studentId": 1001,
    "name": "Ali Khan",
    "department": "CS",
    "semester": 5,
    "email": "ali@example.edu",
    "cgpa": 3.45
  }
}
```
**Not Found (`404 Not Found`):**
```json
{
  "error": "Student with studentId 999999 was not found."
}
```

### `POST /api/students`
**Request Body:**
```json
{
  "studentId": 1001,
  "name": "Ali Khan",
  "department": "CS",
  "semester": 5,
  "email": "ali@example.edu",
  "cgpa": 3.45
}
```
**Created (`201 Created`):**
```json
{
  "message": "Student created successfully.",
  "student": {
    "studentId": 1001,
    "name": "Ali Khan",
    "department": "CS",
    "semester": 5,
    "email": "ali@example.edu",
    "cgpa": 3.45
  }
}
```
**Duplicate ID (`409 Conflict`):**
```json
{
  "error": "A student with studentId 1001 already exists."
}
```
**Validation Error (`400 Bad Request`):**
```json
{
  "error": "semester must be an integer between 1 and 8.",
  "details": [
    {
      "field": "semester",
      "message": "semester must be an integer between 1 and 8."
    }
  ]
}
```

### `PUT /api/students/:studentId`
**Request Body:**
```json
{
  "name": "Ali Khan",
  "department": "SE",
  "semester": 5,
  "email": "ali@example.edu",
  "cgpa": 3.85
}
```
**Updated (`200 OK`):**
```json
{
  "message": "Student updated successfully.",
  "student": {
    "studentId": 1001,
    "name": "Ali Khan",
    "department": "SE",
    "semester": 5,
    "email": "ali@example.edu",
    "cgpa": 3.85
  }
}
```

### `DELETE /api/students/:studentId`
**Response (`200 OK`):**
```json
{
  "message": "Student 1001 deleted successfully.",
  "studentId": 1001
}
```

*(Extra feature implemented: `GET /api/departments`, `POST /api/departments`, `DELETE /api/departments/:code` for managing department dropdown options.)*

---

## 4. Required Test Table (Part D1)

| # | Test Case | Expected Result | Actual Result | Status |
| :- | :--- | :--- | :--- | :--- |
| 1 | Create valid student (`#1001`, Ali Khan) | Returns `201`, shows success banner, appears in table & DB | Saved in `UniversityDB.students`, total updated to `1,001` | Pass |
| 2 | Create duplicate `studentId` (`#1001`) | Rejected with `409 Conflict` & error message | Modal displayed `"Duplicate Student ID"` error (`409`) | Pass |
| 3 | Search by name & filter by department | Returns matching students only | Filtered rows accurately and updated pagination | Pass |
| 4 | Retrieve student by `studentId` (`1001`) | Returns `200` and displays student profile | Profile view opened showing `#1001` details | Pass |
| 5 | Update department (`SE`) & CGPA (`3.85`) | Returns `200`, updated values persist on refresh | Updated to `Software Engineering (SE)` and `3.85` | Pass |
| 6 | Submit invalid semester (`9`) & CGPA (`4.5`) | Rejected with `400`, validation messages shown | Validation blocked submission and highlighted both fields | Pass |
| 7 | Delete student after confirmation | Confirmation dialog appears, `DELETE` returns `200`, row removed | Dialog confirmed, `#1001` removed, total returned to `1,000` | Pass |
| 8 | Request non-existent student (`999999`) | Returns `404` and clear error message | Displayed `"Student with studentId 999999 was not found."` | Pass |
| 9 | Stop `mongos` temporarily, then restart | Graceful error handling while down; app recovers after restart | API returned `500` safe error & `/api/health` showed `degraded`; restored to `ok` (`1,000`) on restart | Pass |

---

## 5. Viva Questions & Simple, Clear Answers

### Core Assignment Questions (Part D2 — Very Likely to Be Asked!)

**Q1. Why does your backend connect to `mongos` (`27017`) instead of connecting directly to `shard1RS` (`27018`) or `shard2RS` (`27022`)?**
> **Answer:** Each shard only holds *part* of the data (around 50% here) and does not know what data lives on other shards. `mongos` is the query router — it reads the routing metadata from the Config Servers (`cfgRS`), forwards queries to the right shard(s) (or merges results from both shards), and gives the backend a single, unified view of the whole database.

**Q2. What is the role of the Config Server Replica Set (`cfgRS`)?**
> **Answer:** `cfgRS` stores the cluster's metadata — which databases/collections are sharded, the shard key, the list of shards, and which chunk ranges live on which shard. It is a **3-member replica set** (`1 PRIMARY + 2 SECONDARY`) so that if one config server goes down, the remaining two still form a majority to keep cluster metadata safe and readable. (Note: `cfgRS` does *not* store student records!)

**Q3. Why do one-member shard replica sets (`shard1RS`, `shard2RS`) NOT provide high availability?**
> **Answer:** High availability requires automatic failover to a secondary copy if the primary server crashes. Because each shard here has only **1 member** (`_id: 0`), there is no secondary replica to take over if that single `mongod` process stops — any data owned by that shard becomes unreachable until it restarts.

---

### Common Follow-Up Viva Questions

**Q4. What is Sharding in MongoDB, and why do we use it?**
> **Answer:** Sharding is **horizontal scaling** — splitting a large collection across multiple independent servers (shards) so no single machine has to hold all the data or handle all read/write traffic alone.

**Q5. Why did we use a *hashed* shard key (`{ studentId: "hashed" }`) instead of a *ranged* shard key (`{ studentId: 1 }`)?**
> **Answer:** Our `studentId` values increase sequentially (`1, 2, 3, ..., 1000`). With a ranged shard key, sequential inserts all land in the last range on one shard (creating a write "hotspot"). A **hashed** shard key computes a hash of `studentId` first, spreading sequential IDs evenly across `shard1RS` (520 docs) and `shard2RS` (480 docs).

**Q6. What is the difference between `mongod`, `mongos`, and `mongosh`?**
> **Answer:**
> - `mongod`: The database server daemon (we run 5 of them: 3 config servers + 2 shard servers).
> - `mongos`: The stateless sharding router on port `27017` that routes app traffic to shards.
> - `mongosh`: The command-line admin shell used by developers/DBAs to configure shards and run queries.

**Q7. Why couldn't we add `{ unique: true }` directly on `{ studentId: "hashed" }`?**
> **Answer:** MongoDB does not support unique constraints directly on hashed indexes. Because of that, our Express backend explicitly checks whether `studentId` already exists before inserting and returns **`409 Conflict`** if a duplicate is submitted.

**Q8. What happens when you stop `mongos` (Test Case 9), and why doesn't your backend crash?**
> **Answer:** When `mongos` stops, the backend cannot reach port `27017`. Instead of crashing or leaking raw database stack traces, our Express error middleware catches the `Mongo` connection error and returns a clean `500` JSON message, `/api/health` reports `mongodb.connected: false` (`degraded`), and the Next.js UI shows **Service Unavailable** + **Connection Lost** with a **Retry** button. Once `mongos` restarts, the driver reconnects automatically without restarting the backend.

**Q9. Explain the HTTP status codes used in your API.**
> **Answer:**
> - `200 OK`: Successful `GET`, `PUT`, or `DELETE`
> - `201 Created`: New student or department created (`POST`)
> - `400 Bad Request`: Invalid input (e.g., semester `9`, CGPA `4.5`, bad email, malformed JSON)
> - `404 Not Found`: Student ID does not exist
> - `409 Conflict`: Duplicate `studentId` (or deleting a department that still has enrolled students)
> - `500 Internal Server Error`: Database unreachable or unexpected server error (sanitized)

**Q10. Why are `.env` and `.env.local` excluded from Git?**
> **Answer:** Environment files hold environment-specific configuration and secrets (such as database URIs or credentials). Putting `.env` in `.gitignore` and sharing `.env.example` prevents leaking sensitive configuration into version control.

---

## 6. How to Start Everything Fresh for Your Live Demo

If you restart your laptop before presenting to your Sir, run these 3 steps:

1. **Start the 6 MongoDB cluster processes** (from the root folder):
   ```powershell
   .\cluster-scripts\start-cluster.ps1
   ```
   *(Your 1,000+ records are already saved in `C:\mongo-cluster\` — do NOT run `rs.initiate()` again.)*
2. **Start Backend** (Terminal 2):
   ```powershell
   cd backend
   npm start
   ```
3. **Start Frontend** (Terminal 3):
   ```powershell
   cd frontend
   npm run start
   ```
   *(Or `npm run dev`)*

Then open **`http://localhost:3000`** (and **MongoDB Compass** connected to `mongodb://localhost:27017` if your Sir wants to inspect the raw documents visually!).
