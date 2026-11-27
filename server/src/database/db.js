/**
 * Database Connection Module
 * Provides a resilient MySQL connection pool using mysql2/promise with environment variables.
 * Designed to gracefully report connection status without terminating the process if MySQL is offline.
 */

const path = require('path');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

// Load environment variables across possible execution paths
dotenv.config({ path: path.resolve(__dirname, '../../../server/.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(process.cwd(), 'server/.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config();

function getDbConfig() {
  return {
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'design_forge',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  };
}

let pool = null;

function getPool() {
  if (!pool) {
    pool = mysql.createPool(getDbConfig());
  }
  return pool;
}

let isInitialized = false;

/**
 * Ensures MySQL database and tables exist if MySQL server is reachable.
 * Automatically executes schema and seed migrations idempotently.
 */
async function ensureDatabaseInitialized() {
  if (isInitialized) return;
  const config = getDbConfig();
  let rootConn = null;

  try {
    // Connect to MySQL server without database to create database if missing
    rootConn = await mysql.createConnection({
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password
    });

    await rootConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${config.database}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await rootConn.end();
    rootConn = null;

    // Connect to target database and check if tables exist
    const dbConn = await mysql.createConnection({
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password,
      database: config.database
    });

    const [tables] = await dbConn.query('SHOW TABLES');
    if (!tables || tables.length === 0) {
      const fs = require('fs');
      const schemaPath = path.resolve(__dirname, '../../database/schema.sql');
      const seedPath = path.resolve(__dirname, '../../database/seed.sql');

      if (fs.existsSync(schemaPath)) {
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');
        const cleanSchema = schemaSql
          .replace(/--.*$/gm, '')
          .replace(/USE [^;]+;/gi, '')
          .replace(/CREATE DATABASE [^;]+;/gi, '');
        const stmts = cleanSchema
          .split(';')
          .map((s) => s.trim())
          .filter((s) => s.length > 0);

        for (const s of stmts) {
          await dbConn.query(s);
        }
      }

      if (fs.existsSync(seedPath)) {
        const seedSql = fs.readFileSync(seedPath, 'utf8');
        const cleanSeed = seedSql.replace(/--.*$/gm, '').replace(/USE [^;]+;/gi, '');
        const seedStmts = cleanSeed
          .split(';')
          .map((s) => s.trim())
          .filter((s) => s.length > 0);

        for (const s of seedStmts) {
          await dbConn.query(s);
        }
      }
    } else {
      // Ensure draft_content column exists in attempts table
      try {
        await dbConn.query('ALTER TABLE attempts ADD COLUMN draft_content JSON NULL AFTER status');
      } catch (alterErr) {
        // Ignore duplicate column error
      }
    }

    await dbConn.end();
    isInitialized = true;
  } catch (err) {
    if (rootConn) {
      try {
        await rootConn.end();
      } catch (e) {}
    }
  }
}

/**
 * Tests connection to the configured MySQL database.
 * @returns {Promise<{ isConnected: boolean, message: string, error?: string }>}
 */
async function testDbConnection() {
  await ensureDatabaseInitialized();
  const config = getDbConfig();
  try {
    const currentPool = getPool();
    const [rows] = await currentPool.query('SELECT 1 + 1 AS result');
    return {
      isConnected: true,
      message: `Successfully connected to MySQL database "${config.database}" on ${config.host}:${config.port}.`
    };
  } catch (error) {
    return {
      isConnected: false,
      message: `MySQL database is currently unreachable on ${config.host}:${config.port}. Operating in resilient in-memory mode. (Note: Data in memory mode will not survive process restarts).`,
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
  ensureDatabaseInitialized,
  executeQuery,
  dbConfig: getDbConfig()
};
