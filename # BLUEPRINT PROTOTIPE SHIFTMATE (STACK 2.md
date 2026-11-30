# SHIFTMATE PROTOTYPE BLUEPRINT (2026 SEMIFINAL)

**Project Name:** ShiftMate: Smart Academic Rescheduling and Classroom Coordination Hub  
**Team:** Ikke Nurjanah (Tristan, Dede, Syifa)  
**MVP Scope (as described in the abstract):** 1 faculty (2 departments), 10 classrooms, 4 user roles

---

## 1. CONFIRMED TECH STACK (AS DESCRIBED IN THE ABSTRACT)

- **Frontend and Backend API:** **Next.js (App Router) + JavaScript/TypeScript + Tailwind CSS**, responsive as a PWA for phones and laptops.
- **Database and real-time synchronization:** **PostgreSQL via Supabase**, using _Supabase Realtime_ so schedule and room-status boards update without a page refresh.
- **Priority notifications:** **Firebase Cloud Messaging (FCM)**, or an in-app simulation using a real-time priority banner/toast and Web Audio alarm for a reliable quick demo.
- **Schedule import:** `papaparse` / `xlsx` library for uploading the semester's initial schedule as a CSV file.
- **Hosting:** **Vercel**, with automatic HTTPS and a shareable demo URL.

---

## 2. FEATURE LIST FOR THE FOUR ROLE-BASED USER TYPES

### A. Department Staff / Department Administrator

1. **Semester schedule import (CSV/manual):** Upload the faculty's standard schedule, including courses, classes, lecturers, days, times, and rooms.
2. **Daily change-log dashboard (real time):** Review which classes were rescheduled, cancelled, or moved online that day for administrative records and meeting minutes.
3. **Emergency room lock:** Mark a room as unavailable (for example, due to a faculty meeting) so it is not shown as an available room.

### B. Lecturer (Class Status Initiator)

1. **View today's teaching schedule:** See the classes assigned to the lecturer for the current day.
2. **One-click class status update:** Change a class status to:
   - `ON_TIME` — class is proceeding on time
   - `DELAYED` — class is delayed by 15/30 minutes, with a note
   - `ONLINE` — class has moved online; enter a Zoom/Google Meet link
   - `CANCELLED` — class is cancelled
   - `RESCHEDULED` — class time or room has changed
3. **Conflict-free replacement-room finder:** When `RESCHEDULED` is selected, automatically filter and show **only rooms that are free** during the selected replacement time.

### C. Class Representative (Student Coordinator / Backup Coordinator)

1. Has all regular student features, plus:
2. **Delegated status updates (with lecturer approval):** Update a class status or book a replacement room when the lecturer cannot access the app.
3. **Fallback class schedule entry:** Manually add a class schedule if department staff have not uploaded the semester schedule.

### D. Regular Student (End User)

1. **Priority class notification/alarm:** Receive an instant alert only for classes the student is enrolled in, without disrupting students in other classes.
2. **Today's schedule board:** View the latest status of all classes for the day, with clear status colors and a _Join Online_ button when a class is online.
3. **Live classroom availability (10 rooms):** View the real-time status of all faculty rooms, including whether each is free or occupied by a class/lecturer and until what time.

---

## 3. SYSTEM WORKFLOW (CORE USER FLOW)

```text
[START OF SEMESTER]
Department staff upload the schedule CSV (or the class representative enters classes manually)
        │
        ▼
PostgreSQL stores the standard schedule and 10 classrooms
        │
        ▼
[CLASS DAY — REAL TIME]
Default status: "SCHEDULED" (the room assigned in the schedule is automatically marked "OCCUPIED")
        │
        ├──► (Lecturer is on time) ──► Click "On Time" ──► Status: "ONGOING"
        │
        └──► (Lecturer / class representative makes a last-minute change)
                    │
                    ├──► Select "Cancel / Move Online"
                    │       ├──► Release the original room so it becomes "AVAILABLE"
                    │       └──► Send a priority notification to students in the affected class
                    │
                    └──► Select "Change Time / Room" (for example, 08:00 -> 15:00)
                            │
                            ▼
                  [CONFLICT DETECTION]
                  Query PostgreSQL for the 10 rooms at 15:00
                  Filter: show ONLY rooms not in use by another class
                            │
                            ▼
                  Lecturer/class representative selects one available room (for example, R-204)
                            │
                            ├──► Release the original room (08:00) so it becomes "AVAILABLE"
                            ├──► Mark the new room R-204 (15:00) as "OCCUPIED"
                            ├──► Send a priority notification to students' phones (< 1 minute)
                            └──► Automatically record the change in the department staff dashboard
```

---

## 4. POSTGRESQL / SUPABASE DATABASE SCHEMA (READY TO RUN)

Run this SQL in the **Supabase SQL Editor** to create the tables and seed the initial 10 classrooms:

```sql
-- 1. Users (four roles)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT CHECK (role IN ('admin', 'lecturer', 'komting', 'student')) NOT NULL, -- 'komting' is the legacy internal role key for Class Representative
  department TEXT NOT NULL,
  fcm_token TEXT
);

-- 2. Ten classrooms (MVP scope described in the abstract)
CREATE TABLE rooms (
  id SERIAL PRIMARY KEY,
  room_code TEXT UNIQUE NOT NULL, -- Example: R-201 through R-210
  building TEXT NOT NULL,
  capacity INT DEFAULT 40,
  is_locked BOOLEAN DEFAULT FALSE -- Emergency lock controlled by department staff
);

-- 3. Classes and courses (notifications are scoped by class ID)
CREATE TABLE classes (
  id TEXT PRIMARY KEY, -- Example: 'IF-11-1', 'SI-11-2'
  course_name TEXT NOT NULL,
  class_name TEXT NOT NULL,
  department TEXT NOT NULL,
  lecturer_id UUID REFERENCES users(id),
  default_day TEXT NOT NULL, -- 'Monday', 'Tuesday', etc.
  default_start TIME NOT NULL,
  default_end TIME NOT NULL,
  default_room_id INT REFERENCES rooms(id)
);

-- 4. Student enrollment by class (used to target notifications)
CREATE TABLE class_enrollments (
  id SERIAL PRIMARY KEY,
  student_id UUID REFERENCES users(id),
  class_id TEXT REFERENCES classes(id)
);

-- 5. Daily schedule sessions and administrative change logs
CREATE TABLE schedule_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id TEXT REFERENCES classes(id),
  session_date DATE NOT NULL DEFAULT CURRENT_DATE,
  actual_start TIME NOT NULL,
  actual_end TIME NOT NULL,
  actual_room_id INT REFERENCES rooms(id),
  status TEXT CHECK (status IN ('scheduled', 'ongoing', 'delayed', 'online', 'rescheduled', 'cancelled')) DEFAULT 'scheduled',
  notes TEXT, -- Meeting link or reason for delay
  updated_by TEXT, -- Name of the lecturer/class representative who made the change
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- SEED DATA: 10 faculty classrooms
INSERT INTO rooms (room_code, building, capacity) VALUES
('R-201', 'Building A', 40), ('R-202', 'Building A', 40),
('R-203', 'Building A', 35), ('R-204', 'Building A', 35),
('R-205', 'Building A', 45), ('R-301', 'Building B', 40),
('R-302', 'Building B', 40), ('R-303', 'Building B', 30),
('LAB-1', 'Lab Building', 35), ('LAB-2', 'Lab Building', 35);
```

---

## 5. NEXT.JS FOLDER STRUCTURE AND QUICK START

Run these commands in a terminal to create the proposed project:

```bash
npx create-next-app@latest shiftmate --typescript --tailwind --eslint --app
cd shiftmate
npm install @supabase/supabase-js lucide-react papaparse
npm install -D @types/papaparse
```

Suggested key pages under `src/app/` for a 3–4 day implementation:

```text
src/
├── lib/
│   └── supabase.ts                  # Supabase client connection + Realtime
├── app/
│   ├── page.tsx                     # Login / Quick Role Switcher (four demo roles)
│   ├── dashboard/
│   │   ├── student/page.tsx         # Student: today's schedule + 10 live rooms + alert banner
│   │   ├── class-representative/page.tsx # Class Representative: student features + status updates + schedule entry
│   │   ├── lecturer/page.tsx        # Lecturer: status updates + automatic free-room filtering
│   │   └── admin/page.tsx           # Staff: CSV upload + daily change log + room locks
│   └── api/
│       └── available-rooms/route.ts # SQL-based conflict-free room lookup for a selected time
```

### Tips for a demo video (maximum 2 minutes — November 30, 2026)

Add a **Quick Role Switcher** in the header or on the home page so the 2-minute screen recording can show:

1. **Department staff** viewing the 10 classrooms and change log.
2. **Lecturer** moving a morning class to the afternoon and the system showing only conflict-free rooms.
3. **Student** immediately receiving a priority notification and alarm while the Live Rooms board updates.
