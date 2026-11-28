# 🎓 RiphahGo – Campus Guide

A mobile campus companion app for **Riphah International University** students and faculty. RiphahGo puts your class timetable, an interactive campus map, faculty directory, events, a lost & found board and in-app chat in one place.

Built with **React Native (Expo)** on the front end and **Node.js + Express + MySQL** on the back end.

---

## ✨ Features

- **Authentication** – sign up / log in with email, optional Google sign-in, forgot-password with reset code, onboarding flow
- **Class schedule** – timetable by program and semester, plus add / edit / delete your own classes
- **Class rescheduling** – faculty can move a class to a free slot; students and faculty see the changes and get notified
- **Campus map** – buildings, floor maps and photos, room search and directions
- **Faculty directory** – browse faculty profiles and find who teaches what
- **Events & news** – campus events and announcements, mark interest, bookmark favourites
- **Lost & Found** – report lost or found items with photos; admins verify reports
- **Chat** – direct messaging between users
- **Notifications** – in-app notifications with per-user settings
- **Admin panel** – stats, pending Lost & Found reports, create events and announcements
- **Light / dark mode**

---

## 🧰 Tech Stack

| Layer    | Technology                                                   |
| -------- | ------------------------------------------------------------ |
| Mobile   | Expo (React Native 0.88, React 19), Expo Router, TypeScript  |
| Backend  | Node.js, Express 4, `mysql2`, `dotenv`, `cors`               |
| Database | MySQL / MariaDB (works great with XAMPP)                     |
| Auth     | HS256 JWT + scrypt password hashing (Node built-in `crypto`) |

---

## 📁 Project Structure

```
RiphahGo
├── frontend/                 Expo / React Native app
│   └── src
│       ├── app/              Route files (thin wrappers) + tab bar
│       ├── screens/          All screens, one folder per feature
│       │   ├── auth/  home/  schedule/  map/  faculty/  events/
│       │   └── lostfound/  chat/  notifications/  profile/  admin/
│       ├── components/       Reusable UI (cards, floor maps, gallery…)
│       ├── services/         API client, config, types
│       ├── context/          Auth state
│       ├── hooks/            Data-loading helpers
│       ├── theme/            Colours and dark mode
│       ├── constants/        Campus / floor-plan / event data
│       └── utils/            Time helpers, image picker, directions
├── backend/                  Express REST API
│   ├── controllers/          Auth, timetable, campus, events, lost & found, chat…
│   ├── routes/               All routes, mounted at /api
│   ├── middleware/           Auth + error handling
│   ├── utils/                Auth/JWT, slot finder, faculty matching, notifications
│   ├── scripts/import-db.js  One-command database setup
│   └── server.js
└── database/                 SQL schema, seed data and update scripts
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (LTS)
- MySQL or MariaDB (e.g. [XAMPP](https://www.apachefriends.org/))
- Android Studio / an Android device (the app uses a custom dev client), or Xcode for iOS

### 1. Clone the repo

```bash
git clone https://github.com/<your-username>/RiphahGo.git
cd RiphahGo
```

### 2. Set up the backend

Start MySQL (in XAMPP, click **Start** next to MySQL), then:

```bash
cd backend
npm install
cp .env.example .env      # on Windows: copy .env.example .env
```

Edit `backend/.env`:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=riphahgo_db
DB_PORT=3306
PORT=5000
JWT_SECRET=change-this-to-a-long-random-string
GOOGLE_WEB_CLIENT_ID=            # optional, for Google sign-in
DEV_RETURN_RESET_CODE=true       # dev only – returns the reset code in the API response
```

Create the database and load the sample data:

```bash
node scripts/import-db.js
```

This runs `database/riphahgo_db.sql` (schema) and `database/seed.sql` (programs, timetable, buildings, rooms, faculty, events, demo users).

**Optional extra SQL** (import via phpMyAdmin or the MySQL CLI; all are safe to re-run):

| File                             | What it does                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------- |
| `database/class_reschedules.sql` | Creates the table needed for the **class rescheduling** feature                       |
| `database/faculty_demo.sql`      | Adds a demo faculty account (`demo.faculty@riphah.edu.pk`)                            |
| `database/map_update.sql`        | Adds every room from the campus directory board and merges Wing A / Wing B on the map |

Start the API:

```bash
npm start          # or: npm run dev  (auto-reload with nodemon)
```

Check it's alive: <http://localhost:5000/api/health>

### 3. Set up the app

In a second terminal:

```bash
cd frontend
npm install
npx expo run:android            # first time only – builds the dev client
npx expo start --dev-client -c  # every time after that
```

The app finds the backend automatically on your local network (port `5000`). Android emulator uses `10.0.2.2`; iOS simulator and web use `localhost`.

For a deployed backend, create `frontend/.env`:

```env
EXPO_PUBLIC_API_URL=https://your-api.example.com
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your-google-web-client-id   # optional
```

---

## 🔑 Demo Accounts

| Role    | Email                        | Password                                     |
| ------- | ---------------------------- | -------------------------------------------- |
| Student | `demo.student@riphah.edu.pk` | `Riphah@123`                                 |
| Admin   | `admin@riphah.edu.pk`        | `Admin@123`                                  |
| Faculty | `demo.faculty@riphah.edu.pk` | `Riphah@123` _(requires `faculty_demo.sql`)_ |

> These are sample credentials for local development only. Change them before any real deployment.

---

## 🔌 API Overview

All endpoints live under `/api`. Protected routes expect an `Authorization: Bearer <token>` header.

| Area          | Endpoints                                                                                                              |
| ------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Auth          | `POST /auth/register`, `/auth/login`, `/auth/google`, `/auth/forgot-password`, `/auth/reset-password` · `GET /auth/me` |
| Profile       | `PUT /users/me`, `/users/me/settings`, `/users/me/password`                                                            |
| Schedule      | `GET /programs`, `/timetable`, `/schedule/me`, `/schedule/changes` · CRUD on `/classes`                                |
| Rescheduling  | `GET /reschedule/slots` · `POST /reschedule` · `DELETE /reschedule/:id`                                                |
| Campus        | `GET /buildings`, `/rooms`, `/faculty`, `/faculty/match` (+ `/:id` / `/:code` detail routes)                           |
| Events        | `GET /events`, `/announcements`, `/bookmarks` · `POST /events/:id/interest`, `/bookmarks/toggle`                       |
| Lost & Found  | `GET/POST /lost-found` · `PATCH /lost-found/:id/status` · `PATCH /lost-found/:id/verify` (admin)                       |
| Chat          | `POST /chat/start` · `GET /chat`, `/chat/:id`, `/chat/:id/messages` · `POST /chat/:id/messages`                        |
| Notifications | `GET /notifications`, `/notifications/unread-count` · `POST /notifications/read`                                       |
| Admin         | `GET /admin/stats`, `/admin/reports/pending` · `POST/DELETE /events`, `POST /announcements`                            |

---

## 🗄️ Database

Main tables: `programs`, `buildings`, `building_facilities`, `rooms`, `users`, `password_resets`, `faculty`, `timetable_entries`, `user_classes`, `events`, `event_interests`, `announcements`, `bookmarks`, `lost_items`, `conversations`, `messages`, `notifications` (+ `class_reschedules` from the optional script).

---

## 🛣️ Possible Next Steps

- Real-time chat (WebSockets) instead of polling
- Email delivery for password-reset codes
- iOS build and App Store / Play Store release
- Automated tests and CI

---

## 🤝 Contributing

Issues and pull requests are welcome. Fork the repo, create a feature branch, and open a PR describing your change.

## 📄 License

Add a license of your choice (e.g. MIT) as a `LICENSE` file in the repo root.

## 👤 Author

**<Your Name>** – [@your-github-username](https://github.com/your-github-username)

Built for the Riphah International University community.
