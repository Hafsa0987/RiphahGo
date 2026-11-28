import type { ClassEntry, Day } from "../services/types";

export const DAYS: Day[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const JS_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const FULL_DAY: Record<string, string> = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const monthName = (d: Date) => MONTHS[d.getMonth()];
export const dayKey = (d: Date): string => JS_DAYS[d.getDay()];
export const toMin = (t: string) => parseInt(t.slice(0, 2), 10) * 60 + parseInt(t.slice(3, 5), 10);
export const nowMin = (d = new Date()) => d.getHours() * 60 + d.getMinutes();

/** "13:30" -> "1:30 PM" */
export function fmt12(t: string): string {
  const h = parseInt(t.slice(0, 2), 10), m = t.slice(3, 5);
  return `${h % 12 === 0 ? 12 : h % 12}:${m} ${h >= 12 ? "PM" : "AM"}`;
}
export const fmtRange = (a: string, b: string) => `${fmt12(a)} - ${fmt12(b)}`;
export const hhmm = (h: number, m: number) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;

/** Parse "YYYY-MM-DD HH:MM:SS" as a local date. */
export function parseDT(s: string): Date {
  const [d, t = "00:00:00"] = s.replace("T", " ").split(" ");
  const [y, mo, da] = d.split("-").map(Number);
  const [h, mi] = t.split(":").map(Number);
  return new Date(y, mo - 1, da, h || 0, mi || 0);
}
export const toSqlDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const fmtDate = (s: string | Date) => {
  const d = typeof s === "string" ? parseDT(s) : s;
  return `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}, ${d.getFullYear()}`;
};
export const fmtTimeOf = (s: string) => fmt12(s.replace("T", " ").split(" ")[1] || "00:00");
export const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

export function timeAgo(s: string): string {
  const diff = Math.max(0, Date.now() - parseDT(s).getTime()) / 60000;
  if (diff < 1) return "Just now";
  if (diff < 60) return `${Math.floor(diff)} min ago`;
  if (diff < 1440) return `${Math.floor(diff / 60)} hr ago`;
  if (diff < 2880) return "Yesterday";
  return fmtDate(s);
}

export function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/** Monday-based week containing `d`, Mon..Sat. */
export function weekDates(d: Date): Date[] {
  const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return DAYS.map((_, i) => new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i));
}

export const forDay = (entries: ClassEntry[], day: string) =>
  entries.filter((e) => e.day === day).sort((a, b) => a.start_time.localeCompare(b.start_time));

export type NextClass = { entry: ClassEntry; state: "ongoing" | "upcoming"; minutes: number; day: string; isToday: boolean };

/** The class happening right now, or the next one to start (this week). */
export function getNextClass(entries: ClassEntry[], now = new Date()): NextClass | null {
  const today = dayKey(now), n = nowMin(now);
  const todays = forDay(entries, today);
  const ongoing = todays.find((e) => toMin(e.start_time) <= n && n < toMin(e.end_time));
  if (ongoing) return { entry: ongoing, state: "ongoing", minutes: toMin(ongoing.end_time) - n, day: today, isToday: true };
  const later = todays.find((e) => toMin(e.start_time) > n);
  if (later) return { entry: later, state: "upcoming", minutes: toMin(later.start_time) - n, day: today, isToday: true };
  for (let i = 1; i <= 7; i++) {
    const d = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
    const list = forDay(entries, d);
    if (list.length) return { entry: list[0], state: "upcoming", minutes: i * 1440 - n + toMin(list[0].start_time), day: d, isToday: false };
  }
  return null;
}

export function minutesLabel(m: number) {
  if (m < 60) return `${m} min`;
  if (m < 1440) return `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ""}`;
  return `${Math.floor(m / 1440)} day${m >= 2880 ? "s" : ""}`;
}

/** Gaps of 30+ minutes between two classes of the same day. */
export function freeSlots(list: ClassEntry[]) {
  const out: { start: string; end: string; after: string }[] = [];
  for (let i = 0; i < list.length - 1; i++) {
    const a = list[i].end_time, b = list[i + 1].start_time;
    if (toMin(b) - toMin(a) >= 30) out.push({ start: a, end: b, after: list[i].id });
  }
  return out;
}

export const REMINDER_LABEL = (m: number) => (m === 0 ? "No reminder" : m === 60 ? "1 hour before" : `${m} minutes before`);
