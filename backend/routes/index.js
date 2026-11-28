// =============================================================
// RiphahGo - All API routes (mounted at /api)
// =============================================================
const express = require('express');
const router = express.Router();
const { authRequired, authOptional, adminOnly } = require('../middleware/auth');

const auth = require('../controllers/authController');
const users = require('../controllers/userController');
const tt = require('../controllers/timetableController');
const campus = require('../controllers/campusController');
const content = require('../controllers/contentController');
const lf = require('../controllers/lostFoundController');
const chat = require('../controllers/chatController');
const misc = require('../controllers/miscController');
const reschedule = require('../controllers/rescheduleController');

// ---- Auth
router.post('/auth/register', auth.register);
router.post('/auth/login', auth.login);
router.post('/auth/google', auth.googleLogin);
router.post('/auth/forgot-password', auth.forgotPassword);
router.post('/auth/reset-password', auth.resetPassword);
router.get('/auth/me', authRequired, auth.me);

// ---- Profile & settings
router.put('/users/me', authRequired, users.updateProfile);
router.put('/users/me/settings', authRequired, users.updateSettings);
router.put('/users/me/password', authRequired, users.changePassword);

// ---- Programs / timetable / schedule
router.get('/programs', tt.getPrograms);
router.get('/timetable', tt.getTimetable);
router.get('/schedule/me', authRequired, tt.getMySchedule);
router.get('/classes', authRequired, tt.listClasses);
router.post('/classes', authRequired, tt.createClass);
router.get('/classes/:id', authRequired, tt.getClass);
router.put('/classes/:id', authRequired, tt.updateClass);
router.delete('/classes/:id', authRequired, tt.deleteClass);

// ---- Campus
router.get('/buildings', campus.listBuildings);
router.get('/buildings/:id', campus.getBuilding);
router.get('/rooms', campus.searchRooms);
router.get('/rooms/:code', campus.getRoom);
router.get('/faculty', campus.listFaculty);
router.get('/faculty/match', campus.matchFaculty);
router.get('/faculty/:id', authOptional, campus.getFaculty);

// ---- Reschedule a class (faculty) + see class changes (students and faculty)
router.get('/reschedule/slots', authRequired, reschedule.getSlots);
router.post('/reschedule', authRequired, reschedule.createReschedule);
router.delete('/reschedule/:id', authRequired, reschedule.cancelReschedule);
router.get('/schedule/changes', authRequired, reschedule.listChanges);

// ---- Events / news / bookmarks
router.get('/events', authOptional, content.listEvents);
router.get('/events/:id', authOptional, content.getEvent);
router.post('/events/:id/interest', authRequired, content.toggleInterest);
router.post('/events', authRequired, adminOnly, content.createEvent);
router.delete('/events/:id', authRequired, adminOnly, content.deleteEvent);
router.get('/announcements', content.listAnnouncements);
router.post('/announcements', authRequired, adminOnly, content.createAnnouncement);
router.get('/bookmarks', authRequired, content.listBookmarks);
router.post('/bookmarks/toggle', authRequired, content.toggleBookmark);

// ---- Lost & found + chat
router.get('/lost-found', authRequired, lf.listItems);
router.post('/lost-found', authRequired, lf.createItem);
router.get('/lost-found/:id', authRequired, lf.getItem);
router.patch('/lost-found/:id/status', authRequired, lf.updateStatus);
router.patch('/lost-found/:id/verify', authRequired, adminOnly, lf.verifyItem);
router.delete('/lost-found/:id', authRequired, lf.deleteItem);

router.post('/chat/start', authRequired, chat.startConversation);
router.get('/chat', authRequired, chat.listConversations);
router.get('/chat/:id', authRequired, chat.getConversation);
router.get('/chat/:id/messages', authRequired, chat.getMessages);
router.post('/chat/:id/messages', authRequired, chat.sendMessage);

// ---- Notifications
router.get('/notifications', authRequired, misc.listNotifications);
router.get('/notifications/unread-count', authRequired, misc.unreadCount);
router.post('/notifications/read', authRequired, misc.markRead);

// ---- Admin
router.get('/admin/stats', authRequired, adminOnly, misc.adminStats);
router.get('/admin/reports/pending', authRequired, adminOnly, misc.pendingReports);

module.exports = router;
