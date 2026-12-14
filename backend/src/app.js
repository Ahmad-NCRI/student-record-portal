const express = require("express");
const cors = require("cors");
const healthRoutes = require("./routes/healthRoutes");
const studentRoutes = require("./routes/studentRoutes");
const departmentRoutes = require("./routes/departmentRoutes");
const authRoutes = require("./routes/authRoutes");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

const app = express();

const corsOrigin = (process.env.CORS_ORIGIN || "http://localhost:3000").trim();
const allowedOrigins =
  corsOrigin === "*"
    ? "*"
    : corsOrigin
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
  })
);
app.use(express.json({ limit: "100kb" }));

app.get("/", (_req, res) => {
  res.status(200).json({
    service: "University Students API",
    status: "running",
    health: "/api/health",
  });
});

app.use("/api", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/departments", departmentRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
