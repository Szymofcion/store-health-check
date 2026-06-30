import path from "node:path";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from "@react-pdf/renderer";
import type { Report, Severity } from "../types";
import { PILLARS, PILLAR_BY_ID, SEVERITY } from "../pillars";
import { scoreColor, scoreLabel } from "../scoring";

// Liberation Sans (bundled in public/fonts) covers Polish diacritics, which the
// built-in Helvetica does not. Read from disk at render time (Node runtime).
const FONT_DIR = path.join(process.cwd(), "public", "fonts");
Font.register({
  family: "Liberation",
  fonts: [
    { src: path.join(FONT_DIR, "LiberationSans-Regular.ttf") },
    { src: path.join(FONT_DIR, "LiberationSans-Bold.ttf"), fontWeight: "bold" },
  ],
});

const COLORS = {
  ink: "#181a1f",
  soft: "#565a62",
  faint: "#8b8f97",
  line: "#e6e4da",
  bg: "#f4f3ed",
  brand: "#14876b",
  good: "#1f9d6b",
  warn: "#c0821a",
  poor: "#d34843",
};

function scoreHex(s: number): string {
  const cls = scoreColor(s);
  return cls === "good" ? COLORS.good : cls === "warn" ? COLORS.warn : COLORS.poor;
}

const SEV_HEX: Record<Severity, string> = {
  critical: COLORS.poor,
  major: COLORS.warn,
  minor: COLORS.good,
};

const styles = StyleSheet.create({
  page: {
    fontFamily: "Liberation",
    fontSize: 10,
    color: COLORS.ink,
    paddingTop: 40,
    paddingBottom: 48,
    paddingHorizontal: 44,
    lineHeight: 1.5,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
    paddingBottom: 12,
    marginBottom: 18,
  },
  brand: { fontSize: 15, fontWeight: "bold", color: COLORS.brand },
  brandSub: { fontSize: 8, color: COLORS.faint, marginTop: 2 },
  url: { fontSize: 13, fontWeight: "bold" },
  meta: { fontSize: 8, color: COLORS.faint, marginTop: 2, textAlign: "right" },
  overall: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.bg,
    borderRadius: 8,
    padding: 16,
    marginBottom: 18,
  },
  scoreBig: { fontSize: 44, fontWeight: "bold" },
  scoreOf: { fontSize: 10, color: COLORS.faint },
  verdictWrap: { marginLeft: 20, flex: 1 },
  verdictTag: { fontSize: 9, fontWeight: "bold", marginBottom: 3 },
  verdictText: { fontSize: 9.5, color: COLORS.soft },
  pillarRow: { flexDirection: "row", gap: 8, marginBottom: 20 },
  pillarCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 6,
    padding: 9,
  },
  pillarName: { fontSize: 9, fontWeight: "bold" },
  pillarScore: { fontSize: 20, fontWeight: "bold", marginTop: 2 },
  pillarMeta: { fontSize: 7.5, color: COLORS.faint, marginTop: 1 },
  sectionTitle: { fontSize: 13, fontWeight: "bold", marginBottom: 8 },
  issue: {
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 6,
    padding: 10,
    marginBottom: 8,
  },
  issueHead: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  sevBadge: {
    fontSize: 7.5,
    fontWeight: "bold",
    color: "#ffffff",
    borderRadius: 3,
    paddingVertical: 2,
    paddingHorizontal: 5,
    marginRight: 6,
  },
  issuePillar: { fontSize: 7.5, color: COLORS.faint },
  issueTitle: { fontSize: 10.5, fontWeight: "bold", marginBottom: 3 },
  issueAdvice: { fontSize: 9, color: COLORS.soft, marginBottom: 3 },
  issueImpact: { fontSize: 8.5, color: COLORS.faint },
  footer: {
    position: "absolute",
    bottom: 22,
    left: 44,
    right: 44,
    fontSize: 8,
    color: COLORS.faint,
    textAlign: "center",
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    paddingTop: 8,
  },
});

function displayHost(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

export function ReportPdf({
  report,
  scannedAtLabel,
}: {
  report: Report;
  scannedAtLabel: string;
}) {
  const counts = report.issues.reduce(
    (c, i) => ({ ...c, [i.severity]: c[i.severity] + 1 }),
    { critical: 0, major: 0, minor: 0 } as Record<Severity, number>,
  );
  const ordered = [...report.issues].sort(
    (a, b) => SEVERITY[a.severity].rank - SEVERITY[b.severity].rank,
  );

  return (
    <Document
      title={`SklepCheck — ${displayHost(report.url)}`}
      author="SklepCheck"
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>◐ SklepCheck</Text>
            <Text style={styles.brandSub}>Audyt zdrowia sklepu internetowego</Text>
          </View>
          <View>
            <Text style={styles.url}>{displayHost(report.url)}</Text>
            <Text style={styles.meta}>
              Zeskanowano {scannedAtLabel}
              {"\n"}12 sprawdzeń w 4 obszarach
            </Text>
          </View>
        </View>

        <View style={styles.overall}>
          <View>
            <Text style={{ ...styles.scoreBig, color: scoreHex(report.overall) }}>
              {report.overall}
            </Text>
            <Text style={styles.scoreOf}>/ 100</Text>
          </View>
          <View style={styles.verdictWrap}>
            <Text style={{ ...styles.verdictTag, color: scoreHex(report.overall) }}>
              {scoreLabel(report.overall)}
            </Text>
            <Text style={styles.verdictText}>
              Znaleziono {report.issues.length} kwestii do poprawy: {counts.critical}{" "}
              krytyczne, {counts.major} ważne, {counts.minor} drobne.
            </Text>
          </View>
        </View>

        <View style={styles.pillarRow}>
          {PILLARS.map((p) => (
            <View key={p.id} style={styles.pillarCard}>
              <Text style={styles.pillarName}>{p.name}</Text>
              <Text
                style={{ ...styles.pillarScore, color: scoreHex(report.scores[p.id]) }}
              >
                {report.scores[p.id]}
              </Text>
              <Text style={styles.pillarMeta}>
                {report.issues.filter((i) => i.pillar === p.id).length} problemów ·
                waga {p.weight}%
              </Text>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Lista napraw</Text>
        {ordered.map((issue, i) => (
          <View key={i} style={styles.issue} wrap={false}>
            <View style={styles.issueHead}>
              <Text style={{ ...styles.sevBadge, backgroundColor: SEV_HEX[issue.severity] }}>
                {SEVERITY[issue.severity].label}
              </Text>
              <Text style={styles.issuePillar}>
                {PILLAR_BY_ID[issue.pillar].name}
              </Text>
            </View>
            <Text style={styles.issueTitle}>{issue.title}</Text>
            <Text style={styles.issueAdvice}>{issue.advice}</Text>
            <Text style={styles.issueImpact}>{issue.impact}</Text>
          </View>
        ))}

        <Text style={styles.footer} fixed>
          Raport wygenerowany przez SklepCheck · {displayHost(report.url)} · Wyniki
          mają charakter poglądowy i nie zastępują pełnego audytu.
        </Text>
      </Page>
    </Document>
  );
}
