const { MongoClient } = require("mongodb");

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017";
const DATABASE_NAME = process.env.DATABASE_NAME || "UniversityDB";
const COLLECTION_NAME = process.env.COLLECTION_NAME || "students";
const DEPARTMENTS_COLLECTION =
  process.env.DEPARTMENTS_COLLECTION || "departments";
const USERS_COLLECTION = process.env.USERS_COLLECTION || "users";

const client = new MongoClient(MONGODB_URI, {
  serverSelectionTimeoutMS: 2500,
  connectTimeoutMS: 2500,
  socketTimeoutMS: 5000,
});

let connectPromise = null;

/**
 * Connects the shared MongoClient singleton to mongos, retrying if a previous attempt failed.
 */
async function ensureConnected() {
  if (!connectPromise) {
    connectPromise = client.connect().catch((err) => {
      connectPromise = null;
      throw err;
    });
  }
  await connectPromise;
  return client.db(DATABASE_NAME);
}

/**
 * Returns the configured students collection via the mongos router.
 */
async function getStudentsCollection() {
  const db = await ensureConnected();
  return db.collection(COLLECTION_NAME);
}

/**
 * Returns the managed departments collection via the mongos router.
 */
async function getDepartmentsCollection() {
  const db = await ensureConnected();
  return db.collection(DEPARTMENTS_COLLECTION);
}

/**
 * Returns the portal users collection via the mongos router.
 */
async function getUsersCollection() {
  const db = await ensureConnected();
  return db.collection(USERS_COLLECTION);
}

/**
 * Verifies live connectivity to mongos using a lightweight ping command.
 */
async function checkDatabaseHealth() {
  try {
    const db = await ensureConnected();
    await db.command({ ping: 1 });
    return {
      connected: true,
      database: DATABASE_NAME,
      collection: COLLECTION_NAME,
    };
  } catch {
    return {
      connected: false,
      database: DATABASE_NAME,
      collection: COLLECTION_NAME,
    };
  }
}

/**
 * Gracefully closes the MongoClient connection pool on process shutdown.
 */
async function closeConnection() {
  connectPromise = null;
  await client.close();
}

module.exports = {
  ensureConnected,
  getStudentsCollection,
  getDepartmentsCollection,
  getUsersCollection,
  checkDatabaseHealth,
  closeConnection,
};
