const { checkDatabaseHealth } = require("../config/db");

/**
 * Reports API uptime and live reachability of MongoDB through mongos.
 */
async function getHealth(req, res) {
  const dbHealth = await checkDatabaseHealth();
  res.status(200).json({
    status: dbHealth.connected ? "ok" : "degraded",
    api: "running",
    mongodb: {
      connected: dbHealth.connected,
      status: dbHealth.connected ? "connected" : "unreachable",
      database: dbHealth.database,
      collection: dbHealth.collection,
    },
    timestamp: new Date().toISOString(),
  });
}

module.exports = { getHealth };
