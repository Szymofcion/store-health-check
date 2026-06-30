import type { Issue, PillarId } from "../types";

// Sample report for "moda-butik.pl" — ported 1:1 from prototype sc-data.jsx.
// Used by the fixture phase and as a test fixture. In production these values
// come from lib/scanners.

const SAMPLE_SCORES: Record<PillarId, number> = {
  perf: 52,
  seo: 71,
  gdpr: 48,
  sec: 80,
};

const SAMPLE_ISSUES: Issue[] = [
  // perf
  {
    pillar: "perf",
    severity: "critical",
    title: "Wolne ładowanie głównej treści (LCP 4,8 s)",
    advice:
      "Największy element strony renderuje się po 4,8 s — Google zaleca poniżej 2,5 s. Zoptymalizuj obraz baneru hero (format WebP/AVIF, właściwy rozmiar) i dodaj mu preload.",
    impact:
      "Wpływ: ~30% odwiedzających porzuca stronę ładującą się dłużej niż 3 s.",
  },
  {
    pillar: "perf",
    severity: "major",
    title: "3,2 MB nieskompresowanych obrazów",
    advice:
      "Strona ładuje 18 obrazów w pełnej rozdzielczości. Kompresja i nowoczesne formaty zmniejszą transfer nawet o 70%.",
    impact: "Wpływ: niższy koszt transferu i szybsze ładowanie na mobile.",
  },
  {
    pillar: "perf",
    severity: "minor",
    title: "Brak lazy-loading obrazów poniżej zgięcia",
    advice:
      'Dodaj loading="lazy" do obrazów spoza widocznego ekranu, aby przeglądarka nie pobierała ich od razu.',
    impact: "Wpływ: szybszy pierwszy render.",
  },
  // seo
  {
    pillar: "seo",
    severity: "major",
    title: "Brak meta description na stronie głównej",
    advice:
      "Strona główna nie ma znacznika description — Google generuje opis automatycznie, często słabej jakości. Dodaj 150–160 znaków z ofertą i frazą kluczową.",
    impact: "Wpływ: niższy CTR w wynikach wyszukiwania.",
  },
  {
    pillar: "seo",
    severity: "major",
    title: "Brak danych strukturalnych Product (schema.org)",
    advice:
      "Produkty nie mają znaczników schema.org. Bez nich Google nie pokaże ceny, dostępności i ocen w wynikach (rich snippets).",
    impact: "Wpływ: brak rozszerzonych wyników = mniej kliknięć.",
  },
  {
    pillar: "seo",
    severity: "minor",
    title: "4 obrazy bez atrybutu alt",
    advice:
      "Uzupełnij opisy alt — pomagają w SEO obrazów i dostępności dla czytników ekranu.",
    impact: "Wpływ: lepsza dostępność i widoczność w Grafice Google.",
  },
  // gdpr
  {
    pillar: "gdpr",
    severity: "critical",
    title: "Google Analytics ładuje się przed zgodą na cookies",
    advice:
      "Skrypt śledzący uruchamia się zanim użytkownik zaakceptuje cookies — to naruszenie RODO. Wstrzymaj trackery do momentu zgody (np. Consent Mode / blokada w CMP).",
    impact: "Wpływ: ryzyko kary i utraty zaufania; realny problem prawny.",
  },
  {
    pillar: "gdpr",
    severity: "major",
    title: "Brak linku do polityki prywatności w stopce",
    advice:
      "Polityka prywatności nie jest podlinkowana w stopce. To wymóg RODO i element zaufania.",
    impact: "Wpływ: niezgodność i niższe zaufanie klientów.",
  },
  {
    pillar: "gdpr",
    severity: "minor",
    title: "Ciasteczka bez flagi SameSite",
    advice:
      "Część ciasteczek nie ma atrybutu SameSite. Ustaw SameSite=Lax lub Strict dla lepszej ochrony.",
    impact: "Wpływ: zmniejsza ryzyko ataków CSRF.",
  },
  // sec
  {
    pillar: "sec",
    severity: "major",
    title: "Brak nagłówka Content-Security-Policy",
    advice:
      "Brak CSP zwiększa ryzyko ataków XSS. Zdefiniuj politykę określającą, skąd mogą ładować się skrypty i style.",
    impact: "Wpływ: kluczowa warstwa ochrony przed wstrzyknięciem skryptów.",
  },
  {
    pillar: "sec",
    severity: "minor",
    title: "Wersja serwera ujawniona w nagłówku",
    advice:
      "Nagłówek Server zdradza dokładną wersję oprogramowania — ułatwia atakującym dobór exploitów. Ukryj go w konfiguracji serwera.",
    impact: "Wpływ: mniejsza powierzchnia rozpoznania dla atakującego.",
  },
];

const SAMPLE_POSITIVES: Partial<Record<PillarId, string[]>> = {
  perf: [],
  seo: [],
  gdpr: ["Wykryto baner zgody na cookies (CMP)"],
  sec: [
    "HTTPS wymuszone na całej stronie",
    "Certyfikat SSL ważny",
    "Brak mixed content",
    "Nagłówek HSTS obecny",
  ],
};

export const SAMPLE = {
  scores: SAMPLE_SCORES,
  issues: SAMPLE_ISSUES,
  positives: SAMPLE_POSITIVES,
};
