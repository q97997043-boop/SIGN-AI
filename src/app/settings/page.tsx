import type { Metadata } from "next";
import { SettingsForm } from "@/components/settings/SettingsForm";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Sozlamalar" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Shaxsiy" title="Sozlamalar">
        Barcha sozlamalar faqat shu qurilmada saqlanadi.
      </PageHeader>
      <SettingsForm />
    </>
  );
}
