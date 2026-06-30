"use client";

import { useState } from "react";
import type { Issue } from "@/lib/types";
import type { PillarMeta } from "@/lib/pillars";
import { SEVERITY } from "@/lib/pillars";

// Tailwind classes per severity colour (literal strings so they're detected).
const SEVERITY_STYLE = {
  poor: { dot: "bg-poor", badge: "bg-poor-wash text-poor" },
  warn: { dot: "bg-warn", badge: "bg-warn-wash text-warn" },
  good: { dot: "bg-good", badge: "bg-good-wash text-good" },
} as const;

interface IssueRowProps {
  issue: Issue;
  pillar: PillarMeta;
}

export const IssueRow = ({ issue, pillar }: IssueRowProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const severityMeta = SEVERITY[issue.severity];
  const severityStyle = SEVERITY_STYLE[severityMeta.cls];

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
        </div>
      ) : null}
    </div>
  );
};
