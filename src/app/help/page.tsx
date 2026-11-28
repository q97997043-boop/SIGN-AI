import type { Metadata } from "next";
import { Section } from "@/components/Prose";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Yordam" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="Yordam" title="Yordam va koʻp beriladigan savollar" />
      <div className="space-y-5">
        <Section title="Kamera ishlamayapti">
          <ul>
            <li>Sahifa <strong>https</strong> yoki <strong>localhost</strong> orqali ochilganini tekshiring.</li>
            <li>Manzil satridagi kamera belgisini bosing va ruxsat bering, soʻng sahifani yangilang.</li>
            <li>Kamerani boshqa dastur (Zoom, Telegram qoʻngʻirogʻi) band qilmaganini tekshiring.</li>
          </ul>
        </Section>
        <Section title="Qoʻl aniqlanmayapti">
          <ul>
            <li>Yorugʻ joyda turing, qoʻlingiz butunlay kadrda boʻlsin.</li>
            <li>Kaftni kameraga qaratib, shaklni taxminan 1 soniya ushlab turing.</li>
            <li>Sozlamalarda «Ishonch chegarasi»ni pasaytirib koʻring.</li>
          </ul>
        </Section>
        <Section title="Nutq aniqlanmayapti">
          <ul>
            <li>Chrome yoki Edge’dan foydalaning; Firefox Web Speech API’ni qoʻllab-quvvatlamaydi.</li>
            <li>Oʻzbek tili xatosi chiqsa, nutq tilini almashtiring yoki matnni qoʻlda yozing.</li>
          </ul>
        </Section>
        <Section title="Ilovani telefonga oʻrnatish">
          <ul>
            <li>Android (Chrome): sahifa tepasidagi «Ilovani oʻrnatish» tugmasi yoki menyu → «Ilovani oʻrnatish».</li>
            <li>iPhone (Safari): «Ulashish» → «Bosh ekranga qoʻshish».</li>
            <li>Oʻrnatilgan ilova internet boʻlmaganda ham ochiladi va lugʻat maʼlumotlarini koʻrsatadi.</li>
          </ul>
        </Section>
        <Section title="Klaviatura bilan foydalanish">
          <ul>
            <li><kbd>Tab</kbd> — keyingi element, <kbd>Shift+Tab</kbd> — oldingisi.</li>
            <li><kbd>Enter</kbd> yoki <kbd>Probel</kbd> — tugmani bosish.</li>
            <li><kbd>Esc</kbd> — menyu yoki katta matn oynasini yopish.</li>
            <li>Sahifa boshidagi «Asosiy mazmunga oʻtish» havolasi menyuni chetlab oʻtadi.</li>
          </ul>
        </Section>
      </div>
    </>
  );
}
