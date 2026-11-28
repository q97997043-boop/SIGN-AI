"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { EditIcon } from "@/components/icons";
import { Badge, Button, Card, Notice, Spinner, cx } from "@/components/ui";
import { canEdit, canPublish, computeStats, parseLines, ROLE_LABELS, validateTemplate, type Role } from "@/lib/admin/validate";
import { isVerifiedPublishable } from "@/lib/dictionary/integrity";
import { rowToEntry, type EntryRow } from "@/lib/dictionary/repository";
import { STATUS_LABELS, type EntryStatus, type PhraseTemplate, type SignEntry, type SourceRecord } from "@/lib/dictionary/types";
import { useDataset } from "@/lib/hooks/useDataset";
import { useHydrated } from "@/lib/hooks/useStores";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { EntryForm, emptyEntry } from "./EntryForm";
import { Field, Select, TextArea, TextInput } from "./fields";

function StatsGrid({ entries, templates }: { entries: SignEntry[]; templates: PhraseTemplate[] }) {
  const s = computeStats(entries, templates);
  const cells = [
    ["Jami yozuvlar", s.total],
    ["Tasdiqlangan (video bilan)", s.verifiedWithVideo],
    ["Qoralama", s.byStatus.draft ?? 0],
    ["Tekshiruvda", s.byStatus.pending ?? 0],
    ["Rad etilgan", s.byStatus.rejected ?? 0],
    ["Tasdiqlangan daktil harflari", s.dactylVerified],
    ["Tasdiqlangan ibora shablonlari", s.templatesVerified],
    ["Oʻqitishga ruxsat berilgan", s.trainingAllowed],
  ] as const;
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4" data-testid="admin-stats">
      {cells.map(([k, v]) => (
        <li key={k} className="rounded-2xl border border-line bg-surface p-4">
          <p className="text-3xl font-extrabold text-navy">{v}</p>
          <p className="text-sm text-muted">{k}</p>
        </li>
      ))}
    </ul>
  );
}

function SetupGuide() {
  const { data } = useDataset();
  return (
    <div className="space-y-5">
      <Notice tone="warning" title="Admin panel uchun Supabase sozlanmagan" live="polite">
        Lugʻat yozuvlarini qoʻshish, video yuklash va tasdiqlash uchun maʼlumotlar bazasi va autentifikatsiya kerak.
        Hozir sayt faqat <code>public/data/*.json</code> fayllaridan oʻqiydi (oʻzgartirib boʻlmaydi).
      </Notice>
      <Card>
        <h2 className="mb-3 text-xl font-bold">Sozlash bosqichlari</h2>
        <ol className="list-decimal space-y-2 pl-5">
          <li>Supabase loyihasini yarating va <code>supabase/schema.sql</code> ni SQL Editor’da ishga tushiring.</li>
          <li>Authentication → Email (magic link) ni yoqing.</li>
          <li><code>.env.local</code> (yoki Vercel Environment Variables) ga <code>NEXT_PUBLIC_SUPABASE_URL</code> va <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> ni qoʻshing.</li>
          <li>Birinchi kirgandan keyin SQL orqali oʻzingizni administrator qiling: <code>update profiles set role = &apos;admin&apos; where email = &apos;…&apos;;</code></li>
        </ol>
      </Card>
      {data && (
        <section aria-labelledby="local-stats" className="space-y-3">
          <h2 id="local-stats" className="text-xl font-bold">Joriy maʼlumotlar statistikasi (faqat oʻqish)</h2>
          <StatsGrid entries={data.entries} templates={data.templates} />
        </section>
      )}
    </div>
  );
}

function SignIn({ sb }: { sb: SupabaseClient }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [msg, setMsg] = useState("");
  return (
    <Card className="mx-auto max-w-md space-y-4">
      <h2 className="text-xl font-bold">Kirish</h2>
      <p className="text-muted">Email manzilingizga kirish havolasi yuboriladi.</p>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setState("sending");
          const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/admin` } });
          if (error) {
            setState("error");
            setMsg(error.message);
          } else setState("sent");
        }}
      >
        <Field id="email" label="Email">
          <TextInput id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </Field>
        <Button type="submit" size="lg" className="w-full" disabled={state === "sending"}>Havola yuborish</Button>
      </form>
      {state === "sent" && <Notice tone="success" live="polite">Havola yuborildi. Pochtangizni tekshiring.</Notice>}
      {state === "error" && <Notice tone="error" live="assertive">{msg}</Notice>}
    </Card>
  );
}

type Tab = "stats" | "entries" | "templates" | "sources" | "contributions";

interface Contribution {
  id: string;
  user_id: string;
  kind: string;
  payload: { phrase?: string; meaning?: string; sourceUrl?: string; note?: string };
  status: "pending" | "approved" | "rejected";
  review_note: string | null;
  created_at: string;
}

function ContributionForm({ sb, onSent }: { sb: SupabaseClient; onSent: () => void }) {
  const [phrase, setPhrase] = useState("");
  const [meaning, setMeaning] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const { error } = await sb.from("contributions").insert({ kind: "new-entry", payload: { phrase, meaning, sourceUrl, note } });
        if (error) return setErr(error.message);
        setPhrase(""); setMeaning(""); setSourceUrl(""); setNote(""); setErr(null);
        onSent();
      }}
    >
      <Field id="c-phrase" label="Soʻz yoki ibora *"><TextInput id="c-phrase" required value={phrase} onChange={(e) => setPhrase(e.target.value)} /></Field>
      <Field id="c-meaning" label="Maʼnosi *"><TextInput id="c-meaning" required value={meaning} onChange={(e) => setMeaning(e.target.value)} /></Field>
      <Field id="c-src" label="Manba havolasi (litsenziyasi bilan)"><TextInput id="c-src" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} /></Field>
      <Field id="c-note" label="Izoh"><TextArea id="c-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      {err && <Notice tone="error">{err}</Notice>}
      <Button type="submit">Taklif yuborish</Button>
    </form>
  );
}

function Dashboard({ sb, role, session }: { sb: SupabaseClient; role: Role; session: Session }) {
  const [tab, setTab] = useState<Tab>(canEdit(role) ? "stats" : "contributions");
  const [entries, setEntries] = useState<SignEntry[]>([]);
  const [templates, setTemplates] = useState<PhraseTemplate[]>([]);
  const [sources, setSources] = useState<SourceRecord[]>([]);
  const [contribs, setContribs] = useState<Contribution[]>([]);
  const [editing, setEditing] = useState<SignEntry | null>(null);
  const [q, setQ] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    const [e, t, s, c] = await Promise.all([
      sb.from("dictionary_entries").select("*").order("phrase"),
      sb.from("phrase_templates").select("*").order("id"),
      sb.from("sources").select("*").order("name"),
      sb.from("contributions").select("*").order("created_at", { ascending: false }),
    ]);
    const firstErr = e.error ?? t.error ?? s.error ?? c.error;
    setErr(firstErr ? firstErr.message : null);
    setEntries(((e.data ?? []) as EntryRow[]).map(rowToEntry));
    setTemplates(
      (t.data ?? []).map((r: Record<string, unknown>) => ({
        id: r.id as string,
        patterns: (r.patterns as string[]) ?? [],
        glossSequence: (r.gloss_sequence as string[]) ?? [],
        phraseEntryId: (r.phrase_entry_id as string) ?? undefined,
        status: r.status as EntryStatus,
        verifiedBy: (r.verified_by as string) ?? undefined,
        verifiedAt: (r.verified_at as string) ?? undefined,
        notes: (r.notes as string) ?? undefined,
      })),
    );
    setSources(
      (s.data ?? []).map((r: Record<string, unknown>) => ({
        id: r.id as string,
        name: r.name as string,
        url: (r.url as string) ?? undefined,
        operator: (r.operator as string) ?? undefined,
        licenseFinding: (r.license_finding as string) ?? "",
        reuseStatus: r.reuse_status as SourceRecord["reuseStatus"],
        checkedAt: (r.checked_at as string) ?? "",
        notes: (r.notes as string) ?? undefined,
      })),
    );
    setContribs((c.data ?? []) as Contribution[]);
    setLoading(false);
  }, [sb]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  const byId = useMemo(() => new Map(entries.map((e) => [e.id, e])), [entries]);
  const tabs: { id: Tab; label: string; show: boolean }[] = [
    { id: "stats", label: "Statistika", show: canEdit(role) },
    { id: "entries", label: "Lugʻat yozuvlari", show: canEdit(role) },
    { id: "templates", label: "Ibora shablonlari", show: canEdit(role) },
    { id: "sources", label: "Manbalar", show: canEdit(role) },
    { id: "contributions", label: "Takliflar", show: true },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm">
          {session.user.email} · <Badge tone={role === "admin" ? "success" : "neutral"}>{ROLE_LABELS[role]}</Badge>
        </p>
        <Button variant="ghost" onClick={() => sb.auth.signOut()}>Chiqish</Button>
      </div>
      <div role="tablist" aria-label="Admin boʻlimlari" className="flex gap-1 overflow-x-auto rounded-2xl bg-canvas p-1">
        {tabs.filter((t) => t.show).map((t) => (
          <button key={t.id} role="tab" type="button" aria-selected={tab === t.id} onClick={() => { setTab(t.id); setEditing(null); }}
            className={cx("min-h-11 shrink-0 rounded-xl px-4 font-bold", tab === t.id ? "bg-surface text-brand-700 shadow-sm" : "text-muted")}>
            {t.label}
          </button>
        ))}
      </div>
      {err && <Notice tone="error" live="assertive">{err}</Notice>}
      {loading ? <Spinner label="Yuklanmoqda…" /> : null}

      {tab === "stats" && <StatsGrid entries={entries} templates={templates} />}

      {tab === "entries" && (editing ? (
        <Card>
          <h2 className="mb-4 text-xl font-bold">{editing.id ? `Tahrirlash: ${editing.phrase}` : "Yangi yozuv"}</h2>
          <EntryForm sb={sb} role={role} initial={editing} sources={sources} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); void reload(); }} />
        </Card>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setEditing(emptyEntry())}>Yangi yozuv</Button>
            <TextInput aria-label="Qidirish" placeholder="Qidirish…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
          </div>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
            {entries.filter((e) => !q || e.phrase.toLowerCase().includes(q.toLowerCase())).map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <span>
                  <strong>{e.phrase}</strong> {e.gloss && <span className="text-sm text-brand-700">· {e.gloss}</span>}
                  <span className="block text-xs text-muted">{e.id} · {e.license.name || "litsenziya yoʻq"}</span>
                </span>
                <span className="flex items-center gap-2">
                  <Badge tone={isVerifiedPublishable(e) ? "success" : "warning"}>{STATUS_LABELS[e.status]}</Badge>
                  <Button variant="ghost" className="min-h-10 px-2" onClick={() => setEditing(e)}><EditIcon size={16} /> Tahrirlash</Button>
                </span>
              </li>
            ))}
            {!entries.length && <li className="p-4 text-muted">Bazada yozuv yoʻq.</li>}
          </ul>
        </div>
      ))}

      {tab === "templates" && <TemplatesPanel sb={sb} role={role} templates={templates} byId={byId} onChange={reload} />}

      {tab === "sources" && <SourcesPanel sb={sb} sources={sources} onChange={reload} />}

      {tab === "contributions" && (
        <div className="space-y-4">
          <Card>
            <h2 className="mb-3 text-xl font-bold">Yangi soʻz yoki tuzatish taklif qilish</h2>
            <ContributionForm sb={sb} onSent={reload} />
          </Card>
          <ul className="space-y-2">
            {contribs.map((c) => (
              <li key={c.id}>
                <Card className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong>{c.payload.phrase}</strong>
                    <Badge tone={c.status === "approved" ? "success" : c.status === "rejected" ? "error" : "warning"}>
                      {{ pending: "Kutilmoqda", approved: "Qabul qilindi", rejected: "Rad etildi" }[c.status]}
                    </Badge>
                  </div>
                  <p className="text-sm">{c.payload.meaning}</p>
                  {c.payload.sourceUrl && <p className="text-sm text-muted">Manba: {c.payload.sourceUrl}</p>}
                  {c.payload.note && <p className="text-sm text-muted">{c.payload.note}</p>}
                  {c.review_note && <p className="text-sm">Izoh: {c.review_note}</p>}
                  {canPublish(role) && c.status === "pending" && (
                    <div className="flex gap-2">
                      <Button onClick={async () => { await sb.rpc("review_contribution", { p_id: c.id, p_status: "approved", p_note: null }); void reload(); }}>Qabul qilish (qoralama)</Button>
                      <Button variant="danger" onClick={async () => { const note = prompt("Rad etish sababi") ?? ""; await sb.rpc("review_contribution", { p_id: c.id, p_status: "rejected", p_note: note }); void reload(); }}>Rad etish</Button>
                    </div>
                  )}
                </Card>
              </li>
            ))}
            {!contribs.length && <li className="text-muted">Takliflar yoʻq.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

function TemplatesPanel({ sb, role, templates, byId, onChange }: { sb: SupabaseClient; role: Role; templates: PhraseTemplate[]; byId: Map<string, SignEntry>; onChange: () => void }) {
  const blank: PhraseTemplate = { id: "", patterns: [], glossSequence: [], status: "draft" };
  const [t, setT] = useState<PhraseTemplate | null>(null);
  const [err, setErr] = useState<string | null>(null);
  if (!t)
    return (
      <div className="space-y-3">
        <Button onClick={() => setT(blank)}>Yangi shablon</Button>
        <ul className="space-y-2">
          {templates.map((x) => (
            <li key={x.id}>
              <Card className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong>{x.patterns[0] ?? x.id}</strong>
                  <span className="block text-sm text-muted">Gloss: {x.glossSequence.map((id) => byId.get(id)?.gloss ?? id).join(" · ") || "—"}</span>
                </span>
                <span className="flex items-center gap-2">
                  <Badge tone={x.status === "verified" ? "success" : "warning"}>{STATUS_LABELS[x.status]}</Badge>
                  <Button variant="ghost" onClick={() => setT(x)}><EditIcon size={16} /> Tahrirlash</Button>
                </span>
              </Card>
            </li>
          ))}
        </ul>
      </div>
    );
  const errors = validateTemplate(t, byId, role);
  return (
    <Card className="space-y-3">
      <Field id="t-id" label="ID"><TextInput id="t-id" value={t.id} onChange={(e) => setT({ ...t, id: e.target.value })} /></Field>
      <Field id="t-pat" label="Oʻzbekcha iboralar (har biri yangi qatorda)">
        <TextArea id="t-pat" rows={3} value={t.patterns.join("\n")} onChange={(e) => setT({ ...t, patterns: parseLines(e.target.value) })} />
      </Field>
      <Field id="t-seq" label="Gloss ketma-ketligi — lugʻat ID lari, imo-ishora tili tartibida" hint="Masalan: salom, siz, yaxshi. Faqat ekspert belgilaydi.">
        <TextInput id="t-seq" value={t.glossSequence.join(", ")} onChange={(e) => setT({ ...t, glossSequence: parseLines(e.target.value) })} />
      </Field>
      <Field id="t-phr" label="Butun ibora videosi (ixtiyoriy, lugʻat ID)">
        <TextInput id="t-phr" value={t.phraseEntryId ?? ""} onChange={(e) => setT({ ...t, phraseEntryId: e.target.value || undefined })} />
      </Field>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field id="t-st" label="Holat">
          <Select id="t-st" value={t.status} onChange={(e) => setT({ ...t, status: e.target.value as EntryStatus })}>
            {(Object.keys(STATUS_LABELS) as EntryStatus[]).map((s) => <option key={s} value={s} disabled={s === "verified" && !canPublish(role)}>{STATUS_LABELS[s]}</option>)}
          </Select>
        </Field>
        <Field id="t-vby" label="Tasdiqlagan ekspert"><TextInput id="t-vby" value={t.verifiedBy ?? ""} onChange={(e) => setT({ ...t, verifiedBy: e.target.value || undefined })} /></Field>
        <Field id="t-vat" label="Sana"><TextInput id="t-vat" type="date" value={t.verifiedAt ?? ""} onChange={(e) => setT({ ...t, verifiedAt: e.target.value || undefined })} /></Field>
      </div>
      {errors.length > 0 && <Notice tone="warning"><ul className="list-disc pl-5">{errors.map((x) => <li key={x}>{x}</li>)}</ul></Notice>}
      {err && <Notice tone="error">{err}</Notice>}
      <div className="flex gap-2">
        <Button disabled={!t.id || errors.length > 0} onClick={async () => {
          const { error } = await sb.from("phrase_templates").upsert({
            id: t.id, patterns: t.patterns, gloss_sequence: t.glossSequence, phrase_entry_id: t.phraseEntryId ?? null,
            status: t.status, verified_by: t.verifiedBy ?? null, verified_at: t.verifiedAt ?? null, notes: t.notes ?? null,
          });
          if (error) return setErr(error.message);
          setT(null);
          onChange();
        }}>Saqlash</Button>
        <Button variant="secondary" onClick={() => setT(null)}>Bekor qilish</Button>
      </div>
    </Card>
  );
}

function SourcesPanel({ sb, sources, onChange }: { sb: SupabaseClient; sources: SourceRecord[]; onChange: () => void }) {
  const [s, setS] = useState<SourceRecord | null>(null);
  const [err, setErr] = useState<string | null>(null);
  if (!s)
    return (
      <div className="space-y-3">
        <Button onClick={() => setS({ id: "", name: "", licenseFinding: "", reuseStatus: "unknown", checkedAt: new Date().toISOString().slice(0, 10) })}>Yangi manba</Button>
        <ul className="space-y-2">
          {sources.map((x) => (
            <li key={x.id}>
              <Card className="flex flex-wrap items-center justify-between gap-2">
                <span><strong>{x.name}</strong><span className="block text-sm text-muted">{x.licenseFinding}</span></span>
                <Button variant="ghost" onClick={() => setS(x)}><EditIcon size={16} /> Tahrirlash</Button>
              </Card>
            </li>
          ))}
        </ul>
      </div>
    );
  return (
    <Card className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field id="s-id" label="ID"><TextInput id="s-id" value={s.id} onChange={(e) => setS({ ...s, id: e.target.value })} /></Field>
        <Field id="s-name" label="Nomi"><TextInput id="s-name" value={s.name} onChange={(e) => setS({ ...s, name: e.target.value })} /></Field>
        <Field id="s-url" label="URL"><TextInput id="s-url" value={s.url ?? ""} onChange={(e) => setS({ ...s, url: e.target.value || undefined })} /></Field>
        <Field id="s-reuse" label="Qayta foydalanish">
          <Select id="s-reuse" value={s.reuseStatus} onChange={(e) => setS({ ...s, reuseStatus: e.target.value as SourceRecord["reuseStatus"] })}>
            <option value="permitted">Ruxsat bor (litsenziya / yozma)</option>
            <option value="permission-required">Ruxsat kerak</option>
            <option value="not-permitted">Ruxsat yoʻq</option>
            <option value="unknown">Nomaʼlum</option>
          </Select>
        </Field>
      </div>
      <Field id="s-lic" label="Litsenziya boʻyicha topilgan maʼlumot"><TextArea id="s-lic" rows={3} value={s.licenseFinding} onChange={(e) => setS({ ...s, licenseFinding: e.target.value })} /></Field>
      {err && <Notice tone="error">{err}</Notice>}
      <div className="flex gap-2">
        <Button disabled={!s.id || !s.name} onClick={async () => {
          const { error } = await sb.from("sources").upsert({
            id: s.id, name: s.name, url: s.url ?? null, operator: s.operator ?? null, license_finding: s.licenseFinding,
            reuse_status: s.reuseStatus, checked_at: s.checkedAt, notes: s.notes ?? null,
          });
          if (error) return setErr(error.message);
          setS(null);
          onChange();
        }}>Saqlash</Button>
        <Button variant="secondary" onClick={() => setS(null)}>Bekor qilish</Button>
      </div>
    </Card>
  );
}

export function AdminApp() {
  const hydrated = useHydrated();
  const configured = hydrated && isSupabaseConfigured();
  const [sb, setSb] = useState<SupabaseClient | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const p = getSupabase();
    if (!p) return;
    let unsub: (() => void) | undefined;
    void p.then(async (client) => {
      setSb(client);
      const { data } = await client.auth.getSession();
      setSession(data.session);
      setReady(true);
      unsub = client.auth.onAuthStateChange((_e, s) => setSession(s)).data.subscription.unsubscribe;
    });
    return () => unsub?.();
  }, []);

  useEffect(() => {
    if (!sb || !session) return;
    void sb.from("profiles").select("role").eq("id", session.user.id).single().then(({ data }) => setRole(((data?.role as Role) ?? "contributor")));
  }, [sb, session]);

  if (!hydrated) return null;
  if (!configured) return <SetupGuide />;
  if (!sb || !ready) return <Spinner label="Ulanmoqda…" />;
  if (!session) return <SignIn sb={sb} />;
  if (!role) return <Spinner label="Huquqlar tekshirilmoqda…" />;
  return <Dashboard sb={sb} role={role} session={session} />;
}
