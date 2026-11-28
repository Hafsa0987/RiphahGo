// =============================================================
// RiphahGo - Notifications + Admin panel
// =============================================================
const pool = require('../config/database');
const { asyncHandler, now, ok } = require('../utils/helpers');
const { ITEM_SELECT, itemOut } = require('./lostFoundController');

const listNotifications = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 100', [req.user.id]);
  const items = rows.map((n) => ({ ...n, is_read: !!n.is_read }));
  ok(res, { items, unread: items.filter((n) => !n.is_read).length });
});

const unreadCount = asyncHandler(async (req, res) => {
  const [r] = await pool.query('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND is_read = 0', [req.user.id]);
  ok(res, { unread: Number(r[0].n) });
});

/** POST /notifications/read  {id} or {} for "mark all" */
const markRead = asyncHandler(async (req, res) => {
  const id = parseInt((req.body || {}).id, 10);
  if (id) await pool.query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [id, req.user.id]);
  else await pool.query('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [req.user.id]);
  ok(res, { done: true });
});

const adminStats = asyncHandler(async (req, res) => {
  const one = async (sql, p = []) => Number((await pool.query(sql, p))[0][0].n);
  ok(res, {
    total_events: await one('SELECT COUNT(*) AS n FROM events'),
    upcoming_events: await one('SELECT COUNT(*) AS n FROM events WHERE end_at >= ?', [now()]),
    pending_reports: await one("SELECT COUNT(*) AS n FROM lost_items WHERE status = 'pending'"),
    active_users: await one('SELECT COUNT(*) AS n FROM users'),
    total_reports: await one('SELECT COUNT(*) AS n FROM lost_items'),
  });
});

const pendingReports = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`${ITEM_SELECT} WHERE li.status = 'pending' ORDER BY li.created_at DESC, li.id DESC`);
  ok(res, rows.map((r) => itemOut(r, req.user.id)));
});

module.exports = { listNotifications, unreadCount, markRead, adminStats, pendingReports };
