import { TfjsSignClassifier } from "./tfjsClassifier";
import type { SignClassifier } from "./types";

/**
 * Returns the configured trained model, or null. There is deliberately NO demo
 * fallback: without a trained Uzbek Sign Language model the app tracks landmarks
 * but does not claim to recognise signs.
 */
export function createClassifier(modelUrl = process.env.NEXT_PUBLIC_SIGN_MODEL_URL): SignClassifier | null {
  return modelUrl && modelUrl.trim() ? new TfjsSignClassifier(modelUrl.trim()) : null;
}
