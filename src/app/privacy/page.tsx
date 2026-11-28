import type { Metadata } from "next";
import Link from "next/link";
import { Section } from "@/components/Prose";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Maxfiylik" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Maxfiylik" title="Maxfiylik bildirishnomasi">
        Qaysi maʼlumot qayerda qayta ishlanishini oddiy tilda tushuntiramiz.
      </PageHeader>
      <div className="space-y-5">
        <Section title="Kamera">
          <ul>
            <li>Kamera faqat siz «Kamerani yoqish» tugmasini bosganingizda va brauzer ruxsatini berganingizda ishlaydi.</li>
            <li>Video kadrlar <strong>faqat brauzeringizda</strong> qayta ishlanadi. Ular serverga yuborilmaydi, yozib olinmaydi va saqlanmaydi.</li>
            <li>MediaPipe modeli bir marta yuklab olinadi (standart holatda Google serveridan). Bunda sizning videongiz yuborilmaydi.</li>
          </ul>
        </Section>
        <Section title="Mikrofon va nutq">
          <ul>
            <li>Mikrofon faqat siz tugmani bosganingizda yoqiladi; yoqilganda qizil belgi va «toʻxtatish» tugmasi koʻrinadi.</li>
            <li>«Yozib olish» va «Audio fayl» usullarida audio faqat aniq roziligingizdan keyin, matnga aylantirish uchun sozlangan xizmatga yuboriladi. SIGN AI audioni saqlamaydi va jurnalga yozmaydi.</li>
            <li>Nutqni aniqlash brauzerning Web Speech API xizmati orqali ishlaydi. Chrome va Edge’da audio brauzer ishlab chiqaruvchisining serverlariga yuborilishi mumkin — bu brauzer siyosatiga bogʻliq.</li>
          </ul>
        </Section>
        <Section title="AI yordamchi">
          <ul>
            <li>Yozgan matningiz javob olish uchun SIGN AI serveriga yuboriladi.</li>
            <li>Agar administrator AI provayderini ulagan boʻlsa, matn oʻsha provayderga (Anthropic) yuboriladi. Ulanmagan boʻlsa, javob serverda oddiy qoidalar bilan tuziladi.</li>
            <li>Shaxsiy, tibbiy yoki moliyaviy maʼlumotlarni kiritmang.</li>
          </ul>
        </Section>
        <Section title="Tarix va sozlamalar">
          <ul>
            <li>Sozlamalar brauzeringizning localStorage xotirasida saqlanadi.</li>
            <li>Tarjimalar tarixi <strong>faqat siz rozilik berganingizda</strong> saqlanadi va istalgan vaqtda oʻchiriladi.</li>
            <li>Bulut sinxronizatsiyasi (Supabase) standart holatda oʻchiq; uni faqat server sozlangan va siz alohida yoqqan holda ishlatish mumkin.</li>
            <li>Oflayn rejim: ilova qobigʻi va lugʻat maʼlumotlari keshlanadi. Videolar faqat siz «Oflayn saqlash»ni bossangiz saqlanadi. Shaxsiy audio yoki video hech qachon keshlanmaydi.</li>
          </ul>
          <p>
            Boshqarish: <Link href="/settings#maxfiylik" className="font-semibold text-brand-700 underline">Sozlamalar → Maxfiylik</Link>
          </p>
        </Section>
      </div>
    </>
  );
}
