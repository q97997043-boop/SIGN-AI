import type { Metadata } from "next";
import { SignToText } from "@/components/camera/SignToText";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Imodan matnga" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Oʻzbek imo-ishora tili → matn va nutq" title="Imodan matnga">
        Kamera qoʻl, tana va yuz harakatlarini kuzatadi. Imo-ishoralarni matnga aylantirish uchun oʻqitilgan model
        kerak — u ulanmagan boʻlsa, tizim buni ochiq aytadi.
      </PageHeader>
      <SignToText />
    </>
  );
}
