import { Lock, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Logo } from "@/components/shiftmate/logo";
import { actorLabel, formatClock, roomCards } from "@/lib/shiftmate/logic";
import { SAMPLE_CSV } from "@/lib/shiftmate/seed";
import { useShift } from "@/lib/shiftmate/store";
import { cn } from "@/lib/utils";

export function AdminPanel() {
  const { state, importCsv, toggleLock } = useShift();
  const [panel, setPanel] = useState<"import" | "lock" | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  if (!state) return null;
  const cards = roomCards(state);

  function report(result: { added: string[]; skipped: string[] }) {
    const parts: string[] = [];
    if (result.added.length) parts.push(`Added ${result.added.join(", ")}.`);
    if (result.skipped.length) parts.push(result.skipped.join(" "));
    setNote(parts.join(" ") || "Nothing to import.");
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-7 lg:px-10 lg:py-8">
      <div className="lg:hidden">
        <Logo />
      </div>
      <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl lg:mt-0">Department Admin</h1>
      <p className="mt-1 text-lg font-semibold text-ink-soft">Academic Operations & Logs</p>

      <section className="mt-5 rounded-3xl bg-ice p-4 shadow-sm sm:p-6 xl:grid xl:grid-cols-2 xl:items-start xl:gap-6">
        <div className="grid grid-cols-2 gap-3 xl:col-start-1 xl:row-start-1">
          <button
            type="button"
            onClick={() => setPanel((value) => (value === "import" ? null : "import"))}
            className={cn(
              "flex min-h-28 items-center justify-between rounded-2xl bg-ocean p-4 text-left text-lg leading-tight font-bold text-on-ocean",
              panel === "import" && "ring-2 ring-ink",
            )}
          >
            <span>
              Import
              <br />
              Semester
              <br />
              CSV
            </span>
            <Upload className="size-6 shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => setPanel((value) => (value === "lock" ? null : "lock"))}
            className={cn(
              "flex min-h-28 items-center justify-between rounded-2xl border-2 border-ocean bg-canvas p-4 text-left text-lg leading-tight font-bold text-ocean",
              panel === "lock" && "ring-2 ring-ink",
            )}
          >
            <span>
              Room
              <br />
              Lock
              <br />
              Control
            </span>
            <Lock className="size-6 shrink-0" />
          </button>
        </div>

        {panel === "import" ? (
          <div className="mt-3 rounded-2xl bg-canvas p-3 xl:col-start-1">
            <p className="text-sm text-ink-soft">
              Columns: course, class, department, lecturer, start, end, room. Use Online to skip a room.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="h-11 rounded-full bg-ocean px-4 text-sm font-bold text-on-ocean"
              >
                Upload CSV
              </button>
              <button
                type="button"
                onClick={() => report(importCsv(SAMPLE_CSV, "staff"))}
                className="h-11 rounded-full bg-ice px-4 text-sm font-bold text-ink"
              >
                Load preset
              </button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv,text/plain"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => report(importCsv(String(reader.result ?? ""), "staff"));
                reader.readAsText(file);
              }}
            />
            {note ? <p className="mt-3 text-sm font-semibold text-ink-soft">{note}</p> : null}
          </div>
        ) : null}

        {panel === "lock" ? (
          <div className="mt-3 space-y-2 rounded-2xl bg-canvas p-3 xl:col-start-1">
            <p className="text-sm text-ink-soft xl:col-span-2">Lock a room for a faculty meeting. Locked rooms drop out of the conflict-free list.</p>
            {state.rooms.map((room) => {
              const card = cards.find((item) => item.id === room.id);
              return (
                <div key={room.id} className="flex min-h-11 items-center justify-between gap-3 border-b border-line py-2 last:border-b-0">
                  <div>
                    <p className="font-bold text-ink">{room.id}</p>
                    <p className="text-xs font-semibold text-ink-soft">{room.locked ? "Locked" : card?.badge}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={room.locked}
                    aria-label={`${room.locked ? "Unlock" : "Lock"} ${room.id}`}
                    onClick={() => toggleLock(room.id)}
                    className={cn("relative h-7 w-12 shrink-0 rounded-full", room.locked ? "bg-locked" : "bg-ok")}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 left-0 size-6 rounded-full bg-canvas shadow",
                        room.locked ? "translate-x-0.5" : "translate-x-5",
                      )}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        ) : null}

        <h2 className="mt-5 text-xl font-extrabold text-ink xl:col-start-2 xl:row-start-1 xl:mt-0">Daily Adjustment Logs</h2>
        <div className="mt-3 space-y-3 xl:col-start-2 xl:row-start-2">
          {state.logs.length === 0 ? <p className="text-sm text-ink-soft">No adjustments yet.</p> : null}
          {state.logs.map((log) => (
            <article key={log.id} className="rounded-2xl border-l-4 border-ocean bg-canvas px-4 py-3 shadow-sm">
              <p className="font-bold text-ink">
                {formatClock(log.at)} • {log.title}
              </p>
              <p className="mt-1 text-ink">{log.summary}</p>
              <p className="mt-2 text-sm text-ink-soft">• Updated by {actorLabel(log.actorRole)}</p>
            </article>
          ))}
        </div>
      </section>

      <p className="mt-8 text-center text-sm text-muted">ShiftMate Admin Panel</p>
      <p className="mt-6 pb-6 text-center text-sm text-muted">© 2026 Shift Mate</p>
    </div>
  );
}
