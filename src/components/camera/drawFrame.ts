import { HAND_CONNECTIONS, POSE_CONNECTIONS } from "@/lib/mediapipe/connections";
import type { HandFrame, Point3 } from "@/lib/inference/types";

function lines(ctx: CanvasRenderingContext2D, pts: Point3[], conns: [number, number][], w: number, h: number) {
  for (const [a, b] of conns) {
    const p = pts[a];
    const q = pts[b];
    if (!p || !q) continue;
    ctx.beginPath();
    ctx.moveTo(p.x * w, p.y * h);
    ctx.lineTo(q.x * w, q.y * h);
    ctx.stroke();
  }
}

export function drawFrame(ctx: CanvasRenderingContext2D, f: HandFrame, w: number, h: number, showFace: boolean) {
  ctx.clearRect(0, 0, w, h);
  const lw = Math.max(2, w / 240);
  ctx.lineCap = "round";
  if (f.pose) {
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = lw * 1.4;
    lines(ctx, f.pose, POSE_CONNECTIONS, w, h);
  }
  if (showFace && f.face) {
    ctx.fillStyle = "rgba(147,180,250,0.6)";
    for (let i = 0; i < f.face.length; i += 6) {
      const p = f.face[i]!;
      ctx.fillRect(p.x * w, p.y * h, lw * 0.8, lw * 0.8);
    }
  }
  for (const hand of f.hands) {
    ctx.strokeStyle = hand.handedness === "Left" ? "#93b4fa" : "#2463eb";
    ctx.lineWidth = lw;
    lines(ctx, hand.landmarks, HAND_CONNECTIONS, w, h);
    for (const p of hand.landmarks) {
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, lw * 1.8, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.strokeStyle = "#102b55";
      ctx.stroke();
    }
  }
}
