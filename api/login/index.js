const crypto = require('crypto');
const { getPool, sql } = require('../db');
const { hashPassword } = require('../passwords');

module.exports = async function (context, req) {
  const body = req.body || {};
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  try {
    const pool = await getPool();

    const found = await pool.request()
      .input('email', sql.NVarChar(254), email)
      .query('SELECT id, name, grade, age, password_hash, salt FROM students WHERE email = @email');

    const student = found.recordset[0];
    const hash = student ? hashPassword(password, student.salt) : '';
    const ok = student && crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(student.password_hash));

    if (!ok) {
      context.res = { status: 401, body: { ok: false, error: 'Email or password is wrong.' } };
      return;
    }

    const session = await pool.request()
      .input('student_id', sql.Int, student.id)
      .query(`INSERT INTO login_sessions (student_id, login_at)
              OUTPUT INSERTED.id
              VALUES (@student_id, SYSUTCDATETIME())`);

    context.res = {
      status: 200,
      body: {
        ok: true,
        sessionId: session.recordset[0].id,
        student: { id: student.id, name: student.name, email, grade: student.grade, age: student.age }
      }
    };
  } catch (err) {
    context.log.error('Login failed: ' + err.message);
    context.res = { status: 500, body: { ok: false, error: 'Could not log in right now.' } };
  }
};
