-- Run ONCE on an existing riphahgo_db (adds banner pictures to the sample events).
-- New installs do not need this: seed.sql already contains it.
USE riphahgo_db;
UPDATE events SET image_url = 'asset:tech'   WHERE title = 'Tech Fest 2026';
UPDATE events SET image_url = 'asset:ai'     WHERE title = 'AI & Machine Learning Seminar';
UPDATE events SET image_url = 'asset:cyber'  WHERE title = 'Cyber Security Awareness Workshop';
UPDATE events SET image_url = 'asset:sports' WHERE title = 'Sports Gala 2026';
UPDATE events SET image_url = 'asset:career' WHERE title = 'Career Fair 2026';
UPDATE events SET image_url = 'asset:arts'   WHERE title = 'Computer Arts Exhibition';
UPDATE events SET image_url = 'asset:hack'   WHERE title LIKE 'Hackathon%';
