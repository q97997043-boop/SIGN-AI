import { isVerifiedPublishable } from "@/lib/dictionary/integrity";
import type { SignEntry } from "@/lib/dictionary/types";

export interface QuizQuestion {
  entry: SignEntry;
  options: string[];
  answer: string;
}

export const MIN_QUIZ_ENTRIES = 4;

/** Deterministic PRNG (mulberry32) so quizzes are reproducible in tests. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/**
 * "Which word does this video show?" — built ONLY from verified entries with video.
 * Returns null when there is not enough verified content for a fair quiz.
 */
export function buildQuiz(entries: SignEntry[], count: number, seed = Date.now()): QuizQuestion[] | null {
  const pool = entries.filter((e) => isVerifiedPublishable(e) && e.video);
  const uniq = [...new Map(pool.map((e) => [e.phrase.toLowerCase(), e])).values()];
  if (uniq.length < MIN_QUIZ_ENTRIES) return null;
  const rand = rng(seed);
  return shuffle(uniq, rand)
    .slice(0, Math.min(count, uniq.length))
    .map((entry) => {
      const distractors = shuffle(uniq.filter((e) => e !== entry), rand).slice(0, 3).map((e) => e.phrase);
      return { entry, answer: entry.phrase, options: shuffle([entry.phrase, ...distractors], rand) };
    });
}
