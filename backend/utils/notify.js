const pool = require('../config/database');
const { now } = require('./helpers');

/** Notify one user. */
async function notifyUser(userId, { type, title, body = null, refType = null, refId = null }) {
  await pool.query(
    'INSERT INTO notifications (user_id, type, title, body, ref_type, ref_id, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)',
    [userId, type, title, body, refType, refId, now()]
  );
}

/** Notify every user that has the matching setting turned on (settingColumn is a trusted constant). */
async function notifyAll(settingColumn, { type, title, body = null, refType = null, refId = null }) {
  const allowed = ['notif_events', 'notif_lostfound', 'notif_class'];
  if (!allowed.includes(settingColumn)) throw new Error('bad setting column');
  await pool.query(
    `INSERT INTO notifications (user_id, type, title, body, ref_type, ref_id, is_read, created_at)
     SELECT id, ?, ?, ?, ?, ?, 0, ? FROM users WHERE ${settingColumn} = 1`,
    [type, title, body, refType, refId, now()]
  );
}

async function notifyAdmins({ type, title, body = null, refType = null, refId = null }) {
  const [admins] = await pool.query("SELECT id FROM users WHERE role = 'admin'");
  for (const a of admins) await notifyUser(a.id, { type, title, body, refType, refId });
}

module.exports = { notifyUser, notifyAll, notifyAdmins };
