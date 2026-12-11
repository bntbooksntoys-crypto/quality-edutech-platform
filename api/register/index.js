const { getPool, sql } = require('../db');
const { newSalt, hashPassword } = require('../passwords');

module.exports = async function (context, req) {
  const body = req.body || {};
  const email = String(body.email || '').trim().toLowerCase();
  const name = String(body.name || '').trim();
  const password = String(body.password || '');
  const grade = body.grade ? String(body.grade) : null;
  const age = body.age ? Number(body.age) : null;

  if (!email.includes('@') || !name || password.length < 6) {
    context.res = { status: 400, body: { ok: false, error: 'Check email, name and a password of at least 6 characters.' } };
    return;
  }

  try {
    const pool = await getPool();

    const exists = await pool.request()
      .input('email', sql.NVarChar(254), email)
      .query('SELECT id FROM students WHERE email = @email');
    if (exists.recordset.length > 0) {
      context.res = { status: 409, body: { ok: false, error: 'An account with this email already exists.' } };
      return;
    }

    const salt = newSalt();
    const hash = hashPassword(password, salt);

    const result = await pool.request()
      .input('email', sql.NVarChar(254), email)
      .input('name', sql.NVarChar(100), name)
      .input('grade', sql.NVarChar(10), grade)
      .input('age', sql.Int, age)
      .input('password_hash', sql.NVarChar(128), hash)
      .input('salt', sql.NVarChar(64), salt)
      .query(`INSERT INTO students (email, name, grade, age, password_hash, salt)
              OUTPUT INSERTED.id
              VALUES (@email, @name, @grade, @age, @password_hash, @salt)`);

    context.res = {
      status: 201,
      body: { ok: true, id: result.recordset[0].id, email, name, grade, age }
    };
  } catch (err) {
    context.log.error('Register failed: ' + err.message);
    context.res = { status: 500, body: { ok: false, error: 'Could not save the account.' } };
  }
};
