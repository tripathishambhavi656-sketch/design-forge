/**
 * Database Connection Module
 * Provides a resilient MySQL connection pool using mysql2/promise with environment variables.
 * Designed to gracefully report connection status without terminating the process if MySQL is offline.
 */

const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'design_forge',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

let pool = null;

function getPool() {
  if (!pool) {
    pool = mysql.createPool(dbConfig);
  }
  return pool;
}

/**
 * Tests connection to the configured MySQL database.
 * @returns {Promise<{ isConnected: boolean, message: string, error?: string }>}
 */
async function testDbConnection() {
  try {
    const currentPool = getPool();
    const [rows] = await currentPool.query('SELECT 1 + 1 AS result');
    return {
      isConnected: true,
      message: `Successfully connected to MySQL database "${dbConfig.database}" on ${dbConfig.host}:${dbConfig.port}.`
    };
  } catch (error) {
    return {
      isConnected: false,
      message: `MySQL database is currently unreachable on ${dbConfig.host}:${dbConfig.port}.`,
      error: error.message
    };
  }
}

/**
 * Helper to execute a query safely.
 * @param {string} sql
 * @param {any[]} [params]
 */
async function executeQuery(sql, params = []) {
  const currentPool = getPool();
  return currentPool.execute(sql, params);
}

module.exports = {
  getPool,
  testDbConnection,
  executeQuery,
  dbConfig
};
