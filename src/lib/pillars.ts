import type { PillarId, Severity } from "./types";

export interface PillarMeta {
  id: PillarId;
  name: string;
  icon: string;
  weight: number; // percent — weights across all pillars sum to 100
  color: string;
  wash: string;
  blurb: string;
}

// Pillar metadata (ported 1:1 from prototype sc-data.jsx + landing blurbs).
export const PILLARS: PillarMeta[] = [
  {
    id: "perf",
    name: "Wydajność",
    icon: "⚡",
    weight: 35,
    color: "#2563a8",
    wash: "#e8f0f9",
    blurb: "Core Web Vitals, waga strony i blokujące skrypty — z danych Google.",
  },
  {
    id: "seo",
    name: "SEO",
    icon: "🔍",
    weight: 25,
    color: "#7a4ec0",
    wash: "#f0e9fa",
    blurb: "Meta, nagłówki, dane strukturalne produktów i indeksowanie.",
  },
  {
    id: "gdpr",
    name: "RODO",
    icon: "🛡️",
    weight: 20,
    color: "#14876b",
    wash: "#e6f2ee",
    blurb: "Trackery przed zgodą, baner cookies i polityka prywatności.",
  },
  {
    id: "sec",
    name: "Bezpieczeństwo",
    icon: "🔒",
    weight: 20,
    color: "#c0821a",
    wash: "#f8efdd",
    blurb: "Nagłówki bezpieczeństwa, HTTPS, certyfikat i mixed content.",
  },
];

export const PILLAR_BY_ID: Record<PillarId, PillarMeta> = Object.fromEntries(
  PILLARS.map((pillar) => [pillar.id, pillar]),
) as Record<PillarId, PillarMeta>;

export interface SeverityMeta {
  label: string;
  cls: "poor" | "warn" | "good";
  rank: number; // sort order — lower = more urgent
}

export const SEVERITY: Record<Severity, SeverityMeta> = {
  critical: { label: "Krytyczny", cls: "poor", rank: 0 },
  major: { label: "Ważny", cls: "warn", rank: 1 },
  minor: { label: "Drobny", cls: "good", rank: 2 },
};
