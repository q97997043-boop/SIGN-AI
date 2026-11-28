// Downloads official MediaPipe models (Apache-2.0, © Google) into public/models
// so they are served from your own origin. Usage:
//   npm run fetch-model            → hand_landmarker.task
//   npm run fetch-model -- holistic → holistic_landmarker.task
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MODELS = {
  hand: ["hand_landmarker.task", "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task", "NEXT_PUBLIC_HAND_MODEL_URL"],
  holistic: ["holistic_landmarker.task", "https://storage.googleapis.com/mediapipe-models/holistic_landmarker/holistic_landmarker/float16/latest/holistic_landmarker.task", "NEXT_PUBLIC_HOLISTIC_MODEL_URL"],
};
const which = process.argv[2] === "holistic" ? "holistic" : "hand";
const [file, url, envName] = MODELS[which];
const dest = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "models", file);

const res = await fetch(url);
if (!res.ok) {
  console.error(`Yuklab boʻlmadi: HTTP ${res.status}`);
  process.exit(1);
}
mkdirSync(dirname(dest), { recursive: true });
writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
console.log(`Saqlandi: ${dest}\n.env.local: ${envName}=/models/${file}`);
