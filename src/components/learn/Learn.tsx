"use client";
import { useEffect, useMemo, useState } from "react";
import { CheckIcon, LockIcon, XIcon } from "@/components/icons";
import { Badge, Button, Card, Notice, Spinner, cx } from "@/components/ui";
import { isVerifiedPublishable } from "@/lib/dictionary/integrity";
import type { SignEntry } from "@/lib/dictionary/types";
import { useDataset } from "@/lib/hooks/useDataset";
import { buildQuiz, MIN_QUIZ_ENTRIES, type QuizQuestion } from "@/lib/learn/quiz";

interface Lesson {
  id: string;
  title: string;
  kind: "text" | "dactyl" | "entries";
  body?: string[];
  category?: string;
}

function ClipTile({ e }: { e: SignEntry }) {
  const ok = isVerifiedPublishable(e) && e.video;
  return (
    <li className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-3 text-center">
      <span className="text-2xl font-extrabold">{e.phrase}</span>
      {ok ? (
        <video src={e.video!.url} controls muted loop playsInline preload="none" aria-label={`Imo-ishora: ${e.phrase}`} className="aspect-square w-full rounded-xl bg-navy-deep object-cover" />
      ) : (
        <span className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-warn-line bg-warn-bg/40 p-2 text-xs font-semibold text-warn-ink">
          Video yoʻq
        </span>
      )}
    </li>
  );
}

function Quiz({ entries }: { entries: SignEntry[] }) {
  const [seed, setSeed] = useState(1);
  const quiz = useMemo<QuizQuestion[] | null>(() => buildQuiz(entries, 5, seed), [entries, seed]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  if (!quiz)
    return (
      <Notice tone="warning" title="Viktorina hozircha mavjud emas">
        Viktorina uchun kamida {MIN_QUIZ_ENTRIES} ta tasdiqlangan imo-ishora videosi kerak. Biz savollarni
        tasdiqlanmagan kontent asosida tuzmaymiz.
      </Notice>
    );
  const q = quiz[i];
  if (!q)
    return (
      <div className="space-y-3 text-center">
        <p className="text-2xl font-extrabold">Natija: {score} / {quiz.length}</p>
        <Button onClick={() => { setSeed((s) => s + 1); setI(0); setScore(0); setPicked(null); }}>Qaytadan</Button>
      </div>
    );
  return (
    <div className="space-y-3">
      <p className="font-semibold">Savol {i + 1} / {quiz.length}: videoda qaysi soʻz koʻrsatilgan?</p>
      <video src={q.entry.video!.url} autoPlay muted loop playsInline aria-label="Viktorina videosi" className="aspect-video w-full rounded-xl bg-navy-deep" />
      <div className="grid grid-cols-2 gap-2">
        {q.options.map((o) => {
          const correct = picked && o === q.answer;
          const wrong = picked === o && o !== q.answer;
          return (
            <button
              key={o}
              type="button"
              disabled={!!picked}
              onClick={() => {
                setPicked(o);
                if (o === q.answer) setScore((s) => s + 1);
              }}
              className={cx(
                "flex min-h-14 items-center justify-center gap-2 rounded-xl border-2 text-lg font-bold",
                correct ? "border-ok bg-ok-bg text-ok" : wrong ? "border-danger bg-danger-bg text-danger" : "border-line bg-surface",
              )}
            >
              {correct && <CheckIcon size={18} />}
              {wrong && <XIcon size={18} />}
              {o}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="flex items-center justify-between">
          <p role="status" className="font-semibold">{picked === q.answer ? "Toʻgʻri!" : `Notoʻgʻri. Javob: ${q.answer}`}</p>
          <Button onClick={() => { setI(i + 1); setPicked(null); }}>Keyingisi</Button>
        </div>
      )}
    </div>
  );
}

export function Learn() {
  const { data, error } = useDataset();
  const [lessons, setLessons] = useState<Lesson[] | null>(null);
  const [open, setOpen] = useState<string>("intro");
  useEffect(() => {
    fetch("/data/lessons.json")
      .then((r) => r.json())
      .then((d: { lessons: Lesson[] }) => setLessons(d.lessons))
      .catch(() => setLessons([]));
  }, []);
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data || !lessons) return <Spinner label="Darslar yuklanmoqda…" />;

  const entries = data.entries;
  const verifiedIn = (pred: (e: SignEntry) => boolean) => entries.filter((e) => pred(e) && isVerifiedPublishable(e)).length;
  const current = lessons.find((l) => l.id === open);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <nav aria-label="Darslar">
        <ul className="space-y-2">
          {lessons.map((l) => {
            const n = l.kind === "dactyl" ? verifiedIn((e) => e.kind === "dactyl") : l.kind === "entries" ? verifiedIn((e) => e.category === l.category) : -1;
            const locked = n === 0;
            return (
              <li key={l.id}>
                <button
                  type="button"
                  aria-current={open === l.id ? "true" : undefined}
                  onClick={() => setOpen(l.id)}
                  className={cx(
                    "flex min-h-12 w-full items-center justify-between gap-2 rounded-xl border-2 px-4 text-left font-semibold",
                    open === l.id ? "border-brand-600 bg-brand-50" : "border-line bg-surface",
                  )}
                >
                  {l.title}
                  {locked ? (
                    <Badge tone="neutral"><LockIcon size={14} /> Tayyorlanmoqda</Badge>
                  ) : n > 0 ? (
                    <Badge tone="success">{n} video</Badge>
                  ) : null}
                </button>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              aria-current={open === "quiz" ? "true" : undefined}
              onClick={() => setOpen("quiz")}
              className={cx("flex min-h-12 w-full items-center rounded-xl border-2 px-4 font-semibold", open === "quiz" ? "border-brand-600 bg-brand-50" : "border-line bg-surface")}
            >
              Mashq: viktorina
            </button>
          </li>
        </ul>
      </nav>
      <Card as="section">
        {open === "quiz" ? (
          <>
            <h2 className="mb-3 text-2xl font-bold">Viktorina</h2>
            <Quiz entries={entries} />
          </>
        ) : current?.kind === "text" ? (
          <>
            <h2 className="mb-3 text-2xl font-bold">{current.title}</h2>
            <ul className="space-y-3 text-lg">
              {current.body?.map((b, i) => <li key={i} className="rounded-xl bg-canvas p-3">{b}</li>)}
            </ul>
          </>
        ) : current ? (
          <>
            <h2 className="mb-2 text-2xl font-bold">{current.title}</h2>
            {(current.kind === "dactyl" ? verifiedIn((e) => e.kind === "dactyl") : verifiedIn((e) => e.category === current.category)) === 0 && (
              <Notice tone="warning" className="mb-4">
                Bu dars uchun tasdiqlangan videolar hali qoʻshilmagan. Quyida faqat dars tuzilmasi koʻrsatilgan.
              </Notice>
            )}
            <ul className={cx("grid gap-3", current.kind === "dactyl" ? "grid-cols-3 sm:grid-cols-5 lg:grid-cols-6" : "grid-cols-2 sm:grid-cols-3")}>
              {entries
                .filter((e) => (current.kind === "dactyl" ? e.kind === "dactyl" : e.category === current.category))
                .map((e) => <ClipTile key={e.id} e={e} />)}
            </ul>
          </>
        ) : null}
      </Card>
    </div>
  );
}
