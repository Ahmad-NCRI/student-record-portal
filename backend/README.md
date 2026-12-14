# University Students Backend API

Express.js REST API connected to the local MongoDB sharded cluster through the `mongos` router (`mongodb://localhost:27017`).

## Prerequisites

- Node.js 18+
- MongoDB sharded cluster running (`cfgRS`, `shard1RS`, `shard2RS`, and `mongos` on `localhost:27017`)
- `UniversityDB.students` sharded on `{ studentId: "hashed" }`

## Setup & Run

```powershell
cd backend
cp .env.example .env
npm install
npm start
```

The API runs on `http://localhost:5000` by default.

## Environment Variables (`.env`)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `5000` | HTTP server port |
| `MONGODB_URI` | `mongodb://localhost:27017` | Connection string pointing to `mongos` |
| `DATABASE_NAME` | `UniversityDB` | Target MongoDB database |
| `COLLECTION_NAME` | `students` | Target sharded collection |
| `CORS_ORIGIN` | `http://localhost:3000` | Allowed frontend origin |

> `.env` is excluded from Git via `.gitignore`.

## API Endpoints

- `GET /api/health` — Returns API status and live `mongos` connectivity.
- `GET /api/students?search=&department=&page=1&limit=15` — Paginated list with optional name search and department filter.
- `GET /api/students/:studentId` — Retrieve a single student (`404` if not found).
- `POST /api/students` — Create a student (`201`, rejects duplicate `studentId` with `409`, validation errors with `400`).
- `PUT /api/students/:studentId` — Update editable fields (`200`, `404` if not found, `400` on invalid input).
- `DELETE /api/students/:studentId` — Delete a student (`200` or `404`).
- `GET /api/departments` — List managed departments with enrolled student counts.
- `POST /api/departments` — Create a new department (`201`, rejects duplicates with `409`).
- `DELETE /api/departments/:code` — Delete an unused department (`200`, rejects if students exist with `409`).

### Sample Student Payload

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
