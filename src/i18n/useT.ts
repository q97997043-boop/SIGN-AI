"use client";
import { useSettings } from "@/lib/hooks/useStores";
import { translate, type MessageKey } from "./messages";

export function useT() {
  const { uiLanguage } = useSettings();
  return (key: MessageKey) => translate(uiLanguage, key);
}
