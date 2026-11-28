import type { MessageKey } from "@/i18n/messages";

export interface NavItem {
  href: string;
  key: MessageKey;
  shortKey?: MessageKey;
}

export const PRIMARY_NAV: NavItem[] = [
  { href: "/speech-to-sign", key: "nav.speechToSign", shortKey: "nav.speechToSign.short" },
  { href: "/sign-to-text", key: "nav.signToText", shortKey: "nav.signToText.short" },
  { href: "/dictionary", key: "nav.dictionary" },
  { href: "/learn", key: "nav.learn" },
  { href: "/assistant", key: "nav.assistant" },
  { href: "/settings", key: "nav.settings" },
];

export const MORE_NAV: NavItem[] = [
  { href: "/learn", key: "nav.learn" },
  { href: "/assistant", key: "nav.assistant" },
  { href: "/settings", key: "nav.settings" },
  { href: "/history", key: "nav.history" },
  { href: "/sources", key: "nav.sources" },
  { href: "/about", key: "nav.about" },
  { href: "/help", key: "nav.help" },
  { href: "/privacy", key: "nav.privacy" },
  { href: "/admin", key: "nav.admin" },
];

export function isActive(path: string, href: string) {
  return href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
}
