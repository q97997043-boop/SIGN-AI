import type { Metadata } from "next";
import { HistoryList } from "@/components/history/HistoryList";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Tarjimalar tarixi" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Tarix" title="Tarjimalar tarixi">
        Faqat rozilik berganingizda va faqat shu qurilmada saqlanadi.
      </PageHeader>
      <HistoryList />
    </>
  );
}
