# ShiftMate

**ShiftMate: Smart Academic Rescheduling and Classroom Coordination Hub** is a role-based prototype for coordinating class schedule changes and classroom availability in the Faculty of Computer Science.

The current MVP demo models one faculty, two departments (IF and SI), ten classrooms, and four user roles. It focuses on making schedule changes visible to affected students and preventing room conflicts.

> **Prototype scope:** this repository currently runs its ShiftMate workflows with seeded demo data and browser `localStorage`. The login is not real authentication, and updates are not synchronized through a production multi-user backend or push-notification service.

## Relationship to the Original Blueprint

The original planning document is [# BLUEPRINT PROTOTIPE SHIFTMATE (STACK 2.md](<./%23%20BLUEPRINT%20PROTOTIPE%20SHIFTMATE%20%28STACK%202.md>). Keep it as the project proposal and product vision. It describes an intended Next.js, Supabase Realtime, and Firebase Cloud Messaging solution; those technologies and production workflows are not what this repository currently runs.

Use this README as the reference for the implemented system and current setup. Treat blueprint details that differ from this README or the source code as proposed future scope, not as available application behavior.

## System at a Glance

```text
Browser
  ├─ TanStack Router pages
  ├─ React components and ShiftMate context
  ├─ Schedule/room validation and demo clock
  └─ localStorage: shiftmate-demo-v1
           │
           └─ Saved in this browser; shared between tabs through the Storage event

Vite development server  ──>  local development
Vite + Nitro (Vercel preset) ──>  production build/deployment
```

The app's schedule, rooms, alerts, and logs are managed by the client-side state in `src/lib/shiftmate/store.tsx`. `src/lib/shiftmate/seed.ts` supplies the initial data. `src/lib/shiftmate/logic.ts` contains the status, room availability, collision, import, and update rules.

The repository also contains pre-wired authentication and database infrastructure, but the ShiftMate demo state described here does not currently use it as its schedule database. A `DATABASE_URL` alone does not turn the demo workflows into multi-user persistence.

## Technology Stack

| Layer                            | Technology                             | Use in this project                                                          |
| -------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------- |
| UI                               | React 19, TypeScript                   | Role dashboards and interactive controls                                     |
| Routing                          | TanStack Start and TanStack Router     | Login and role-specific dashboard routes                                     |
| Styling                          | Tailwind CSS v4                        | Responsive layout and design tokens                                          |
| Development/build                | Vite 8                                 | Local dev server and production bundling                                     |
| Server/deployment adapter        | Nitro with the Vercel preset           | Production server output and platform middleware                             |
| Demo state                       | React Context + browser `localStorage` | Schedule, rooms, role, alerts, and logs                                      |
| Optional database infrastructure | PGlite and `pg`                        | Pre-wired infrastructure; not the source of the current ShiftMate demo state |
| Hosting target                   | Vercel                                 | Deployment target configured by the Vite/Nitro setup                         |

## Roles and Capabilities

### Student

- Sees the schedule for class `IF-11.1`.
- Sees the status and time/room for each class.
- Receives in-app priority alert banners and notification entries for `IF-11.1` changes.
- Can open the online meeting link when a class is online.
- Can view and filter Live Rooms.

### Lecturer

- Manages the seeded lecturer-assigned courses (currently Algorithms and Computer Graphics).
- Can mark a class on time, delayed, online, cancelled, or rescheduled.
- Must provide a meeting URL to switch a class online.
- Can choose a replacement time and a room that is both unlocked and conflict-free.

### Class Representative (Student Coordinator)

- Manages the seeded `IF-11.1` courses.
- Can update class statuses using the same validation rules as a lecturer.
- Can add a single class through the manual import form.
- Can view Live Rooms.

The UI uses **Class Representative (Student Coordinator)**. The existing internal role key and dashboard URL remain `komting` for compatibility with the current demo data and routes.

### Department Staff/Admin

- Can import schedule rows from a CSV file or the built-in demo preset.
- Can lock/unlock rooms for a faculty meeting.
- Can inspect the schedule adjustment and import logs.

The current login screen is a prototype role selector, not an identity or authorization boundary. Quick Demo Access opens a selected role directly. The normal demo login accepts any non-empty ID and password and infers a role from the ID text; this must not be used to protect real data.

## Main User Flows

### 1. Entering the demo

```text
Home/login
  → Choose Student, Class Representative, Lecturer, or Staff
  → Open that role's dashboard route
  → Continue switching roles from the dashboard role bar
```

Dashboard routes:

| Role     | Route                 |
| -------- | --------------------- |
| Student  | `/dashboard/student`  |
| Class Representative | `/dashboard/komting` |
| Lecturer | `/dashboard/lecturer` |
| Staff    | `/dashboard/admin`    |

### 2. Updating a class

```text
Lecturer or Class Representative selects a managed course
  → Select a status
  → If Online: enter a meeting URL
  → If Rescheduled: choose a time and replacement room
  → Submit the update
  → Validate course ownership, room lock, time, and room conflicts
  → On success: update demo state, add an admin log, and add an IF-11.1 alert
  → Student schedule/alerts and Live Rooms reflect the new state
```

The rescheduling check excludes the course being changed, ignores courses that no longer hold a room (online or cancelled), rejects locked rooms, and prevents overlapping bookings. If validation fails, the update is not applied and the form displays the reason.

Priority alerts are in-app demo records. The app plays a short browser audio chime when an update creates an alert. It does not currently send Firebase, email, SMS, or operating-system push notifications.

### 3. Importing schedules

```text
Staff selects Import Semester CSV (or Load preset)
  → Read rows: course, class, department, lecturer, start, end, room
  → Validate time format, duplicate course, room existence/lock, and overlap
  → Add valid rows; report rejected rows
  → Add an import log and, for IF-11.1, an in-app alert
```

The Class Representative's manual import form adds one course at a time and checks room availability for the selected slot. A room value of `online` creates an online class without a physical room.

### 4. Locking a room

```text
Staff opens Room Lock Control
  → Toggle a room
  → Update that room's locked state
  → Write an admin log and show a confirmation toast
  → Exclude the locked room from Live Rooms availability and rescheduling choices
```

### 5. Viewing schedules and rooms

- The demo clock begins at **10:45** and advances by one minute after a successful schedule/import/room-lock change. It is not the device's live clock.
- Student schedule cards are limited to `IF-11.1`.
- Live Rooms displays ten rooms: `R-201`–`R-205`, `LAB-1`, `LAB-2`, and `R-301`–`R-303`.
- A room can appear as occupied, booked, available, or locked based on the demo clock, schedule, and lock state.

## Data Model

The client-side demo state is represented by:

```text
AppState
  role: student | komting | lecturer | staff | null
  demoMinutes: number
  courses: Course[]
  rooms: Room[]
  logs: LogEntry[]
  alerts: AlertItem[]
```

Each course stores its original and current time/room, status, class code, lecturer, and the roles allowed to manage it. Room lock state is stored per room. Logs and alerts are prepended when supported operations succeed.

The storage key is `shiftmate-demo-v1`. Data is local to the browser profile and origin. It survives refreshes in that browser, and other open tabs on the same origin can receive updates through the browser `storage` event. It is not shared between different users, devices, or browsers. **Reset demo** restores the seed data while keeping the currently selected role.

### Seed data

- Ten rooms across the faculty.
- Sample classes including Algorithms, Database Systems, Web Programming, Data Structures, Network Practicum, IS Seminar, and Computer Graphics.
- An initial Algorithms reschedule and a Web Programming online change to demonstrate alerts and logs.

Seeded examples can therefore show a prior update immediately after reset; use **Reset demo** to return to the original scenario.

## Project Structure

```text
src/
  routes/
    index.tsx                    Login/demo entry
    dashboard.student.tsx        Student dashboard
    dashboard.komting.tsx        Class Representative dashboard (internal route/role key)
    dashboard.lecturer.tsx       Lecturer dashboard
    dashboard.admin.tsx          Staff/admin dashboard
    __root.tsx                   App document and providers
  components/shiftmate/
    login-screen.tsx             Demo login and role selection
    chrome.tsx                   Shared role bar, app frame, and bottom navigation
    student-home.tsx             Student schedule and alerts
    class-manager.tsx            Lecturer/class representative schedule controls and manual import
    live-rooms.tsx               Room board and availability filters
    admin-panel.tsx              CSV import, room locks, and logs
  lib/shiftmate/
    types.ts                     Role, course, room, alert, and log types
    seed.ts                      Initial demo state and sample CSV
    logic.ts                     Schedule, conflict, room, and import rules
    store.tsx                    React context and localStorage persistence
  styles.css                     Tailwind import and design tokens
scripts/                         Environment wrapper, build, and migration utilities
server/middleware/               Nitro middleware used by the production build
migrations/                      SQL migration files for the optional infrastructure
vite.config.ts                   Vite, TanStack Start, and Nitro/Vercel configuration
vercel.json                      Vercel install command
```

## Run Locally

Requirements: Node.js 22 or later and npm. From the project directory:

```powershell
npm install
npm run dev
```

Open `http://localhost:8080`. Leave the terminal running while using the app; press **Ctrl+C** to stop the server. If port 8080 is already in use, use the existing server or stop the earlier dev process before starting another.

## Verify the Project

```powershell
npm run typecheck
npm test
npm run lint
npm run build
```

`npm run build` runs the production Vite build and then the migration script. The migration script skips PostgreSQL migration when `DATABASE_URL` is not set.

## Deployment Notes

The project is configured for Vercel through the Nitro Vercel preset in `vite.config.ts`; `vercel.json` defines the install command. Import the GitHub repository into Vercel and keep the project root as the root directory.

For a **demo-only deployment**, set `VITE_AUTH_ENABLED=false` in Vercel's environment variables so the UI remains in demo mode. This does not enable real accounts or make demo state shared. Do not configure `DATABASE_URL` unless the production database/auth setup and application data flow have also been deliberately configured.

The `.grok/` directory is ignored by Git and should not be required for the deployment. Never commit `.env` files, API keys, OAuth credentials, or database credentials.
