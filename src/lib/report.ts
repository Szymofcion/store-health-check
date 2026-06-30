import type { Issue, PillarId, Report } from "./types";
import { aggregateOverall } from "./scoring";
import { runScanners } from "./scanners";

const generateShortId = (): string =>
  crypto.randomUUID().replace(/-/g, "").slice(0, 10);

// Runs the scanners for a URL and assembles a complete, persistable Report.
export const buildReport = async (url: string): Promise<Report> => {
  const results = await runScanners(url);

  const scores = {} as Record<PillarId, number>;
  const positives: Partial<Record<PillarId, string[]>> = {};
  const issues: Issue[] = [];

  for (const pillarId of Object.keys(results) as PillarId[]) {
    const pillarResult = results[pillarId];
    scores[pillarId] = pillarResult.score;
    if (pillarResult.positives && pillarResult.positives.length) {
      positives[pillarId] = pillarResult.positives;
    }
    issues.push(...pillarResult.issues);
  }

  return {
    id: generateShortId(),
    url,
    scannedAt: new Date().toISOString(),
    overall: aggregateOverall(scores),
    scores,
    issues,
    positives,
  };
};
