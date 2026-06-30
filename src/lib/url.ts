// URL normalization for the scan endpoint.
// (Per README: Zod will own validation in the scanner phase; this is the
// dependency-free normalizer the front-end fixture phase relies on.)

export interface NormalizedUrl {
  url: string; // canonical https URL, no trailing slash
  host: string; // bare host, used as cache key + display
}

export function normalizeUrl(input: string): NormalizedUrl | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const withProto = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProto);
  } catch {
    return null;
  }

  // Must look like a real hostname (contains a dot, no spaces).
  if (!parsed.hostname.includes(".") || /\s/.test(parsed.hostname)) {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, "");
  const path = parsed.pathname.replace(/\/$/, "");
  const url = `${parsed.protocol}//${parsed.hostname}${path}`;

  return { url, host };
}
