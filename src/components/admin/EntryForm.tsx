"use client";
import { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { UploadIcon } from "@/components/icons";
import { Button, Notice } from "@/components/ui";
import { canPublish, slugify, validateEntry, type Role } from "@/lib/admin/validate";
import { entryToRow } from "@/lib/dictionary/repository";
import { CATEGORY_LABELS, STATUS_LABELS, type EntryStatus, type SignEntry, type SourceRecord } from "@/lib/dictionary/types";
import { Field, Select, TextArea, TextInput } from "./fields";

export const VIDEO_BUCKET = "sign-videos";

export function emptyEntry(): SignEntry {
  return {
    id: "",
    phrase: "",
    aliases: [],
    gloss: null,
    meaning: "",
    category: "asosiy",
    kind: "word",
    sourceId: "",
    license: { name: "", allowsRedistribution: false, allowsTraining: false },
    attribution: "",
    status: "draft",
    dateAdded: new Date().toISOString().slice(0, 10),
    variants: [],
  };
}

export function EntryForm({
  sb,
  role,
  initial,
  sources,
  onSaved,
  onCancel,
}: {
  sb: SupabaseClient;
  role: Role;
  initial: SignEntry;
  sources: SourceRecord[];
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [e, setE] = useState<SignEntry>(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const isNew = !initial.id;
  const errors = validateEntry(e, role);
  const set = (patch: Partial<SignEntry>) => setE((x) => ({ ...x, ...patch }));

  async function upload(file: File, kind: "video" | "thumbnail") {
    if (!e.id) return setErr("Avval ID kiriting.");
    setBusy("Yuklanmoqda…");
    setErr(null);
    const path = `entries/${e.id}/${kind}-${Date.now()}-${file.name.replace(/[^\w.-]/g, "_")}`;
    const { error } = await sb.storage.from(VIDEO_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
    setBusy(null);
    if (error) return setErr(`Yuklashda xato: ${error.message}`);
    const url = sb.storage.from(VIDEO_BUCKET).getPublicUrl(path).data.publicUrl;
    set({ video: kind === "video" ? { ...(e.video ?? { url: "" }), url, mimeType: file.type } : { ...(e.video ?? { url: "" }), thumbnailUrl: url } });
  }

  async function save() {
    if (errors.length) return;
    setBusy("Saqlanmoqda…");
    setErr(null);
    const { error } = await sb.from("dictionary_entries").upsert(entryToRow(e));
    setBusy(null);
    if (error) return setErr(error.message);
    onSaved();
  }

  return (
    <form onSubmit={(ev) => { ev.preventDefault(); void save(); }} className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field id="f-phrase" label="Oʻzbekcha soʻz yoki ibora *">
          <TextInput id="f-phrase" value={e.phrase} onChange={(x) => set({ phrase: x.target.value, id: isNew ? slugify(x.target.value) : e.id })} required />
        </Field>
        <Field id="f-id" label="ID *" hint="Avtomatik yaratiladi; keyin oʻzgartirilmaydi.">
          <TextInput id="f-id" value={e.id} onChange={(x) => set({ id: x.target.value })} disabled={!isNew} />
        </Field>
        <Field id="f-gloss" label="UzSL gloss" hint="Faqat ekspert yozadi (masalan: SALOM).">
          <TextInput id="f-gloss" value={e.gloss ?? ""} onChange={(x) => set({ gloss: x.target.value.trim() ? x.target.value.toUpperCase() : null })} />
        </Field>
        <Field id="f-aliases" label="Muqobil shakllar" hint="Vergul bilan ajrating.">
          <TextInput id="f-aliases" value={e.aliases.join(", ")} onChange={(x) => set({ aliases: x.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} />
        </Field>
        <Field id="f-cat" label="Toifa">
          <Select id="f-cat" value={e.category} onChange={(x) => set({ category: x.target.value })}>
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </Field>
        <Field id="f-kind" label="Turi">
          <Select id="f-kind" value={e.kind} onChange={(x) => set({ kind: x.target.value as SignEntry["kind"] })}>
            <option value="word">Soʻz</option>
            <option value="phrase">Ibora (butun)</option>
            <option value="dactyl">Daktil harfi</option>
          </Select>
        </Field>
      </div>
      <Field id="f-meaning" label="Maʼno va kontekst *">
        <TextArea id="f-meaning" rows={2} value={e.meaning} onChange={(x) => set({ meaning: x.target.value })} />
      </Field>

      <fieldset className="space-y-3 rounded-2xl border border-line p-4">
        <legend className="px-1 font-bold">Video</legend>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 border-brand-200 px-3 font-semibold text-brand-700">
            <UploadIcon size={18} /> Video yuklash
            <input type="file" accept="video/mp4,video/webm" className="sr-only" onChange={(x) => x.target.files?.[0] && void upload(x.target.files[0], "video")} />
          </label>
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 border-brand-200 px-3 font-semibold text-brand-700">
            <UploadIcon size={18} /> Muqova rasmi
            <input type="file" accept="image/*" className="sr-only" onChange={(x) => x.target.files?.[0] && void upload(x.target.files[0], "thumbnail")} />
          </label>
        </div>
        <Field id="f-video" label="Video URL" hint="Yoki ruxsat etilgan tashqi manzil.">
          <TextInput id="f-video" value={e.video?.url ?? ""} onChange={(x) => set({ video: x.target.value ? { ...(e.video ?? {}), url: x.target.value } : undefined })} />
        </Field>
        {e.video?.url && <video src={e.video.url} controls muted className="aspect-video w-full max-w-md rounded-xl bg-navy-deep" />}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex items-center gap-2 font-semibold">
            <input type="checkbox" className="h-5 w-5 accent-brand-600" checked={!!e.signer?.consent} onChange={(x) => set({ signer: { ...(e.signer ?? {}), consent: x.target.checked } })} />
            Imzolovchi yozma rozilik bergan
          </label>
          <Field id="f-signer" label="Imzolovchi ismi (rozilik bilan)">
            <TextInput id="f-signer" value={e.signer?.name ?? ""} onChange={(x) => set({ signer: { consent: !!e.signer?.consent, ...(e.signer ?? {}), name: x.target.value || undefined } })} />
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-3 rounded-2xl border border-line p-4">
        <legend className="px-1 font-bold">Manba va litsenziya</legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field id="f-source" label="Manba *">
            <Select id="f-source" value={e.sourceId} onChange={(x) => set({ sourceId: x.target.value })}>
              <option value="">— tanlang —</option>
              {sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </Field>
          <Field id="f-srcurl" label="Manba URL">
            <TextInput id="f-srcurl" value={e.sourceUrl ?? ""} onChange={(x) => set({ sourceUrl: x.target.value || undefined })} />
          </Field>
          <Field id="f-lic" label="Litsenziya *" hint="Masalan: CC BY 4.0, Yozma ruxsat №…">
            <TextInput id="f-lic" value={e.license.name} onChange={(x) => set({ license: { ...e.license, name: x.target.value } })} />
          </Field>
          <Field id="f-perm" label="Ruxsat hujjati raqami">
            <TextInput id="f-perm" value={e.license.permissionRef ?? ""} onChange={(x) => set({ license: { ...e.license, permissionRef: x.target.value || undefined } })} />
          </Field>
        </div>
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" className="h-5 w-5 accent-brand-600" checked={e.license.allowsRedistribution} onChange={(x) => set({ license: { ...e.license, allowsRedistribution: x.target.checked } })} />
          Litsenziya videoni SIGN AI da koʻrsatishga ruxsat beradi
        </label>
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" className="h-5 w-5 accent-brand-600" checked={e.license.allowsTraining} onChange={(x) => set({ license: { ...e.license, allowsTraining: x.target.checked } })} />
          AI modelini oʻqitishga ruxsat beradi
        </label>
        <Field id="f-attr" label="Atributsiya matni *">
          <TextInput id="f-attr" value={e.attribution} onChange={(x) => set({ attribution: x.target.value })} />
        </Field>
      </fieldset>

      <fieldset className="space-y-3 rounded-2xl border border-line p-4">
        <legend className="px-1 font-bold">Tasdiqlash</legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field id="f-status" label="Holat">
            <Select id="f-status" value={e.status} onChange={(x) => set({ status: x.target.value as EntryStatus })}>
              {(Object.keys(STATUS_LABELS) as EntryStatus[]).map((s) => (
                <option key={s} value={s} disabled={s === "verified" && !canPublish(role)}>{STATUS_LABELS[s]}</option>
              ))}
            </Select>
          </Field>
          <Field id="f-vby" label="Tasdiqlagan ekspert">
            <TextInput id="f-vby" value={e.verifiedBy ?? ""} onChange={(x) => set({ verifiedBy: x.target.value || undefined })} />
          </Field>
          <Field id="f-vat" label="Tasdiqlash sanasi">
            <TextInput id="f-vat" type="date" value={e.verifiedAt ?? ""} onChange={(x) => set({ verifiedAt: x.target.value || undefined })} />
          </Field>
        </div>
      </fieldset>

      {errors.length > 0 && (
        <Notice tone="warning" title="Saqlashdan oldin tuzating">
          <ul className="list-disc pl-5">{errors.map((x) => <li key={x}>{x}</li>)}</ul>
        </Notice>
      )}
      {err && <Notice tone="error" live="assertive">{err}</Notice>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="lg" disabled={errors.length > 0 || !!busy}>{busy ?? "Saqlash"}</Button>
        <Button variant="secondary" size="lg" onClick={onCancel}>Bekor qilish</Button>
      </div>
    </form>
  );
}
