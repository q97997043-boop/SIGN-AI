/**
 * UI strings. Uzbek (Latin) is the primary language; ru/en are prepared and fall
 * back to Uzbek key-by-key until translated. Add keys to `uz` first.
 */
export const uz = {
  "nav.home": "Bosh sahifa",
  "nav.home.short": "Asosiy",
  "nav.speechToSign": "Nutqdan imoga",
  "nav.signToText": "Imodan matnga",
  "nav.dictionary": "Lugʻat",
  "nav.learn": "Oʻrganish",
  "nav.assistant": "AI yordamchi",
  "nav.settings": "Sozlamalar",
  "nav.admin": "Admin",
  "nav.about": "Loyiha haqida",
  "nav.more": "Yana",
  "nav.speechToSign.short": "Nutq→Imo",
  "nav.signToText.short": "Imo→Matn",
  "nav.history": "Tarix",
  "nav.privacy": "Maxfiylik",
  "nav.help": "Yordam",
  "nav.sources": "Manbalar",
  "net.offline": "Internet aloqasi yoʻq — oflayn rejim",
  "net.back": "Aloqa tiklandi",
  "pwa.install": "Ilovani oʻrnatish",
  "pwa.installHint": "SIGN AI ni telefoningizga ilova sifatida oʻrnating.",
  "pwa.iosHint": "iPhone: Safari’da «Ulashish» → «Bosh ekranga qoʻshish».",
  "common.close": "Yopish",
  "common.skip": "Asosiy mazmunga oʻtish",
  "banner.prototype": "Prototip: tasdiqlangan imo-ishora maʼlumotlari hali kam — natijalar cheklangan.",
  "banner.more": "Batafsil",
} as const;

export type MessageKey = keyof typeof uz;
type Messages = Partial<Record<MessageKey, string>>;

export const ru: Messages = {};
export const en: Messages = {};

export const LANGUAGES = [
  { code: "uz", label: "Oʻzbekcha", ready: true },
  { code: "ru", label: "Русский", ready: false },
  { code: "en", label: "English", ready: false },
] as const;

export type Lang = (typeof LANGUAGES)[number]["code"];

const TABLE: Record<Lang, Messages> = { uz, ru, en };

export function translate(lang: Lang, key: MessageKey): string {
  return TABLE[lang]?.[key] ?? uz[key];
}
