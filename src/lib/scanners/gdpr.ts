import * as cheerio from "cheerio";
import type { PillarResult } from "../types";
import type { FetchResult } from "./util";
import { makeIssue, scoreFromIssues } from "./util";

const PILLAR = "gdpr" as const;

// Known third-party tracker domains that commonly load before consent.
const TRACKERS: { match: RegExp; name: string }[] = [
  { match: /google-analytics\.com|googletagmanager\.com\/gtag|\/gtag\/js/i, name: "Google Analytics / GTM" },
  { match: /connect\.facebook\.net|facebook\.com\/tr/i, name: "Meta (Facebook) Pixel" },
  { match: /hotjar\.com/i, name: "Hotjar" },
  { match: /doubleclick\.net|googleadservices\.com/i, name: "Google Ads / DoubleClick" },
  { match: /clarity\.ms/i, name: "Microsoft Clarity" },
  { match: /tiktok\.com\/i18n|analytics\.tiktok\.com/i, name: "TikTok Pixel" },
];

// Consent Management Platforms — their presence is a positive signal.
const CMPS: { match: RegExp; name: string }[] = [
  { match: /cookiebot|consent\.cookiebot/i, name: "Cookiebot" },
  { match: /onetrust|otSDKStub|cookielaw\.org/i, name: "OneTrust" },
  { match: /klaro/i, name: "Klaro" },
  { match: /cookie-script\.com/i, name: "Cookie-Script" },
  { match: /iubenda\.com/i, name: "iubenda" },
  { match: /usercentrics/i, name: "Usercentrics" },
];

// P3 · RODO/Cookies (weight 20%) — heuristic (no headless browser in MVP).
export async function scanGdpr(page: FetchResult): Promise<PillarResult> {
  const html = page.body;
  const $ = cheerio.load(html);
  const issues = [];
  const positives: string[] = [];

  const consentPlatform = CMPS.find((cmp) => cmp.match.test(html));
  if (consentPlatform)
    positives.push(`Wykryto baner zgody na cookies (${consentPlatform.name})`);

  // Trackers present without a detected CMP → likely loading before consent.
  const foundTrackers = TRACKERS.filter((tracker) => tracker.match.test(html));
  if (foundTrackers.length && !consentPlatform) {
    issues.push(
      makeIssue(
        PILLAR,
        "critical",
        `Trackery ładują się bez banera zgody (${foundTrackers
          .map((tracker) => tracker.name)
          .join(", ")})`,
        "Skrypty śledzące uruchamiają się bez wykrytego mechanizmu zgody (CMP) — to naruszenie RODO. Wstrzymaj trackery do momentu zgody (np. Consent Mode / blokada w CMP).",
        "Wpływ: ryzyko kary i utraty zaufania; realny problem prawny.",
      ),
    );
  } else if (foundTrackers.length && consentPlatform) {
    issues.push(
      makeIssue(
        PILLAR,
        "minor",
        "Sprawdź, czy trackery są wstrzymane do czasu zgody",
        `Wykryto CMP (${consentPlatform.name}) oraz trackery (${foundTrackers
          .map((tracker) => tracker.name)
          .join(", ")}). Upewnij się, że skrypty nie uruchamiają się przed kliknięciem zgody (Consent Mode v2).`,
        "Wpływ: zgodność zależy od poprawnej konfiguracji blokady.",
      ),
    );
  }

  // privacy policy link
  const hasPrivacyLink = $("a")
    .toArray()
    .some((element) => {
      const text = $(element).text().toLowerCase();
      const href = ($(element).attr("href") ?? "").toLowerCase();
      return (
        /polityka prywatno|privacy|prywatno/.test(text) ||
        /privacy|polityka-prywatnosci|polityka_prywatnosci/.test(href)
      );
    });
  if (hasPrivacyLink) {
    positives.push("Link do polityki prywatności obecny");
  } else {
    issues.push(
      makeIssue(
        PILLAR,
        "major",
        "Brak linku do polityki prywatności",
        "Nie znaleziono linku do polityki prywatności. To wymóg RODO i element zaufania — dodaj go np. w stopce.",
        "Wpływ: niezgodność i niższe zaufanie klientów.",
      ),
    );
  }

  // Set-Cookie flags (only visible on the initial response headers)
  const setCookie = page.headers.get("set-cookie");
  if (setCookie && !/samesite=/i.test(setCookie)) {
    issues.push(
      makeIssue(
        PILLAR,
        "minor",
        "Ciasteczka bez flagi SameSite",
        "Część ciasteczek nie ma atrybutu SameSite. Ustaw SameSite=Lax lub Strict dla lepszej ochrony.",
        "Wpływ: zmniejsza ryzyko ataków CSRF.",
      ),
    );
  }

  return { score: scoreFromIssues(issues), issues, positives };
}
