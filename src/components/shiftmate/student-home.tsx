import { useEffect, useRef, useState } from "react";
import { Bell, Siren } from "lucide-react";
import { Logo } from "@/components/shiftmate/logo";
import { campusNow, courseBadge, formatClock, studentCourses, type BadgeTone } from "@/lib/shiftmate/logic";
import { useShift } from "@/lib/shiftmate/store";
import { PEOPLE } from "@/lib/shiftmate/types";
import { cn } from "@/lib/utils";

const TONE: Record<BadgeTone, string> = {
  ocean: "bg-ocean-soft text-ocean",
  ok: "bg-ok-soft text-ok",
  busy: "bg-busy-soft text-busy",
  alert: "bg-alert-banner text-alert-deep",
  online: "bg-online-soft text-online",
  muted: "bg-mist text-ink-soft",
};

export function StudentHome() {
  const { state } = useShift();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!panelRef.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onPointer);
    return () => window.removeEventListener("mousedown", onPointer);
  }, [open]);

  if (!state) return null;
  const now = campusNow(state);
  const courses = studentCourses(state);
  const alert = state.alerts[0];

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-8 sm:py-6 lg:px-10 lg:py-8">
      <div className="flex items-center justify-between lg:hidden">
        <Logo />
        <div className="relative" ref={panelRef}>
          <button
            type="button"
            aria-label="Notifications"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
            className="relative grid size-11 place-items-center rounded-full text-ink"
          >
            <Bell className="size-6" />
            {state.alerts.length > 0 ? <span className="absolute top-2 right-2 size-2 rounded-full bg-busy" /> : null}
          </button>
          {open ? (
            <div className="absolute right-0 z-30 mt-1 w-72 rounded-2xl border border-line bg-canvas p-3 shadow-lg">
              <p className="text-sm font-extrabold text-ink">Alerts</p>
              <div className="mt-2 max-h-64 overflow-y-auto">
                {state.alerts.length === 0 ? (
                  <p className="py-3 text-sm text-ink-soft">No alerts yet.</p>
                ) : (
                  state.alerts.map((item) => (
                    <div key={item.id} className="border-b border-line py-2 last:border-b-0">
                      <p className="text-xs font-bold text-ocean">{formatClock(item.at)}</p>
                      <p className="text-sm font-medium text-ink">{item.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl lg:mt-0 lg:text-4xl">
        Hi, {PEOPLE.studentName} (Class {PEOPLE.studentClass})
      </h1>

      {alert ? (
        <div key={alert.id} role="status" aria-live="assertive" className="alert-rise mt-4 flex gap-3 rounded-3xl bg-alert-banner px-4 py-4">
          <Siren className="mt-0.5 size-6 shrink-0 text-alert-deep" aria-hidden="true" />
          <p className="text-base leading-snug font-semibold text-ink">
            <span className="font-extrabold">PRIORITY ALERT:</span> {alert.message}
          </p>
        </div>
      ) : null}

      <h2 className="mt-6 text-2xl font-extrabold text-ink sm:text-3xl">Today's Schedule</h2>
      <div className="mt-3 space-y-3 pb-6 sm:grid sm:grid-cols-2 sm:gap-4 sm:space-y-0 xl:grid-cols-3">
        {courses.map((course) => {
          const locked = Boolean(course.roomId && state.rooms.find((room) => room.id === course.roomId)?.locked);
          const badge = courseBadge(course, now, locked);
          return (
            <article key={course.id} className="rounded-3xl bg-ice p-4">
              <h3 className={cn("text-lg font-bold text-ink", badge.strike && "line-through")}>
                {course.name} ({course.classCode})
              </h3>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className={cn("rounded-full px-3 py-2 text-sm font-semibold", TONE[badge.tone])}>{badge.label}</span>
                {course.status === "online" && course.meetUrl ? (
                  <a
                    href={course.meetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 items-center rounded-full bg-ocean px-4 text-sm font-bold text-on-ocean"
                  >
                    Join Meet
                  </a>
                ) : null}
              </div>
            </article>
          );
        })}
        {courses.length === 0 ? <p className="text-sm font-semibold text-ink-soft">No classes for IF-11.1 today.</p> : null}
      </div>
    </div>
  );
}
