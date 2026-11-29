import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { playChime } from "@/lib/shiftmate/audio";
import { applyImport, applyLock, applyUpdate, parseCsv } from "@/lib/shiftmate/logic";
import { createSeed, STORAGE_KEY } from "@/lib/shiftmate/seed";
import type { AppState, ImportRow, Role, UpdateInput } from "@/lib/shiftmate/types";

interface ShiftContextValue {
  state: AppState;
  hydrated: boolean;
  toast: string | null;
  setRole: (role: Role) => void;
  reset: () => void;
  updateCourse: (input: UpdateInput) => { ok: true; alerted: boolean } | { ok: false; error: string };
  importRows: (rows: ImportRow[], actor: "staff" | "komting") => { added: string[]; skipped: string[] };
  importCsv: (text: string, actor: "staff" | "komting") => { added: string[]; skipped: string[] };
  toggleLock: (roomId: string) => void;
  flash: (message: string) => void;
}

const ShiftContext = createContext<ShiftContextValue | null>(null);

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeed();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!Array.isArray(parsed.courses) || !Array.isArray(parsed.rooms) || parsed.rooms.length < 10) {
      return createSeed();
    }
    const seed = createSeed();
    return {
      role: parsed.role ?? null,
      demoMinutes: typeof parsed.demoMinutes === "number" ? parsed.demoMinutes : seed.demoMinutes,
      courses: parsed.courses,
      rooms: parsed.rooms,
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts : [],
    };
  } catch {
    return createSeed();
  }
}

export function ShiftMateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(createSeed);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setState(loadState());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* Private mode or a framed preview can reject storage. */
    }
  }, [state, hydrated]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        setState(JSON.parse(event.newValue) as AppState);
      } catch {
        /* Ignore malformed writes from another tab. */
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const flash = (message: string) => setToast(message);

  const setRole = (role: Role) => {
    setState((prev) => ({ ...prev, role }));
  };

  const reset = () => {
    setState((prev) => ({ ...createSeed(), role: prev.role }));
    flash("Demo data restored");
  };

  const updateCourse: ShiftContextValue["updateCourse"] = (input) => {
    const result = applyUpdate(state, input);
    if ("error" in result) return { ok: false, error: result.error };
    const alerted = result.state.alerts.length > state.alerts.length;
    setState(result.state);
    if (alerted) playChime();
    flash(alerted ? "Priority alert sent to Class IF-11.1" : "Class status updated");
    return { ok: true, alerted };
  };

  const importRows: ShiftContextValue["importRows"] = (rows, actor) => {
    const result = applyImport(state, rows, actor);
    if (result.added.length) {
      const alerted = result.state.alerts.length > state.alerts.length;
      setState(result.state);
      if (alerted) playChime();
      flash(result.added.length === 1 ? `Added ${result.added[0]}` : `Imported ${result.added.length} courses`);
    }
    return { added: result.added, skipped: result.skipped };
  };

  const importCsv: ShiftContextValue["importCsv"] = (text, actor) => importRows(parseCsv(text), actor);

  const toggleLock = (roomId: string) => {
    const next = applyLock(state, roomId);
    const alerted = next.alerts.length > state.alerts.length;
    setState(next);
    if (alerted) playChime();
    const room = next.rooms.find((item) => item.id === roomId);
    flash(room?.locked ? `${roomId} locked` : `${roomId} unlocked`);
  };

  return (
    <ShiftContext.Provider
      value={{ state, hydrated, toast, setRole, reset, updateCourse, importRows, importCsv, toggleLock, flash }}
    >
      {children}
    </ShiftContext.Provider>
  );
}

export function useShift() {
  const ctx = useContext(ShiftContext);
  if (!ctx) throw new Error("useShift must be used inside ShiftMateProvider");
  return ctx;
}
