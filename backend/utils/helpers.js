const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class ApiError extends Error {
  constructor(statusCode, message) { super(message); this.statusCode = statusCode; }
}
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const pad = (n) => String(n).padStart(2, '0');
/** 'YYYY-MM-DD HH:MM:SS' in server local time (what the DATETIME columns store). */
function now(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

/** Saves a data URI / base64 image to /uploads and returns its public path. */
function saveBase64Image(input, prefix = 'img') {
  if (!input) return null;
  const m = /^data:image\/(png|jpe?g|webp);base64,(.+)$/i.exec(input);
  const ext = m ? m[1].toLowerCase().replace('jpeg', 'jpg') : 'jpg';
  const data = m ? m[2] : input;
  const buf = Buffer.from(data, 'base64');
  if (buf.length === 0 || buf.length > 6 * 1024 * 1024) throw new ApiError(400, 'Image must be under 6 MB');
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const name = `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
  return `/uploads/${name}`;
}

function required(body, fields) {
  const missing = fields.filter((f) => body[f] === undefined || body[f] === null || String(body[f]).trim() === '');
  if (missing.length) throw new ApiError(400, `Missing required field(s): ${missing.join(', ')}`);
}
const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || ''));
const ok = (res, data, extra = {}) => res.json({ success: true, ...extra, data });

module.exports = { ApiError, asyncHandler, now, saveBase64Image, required, isEmail, ok, UPLOAD_DIR };
