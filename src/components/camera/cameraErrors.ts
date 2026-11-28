export type CameraErrorKind = "denied" | "notfound" | "busy" | "insecure" | "unsupported" | "model" | "unknown";

export interface CameraError {
  kind: CameraErrorKind;
  message: string;
}

/** Maps getUserMedia / loader failures to clear Uzbek messages. Pure — unit tested. */
export function describeCameraError(err: unknown, ctx?: { secure?: boolean; hasMediaDevices?: boolean }): CameraError {
  if (ctx && ctx.secure === false)
    return { kind: "insecure", message: "Kamera faqat xavfsiz ulanishda (https yoki localhost) ishlaydi." };
  if (ctx && ctx.hasMediaDevices === false)
    return { kind: "unsupported", message: "Bu brauzer kamerani qoʻllab-quvvatlamaydi. Chrome, Edge, Firefox yoki Safari’ning yangi versiyasidan foydalaning." };
  const name = (err as { name?: string } | null)?.name ?? "";
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
      return { kind: "denied", message: "Kameraga ruxsat berilmadi. Manzil satridagi kamera/qulf belgisini bosib, ruxsat bering va sahifani yangilang." };
    case "NotFoundError":
    case "OverconstrainedError":
      return { kind: "notfound", message: "Kamera topilmadi. Kamera ulanganini tekshiring." };
    case "NotReadableError":
    case "AbortError":
      return { kind: "busy", message: "Kamerani boshqa dastur (masalan, video qoʻngʻiroq) band qilgan. Uni yopib, qayta urinib koʻring." };
    case "ModelLoadError":
      return { kind: "model", message: "Qoʻl aniqlash modeli yuklanmadi. Internet aloqasini tekshiring yoki modelni mahalliy oʻrnating (README)." };
    default:
      return { kind: "unknown", message: `Kutilmagan xatolik: ${(err as Error)?.message ?? String(err)}` };
  }
}
