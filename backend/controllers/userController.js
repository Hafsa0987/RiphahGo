const pool = require('../config/database');
const { hashPassword, verifyPassword } = require('../utils/auth');
const { ApiError, asyncHandler, required, saveBase64Image, ok } = require('../utils/helpers');
const { getUser } = require('./authController');

/** PUT /users/me  - profile fields (name, program, semester, phone, avatar) */
const updateProfile = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const cur = await getUser(req.user.id);
  const name = b.full_name !== undefined ? String(b.full_name).trim() : cur.full_name;
  if (!name) throw new ApiError(400, 'Name cannot be empty');
  const programId = b.program_id !== undefined ? (b.program_id ? parseInt(b.program_id, 10) : null) : cur.program_id;
  const semester = b.semester !== undefined ? (b.semester ? parseInt(b.semester, 10) : null) : cur.semester;
  if (semester !== null && !(semester >= 1 && semester <= 8)) throw new ApiError(400, 'Semester must be between 1 and 8');
  const phone = b.phone !== undefined ? (b.phone ? String(b.phone).trim() : null) : cur.phone;
  const studentId = b.student_id !== undefined ? (b.student_id ? String(b.student_id).trim() : null) : cur.student_id;
  let avatar = cur.avatar_url;
  if (b.avatar_base64) avatar = saveBase64Image(b.avatar_base64, 'avatar');
  else if (b.remove_avatar) avatar = null;
  await pool.query(
    'UPDATE users SET full_name = ?, program_id = ?, semester = ?, phone = ?, student_id = ?, avatar_url = ? WHERE id = ?',
    [name, programId, semester, phone, studentId, avatar, req.user.id]
  );
  ok(res, await getUser(req.user.id));
});

/** PUT /users/me/settings - notification toggles, language, dark mode */
const updateSettings = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const cur = await getUser(req.user.id);
  const flag = (k) => (b[k] === undefined ? cur[k] : b[k] ? 1 : 0);
  await pool.query(
    'UPDATE users SET notif_class = ?, notif_events = ?, notif_lostfound = ?, language = ?, dark_mode = ? WHERE id = ?',
    [flag('notif_class'), flag('notif_events'), flag('notif_lostfound'), b.language || cur.language, flag('dark_mode'), req.user.id]
  );
  ok(res, await getUser(req.user.id));
});

const changePassword = asyncHandler(async (req, res) => {
  const b = req.body || {};
  required(b, ['new_password']);
  if (String(b.new_password).length < 6) throw new ApiError(400, 'Password must be at least 6 characters');
  const [rows] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  // Accounts created with Google have no password yet, so current_password is only checked when one exists.
  if (rows[0].password_hash && !verifyPassword(String(b.current_password || ''), rows[0].password_hash)) {
    throw new ApiError(400, 'Current password is incorrect');
  }
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [hashPassword(String(b.new_password)), req.user.id]);
  ok(res, { message: 'Password changed' });
});

module.exports = { updateProfile, updateSettings, changePassword };
