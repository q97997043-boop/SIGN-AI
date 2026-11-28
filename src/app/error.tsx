"use client";
import { Button, Notice } from "@/components/ui";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl space-y-4 py-12">
      <Notice tone="error" title="Nimadir notoʻgʻri ketdi" live="assertive">
        Sahifani yuklashda xatolik yuz berdi. Qayta urinib koʻring.
      </Notice>
      <Button onClick={reset}>Qayta urinish</Button>
    </div>
  );
}
