import { Check, ChevronDown, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { conflictFreeRooms } from "@/lib/shiftmate/logic";
import { useShift } from "@/lib/shiftmate/store";
import { PEOPLE, SLOTS, type CourseStatus } from "@/lib/shiftmate/types";
import { cn } from "@/lib/utils";

const PILLS: { id: CourseStatus; label: string }[] = [
  { id: "ontime", label: "On-Time" },
  { id: "delayed", label: "Delayed" },
  { id: "online", label: "Online" },
  { id: "cancelled", label: "Cancel" },
  { id: "rescheduled", label: "Reschedule" },
];

const HINT: Record<CourseStatus, string> = {
  ontime: "Returns the class to its original slot and releases any replacement room.",
  delayed: "Keeps the current room and flags the class as running late.",
  online: "Releases the classroom and shares a meeting link.",
  cancelled: "Cancels the class and frees the room.",
  rescheduled: "Only rooms free for the whole slot are listed.",
};

export function ClassManager({ actor }: { actor: "lecturer" | "komting" }) {
  const { state, updateCourse, importRows } = useShift();
  const courses = useMemo(
    () => state?.courses.filter((course) => course.managedBy.includes(actor)) ?? [],
    [state, actor],
  );
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const course = courses.find((item) => item.id === courseId) ?? courses[0];
  const [status, setStatus] = useState<CourseStatus>(course?.status ?? "ontime");
  const [slot, setSlot] = useState("15:00|17:00");
  const [roomId, setRoomId] = useState<string | null>(null);
  const [meetUrl, setMeetUrl] = useState(course?.meetUrl ?? "https://meet.google.com/shiftmate-if");
  const [error, setError] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);

  useEffect(() => {
    if (!courses.some((item) => item.id === courseId)) setCourseId(courses[0]?.id ?? "");
  }, [courses, courseId]);

  useEffect(() => {
    if (!course) return;
    setStatus(course.status);
    setMeetUrl(course.meetUrl ?? "https://meet.google.com/shiftmate-if");
    setError(null);
    const preset = SLOTS.find((item) => item.start === course.start && item.end === course.end);
    setSlot(preset ? `${preset.start}|${preset.end}` : "15:00|17:00");
  }, [course]);

  const [start, end] = slot.split("|");
  const free = useMemo(() => {
    if (!state || !course) return [];
    return conflictFreeRooms(state, course.id, start, end);
  }, [state, course, start, end]);
  const freeKey = free.map((room) => room.id).join(",");

  useEffect(() => {
    if (status !== "rescheduled" || !course) return;
    setRoomId((prev) => {
      if (prev && free.some((room) => room.id === prev)) return prev;
      if (course.roomId && free.some((room) => room.id === course.roomId)) return course.roomId;
      return free[0]?.id ?? null;
    });
  }, [status, freeKey, course, free]);

  if (!state || !course) {
    return <p className="px-5 py-8 text-sm font-semibold text-ink-soft">No classes assigned to this role.</p>;
  }

  const subtitle =
    actor === "lecturer"
      ? `Lecturer View • ${PEOPLE.lecturerName}`
      : `Class Representative (Student Coordinator) • ${PEOPLE.komtingName} • Class IF-11.1`;

  function submit() {
    const result = updateCourse({
      courseId: course!.id,
      status,
      start,
      end,
      roomId,
      meetUrl,
      actor,
    });
    setError(result.ok ? null : result.error);
  }

  const blocked = (status === "rescheduled" && !roomId) || (status === "online" && !meetUrl.trim());

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-7 lg:px-10 lg:py-8">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-ink">Manage Class Status</h1>
            <p className="mt-1 text-base font-medium text-ink-soft">{subtitle}</p>
          </div>
          {actor === "komting" ? (
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex h-11 shrink-0 items-center gap-1 rounded-full bg-ice px-3 text-sm font-bold text-ocean"
            >
              <Plus className="size-4" />
              Import
            </button>
          ) : null}
        </div>

        {courses.length > 1 ? (
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {courses.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setCourseId(item.id)}
                className={cn(
                  "h-11 shrink-0 rounded-full px-4 text-sm font-bold",
                  item.id === course.id ? "bg-ocean text-on-ocean" : "bg-ice text-ink",
                )}
              >
                {item.name}
              </button>
            ))}
          </div>
        ) : null}

        <section className="mt-4 rounded-3xl bg-ice p-4 sm:p-6">
          <h2 className="text-xl font-extrabold text-ink">
            {course.name} (Class {course.classCode})
          </h2>
          <p className="mt-1 text-sm text-ink-soft">{course.lecturer}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {PILLS.map((pill) => (
              <button
                key={pill.id}
                type="button"
                aria-pressed={status === pill.id}
                onClick={() => {
                  setStatus(pill.id);
                  setError(null);
                }}
                className={cn(
                  "h-11 rounded-full px-4 text-sm font-bold",
                  status === pill.id ? "bg-ocean text-on-ocean" : "border border-line bg-canvas text-ink-soft",
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm text-ink-soft">{HINT[status]}</p>

          {status === "online" ? (
            <label className="mt-4 block text-sm font-bold text-ink">
              Meeting link
              <input
                value={meetUrl}
                onChange={(event) => setMeetUrl(event.target.value)}
                placeholder="https://meet.google.com/…"
                className="mt-2 h-12 w-full rounded-xl border-2 border-ocean/30 bg-canvas px-3 text-base font-medium outline-none focus:border-ocean"
              />
            </label>
          ) : null}

          {status === "rescheduled" ? (
            <div className="mt-4 rounded-3xl border border-line bg-canvas p-4">
              <h3 className="text-xl leading-tight font-extrabold text-ink">Select Conflict-Free Replacement Room</h3>
              <div className="relative mt-3 w-fit">
                <select
                  value={slot}
                  onChange={(event) => setSlot(event.target.value)}
                  aria-label="Replacement time slot"
                  className="h-12 appearance-none rounded-xl border border-line bg-canvas pr-10 pl-4 text-base font-semibold text-ink"
                >
                  {SLOTS.map((item) => (
                    <option key={item.label} value={`${item.start}|${item.end}`}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute top-3.5 right-3 size-5 text-muted" />
              </div>
              <div className="mt-3 max-h-56 overflow-y-auto" role="radiogroup" aria-label="Conflict-free rooms">
                {free.length === 0 ? (
                  <p className="py-3 text-sm font-semibold text-ink-soft">
                    No conflict-free rooms in this slot. Try another time, or ask Staff to unlock a room.
                  </p>
                ) : (
                  free.map((room) => {
                    const selected = roomId === room.id;
                    return (
                      <button
                        key={room.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setRoomId(room.id)}
                        className="flex min-h-11 w-full items-center gap-3 border-b border-line py-3 text-left last:border-b-0"
                      >
                        <span
                          className={cn(
                            "grid size-6 shrink-0 place-items-center rounded-full border-2",
                            selected ? "border-ocean" : "border-muted",
                          )}
                        >
                          {selected ? <span className="size-3 rounded-full bg-ocean" /> : null}
                        </span>
                        <Check className="size-4 shrink-0 text-ok" aria-hidden="true" />
                        <span className="text-sm font-semibold text-ink">Room {room.id} (Available - No Conflict)</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          ) : null}

          {error ? <p className="mt-3 text-sm font-semibold text-busy">{error}</p> : null}
        </section>
      </div>
      <div className="px-5 pt-2 pb-3">
        <button
          type="button"
          disabled={blocked}
          onClick={submit}
          className="h-12 w-full rounded-2xl bg-ocean text-base font-bold text-on-ocean disabled:opacity-50"
        >
          Update & Send Priority Alert
        </button>
      </div>
      {importOpen ? (
        <ImportModal
          onClose={() => setImportOpen(false)}
          onSave={(row) => {
            const result = importRows([row], "komting");
            return result;
          }}
        />
      ) : null}
    </div>
  );
}

function ImportModal({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (row: {
    name: string;
    classCode: string;
    department: "IF" | "SI";
    lecturer: string;
    start: string;
    end: string;
    roomId: string;
  }) => { added: string[]; skipped: string[] };
}) {
  const { state } = useShift();
  const [name, setName] = useState("");
  const [classCode, setClassCode] = useState("IF-11.1");
  const [lecturer, setLecturer] = useState("");
  const [slot, setSlot] = useState("13:00|15:00");
  const [roomId, setRoomId] = useState("online");
  const [note, setNote] = useState<string | null>(null);
  const [start, end] = slot.split("|");
  const free = state ? conflictFreeRooms(state, "__new__", start, end) : [];

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center">
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-canvas p-5 sm:rounded-3xl">
        <h2 className="text-xl font-extrabold text-ink">Manual Schedule Import</h2>
        <p className="mt-1 text-sm text-ink-soft">Add one class. Conflict-free rooms update with the slot you pick.</p>
        <label className="mt-4 block text-sm font-bold text-ink">
          Course name
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1 h-12 w-full rounded-xl border-2 border-ocean/30 px-3 text-base font-medium outline-none focus:border-ocean"
            placeholder="Software Engineering"
          />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="text-sm font-bold text-ink">
            Class
            <input
              value={classCode}
              onChange={(event) => setClassCode(event.target.value.toUpperCase())}
              className="mt-1 h-12 w-full rounded-xl border-2 border-ocean/30 px-3 text-base font-medium outline-none focus:border-ocean"
            />
          </label>
          <label className="text-sm font-bold text-ink">
            Lecturer
            <input
              value={lecturer}
              onChange={(event) => setLecturer(event.target.value)}
              className="mt-1 h-12 w-full rounded-xl border-2 border-ocean/30 px-3 text-base font-medium outline-none focus:border-ocean"
              placeholder="Name, degree"
            />
          </label>
        </div>
        <label className="mt-3 block text-sm font-bold text-ink">
          Time slot
          <select
            value={slot}
            onChange={(event) => setSlot(event.target.value)}
            className="mt-1 h-12 w-full rounded-xl border-2 border-ocean/30 bg-canvas px-3 text-base font-semibold"
          >
            {SLOTS.map((item) => (
              <option key={item.label} value={`${item.start}|${item.end}`}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="mt-3 block text-sm font-bold text-ink">
          Room
          <select
            value={roomId}
            onChange={(event) => setRoomId(event.target.value)}
            className="mt-1 h-12 w-full rounded-xl border-2 border-ocean/30 bg-canvas px-3 text-base font-semibold"
          >
            <option value="online">Online — no room</option>
            {free.map((room) => (
              <option key={room.id} value={room.id}>
                {room.id} (no conflict)
              </option>
            ))}
          </select>
        </label>
        {note ? <p className="mt-3 text-sm font-semibold text-ink-soft">{note}</p> : null}
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onClose} className="h-12 flex-1 rounded-2xl bg-ice font-bold text-ink">
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              if (!name.trim()) {
                setNote("Enter a course name.");
                return;
              }
              const result = onSave({
                name: name.trim(),
                classCode: classCode.trim() || "IF-11.1",
                department: classCode.trim().toUpperCase().startsWith("SI") ? "SI" : "IF",
                lecturer: lecturer.trim() || "TBA",
                start,
                end,
                roomId,
              });
              if (result.added.length) onClose();
              else setNote(result.skipped[0] ?? "Could not add that class.");
            }}
            className="h-12 flex-1 rounded-2xl bg-ocean font-bold text-on-ocean"
          >
            Add class
          </button>
        </div>
      </div>
    </div>
  );
}
