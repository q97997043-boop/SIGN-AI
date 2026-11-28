import { NextResponse } from "next/server";
import { isAllowedAudioType, MAX_AUDIO_BYTES, readSttConfig } from "@/lib/stt/server";

export const runtime = "nodejs";

/** Reports whether server-side transcription is configured (no secrets returned). */
export async function GET() {
  const cfg = readSttConfig();
  return NextResponse.json({ configured: !!cfg, language: cfg?.language ?? null, maxBytes: MAX_AUDIO_BYTES });
}

/**
 * Transcribes one audio file. Audio is forwarded to the configured provider and
 * is never written to disk or logged by SIGN AI.
 */
export async function POST(req: Request) {
  const cfg = readSttConfig();
  if (!cfg) {
    return NextResponse.json(
      { error: "Server tomonidagi nutqni aniqlash sozlanmagan (STT_API_URL, STT_API_KEY, STT_MODEL)." },
      { status: 501 },
    );
  }
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Audio fayl kutilgan edi (multipart/form-data)." }, { status: 400 });
  }
  const file = form.get("audio");
  if (!(file instanceof Blob) || file.size === 0) return NextResponse.json({ error: "Audio fayl yoʻq." }, { status: 400 });
  if (file.size > MAX_AUDIO_BYTES) return NextResponse.json({ error: "Audio juda katta (maksimal 25 MB)." }, { status: 413 });
  if (!isAllowedAudioType(file.type)) return NextResponse.json({ error: `Qoʻllab-quvvatlanmaydigan format: ${file.type || "nomaʼlum"}` }, { status: 415 });

  const upstream = new FormData();
  upstream.append("file", file, (file as File).name || "audio.webm");
  upstream.append("model", cfg.model);
  upstream.append("language", cfg.language);
  upstream.append("response_format", "json");
  try {
    const r = await fetch(`${cfg.url}/audio/transcriptions`, {
      method: "POST",
      headers: { authorization: `Bearer ${cfg.key}` },
      body: upstream,
      signal: AbortSignal.timeout(60_000),
    });
    if (!r.ok) {
      console.error("[transcribe] provider status", r.status);
      return NextResponse.json({ error: `Nutqni aniqlash xizmati xatosi (HTTP ${r.status}).` }, { status: 502 });
    }
    const data = (await r.json()) as { text?: string };
    return NextResponse.json({ text: (data.text ?? "").trim() });
  } catch (e) {
    console.error("[transcribe] request failed:", e instanceof Error ? e.name : "error");
    return NextResponse.json({ error: "Nutqni aniqlash xizmatiga ulanib boʻlmadi." }, { status: 502 });
  }
}
