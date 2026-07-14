import type { Issue, PillarId, Severity } from "../types";

export const SCAN_TIMEOUT_MS = 12_000;
const USER_AGENT =
  "SklepCheckBot/1.0 (+https://sklepcheck.pl; audyt zdrowia sklepu)";

export interface FetchResult {
  ok: boolean;
  status: number;
  headers: Headers;
  body: string;
  finalUrl: string;
}

// Thrown when the store's homepage can't be fetched at all — wrong domain, DNS
// failure, refused connection or timeout. There is no real report to build in
// that case, so the scan fails loudly instead of inventing fallback scores.
export class SiteUnreachableError extends Error {
  constructor(
    public readonly host: string,
    options?: { cause?: unknown },
  ) {
    super(`Nie udało się połączyć z ${host}`, options);
    this.name = "SiteUnreachableError";
  }
}

// fetch with an AbortController timeout so one slow target can't hang a scan.
export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = SCAN_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      redirect: "follow",
      ...init,
      signal: controller.signal,
      headers: { "user-agent": USER_AGENT, ...(init.headers ?? {}) },
    });
  } finally {
    clearTimeout(timer);
  }
}

// GET a page and return its HTML body + headers (capped to avoid huge pages).
export async function fetchPage(url: string): Promise<FetchResult> {
  const res = await fetchWithTimeout(url, {
    headers: { accept: "text/html,application/xhtml+xml" },
  });
  const body = await res.text();
  return {
    ok: res.ok,
    status: res.status,
    headers: res.headers,
    body: body.slice(0, 2_000_000), // ~2MB cap
    finalUrl: res.url || url,
  };
}

const PENALTY: Record<Severity, number> = {
  critical: 28,
  major: 14,
  minor: 6,
};

// Penalty-based pillar score: start at 100, subtract per issue, clamp 0–100.
export function scoreFromIssues(issues: Issue[]): number {
  const totalPenalty = issues.reduce(
    (sum, issue) => sum + PENALTY[issue.severity],
    0,
  );
  return Math.max(0, Math.min(100, 100 - totalPenalty));
}

// Small helper to build an Issue for a given pillar.
export function makeIssue(
  pillar: PillarId,
  severity: Severity,
  title: string,
  advice: string,
  impact: string,
): Issue {
  return { pillar, severity, title, advice, impact };
}
