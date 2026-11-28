// =============================================================
// RiphahGo - match a person to the faculty list by NAME
// "Dr. Hafiza  Tahira", "hafiza tahira" and "Tahira Hafiza" all match the faculty row "Hafiza Tahira".
// =============================================================
const pool = require('../config/database');

// titles that are ignored when comparing names
const TITLES = new Set(['dr', 'prof', 'professor', 'mr', 'mrs', 'ms', 'miss', 'engr', 'sir', 'madam', 'mam']);

/** "Dr. Hafiza Tahira" -> "hafiza tahira" (lower case, no titles, words in alphabetical order) */
const nameKey = (s) =>
  String(s || '').toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((t) => t && !TITLES.has(t)).sort().join(' ');

/** Finds the faculty row that belongs to this name (and e-mail, if the faculty row has one). Returns null if not in the list. */
async function findFacultyByName(name, email) {
  const [rows] = await pool.query(
    'SELECT id, name, designation, email, office_location, office_hours FROM faculty ORDER BY id'
  );
  const mail = String(email || '').trim().toLowerCase();
  if (mail) {
    const byMail = rows.find((r) => r.email && String(r.email).trim().toLowerCase() === mail);
    if (byMail) return byMail;
  }
  const key = nameKey(name);
  if (!key) return null;
  return rows.find((r) => nameKey(r.name) === key) || null;
}

module.exports = { nameKey, findFacultyByName };
