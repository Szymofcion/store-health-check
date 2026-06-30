import type { PillarId, PillarResult } from "../types";
import { PILLAR_BY_ID } from "../pillars";
import { makeIssue } from "./util";
import { scanPerformance } from "./performance";
import { scanSeo } from "./seo";
import { scanGdpr } from "./gdpr";
import { scanSecurity } from "./security";

const SCANNERS: Record<PillarId, (url: string) => Promise<PillarResult>> = {
  perf: scanPerformance,
  seo: scanSeo,
  gdpr: scanGdpr,
  sec: scanSecurity,
};

// Result used when a single pillar's scanner fails — keeps the rest of the
// report intact (per README: one failed pillar must not break the report).
const failedPillarResult = (pillarId: PillarId): PillarResult => {
  const pillarName = PILLAR_BY_ID[pillarId].name;
  return {
    score: 50,
    issues: [
      makeIssue(
        pillarId,
        "minor",
        `Nie udało się w pełni sprawdzić obszaru: ${pillarName}`,
        "Sklep nie odpowiedział w wyznaczonym czasie lub zablokował skan. Spróbuj ponownie za chwilę.",
        "Wpływ: ten obszar wymaga ponownego sprawdzenia.",
      ),
    ],
    positives: [],
  };
};

// Runs the four scanners in parallel; isolates failures with allSettled.
export const runScanners = async (
  url: string,
): Promise<Record<PillarId, PillarResult>> => {
  const pillarIds = Object.keys(SCANNERS) as PillarId[];
  const outcomes = await Promise.allSettled(
    pillarIds.map((pillarId) => SCANNERS[pillarId](url)),
  );

  const results = {} as Record<PillarId, PillarResult>;
  pillarIds.forEach((pillarId, index) => {
    const outcome = outcomes[index];
    if (outcome.status === "fulfilled") {
      results[pillarId] = outcome.value;
    } else {
      console.error(`[scan] ${pillarId} failed:`, outcome.reason);
      results[pillarId] = failedPillarResult(pillarId);
    }
  });
  return results;
};
