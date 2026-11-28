"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { CheckIcon, WifiOffIcon } from "@/components/icons";
import { useT } from "@/i18n/useT";

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

export function useOnline() {
  return useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
}

/** Shows an offline bar, and a short "connection restored" message afterwards. */
export function NetworkStatus() {
  const online = useOnline();
  const t = useT();
  const [wasOffline, setWasOffline] = useState(false);
  const [showBack, setShowBack] = useState(false);
  if (!online && !wasOffline) setWasOffline(true);
  if (online && wasOffline) {
    setWasOffline(false);
    setShowBack(true);
  }
  useEffect(() => {
    if (!showBack) return;
    const id = setTimeout(() => setShowBack(false), 4000);
    return () => clearTimeout(id);
  }, [showBack]);

  if (!online)
    return (
      <div role="status" className="flex items-center justify-center gap-2 bg-navy-deep px-4 py-2 text-sm font-semibold text-white">
        <WifiOffIcon size={18} /> {t("net.offline")}
      </div>
    );
  if (showBack)
    return (
      <div role="status" className="flex items-center justify-center gap-2 bg-ok px-4 py-2 text-sm font-semibold text-white">
        <CheckIcon size={18} /> {t("net.back")}
      </div>
    );
  return null;
}
