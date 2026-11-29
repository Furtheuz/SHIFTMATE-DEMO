import mark from "@/assets/logo-mark.png";
import { cn } from "@/lib/utils";

export function Logo({ large = false, word = true }: { large?: boolean; word?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <img src={mark} alt="" className={large ? "size-20 object-contain" : "size-11 object-contain"} />
      {word ? (
        <span className={cn("font-extrabold tracking-tight text-ink", large ? "text-4xl" : "text-2xl")}>
          Shift<span className="text-ocean">Mate</span>
        </span>
      ) : null}
    </div>
  );
}
