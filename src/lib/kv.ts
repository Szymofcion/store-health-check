import type { Report } from "./types";

// Report store.
//
// Phase 1 (fixture/front-end): an in-process Map so the flow is fully
// runnable with zero external services. In Next dev/prod a single Node
// process handles both the route handler that writes and the server
// component that reads, so reports persist for the session.
//
// TODO (scanner phase): back this with Vercel KV / Upstash Redis when
// `KV_REST_API_URL` / `UPSTASH_REDIS_REST_URL` is configured, with a 24h TTL.

const REPORT_TTL_SECONDS = 60 * 60 * 24; // 24h

interface StoredReport {
  report: Report;
  expiresAt: number; // epoch ms
}

// Anchored on globalThis so the report written by the /api/scan route handler
// is visible to the /r/[id] server component even if Next bundles them into
// separate module instances (and so it survives dev hot-reloads).
const globalScope = globalThis as typeof globalThis & {
  __sklepcheckStore?: Map<string, StoredReport>;
  __sklepcheckHostIndex?: Map<string, { id: string; expiresAt: number }>;
};

const store: Map<string, StoredReport> = (globalScope.__sklepcheckStore ??=
  new Map());

export async function setReport(
  id: string,
  report: Report,
  opts: { ttlSeconds?: number } = {},
): Promise<void> {
  const ttl = opts.ttlSeconds ?? REPORT_TTL_SECONDS;
  store.set(id, { report, expiresAt: Date.now() + ttl * 1000 });
}

export async function getReport(id: string): Promise<Report | null> {
  const hit = store.get(id);
  if (!hit) return null;
  if (hit.expiresAt < Date.now()) {
    store.delete(id);
    return null;
  }
  return hit.report;
}

// Maps a host → report id, so repeat scans of the same store within the
// cache window reuse the existing report instead of rescanning.
const hostIndex: Map<string, { id: string; expiresAt: number }> =
  (globalScope.__sklepcheckHostIndex ??= new Map());

export async function getReportIdForHost(host: string): Promise<string | null> {
  const hit = hostIndex.get(host);
  if (!hit) return null;
  if (hit.expiresAt < Date.now()) {
    hostIndex.delete(host);
    return null;
  }
  // Only valid if the underlying report is still present.
  return store.has(hit.id) ? hit.id : null;
}

export async function indexHost(
  host: string,
  id: string,
  ttlSeconds = REPORT_TTL_SECONDS,
): Promise<void> {
  hostIndex.set(host, { id, expiresAt: Date.now() + ttlSeconds * 1000 });
}
