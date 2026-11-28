import Link from "next/link";
import { WifiOffIcon } from "@/components/icons";

export const metadata = { title: "Oflayn" };

export default function Offline() {
  return (
    <div className="mx-auto max-w-lg space-y-4 py-12 text-center">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-navy text-white"><WifiOffIcon size={30} /></span>
      <h1 className="text-2xl font-bold">Internet aloqasi yoʻq</h1>
      <p className="text-muted">
        Bu sahifa hali oflayn saqlanmagan. Avval ochilgan sahifalar va lugʻat oflayn ishlaydi. Aloqa tiklangach, sahifani
        yangilang.
      </p>
      <Link href="/" className="inline-flex min-h-12 items-center rounded-2xl bg-brand-600 px-5 font-bold text-white">Bosh sahifa</Link>
    </div>
  );
}
