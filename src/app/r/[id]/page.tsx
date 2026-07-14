import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { ReportView } from "@/components/report/ReportView";
import { getReport } from "@/lib/kv";
import { auth } from "@/auth";

function formatScannedAt(iso: string): string {
  return new Intl.DateTimeFormat("pl-PL", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Europe/Warsaw",
  }).format(new Date(iso));
}

export default async function ReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [report, session] = await Promise.all([getReport(id), auth()]);
  if (!report) notFound();

  return (
    <div className="flex min-h-screen flex-col">
      <Nav />
      <ReportView
        report={report}
        scannedAtLabel={formatScannedAt(report.scannedAt)}
        canUseAi={Boolean(session)}
      />
    </div>
  );
}
