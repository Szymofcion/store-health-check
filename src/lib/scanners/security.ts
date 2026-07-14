import type { PillarResult } from "../types";
import type { FetchResult } from "./util";
import { fetchWithTimeout, makeIssue, scoreFromIssues } from "./util";

const PILLAR = "sec" as const;

// P4 · Bezpieczeństwo (weight 20%) — analyse HTTP response headers + transport.
export async function scanSecurity(page: FetchResult): Promise<PillarResult> {
  const headers = page.headers;
  const issues = [];
  const positives: string[] = [];

  const onHttps = page.finalUrl.startsWith("https://");

  // Content-Security-Policy
  if (!headers.get("content-security-policy")) {
    issues.push(
      makeIssue(
        PILLAR,
        "major",
        "Brak nagłówka Content-Security-Policy",
        "Brak CSP zwiększa ryzyko ataków XSS. Zdefiniuj politykę określającą, skąd mogą ładować się skrypty i style.",
        "Wpływ: kluczowa warstwa ochrony przed wstrzyknięciem skryptów.",
      ),
    );
  } else {
    positives.push("Nagłówek Content-Security-Policy obecny");
  }

  // HSTS
  if (onHttps && !headers.get("strict-transport-security")) {
    issues.push(
      makeIssue(
        PILLAR,
        "major",
        "Brak nagłówka HSTS (Strict-Transport-Security)",
        "Dodaj nagłówek Strict-Transport-Security, aby przeglądarki wymuszały HTTPS i blokowały ataki typu downgrade.",
        "Wpływ: ryzyko przechwycenia połączenia przy pierwszym żądaniu.",
      ),
    );
  } else if (onHttps) {
    positives.push("Nagłówek HSTS obecny");
  }

  // X-Content-Type-Options
  if (!/nosniff/i.test(headers.get("x-content-type-options") ?? "")) {
    issues.push(
      makeIssue(
        PILLAR,
        "minor",
        "Brak nagłówka X-Content-Type-Options: nosniff",
        "Ustaw X-Content-Type-Options: nosniff, aby przeglądarka nie zgadywała typu zasobu (ochrona przed MIME sniffing).",
        "Wpływ: mniejsze ryzyko wykonania złośliwego zasobu.",
      ),
    );
  }

  // X-Frame-Options / frame-ancestors
  const csp = headers.get("content-security-policy") ?? "";
  if (!headers.get("x-frame-options") && !/frame-ancestors/i.test(csp)) {
    issues.push(
      makeIssue(
        PILLAR,
        "minor",
        "Brak ochrony przed osadzaniem w ramce (clickjacking)",
        "Ustaw X-Frame-Options: SAMEORIGIN lub dyrektywę frame-ancestors w CSP, aby zapobiec atakom clickjacking.",
        "Wpływ: ryzyko nakładkowych ataków na interfejs.",
      ),
    );
  }

  // Referrer-Policy
  if (!headers.get("referrer-policy")) {
    issues.push(
      makeIssue(
        PILLAR,
        "minor",
        "Brak nagłówka Referrer-Policy",
        "Ustaw Referrer-Policy (np. strict-origin-when-cross-origin), aby ograniczyć wyciek adresów do innych witryn.",
        "Wpływ: nadmierne ujawnianie ścieżek nawigacji.",
      ),
    );
  }

  // Version disclosure
  const server = headers.get("server");
  const poweredBy = headers.get("x-powered-by");
  if ((server && /\d/.test(server)) || poweredBy) {
    issues.push(
      makeIssue(
        PILLAR,
        "minor",
        "Wersja oprogramowania ujawniona w nagłówkach",
        `Nagłówki ${[server && "Server", poweredBy && "X-Powered-By"]
          .filter(Boolean)
          .join(" / ")} zdradzają używane oprogramowanie — ułatwia atakującym dobór exploitów. Ukryj je w konfiguracji serwera.`,
        "Wpływ: mniejsza powierzchnia rozpoznania dla atakującego.",
      ),
    );
  }

  // Mixed content on an https page
  if (onHttps) {
    const mixed = /(?:src|href)\s*=\s*["']http:\/\//i.test(page.body);
    if (mixed) {
      issues.push(
        makeIssue(
          PILLAR,
          "major",
          "Wykryto mixed content (zasoby http:// na stronie https)",
          "Część zasobów ładowana jest przez niezabezpieczone http:// na stronie https. Zmień je na https://, by uniknąć ostrzeżeń i blokad przeglądarki.",
          "Wpływ: ostrzeżenia bezpieczeństwa i zablokowane zasoby.",
        ),
      );
    } else {
      positives.push("Brak mixed content");
    }
  }

  // HTTPS enforcement: does http:// redirect to https://?
  const httpsEnforced = await checkHttpsRedirect(page.finalUrl);
  if (onHttps && httpsEnforced) {
    positives.push("HTTPS wymuszone (przekierowanie z http)");
  } else if (onHttps && httpsEnforced === false) {
    issues.push(
      makeIssue(
        PILLAR,
        "major",
        "HTTP nie przekierowuje na HTTPS",
        "Wejście pod adres http:// nie jest przekierowywane na https://. Skonfiguruj stałe przekierowanie 301 na HTTPS.",
        "Wpływ: ryzyko obsługi ruchu po nieszyfrowanym połączeniu.",
      ),
    );
  } else if (!onHttps) {
    issues.push(
      makeIssue(
        PILLAR,
        "critical",
        "Strona nie działa po HTTPS",
        "Sklep nie serwuje treści przez HTTPS. Zainstaluj certyfikat SSL i wymuś szyfrowane połączenie — to absolutna podstawa zaufania i wymóg dla płatności.",
        "Wpływ: ostrzeżenia przeglądarki, brak zaufania, ryzyko przechwycenia danych.",
      ),
    );
  }

  return { score: scoreFromIssues(issues), issues, positives };
}

// Returns true if http:// redirects to https, false if not, null if unknown.
async function checkHttpsRedirect(finalUrl: string): Promise<boolean | null> {
  let httpUrl: string;
  try {
    const parsedUrl = new URL(finalUrl);
    parsedUrl.protocol = "http:";
    httpUrl = parsedUrl.toString();
  } catch {
    return null;
  }
  try {
    const response = await fetchWithTimeout(
      httpUrl,
      { redirect: "manual" },
      6000,
    );
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      return location.startsWith("https://");
    }
    // Some hosts upgrade transparently; opaqueredirect also implies a redirect.
    if (response.type === "opaqueredirect") return true;
    return false;
  } catch {
    return null;
  }
}
