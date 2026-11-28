-- ============================================================
-- RiphahGo Campus Guide - Database Schema (MySQL 8+)
-- Faculty of Computing - Riphah International University (GGC)
-- Run:  mysql -u root -p < database/riphahgo_db.sql
--       mysql -u root -p riphahgo_db < database/seed.sql
-- ============================================================

DROP DATABASE IF EXISTS riphahgo_db;
CREATE DATABASE riphahgo_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE riphahgo_db;

-- 1. PROGRAMS (the 5 Faculty of Computing degree programs / departments)
CREATE TABLE programs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(10) NOT NULL,
  short_code VARCHAR(5) NOT NULL,
  name VARCHAR(120) NOT NULL,
  department VARCHAR(120) NOT NULL,
  UNIQUE KEY uq_programs_code (code)
);

-- 2. BUILDINGS / PLACES ON CAMPUS
CREATE TABLE buildings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(20) NOT NULL,
  tagline VARCHAR(200) DEFAULT NULL,
  description TEXT,
  opening_hours VARCHAR(100) DEFAULT NULL,
  map_x DECIMAL(5,2) NOT NULL DEFAULT 50,
  map_y DECIMAL(5,2) NOT NULL DEFAULT 50,
  map_w DECIMAL(5,2) NOT NULL DEFAULT 12,
  map_h DECIMAL(5,2) NOT NULL DEFAULT 10,
  image_url VARCHAR(500) DEFAULT NULL,
  is_placeholder TINYINT(1) NOT NULL DEFAULT 1,
  UNIQUE KEY uq_buildings_code (code),
  INDEX idx_buildings_category (category)
);

CREATE TABLE building_facilities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  building_id INT NOT NULL,
  name VARCHAR(80) NOT NULL,
  icon VARCHAR(40) NOT NULL DEFAULT 'checkmark-circle-outline',
  FOREIGN KEY (building_id) REFERENCES buildings(id) ON DELETE CASCADE
);

-- 3. ROOMS (classrooms + labs; derived from the timetable)
CREATE TABLE rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  building_id INT NOT NULL,
  code VARCHAR(20) NOT NULL,
  name VARCHAR(100) DEFAULT NULL,
  floor_label VARCHAR(30) NOT NULL,
  floor_no TINYINT NOT NULL DEFAULT 0,
  kind VARCHAR(20) NOT NULL DEFAULT 'classroom',
  UNIQUE KEY uq_rooms_code (code),
  INDEX idx_rooms_building (building_id),
  FOREIGN KEY (building_id) REFERENCES buildings(id) ON DELETE CASCADE
);

-- 4. USERS
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  student_id VARCHAR(30) DEFAULT NULL,
  email VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) DEFAULT NULL,
  google_id VARCHAR(100) DEFAULT NULL,
  role VARCHAR(10) NOT NULL DEFAULT 'student',
  program_id INT DEFAULT NULL,
  semester TINYINT DEFAULT NULL,
  phone VARCHAR(25) DEFAULT NULL,
  avatar_url VARCHAR(500) DEFAULT NULL,
  notif_class TINYINT(1) NOT NULL DEFAULT 1,
  notif_events TINYINT(1) NOT NULL DEFAULT 1,
  notif_lostfound TINYINT(1) NOT NULL DEFAULT 1,
  language VARCHAR(20) NOT NULL DEFAULT 'English',
  dark_mode TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  UNIQUE KEY uq_users_email (email),
  INDEX idx_users_student (student_id),
  FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE SET NULL
);

CREATE TABLE password_resets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  code_hash VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  used TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 5. FACULTY MEMBERS (teachers)
CREATE TABLE faculty (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  designation VARCHAR(80) NOT NULL DEFAULT 'Lecturer',
  program_id INT DEFAULT NULL,
  email VARCHAR(150) DEFAULT NULL,
  phone VARCHAR(30) DEFAULT NULL,
  building_id INT DEFAULT NULL,
  office_location VARCHAR(120) DEFAULT NULL,
  office_hours VARCHAR(120) DEFAULT NULL,
  research_interests VARCHAR(255) DEFAULT NULL,
  avatar_url VARCHAR(500) DEFAULT NULL,
  cabin_verified TINYINT(1) NOT NULL DEFAULT 0,
  INDEX idx_faculty_name (name),
  FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE SET NULL,
  FOREIGN KEY (building_id) REFERENCES buildings(id) ON DELETE SET NULL
);

-- 6. TIMETABLE (official Fall-2026 timetable, one row per class slot)
CREATE TABLE timetable_entries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  program_id INT NOT NULL,
  semester TINYINT NOT NULL,
  course_name VARCHAR(160) NOT NULL,
  day VARCHAR(3) NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  room_code VARCHAR(20) NOT NULL,
  is_lab TINYINT(1) NOT NULL DEFAULT 0,
  instructor_name VARCHAR(120) DEFAULT NULL,
  faculty_id INT DEFAULT NULL,
  INDEX idx_tt_lookup (program_id, semester, day),
  INDEX idx_tt_faculty (faculty_id),
  FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE CASCADE,
  FOREIGN KEY (faculty_id) REFERENCES faculty(id) ON DELETE SET NULL
);

-- 7. CLASSES ADDED BY THE USER (extra classes / personal schedule)
CREATE TABLE user_classes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  course_name VARCHAR(160) NOT NULL,
  course_code VARCHAR(30) DEFAULT NULL,
  instructor VARCHAR(120) DEFAULT NULL,
  room VARCHAR(30) DEFAULT NULL,
  days VARCHAR(30) NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  color VARCHAR(10) NOT NULL DEFAULT '#1272EA',
  reminder_minutes INT NOT NULL DEFAULT 30,
  INDEX idx_uc_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 8. EVENTS & NEWS
CREATE TABLE events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  category VARCHAR(20) NOT NULL,
  description TEXT,
  venue VARCHAR(160) NOT NULL,
  organizer VARCHAR(120) DEFAULT NULL,
  start_at DATETIME NOT NULL,
  end_at DATETIME NOT NULL,
  theme_color VARCHAR(10) NOT NULL DEFAULT '#1272EA',
  image_url VARCHAR(500) DEFAULT NULL,
  created_by INT DEFAULT NULL,
  created_at DATETIME NOT NULL,
  INDEX idx_events_start (start_at)
);

CREATE TABLE event_interests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_id INT NOT NULL,
  user_id INT NOT NULL,
  UNIQUE KEY uq_event_interest (event_id, user_id),
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE announcements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  body TEXT NOT NULL,
  category VARCHAR(30) NOT NULL DEFAULT 'General',
  pinned TINYINT(1) NOT NULL DEFAULT 0,
  created_by INT DEFAULT NULL,
  created_at DATETIME NOT NULL
);

CREATE TABLE bookmarks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  ref_type VARCHAR(15) NOT NULL,
  ref_id INT NOT NULL,
  created_at DATETIME NOT NULL,
  UNIQUE KEY uq_bookmark (user_id, ref_type, ref_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 9. LOST & FOUND
CREATE TABLE lost_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  kind VARCHAR(5) NOT NULL,
  title VARCHAR(120) NOT NULL,
  category VARCHAR(20) NOT NULL,
  description TEXT,
  location_text VARCHAR(160) DEFAULT NULL,
  building_id INT DEFAULT NULL,
  occurred_at DATETIME NOT NULL,
  contact_pref VARCHAR(10) NOT NULL DEFAULT 'chat',
  phone VARCHAR(25) DEFAULT NULL,
  image_url VARCHAR(500) DEFAULT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL,
  INDEX idx_li_status (status, kind),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (building_id) REFERENCES buildings(id) ON DELETE SET NULL
);

-- 10. IN-APP CHAT (between the person who posted an item and the person who contacts them)
CREATE TABLE conversations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  item_id INT NOT NULL,
  owner_id INT NOT NULL,
  other_id INT NOT NULL,
  created_at DATETIME NOT NULL,
  UNIQUE KEY uq_conversation (item_id, other_id),
  FOREIGN KEY (item_id) REFERENCES lost_items(id) ON DELETE CASCADE,
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (other_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  conversation_id INT NOT NULL,
  sender_id INT NOT NULL,
  body TEXT,
  image_url VARCHAR(500) DEFAULT NULL,
  created_at DATETIME NOT NULL,
  read_at DATETIME DEFAULT NULL,
  INDEX idx_msg_conv (conversation_id, id),
  FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 11. NOTIFICATIONS
CREATE TABLE notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  type VARCHAR(20) NOT NULL,
  title VARCHAR(160) NOT NULL,
  body VARCHAR(255) DEFAULT NULL,
  ref_type VARCHAR(15) DEFAULT NULL,
  ref_id INT DEFAULT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  INDEX idx_notif_user (user_id, is_read),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
