import { reportCsv } from "@/server/report-csv";
import { BadRequest, handle } from "@/server/http";
import { requireStaff } from "@/server/session";
import { REPORT_RANGES, salesReport } from "@/server/store";

export const dynamic = "force-dynamic";

/** The sales report as a CSV file: totals, methods, dishes and days. It holds no names or numbers of guests. */
export async function GET(request: Request) {
  let csv = "";
  const answer = await handle(async () => {
    const staff = await requireStaff("owner:view");
    const asked = Number(new URL(request.url).searchParams.get("days"));
    const days = REPORT_RANGES.find((d) => d === asked);
    if (!days) throw new BadRequest(`days must be one of ${REPORT_RANGES.join(", ")}`);
    csv = reportCsv(await salesReport(staff.restaurantId, days));
    return { ok: true };
  });
  if (!answer.ok) return answer;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="dineloop-sales.csv"',
      "Cache-Control": "no-store",
    },
  });
}
