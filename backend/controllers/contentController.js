// =============================================================
// RiphahGo - Events, Announcements, Bookmarks
// =============================================================
const pool = require('../config/database');
const { ApiError, asyncHandler, required, now, ok, saveBase64Image } = require('../utils/helpers');
const { notifyAll } = require('../utils/notify');

const CATEGORIES = ['seminar', 'sports', 'society', 'career'];
const EVENT_SELECT = (uid) => `SELECT e.*,
  (SELECT COUNT(*) FROM event_interests ei WHERE ei.event_id = e.id) AS interested_count,
  (SELECT COUNT(*) FROM event_interests ei WHERE ei.event_id = e.id AND ei.user_id = ${Number(uid) || 0}) AS is_interested,
  (SELECT COUNT(*) FROM bookmarks bk WHERE bk.ref_type = 'event' AND bk.ref_id = e.id AND bk.user_id = ${Number(uid) || 0}) AS is_bookmarked
  FROM events e`;
const eventOut = (e) => ({ ...e, is_interested: !!e.is_interested, is_bookmarked: !!e.is_bookmarked, interested_count: Number(e.interested_count) });

const listEvents = asyncHandler(async (req, res) => {
  const where = [], params = [];
  if (req.query.category && CATEGORIES.includes(req.query.category)) { where.push('e.category = ?'); params.push(req.query.category); }
  if (req.query.upcoming === '1') { where.push('e.end_at >= ?'); params.push(now()); }
  const [rows] = await pool.query(`${EVENT_SELECT(req.user && req.user.id)} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY e.start_at`, params);
  ok(res, rows.map(eventOut));
});

const getEvent = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`${EVENT_SELECT(req.user && req.user.id)} WHERE e.id = ?`, [req.params.id]);
  if (!rows.length) throw new ApiError(404, 'Event not found');
  ok(res, eventOut(rows[0]));
});

const toggleInterest = asyncHandler(async (req, res) => {
  const [ev] = await pool.query('SELECT id FROM events WHERE id = ?', [req.params.id]);
  if (!ev.length) throw new ApiError(404, 'Event not found');
  const [ex] = await pool.query('SELECT id FROM event_interests WHERE event_id = ? AND user_id = ?', [req.params.id, req.user.id]);
  if (ex.length) await pool.query('DELETE FROM event_interests WHERE id = ?', [ex[0].id]);
  else await pool.query('INSERT INTO event_interests (event_id, user_id) VALUES (?, ?)', [req.params.id, req.user.id]);
  const [c] = await pool.query('SELECT COUNT(*) AS n FROM event_interests WHERE event_id = ?', [req.params.id]);
  ok(res, { interested: !ex.length, interested_count: Number(c[0].n) });
});

const createEvent = asyncHandler(async (req, res) => {
  const b = req.body || {};
  required(b, ['title', 'venue', 'start_at', 'end_at']);
  const category = CATEGORIES.includes(b.category) ? b.category : 'society';
  const color = /^#[0-9a-fA-F]{6}$/.test(b.theme_color || '') ? b.theme_color : '#1272EA';
  // Banner: a built-in artwork key ("asset:tech"), an uploaded photo, or an http(s) link
  let image = null;
  if (b.image_base64) image = saveBase64Image(b.image_base64, 'event');
  else if (/^asset:[a-z]+$/.test(b.image_url || '') || /^https?:\/\//.test(b.image_url || '')) image = b.image_url;
  const [r] = await pool.query(
    `INSERT INTO events (title, category, description, venue, organizer, start_at, end_at, theme_color, image_url, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [String(b.title).trim(), category, b.description || '', String(b.venue).trim(), b.organizer || null,
     String(b.start_at).replace('T', ' '), String(b.end_at).replace('T', ' '), color, image, req.user.id, now()]
  );
  await notifyAll('notif_events', { type: 'event', title: `New Event: ${String(b.title).trim()}`, body: `${b.venue}. Tap to see details.`, refType: 'event', refId: r.insertId });
  const [rows] = await pool.query(`${EVENT_SELECT(req.user.id)} WHERE e.id = ?`, [r.insertId]);
  res.status(201).json({ success: true, data: eventOut(rows[0]) });
});

const deleteEvent = asyncHandler(async (req, res) => {
  const [r] = await pool.query('DELETE FROM events WHERE id = ?', [req.params.id]);
  if (!r.affectedRows) throw new ApiError(404, 'Event not found');
  ok(res, { deleted: true });
});

// ---------------- announcements ----------------
const listAnnouncements = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM announcements ORDER BY pinned DESC, created_at DESC, id DESC');
  ok(res, rows.map((a) => ({ ...a, pinned: !!a.pinned })));
});
const createAnnouncement = asyncHandler(async (req, res) => {
  const b = req.body || {};
  required(b, ['title', 'body']);
  const [r] = await pool.query('INSERT INTO announcements (title, body, category, pinned, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [String(b.title).trim(), String(b.body).trim(), b.category || 'General', b.pinned ? 1 : 0, req.user.id, now()]);
  await notifyAll('notif_events', { type: 'announcement', title: String(b.title).trim(), body: String(b.body).slice(0, 120), refType: 'announcement', refId: r.insertId });
  res.status(201).json({ success: true, data: { id: r.insertId } });
});

// ---------------- bookmarks ----------------
const REF_TYPES = ['event', 'faculty', 'building'];
const toggleBookmark = asyncHandler(async (req, res) => {
  const { ref_type: type, ref_id: id } = req.body || {};
  if (!REF_TYPES.includes(type) || !id) throw new ApiError(400, 'ref_type and ref_id are required');
  const [ex] = await pool.query('SELECT id FROM bookmarks WHERE user_id = ? AND ref_type = ? AND ref_id = ?', [req.user.id, type, id]);
  if (ex.length) await pool.query('DELETE FROM bookmarks WHERE id = ?', [ex[0].id]);
  else await pool.query('INSERT INTO bookmarks (user_id, ref_type, ref_id, created_at) VALUES (?, ?, ?, ?)', [req.user.id, type, id, now()]);
  ok(res, { bookmarked: !ex.length });
});
const listBookmarks = asyncHandler(async (req, res) => {
  const [events] = await pool.query(
    `SELECT e.id, e.title, e.venue, e.start_at, e.theme_color, e.category FROM bookmarks bk JOIN events e ON e.id = bk.ref_id
     WHERE bk.user_id = ? AND bk.ref_type = 'event' ORDER BY bk.id DESC`, [req.user.id]);
  const [faculty] = await pool.query(
    `SELECT f.id, f.name, f.designation, p.short_code AS program_short FROM bookmarks bk JOIN faculty f ON f.id = bk.ref_id
     LEFT JOIN programs p ON p.id = f.program_id WHERE bk.user_id = ? AND bk.ref_type = 'faculty' ORDER BY bk.id DESC`, [req.user.id]);
  ok(res, { events, faculty });
});

module.exports = { listEvents, getEvent, toggleInterest, createEvent, deleteEvent, listAnnouncements, createAnnouncement, toggleBookmark, listBookmarks };
