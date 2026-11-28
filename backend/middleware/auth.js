const pool = require('../config/database');
const { verifyToken } = require('../utils/auth');
const { ApiError } = require('../utils/helpers');

async function loadUser(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  const payload = verifyToken(token);
  if (!payload) return null;
  const [rows] = await pool.query('SELECT id, role FROM users WHERE id = ?', [payload.id]);
  return rows[0] || null;
}

/** Requires a valid token; sets req.user = { id, role }. */
async function authRequired(req, res, next) {
  try {
    const u = await loadUser(req);
    if (!u) return next(new ApiError(401, 'Please log in to continue'));
    req.user = u;
    next();
  } catch (e) { next(e); }
}

/** Token optional; sets req.user when valid. */
async function authOptional(req, res, next) {
  try { req.user = await loadUser(req); next(); } catch (e) { next(e); }
}

function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return next(new ApiError(403, 'Admin access only'));
  next();
}

module.exports = { authRequired, authOptional, adminOnly };
