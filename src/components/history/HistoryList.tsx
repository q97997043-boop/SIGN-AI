"use client";
import Link from "next/link";
import { useState } from "react";
import { DownloadIcon, TrashIcon } from "@/components/icons";
import { Badge, Button, Card, Notice } from "@/components/ui";
import { useHistory, useHydrated, useSettings } from "@/lib/hooks/useStores";
import { exportHistory, type HistoryKind } from "@/lib/storage/history";
import { deleteAllHistory, deleteHistoryItem } from "@/lib/storage/stores";

const KIND: Record<HistoryKind, string> = {
  "sign-to-text": "Imodan matnga",
  "speech-to-sign": "Nutqdan imoga",
  assistant: "AI yordamchi",
};

export function HistoryList() {
  const hydrated = useHydrated();
  const items = useHistory();
  const s = useSettings();
  const [confirm, setConfirm] = useState(false);

  if (!hydrated) return null;

  const download = () => {
    const blob = new Blob([exportHistory(items)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `sign-ai-tarix-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-4">
      {!s.historyConsent && (
        <Notice tone="info" title="Tarix saqlanmayapti">
          Siz tarixni saqlashga rozilik bermagansiz, shuning uchun yangi tarjimalar yozilmaydi.{" "}
          <Link href="/settings#maxfiylik" className="font-semibold underline">Sozlamalarda yoqish</Link>
        </Notice>
      )}
      {items.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={download}><DownloadIcon size={18} /> JSON yuklab olish</Button>
          {!confirm ? (
            <Button variant="danger" onClick={() => setConfirm(true)}><TrashIcon size={18} /> Hammasini oʻchirish</Button>
          ) : (
            <>
              <Button variant="danger" onClick={() => { deleteAllHistory(); setConfirm(false); }}>Ha, oʻchirish</Button>
              <Button variant="ghost" onClick={() => setConfirm(false)}>Bekor qilish</Button>
            </>
          )}
        </div>
      )}
      {items.length === 0 ? (
        <Card><p className="text-center text-muted">Tarix boʻsh.</p></Card>
      ) : (
        <ul className="space-y-3">
          {items.map((h) => (
            <li key={h.id}>
              <Card as="article" className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>{KIND[h.kind] ?? h.kind}</Badge>
                    {h.engine.startsWith("demo") && <Badge tone="warning">DEMO</Badge>}
                    {h.engine.startsWith("ai:") && <Badge tone="info">AI yaratgan</Badge>}
                    <time dateTime={h.createdAt} className="text-sm text-muted">
                      {new Date(h.createdAt).toLocaleString("uz-UZ")}
                    </time>
                  </div>
                  <Button variant="ghost" className="min-h-9 px-2 text-sm" onClick={() => deleteHistoryItem(h.id)}>
                    <TrashIcon size={16} /> Oʻchirish
                  </Button>
                </div>
                <p><span className="font-semibold">Kirish:</span> {h.input}</p>
                <p className="whitespace-pre-wrap"><span className="font-semibold">Natija:</span> {h.output}</p>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
