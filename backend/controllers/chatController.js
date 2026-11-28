// =============================================================
// RiphahGo - In-app chat (one conversation per lost/found item and person)
// =============================================================
const pool = require('../config/database');
const { ApiError, asyncHandler, now, saveBase64Image, ok } = require('../utils/helpers');
const { notifyUser } = require('../utils/notify');

async function loadConversation(id, uid) {
  const [rows] = await pool.query(
    `SELECT c.*, li.title AS item_title, li.kind AS item_kind, li.status AS item_status, li.image_url AS item_image, li.category AS item_category
     FROM conversations c JOIN lost_items li ON li.id = c.item_id WHERE c.id = ?`, [id]);
  const c = rows[0];
  if (!c || (c.owner_id !== uid && c.other_id !== uid)) throw new ApiError(404, 'Conversation not found');
  const otherId = c.owner_id === uid ? c.other_id : c.owner_id;
  const [u] = await pool.query('SELECT id, full_name, avatar_url FROM users WHERE id = ?', [otherId]);
  return { ...c, other_user: u[0], my_id: uid };
}

const startConversation = asyncHandler(async (req, res) => {
  const itemId = parseInt((req.body || {}).item_id, 10);
  const [items] = await pool.query('SELECT id, user_id, status FROM lost_items WHERE id = ?', [itemId]);
  if (!items.length || !['open', 'claimed'].includes(items[0].status)) throw new ApiError(404, 'Item not found');
  if (items[0].user_id === req.user.id) throw new ApiError(400, 'This is your own report');
  const [ex] = await pool.query('SELECT id FROM conversations WHERE item_id = ? AND other_id = ?', [itemId, req.user.id]);
  let id = ex[0] && ex[0].id;
  if (!id) {
    const [r] = await pool.query('INSERT INTO conversations (item_id, owner_id, other_id, created_at) VALUES (?, ?, ?, ?)', [itemId, items[0].user_id, req.user.id, now()]);
    id = r.insertId;
  }
  ok(res, { id });
});

const listConversations = asyncHandler(async (req, res) => {
  const uid = req.user.id;
  const [rows] = await pool.query(
    `SELECT c.id, c.item_id, li.title AS item_title, li.kind AS item_kind, li.image_url AS item_image,
       u.id AS other_id, u.full_name AS other_name,
       (SELECT m.body FROM messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_body,
       (SELECT m.created_at FROM messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_at,
       (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.sender_id <> ? AND m.read_at IS NULL) AS unread
     FROM conversations c JOIN lost_items li ON li.id = c.item_id
     JOIN users u ON u.id = CASE WHEN c.owner_id = ? THEN c.other_id ELSE c.owner_id END
     WHERE c.owner_id = ? OR c.other_id = ?
     ORDER BY last_at DESC, c.id DESC`, [uid, uid, uid, uid]);
  ok(res, rows.map((r) => ({ ...r, unread: Number(r.unread) })));
});

const getConversation = asyncHandler(async (req, res) => ok(res, await loadConversation(req.params.id, req.user.id)));

const getMessages = asyncHandler(async (req, res) => {
  await loadConversation(req.params.id, req.user.id);
  const after = parseInt(req.query.after, 10) || 0;
  const [rows] = await pool.query('SELECT id, sender_id, body, image_url, created_at FROM messages WHERE conversation_id = ? AND id > ? ORDER BY id', [req.params.id, after]);
  await pool.query('UPDATE messages SET read_at = ? WHERE conversation_id = ? AND sender_id <> ? AND read_at IS NULL', [now(), req.params.id, req.user.id]);
  ok(res, rows);
});

const sendMessage = asyncHandler(async (req, res) => {
  const conv = await loadConversation(req.params.id, req.user.id);
  const body = String((req.body || {}).body || '').trim();
  const image = saveBase64Image((req.body || {}).image_base64, 'chat');
  if (!body && !image) throw new ApiError(400, 'Message cannot be empty');
  const [r] = await pool.query('INSERT INTO messages (conversation_id, sender_id, body, image_url, created_at) VALUES (?, ?, ?, ?, ?)', [conv.id, req.user.id, body || null, image, now()]);
  // One unread notification per conversation is enough
  const [dup] = await pool.query("SELECT id FROM notifications WHERE user_id = ? AND ref_type = 'chat' AND ref_id = ? AND is_read = 0", [conv.other_user.id, conv.id]);
  if (!dup.length) {
    const [me] = await pool.query('SELECT full_name FROM users WHERE id = ?', [req.user.id]);
    await notifyUser(conv.other_user.id, { type: 'lostfound', title: `New message from ${me[0].full_name}`, body: `About: ${conv.item_title}`, refType: 'chat', refId: conv.id });
  }
  const [rows] = await pool.query('SELECT id, sender_id, body, image_url, created_at FROM messages WHERE id = ?', [r.insertId]);
  res.status(201).json({ success: true, data: rows[0] });
});

module.exports = { startConversation, listConversations, getConversation, getMessages, sendMessage };
