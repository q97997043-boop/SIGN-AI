import { NextResponse } from "next/server";
import { localReply } from "@/lib/assistant/localRules";
import { systemPrompt } from "@/lib/assistant/prompts";
import { validateRequest, type AssistantResponse } from "@/lib/assistant/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON notoʻgʻri" }, { status: 400 });
  }
  const parsed = validateRequest(body);
  if (typeof parsed === "string") return NextResponse.json({ error: parsed }, { status: 400 });

  const last = parsed.messages[parsed.messages.length - 1]!.content;
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    const res: AssistantResponse = {
      reply: localReply(parsed.mode, last),
      source: "rules",
      notice: "AI ulanmagan: javob oddiy qoidalar asosida tuzildi (AI emas).",
    };
    return NextResponse.json(res);
  }

  const model = process.env.ASSISTANT_MODEL || "claude-haiku-5-5";
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 800,
        system: systemPrompt(parsed.mode),
        messages: parsed.mode === "chat" ? parsed.messages : [{ role: "user", content: last }],
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const data = (await r.json()) as { content?: { type: string; text?: string }[] };
    const text = (data.content ?? []).filter((c) => c.type === "text").map((c) => c.text ?? "").join("\n").trim();
    if (!text) throw new Error("Boʻsh javob");
    return NextResponse.json({ reply: text, source: "ai", model } satisfies AssistantResponse);
  } catch (e) {
    console.error("[assistant] AI xatosi:", e instanceof Error ? e.message : e);
    const res: AssistantResponse = {
      reply: localReply(parsed.mode, last),
      source: "rules",
      notice: "AI xizmatiga ulanib boʻlmadi — javob oddiy qoidalar asosida tuzildi (AI emas).",
    };
    return NextResponse.json(res);
  }
}
