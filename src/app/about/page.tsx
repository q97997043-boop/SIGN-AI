import type { Metadata } from "next";
import Link from "next/link";
import { Section } from "@/components/Prose";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Loyiha haqida" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="SIGN AI 2.0" title="Loyiha haqida">
        Kar va eshitishi past insonlar, gapira olmaydigan insonlar va ularning suhbatdoshlari uchun ochiq platforma.
      </PageHeader>
      <div className="space-y-5">
        <Section id="cheklovlar" title="Nima ishlaydi va nima hali yoʻq">
          <ul>
            <li>Ishlaydi: nutqni matnga aylantirish (brauzer qoʻllasa yoki server sozlansa), matn tahlili, tarjima rejasi, video pleyer, lugʻat, oʻrganish boʻlimi, admin panel (Supabase bilan), PWA.</li>
            <li><strong>Hali yoʻq:</strong> tasdiqlangan imo-ishora videolari. Shu sababli hozir istalgan matn uchun natija — «Tarjima mavjud emas».</li>
            <li><strong>Hali yoʻq:</strong> oʻqitilgan imo-ishora tanish modeli. Kamera faqat harakatlarni kuzatadi.</li>
            <li>Tizim hali Kar foydalanuvchilar va Oʻzbek imo-ishora tili mutaxassislari bilan sinovdan oʻtmagan — uni tasdiqlangan tarjimon deb hisoblamang.</li>
          </ul>
        </Section>
        <Section title="Tarjima qanday ishlaydi">
          <p>Nutq → matn → tuzatish va gaplarga ajratish → maʼno tahlili → gloss rejasi → tasdiqlangan videolar → ketma-ket ijro.</p>
          <ul>
            <li>1-daraja: butun ibora uchun tasdiqlangan video.</li>
            <li>2-daraja: ekspert tasdiqlagan gloss ketma-ketligi (imo-ishora tili soʻz tartibi oʻzbek tilidan farq qilishi mumkin).</li>
            <li>3-daraja: alohida tasdiqlangan belgilar — «soʻzma-soʻz» deb ogohlantiriladi.</li>
            <li>4-daraja: ismlar uchun daktil (harflab koʻrsatish) — bu haqida aniq yoziladi.</li>
            <li>5-daraja: «Tarjima mavjud emas». Boshqa harakat bilan almashtirilmaydi.</li>
          </ul>
        </Section>
        <Section id="model" title="Imo-ishorani tanish uchun nima kerak">
          <ul>
            <li>Kar hamjamiyati bilan rozilik asosida yigʻilgan, turli imzolovchilar va hududlarni qamrab olgan video maʼlumotlar toʻplami.</li>
            <li>Har bir belgining Oʻzbek imo-ishora tili mutaxassisi tomonidan izohlanishi (annotatsiya).</li>
            <li>Alohida vazifalar uchun alohida modellar: daktil, izolyatsiyalangan belgilar, uzluksiz imo-ishora, toʻliq gap tarjimasi.</li>
            <li>Alohida test toʻplamida oʻlchangan aniqlik va real foydalanuvchilar bilan sinov.</li>
          </ul>
          <p>
            Mavjud tadqiqotlar va ularning litsenziyalari: <Link href="/sources" className="font-semibold text-brand-700 underline">Manbalar</Link>.
          </p>
        </Section>
      </div>
    </>
  );
}
