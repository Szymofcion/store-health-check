"use client";

import { useEffect, useState } from "react";
import { PILLARS } from "@/lib/pillars";
import { Container } from "../ui/Container";

const STEPS = PILLARS;

// Scanning view. Purely a UX loading animation — navigation is driven by the
// real /api/scan response in <Landing>, not by this component's timers.
export const ScanProgress = ({ url }: { url: string }) => {
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    // Advance one step at a time, then hold on the last step (spinner) until
    // the parent navigates away once the scan response arrives.
    const timers = STEPS.map((_, index) =>
      setTimeout(
        () => setCurrentStep(Math.min(index + 1, STEPS.length - 1)),
        700 * (index + 1),
      ),
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  const progressPercent = Math.round(((currentStep + 1) / STEPS.length) * 100);

  return (
    <Container className="flex flex-1 items-center justify-center py-14">
      <div className="w-full max-w-135 text-center">
        <div className="inline-flex items-center gap-2.5 rounded-full border border-[#cfe6dd] bg-brand-wash px-4.5 py-1.5 font-mono text-sm text-brand-ink">
          <span className="h-3.25 w-3.25 animate-spin rounded-full border-2 border-brand border-r-transparent" />
          skanuję {url}
        </div>
        <h2 className="mt-6 mb-1.5 text-[27px]">Analizuję Twój sklep…</h2>
        <p className="mb-8 text-[14.5px] text-soft">
          Sprawdzam 12 punktów w czterech obszarach
        </p>

        <div className="mb-8 h-1.75 overflow-hidden rounded-full border border-line bg-bg2">
          <div
            className="h-full rounded-full bg-linear-to-r from-brand to-good transition-[width] duration-500"
            style={{ width: progressPercent + "%" }}
          />
        </div>

        <div className="flex flex-col gap-2.5 text-left">
          {STEPS.map((step, index) => {
            const state =
              index < currentStep
                ? "done"
                : index === currentStep
                  ? "active"
                  : "pending";
            return (
              <div
                key={step.id}
                className={`flex items-center gap-3.5 rounded-[13px] border bg-card p-4 shadow-soft ${
                  state === "active" ? "border-brand" : "border-line"
                } ${state === "pending" ? "opacity-50" : ""}`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[13px] ${
                    state === "done"
                      ? "bg-good text-white"
                      : state === "active"
                        ? "animate-spin border-2 border-brand border-r-transparent"
                        : "border-2 border-line2"
                  }`}
                >
                  {state === "done" ? "✓" : ""}
                </span>
                <div>
                  <div className="text-[14.5px] font-semibold">{step.name}</div>
                  <div className="text-[12.5px] text-faint">{step.blurb}</div>
                </div>
                <span
                  className={`ml-auto font-mono text-[12.5px] ${
                    state === "done" ? "text-good" : "text-faint"
                  }`}
                >
                  {state === "done" ? "gotowe" : state === "active" ? "…" : ""}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </Container>
  );
};
