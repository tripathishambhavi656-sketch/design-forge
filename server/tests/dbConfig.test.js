const { describe, it, afterEach, after } = require('node:test');
const assert = require('node:assert/strict');
const { getDbConfig, testDbConnection, closePool, getPool } = require('../src/database/db');

describe('Database Configuration & SSL Compatibility', () => {
  const originalEnv = { ...process.env };

  afterEach(async () => {
    // Restore environment
    process.env = { ...originalEnv };
    await closePool();
  });

  after(async () => {
    process.env = { ...originalEnv };
    await closePool();
  });

  it('should omit ssl options when DB_SSL is unset or false for local MySQL compatibility', () => {
    delete process.env.DB_SSL;
    const configUnset = getDbConfig();
    assert.equal(configUnset.ssl, undefined, 'SSL must be undefined when DB_SSL is unset');

    process.env.DB_SSL = 'false';
    const configFalse = getDbConfig();
    assert.equal(configFalse.ssl, undefined, 'SSL must be undefined when DB_SSL is false');
  });

  it('should configure TLS options when DB_SSL is true for TiDB Cloud Starter', () => {
    process.env.DB_SSL = 'true';
    const configTrue = getDbConfig();
    assert.ok(configTrue.ssl, 'SSL configuration must be present when DB_SSL=true');
    assert.equal(configTrue.ssl.minVersion, 'TLSv1.2');
    assert.equal(configTrue.ssl.rejectUnauthorized, true);
  });

  it('should support DB_SSL=1 and case-insensitive DB_SSL values', () => {
    process.env.DB_SSL = '1';
    const configOne = getDbConfig();
    assert.ok(configOne.ssl, 'SSL configuration must be enabled when DB_SSL=1');

    process.env.DB_SSL = 'TRUE';
    const configUpper = getDbConfig();
    assert.ok(configUpper.ssl, 'SSL configuration must be enabled when DB_SSL=TRUE');
  });

  it('should preserve standard DB_* connection parameters from environment', () => {
    process.env.DB_HOST = 'gateway01.us-east-1.prod.aws.tidbcloud.com';
    process.env.DB_PORT = '4000';
    process.env.DB_USER = 'prefix.root';
    process.env.DB_PASSWORD = 'super_secret_password';
    process.env.DB_NAME = 'design_forge';
    process.env.DB_SSL = 'true';

    const config = getDbConfig();
    assert.equal(config.host, 'gateway01.us-east-1.prod.aws.tidbcloud.com');
    assert.equal(config.port, 4000);
    assert.equal(config.user, 'prefix.root');
    assert.equal(config.password, 'super_secret_password');
    assert.equal(config.database, 'design_forge');
    assert.ok(config.ssl);
  });

  it('should successfully connect to local MySQL when DB_SSL is unset/false or fallback gracefully', async () => {
    delete process.env.DB_SSL;
    const dbStatus = await testDbConnection();
    if (dbStatus.isConnected) {
      assert.match(dbStatus.message, /Successfully connected to MySQL database/);
      assert.doesNotMatch(dbStatus.message, /TLS\/SSL/);
    } else {
      assert.match(dbStatus.message, /Operating in resilient in-memory mode/);
    }
  });

  it('should not expose password in testDbConnection messages', async () => {
    delete process.env.DB_SSL;
    const dbStatus = await testDbConnection();
    if (process.env.DB_PASSWORD) {
      assert.doesNotMatch(dbStatus.message, new RegExp(process.env.DB_PASSWORD));
    }
  });
});
