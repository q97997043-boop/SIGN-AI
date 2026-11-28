import type { Metadata } from "next";
import { SourcesList } from "@/components/dictionary/SourcesList";
import { Notice, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Manbalar va litsenziyalar" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Shaffoflik" title="Manbalar va litsenziyalar">
        Oʻrganilgan Oʻzbek imo-ishora tili resurslari va ularni qayta ishlatish shartlari. Ochiq litsenziya yoki yozma
        ruxsat boʻlmasa, biz kontentni nusxalamaymiz — faqat havola beramiz.
      </PageHeader>
      <Notice tone="info" className="mb-5">
        Ommaga koʻrinib turgan narsa — erkin foydalanish mumkin degani emas. Har bir video SIGN AI ga faqat litsenziya,
        imzolovchi roziligi va ekspert tasdigʻi bilan qoʻshiladi.
      </Notice>
      <SourcesList />
    </>
  );
}
