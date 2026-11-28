-- RiphahGo: faculty can move ("reschedule") a class to another date/time
-- Run once in phpMyAdmin: select riphahgo_db -> Import. Safe to run again (it only creates the table if it is missing).
USE riphahgo_db;

CREATE TABLE IF NOT EXISTS class_reschedules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  entry_id INT NOT NULL,                      -- the timetable entry (weekly class) that is being moved
  faculty_id INT NOT NULL,
  program_id INT NOT NULL,
  semester TINYINT NOT NULL,
  course_name VARCHAR(160) NOT NULL,
  original_date DATE NOT NULL,                -- the date of the class that is moved
  original_start TIME NOT NULL,
  original_end TIME NOT NULL,
  original_room VARCHAR(20) NOT NULL,
  new_date DATE NOT NULL,
  new_start TIME NOT NULL,
  new_end TIME NOT NULL,
  new_room VARCHAR(20) NOT NULL,
  reason VARCHAR(200) DEFAULT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'active',   -- active | cancelled
  created_at DATETIME NOT NULL,
  INDEX idx_rs_program (program_id, semester, new_date),
  INDEX idx_rs_faculty (faculty_id, new_date),
  INDEX idx_rs_entry (entry_id, original_date)
);
