-- RiphahGo: floor-aware map update
-- Adds every room from the university's directory board (Wing A / Wing B, Basement / Ground / First floor),
-- joins Wing A and Wing B into one building on the map, and replaces the placeholder building texts.
-- Safe to run more than once. It does NOT delete anything: new rooms are added with INSERT IGNORE and
-- only empty room names are filled in.
USE riphahgo_db;

SET @a = (SELECT id FROM buildings WHERE code = 'A-BLOCK');
SET @b = (SELECT id FROM buildings WHERE code = 'B-BLOCK');

-- 1. Wing A and Wing B side by side, meeting at the central lobby (middle of the map)
UPDATE buildings SET map_x = 12, map_y = 20, map_w = 38, map_h = 17 WHERE code = 'A-BLOCK';
UPDATE buildings SET map_x = 50, map_y = 20, map_w = 38, map_h = 17 WHERE code = 'B-BLOCK';

UPDATE buildings SET description = 'Wing A (left arm) of the main academic building. Rooms A-001 to A-020 are in the Basement, A-101 to A-119 on the Ground Floor and A-201 to A-217 on the First Floor. Use the central lobby stairs or lift to change floors.' WHERE code = 'A-BLOCK';
UPDATE buildings SET description = 'Wing B (right arm) of the main academic building. Rooms B-001 to B-017 are in the Basement, B-101 to B-115 on the Ground Floor, B-201 to B-215 on the First Floor and B-3xx classrooms on the Second Floor. The library (B-110) and cafeteria (B-008) are listed here too.' WHERE code = 'B-BLOCK';
UPDATE buildings SET description = 'Information services and library with reading tables and online journals access.' WHERE code = 'LIBRARY';
UPDATE buildings SET description = 'Cafeteria with a large dining hall for meals, snacks and chai.' WHERE code = 'CAFE';
UPDATE buildings SET description = 'Prayer area for students and staff.' WHERE code = 'MASJID';
UPDATE buildings SET description = 'Reception, bank counter and administration offices.' WHERE code = 'ADMIN';
UPDATE buildings SET description = 'Open sports ground for cricket, football and campus events.' WHERE code = 'SPORTS';
UPDATE buildings SET description = 'Medical centre for first aid and basic care.' WHERE code = 'MEDICAL';
UPDATE buildings SET description = 'Student, faculty and executive parking areas.' WHERE code = 'PARKING';

-- 2. Rooms from the directory board that are not in the database yet
INSERT IGNORE INTO rooms (building_id, code, name, floor_label, floor_no, kind) VALUES
  (@a, 'A-001', 'General Computer Lab', 'Basement', 0, 'lab'),
  (@a, 'A-003', 'Hardware Lab FC', 'Basement', 0, 'lab'),
  (@a, 'A-009', 'Faculty Washroom (Female)', 'Basement', 0, 'washroom'),
  (@a, 'A-010', 'Student Washroom (Female)', 'Basement', 0, 'washroom'),
  (@a, 'A-014', 'Faculty Offices SS-I', 'Basement', 0, 'office'),
  (@a, 'A-017', 'Coordination Office FRAHS', 'Basement', 0, 'office'),
  (@a, 'A-018', 'Faculty Offices SS-II', 'Basement', 0, 'office'),
  (@a, 'A-020', 'Electrical Room', 'Basement', 0, 'service'),
  (@a, 'A-101', 'Admission Office, SSD, F&D, HDS', 'Ground Floor', 1, 'office'),
  (@a, 'A-102', 'Hearing Sciences Lab (SLP)', 'Ground Floor', 1, 'lab'),
  (@a, 'A-103', 'Anatomy Lab', 'Ground Floor', 1, 'lab'),
  (@a, 'A-104', 'Virtual Dissection Lab', 'Ground Floor', 1, 'lab'),
  (@a, 'A-105', 'Kinesiology & Bio-Mechanics Lab', 'Ground Floor', 1, 'lab'),
  (@a, 'A-106', 'Medical Physics / Electro Therapy Lab', 'Ground Floor', 1, 'lab'),
  (@a, 'A-107', 'Faculty Office FRAHS-I', 'Ground Floor', 1, 'office'),
  (@a, 'A-108', 'Washroom', 'Ground Floor', 1, 'washroom'),
  (@a, 'A-109', 'Washroom', 'Ground Floor', 1, 'washroom'),
  (@a, 'A-110', NULL, 'Ground Floor', 1, 'classroom'),
  (@a, 'A-111', 'Exercise & Practice Lab-I', 'Ground Floor', 1, 'lab'),
  (@a, 'A-112', 'Exercise & Practice Lab-II', 'Ground Floor', 1, 'lab'),
  (@a, 'A-113', 'Post Grad & Research Lab', 'Ground Floor', 1, 'lab'),
  (@a, 'A-116', 'Faculty Office FRAHS-II', 'Ground Floor', 1, 'office'),
  (@a, 'A-117', 'Director Campus', 'Ground Floor', 1, 'office'),
  (@a, 'A-118', 'Electrical Room', 'Ground Floor', 1, 'service'),
  (@a, 'A-119', 'CCTV Room', 'Ground Floor', 1, 'service'),
  (@a, 'A-201', 'Principal & HOD Offices', '1st Floor', 2, 'office'),
  (@a, 'A-207', 'Faculty Washroom (Female)', '1st Floor', 2, 'washroom'),
  (@a, 'A-208', 'Student Washroom (Female)', '1st Floor', 2, 'washroom'),
  (@a, 'A-215', 'JRCRS Office', '1st Floor', 2, 'office'),
  (@a, 'A-216', 'Electrical Room', '1st Floor', 2, 'service'),
  (@a, 'A-217', 'Finance Office', '1st Floor', 2, 'office'),
  (@b, 'B-002', 'Faculty Washroom (Female)', 'Basement', 0, 'washroom'),
  (@b, 'B-006', 'Student Washroom (Female)', 'Basement', 0, 'washroom'),
  (@b, 'B-007', 'Student Washroom (Female)', 'Basement', 0, 'washroom'),
  (@b, 'B-010', 'Pump Room', 'Basement', 0, 'service'),
  (@b, 'B-012', 'English Language Lab', 'Basement', 0, 'lab'),
  (@b, 'B-015', 'Coordination Office FC & SS', 'Basement', 0, 'office'),
  (@b, 'B-016', 'Faculty Office FC', 'Basement', 0, 'office'),
  (@b, 'B-017', 'Psychology Testing Lab', 'Basement', 0, 'lab'),
  (@b, 'B-101', 'Conference Room', 'Ground Floor', 1, 'office'),
  (@b, 'B-102', 'Male Guests Washroom', 'Ground Floor', 1, 'washroom'),
  (@b, 'B-103', 'BS HND & BS MLT Lab', 'Ground Floor', 1, 'lab'),
  (@b, 'B-104', 'Physiology Lab', 'Ground Floor', 1, 'lab'),
  (@b, 'B-105', 'Bio-Chemistry Lab', 'Ground Floor', 1, 'lab'),
  (@b, 'B-106', 'Hematology / Molecular Biology Lab', 'Ground Floor', 1, 'lab'),
  (@b, 'B-107', 'Speech & Language Lab', 'Ground Floor', 1, 'lab'),
  (@b, 'B-108', 'Student Washroom (Female)', 'Ground Floor', 1, 'washroom'),
  (@b, 'B-109', 'Faculty Washroom (Female)', 'Ground Floor', 1, 'washroom'),
  (@b, 'B-110', 'Library', 'Ground Floor', 1, 'library'),
  (@b, 'B-113', 'Faculty Office FRAHS-III', 'Ground Floor', 1, 'office'),
  (@b, 'B-114', 'IT Office / Server Room', 'Ground Floor', 1, 'office'),
  (@b, 'B-115', 'Secretariat Office', 'Ground Floor', 1, 'office'),
  (@b, 'B-201', 'HOD Offices', '1st Floor', 2, 'office'),
  (@b, 'B-207', 'Washroom', '1st Floor', 2, 'washroom'),
  (@b, 'B-208', 'Washroom', '1st Floor', 2, 'washroom'),
  (@b, 'B-210', 'Daycare', '1st Floor', 2, 'service'),
  (@b, 'B-211', 'Exam Branch', '1st Floor', 2, 'office'),
  (@b, 'B-212', 'Faculty Offices FRAHS-IV', '1st Floor', 2, 'office'),
  (@b, 'B-215', 'Director RILSM', '1st Floor', 2, 'office');

-- 3. Room names for rooms that already exist (only where the name is still empty)
UPDATE rooms SET name = 'Project Lab FC' WHERE code = 'A-019' AND name IS NULL;
UPDATE rooms SET name = 'Art Room' WHERE code = 'A-210' AND name IS NULL;
UPDATE rooms SET name = 'Programming Lab-I FC' WHERE code = 'A-212' AND name IS NULL;
UPDATE rooms SET name = 'Programming Lab-II FC' WHERE code = 'A-213' AND name IS NULL;
UPDATE rooms SET name = 'Cafeteria' WHERE code = 'B-008' AND name IS NULL;
UPDATE rooms SET name = 'System Lab-I FC' WHERE code = 'B-209' AND name IS NULL;
UPDATE rooms SET name = 'System Lab-II FC' WHERE code = 'B-213' AND name IS NULL;
