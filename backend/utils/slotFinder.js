// =============================================================
// RiphahGo - find the free slots where a class can be moved to.
// A slot is free when ALL of these are free: the teacher, every student of the class (program + semester) and a room.
// Pure functions (no database), so they are easy to test.
// =============================================================
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WORKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

const toMin = (t) => { const [h, m] = String(t).slice(0, 5).split(':').map(Number); return h * 60 + m; };
const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const overlap = (a0, a1, b0, b1) => a0 < b1 && b0 < a1;
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseYmd = (s) => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
const dayOf = (dateStr) => DAY_NAMES[parseYmd(dateStr).getDay()];

/**
 * @param entry          the class to move: { id, day, start_time, end_time, room_code, is_lab, faculty_id, program_id, semester }
 * @param facultyEntries weekly classes of the teacher                      [{ id, day, start_time, end_time }]
 * @param studentEntries weekly classes of the students (program+semester)  [{ id, day, start_time, end_time }]
 * @param allEntries     every weekly class (to see which rooms are taken)   [{ id, day, start_time, end_time, room_code }]
 * @param moves          active reschedules                                  [{ entry_id, faculty_id, program_id, semester, original_date, new_date, new_start, new_end, new_room }]
 * @param rooms          rooms a class can use                               [{ code, name, kind }]
 * @param from           first date to look at (Date)
 * @param days           how many calendar days to look at
 * @param onlyDate       (optional) look at this date only, "YYYY-MM-DD"
 * @param originalDate   the date of the class occurrence that is being moved, "YYYY-MM-DD" (that occurrence is vacated)
 */
function findSlots({ entry, facultyEntries, studentEntries, allEntries, moves, rooms, from, days = 14, onlyDate = null, originalDate = null, dayStart = 480, dayEnd = 1020, step = 30 }) {
  const dur = toMin(entry.end_time) - toMin(entry.start_time);
  const vacated = new Set(moves.map((m) => `${m.entry_id}|${m.original_date}`));
  if (originalDate) vacated.add(`${entry.id}|${originalDate}`);                              // the occurrence being moved is no longer there
  const wantKind = entry.is_lab ? 'lab' : 'classroom';
  const roomPool = rooms.filter((r) => r.kind === wantKind);
  const out = [];

  for (let i = 0; i < days; i++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    const date = ymd(d);
    if (onlyDate && date !== onlyDate) continue;
    const day = DAY_NAMES[d.getDay()];
    if (!WORKDAYS.includes(day)) continue;

    // everything that is busy on this date (as [start, end] in minutes)
    const live = (list) => list.filter((e) => e.day === day && !vacated.has(`${e.id}|${date}`));
    const facultyBusy = live(facultyEntries).map((e) => [toMin(e.start_time), toMin(e.end_time)]);
    const studentBusy = live(studentEntries).map((e) => [toMin(e.start_time), toMin(e.end_time)]);
    const dayMoves = moves.filter((m) => m.new_date === date);
    for (const m of dayMoves) {
      const iv = [toMin(m.new_start), toMin(m.new_end)];
      if (m.faculty_id === entry.faculty_id) facultyBusy.push(iv);
      if (m.program_id === entry.program_id && m.semester === entry.semester) studentBusy.push(iv);
    }
    const roomTaken = [...live(allEntries).map((e) => ({ room: e.room_code, iv: [toMin(e.start_time), toMin(e.end_time)] })),
      ...dayMoves.map((m) => ({ room: m.new_room, iv: [toMin(m.new_start), toMin(m.new_end)] }))];

    const slots = [];
    for (let s = dayStart; s + dur <= dayEnd; s += step) {
      const e = s + dur;
      if (day === entry.day && s === toMin(entry.start_time)) continue;                       // that is the normal slot, not a move
      if (facultyBusy.some(([a, b]) => overlap(s, e, a, b))) continue;                        // the teacher is teaching
      if (studentBusy.some(([a, b]) => overlap(s, e, a, b))) continue;                        // the students have a class
      const taken = new Set(roomTaken.filter((t) => overlap(s, e, t.iv[0], t.iv[1])).map((t) => t.room));
      const free = roomPool.filter((r) => !taken.has(r.code)).map((r) => ({ code: r.code, name: r.name || null, original: false }));
      if (!taken.has(entry.room_code)) {                                                      // the class's own room first, if it is free
        const own = free.find((r) => r.code === entry.room_code);
        if (own) own.original = true; else free.push({ code: entry.room_code, name: null, original: true });
        free.sort((a, b) => Number(b.original) - Number(a.original) || a.code.localeCompare(b.code));
      }
      if (!free.length) continue;                                                             // no room is free
      slots.push({ start: fmt(s), end: fmt(e), rooms: free.slice(0, 6) });
    }
    if (slots.length) out.push({ date, day, slots });
  }
  return out;
}

module.exports = { findSlots, toMin, fmt, ymd, parseYmd, dayOf, DAY_NAMES, WORKDAYS };
