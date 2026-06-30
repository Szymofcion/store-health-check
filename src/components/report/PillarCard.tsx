"use client";

import type { PillarMeta } from "@/lib/pillars";
import { scoreVar } from "@/lib/scoring";

const problemsLabel = (count: number): string => {
  if (count === 0) return "brak problemów";
  if (count === 1) return "1 problem";
  if (count < 5) return `${count} problemy`;
  return `${count} problemów`;
};

interface PillarCardProps {
  pillar: PillarMeta;
  score: number;
  issueCount: number;
  selected: boolean;
  onSelect: () => void;
}

export const PillarCard = ({
  pillar,
  score,
  issueCount,
  selected,
  onSelect,
}: PillarCardProps) => {
  const color = scoreVar(score);
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`cursor-pointer rounded-2xl border border-t-[3px] bg-card p-5 text-left shadow-soft transition hover:-translate-y-0.75 hover:shadow-card ${
        selected ? "border-ink" : "border-line"
      }`}
      style={{ borderTopColor: color }}
    >
      <div className="mb-3.5 flex items-center justify-between">
        <div
          className="flex h-8.5 w-8.5 items-center justify-center rounded-[9px] text-[17px]"
          style={{ background: pillar.wash }}
        >
          {pillar.icon}
        </div>
        <div
          className="font-display text-3xl font-bold leading-none tracking-tight"
          style={{ color }}
        >
          {score}
        </div>
      </div>
      <h3 className="mb-1 text-[15px]">{pillar.name}</h3>
      <div className="text-xs text-faint">
        {problemsLabel(issueCount)} · waga {pillar.weight}%
      </div>
      <div className="mt-3 h-1.25 overflow-hidden rounded-full bg-bg2">
        <div
          className="h-full rounded-full transition-[width] duration-700"
          style={{ width: score + "%", background: color }}
        />
      </div>
    </button>
  );
};
