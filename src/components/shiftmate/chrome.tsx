import { useNavigate } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { Logo } from "@/components/shiftmate/logo";
import { campusNow } from "@/lib/shiftmate/logic";
import { useShift } from "@/lib/shiftmate/store";
import type { Role } from "@/lib/shiftmate/types";
import { cn } from "@/lib/utils";

const ROLES: { id: Role; label: string }[] = [
  { id: "student", label: "Student" },
  { id: "komting", label: "Class Rep" },
  { id: "lecturer", label: "Lecturer" },
  { id: "staff", label: "Staff" },
];

const ROLE_NAMES: Record<Role, string> = {
  student: "Student",
  komting: "Class Representative (Student Coordinator)",
  lecturer: "Lecturer",
  staff: "Department Staff",
};

export function goToRole(navigate: ReturnType<typeof useNavigate>, role: Role) {
  if (role === "student") navigate({ to: "/dashboard/student" });
  else if (role === "komting") navigate({ to: "/dashboard/komting" });
  else if (role === "lecturer") navigate({ to: "/dashboard/lecturer" });
  else navigate({ to: "/dashboard/admin" });
}

export function BootScreen() {
  return (
    <div className="mx-auto flex h-dvh w-full max-w-md flex-col items-center justify-center gap-3 bg-canvas">
      <Logo word={false} />
      <p className="text-sm font-semibold text-ink-soft">Loading ShiftMate…</p>
    </div>
  );
}

export function RoleBar() {
  const { state, reset } = useShift();
  const navigate = useNavigate();

  const clock = campusNow(state);

  return (
    <div className="border-b border-line bg-ice px-3 py-2 sm:px-6 lg:px-8 lg:py-3">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-3">
          <div className="hidden lg:block">
            <Logo />
          </div>
          <time dateTime={clock} className="text-xs font-bold text-ink-soft">
            Campus {clock}
          </time>
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-11 items-center gap-1 rounded-full bg-canvas px-3 text-xs font-bold text-ink"
          >
            <RotateCcw className="size-4" />
            Reset demo
          </button>
        </div>
        <div role="tablist" aria-label="Quick role switcher" className="grid grid-cols-4 gap-1 lg:w-auto lg:min-w-[32rem]">
          {ROLES.map((role) => {
            const active = state.role === role.id;
            return (
              <button
                key={role.id}
                type="button"
                role="tab"
                aria-label={ROLE_NAMES[role.id]}
                aria-selected={active}
                title={ROLE_NAMES[role.id]}
                onClick={() => goToRole(navigate, role.id)}
                className={cn(
                  "h-11 rounded-full px-1 text-xs font-bold sm:px-3",
                  active ? "bg-ocean text-on-ocean" : "bg-canvas text-ink",
                )}
              >
                {role.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AppFrame({ children, nav }: { children: ReactNode; nav?: ReactNode }) {
  const { toast } = useShift();
  return (
    <div className="relative mx-auto flex h-dvh w-full max-w-7xl flex-col overflow-hidden bg-canvas text-ink shadow-sm lg:my-6 lg:h-[calc(100dvh-3rem)] lg:min-h-[40rem] lg:rounded-3xl">
      <RoleBar />
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      {nav}
      {toast ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-24 z-40 flex justify-center px-6" aria-live="polite">
          <p className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-on-ocean shadow-lg">{toast}</p>
        </div>
      ) : null}
    </div>
  );
}

export function BottomNav({
  tab,
  onChange,
  scheduleLabel,
}: {
  tab: "schedule" | "rooms";
  onChange: (tab: "schedule" | "rooms") => void;
  scheduleLabel: string;
}) {
  const items = [
    { id: "schedule" as const, label: scheduleLabel },
    { id: "rooms" as const, label: "Live Rooms" },
  ];
  return (
    <nav className="grid grid-cols-2 border-t border-line bg-canvas lg:mx-auto lg:w-full lg:max-w-xl" aria-label="Sections">
      {items.map((item) => {
        const active = tab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={cn(
              "flex h-16 flex-col items-center justify-center text-sm font-bold",
              active ? "text-ocean" : "text-muted",
            )}
          >
            <span className={cn("mb-1 h-1 w-10 rounded-full", active ? "bg-ocean" : "bg-transparent")} />
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}

export function useRoleGuard(expected: Role) {
  const { state, hydrated, setRole } = useShift();
  useEffect(() => {
    if (!hydrated || state.role === expected) return;
    setRole(expected);
  }, [hydrated, state.role, expected, setRole]);
}
