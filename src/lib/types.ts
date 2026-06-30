// Data contract for SklepCheck — establish this FIRST (per handoff README).
// Front-end and scanners are both built against these types.

export type PillarId = "perf" | "seo" | "gdpr" | "sec";
export type Severity = "critical" | "major" | "minor";

export interface Issue {
  pillar: PillarId;
  severity: Severity;
  title: string; // short problem description (PL)
  advice: string; // "how to fix"
  impact: string; // estimated business impact
}

export interface Report {
  id: string;
  url: string;
  scannedAt: string; // ISO timestamp
  overall: number; // 0–100, weighted average of pillars
  scores: Record<PillarId, number>;
  issues: Issue[];
  positives?: Partial<Record<PillarId, string[]>>;
}

// Each scanner returns this shape; the orchestrator aggregates them.
export interface PillarResult {
  score: number; // 0–100
  issues: Issue[];
  positives?: string[];
}
