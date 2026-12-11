// GET /api/health: checks the site can reach the database. Shows no secrets.
const { getPool } = require('../db');

module.exports = async function (context, req) {
  try {
    const pool = await getPool();
    const result = await pool.request().query('SELECT 1 AS ok');
    context.res = {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: { ok: true, database: result.recordset[0].ok === 1 }
    };
  } catch (err) {
    context.log.error('Database check failed: ' + err.message);
    context.res = {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
      body: { ok: false, error: 'Database not reachable' }
    };
  }
};
