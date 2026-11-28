"use client";
import { useEffect } from "react";
import { useSettings } from "@/lib/hooks/useStores";

/** Mirrors accessibility settings onto <html> data attributes (see globals.css). */
export function SettingsApplier() {
  const s = useSettings();
  useEffect(() => {
    const el = document.documentElement;
    el.dataset.textSize = s.textSize;
    el.dataset.contrast = s.highContrast ? "high" : "normal";
    el.dataset.motion = s.reduceMotion ? "reduce" : "normal";
  }, [s.textSize, s.highContrast, s.reduceMotion]);
  return null;
}
