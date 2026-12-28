import type { Metadata } from "next";
import { ReportActions, ReportView } from "@/components/business/ReportView";
import { StaffShell } from "@/components/StaffShell";
import { staffPage } from "@/server/pages";
import { REPORT_RANGES, salesReport } from "@/server/store";

export const metadata: Metadata = { title: "Reports" };
export const dynamic = "force-dynamic";

export default async function ReportsPage({ searchParams }: PageProps<"/owner/reports">) {
  const { staff, restaurant, shell } = await staffPage("owner:view", "/owner/reports");
  const asked = Number((await searchParams).days);
  const days = REPORT_RANGES.find((d) => d === asked) ?? REPORT_RANGES[0];
  const report = await salesReport(staff.restaurantId, days);
  return (
    <StaffShell
      {...shell}
      title="Reports"
      description={shell.isDemo ? `${restaurant.name}. Made-up sales and simulated payments.` : `${restaurant.name}. Send the CSV to your accountant.`}
      actions={<ReportActions days={days} ranges={REPORT_RANGES} />}
    >
      <ReportView report={report} />
    </StaffShell>
  );
}
