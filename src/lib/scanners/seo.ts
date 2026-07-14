import * as cheerio from "cheerio";
import type { PillarResult } from "../types";
import type { FetchResult } from "./util";
import { fetchWithTimeout, makeIssue, scoreFromIssues } from "./util";

const PILLAR = "seo" as const;

// P2 · SEO (weight 25%) — parses the already-fetched homepage with cheerio.
export async function scanSeo(page: FetchResult): Promise<PillarResult> {
  const $ = cheerio.load(page.body);
  const issues = [];
  const positives: string[] = [];

  // <title>
  const title = $("head > title").first().text().trim();
  if (!title) {
    issues.push(
      makeIssue(
        PILLAR,
        "major",
        "Brak znacznika <title>",
        "Strona nie ma tytułu — to podstawowy element SEO widoczny w wynikach i karcie przeglądarki. Dodaj zwięzły, unikalny tytuł (50–60 znaków).",
        "Wpływ: niższa pozycja i CTR w wyszukiwarce.",
      ),
    );
  } else if (title.length > 65) {
    issues.push(
      makeIssue(
        PILLAR,
        "minor",
        `Tytuł strony jest długi (${title.length} znaków)`,
        "Google ucina tytuły powyżej ~60 znaków. Skróć go, zachowując najważniejszą frazę na początku.",
        "Wpływ: tytuł obcięty w wynikach wyszukiwania.",
      ),
    );
  } else {
    positives.push("Tytuł strony obecny i poprawnej długości");
  }

  // meta description
  const desc = $('meta[name="description"]').attr("content")?.trim();
  if (!desc) {
    issues.push(
      makeIssue(
        PILLAR,
        "major",
        "Brak meta description na stronie głównej",
        "Strona główna nie ma znacznika description — Google generuje opis automatycznie, często słabej jakości. Dodaj 150–160 znaków z ofertą i frazą kluczową.",
        "Wpływ: niższy CTR w wynikach wyszukiwania.",
      ),
    );
  } else if (desc.length < 80 || desc.length > 170) {
    issues.push(
      makeIssue(
        PILLAR,
        "minor",
        `Meta description ma nietypową długość (${desc.length} znaków)`,
        "Optymalna długość opisu to 120–160 znaków. Zbyt krótki nie zachęca, zbyt długi zostaje ucięty.",
        "Wpływ: mniej skuteczny opis w wynikach wyszukiwania.",
      ),
    );
  } else {
    positives.push("Meta description obecny i poprawnej długości");
  }

  // h1
  const h1count = $("h1").length;
  if (h1count === 0) {
    issues.push(
      makeIssue(
        PILLAR,
        "major",
        "Brak nagłówka H1",
        "Strona nie ma nagłówka H1 — to główny sygnał tematu strony dla wyszukiwarek. Dodaj jeden, opisowy H1.",
        "Wpływ: słabsze zrozumienie tematu strony przez Google.",
      ),
    );
  } else if (h1count > 1) {
    issues.push(
      makeIssue(
        PILLAR,
        "minor",
        `Wiele nagłówków H1 na stronie (${h1count})`,
        "Zaleca się jeden H1 na stronę. Pozostałe nagłówki zmień na H2/H3 zgodnie z hierarchią treści.",
        "Wpływ: rozmyta struktura nagłówków.",
      ),
    );
  }

  // images without alt
  const images = $("img");
  const noAlt = images.filter(
    (_, element) => !$(element).attr("alt")?.trim(),
  ).length;
  if (noAlt > 0) {
    issues.push(
      makeIssue(
        PILLAR,
        "minor",
        `${noAlt} ${noAlt === 1 ? "obraz" : "obrazy/ów"} bez atrybutu alt`,
        "Uzupełnij opisy alt — pomagają w SEO obrazów i dostępności dla czytników ekranu.",
        "Wpływ: lepsza dostępność i widoczność w Grafice Google.",
      ),
    );
  }

  // structured data (schema.org) for products / org
  const ldJsonScripts = $('script[type="application/ld+json"]');
  const ldJsonText = ldJsonScripts
    .map((_, element) => $(element).text())
    .get()
    .join(" ");
  if (
    !ldJsonScripts.length ||
    !/"@type"\s*:\s*"(Product|Organization|WebSite)"/i.test(ldJsonText)
  ) {
    issues.push(
      makeIssue(
        PILLAR,
        "major",
        "Brak danych strukturalnych (schema.org)",
        "Strona nie ma znaczników schema.org (Product/Organization). Bez nich Google nie pokaże ceny, dostępności i ocen w wynikach (rich snippets).",
        "Wpływ: brak rozszerzonych wyników = mniej kliknięć.",
      ),
    );
  } else {
    positives.push("Dane strukturalne schema.org wykryte");
  }

  // canonical
  if (!$('link[rel="canonical"]').attr("href")) {
    issues.push(
      makeIssue(
        PILLAR,
        "minor",
        "Brak znacznika canonical",
        "Dodaj <link rel=\"canonical\">, aby wskazać wyszukiwarce preferowany adres strony i uniknąć duplikatów.",
        "Wpływ: ryzyko duplikacji treści w indeksie.",
      ),
    );
  }

  // html lang
  if (!$("html").attr("lang")) {
    issues.push(
      makeIssue(
        PILLAR,
        "minor",
        "Brak atrybutu lang w znaczniku <html>",
        'Ustaw <html lang="pl">, aby wskazać język strony wyszukiwarkom i czytnikom ekranu.',
        "Wpływ: gorsza dostępność i sygnał języka dla Google.",
      ),
    );
  }

  // robots.txt + sitemap.xml (best-effort, don't fail the scan on error)
  const origin = safeOrigin(page.finalUrl);
  if (origin) {
    const [robots, sitemap] = await Promise.allSettled([
      fetchWithTimeout(`${origin}/robots.txt`, {}, 5000),
      fetchWithTimeout(`${origin}/sitemap.xml`, {}, 5000),
    ]);
    if (robots.status === "fulfilled" && robots.value.ok) {
      positives.push("Plik robots.txt obecny");
    } else {
      issues.push(
        makeIssue(
          PILLAR,
          "minor",
          "Brak pliku robots.txt",
          "Dodaj robots.txt, aby sterować indeksowaniem i wskazać lokalizację mapy strony.",
          "Wpływ: mniejsza kontrola nad indeksowaniem.",
        ),
      );
    }
    if (sitemap.status === "fulfilled" && sitemap.value.ok) {
      positives.push("Mapa strony (sitemap.xml) obecna");
    } else {
      issues.push(
        makeIssue(
          PILLAR,
          "minor",
          "Brak mapy strony (sitemap.xml)",
          "Dodaj sitemap.xml, aby pomóc Google szybciej i pełniej zindeksować podstrony i produkty.",
          "Wpływ: wolniejsze i niepełne indeksowanie.",
        ),
      );
    }
  }

  return { score: scoreFromIssues(issues), issues, positives };
}

function safeOrigin(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}
