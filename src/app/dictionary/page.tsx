import type { Metadata } from "next";
import { Suspense } from "react";
import { DictionaryBrowser } from "@/components/dictionary/DictionaryBrowser";
import { PageHeader, Spinner } from "@/components/ui";

export const metadata: Metadata = { title: "Imo-ishora lugʻati" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Lugʻat" title="Oʻzbek imo-ishora tili lugʻati">
        Har bir yozuvda manba, litsenziya va tasdiqlash holati koʻrsatiladi. Tarjimada faqat tasdiqlangan yozuvlar ishlatiladi.
      </PageHeader>
      <Suspense fallback={<Spinner label="Yuklanmoqda…" />}>
        <DictionaryBrowser />
      </Suspense>
    </>
  );
}
