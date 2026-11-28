"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HandIcon } from "@/components/icons";
import { cx } from "@/components/ui";
import { useT } from "@/i18n/useT";
import { isActive, PRIMARY_NAV } from "./nav";

export function SiteHeader() {
  const path = usePathname();
  const t = useT();
  return (
    <header className="pt-safe sticky top-0 z-40 bg-navy text-white shadow-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex items-center gap-2.5 rounded-xl" aria-label="SIGN AI — bosh sahifa">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-brand-600">
            <HandIcon size={22} />
          </span>
          <span className="text-xl font-extrabold tracking-tight">SIGN AI</span>
        </Link>
        <nav aria-label="Asosiy menyu" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {PRIMARY_NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={isActive(path, n.href) ? "page" : undefined}
                  className={cx(
                    "rounded-xl px-3 py-2 font-semibold transition-colors",
                    isActive(path, n.href) ? "bg-white text-navy" : "text-brand-100 hover:bg-white/10 hover:text-white",
                  )}
                >
                  {t(n.key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
