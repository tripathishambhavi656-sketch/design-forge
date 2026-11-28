/**
 * Database Connection Module
 * Provides a resilient MySQL connection pool using mysql2/promise with environment variables.
 * Designed to gracefully report connection status without terminating the process if MySQL is offline.
 * Supports secure TLS connections for TiDB Cloud Starter (DB_SSL=true) while preserving local MySQL compatibility.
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
  const isSsl = String(process.env.DB_SSL || '').trim().toLowerCase() === 'true' || process.env.DB_SSL === '1';

  const config = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'design_forge',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  };

  if (isSsl) {
    config.ssl = {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: true
    };
  }

  return config;
}

let pool = null;

function getPool() {
  if (!pool) {
    pool = mysql.createPool(getDbConfig());
  }
  return pool;
}

async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

let isInitialized = false;

/**
 * Ensures MySQL database and tables exist if MySQL server is reachable.
 * Automatically executes schema and seed migrations idempotently.
 * Gracefully handles permission boundaries on cloud database providers like TiDB Cloud.
 */
async function ensureDatabaseInitialized(force = false) {
  if (isInitialized && !force) return;
  const config = getDbConfig();
  let rootConn = null;

  try {
    // 1. Attempt to create database if user has sufficient privileges
    try {
      const serverConnConfig = {
        host: config.host,
        port: config.port,
        user: config.user,
        password: config.password,
        ...(config.ssl ? { ssl: config.ssl } : {})
      };
      rootConn = await mysql.createConnection(serverConnConfig);
      await rootConn.query(
        `CREATE DATABASE IF NOT EXISTS \`${config.database}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
    } catch (createDbErr) {
      // If user lacks permission to create database or host enforces direct database connections,
      // silently proceed to connect directly to config.database
    } finally {
      if (rootConn) {
        try {
          await rootConn.end();
        } catch (e) {}
        rootConn = null;
      }
    }

    // 2. Connect directly to target database and check if tables exist
    const dbConn = await mysql.createConnection({
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password,
      database: config.database,
      ...(config.ssl ? { ssl: config.ssl } : {})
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
      // Ensure users table exists
      try {
        await dbConn.query(`
          CREATE TABLE IF NOT EXISTS users (
            id VARCHAR(64) PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            email VARCHAR(191) NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_user_email (email)
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
      } catch (userTableErr) {
        // Ignore if already exists
      }

      // Ensure draft_content column exists in attempts table idempotently
      try {
        const [col] = await dbConn.query(`
          SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
          WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'attempts' AND COLUMN_NAME = 'draft_content'
        `, [config.database]);
        if (!col || col.length === 0) {
          await dbConn.query('ALTER TABLE attempts ADD COLUMN draft_content JSON NULL AFTER status');
        }
      } catch (alterErr) {
        // Ignore duplicate column error if information_schema was not accessible
      }

      // Ensure user_id column exists in attempts table idempotently
      try {
        const [col] = await dbConn.query(`
          SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
          WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'attempts' AND COLUMN_NAME = 'user_id'
        `, [config.database]);
        if (!col || col.length === 0) {
          await dbConn.query('ALTER TABLE attempts ADD COLUMN user_id VARCHAR(64) NULL AFTER learner_id');
        }
      } catch (userColErr) {
        // Ignore duplicate column error if information_schema was not accessible
      }

      // Ensure idx_attempts_user_id index exists on attempts table idempotently
      try {
        const [idx] = await dbConn.query(`
          SELECT INDEX_NAME FROM INFORMATION_SCHEMA.STATISTICS
          WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'attempts' AND INDEX_NAME = 'idx_attempts_user_id'
        `, [config.database]);
        if (!idx || idx.length === 0) {
          await dbConn.query('CREATE INDEX idx_attempts_user_id ON attempts(user_id)');
        }
      } catch (userIndexErr) {
        // Ignore duplicate index error if information_schema was not accessible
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
      message: `Successfully connected to MySQL database "${config.database}" on ${config.host}:${config.port}${config.ssl ? ' (TLS/SSL)' : ''}.`
    };
  } catch (error) {
    const sanitizedError = (error.message || '').replace(new RegExp(config.password || '___none___', 'g'), '***');
    return {
      isConnected: false,
      message: `MySQL database is currently unreachable on ${config.host}:${config.port}${config.ssl ? ' (TLS/SSL)' : ''}. Operating in resilient in-memory mode. (Note: Data in memory mode will not survive process restarts).`,
      error: sanitizedError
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
  closePool,
  testDbConnection,
  ensureDatabaseInitialized,
  executeQuery,
  getDbConfig,
  get dbConfig() {
    return getDbConfig();
  }
};
