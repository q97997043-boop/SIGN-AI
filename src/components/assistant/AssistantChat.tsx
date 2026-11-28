"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useDataset } from "@/lib/hooks/useDataset";
import { buildIndex, planTranslation } from "@/lib/translate/plan";
import { SendIcon, VolumeIcon } from "@/components/icons";
import { Button, Card, GeneratedLabel, Notice, Spinner, cx } from "@/components/ui";
import { LargeTextDialog } from "@/components/speech/LargeTextDialog";
import type { AssistantMode, AssistantResponse, ChatMessage } from "@/lib/assistant/types";
import { MAX_INPUT_CHARS } from "@/lib/assistant/types";
import { useSettings } from "@/lib/hooks/useStores";
import { speak } from "@/lib/speech/tts";
import { saveHistory } from "@/lib/storage/stores";

const MODES: { id: AssistantMode; label: string; hint: string; placeholder: string }[] = [
  { id: "simplify", label: "Soddalashtirish", hint: "Murakkab matnni qisqa, oddiy jumlalarga aylantiradi.", placeholder: "Murakkab matnni shu yerga qoʻying…" },
  { id: "compose", label: "Xabar tuzish", hint: "Aytmoqchi boʻlgan fikringizdan muloyim xabar tuzadi.", placeholder: "Masalan: ertaga shifokor qabuliga yozilmoqchiman" },
  { id: "chat", label: "Savol-javob", hint: "Qisqa savollarga oddiy tilda javob beradi.", placeholder: "Savolingizni yozing…" },
];

type Suggestion = { id: string; label: string; gloss: string | null };
type Msg = ChatMessage & { meta?: Pick<AssistantResponse, "source" | "model" | "notice">; suggestions?: Suggestion[] };

export function AssistantChat() {
  const settings = useSettings();
  const [mode, setMode] = useState<AssistantMode>("simplify");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [big, setBig] = useState<string | null>(null);
  const [copied, setCopied] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const current = MODES.find((m) => m.id === mode)!;
  const { data } = useDataset();
  const index = useMemo(() => (data ? buildIndex(data) : null), [data]);
  const suggest = (text: string): Suggestion[] => {
    if (!index) return [];
    const seen = new Map<string, Suggestion>();
    for (const c of planTranslation(text, index).clips) seen.set(c.entryId, { id: c.entryId, label: c.label, gloss: c.gloss });
    return [...seen.values()];
  };

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest", behavior: settings.reduceMotion ? "auto" : "smooth" });
  }, [msgs, loading, settings.reduceMotion]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setError(null);
    const next: Msg[] = [...msgs, { role: "user", content: text }];
    setMsgs(next);
    setInput("");
    setLoading(true);
    try {
      const r = await fetch("/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode, messages: next.map(({ role, content }) => ({ role, content })) }),
      });
      const data = (await r.json()) as AssistantResponse & { error?: string };
      if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
      setMsgs((m) => [
        ...m,
        {
          role: "assistant",
          content: data.reply,
          meta: { source: data.source, model: data.model, notice: data.notice },
          suggestions: suggest(`${text} ${mode === "compose" ? data.reply : ""}`),
        },
      ]);
      saveHistory({ kind: "assistant", input: text, output: data.reply, engine: data.source === "ai" ? `ai:${data.model}` : "rules" });
    } catch (e) {
      setError(`Javob olib boʻlmadi: ${(e as Error).message}`);
      setMsgs((m) => m.slice(0, -1));
      setInput(text);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <Card className="flex min-h-[32rem] flex-col gap-4">
        <fieldset>
          <legend className="mb-2 font-bold">Rejim</legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {MODES.map((m) => (
              <label
                key={m.id}
                className={cx(
                  "flex min-h-12 cursor-pointer items-center justify-center rounded-xl border-2 px-3 text-center font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-brand-600",
                  mode === m.id ? "border-brand-600 bg-brand-50 text-brand-800" : "border-line hover:border-brand-300",
                )}
              >
                <input type="radio" name="mode" value={m.id} checked={mode === m.id} onChange={() => setMode(m.id)} className="sr-only" />
                {m.label}
              </label>
            ))}
          </div>
          <p className="mt-2 text-sm text-muted">{current.hint}</p>
        </fieldset>

        <div role="log" aria-live="polite" aria-label="Suhbat" className="flex-1 space-y-3 overflow-y-auto rounded-2xl bg-canvas p-3">
          {msgs.length === 0 && <p className="p-4 text-center text-muted">Hali xabar yoʻq. Quyida matn kiriting.</p>}
          {msgs.map((m, i) => (
            <div key={i} className={cx("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              <div
                className={cx(
                  "max-w-[90%] rounded-2xl px-4 py-3",
                  m.role === "user" ? "bg-brand-600 text-white" : "border border-line bg-surface",
                )}
              >
                <p className="sr-only">{m.role === "user" ? "Siz:" : "Yordamchi:"}</p>
                {m.meta && (
                  <div className="mb-2">
                    <GeneratedLabel source={m.meta.source} model={m.meta.model} />
                  </div>
                )}
                <p className="text-lg whitespace-pre-wrap">{m.content}</p>
                {m.meta?.notice && <p className="mt-2 text-xs text-muted">{m.meta.notice}</p>}
                {m.role === "assistant" && (
                  <div className="mt-3 rounded-xl border-2 border-ok/30 bg-ok-bg p-3" data-testid="dictionary-suggestions">
                    <p className="text-sm font-bold text-ok">Tasdiqlangan lugʻatdan (AI emas)</p>
                    {m.suggestions?.length ? (
                      <ul className="mt-1 flex flex-wrap gap-2">
                        {m.suggestions.map((sg) => (
                          <li key={sg.id}>
                            <Link href={`/dictionary?q=${encodeURIComponent(sg.label)}`} className="inline-flex min-h-10 items-center rounded-lg bg-surface px-3 text-sm font-semibold underline">
                              {sg.label}{sg.gloss ? ` · ${sg.gloss}` : ""}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-ok">Bu matn uchun tasdiqlangan imo-ishora topilmadi.</p>
                    )}
                  </div>
                )}
                {m.role === "assistant" && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    <Button variant="ghost" className="min-h-9 px-2 text-sm" onClick={() => speak(m.content, { rate: settings.speechRate, voiceURI: settings.voiceURI })}>
                      <VolumeIcon size={16} /> Tinglash
                    </Button>
                    <Button
                      variant="ghost"
                      className="min-h-9 px-2 text-sm"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(m.content);
                          setCopied(i);
                        } catch {
                          setCopied(null);
                        }
                      }}
                    >
                      {copied === i ? "Nusxalandi ✓" : "Nusxalash"}
                    </Button>
                    <Button variant="ghost" className="min-h-9 px-2 text-sm" onClick={() => setBig(m.content)}>
                      Katta koʻrsatish
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="px-2">
              <Spinner label="Javob tayyorlanmoqda…" />
            </div>
          )}
          <div ref={endRef} />
        </div>

        {error && <Notice tone="error" live="assertive">{error}</Notice>}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
          className="space-y-2"
        >
          <label htmlFor="chat-input" className="sr-only">Xabaringiz</label>
          <textarea
            id="chat-input"
            value={input}
            maxLength={MAX_INPUT_CHARS}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
            rows={3}
            placeholder={current.placeholder}
            className="w-full rounded-xl border-2 border-line bg-surface p-3 text-lg"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-muted">Enter — yuborish, Shift+Enter — yangi qator</span>
            <Button type="submit" size="lg" disabled={!input.trim() || loading}>
              <SendIcon /> Yuborish
            </Button>
          </div>
        </form>
      </Card>

      <aside className="space-y-4">
        <Notice tone="info" title="AI javoblari belgilanadi">
          «AI yaratgan» belgisi boʻlgan javoblar til modeli tomonidan yaratilgan va xato boʻlishi mumkin. «Qoida asosida»
          javoblar AI emas — oddiy matn qoidalari. Yashil «Tasdiqlangan lugʻatdan» bloki esa AI emas: u faqat ekspert
          tasdiqlagan imo-ishoralarni koʻrsatadi.
        </Notice>
        <Notice tone="warning" title="Muhim">
          Tibbiy, huquqiy yoki favqulodda holatlarda faqat AI ga tayanmang. Favqulodda holatda 112 raqamiga murojaat
          qiling.
        </Notice>
        <p className="text-sm text-muted">
          Yozgan matningiz faqat javob olish uchun serverga, AI ulangan boʻlsa — AI provayderiga yuboriladi.
          {settings.historyConsent ? " Tarix yoqilgan: suhbatlar qurilmangizda saqlanadi." : " Tarix oʻchirilgan."}
        </p>
      </aside>

      {big && <LargeTextDialog text={big} onClose={() => setBig(null)} />}
    </div>
  );
}
