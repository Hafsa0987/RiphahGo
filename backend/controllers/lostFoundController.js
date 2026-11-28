// =============================================================
// RiphahGo - Lost & Found (with admin verification)
// =============================================================
const pool = require('../config/database');
const { ApiError, asyncHandler, required, now, saveBase64Image, ok } = require('../utils/helpers');
const { notifyUser, notifyAdmins } = require('../utils/notify');

const CATEGORIES = ['wallet', 'id_card', 'keys', 'electronics', 'bag', 'books', 'other'];
const PUBLIC = "('open','claimed','returned')";

const ITEM_SELECT = `SELECT li.*, u.full_name AS poster_name, u.avatar_url AS poster_avatar, b.name AS building_name
  FROM lost_items li JOIN users u ON u.id = li.user_id LEFT JOIN buildings b ON b.id = li.building_id`;

const itemOut = (r, uid) => ({ ...r, is_mine: r.user_id === uid });

/** GET /lost-found?kind=&category=&q=&mine=1 */
const listItems = asyncHandler(async (req, res) => {
  const uid = req.user.id;
  const where = [], params = [];
  if (req.query.mine === '1') { where.push('li.user_id = ?'); params.push(uid); }
  else { where.push(`(li.status IN ${PUBLIC} OR li.user_id = ?)`); params.push(uid); }
  if (['lost', 'found'].includes(req.query.kind)) { where.push('li.kind = ?'); params.push(req.query.kind); }
  if (CATEGORIES.includes(req.query.category)) { where.push('li.category = ?'); params.push(req.query.category); }
  if (req.query.q) { where.push('(li.title LIKE ? OR li.description LIKE ? OR li.location_text LIKE ?)'); const q = `%${req.query.q}%`; params.push(q, q, q); }
  const [rows] = await pool.query(`${ITEM_SELECT} WHERE ${where.join(' AND ')} ORDER BY li.created_at DESC, li.id DESC`, params);
  ok(res, rows.map((r) => itemOut(r, uid)));
});

const getItem = asyncHandler(async (req, res) => {
  const uid = req.user.id;
  const [rows] = await pool.query(`${ITEM_SELECT} WHERE li.id = ?`, [req.params.id]);
  if (!rows.length) throw new ApiError(404, 'Item not found');
  const it = rows[0];
  const visible = ['open', 'claimed', 'returned'].includes(it.status) || it.user_id === uid || req.user.role === 'admin';
  if (!visible) throw new ApiError(404, 'Item not found');
  const [conv] = await pool.query('SELECT id FROM conversations WHERE item_id = ? AND other_id = ?', [it.id, uid]);
  const [convs] = await pool.query('SELECT COUNT(*) AS n FROM conversations WHERE item_id = ?', [it.id]);
  ok(res, { ...itemOut(it, uid), my_conversation_id: conv[0] ? conv[0].id : null, conversation_count: Number(convs[0].n) });
});

const createItem = asyncHandler(async (req, res) => {
  const b = req.body || {};
  required(b, ['kind', 'title', 'category']);
  if (!['lost', 'found'].includes(b.kind)) throw new ApiError(400, 'kind must be lost or found');
  if (!CATEGORIES.includes(b.category)) throw new ApiError(400, 'Unknown category');
  const contact = b.contact_pref === 'phone' ? 'phone' : 'chat';
  if (contact === 'phone' && !String(b.phone || '').trim()) throw new ApiError(400, 'Please enter a phone number');
  const image = saveBase64Image(b.image_base64, 'lf');
  const status = req.user.role === 'admin' ? 'open' : 'pending';
  const [r] = await pool.query(
    `INSERT INTO lost_items (user_id, kind, title, category, description, location_text, building_id, occurred_at, contact_pref, phone, image_url, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [req.user.id, b.kind, String(b.title).trim(), b.category, b.description || '', b.location_text || null,
     b.building_id ? parseInt(b.building_id, 10) : null, b.occurred_at ? String(b.occurred_at).replace('T', ' ').slice(0, 19) : now(),
     contact, contact === 'phone' ? String(b.phone).trim() : null, image, status, now()]
  );
  if (status === 'pending') {
    await notifyAdmins({ type: 'lostfound', title: 'New report awaiting approval', body: `${b.title} (${b.kind}) needs verification.`, refType: 'lost', refId: r.insertId });
  }
  const [rows] = await pool.query(`${ITEM_SELECT} WHERE li.id = ?`, [r.insertId]);
  res.status(201).json({ success: true, data: itemOut(rows[0], req.user.id) });
});

const updateStatus = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT user_id FROM lost_items WHERE id = ?', [req.params.id]);
  if (!rows.length) throw new ApiError(404, 'Item not found');
  if (rows[0].user_id !== req.user.id && req.user.role !== 'admin') throw new ApiError(403, 'Only the owner of this report can change it');
  const status = (req.body || {}).status;
  if (!['open', 'claimed', 'returned'].includes(status)) throw new ApiError(400, 'Invalid status');
  await pool.query('UPDATE lost_items SET status = ? WHERE id = ?', [status, req.params.id]);
  ok(res, { status });
});

/** Words of 4+ letters shared between two titles => likely the same object. */
const words = (s) => new Set(String(s).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 4));

const verifyItem = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM lost_items WHERE id = ?', [req.params.id]);
  if (!rows.length) throw new ApiError(404, 'Item not found');
  const it = rows[0];
  const approve = !!(req.body || {}).approve;
  await pool.query('UPDATE lost_items SET status = ? WHERE id = ?', [approve ? 'open' : 'rejected', it.id]);
  await notifyUser(it.user_id, {
    type: 'lostfound', title: approve ? 'Your report was approved' : 'Your report was not approved',
    body: approve ? `${it.title} is now visible to everyone.` : `${it.title} could not be verified. You can submit it again with more details.`,
    refType: 'lost', refId: it.id,
  });
  if (approve) { // tell the owner of a matching opposite report
    const [others] = await pool.query(
      "SELECT id, user_id, title FROM lost_items WHERE kind <> ? AND category = ? AND status = 'open' AND user_id <> ?", [it.kind, it.category, it.user_id]);
    const mine = words(it.title);
    for (const o of others) {
      if ([...words(o.title)].some((w) => mine.has(w)) || others.length === 1) {
        await notifyUser(o.user_id, { type: 'lostfound', title: 'Possible match for your report', body: `A new ${it.kind} item "${it.title}" might be yours.`, refType: 'lost', refId: it.id });
      }
    }
  }
  ok(res, { status: approve ? 'open' : 'rejected' });
});

const deleteItem = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT user_id FROM lost_items WHERE id = ?', [req.params.id]);
  if (!rows.length) throw new ApiError(404, 'Item not found');
  if (rows[0].user_id !== req.user.id && req.user.role !== 'admin') throw new ApiError(403, 'Not allowed');
  await pool.query('DELETE FROM lost_items WHERE id = ?', [req.params.id]);
  ok(res, { deleted: true });
});

module.exports = { listItems, getItem, createItem, updateStatus, verifyItem, deleteItem, ITEM_SELECT, itemOut };
