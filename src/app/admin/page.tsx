import type { Metadata } from "next";
import { AdminApp } from "@/components/admin/AdminApp";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Admin panel", robots: { index: false } };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Boshqaruv" title="Admin panel">
        Litsenziyali imo-ishora videolarini qoʻshish, ularni tekshirish va tasdiqlash. Faqat administratorlar kontentni
        «tasdiqlangan» deb eʼlon qila oladi.
      </PageHeader>
      <AdminApp />
    </>
  );
}
