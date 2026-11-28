-- RiphahGo: demo FACULTY account (to try "faculty sees the classes they teach")
-- Login: demo.faculty@riphah.edu.pk  /  Riphah@123
-- The account is called "Hafiza Tahira", a name that is in the faculty list, so her teaching classes show up.
-- Safe to run more than once.
USE riphahgo_db;

INSERT INTO users (full_name, student_id, email, password_hash, role, program_id, semester, created_at)
SELECT 'Hafiza Tahira', 'EMP-2026-001', 'demo.faculty@riphah.edu.pk', 'scrypt$l2BhbfebtHcm3SGS73RnTQ==$sBSxZSA/co+E1JoBtzv/77ORhUwhx+zJe51yviCE/m+RaAo446vO0hPhiSU0w/LGaaiJl/bbhU5vHkcBgaRZcQ==', 'faculty', NULL, NULL, NOW()
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'demo.faculty@riphah.edu.pk');
