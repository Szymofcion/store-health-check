import type { PillarResult } from "../types";
import { fetchWithTimeout, makeIssue } from "./util";

const PILLAR = "perf" as const;
const PSI_ENDPOINT =
  "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";

interface PsiAudit {
  numericValue?: number;
  details?: { items?: unknown[] };
}
interface PsiResponse {
  lighthouseResult?: {
    categories?: { performance?: { score?: number | null } };
    audits?: Record<string, PsiAudit>;
  };
}

// P1 · Wydajność (weight 35%) — Google PageSpeed Insights (Lighthouse), mobile.
export async function scanPerformance(url: string): Promise<PillarResult> {
  const key = process.env.PAGESPEED_API_KEY;
  if (!key) {
    // Graceful fallback when no key is configured (ready for the key later).
    return {
      score: 70,
      issues: [
        makeIssue(
          PILLAR,
          "minor",
          "Pomiar wydajności niedostępny (brak klucza API)",
          "Skonfiguruj PAGESPEED_API_KEY, aby uruchomić realny pomiar Core Web Vitals z Google PageSpeed Insights.",
          "Wpływ: wydajność to 35% oceny — warto ją zmierzyć.",
        ),
      ],
      positives: [],
    };
  }

  const params = new URLSearchParams({
    url,
    strategy: "mobile",
    category: "performance",
    key,
  });

  const response = await fetchWithTimeout(
    `${PSI_ENDPOINT}?${params.toString()}`,
    { headers: { accept: "application/json" } },
    50_000, // PSI is slow on heavy pages (often 25–40 s)
  );
  if (!response.ok) {
    throw new Error(`PageSpeed API returned ${response.status}`);
  }

  const data = (await response.json()) as PsiResponse;
  const lighthouse = data.lighthouseResult;
  const categoryScore = lighthouse?.categories?.performance?.score;
  const audits = lighthouse?.audits ?? {};

  const issues = [];
  const positives: string[] = [];

  const lcp = audits["largest-contentful-paint"]?.numericValue;
  if (lcp != null) {
    const seconds = lcp / 1000;
    if (seconds > 4) {
      issues.push(
        makeIssue(
          PILLAR,
          "critical",
          `Wolne ładowanie głównej treści (LCP ${seconds.toFixed(1)} s)`,
          "Największy element strony renderuje się zbyt wolno — Google zaleca poniżej 2,5 s. Zoptymalizuj obraz hero (WebP/AVIF, właściwy rozmiar) i dodaj mu preload.",
          "Wpływ: ~30% odwiedzających porzuca stronę ładującą się dłużej niż 3 s.",
        ),
      );
    } else if (seconds > 2.5) {
      issues.push(
        makeIssue(
          PILLAR,
          "major",
          `Czas ładowania głównej treści do poprawy (LCP ${seconds.toFixed(1)} s)`,
          "LCP mieści się w przedziale wymagającym poprawy (2,5–4 s). Ogranicz wagę obrazów i zasoby blokujące render.",
          "Wpływ: wolniejszy odbiór strony = wyższy współczynnik odrzuceń.",
        ),
      );
    } else {
      positives.push(
        `Szybkie ładowanie głównej treści (LCP ${seconds.toFixed(1)} s)`,
      );
    }
  }

  const cls = audits["cumulative-layout-shift"]?.numericValue;
  if (cls != null && cls > 0.1) {
    issues.push(
      makeIssue(
        PILLAR,
        cls > 0.25 ? "major" : "minor",
        `Przesuwanie się układu strony (CLS ${cls.toFixed(2)})`,
        "Elementy przeskakują podczas ładowania. Zarezerwuj wymiary obrazów i reklam, aby ustabilizować układ.",
        "Wpływ: gorsze wrażenia użytkownika i przypadkowe kliknięcia.",
      ),
    );
  }

  const tbt = audits["total-blocking-time"]?.numericValue;
  if (tbt != null && tbt > 300) {
    issues.push(
      makeIssue(
        PILLAR,
        tbt > 600 ? "major" : "minor",
        `Skrypty blokują interaktywność (TBT ${Math.round(tbt)} ms)`,
        "Długie zadania JavaScript blokują reakcję strony. Podziel i odrocz nieistotne skrypty, usuń nieużywany kod.",
        "Wpływ: strona dłużej nie reaguje na kliknięcia.",
      ),
    );
  }

  const bytes = audits["total-byte-weight"]?.numericValue;
  if (bytes != null && bytes > 3_000_000) {
    issues.push(
      makeIssue(
        PILLAR,
        "major",
        `Duża waga strony (${(bytes / 1_000_000).toFixed(1)} MB)`,
        "Strona pobiera dużo danych. Kompresuj obrazy, używaj nowoczesnych formatów i ogranicz nieużywane zasoby.",
        "Wpływ: niższy koszt transferu i szybsze ładowanie na mobile.",
      ),
    );
  }

  const renderBlocking =
    audits["render-blocking-resources"]?.details?.items?.length ?? 0;
  if (renderBlocking > 0) {
    issues.push(
      makeIssue(
        PILLAR,
        "minor",
        `${renderBlocking} zasobów blokujących pierwszy render`,
        "Odrocz lub wczytaj asynchronicznie blokujące skrypty i style (defer/async, critical CSS).",
        "Wpływ: szybszy pierwszy render strony.",
      ),
    );
  }

  // Pillar score comes straight from the Lighthouse performance category.
  const score =
    typeof categoryScore === "number"
      ? Math.round(categoryScore * 100)
      : 50;

  return { score, issues, positives };
}
