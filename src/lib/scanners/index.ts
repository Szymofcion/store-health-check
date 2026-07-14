import type { PillarId, PillarResult } from "../types";
import { PILLAR_BY_ID } from "../pillars";
import type { FetchResult } from "./util";
import { fetchPage, makeIssue, SiteUnreachableError } from "./util";
import { scanPerformance } from "./performance";
import { scanSeo } from "./seo";
import { scanGdpr } from "./gdpr";
import { scanSecurity } from "./security";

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

const hostOf = (url: string): string => {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
};

// Runs the four scanners in parallel; isolates per-pillar failures with
// allSettled so one broken check can't sink the whole report.
export const runScanners = async (
  url: string,
): Promise<Record<PillarId, PillarResult>> => {
  // The homepage is fetched once and shared by the HTML/header-based scanners.
  // If it can't be fetched at all, the store is unreachable and there is no
  // real report to build — fail loudly instead of returning fallback scores.
  let page: FetchResult;
  try {
    page = await fetchPage(url);
  } catch (caughtError) {
    throw new SiteUnreachableError(hostOf(url), { cause: caughtError });
  }

  const scanners: Record<PillarId, () => Promise<PillarResult>> = {
    perf: () => scanPerformance(url),
    seo: () => scanSeo(page),
    gdpr: () => scanGdpr(page),
    sec: () => scanSecurity(page),
  };

  const pillarIds = Object.keys(scanners) as PillarId[];
  const outcomes = await Promise.allSettled(
    pillarIds.map((pillarId) => scanners[pillarId]()),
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
