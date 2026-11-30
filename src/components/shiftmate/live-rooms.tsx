import { useMemo, useState } from "react";
import { roomCards } from "@/lib/shiftmate/logic";
import { useShift } from "@/lib/shiftmate/store";
import { FACULTY } from "@/lib/shiftmate/types";
import { cn } from "@/lib/utils";

type Filter = "all" | "available" | "occupied";

const BADGE: Record<string, string> = {
  available: "bg-ok-soft text-ok",
  occupied: "bg-busy text-on-ocean",
  booked: "bg-ocean text-on-ocean",
  locked: "bg-locked text-on-ocean",
};

export function LiveRooms() {
  const { state } = useShift();
  const [filter, setFilter] = useState<Filter>("all");
  const cards = useMemo(() => (state ? roomCards(state) : []), [state]);
  if (!state) return null;

  const available = cards.filter((card) => card.tone === "available").length;
  const occupied = cards.length - available;
  const visible = cards.filter((card) => {
    if (filter === "available") return card.tone === "available";
    if (filter === "occupied") return card.tone !== "available";
    return true;
  });

  const pills: { id: Filter; label: string }[] = [
    { id: "all", label: `All (${cards.length})` },
    { id: "available", label: `Available (${available})` },
    { id: "occupied", label: `Occupied (${occupied})` },
  ];

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-7 lg:px-10 lg:py-8">
      <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Live Classroom Status</h1>
      <p className="mt-1 text-base font-medium text-ink-soft">
        {FACULTY} • {cards.length} Rooms
      </p>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {pills.map((pill) => (
          <button
            key={pill.id}
            type="button"
            aria-pressed={filter === pill.id}
            onClick={() => setFilter(pill.id)}
            className={cn(
              "h-11 shrink-0 rounded-full px-4 text-sm font-bold",
              filter === pill.id ? "bg-ocean text-on-ocean" : "bg-ice text-ink",
            )}
          >
            {pill.label}
          </button>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 pb-6 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 2xl:grid-cols-5">
        {visible.map((card) => (
          <article key={card.id} className="flex min-h-36 flex-col rounded-3xl bg-ice p-4">
            <h2 className="text-2xl font-extrabold text-ink">{card.id}</h2>
            <span className={cn("mt-2 w-fit rounded-full px-3 py-1 text-sm font-bold", BADGE[card.tone])}>{card.badge}</span>
            {card.title ? <p className="mt-3 text-sm font-semibold text-ink-soft">{card.title}</p> : null}
            {card.detail ? <p className="mt-1 text-sm text-ink-soft">{card.detail}</p> : null}
          </article>
        ))}
      </div>
      {visible.length === 0 ? <p className="pb-6 text-sm font-semibold text-ink-soft">No rooms in this filter.</p> : null}
    </div>
  );
}
