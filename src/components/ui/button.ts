// Shared button class strings, so the brand/ghost styles stay consistent across
// <button>, <a> and <Link> without repeating long Tailwind lists everywhere.

const base =
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition";

const brandColors =
  "bg-brand text-white shadow-[0_8px_20px_-8px_var(--color-brand)] hover:bg-brand-ink hover:-translate-y-0.5";
const ghostColors =
  "bg-card text-ink border border-line2 hover:border-brand hover:text-brand-ink";

const md = "px-[22px] py-3.5 text-[15px]";
const sm = "px-[15px] py-[9px] text-[13.5px] rounded-[9px]";

export const btnBrand = `${base} ${md} ${brandColors}`;
export const btnGhost = `${base} ${md} ${ghostColors}`;
export const btnBrandSm = `${base} ${sm} ${brandColors}`;
export const btnGhostSm = `${base} ${sm} ${ghostColors}`;
