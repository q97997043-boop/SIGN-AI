import Link from "next/link";
import { HandGraphic } from "@/components/HandGraphic";
import { ArrowIcon, BookIcon, CapIcon, ChatIcon, HandIcon, MicIcon, ShieldIcon } from "@/components/icons";
import { Badge } from "@/components/ui";

const STATUS: { label: string; state: "ok" | "partial" | "no" }[] = [
  { label: "Nutqni matnga aylantirish (brauzer yoki server)", state: "ok" },
  { label: "Matnni tahlil qilish va tarjima rejasini tuzish", state: "ok" },
  { label: "Imo-ishora video pleyeri (ketma-ket ijro)", state: "ok" },
  { label: "Qoʻl / tana / yuz harakatlarini kuzatish", state: "ok" },
  { label: "Tasdiqlangan imo-ishora videolari", state: "no" },
  { label: "Oʻqitilgan imo-ishora tanish modeli", state: "no" },
];

const STATE = {
  ok: { tone: "success", text: "Ishlaydi" },
  partial: { tone: "warning", text: "Qisman" },
  no: { tone: "neutral", text: "Maʼlumot kerak" },
} as const;

export default function Home() {
  return (
    <div className="space-y-12">
      <section className="-mx-4 -mt-6 overflow-hidden bg-gradient-to-br from-navy to-brand-800 px-4 py-10 text-white sm:-mt-10 sm:rounded-b-[2rem] sm:py-14 lg:mx-0 lg:rounded-[2rem] lg:px-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[1.3fr_1fr]">
          <div className="space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-sm font-bold">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-300" /> Ochiq va shaffof loyiha
            </span>
            <h1 className="text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Nutq va imo-ishora orasida <span className="text-brand-200">ishonchli koʻprik</span>
            </h1>
            <p className="max-w-xl text-lg text-brand-100">
              SIGN AI oʻzbekcha nutqni faqat ekspertlar tasdiqlagan Oʻzbek imo-ishora tili videolariga aylantiradi va
              imo-ishoralarni matnga aylantirish uchun asos yaratadi. Biz belgilarni toʻqib chiqarmaymiz.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Link href="/speech-to-sign" className="flex min-h-16 items-center justify-between gap-3 rounded-2xl bg-white px-5 text-lg font-bold text-navy">
                <span className="flex items-center gap-3"><MicIcon /> Nutqdan imoga</span>
                <ArrowIcon />
              </Link>
              <Link href="/sign-to-text" className="flex min-h-16 items-center justify-between gap-3 rounded-2xl border-2 border-white/40 px-5 text-lg font-bold text-white hover:bg-white/10">
                <span className="flex items-center gap-3"><HandIcon /> Imodan matnga</span>
                <ArrowIcon />
              </Link>
            </div>
          </div>
          <div className="mx-auto hidden w-full max-w-xs rounded-[2rem] border border-white/20 bg-white/5 p-6 sm:block">
            <HandGraphic className="mx-auto h-56 w-auto text-brand-200" />
            <p className="mt-3 text-center text-sm font-semibold text-white/85">Kamera tasviri qurilmangizdan chiqmaydi</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="dirs-h">
        <h2 id="dirs-h" className="mb-4 text-2xl font-bold">Ikki yoʻnalish</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Link href="/speech-to-sign" className="group rounded-[var(--radius-card)] border border-line bg-surface p-6 hover:border-brand-500">
            <span className="mb-3 grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-700"><MicIcon /></span>
            <h3 className="text-xl font-bold">Oʻzbekcha nutq → imo-ishora</h3>
            <p className="mt-1 text-muted">
              Gapiring → matn → tahlil → ekspert tasdiqlagan gloss ketma-ketligi → video. Tasdiqlangan belgi boʻlmasa —
              «Tarjima mavjud emas» deb aniq aytiladi.
            </p>
          </Link>
          <Link href="/sign-to-text" className="group rounded-[var(--radius-card)] border border-line bg-surface p-6 hover:border-brand-500">
            <span className="mb-3 grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-700"><HandIcon /></span>
            <h3 className="text-xl font-bold">Imo-ishora → matn va nutq</h3>
            <p className="mt-1 text-muted">
              Kamera qoʻl, tana va yuz nuqtalarini kuzatadi. Tanish uchun oʻqitilgan model ulangandagina natija
              chiqadi — hozircha model yoʻq.
            </p>
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1.3fr_1fr]" aria-labelledby="status-h">
        <div className="rounded-[var(--radius-card)] border border-line bg-surface p-6">
          <h2 id="status-h" className="mb-4 text-2xl font-bold">Hozirgi holat</h2>
          <ul className="space-y-2">
            {STATUS.map((s) => (
              <li key={s.label} className="flex items-center justify-between gap-3 rounded-xl bg-canvas px-4 py-3">
                <span>{s.label}</span>
                <Badge tone={STATE[s.state].tone}>{STATE[s.state].text}</Badge>
              </li>
            ))}
          </ul>
        </div>
        <ul className="grid gap-3">
          {[
            { href: "/dictionary", Icon: BookIcon, t: "Lugʻat", d: "Manba va litsenziya bilan" },
            { href: "/learn", Icon: CapIcon, t: "Oʻrganish", d: "Daktil, darslar, viktorina" },
            { href: "/assistant", Icon: ChatIcon, t: "AI yordamchi", d: "Matnni soddalashtirish, xabar tuzish" },
            { href: "/privacy", Icon: ShieldIcon, t: "Maxfiylik", d: "Ruxsatsiz yozib olish yoʻq" },
          ].map(({ href, Icon, t, d }) => (
            <li key={href}>
              <Link href={href} className="flex items-center gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-4 hover:border-brand-500">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon /></span>
                <span><span className="block font-bold">{t}</span><span className="text-muted">{d}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
