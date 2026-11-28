import { CheckIcon } from "@/components/icons";
import { cx } from "@/components/ui";

export type StageState = "done" | "active" | "pending" | "blocked";

const STATE_TEXT: Record<StageState, string> = {
  done: "bajarildi",
  active: "jarayonda",
  pending: "kutilmoqda",
  blocked: "mavjud emas",
};

export const STAGES = ["Nutqni aniqlash", "Matn", "Tarjimaga tayyorlash", "Imo-ishora ketma-ketligi", "Video ijrosi"] as const;

/** Five-step translation timeline. Status is given as text, not only colour. */
export function PipelineStages({ states }: { states: StageState[] }) {
  return (
    <ol aria-label="Tarjima bosqichlari" className="grid grid-cols-5 gap-1 sm:gap-2">
      {STAGES.map((name, i) => {
        const st = states[i] ?? "pending";
        return (
          <li key={name} className="flex flex-col items-center gap-1 text-center" aria-label={`${i + 1}. ${name}: ${STATE_TEXT[st]}`}>
            <span
              aria-hidden="true"
              className={cx(
                "grid h-9 w-9 place-items-center rounded-full border-2 text-sm font-extrabold",
                st === "done" && "border-brand-600 bg-brand-600 text-white",
                st === "active" && "border-brand-600 bg-brand-50 text-brand-700",
                st === "pending" && "border-line bg-surface text-muted",
                st === "blocked" && "border-dashed border-warn-line bg-warn-bg text-warn-ink",
              )}
            >
              {st === "done" ? <CheckIcon size={16} /> : st === "blocked" ? "–" : i + 1}
            </span>
            <span className="text-[0.7rem] leading-tight font-semibold sm:text-sm" aria-hidden="true">{name}</span>
            <span className="hidden text-xs text-muted sm:block" aria-hidden="true">{STATE_TEXT[st]}</span>
          </li>
        );
      })}
    </ol>
  );
}
