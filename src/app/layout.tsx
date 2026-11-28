import "@fontsource-variable/manrope";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { SettingsApplier } from "@/components/SettingsApplier";
import { BottomNav } from "@/components/layout/BottomNav";
import { InstallPrompt } from "@/components/layout/InstallPrompt";
import { NetworkStatus } from "@/components/layout/NetworkStatus";
import { ServiceWorkerRegister } from "@/components/layout/ServiceWorkerRegister";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { uz } from "@/i18n/messages";

export const metadata: Metadata = {
  title: { default: "SIGN AI — Oʻzbek imo-ishora tili platformasi", template: "%s · SIGN AI" },
  description:
    "SIGN AI — oʻzbekcha nutqni tasdiqlangan imo-ishora videolariga va imo-ishoralarni matnga aylantirishga qaratilgan ochiq, shaffof platforma.",
  manifest: "/manifest.webmanifest",
  applicationName: "SIGN AI",
  appleWebApp: { capable: true, title: "SIGN AI", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#102b55",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz" data-text-size="normal" data-contrast="normal" data-motion="normal">
      <body className="pb-bottom-nav flex min-h-dvh flex-col">
        <a href="#main" className="sr-only-focusable fixed top-2 left-2 z-[60] rounded-xl bg-brand-600 px-4 py-3 font-bold text-white">
          {uz["common.skip"]}
        </a>
        <SettingsApplier />
        <ServiceWorkerRegister />
        <SiteHeader />
        <NetworkStatus />
        <InstallPrompt />
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-10">
          {children}
        </main>
        <footer className="border-t border-line bg-surface">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-muted md:flex-row md:items-center md:justify-between">
            <p>© SIGN AI — ochiq loyiha. Kamera tasviri qurilmangizdan chiqmaydi.</p>
            <nav aria-label="Qoʻshimcha havolalar">
              <ul className="flex flex-wrap gap-x-5 gap-y-2 font-semibold">
                <li><Link className="hover:text-brand-700" href="/about">Loyiha haqida</Link></li>
                <li><Link className="hover:text-brand-700" href="/sources">Manbalar</Link></li>
                <li><Link className="hover:text-brand-700" href="/help">Yordam</Link></li>
                <li><Link className="hover:text-brand-700" href="/privacy">Maxfiylik</Link></li>
                <li><Link className="hover:text-brand-700" href="/history">Tarix</Link></li>
                <li><Link className="hover:text-brand-700" href="/admin">Admin</Link></li>
              </ul>
            </nav>
          </div>
        </footer>
        <BottomNav />
      </body>
    </html>
  );
}
