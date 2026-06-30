import { PILLARS } from "@/lib/pillars";

// Static four-up preview of what each pillar checks.
export const PillarPreview = () => {
  return (
    <section className="mt-14 mb-20 grid grid-cols-1 gap-3.5 min-[460px]:grid-cols-2 lg:grid-cols-4">
      {PILLARS.map((pillar) => (
        <div
          key={pillar.id}
          className="rounded-2xl border border-line bg-card p-5.5 shadow-soft transition hover:-translate-y-1 hover:border-line2 hover:shadow-card"
        >
          <div
            className="mb-3.5 flex h-10 w-10 items-center justify-center rounded-[11px] text-xl"
            style={{ background: pillar.wash }}
          >
            {pillar.icon}
          </div>
          <h3 className="mb-1 text-base">{pillar.name}</h3>
          <p className="text-[13px] leading-relaxed text-soft">{pillar.blurb}</p>
          <div className="mt-3 font-mono text-[11px] text-faint">
            waga {pillar.weight}%
          </div>
        </div>
      ))}
    </section>
  );
};
