// Shared database connection. Values come from the Static Web App settings, never from this file.
const sql = require('mssql');

let pool = null;

function config() {
  return {
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    options: { encrypt: true, trustServerCertificate: false },
    pool: { max: 5, min: 0, idleTimeoutMillis: 30000 }
  };
}

async function getPool() {
  if (!pool) {
    pool = await sql.connect(config());
  }
  return pool;
}

module.exports = { sql, getPool };
