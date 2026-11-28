"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { AlertIcon, CheckIcon, DownloadIcon } from "@/components/icons";
import { Badge, Button, Card, Notice, Spinner } from "@/components/ui";
import { isVerifiedPublishable } from "@/lib/dictionary/integrity";
import { normalizeUz } from "@/lib/dictionary/normalize";
import { CATEGORY_LABELS, STATUS_LABELS, type SignEntry, type SourceRecord } from "@/lib/dictionary/types";
import { useDataset } from "@/lib/hooks/useDataset";
import { useSettings } from "@/lib/hooks/useStores";
import { cacheClip } from "@/lib/pwa/clipCache";

export function searchEntries(q: string, entries: SignEntry[]) {
  const n = normalizeUz(q);
  if (!n) return entries;
  return entries.filter((e) =>
    [e.phrase, ...e.aliases, e.gloss ?? "", e.meaning].some((w) => normalizeUz(w).includes(n)),
  );
}

function EntryCard({ e, source, offline }: { e: SignEntry; source?: SourceRecord; offline: boolean }) {
  const verified = isVerifiedPublishable(e);
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <Card as="article" className="flex h-full flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold">{e.phrase}</h2>
          {e.gloss && <p className="text-sm font-bold tracking-wider text-brand-700">{e.gloss}</p>}
        </div>
        {verified ? (
          <Badge tone="success"><CheckIcon size={14} /> Tasdiqlangan</Badge>
        ) : (
          <Badge tone="warning"><AlertIcon size={14} /> {STATUS_LABELS[e.status]}</Badge>
        )}
      </div>
      <p className="text-sm text-muted">
        {CATEGORY_LABELS[e.category] ?? e.category} · {e.meaning}
        {e.aliases.length ? ` · ${e.aliases.join(", ")}` : ""}
      </p>
      {verified && e.video ? (
        <video src={e.video.url} poster={e.video.thumbnailUrl} controls muted loop playsInline preload="none" aria-label={`Imo-ishora: ${e.phrase}`} className="aspect-video w-full rounded-xl bg-navy-deep" />
      ) : (
        <div className="dot-grid grid aspect-video place-items-center rounded-xl border-2 border-dashed border-warn-line bg-warn-bg/40 p-3 text-center text-sm font-semibold text-warn-ink">
          Tasdiqlangan video yoʻq
        </div>
      )}
      <dl className="mt-auto space-y-1 text-xs text-muted">
        <div>
          <dt className="inline font-semibold">Manba: </dt>
          <dd className="inline">
            {source?.url ? <a href={source.url} className="underline" target="_blank" rel="noreferrer">{source.name}</a> : source?.name ?? e.sourceId}
          </dd>
        </div>
        <div>
          <dt className="inline font-semibold">Litsenziya: </dt>
          <dd className="inline">{e.license.name}</dd>
        </div>
        {e.attribution && (
          <div>
            <dt className="inline font-semibold">Atributsiya: </dt>
            <dd className="inline">{e.attribution}</dd>
          </div>
        )}
        {verified && (
          <div>
            <dt className="inline font-semibold">Tasdiqlagan: </dt>
            <dd className="inline">{e.verifiedBy}, {e.verifiedAt}</dd>
          </div>
        )}
        {e.variants.length > 0 && (
          <div>
            <dt className="inline font-semibold">Hududiy variantlar: </dt>
            <dd className="inline">{e.variants.map((v) => `${v.region} (${v.note})`).join("; ")}</dd>
          </div>
        )}
      </dl>
      {verified && offline && e.video && (
        <div>
          <Button
            variant="ghost"
            className="min-h-10 px-2 text-sm"
            onClick={() => cacheClip(e.video!.url).then(() => setSaved("Oflayn saqlandi"), () => setSaved("Saqlab boʻlmadi"))}
          >
            <DownloadIcon size={16} /> Oflayn saqlash
          </Button>
          {saved && <span role="status" className="ml-2 text-sm font-semibold">{saved}</span>}
        </div>
      )}
    </Card>
  );
}

export function DictionaryBrowser() {
  const { data, error } = useDataset();
  const settings = useSettings();
  const params = useSearchParams();
  const [q, setQ] = useState(() => params.get("q") ?? "");
  const [cat, setCat] = useState("all");
  const [status, setStatus] = useState<"all" | "verified" | "unverified">("all");

  const entries = useMemo(() => data?.entries ?? [], [data]);
  const sources = useMemo(() => new Map((data?.sources ?? []).map((s) => [s.id, s])), [data]);
  const list = useMemo(
    () =>
      searchEntries(q, entries).filter(
        (e) =>
          (cat === "all" || e.category === cat) &&
          (status === "all" || (status === "verified") === isVerifiedPublishable(e)),
      ),
    [q, cat, status, entries],
  );

  if (error) return <Notice tone="error" live="assertive" title="Lugʻatni yuklab boʻlmadi">{error}</Notice>;
  if (!data) return <Spinner label="Lugʻat yuklanmoqda…" />;

  const verifiedCount = entries.filter(isVerifiedPublishable).length;
  const cats = Array.from(new Set(entries.map((e) => e.category)));

  return (
    <div className="space-y-6">
      {verifiedCount === 0 && (
        <Notice tone="warning" title="Hozircha tasdiqlangan imo-ishora videosi yoʻq">
          {entries.length} ta yozuv — faqat ishchi roʻyxat (qoralama). Videolar litsenziya yoki yozma ruxsat bilan,
          Oʻzbek imo-ishora tili mutaxassisi tasdigʻidan keyin admin panel orqali qoʻshiladi.{" "}
          <Link href="/sources" className="font-bold underline">Manbalar va litsenziyalar</Link>
        </Notice>
      )}
      <Card>
        <form role="search" onSubmit={(e) => e.preventDefault()} className="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_1fr_1fr]">
          <div>
            <label htmlFor="dict-q" className="mb-1 block font-semibold">Qidirish</label>
            <input id="dict-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Soʻz, ibora yoki gloss…" className="min-h-12 w-full rounded-xl border-2 border-line bg-surface px-3 text-lg" />
          </div>
          <div>
            <label htmlFor="dict-cat" className="mb-1 block font-semibold">Toifa</label>
            <select id="dict-cat" value={cat} onChange={(e) => setCat(e.target.value)} className="min-h-12 w-full rounded-xl border-2 border-line bg-surface px-3">
              <option value="all">Barchasi</option>
              {cats.map((c) => (
                <option key={c} value={c}>{CATEGORY_LABELS[c] ?? c}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="dict-status" className="mb-1 block font-semibold">Holat</label>
            <select id="dict-status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="min-h-12 w-full rounded-xl border-2 border-line bg-surface px-3">
              <option value="all">Barchasi</option>
              <option value="verified">Tasdiqlangan</option>
              <option value="unverified">Tasdiqlanmagan</option>
            </select>
          </div>
        </form>
        <p role="status" className="mt-3 text-sm text-muted">
          {list.length} ta yozuv · tasdiqlangan: {verifiedCount} · manba: {data.origin === "static" ? "mahalliy fayllar" : "mahalliy + Supabase"}
        </p>
      </Card>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((e) => (
          <li key={e.id}>
            <EntryCard e={e} source={sources.get(e.sourceId)} offline={settings.offlineClips} />
          </li>
        ))}
      </ul>
    </div>
  );
}
