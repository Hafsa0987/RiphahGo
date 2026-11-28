-- Adds a Water Bottle and a Geometry Box to Lost & Found.
-- Safe to run more than once and does NOT delete anything: each item is only added if it is not there yet.
USE riphahgo_db;

INSERT INTO lost_items (user_id, kind, title, category, description, location_text, building_id, occurred_at, contact_pref, phone, image_url, status, created_at)
SELECT 4, 'found', 'Glass Water Bottle', 'other',
       'Clear glass water bottle with a steel cap, left on a table in the cafeteria.',
       'Cafeteria', 4, NOW() - INTERVAL 6 HOUR, 'chat', NULL, NULL, 'open', NOW() - INTERVAL 5 HOUR
WHERE NOT EXISTS (SELECT 1 FROM lost_items WHERE title = 'Glass Water Bottle');

INSERT INTO lost_items (user_id, kind, title, category, description, location_text, building_id, occurred_at, contact_pref, phone, image_url, status, created_at)
SELECT 3, 'lost', 'Pink Geometry Box', 'other',
       'Pink zipper pouch with pens, pencils and a geometry set inside. Lost after class.',
       'A Block', 1, NOW() - INTERVAL 1 DAY, 'chat', NULL, NULL, 'open', NOW() - INTERVAL 23 HOUR
WHERE NOT EXISTS (SELECT 1 FROM lost_items WHERE title = 'Pink Geometry Box');

-- Make the iPhone item match its picture (a green iPhone with no case).
-- Safe to run again: it only changes the row that still has the old title.
UPDATE lost_items
SET title = 'Green iPhone',
    description = 'Green iPhone with a dual camera and no case. Last seen in B-202.'
WHERE title = 'iPhone 14';
