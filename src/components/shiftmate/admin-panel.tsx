import { Activity, DoorOpen, Lock, Upload } from "lucide-react";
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
  const lockedRooms = state.rooms.filter((room) => room.locked).length;
  const availableRooms = state.rooms.length - lockedRooms;

  function report(result: { added: string[]; skipped: string[] }) {
    const parts: string[] = [];
    if (result.added.length) parts.push(`Added ${result.added.join(", ")}.`);
    if (result.skipped.length) parts.push(result.skipped.join(" "));
    setNote(parts.join(" ") || "Nothing to import.");
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-7 lg:px-10 lg:py-8">
      <div className="mx-auto w-full max-w-6xl">
        <div className="lg:hidden">
          <Logo />
        </div>
        <header className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mt-0">
          <div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.18em] text-ocean">
              Staff workspace
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Department Admin
            </h1>
            <p className="mt-2 text-base font-semibold text-ink-soft">
              Academic operations, room access, and class updates.
            </p>
          </div>
          <div className="hidden items-center gap-2 rounded-full bg-ok-soft px-4 py-2 text-sm font-bold text-ok sm:inline-flex">
            <span className="size-2 rounded-full bg-ok" />
            Operations active
          </div>
        </header>

        <section className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <article className="flex items-center gap-4 rounded-2xl border border-line bg-canvas p-4 shadow-sm sm:p-5">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-ocean-soft text-ocean">
              <DoorOpen className="size-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-ink-soft">Rooms available</p>
              <p className="mt-0.5 text-2xl font-extrabold text-ink">
                {availableRooms}
                <span className="ml-1 text-sm font-semibold text-muted">
                  / {state.rooms.length}
                </span>
              </p>
            </div>
          </article>
          <article className="flex items-center gap-4 rounded-2xl border border-line bg-canvas p-4 shadow-sm sm:p-5">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-ice text-ink-soft">
              <Lock className="size-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-ink-soft">Rooms locked</p>
              <p className="mt-0.5 text-2xl font-extrabold text-ink">{lockedRooms}</p>
            </div>
          </article>
          <article className="flex items-center gap-4 rounded-2xl border border-line bg-canvas p-4 shadow-sm sm:p-5">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-ice text-ink-soft">
              <Activity className="size-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-ink-soft">Adjustments today</p>
              <p className="mt-0.5 text-2xl font-extrabold text-ink">{state.logs.length}</p>
            </div>
          </article>
        </section>

        <section className="mt-6 grid gap-5 lg:grid-cols-12 lg:items-start">
          <div className="rounded-3xl border border-line bg-ice p-4 shadow-sm sm:p-6 lg:col-span-5">
            <div className="mb-4">
              <h2 className="text-lg font-extrabold text-ink">Operations</h2>
              <p className="mt-1 text-sm text-ink-soft">Manage semester data and room access.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPanel((value) => (value === "import" ? null : "import"))}
                className={cn(
                  "flex min-h-32 flex-col items-start justify-between rounded-2xl bg-ocean p-4 text-left text-base font-bold text-on-ocean shadow-sm transition hover:bg-ocean-deep sm:p-5",
                  panel === "import" && "ring-2 ring-ink",
                )}
              >
                <Upload className="size-6" />
                <span>Import semester CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setPanel((value) => (value === "lock" ? null : "lock"))}
                className={cn(
                  "flex min-h-32 flex-col items-start justify-between rounded-2xl border border-ocean/40 bg-canvas p-4 text-left text-base font-bold text-ocean shadow-sm transition hover:border-ocean hover:bg-ocean-soft sm:p-5",
                  panel === "lock" && "ring-2 ring-ink",
                )}
              >
                <Lock className="size-6" />
                <span>Room lock control</span>
              </button>
            </div>

            {panel === "import" ? (
              <div className="mt-4 rounded-2xl bg-canvas p-4">
                <p className="text-sm text-ink-soft">
                  Columns: course, class, department, lecturer, start, end, room. Use Online to skip
                  a room.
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
              <div className="mt-4 space-y-2 rounded-2xl bg-canvas p-4">
                <p className="text-sm text-ink-soft">
                  Lock a room for a faculty meeting. Locked rooms drop out of the conflict-free
                  list.
                </p>
                {state.rooms.map((room) => {
                  const card = cards.find((item) => item.id === room.id);
                  return (
                    <div
                      key={room.id}
                      className="flex min-h-11 items-center justify-between gap-3 border-b border-line py-2 last:border-b-0"
                    >
                      <div>
                        <p className="font-bold text-ink">{room.id}</p>
                        <p className="text-xs font-semibold text-ink-soft">
                          {room.locked ? "Locked" : card?.badge}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={room.locked}
                        aria-label={`${room.locked ? "Unlock" : "Lock"} ${room.id}`}
                        onClick={() => toggleLock(room.id)}
                        className={cn(
                          "relative h-7 w-12 shrink-0 rounded-full",
                          room.locked ? "bg-locked" : "bg-ok",
                        )}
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
          </div>

          <div className="rounded-3xl border border-line bg-canvas p-4 shadow-sm sm:p-6 lg:col-span-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-ink">Daily adjustment logs</h2>
                <p className="mt-1 text-sm text-ink-soft">A live record of class status changes.</p>
              </div>
              <span className="rounded-full bg-ocean-soft px-3 py-1 text-xs font-extrabold text-ocean">
                {state.logs.length} total
              </span>
            </div>
            <div className="mt-5 space-y-3">
              {state.logs.length === 0 ? (
                <p className="rounded-2xl bg-ice p-5 text-sm font-semibold text-ink-soft">
                  No adjustments yet. Updates will appear here.
                </p>
              ) : null}
              {state.logs.map((log) => (
                <article
                  key={log.id}
                  className="relative rounded-2xl bg-ice/70 p-4 pl-5 before:absolute before:inset-y-4 before:left-0 before:w-1 before:rounded-full before:bg-ocean"
                >
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <p className="font-bold text-ink">{log.title}</p>
                    <time className="text-xs font-bold text-ink-soft">{formatClock(log.at)}</time>
                  </div>
                  <p className="mt-2 text-sm text-ink">{log.summary}</p>
                  <p className="mt-3 text-xs font-semibold text-ink-soft">
                    Updated by {actorLabel(log.actorRole)}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <p className="mt-8 pb-4 text-center text-xs text-muted">
          ShiftMate · Department operations
        </p>
      </div>
    </div>
  );
}
