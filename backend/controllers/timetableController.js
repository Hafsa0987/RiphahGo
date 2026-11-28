// =============================================================
// RiphahGo - Programs, Timetable, Personal Schedule, Custom Classes
// =============================================================
const pool = require('../config/database');
const { ApiError, asyncHandler, required, ok } = require('../utils/helpers');
const { findFacultyByName } = require('../utils/facultyMatch');

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const hhmm = (t) => String(t).slice(0, 5);
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function shape(r) {
  return {
    id: `t${r.id}`, source: 'timetable', course_name: r.course_name, day: r.day,
    start_time: hhmm(r.start_time), end_time: hhmm(r.end_time),
    room: r.room_code, room_name: r.room_name || null, floor: r.floor_label || null,
    building_id: r.building_id || null, building_name: r.building_name || null,
    is_lab: !!r.is_lab, instructor: r.instructor_name, faculty_id: r.faculty_id,
    program_id: r.program_id, semester: r.semester, program_short: r.program_short || null,
  };
}

const TT_SELECT = `SELECT t.*, r.name AS room_name, r.floor_label, b.id AS building_id, b.name AS building_name, p.short_code AS program_short
  FROM timetable_entries t
  LEFT JOIN rooms r ON r.code = t.room_code
  LEFT JOIN buildings b ON b.id = r.building_id
  LEFT JOIN programs p ON p.id = t.program_id`;

const sortEntries = (a, b) =>
  DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || a.start_time.localeCompare(b.start_time);

async function timetableFor(programId, semester) {
  const [rows] = await pool.query(`${TT_SELECT} WHERE t.program_id = ? AND t.semester = ?`, [programId, semester]);
  return rows.map(shape).sort(sortEntries);
}

function expandCustom(c) {
  return c.days.split(',').filter(Boolean).map((day) => ({
    id: `c${c.id}-${day}`, source: 'custom', class_id: c.id, course_name: c.course_name, course_code: c.course_code,
    day, start_time: hhmm(c.start_time), end_time: hhmm(c.end_time), room: c.room || '', room_name: null, floor: null,
    building_id: null, building_name: null, is_lab: false, instructor: c.instructor, faculty_id: null,
    color: c.color, reminder_minutes: c.reminder_minutes,
  }));
}

/** GET /programs - with the semesters that have a timetable */
const getPrograms = asyncHandler(async (req, res) => {
  const [programs] = await pool.query('SELECT id, code, short_code, name, department FROM programs ORDER BY id');
  const [sems] = await pool.query('SELECT DISTINCT program_id, semester FROM timetable_entries');
  ok(res, programs.map((p) => ({
    ...p, semesters: sems.filter((s) => s.program_id === p.id).map((s) => s.semester).sort((a, b) => a - b),
  })));
});

/** GET /timetable?program_id=&semester=[&day=] */
const getTimetable = asyncHandler(async (req, res) => {
  const programId = parseInt(req.query.program_id, 10), semester = parseInt(req.query.semester, 10);
  if (!programId || !semester) throw new ApiError(400, 'program_id and semester are required');
  let list = await timetableFor(programId, semester);
  if (req.query.day) list = list.filter((e) => e.day === req.query.day);
  ok(res, list, { count: list.length });
});

/** The classes a faculty member TEACHES (found by matching the user's name to the faculty list). */
async function teachingFor(f) {
  const [rows] = await pool.query(`${TT_SELECT} WHERE t.faculty_id = ? OR t.instructor_name = ?`, [f.id, f.name]);
  return rows.map(shape).sort(sortEntries);
}

/** GET /schedule/me - the logged-in user's full weekly schedule.
 *  Students: official timetable of their program + semester.  Faculty: the classes they teach (matched by name).  Plus own classes. */
const getMySchedule = asyncHandler(async (req, res) => {
  const [urows] = await pool.query('SELECT role, full_name, email, program_id, semester FROM users WHERE id = ?', [req.user.id]);
  const u = urows[0];
  const [mine] = await pool.query('SELECT * FROM user_classes WHERE user_id = ?', [req.user.id]);

  if (u && u.role === 'faculty') {
    const f = await findFacultyByName(u.full_name, u.email);
    const base = f ? await teachingFor(f) : [];
    const entries = [...base, ...mine.flatMap(expandCustom)].sort(sortEntries);
    return ok(res, {
      entries, has_program: true, is_faculty: true,
      faculty: f ? { id: f.id, name: f.name, designation: f.designation } : null,
    });
  }

  const hasProgram = !!(u && u.program_id && u.semester);
  const base = hasProgram ? await timetableFor(u.program_id, u.semester) : [];
  const entries = [...base, ...mine.flatMap(expandCustom)].sort(sortEntries);
  ok(res, { entries, has_program: hasProgram, is_faculty: false, faculty: null });
});

// ---------- custom classes ----------
function readClassBody(b) {
  required(b, ['course_name', 'start_time', 'end_time']);
  const days = (Array.isArray(b.days) ? b.days : String(b.days || '').split(',')).map((d) => d.trim()).filter((d) => DAYS.includes(d));
  if (!days.length) throw new ApiError(400, 'Select at least one day');
  if (!TIME_RE.test(b.start_time) || !TIME_RE.test(b.end_time)) throw new ApiError(400, 'Times must look like 09:00');
  if (b.start_time >= b.end_time) throw new ApiError(400, 'End time must be after start time');
  return {
    course_name: String(b.course_name).trim(), course_code: b.course_code ? String(b.course_code).trim() : null,
    instructor: b.instructor ? String(b.instructor).trim() : null, room: b.room ? String(b.room).trim() : null,
    days: DAYS.filter((d) => days.includes(d)).join(','), start_time: b.start_time, end_time: b.end_time,
    color: /^#[0-9a-fA-F]{6}$/.test(b.color || '') ? b.color : '#1272EA',
    reminder_minutes: [0, 5, 10, 15, 30, 60].includes(parseInt(b.reminder_minutes, 10)) ? parseInt(b.reminder_minutes, 10) : 30,
  };
}
const classOut = (c) => ({ ...c, days: c.days.split(','), start_time: hhmm(c.start_time), end_time: hhmm(c.end_time) });

const listClasses = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM user_classes WHERE user_id = ? ORDER BY id DESC', [req.user.id]);
  ok(res, rows.map(classOut));
});
const getClass = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM user_classes WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  if (!rows.length) throw new ApiError(404, 'Class not found');
  ok(res, classOut(rows[0]));
});
const createClass = asyncHandler(async (req, res) => {
  const c = readClassBody(req.body || {});
  const [r] = await pool.query(
    `INSERT INTO user_classes (user_id, course_name, course_code, instructor, room, days, start_time, end_time, color, reminder_minutes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [req.user.id, c.course_name, c.course_code, c.instructor, c.room, c.days, c.start_time, c.end_time, c.color, c.reminder_minutes]
  );
  const [rows] = await pool.query('SELECT * FROM user_classes WHERE id = ?', [r.insertId]);
  res.status(201).json({ success: true, data: classOut(rows[0]) });
});
const updateClass = asyncHandler(async (req, res) => {
  const [own] = await pool.query('SELECT id FROM user_classes WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  if (!own.length) throw new ApiError(404, 'Class not found');
  const c = readClassBody(req.body || {});
  await pool.query(
    `UPDATE user_classes SET course_name = ?, course_code = ?, instructor = ?, room = ?, days = ?, start_time = ?, end_time = ?,
     color = ?, reminder_minutes = ? WHERE id = ?`,
    [c.course_name, c.course_code, c.instructor, c.room, c.days, c.start_time, c.end_time, c.color, c.reminder_minutes, req.params.id]
  );
  const [rows] = await pool.query('SELECT * FROM user_classes WHERE id = ?', [req.params.id]);
  ok(res, classOut(rows[0]));
});
const deleteClass = asyncHandler(async (req, res) => {
  const [r] = await pool.query('DELETE FROM user_classes WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  if (!r.affectedRows) throw new ApiError(404, 'Class not found');
  ok(res, { deleted: true });
});

module.exports = { getPrograms, getTimetable, getMySchedule, listClasses, getClass, createClass, updateClass, deleteClass, shape, TT_SELECT, sortEntries };
