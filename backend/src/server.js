require("dotenv").config();

const app = require("./app");
const { ensureConnected, closeConnection } = require("./config/db");

const PORT = Number(process.env.PORT) || 5000;

const server = app.listen(PORT, async () => {
  console.log(`University Students API listening on http://localhost:${PORT}`);
  try {
    await ensureConnected();
    console.log("Connected to MongoDB sharded cluster via mongos.");
  } catch (err) {
    console.warn(
      "Warning: Initial connection to mongos failed; API will retry on incoming requests.",
      err.message
    );
  }
});

async function shutdown() {
  console.log("\nShutting down API server...");
  server.close(async () => {
    try {
      await closeConnection();
    } catch {
      // Ignore close errors during shutdown
    }
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
