import type { Metadata } from "next";
import { Learn } from "@/components/learn/Learn";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Oʻrganish" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Oʻrganish" title="Imo-ishora tilini oʻrganish">
        Daktil alifbosi, asosiy iboralar, darslar va mashqlar. Video darslar faqat tasdiqlangan kontent bilan ochiladi.
      </PageHeader>
      <Learn />
    </>
  );
}
