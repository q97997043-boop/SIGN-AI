import type { ReactNode } from "react";

export function Section({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-h` : undefined} className="scroll-mt-24 rounded-[var(--radius-card)] border border-line bg-surface p-6">
      <h2 id={id ? `${id}-h` : undefined} className="mb-3 text-2xl font-bold">{title}</h2>
      <div className="space-y-3 text-lg leading-relaxed [&_li]:ml-6 [&_li]:list-disc [&_ul]:space-y-1.5">{children}</div>
    </section>
  );
}
