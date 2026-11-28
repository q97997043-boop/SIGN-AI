"use client";
import { useEffect, useState } from "react";
import { DownloadIcon, XIcon } from "@/components/icons";
import { useT } from "@/i18n/useT";

interface BIPEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "signai.installDismissed";

/** Offers PWA installation (Android/desktop Chrome) or shows the iOS hint. */
export function InstallPrompt() {
  const t = useT();
  const [evt, setEvt] = useState<BIPEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(DISMISS_KEY) === "1";
    } catch {}
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
    if (dismissed || standalone) return;
    const onBip = (e: Event) => {
      e.preventDefault();
      setEvt(e as BIPEvent);
      setHidden(false);
    };
    window.addEventListener("beforeinstallprompt", onBip);
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const timer = isIos
      ? setTimeout(() => {
          setIos(true);
          setHidden(false);
        }, 0)
      : undefined;
    return () => {
      window.removeEventListener("beforeinstallprompt", onBip);
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (hidden || (!evt && !ios)) return null;
  const dismiss = () => {
    setHidden(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {}
  };
  return (
    <div className="border-b border-brand-200 bg-brand-50">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
        <p className="flex-1 text-sm font-semibold text-brand-900">{ios ? t("pwa.iosHint") : t("pwa.installHint")}</p>
        {evt && (
          <button
            type="button"
            onClick={async () => {
              await evt.prompt();
              await evt.userChoice.catch(() => null);
              setEvt(null);
              setHidden(true);
            }}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-600 px-4 font-bold text-white"
          >
            <DownloadIcon size={18} /> {t("pwa.install")}
          </button>
        )}
        <button type="button" onClick={dismiss} className="grid h-11 w-11 place-items-center rounded-xl text-brand-900 hover:bg-brand-100">
          <XIcon size={20} />
          <span className="sr-only">{t("common.close")}</span>
        </button>
      </div>
    </div>
  );
}
