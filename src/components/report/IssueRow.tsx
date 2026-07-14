"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import type { Issue } from "@/lib/types";
import type { PillarMeta } from "@/lib/pillars";
import type { Advice } from "@/lib/ai/advice";
import { SEVERITY } from "@/lib/pillars";

// Tailwind classes per severity colour (literal strings so they're detected).
const SEVERITY_STYLE = {
  poor: { dot: "bg-poor", badge: "bg-poor-wash text-poor" },
  warn: { dot: "bg-warn", badge: "bg-warn-wash text-warn" },
  good: { dot: "bg-good", badge: "bg-good-wash text-good" },
} as const;

const fetchAdvice = async (
  reportId: string,
  issueIndex: number,
): Promise<Advice> => {
  const response = await fetch("/api/advice", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reportId, issueIndex }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error ?? "Nie udało się pobrać podpowiedzi.");
  }
  return data;
};

interface IssueRowProps {
  issue: Issue;
  issueIndex: number;
  pillar: PillarMeta;
  reportId: string;
  canUseAi: boolean;
}

export const IssueRow = ({
  issue,
  issueIndex,
  pillar,
  reportId,
  canUseAi,
}: IssueRowProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const severityMeta = SEVERITY[issue.severity];
  const severityStyle = SEVERITY_STYLE[severityMeta.cls];

  const advice = useMutation({
    mutationFn: () => fetchAdvice(reportId, issueIndex),
  });

  return (
    <div className="overflow-hidden rounded-[14px] border border-line bg-card shadow-soft transition hover:border-line2">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex w-full cursor-pointer items-center gap-3 p-4 text-left"
      >
        <span className={`h-2.25 w-2.25 shrink-0 rounded-full ${severityStyle.dot}`} />
        <span
          className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold ${severityStyle.badge}`}
        >
          {severityMeta.label}
        </span>
        <span className="min-w-0 flex-1 text-[14px] font-semibold sm:text-[14.5px]">
          {issue.title}
        </span>
        <span className="hidden shrink-0 rounded-md bg-bg2 px-2 py-0.5 font-mono text-[11px] text-faint sm:inline">
          {pillar.icon} {pillar.name}
        </span>
        <span
          className={`shrink-0 text-lg text-faint transition ${isOpen ? "rotate-45 text-ink" : ""}`}
          aria-hidden
        >
          ＋
        </span>
      </button>

      {isOpen ? (
        <div className="px-4 pb-4 pl-10.5">
          <div className="mb-1 text-[11px] font-bold tracking-wide text-faint uppercase">
            Jak naprawić
          </div>
          <p className="mb-3 text-[13.5px] leading-relaxed text-soft">
            {issue.advice}
          </p>
          <span className="inline-flex items-center gap-2 rounded-lg border border-line bg-bg px-3 py-1.5 text-[12.5px] text-soft">
            📈 {issue.impact}
          </span>

          <div className="mt-4 border-t border-line pt-3">
            {!canUseAi ? (
              <p className="text-[12.5px] text-faint">
                ✨ Zaloguj się, aby zobaczyć podpowiedź AI dopasowaną do Twojego
                sklepu.
              </p>
            ) : advice.data ? (
              <AdvicePanel advice={advice.data} />
            ) : (
              <button
                onClick={() => advice.mutate()}
                disabled={advice.isPending}
                className="inline-flex items-center gap-2 rounded-lg border border-brand bg-brand-wash px-3 py-1.5 text-[12.5px] font-medium text-brand-ink transition hover:bg-card disabled:opacity-60"
              >
                {advice.isPending ? (
                  <>
                    <span className="h-3 w-3 animate-spin rounded-full border-2 border-brand border-r-transparent" />
                    AI analizuje Twój sklep…
                  </>
                ) : (
                  <>✨ Zapytaj AI, jak to naprawić</>
                )}
              </button>
            )}

            {advice.error ? (
              <p className="mt-2 text-[12.5px] text-poor" role="alert">
                {advice.error.message}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
};

const AdvicePanel = ({ advice }: { advice: Advice }) => {
  return (
    <div className="rounded-xl border border-line bg-bg p-3.5">
      <div className="mb-2 flex items-center gap-2">
        <span className="text-[11px] font-bold tracking-wide text-brand-ink uppercase">
          ✨ Podpowiedź AI
        </span>
        <span className="rounded-md bg-bg2 px-2 py-0.5 font-mono text-[11px] text-faint">
          {advice.effort}
        </span>
      </div>
      <p className="mb-3 text-[13.5px] leading-relaxed text-soft">
        {advice.summary}
      </p>
      <ol className="flex list-decimal flex-col gap-1.5 pl-4 text-[13.5px] leading-relaxed text-soft">
        {advice.steps.map((step, index) => (
          <li key={index}>{step}</li>
        ))}
      </ol>
    </div>
  );
};
