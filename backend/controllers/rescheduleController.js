// =============================================================
// RiphahGo - faculty moves a class to a free slot; students are notified
// =============================================================
const pool = require('../config/database');
const { ApiError, asyncHandler, ok, now } = require('../utils/helpers');
const { findFacultyByName } = require('../utils/facultyMatch');
const { notifyUser } = require('../utils/notify');
const { findSlots, toMin, fmt, ymd, parseYmd, dayOf } = require('../utils/slotFinder');

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const hhmm = (t) => String(t).slice(0, 5);
const niceDate = (s) => parseYmd(s).toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
const tomorrow = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); };
/** The next date (from tomorrow) on which this weekly class is held. */
const nextOccurrence = (day) => { const d = tomorrow(); for (let i = 0; i < 7 && dayOf(ymd(d)) !== day; i++) d.setDate(d.getDate() + 1); return ymd(d); };

/** The faculty-list entry of the logged-in teacher (matched by name). */
async function teacherOf(userId) {
  const [rows] = await pool.query('SELECT role, full_name, email FROM users WHERE id = ?', [userId]);
  if (!rows.length || rows[0].role !== 'faculty') throw new ApiError(403, 'Only faculty accounts can reschedule classes.');
  const f = await findFacultyByName(rows[0].full_name, rows[0].email);
  if (!f) throw new ApiError(403, 'Your name was not found in the faculty list. Check your name in Edit Profile.');
  return f;
}

/** A timetable entry that belongs to this teacher. */
async function ownEntry(entryId, f) {
  const [rows] = await pool.query('SELECT * FROM timetable_entries WHERE id = ?', [entryId]);
  const e = rows[0];
  if (!e) throw new ApiError(404, 'Class not found.');
  if (e.faculty_id !== f.id && e.instructor_name !== f.name) throw new ApiError(403, 'You can only reschedule your own classes.');
  return { ...e, start_time: hhmm(e.start_time), end_time: hhmm(e.end_time) };
}

/** Load everything the slot finder needs. */
async function loadContext(entry, f, fromDate) {
  const norm = (r) => ({ ...r, start_time: hhmm(r.start_time), end_time: hhmm(r.end_time) });
  const [fac] = await pool.query('SELECT id, day, start_time, end_time FROM timetable_entries WHERE faculty_id = ? OR instructor_name = ?', [f.id, f.name]);
  const [stu] = await pool.query('SELECT id, day, start_time, end_time FROM timetable_entries WHERE program_id = ? AND semester = ?', [entry.program_id, entry.semester]);
  const [all] = await pool.query('SELECT id, day, start_time, end_time, room_code FROM timetable_entries');
  const [rooms] = await pool.query("SELECT code, name, kind FROM rooms WHERE kind IN ('classroom', 'lab')");
  const [moves] = await pool.query(
    `SELECT entry_id, faculty_id, program_id, semester, DATE_FORMAT(original_date, '%Y-%m-%d') AS original_date, DATE_FORMAT(new_date, '%Y-%m-%d') AS new_date,
            new_start, new_end, new_room FROM class_reschedules WHERE status = 'active' AND (new_date >= ? OR original_date >= ?)`,
    [ymd(fromDate), ymd(fromDate)]);
  return {
    facultyEntries: fac.map(norm), studentEntries: stu.map(norm), allEntries: all.map(norm), rooms,
    moves: moves.map((m) => ({ ...m, new_start: hhmm(m.new_start), new_end: hhmm(m.new_end) })),
  };
}

/** GET /reschedule/slots?entry_id=12&days=14  - free slots for this class (teacher + students + room all free) */
const getSlots = asyncHandler(async (req, res) => {
  const f = await teacherOf(req.user.id);
  const entry = await ownEntry(Number(req.query.entry_id), f);
  const days = Math.min(Math.max(Number(req.query.days) || 14, 1), 28);
  const from = tomorrow();
  const ctx = await loadContext(entry, f, from);
  const [[cnt]] = await pool.query("SELECT COUNT(*) AS n FROM users WHERE role = 'student' AND program_id = ? AND semester = ?", [entry.program_id, entry.semester]);
  const originalDate = DATE_RE.test(req.query.original_date || '') ? req.query.original_date : nextOccurrence(entry.day);
  const result = findSlots({ entry, ...ctx, from, days, originalDate });
  ok(res, {
    original_date: originalDate,
    entry: { id: `t${entry.id}`, course_name: entry.course_name, day: entry.day, start_time: entry.start_time, end_time: entry.end_time, room: entry.room_code },
    duration_min: toMin(entry.end_time) - toMin(entry.start_time), students: cnt.n, days: result,
  });
});

/** POST /reschedule  { entry_id, original_date, new_date, start, room_code, reason } */
const createReschedule = asyncHandler(async (req, res) => {
  const f = await teacherOf(req.user.id);
  const b = req.body || {};
  const entry = await ownEntry(Number(b.entry_id), f);
  if (!DATE_RE.test(b.original_date || '') || !DATE_RE.test(b.new_date || '') || !TIME_RE.test(b.start || '')) throw new ApiError(400, 'Please choose the dates and the new time.');
  if (dayOf(b.original_date) !== entry.day) throw new ApiError(400, `This class is held on ${entry.day}, so the date to move must be a ${entry.day}.`);
  if (b.original_date < ymd(new Date())) throw new ApiError(400, 'The class date to move cannot be in the past.');
  if (b.new_date < ymd(tomorrow())) throw new ApiError(400, 'Choose a new date from tomorrow onwards, so students have notice.');

  const [dup] = await pool.query("SELECT id FROM class_reschedules WHERE entry_id = ? AND original_date = ? AND status = 'active'", [entry.id, b.original_date]);
  if (dup.length) throw new ApiError(409, 'This class is already rescheduled for that date. Cancel the old change first.');

  // check again that the slot is still free (someone may have taken it a minute ago)
  const from = tomorrow();
  const ctx = await loadContext(entry, f, from);
  const span = Math.round((parseYmd(b.new_date) - from) / 86400000) + 1;
  const slots = findSlots({ entry, ...ctx, from, days: Math.max(span, 1), onlyDate: b.new_date, originalDate: b.original_date });
  const slot = slots[0]?.slots.find((s) => s.start === b.start);
  if (!slot) throw new ApiError(409, 'That time is no longer free for you and the students. Please pick another slot.');
  const room = b.room_code ? slot.rooms.find((r) => r.code === b.room_code) : slot.rooms[0];
  if (!room) throw new ApiError(409, 'That room is no longer free. Please pick another room.');
  const reason = b.reason ? String(b.reason).trim().slice(0, 200) : null;

  const [ins] = await pool.query(
    `INSERT INTO class_reschedules (entry_id, faculty_id, program_id, semester, course_name, original_date, original_start, original_end, original_room,
       new_date, new_start, new_end, new_room, reason, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
    [entry.id, f.id, entry.program_id, entry.semester, entry.course_name, b.original_date, entry.start_time, entry.end_time, entry.room_code,
      b.new_date, slot.start, slot.end, room.code, reason, now()]);

  // tell every student of this program + semester
  const [students] = await pool.query("SELECT id FROM users WHERE role = 'student' AND program_id = ? AND semester = ?", [entry.program_id, entry.semester]);
  const title = `Class rescheduled: ${entry.course_name}`;
  const body = `${f.name} moved it from ${niceDate(b.original_date)} ${entry.start_time} to ${niceDate(b.new_date)} ${slot.start}-${slot.end}, room ${room.code}.${reason ? ` Reason: ${reason}` : ''}`.slice(0, 250);
  for (const s of students) await notifyUser(s.id, { type: 'schedule', title, body, refType: 'reschedule', refId: ins.insertId });

  res.status(201);
  ok(res, { id: ins.insertId, notified: students.length, new_date: b.new_date, start: slot.start, end: slot.end, room: room.code });
});

const CHANGE_SELECT = `SELECT c.id, c.entry_id, c.faculty_id, c.course_name, f.name AS faculty_name, c.reason, c.program_id, c.semester, p.short_code AS program_short,
    DATE_FORMAT(c.original_date, '%Y-%m-%d') AS original_date, c.original_start, c.original_end, c.original_room,
    DATE_FORMAT(c.new_date, '%Y-%m-%d') AS new_date, c.new_start, c.new_end, c.new_room
  FROM class_reschedules c JOIN faculty f ON f.id = c.faculty_id LEFT JOIN programs p ON p.id = c.program_id`;
const shapeChange = (r) => ({
  id: r.id, course_name: r.course_name, faculty_name: r.faculty_name, reason: r.reason, program_short: r.program_short || null, semester: r.semester,
  original_date: r.original_date, original_day: dayOf(r.original_date), original_start: hhmm(r.original_start), original_end: hhmm(r.original_end), original_room: r.original_room,
  new_date: r.new_date, new_day: dayOf(r.new_date), new_start: hhmm(r.new_start), new_end: hhmm(r.new_end), new_room: r.new_room,
});

/** GET /schedule/changes - upcoming moved classes: the student's program, or the teacher's own classes */
const listChanges = asyncHandler(async (req, res) => {
  const [urows] = await pool.query('SELECT role, full_name, email, program_id, semester FROM users WHERE id = ?', [req.user.id]);
  const u = urows[0];
  const today = ymd(new Date());
  let rows = [];
  if (u && u.role === 'faculty') {
    const f = await findFacultyByName(u.full_name, u.email);
    if (f) [rows] = await pool.query(`${CHANGE_SELECT} WHERE c.status = 'active' AND c.faculty_id = ? AND c.new_date >= ? ORDER BY c.new_date, c.new_start`, [f.id, today]);
  } else if (u && u.program_id && u.semester) {
    [rows] = await pool.query(`${CHANGE_SELECT} WHERE c.status = 'active' AND c.program_id = ? AND c.semester = ? AND c.new_date >= ? ORDER BY c.new_date, c.new_start`, [u.program_id, u.semester, today]);
  }
  ok(res, rows.map(shapeChange));
});

/** DELETE /reschedule/:id - the teacher cancels the change; students are told the class stays as normal */
const cancelReschedule = asyncHandler(async (req, res) => {
  const f = await teacherOf(req.user.id);
  const [rows] = await pool.query(`${CHANGE_SELECT} WHERE c.id = ? AND c.status = 'active'`, [Number(req.params.id)]);
  if (!rows.length) throw new ApiError(404, 'Reschedule not found.');
  if (rows[0].faculty_id !== f.id) throw new ApiError(403, 'You can only cancel your own changes.');
  const c = shapeChange(rows[0]);
  await pool.query("UPDATE class_reschedules SET status = 'cancelled' WHERE id = ?", [c.id]);
  const [students] = await pool.query("SELECT id FROM users WHERE role = 'student' AND program_id = ? AND semester = ?", [rows[0].program_id, rows[0].semester]);
  for (const s of students) {
    await notifyUser(s.id, {
      type: 'schedule', title: `Reschedule cancelled: ${c.course_name}`,
      body: `The class stays at its normal time (${c.original_day} ${c.original_start}, room ${c.original_room}).`, refType: 'reschedule', refId: c.id,
    });
  }
  ok(res, { cancelled: c.id, notified: students.length });
});

module.exports = { getSlots, createReschedule, listChanges, cancelReschedule };
