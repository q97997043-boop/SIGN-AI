import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="py-16 text-center">
      <p className="text-6xl font-extrabold text-brand-600">404</p>
      <h1 className="mt-2 text-2xl font-bold">Sahifa topilmadi</h1>
      <p className="mt-2 text-muted">Bunday sahifa mavjud emas yoki koʻchirilgan.</p>
      <ButtonLink href="/" className="mt-6">Bosh sahifaga qaytish</ButtonLink>
    </div>
  );
}
