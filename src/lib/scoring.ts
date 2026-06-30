import type { PillarId } from "./types";
import { PILLARS } from "./pillars";

export type ScoreClass = "good" | "warn" | "poor";

// Thresholds are the "source of truth" of the rating system (per handoff README).
export const scoreColor = (score: number): ScoreClass =>
  score >= 80 ? "good" : score >= 50 ? "warn" : "poor";

export const scoreLabel = (score: number): string =>
  score >= 80
    ? "Dobry stan"
    : score >= 50
      ? "Wymaga poprawy"
      : "Wymaga pilnej naprawy";

// CSS color value for the few spots that need a raw color (SVG stroke, bars).
export const scoreVar = (score: number): string =>
  `var(--color-${scoreColor(score)})`;

// Tailwind class names for a score's color. Returned as literal strings so
// Tailwind's scanner picks them up (no dynamic `text-${x}` interpolation).
export const scoreClasses = (
  score: number,
): { text: string; wash: string; fill: string } => {
  const colorClass = scoreColor(score);
  if (colorClass === "good")
    return { text: "text-good", wash: "bg-good-wash", fill: "bg-good" };
  if (colorClass === "warn")
    return { text: "text-warn", wash: "bg-warn-wash", fill: "bg-warn" };
  return { text: "text-poor", wash: "bg-poor-wash", fill: "bg-poor" };
};

// Weighted aggregation of pillar scores → overall 0–100.
export const aggregateOverall = (scores: Record<PillarId, number>): number => {
  const totalWeight = PILLARS.reduce(
    (sum, pillar) => sum + pillar.weight,
    0,
  );
  const weightedScore = PILLARS.reduce(
    (sum, pillar) => sum + (scores[pillar.id] ?? 0) * pillar.weight,
    0,
  );
  return Math.round(weightedScore / totalWeight);
};
