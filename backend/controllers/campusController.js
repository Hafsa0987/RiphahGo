// =============================================================
// RiphahGo - Campus: buildings, rooms, faculty
// =============================================================
const pool = require('../config/database');
const { ApiError, asyncHandler, ok } = require('../utils/helpers');
const { shape, TT_SELECT, sortEntries } = require('./timetableController');
const { findFacultyByName } = require('../utils/facultyMatch');

const like = (q) => `%${String(q).trim()}%`;

/** GET /buildings?category=&q= */
const listBuildings = asyncHandler(async (req, res) => {
  const where = [], params = [];
  if (req.query.category && req.query.category !== 'all') { where.push('b.category = ?'); params.push(req.query.category); }
  if (req.query.q) { where.push('(b.name LIKE ? OR b.tagline LIKE ? OR b.code LIKE ?)'); params.push(like(req.query.q), like(req.query.q), like(req.query.q)); }
  const [rows] = await pool.query(
    `SELECT b.*, (SELECT COUNT(*) FROM rooms r WHERE r.building_id = b.id) AS room_count
     FROM buildings b ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY b.id`, params);
  ok(res, rows);
});

/** GET /buildings/:id - floors with rooms, facilities, departments */
const getBuilding = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM buildings WHERE id = ?', [req.params.id]);
  if (!rows.length) throw new ApiError(404, 'Building not found');
  const b = rows[0];
  const [facilities] = await pool.query('SELECT name, icon FROM building_facilities WHERE building_id = ? ORDER BY id', [b.id]);
  const [rooms] = await pool.query('SELECT code, name, floor_label, floor_no, kind FROM rooms WHERE building_id = ? ORDER BY floor_no, code', [b.id]);
  const floors = [];
  for (const r of rooms) {
    let f = floors.find((x) => x.floor_label === r.floor_label);
    if (!f) { f = { floor_label: r.floor_label, floor_no: r.floor_no, rooms: [] }; floors.push(f); }
    f.rooms.push({ code: r.code, name: r.name, kind: r.kind });
  }
  const [deps] = await pool.query(
    `SELECT DISTINCT p.name FROM timetable_entries t
     JOIN rooms r ON r.code = t.room_code JOIN programs p ON p.id = t.program_id WHERE r.building_id = ? ORDER BY p.name`, [b.id]);
  ok(res, { ...b, facilities, floors, departments: deps.map((d) => d.name) });
});

/** GET /rooms?q=  -> search rooms (code or lab name) */
const searchRooms = asyncHandler(async (req, res) => {
  if (!req.query.q) return ok(res, []);
  const [rows] = await pool.query(
    `SELECT r.code, r.name, r.floor_label, r.kind, r.building_id, b.name AS building_name
     FROM rooms r JOIN buildings b ON b.id = r.building_id
     WHERE r.code LIKE ? OR r.name LIKE ? ORDER BY r.code LIMIT 20`, [like(req.query.q), like(req.query.q)]);
  ok(res, rows);
});

/** GET /rooms/:code - one room, its building and everything scheduled in it */
const getRoom = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT r.code, r.name, r.floor_label, r.floor_no, r.kind, r.building_id, b.name AS building_name
     FROM rooms r JOIN buildings b ON b.id = r.building_id WHERE r.code = ?`, [req.params.code]);
  if (!rows.length) throw new ApiError(404, 'Room not found');
  const [tt] = await pool.query(`${TT_SELECT} WHERE t.room_code = ?`, [req.params.code]);
  ok(res, { ...rows[0], schedule: tt.map(shape).sort(sortEntries) });
});

// ---------------- Faculty ----------------
const FAC_SELECT = `SELECT f.*, p.short_code AS program_short, p.name AS program_name, b.name AS building_name
  FROM faculty f LEFT JOIN programs p ON p.id = f.program_id LEFT JOIN buildings b ON b.id = f.building_id`;

/** GET /faculty?q=&program_id= */
const listFaculty = asyncHandler(async (req, res) => {
  const where = [], params = [];
  if (req.query.program_id && req.query.program_id !== 'all') { where.push('f.program_id = ?'); params.push(parseInt(req.query.program_id, 10)); }
  if (req.query.q) { where.push('(f.name LIKE ? OR f.research_interests LIKE ?)'); params.push(like(req.query.q), like(req.query.q)); }
  const [rows] = await pool.query(`${FAC_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY f.name`, params);
  ok(res, rows, { count: rows.length });
});

/** GET /faculty/:id - profile + courses + weekly teaching slots */
const getFaculty = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`${FAC_SELECT} WHERE f.id = ?`, [req.params.id]);
  if (!rows.length) throw new ApiError(404, 'Faculty member not found');
  const [tt] = await pool.query(
    `${TT_SELECT} WHERE t.faculty_id = ?`, [req.params.id]);
  const slots = tt.map(shape).sort(sortEntries);
  const [courses] = await pool.query(
    `SELECT DISTINCT t.course_name, p.short_code, t.semester FROM timetable_entries t
     JOIN programs p ON p.id = t.program_id WHERE t.faculty_id = ? ORDER BY t.course_name`, [req.params.id]);
  let bookmarked = false;
  if (req.user) {
    const [bm] = await pool.query("SELECT id FROM bookmarks WHERE user_id = ? AND ref_type = 'faculty' AND ref_id = ?", [req.user.id, req.params.id]);
    bookmarked = bm.length > 0;
  }
  ok(res, { ...rows[0], courses, slots, bookmarked });
});

/** GET /faculty/match?name=&email= - is this name in the faculty list? (used by the faculty sign-up screen) */
const matchFaculty = asyncHandler(async (req, res) => {
  const f = await findFacultyByName(req.query.name, req.query.email);
  ok(res, { faculty: f ? { id: f.id, name: f.name, designation: f.designation, office_location: f.office_location } : null });
});

module.exports = { listBuildings, getBuilding, searchRooms, getRoom, listFaculty, getFaculty, matchFaculty };
