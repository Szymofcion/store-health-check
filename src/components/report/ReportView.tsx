"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import type { PillarId, Report, Severity } from "@/lib/types";
import { PILLARS, PILLAR_BY_ID } from "@/lib/pillars";
import { scoreClasses, scoreLabel } from "@/lib/scoring";
import { btnBrandSm, btnGhost, btnGhostSm } from "../ui/button";
import { Container } from "../ui/Container";
import { ScoreRing } from "./ScoreRing";
import { PillarCard } from "./PillarCard";
import { IssueRow } from "./IssueRow";

type Filter = "all" | PillarId;

const displayHost = (url: string): string =>
  url.replace(/^https?:\/\//, "").replace(/\/$/, "");

const verdictHeading = (overall: number): string => {
  if (overall >= 80) return "Twój sklep jest w dobrej kondycji";
  if (overall >= 50) return "Twój sklep wymaga kilku poprawek";
  return "Twój sklep wymaga pilnych napraw";
};

const severityRank = (severity: Severity): number =>
  severity === "critical" ? 0 : severity === "major" ? 1 : 2;

const fetchReport = async (id: string): Promise<Report> => {
  const response = await fetch(`/api/report/${id}`);
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error ?? "Nie udało się pobrać raportu.");
  }
  return response.json();
};

interface ReportViewProps {
  report: Report;
  scannedAtLabel: string;
  canUseAi: boolean;
}

export const ReportView = ({
  report: initialReport,
  scannedAtLabel,
  canUseAi,
}: ReportViewProps) => {
  // Seeded with the server-rendered report, so there's no client refetch on
  // load; the query gives us caching + refetch for free.
  const { data: report } = useQuery({
    queryKey: ["report", initialReport.id],
    queryFn: () => fetchReport(initialReport.id),
    initialData: initialReport,
  });

  const [filter, setFilter] = useState<Filter>("all");
  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const issuesForPillar = (pillarId: PillarId) =>
    report.issues.filter((issue) => issue.pillar === pillarId);

  const severityCounts = useMemo(() => {
    const counts: Record<Severity, number> = {
      critical: 0,
      major: 0,
      minor: 0,
    };
    report.issues.forEach((issue) => counts[issue.severity]++);
    return counts;
  }, [report]);

  // Keeps each issue's index in report.issues — the AI endpoint looks the issue
  // up by that index, and filtering/sorting below would otherwise shift it.
  const visibleIssues = useMemo(() => {
    const numbered = report.issues.map((issue, index) => ({ issue, index }));
    const matching =
      filter === "all"
        ? numbered
        : numbered.filter(({ issue }) => issue.pillar === filter);
    return matching.sort(
      (first, second) =>
        severityRank(first.issue.severity) - severityRank(second.issue.severity),
    );
  }, [filter, report]);

  // Two weakest pillars — used to point the user at where to start.
  const weakestPillars = useMemo(
    () =>
      [...PILLARS]
        .sort((first, second) => report.scores[first.id] - report.scores[second.id])
        .slice(0, 2)
        .map((pillar) => pillar.name),
    [report],
  );

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2600);
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Link skopiowany do schowka");
    } catch {
      showToast("Nie udało się skopiować linku");
    }
  };

  const verdict = scoreClasses(report.overall);
  const host = displayHost(report.url);

  return (
    <div className="flex-1">
      <Container className="pt-7 pb-20">
        {/* header */}
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4 animate-fade-in">
          <div>
            <div className="flex items-center gap-2.5 font-mono text-[17px] font-semibold text-ink">
              <span className="flex h-5.5 w-5.5 items-center justify-center rounded-md bg-linear-to-br from-[#d8b15a] to-[#c98a3a] text-[11px] font-bold text-white">
                {host.charAt(0).toUpperCase()}
              </span>
              {host}
            </div>
            <div className="mt-1.5 text-[12.5px] text-faint">
              Zeskanowano {scannedAtLabel} · 12 sprawdzeń w 4 obszarach
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a
              className={btnGhostSm}
              href={`/api/report/${report.id}/pdf`}
              download
            >
              ⬇ Pobierz PDF
            </a>
            <button className={btnGhostSm} onClick={handleShare}>
              🔗 Udostępnij
            </button>
            <Link className={btnBrandSm} href="/">
              Nowy skan
            </Link>
          </div>
        </div>

        {/* overall */}
        <div className="mb-4.5 grid grid-cols-1 items-center justify-items-center gap-6 rounded-[20px] border border-line bg-card p-7 text-center shadow-card animate-fade-in [animation-delay:50ms] sm:grid-cols-[auto_1fr] sm:justify-items-start sm:gap-8 sm:text-left">
          <ScoreRing score={report.overall} />
          <div>
            <span
              className={`mb-2.5 inline-block rounded-full px-3 py-1 text-[12.5px] font-semibold ${verdict.wash} ${verdict.text}`}
            >
              {scoreLabel(report.overall)}
            </span>
            <h2 className="mb-2 text-[26px]">{verdictHeading(report.overall)}</h2>
            <p className="mx-auto max-w-115 text-[14.5px] leading-relaxed text-soft sm:mx-0">
              Znaleźliśmy {report.issues.length}{" "}
              {report.issues.length === 1 ? "kwestię" : "kwestii"} do poprawy, w
              tym {severityCounts.critical}{" "}
              {severityCounts.critical === 1 ? "krytyczną" : "krytyczne"}.
              {report.issues.length > 0 &&
                ` Najpilniejsze dotyczą obszarów: ${weakestPillars.join(
                  " i ",
                )} — zacznij od nich.`}
            </p>
            <div className="mt-4 flex justify-center gap-4.5 sm:justify-start">
              <span className="flex items-center gap-1.5 text-[13px] text-soft">
                <span className="h-2.25 w-2.25 rounded-[3px] bg-poor" />
                <b className="font-mono text-ink">{severityCounts.critical}</b>{" "}
                krytyczne
              </span>
              <span className="flex items-center gap-1.5 text-[13px] text-soft">
                <span className="h-2.25 w-2.25 rounded-[3px] bg-warn" />
                <b className="font-mono text-ink">{severityCounts.major}</b> ważne
              </span>
              <span className="flex items-center gap-1.5 text-[13px] text-soft">
                <span className="h-2.25 w-2.25 rounded-[3px] bg-good" />
                <b className="font-mono text-ink">{severityCounts.minor}</b> drobne
              </span>
            </div>
          </div>
        </div>

        {/* pillars */}
        <div className="mb-7 grid grid-cols-2 gap-3.5 animate-fade-in [animation-delay:120ms] lg:grid-cols-4">
          {PILLARS.map((pillar) => (
            <PillarCard
              key={pillar.id}
              pillar={pillar}
              score={report.scores[pillar.id]}
              issueCount={issuesForPillar(pillar.id).length}
              selected={filter === pillar.id}
              onSelect={() =>
                setFilter((current) => (current === pillar.id ? "all" : pillar.id))
              }
            />
          ))}
        </div>

        {/* issues */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4 animate-fade-in [animation-delay:200ms]">
          <h2 className="text-xl">Lista napraw</h2>
          <div className="flex flex-wrap gap-1.5">
            <FilterChip
              active={filter === "all"}
              onClick={() => setFilter("all")}
              label="Wszystkie"
              count={report.issues.length}
            />
            {PILLARS.map((pillar) => (
              <FilterChip
                key={pillar.id}
                active={filter === pillar.id}
                onClick={() => setFilter(pillar.id)}
                label={pillar.name}
                count={issuesForPillar(pillar.id).length}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {visibleIssues.map(({ issue, index }) => (
            <IssueRow
              key={index}
              issue={issue}
              issueIndex={index}
              pillar={PILLAR_BY_ID[issue.pillar]}
              reportId={report.id}
              canUseAi={canUseAi}
            />
          ))}
        </div>

        <div className="mt-9 border-t border-line pt-6 text-center">
          <p className="mb-3.5 text-[13px] text-faint">
            Raport wygenerowany na podstawie skanu Twojego sklepu. Wyniki mają
            charakter poglądowy i nie zastępują pełnego audytu.
          </p>
          <Link className={btnGhost} href="/">
            ← Skanuj inny sklep
          </Link>
        </div>
      </Container>

      <div
        className={`fixed bottom-6 left-1/2 z-80 flex -translate-x-1/2 items-center gap-2.5 rounded-xl bg-ink px-5 py-3 text-[13.5px] font-medium text-white shadow-pop transition ${
          toast
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-5 opacity-0"
        }`}
      >
        <span className="text-good">✓</span> {toast}
      </div>
    </div>
  );
};

interface FilterChipProps {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}

const FilterChip = ({ active, onClick, label, count }: FilterChipProps) => {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-3.5 py-2 text-[12.5px] font-medium transition ${
        active
          ? "border-ink bg-ink text-white"
          : "border-line2 bg-card text-soft hover:border-brand hover:text-brand-ink"
      }`}
    >
      {label}
      <span className="ml-1 opacity-60">{count}</span>
    </button>
  );
};
