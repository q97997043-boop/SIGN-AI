import type { Metadata } from "next";
import { AssistantChat } from "@/components/assistant/AssistantChat";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "AI yordamchi" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Muloqot yordamchisi" title="AI yordamchi">
        Matnni soddalashtiring, xabar tuzing yoki qisqa savol bering. AI yaratgan javoblar alohida belgilanadi.
      </PageHeader>
      <AssistantChat />
    </>
  );
}
