"use client";

import { useState } from "react";
import { btnBrandSm } from "../ui/button";

interface UrlFormProps {
  onScan: (url: string) => void;
  disabled?: boolean;
  error?: string | null;
}

// Landing URL input. The parent turns the submitted URL into a real /api/scan
// request + navigation.
export const UrlForm = ({ onScan, disabled, error }: UrlFormProps) => {
  const [url, setUrl] = useState("");

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedUrl = url.trim();
    if (trimmedUrl) onScan(trimmedUrl);
  };

  return (
    <form className="mx-auto mt-8 max-w-140" onSubmit={handleSubmit}>
      <div className="flex flex-col gap-2 rounded-2xl border-[1.5px] border-line2 bg-card p-2 shadow-card transition focus-within:border-brand focus-within:shadow-[0_0_0_4px_var(--color-brand-wash)] sm:flex-row sm:items-center sm:pl-4.5">
        <div className="flex flex-1 items-center gap-2 pl-2 sm:pl-0">
          <span className="shrink-0 text-[17px] text-faint">🌐</span>
          <input
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="wpisz adres sklepu, np. twoj-sklep.pl"
            autoFocus
            disabled={disabled}
            aria-label="adres sklepu"
            className="w-full min-w-0 flex-1 border-none bg-transparent py-2 font-mono text-base text-ink outline-none placeholder:font-sans placeholder:text-faint"
          />
        </div>
        <button type="submit" className={btnBrandSm} disabled={disabled}>
          Skanuj →
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[13px] text-soft">
        <span>albo wypróbuj na przykładzie:</span>
        <button
          type="button"
          onClick={() => onScan("moda-butik.pl")}
          disabled={disabled}
          className="rounded-lg border border-dashed border-line2 px-2.5 py-1 font-mono text-[12.5px] text-brand2 transition hover:border-brand2 hover:bg-card"
        >
          moda-butik.pl
        </button>
      </div>

      {error ? (
        <p className="mt-3 text-center text-[13px] text-poor" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
};
