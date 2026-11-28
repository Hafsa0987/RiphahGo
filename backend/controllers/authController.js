// =============================================================
// RiphahGo - Auth Controller (register, login, Google, reset)
// =============================================================
const crypto = require('crypto');
const pool = require('../config/database');
const { hashPassword, verifyPassword, signToken } = require('../utils/auth');
const { ApiError, asyncHandler, required, isEmail, now, ok } = require('../utils/helpers');

const USER_SELECT = `SELECT u.id, u.full_name, u.student_id, u.email, u.role, u.program_id, u.semester, u.phone,
  u.avatar_url, u.notif_class, u.notif_events, u.notif_lostfound, u.language, u.dark_mode,
  p.code AS program_code, p.short_code AS program_short, p.name AS program_name
  FROM users u LEFT JOIN programs p ON p.id = u.program_id`;

async function getUser(id) {
  const [rows] = await pool.query(`${USER_SELECT} WHERE u.id = ?`, [id]);
  return rows[0] || null;
}

const session = (user, extra = {}) => ({ token: signToken({ id: user.id, role: user.role }), user, ...extra });

const register = asyncHandler(async (req, res) => {
  const b = req.body || {};
  required(b, ['full_name', 'email', 'password']);
  const email = String(b.email).trim().toLowerCase();
  if (!isEmail(email)) throw new ApiError(400, 'Please enter a valid email address');
  if (String(b.password).length < 6) throw new ApiError(400, 'Password must be at least 6 characters');
  const role = b.role === 'faculty' ? 'faculty' : 'student';
  let programId = null, semester = null;
  if (role === 'student') {
    required(b, ['program_id', 'semester']);
    programId = parseInt(b.program_id, 10);
    semester = parseInt(b.semester, 10);
    if (!(semester >= 1 && semester <= 8)) throw new ApiError(400, 'Semester must be between 1 and 8');
    const [p] = await pool.query('SELECT id FROM programs WHERE id = ?', [programId]);
    if (!p.length) throw new ApiError(400, 'Unknown program');
  }
  const studentId = b.student_id ? String(b.student_id).trim() : null;
  const [dupe] = await pool.query('SELECT id FROM users WHERE email = ? OR (? IS NOT NULL AND student_id = ?)', [email, studentId, studentId]);
  if (dupe.length) throw new ApiError(409, 'An account with this email or ID already exists');

  const [r] = await pool.query(
    `INSERT INTO users (full_name, student_id, email, password_hash, role, program_id, semester, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [String(b.full_name).trim(), studentId, email, hashPassword(String(b.password)), role, programId, semester, now()]
  );
  res.status(201).json({ success: true, data: session(await getUser(r.insertId)) });
});

const login = asyncHandler(async (req, res) => {
  const b = req.body || {};
  required(b, ['identifier', 'password']);
  const id = String(b.identifier).trim();
  const [rows] = await pool.query(
    'SELECT id, password_hash FROM users WHERE email = ? OR student_id = ?', [id.toLowerCase(), id]
  );
  const row = rows[0];
  if (!row || !verifyPassword(String(b.password), row.password_hash)) throw new ApiError(401, 'Incorrect email/ID or password');
  ok(res, session(await getUser(row.id)));
});

/** Google sign-in: verifies the id_token with Google, creates the user on first use. */
const googleLogin = asyncHandler(async (req, res) => {
  const clientId = process.env.GOOGLE_WEB_CLIENT_ID;
  if (!clientId) throw new ApiError(501, 'Google sign-in is not configured on the server (GOOGLE_WEB_CLIENT_ID).');
  required(req.body || {}, ['id_token']);
  const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(req.body.id_token)}`);
  const info = await r.json();
  if (!r.ok || info.aud !== clientId || String(info.email_verified) !== 'true') throw new ApiError(401, 'Google sign-in failed');
  const email = String(info.email).toLowerCase();
  const [rows] = await pool.query('SELECT id FROM users WHERE google_id = ? OR email = ?', [info.sub, email]);
  let userId;
  if (rows.length) {
    userId = rows[0].id;
    await pool.query('UPDATE users SET google_id = ? WHERE id = ?', [info.sub, userId]);
  } else {
    const [ins] = await pool.query(
      'INSERT INTO users (full_name, email, google_id, role, avatar_url, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [info.name || email.split('@')[0], email, info.sub, 'student', info.picture || null, now()]
    );
    userId = ins.insertId;
  }
  const user = await getUser(userId);
  ok(res, session(user, { needs_profile: !user.program_id }));
});

const me = asyncHandler(async (req, res) => ok(res, await getUser(req.user.id)));

const forgotPassword = asyncHandler(async (req, res) => {
  const email = String((req.body || {}).email || '').trim().toLowerCase();
  if (!isEmail(email)) throw new ApiError(400, 'Please enter a valid email address');
  const [rows] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
  const out = { message: 'If this email is registered, a reset code has been generated.' };
  if (rows.length) {
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    const expires = now(new Date(Date.now() + 15 * 60 * 1000));
    await pool.query('INSERT INTO password_resets (user_id, code_hash, expires_at, used) VALUES (?, ?, ?, 0)',
      [rows[0].id, hashPassword(code), expires]);
    // No mail server is wired up yet: the code is printed in the server console.
    console.log(`🔑 Password reset code for ${email}: ${code} (valid 15 min)`);
    if (process.env.DEV_RETURN_RESET_CODE === 'true') out.dev_code = code;
  }
  ok(res, out);
});

const resetPassword = asyncHandler(async (req, res) => {
  const b = req.body || {};
  required(b, ['email', 'code', 'new_password']);
  if (String(b.new_password).length < 6) throw new ApiError(400, 'Password must be at least 6 characters');
  const email = String(b.email).trim().toLowerCase();
  const [u] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
  if (!u.length) throw new ApiError(400, 'Invalid or expired code');
  const [resets] = await pool.query(
    'SELECT id, code_hash FROM password_resets WHERE user_id = ? AND used = 0 AND expires_at > ? ORDER BY id DESC LIMIT 5',
    [u[0].id, now()]
  );
  const match = resets.find((r) => verifyPassword(String(b.code).trim(), r.code_hash));
  if (!match) throw new ApiError(400, 'Invalid or expired code');
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [hashPassword(String(b.new_password)), u[0].id]);
  await pool.query('UPDATE password_resets SET used = 1 WHERE user_id = ?', [u[0].id]);
  ok(res, { message: 'Password updated. You can log in now.' });
});

module.exports = { register, login, googleLogin, me, forgotPassword, resetPassword, getUser };
