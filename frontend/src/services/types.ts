export type Role = "student" | "faculty" | "admin";

export type User = {
  id: number;
  full_name: string;
  student_id: string | null;
  email: string;
  role: Role;
  program_id: number | null;
  semester: number | null;
  phone: string | null;
  avatar_url: string | null;
  notif_class: number;
  notif_events: number;
  notif_lostfound: number;
  language: string;
  dark_mode: number;
  program_code: string | null;
  program_short: string | null;
  program_name: string | null;
};

export type Program = { id: number; code: string; short_code: string; name: string; department: string; semesters: number[] };

export type Day = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat";

export type ClassEntry = {
  id: string;
  source: "timetable" | "custom";
  class_id?: number;
  course_name: string;
  course_code?: string | null;
  day: Day;
  start_time: string; // "HH:MM"
  end_time: string;
  room: string;
  room_name: string | null;
  floor: string | null;
  building_id: number | null;
  building_name: string | null;
  is_lab: boolean;
  instructor: string | null;
  faculty_id: number | null;
  program_id?: number | null;
  semester?: number | null;
  program_short?: string | null;
  color?: string;
  reminder_minutes?: number;
};

export type UserClass = {
  id: number;
  course_name: string;
  course_code: string | null;
  instructor: string | null;
  room: string | null;
  days: Day[];
  start_time: string;
  end_time: string;
  color: string;
  reminder_minutes: number;
};

export type Building = {
  id: number; code: string; name: string; category: string; tagline: string | null; description: string | null;
  opening_hours: string | null; map_x: number | string; map_y: number | string; map_w: number | string; map_h: number | string;
  image_url: string | null; is_placeholder: number; room_count?: number;
};
export type BuildingDetail = Building & {
  facilities: { name: string; icon: string }[];
  floors: { floor_label: string; floor_no: number; rooms: { code: string; name: string | null; kind: string }[] }[];
  departments: string[];
};
export type RoomInfo = {
  code: string; name: string | null; floor_label: string; floor_no: number; kind: string; building_id: number; building_name: string;
  schedule: ClassEntry[];
};

export type Faculty = {
  id: number; name: string; designation: string; program_id: number | null; program_short: string | null; program_name: string | null;
  email: string | null; phone: string | null; building_id: number | null; building_name: string | null;
  office_location: string | null; office_hours: string | null; research_interests: string | null; avatar_url: string | null; cabin_verified: number;
};
export type FacultyDetail = Faculty & {
  courses: { course_name: string; short_code: string; semester: number }[];
  slots: ClassEntry[];
  bookmarked: boolean;
};

export type EventCategory = "seminar" | "sports" | "society" | "career";
export type EventItem = {
  id: number; title: string; category: EventCategory; description: string; venue: string; organizer: string | null;
  start_at: string; end_at: string; theme_color: string; image_url: string | null;
  interested_count: number; is_interested: boolean; is_bookmarked: boolean;
};
export type Announcement = { id: number; title: string; body: string; category: string; pinned: boolean; created_at: string };

export type LostKind = "lost" | "found";
export type LostStatus = "pending" | "open" | "claimed" | "returned" | "rejected";
export type LostCategory = "wallet" | "id_card" | "keys" | "electronics" | "bag" | "books" | "other";
export type LostItem = {
  id: number; user_id: number; kind: LostKind; title: string; category: LostCategory; description: string;
  location_text: string | null; building_id: number | null; building_name: string | null; occurred_at: string;
  contact_pref: "chat" | "phone"; phone: string | null; image_url: string | null; status: LostStatus; created_at: string;
  poster_name: string; is_mine: boolean;
  my_conversation_id?: number | null; conversation_count?: number;
};

export type Conversation = {
  id: number; item_id: number; item_title: string; item_kind: LostKind; item_image: string | null;
  other_id: number; other_name: string; last_body: string | null; last_at: string | null; unread: number;
};
export type ConversationDetail = {
  id: number; item_id: number; item_title: string; item_kind: LostKind; item_status: LostStatus; item_image: string | null;
  other_user: { id: number; full_name: string; avatar_url: string | null }; my_id: number;
};
export type Message = { id: number; sender_id: number; body: string | null; image_url: string | null; created_at: string };

export type AppNotification = {
  id: number; type: "event" | "announcement" | "lostfound" | "class" | "schedule"; title: string; body: string | null;
  ref_type: "event" | "announcement" | "lost" | "chat" | "reschedule" | null; ref_id: number | null; is_read: boolean; created_at: string;
};
/** A class that was moved to another date / time by its teacher. */
export type ClassChange = {
  id: number; course_name: string; faculty_name: string; reason: string | null; program_short: string | null; semester: number;
  original_date: string; original_day: string; original_start: string; original_end: string; original_room: string;
  new_date: string; new_day: string; new_start: string; new_end: string; new_room: string;
};
export type AdminStats = { total_events: number; upcoming_events: number; pending_reports: number; active_users: number; total_reports: number };
