"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GridIcon, HandIcon, HomeIcon, MicIcon, BookIcon, XIcon } from "@/components/icons";
import { cx } from "@/components/ui";
import { useT } from "@/i18n/useT";
import { isActive, MORE_NAV } from "./nav";

const TABS = [
  { href: "/", key: "nav.home.short", Icon: HomeIcon },
  { href: "/speech-to-sign", key: "nav.speechToSign.short", Icon: MicIcon },
  { href: "/sign-to-text", key: "nav.signToText.short", Icon: HandIcon },
  { href: "/dictionary", key: "nav.dictionary", Icon: BookIcon },
] as const;

/** Mobile/tablet bottom navigation (hidden ≥ lg). */
export function BottomNav() {
  const path = usePathname();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(path);
  const btn = useRef<HTMLButtonElement>(null);
  if (lastPath !== path) {
    setLastPath(path);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const moreActive = MORE_NAV.some((n) => isActive(path, n.href));

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 bg-navy/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden="true" />
      )}
      {open && (
        <nav
          id="more-sheet"
          aria-label="Qoʻshimcha boʻlimlar"
          className="pb-safe fixed inset-x-0 bottom-0 z-50 rounded-t-3xl border-t border-line bg-surface px-4 pt-4 shadow-2xl lg:hidden"
        >
          <div className="mx-auto max-w-lg">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-lg font-bold">{t("nav.more")}</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid h-11 w-11 place-items-center rounded-xl border-2 border-line"
              >
                <XIcon />
                <span className="sr-only">{t("common.close")}</span>
              </button>
            </div>
            <ul className="mb-24 grid grid-cols-2 gap-2">
              {MORE_NAV.map((n) => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={isActive(path, n.href) ? "page" : undefined}
                    className={cx(
                      "flex min-h-12 items-center rounded-xl px-4 font-semibold",
                      isActive(path, n.href) ? "bg-brand-600 text-white" : "bg-canvas text-ink",
                    )}
                  >
                    {t(n.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      )}
      <nav aria-label="Pastki menyu" className="pb-safe fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/95 backdrop-blur lg:hidden">
        <ul className="mx-auto grid h-[4.5rem] max-w-lg grid-cols-5">
          {TABS.map(({ href, key, Icon }) => {
            const active = isActive(path, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "flex h-full flex-col items-center justify-center gap-0.5 text-[0.72rem] font-bold",
                    active ? "text-brand-600" : "text-muted",
                  )}
                >
                  <span className={cx("grid h-8 w-12 place-items-center rounded-full", active && "bg-brand-100")}>
                    <Icon size={22} />
                  </span>
                  {t(key)}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              ref={btn}
              type="button"
              aria-expanded={open}
              aria-controls="more-sheet"
              onClick={() => setOpen((v) => !v)}
              className={cx(
                "flex h-full w-full flex-col items-center justify-center gap-0.5 text-[0.72rem] font-bold",
                open || moreActive ? "text-brand-600" : "text-muted",
              )}
            >
              <span className={cx("grid h-8 w-12 place-items-center rounded-full", (open || moreActive) && "bg-brand-100")}>
                <GridIcon size={22} />
              </span>
              {t("nav.more")}
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}
