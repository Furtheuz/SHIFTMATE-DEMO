export type Role = "student" | "komting" | "lecturer" | "staff";

export type CourseStatus = "ontime" | "delayed" | "online" | "cancelled" | "rescheduled";

export type VisualStatus =
  | "scheduled"
  | "ongoing"
  | "delayed"
  | "online"
  | "rescheduled"
  | "cancelled"
  | "ended";

export type ActorRole = "lecturer" | "komting" | "staff";

export interface Room {
  id: string;
  locked: boolean;
  lockReason?: string;
}

export interface Course {
  id: string;
  name: string;
  classCode: string;
  department: "IF" | "SI";
  lecturer: string;
  originalStart: string;
  originalEnd: string;
  originalRoomId: string | null;
  start: string;
  end: string;
  roomId: string | null;
  status: CourseStatus;
  meetUrl?: string;
  managedBy: Array<"lecturer" | "komting">;
}

export interface LogEntry {
  id: string;
  at: string;
  title: string;
  summary: string;
  actorRole: ActorRole;
}

export interface AlertItem {
  id: string;
  at: string;
  message: string;
}

export interface AppState {
  role: Role | null;
  demoMinutes: number;
  courses: Course[];
  rooms: Room[];
  logs: LogEntry[];
  alerts: AlertItem[];
}

export interface ImportRow {
  name: string;
  classCode: string;
  department: "IF" | "SI";
  lecturer: string;
  start: string;
  end: string;
  roomId: string;
}

export interface UpdateInput {
  courseId: string;
  status: CourseStatus;
  start?: string;
  end?: string;
  roomId?: string | null;
  meetUrl?: string;
  actor: "lecturer" | "komting";
}

export interface RoomCardModel {
  id: string;
  tone: "available" | "occupied" | "booked" | "locked";
  badge: string;
  title?: string;
  detail?: string;
}

export const FACULTY = "Faculty of Computer Science";

export const PEOPLE = {
  studentName: "Tristan",
  studentClass: "IF-11.1",
  lecturerName: "Budi Santoso, M.Kom",
  komtingName: "Alya Putri",
  staffName: "Dewi Anggraini",
};

export const SLOTS = [
  { start: "08:00", end: "10:00", label: "08:00 - 10:00" },
  { start: "10:00", end: "12:00", label: "10:00 - 12:00" },
  { start: "13:00", end: "15:00", label: "13:00 - 15:00" },
  { start: "15:00", end: "17:00", label: "15:00 - 17:00" },
  { start: "17:00", end: "19:00", label: "17:00 - 19:00" },
] as const;
