import type {
  AlertItem,
  AppState,
  Course,
  ImportRow,
  LogEntry,
  Role,
  Room,
  RoomCardModel,
  UpdateInput,
  VisualStatus,
} from "@/lib/shiftmate/types";

const STATUS_RANK: Record<VisualStatus, number> = {
  rescheduled: 0,
  ongoing: 1,
  delayed: 2,
  online: 3,
  scheduled: 4,
  cancelled: 5,
  ended: 6,
};

export function minutesToHHMM(mins: number): string {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function campusNow(state: AppState): string {
  return minutesToHHMM(state.demoMinutes);
}

export function formatClock(hhmm: string): string {
  const [hs, ms] = hhmm.split(":");
  const h = Number(hs);
  const suffix = h >= 12 ? "PM" : "AM";
  const hr = h % 12 || 12;
  return `${String(hr).padStart(2, "0")}:${ms} ${suffix}`;
}

export function uid(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

export function inferRole(id: string): Role {
  const s = id.trim().toLowerCase();
  if (/(staff|admin|nip|dewi)/.test(s)) return "staff";
  if (/(komting|ketua|alya|class representative|student coordinator)/.test(s)) return "komting";
  if (/(lecturer|dosen|nidn|budi)/.test(s)) return "lecturer";
  return "student";
}

export function holdsRoom(course: Course): boolean {
  return Boolean(course.roomId) && course.status !== "cancelled" && course.status !== "online";
}

export function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function visualStatus(course: Course, now: string): VisualStatus {
  if (course.status === "cancelled") return "cancelled";
  if (course.status === "online") return "online";
  if (course.status === "delayed") return "delayed";
  if (course.start <= now && now < course.end) return "ongoing";
  if (now >= course.end) return "ended";
  if (course.status === "rescheduled") return "rescheduled";
  return "scheduled";
}

export function studentCourses(state: AppState): Course[] {
  const now = campusNow(state);
  return state.courses
    .filter((course) => course.classCode === "IF-11.1")
    .slice()
    .sort((a, b) => {
      const rank = STATUS_RANK[visualStatus(a, now)] - STATUS_RANK[visualStatus(b, now)];
      if (rank !== 0) return rank;
      return a.start.localeCompare(b.start);
    });
}

export type BadgeTone = "ocean" | "ok" | "busy" | "alert" | "online" | "muted";

export function courseBadge(
  course: Course,
  now: string,
  roomLocked: boolean,
): { label: string; tone: BadgeTone; strike: boolean } {
  const status = visualStatus(course, now);
  const range = `${course.start} - ${course.end}`;
  const room = course.roomId ? `Room ${course.roomId}` : "";
  const lock = roomLocked && course.roomId ? " · Room locked" : "";
  switch (status) {
    case "ongoing":
      return { label: `Ongoing • ${range}${room ? ` • ${room}` : ""}${lock}`, tone: "ok", strike: false };
    case "rescheduled":
      return {
        label: `Rescheduled • ${range}${room ? ` • ${room}` : ""}${lock}`,
        tone: "ocean",
        strike: false,
      };
    case "online":
      return { label: `Online • ${course.start}`, tone: "online", strike: false };
    case "delayed":
      return {
        label: `Delayed • ${range}${room ? ` • ${room}` : ""}${lock}`,
        tone: "alert",
        strike: false,
      };
    case "cancelled":
      return { label: "Cancelled", tone: "busy", strike: true };
    case "ended":
      return { label: `Ended • ${range}`, tone: "muted", strike: false };
    default:
      return {
        label: `Scheduled • ${range}${room ? ` • ${room}` : ""}${lock}`,
        tone: "ocean",
        strike: false,
      };
  }
}

export function actorLabel(role: LogEntry["actorRole"]): string {
  if (role === "lecturer") return "Lecturer";
  if (role === "komting") return "Class Representative";
  return "Staff";
}

function roomClash(state: AppState, ignoreId: string, roomId: string, start: string, end: string): string | null {
  const clash = state.courses.find(
    (course) =>
      course.id !== ignoreId &&
      course.roomId === roomId &&
      holdsRoom(course) &&
      overlaps(start, end, course.start, course.end),
  );
  return clash ? clash.name : null;
}

export function conflictFreeRooms(
  state: AppState,
  ignoreCourseId: string,
  start: string,
  end: string,
): Room[] {
  return state.rooms.filter((room) => {
    if (room.locked) return false;
    return !roomClash(state, ignoreCourseId, room.id, start, end);
  });
}

export function roomCards(state: AppState): RoomCardModel[] {
  const now = campusNow(state);
  return state.rooms.map((room) => {
    if (room.locked) {
      return {
        id: room.id,
        tone: "locked",
        badge: "Locked",
        detail: room.lockReason || "Faculty meeting",
      };
    }
    const assigned = state.courses.filter((course) => course.roomId === room.id && holdsRoom(course));
    const ongoing = assigned.find((course) => course.start <= now && now < course.end);
    if (ongoing) {
      if (room.id.startsWith("LAB")) {
        return { id: room.id, tone: "occupied", badge: "Occupied", detail: "In Use" };
      }
      return {
        id: room.id,
        tone: "occupied",
        badge: "Occupied",
        title: ongoing.name,
        detail: `• Until ${ongoing.end}`,
      };
    }
    const upcoming = assigned
      .filter((course) => course.start > now)
      .sort((a, b) => a.start.localeCompare(b.start))[0];
    if (upcoming?.status === "rescheduled") {
      return {
        id: room.id,
        tone: "booked",
        badge: `Booked ${upcoming.start}`,
        title: `${upcoming.name} (${upcoming.classCode})`,
      };
    }
    if (upcoming) {
      return { id: room.id, tone: "available", badge: "Available", detail: `Free until ${upcoming.start}` };
    }
    return { id: room.id, tone: "available", badge: "Available", detail: "Free to Use" };
  });
}

interface Plan {
  next: Course;
  alertMessage: string | null;
  logTitle: string;
  logSummary: string;
}

function plan(course: Course, next: Course, alert: string, logSummary: string): Plan {
  return {
    next,
    alertMessage: course.classCode === "IF-11.1" ? alert : null,
    logTitle: `${course.name} (${course.classCode})`,
    logSummary,
  };
}

export function validateUpdate(state: AppState, input: UpdateInput): Plan | { error: string } {
  const course = state.courses.find((item) => item.id === input.courseId);
  if (!course) return { error: "That class is no longer on the schedule." };
  if (!course.managedBy.includes(input.actor)) {
    return { error: "This class is managed by someone else." };
  }

  if (input.status === "cancelled") {
    return plan(
      course,
      { ...course, status: "cancelled", roomId: null },
      `${course.name} has been cancelled`,
      "cancelled",
    );
  }

  if (input.status === "online") {
    const meet = (input.meetUrl ?? "").trim();
    if (!meet) return { error: "Add a meeting link before switching to online." };
    const url = /^https?:\/\//i.test(meet) ? meet : `https://${meet}`;
    return plan(
      course,
      { ...course, status: "online", roomId: null, meetUrl: url },
      `${course.name} switched to Online`,
      "switched to Online",
    );
  }

  if (input.status === "rescheduled") {
    const start = input.start ?? "";
    const end = input.end ?? "";
    const roomId = input.roomId ?? "";
    if (!start || !end || start >= end) return { error: "Choose a valid time slot." };
    if (!roomId) return { error: "Select a conflict-free room." };
    const room = state.rooms.find((item) => item.id === roomId);
    if (!room) return { error: "Unknown room." };
    if (room.locked) return { error: `${roomId} is locked by department staff.` };
    const clash = roomClash(state, course.id, roomId, start, end);
    if (clash) return { error: `${roomId} conflicts with ${clash}.` };
    return plan(
      course,
      { ...course, status: "rescheduled", start, end, roomId, meetUrl: undefined },
      `${course.name} moved from ${course.start} to ${start} in Room ${roomId}`,
      `rescheduled to ${start} in ${roomId}`,
    );
  }

  if (input.status === "delayed") {
    const needsRoom = !course.roomId || course.status === "online" || course.status === "cancelled";
    const start = needsRoom ? course.originalStart : course.start;
    const end = needsRoom ? course.originalEnd : course.end;
    const roomId = needsRoom ? course.originalRoomId : course.roomId;
    if (!roomId) return { error: "No room to mark as delayed. Reschedule instead." };
    if (state.rooms.find((room) => room.id === roomId)?.locked) {
      return { error: `${roomId} is locked. Reschedule to another room.` };
    }
    const clash = roomClash(state, course.id, roomId, start, end);
    if (clash) return { error: `${roomId} is taken (${clash}). Pick Reschedule.` };
    return plan(
      course,
      { ...course, status: "delayed", start, end, roomId },
      `${course.name} is delayed in Room ${roomId}`,
      `marked delayed in ${roomId}`,
    );
  }

  const start = course.originalStart;
  const end = course.originalEnd;
  const roomId = course.originalRoomId;
  if (roomId) {
    if (state.rooms.find((room) => room.id === roomId)?.locked) {
      return { error: `${roomId} is locked. Reschedule to another room.` };
    }
    const clash = roomClash(state, course.id, roomId, start, end);
    if (clash) return { error: `Original room ${roomId} is taken (${clash}). Use Reschedule.` };
  }
  const where = roomId ? `in Room ${roomId}` : "as scheduled";
  return plan(
    course,
    { ...course, status: "ontime", start, end, roomId, meetUrl: undefined },
    `${course.name} is back on time at ${start} ${where}`,
    roomId ? `marked on time in ${roomId}` : "marked on time",
  );
}

function pushAlert(alerts: AlertItem[], at: string, message: string | null): AlertItem[] {
  if (!message) return alerts;
  return [{ id: uid("alert"), at, message }, ...alerts];
}

export function applyUpdate(state: AppState, input: UpdateInput): { state: AppState } | { error: string } {
  const result = validateUpdate(state, input);
  if ("error" in result) return result;
  const demoMinutes = state.demoMinutes + 1;
  const at = minutesToHHMM(demoMinutes);
  const log: LogEntry = {
    id: uid("log"),
    at,
    title: result.logTitle,
    summary: result.logSummary,
    actorRole: input.actor,
  };
  return {
    state: {
      ...state,
      demoMinutes,
      courses: state.courses.map((course) => (course.id === result.next.id ? result.next : course)),
      logs: [log, ...state.logs],
      alerts: pushAlert(state.alerts, at, result.alertMessage),
    },
  };
}

export function parseCsv(text: string): ImportRow[] {
  const lines = text
    .trim()
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.length) return [];
  const start = /course/i.test(lines[0]) ? 1 : 0;
  const rows: ImportRow[] = [];
  for (const line of lines.slice(start)) {
    const [name, classCode, department, lecturer, startT, endT, room] = line.split(",").map((part) => part.trim());
    if (!name || !classCode || !startT || !endT) continue;
    rows.push({
      name,
      classCode,
      department: department?.toUpperCase() === "SI" ? "SI" : "IF",
      lecturer: lecturer || "TBA",
      start: startT,
      end: endT,
      roomId: !room || room.toLowerCase() === "online" ? "online" : room,
    });
  }
  return rows;
}

export function applyImport(
  state: AppState,
  rows: ImportRow[],
  actor: "staff" | "komting",
): { state: AppState; added: string[]; skipped: string[] } {
  const skipped: string[] = [];
  const addedCourses: Course[] = [];
  const courses = state.courses;

  for (const row of rows) {
    if (!/^\d{2}:\d{2}$/.test(row.start) || !/^\d{2}:\d{2}$/.test(row.end) || row.start >= row.end) {
      skipped.push(`${row.name}: use HH:MM times with a later end.`);
      continue;
    }
    const duplicate =
      courses.some((course) => course.name === row.name && course.classCode === row.classCode) ||
      addedCourses.some((course) => course.name === row.name && course.classCode === row.classCode);
    if (duplicate) {
      skipped.push(`${row.name}: already on the schedule.`);
      continue;
    }
    const online = row.roomId === "online";
    if (!online) {
      const room = state.rooms.find((item) => item.id === row.roomId);
      if (!room) {
        skipped.push(`${row.name}: unknown room ${row.roomId}.`);
        continue;
      }
      if (room.locked) {
        skipped.push(`${row.name}: ${row.roomId} is locked.`);
        continue;
      }
      const clash = [...courses, ...addedCourses].find(
        (course) =>
          course.roomId === row.roomId && holdsRoom(course) && overlaps(row.start, row.end, course.start, course.end),
      );
      if (clash) {
        skipped.push(`${row.name}: ${row.roomId} conflicts with ${clash.name}.`);
        continue;
      }
    }
    const managedBy: Course["managedBy"] = [];
    if (actor === "komting" || row.classCode === "IF-11.1") managedBy.push("komting");
    if (row.lecturer.toLowerCase().includes("budi")) managedBy.push("lecturer");
    addedCourses.push({
      id: uid("course"),
      name: row.name,
      classCode: row.classCode,
      department: row.classCode.startsWith("SI") ? "SI" : row.department,
      lecturer: row.lecturer,
      originalStart: row.start,
      originalEnd: row.end,
      originalRoomId: online ? null : row.roomId,
      start: row.start,
      end: row.end,
      roomId: online ? null : row.roomId,
      status: online ? "online" : "ontime",
      meetUrl: online ? "https://meet.google.com/shiftmate-new" : undefined,
      managedBy,
    });
  }

  if (!addedCourses.length) return { state, added: [], skipped };

  const demoMinutes = state.demoMinutes + 1;
  const at = minutesToHHMM(demoMinutes);
  const added = addedCourses.map((course) => course.name);
  const fresh = addedCourses.filter((course) => course.classCode === "IF-11.1");
  let alert: string | null = null;
  if (fresh.length === 1) {
    const first = fresh[0];
    const where = first.roomId ? `in Room ${first.roomId}` : "online";
    alert = `${first.name} was added at ${first.start} ${where}`;
  } else if (fresh.length > 1) {
    alert = `${fresh.length} new classes were added to IF-11.1`;
  }

  return {
    added,
    skipped,
    state: {
      ...state,
      demoMinutes,
      courses: [...courses, ...addedCourses],
      alerts: pushAlert(state.alerts, at, alert),
      logs: [
        {
          id: uid("log"),
          at,
          title: actor === "staff" ? "Semester CSV" : "Manual import",
          summary: added.length === 1 ? `added ${added[0]}` : `imported ${added.length} courses`,
          actorRole: actor,
        },
        ...state.logs,
      ],
    },
  };
}

export function applyLock(state: AppState, roomId: string): AppState {
  const room = state.rooms.find((item) => item.id === roomId);
  if (!room) return state;
  const locked = !room.locked;
  const demoMinutes = state.demoMinutes + 1;
  const at = minutesToHHMM(demoMinutes);
  const affected = state.courses.filter(
    (course) => course.classCode === "IF-11.1" && course.roomId === roomId && holdsRoom(course),
  );
  const message = !affected.length
    ? null
    : locked
      ? `${affected[0].name} — Room ${roomId} was locked for a faculty meeting`
      : `Room ${roomId} is unlocked again for ${affected[0].name}`;
  return {
    ...state,
    demoMinutes,
    rooms: state.rooms.map((item) =>
      item.id === roomId ? { ...item, locked, lockReason: locked ? "Faculty meeting" : undefined } : item,
    ),
    logs: [
      {
        id: uid("log"),
        at,
        title: `Room ${roomId}`,
        summary: locked ? "locked for a faculty meeting" : "unlocked and returned to the pool",
        actorRole: "staff",
      },
      ...state.logs,
    ],
    alerts: pushAlert(state.alerts, at, message),
  };
}
