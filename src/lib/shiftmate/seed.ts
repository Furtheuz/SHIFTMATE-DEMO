import type { AppState, Course, Room } from "@/lib/shiftmate/types";

export const STORAGE_KEY = "shiftmate-demo-v1";

export const SAMPLE_CSV = `course,class,department,lecturer,start,end,room
Software Engineering,IF-11.1,IF,Citra Lestari M.T.,13:00,15:00,R-205
Enterprise Architecture,SI-21.2,SI,Agus Wijaya M.Kom,13:00,15:00,LAB-2`;

const ROOMS = ["R-201", "R-202", "R-203", "R-204", "R-205", "LAB-1", "LAB-2", "R-301", "R-302", "R-303"];

function course(partial: Course): Course {
  return partial;
}

export function createSeed(): AppState {
  const rooms: Room[] = ROOMS.map((id) => ({ id, locked: false }));
  const courses: Course[] = [
    course({
      id: "algo",
      name: "Algorithms",
      classCode: "IF-11.1",
      department: "IF",
      lecturer: "Budi Santoso, M.Kom",
      originalStart: "08:00",
      originalEnd: "10:00",
      originalRoomId: "R-301",
      start: "15:00",
      end: "17:00",
      roomId: "R-204",
      status: "rescheduled",
      managedBy: ["lecturer", "komting"],
    }),
    course({
      id: "db",
      name: "Database Systems",
      classCode: "IF-11.1",
      department: "IF",
      lecturer: "Sari Dewi, M.T.",
      originalStart: "10:00",
      originalEnd: "12:00",
      originalRoomId: "R-201",
      start: "10:00",
      end: "12:00",
      roomId: "R-201",
      status: "ontime",
      managedBy: ["komting"],
    }),
    course({
      id: "web",
      name: "Web Programming",
      classCode: "IF-11.1",
      department: "IF",
      lecturer: "Raka Pratama, M.Kom",
      originalStart: "13:00",
      originalEnd: "15:00",
      originalRoomId: "R-202",
      start: "13:00",
      end: "15:00",
      roomId: null,
      status: "online",
      meetUrl: "https://meet.google.com/shiftmate-web-if",
      managedBy: ["komting"],
    }),
    course({
      id: "ds",
      name: "Data Structures",
      classCode: "IF-12.1",
      department: "IF",
      lecturer: "Intan Maharani, M.Cs.",
      originalStart: "10:00",
      originalEnd: "12:00",
      originalRoomId: "R-301",
      start: "10:00",
      end: "12:00",
      roomId: "R-301",
      status: "ontime",
      managedBy: [],
    }),
    course({
      id: "lab",
      name: "Network Practicum",
      classCode: "SI-21.1",
      department: "SI",
      lecturer: "Agus Wijaya, M.Kom",
      originalStart: "09:00",
      originalEnd: "12:00",
      originalRoomId: "LAB-1",
      start: "09:00",
      end: "12:00",
      roomId: "LAB-1",
      status: "ontime",
      managedBy: [],
    }),
    course({
      id: "seminar",
      name: "IS Seminar",
      classCode: "SI-21.1",
      department: "SI",
      lecturer: "Agus Wijaya, M.Kom",
      originalStart: "17:00",
      originalEnd: "19:00",
      originalRoomId: "R-202",
      start: "17:00",
      end: "19:00",
      roomId: "R-202",
      status: "ontime",
      managedBy: [],
    }),
    course({
      id: "graphics",
      name: "Computer Graphics",
      classCode: "IF-11.2",
      department: "IF",
      lecturer: "Budi Santoso, M.Kom",
      originalStart: "17:00",
      originalEnd: "19:00",
      originalRoomId: "R-303",
      start: "17:00",
      end: "19:00",
      roomId: "R-303",
      status: "ontime",
      managedBy: ["lecturer"],
    }),
  ];

  return {
    role: null,
    demoMinutes: 10 * 60 + 45,
    rooms,
    courses,
    alerts: [
      {
        id: "seed-alert-1",
        at: "10:15",
        message: "Algorithms moved from 08:00 to 15:00 in Room R-204",
      },
    ],
    logs: [
      {
        id: "seed-log-1",
        at: "10:15",
        title: "Algorithms (IF-11.1)",
        summary: "rescheduled to 15:00 in R-204",
        actorRole: "lecturer",
      },
      {
        id: "seed-log-2",
        at: "08:30",
        title: "Web Programming (IF-11.1)",
        summary: "switched to Online",
        actorRole: "komting",
      },
    ],
  };
}
