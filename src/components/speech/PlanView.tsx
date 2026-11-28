import { AlertIcon, CheckIcon, InfoIcon } from "@/components/icons";
import { Badge, Notice } from "@/components/ui";
import { SENTENCE_TYPE_LABELS } from "@/lib/translate/analyze";
import { STEP_LABELS, type Step, type TranslationPlan } from "@/lib/translate/plan";

function StepBadge({ step }: { step: Step }) {
  if (step.kind === "unavailable")
    return (
      <Badge tone="warning">
        <AlertIcon size={14} /> {STEP_LABELS.unavailable}
      </Badge>
    );
  if (step.kind === "fingerspell")
    return (
      <Badge tone="info">
        <InfoIcon size={14} /> {STEP_LABELS.fingerspell}
      </Badge>
    );
  return (
    <Badge tone="success">
      <CheckIcon size={14} /> {STEP_LABELS[step.kind]} · {step.level}-daraja
    </Badge>
  );
}

/** Shows the sentence analysis and gloss plan for every sentence. */
export function PlanView({ plan }: { plan: TranslationPlan }) {
  return (
    <section aria-labelledby="plan-h" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="plan-h" className="text-xl font-bold">Tarjima rejasi</h2>
        <Badge tone={plan.coverage.covered ? "success" : "neutral"}>
          Qamrov: {plan.coverage.covered} / {plan.coverage.tokens} soʻz
        </Badge>
      </div>
      {plan.corrections.length > 0 && (
        <Notice tone="info" title="Matn avtomatik tuzatildi">
          <ul className="list-disc pl-5">
            {plan.corrections.map((c, i) => (
              <li key={i}>
                «{c.from}» → «{c.to}»
              </li>
            ))}
          </ul>
        </Notice>
      )}
      <ol className="space-y-3">
        {plan.sentences.map((s, i) => (
          <li key={i} className="rounded-2xl border border-line bg-surface p-4" data-testid="plan-sentence">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <p className="text-lg font-bold">{s.text}</p>
              <Badge tone="neutral">{SENTENCE_TYPE_LABELS[s.type]}</Badge>
            </div>
            <ul className="space-y-2">
              {s.steps.map((st, j) => (
                <li key={j} className="flex flex-col gap-1 rounded-xl bg-canvas p-3 sm:flex-row sm:items-center sm:justify-between" data-kind={st.kind}>
                  <span className="font-semibold">
                    «{st.text}»
                    {st.clips.length > 0 && (
                      <span className="ml-2 text-sm font-normal text-muted">
                        → {st.clips.map((c) => c.gloss ?? c.label).join(" · ")}
                      </span>
                    )}
                  </span>
                  <StepBadge step={st} />
                  {st.note && <span className="text-sm text-muted sm:basis-full">{st.note}</span>}
                </li>
              ))}
            </ul>
            {s.warnings.map((w, k) => (
              <p key={k} className="mt-2 flex gap-2 text-sm font-semibold text-warn-ink">
                <AlertIcon size={16} className="mt-0.5 shrink-0" /> {w}
              </p>
            ))}
          </li>
        ))}
      </ol>
    </section>
  );
}
