"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { PillarPreview } from "./PillarPreview";
import { UrlForm } from "./UrlForm";
import { ScanProgress } from "../scanning/ScanProgress";
import { Container } from "../ui/Container";

// Minimum time the scanning animation stays on screen so it reads as a step,
// even when the (cached) scan response comes back near-instantly.
const MIN_SCAN_MS = 1500;

const trustPoints = [
  "Bez rejestracji",
  "Wynik w ~30 s",
  "12 sprawdzeń w 4 obszarach",
];

export const Landing = () => {
  const router = useRouter();
  const [scanUrl, setScanUrl] = useState("");

  const scan = useMutation({
    mutationFn: async (rawUrl: string): Promise<{ id: string }> => {
      const startedAt = Date.now();
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: rawUrl }),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.id) {
        throw new Error(data?.error ?? "Nie udało się przeskanować sklepu.");
      }

      // Hold the scanning animation long enough that it reads as a step.
      const elapsed = Date.now() - startedAt;
      if (elapsed < MIN_SCAN_MS) {
        await new Promise((resolve) =>
          setTimeout(resolve, MIN_SCAN_MS - elapsed),
        );
      }
      return data;
    },
    onSuccess: ({ id }) => router.push(`/r/${id}`),
  });

  const startScan = (rawUrl: string) => {
    setScanUrl(rawUrl.replace(/^https?:\/\//, "").replace(/\/$/, ""));
    scan.mutate(rawUrl);
  };

  // Stay on the animation through the redirect, so the form doesn't flash back.
  if (scan.isPending || scan.isSuccess) {
    return <ScanProgress url={scanUrl} />;
  }

  return (
    <div className="flex-1">
      <Container>
        <section className="pt-14 pb-10 text-center sm:pt-18.5">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#cfe6dd] bg-brand-wash px-3.5 py-1.5 text-[12.5px] font-medium text-brand-ink">
            <span className="h-1.75 w-1.75 rounded-full bg-good shadow-[0_0_0_3px_var(--color-good-wash)]" />
            Darmowy audyt · bez logowania
          </div>
          <h1 className="mx-auto mb-5 max-w-185 text-[clamp(28px,7vw,52px)] font-semibold leading-[1.1]">
            Sprawdź <span className="text-brand">zdrowie</span> swojego sklepu
            internetowego w 60 sekund
          </h1>
          <p className="mx-auto max-w-135 text-[clamp(15px,4vw,19px)] leading-relaxed text-soft">
            Jeden raport: wydajność, SEO, zgodność z RODO i bezpieczeństwo — z
            konkretną listą napraw uszeregowaną według priorytetu.
          </p>

          <UrlForm
            onScan={startScan}
            disabled={scan.isPending}
            error={scan.error?.message ?? null}
          />

          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[12.5px] text-faint">
            {trustPoints.map((point, index) => (
              <span key={point} className="flex items-center gap-3">
                <span className="before:mr-1.5 before:font-bold before:text-good before:content-['✓']">
                  {point}
                </span>
                {index < trustPoints.length - 1 ? (
                  <span className="text-line2">·</span>
                ) : null}
              </span>
            ))}
          </div>
        </section>

        <PillarPreview />
      </Container>
    </div>
  );
};
