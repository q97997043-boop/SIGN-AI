"use client";
import { Badge, Card, Notice, Spinner } from "@/components/ui";
import { useDataset } from "@/lib/hooks/useDataset";
import type { SourceRecord } from "@/lib/dictionary/types";

const REUSE: Record<SourceRecord["reuseStatus"], { label: string; tone: "success" | "warning" | "error" | "neutral" }> = {
  permitted: { label: "Foydalanish mumkin", tone: "success" },
  "permission-required": { label: "Ruxsat kerak", tone: "warning" },
  "not-permitted": { label: "Ruxsat yoʻq", tone: "error" },
  unknown: { label: "Nomaʼlum", tone: "neutral" },
};

export function SourcesList() {
  const { data, error } = useDataset();
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data) return <Spinner label="Yuklanmoqda…" />;
  return (
    <ul className="space-y-3">
      {data.sources.map((s) => (
        <li key={s.id}>
          <Card as="article" className="space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="text-lg font-bold">
                {s.url ? <a href={s.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">{s.name}</a> : s.name}
              </h2>
              <Badge tone={REUSE[s.reuseStatus].tone}>{REUSE[s.reuseStatus].label}</Badge>
            </div>
            {s.operator && <p className="text-sm text-muted">Operator: {s.operator}</p>}
            <p>{s.licenseFinding}</p>
            {s.notes && <p className="text-sm text-muted">{s.notes}</p>}
            <p className="text-xs text-muted">Tekshirilgan sana: {s.checkedAt}</p>
          </Card>
        </li>
      ))}
    </ul>
  );
}
