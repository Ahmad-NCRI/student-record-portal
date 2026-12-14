# Student Record Portal (Frontend)

Next.js + Tailwind CSS frontend for managing enrolled student profiles through the REST API.

## Prerequisites

- Node.js 18+
- Backend API running on `http://localhost:5000`

## Setup & Run

```powershell
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Features

- Live system availability indicator (`GET /api/health`)
- Paginated student directory (`GET /api/students`)
- Search by student name and filter by department
- Direct lookup and profile view by Student ID (`GET /api/students/:studentId`)
- Add student modal (`POST /api/students`) with auto-decimal CGPA formatting, validation, and duplicate ID detection
- Manage Departments sidebar drawer (`GET/POST/DELETE /api/departments`) synced with all department dropdowns
- Sortable directory columns (`Student ID`, `Name`, `Department`, `Semester`, `CGPA`) and configurable page size (`10 / 25 / 50`)
- Pre-filled edit student modal (`PUT /api/students/:studentId`)
- Delete confirmation dialog (`DELETE /api/students/:studentId`)
- Graceful disconnection banner and retry recovery
