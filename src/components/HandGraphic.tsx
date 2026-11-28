import { HAND_CONNECTIONS } from "@/lib/mediapipe/connections";

const P: [number, number][] = [
  [100, 200], [70, 185], [50, 160], [38, 135], [28, 112],
  [75, 120], [70, 85], [67, 62], [65, 40],
  [100, 115], [100, 75], [100, 50], [100, 25],
  [123, 120], [128, 85], [131, 62], [133, 42],
  [143, 132], [152, 108], [158, 92], [163, 76],
];

/** Decorative illustration of the 21 MediaPipe hand landmarks. */
export function HandGraphic({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 220" className={className} aria-hidden="true" focusable="false">
      {HAND_CONNECTIONS.map(([a, b]) => (
        <line key={`${a}-${b}`} x1={P[a]![0]} y1={P[a]![1]} x2={P[b]![0]} y2={P[b]![1]} stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" opacity={0.9} />
      ))}
      {P.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 4 === 0 ? 6 : 4.5} fill="#fff" stroke="currentColor" strokeWidth={3} />
      ))}
    </svg>
  );
}
