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
  { id: "komting", label: "Komting" },
  { id: "lecturer", label: "Lecturer" },
  { id: "staff", label: "Staff" },
];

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
    <div className="border-b border-line bg-ice px-3 py-2">
      <div className="mb-2 flex items-center justify-between gap-2">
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
      <div role="tablist" aria-label="Quick role switcher" className="grid grid-cols-4 gap-1">
        {ROLES.map((role) => {
          const active = state.role === role.id;
          return (
            <button
              key={role.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => goToRole(navigate, role.id)}
              className={cn(
                "h-11 rounded-full px-1 text-xs font-bold",
                active ? "bg-ocean text-on-ocean" : "bg-canvas text-ink",
              )}
            >
              {role.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function AppFrame({ children, nav }: { children: ReactNode; nav?: ReactNode }) {
  const { toast } = useShift();
  return (
    <div className="relative mx-auto flex h-dvh w-full max-w-md flex-col overflow-hidden bg-canvas text-ink">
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
    <nav className="grid grid-cols-2 border-t border-line bg-canvas" aria-label="Sections">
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
