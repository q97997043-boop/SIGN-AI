import type { Metadata } from "next";
import { SpeechToSign } from "@/components/speech/SpeechToSign";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Nutqdan imoga" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Oʻzbekcha nutq → Oʻzbek imo-ishora tili" title="Nutqdan imo-ishoraga">
        Gapiring yoki yozing. SIGN AI matnni tahlil qiladi va faqat ekspertlar tasdiqlagan imo-ishora videolarini
        ketma-ket koʻrsatadi. Tasdiqlangan belgi boʻlmasa, buni ochiq aytadi.
      </PageHeader>
      <SpeechToSign />
    </>
  );
}
