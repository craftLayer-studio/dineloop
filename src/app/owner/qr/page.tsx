import type { Metadata } from "next";
import QRCode from "qrcode";
import { QrSheet } from "@/components/QrSheet";
import { QrTools } from "@/components/QrTools";
import { PrintHidden } from "@/components/ui/PrintHidden";
import { StaffShell } from "@/components/StaffShell";
import { appUrl } from "@/server/app-url";
import { staffPage } from "@/server/pages";
import { listTablesWithTokens } from "@/server/store";

export const metadata: Metadata = { title: "QR codes" };
export const dynamic = "force-dynamic";

/** Printable sheet: one QR code per table. Print from the browser; navigation and tools are hidden in print. */
export default async function QrSheetPage() {
  const { staff, restaurant, shell } = await staffPage("tables:manage", "/owner/qr");
  const [tables, base] = await Promise.all([listTablesWithTokens(staff.restaurantId), appUrl()]);
  const codes = await Promise.all(
    tables.map(async (t) => {
      const url = `${base}/t/${t.qrToken}`;
      const svg = await QRCode.toString(url, { type: "svg", errorCorrectionLevel: "M", margin: 1 });
      return { id: t.id, label: t.label, url, dataUri: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}` };
    }),
  );
  return (
    <StaffShell
      {...shell}
      title="Table QR codes"
      description={`Print this page and put each code on its table. Codes point to ${base}.`}
    >
      <PrintHidden>
        <QrTools tables={tables.map((t) => ({ id: t.id, label: t.label }))} />
      </PrintHidden>
      <QrSheet restaurant={restaurant.name} codes={codes} />
    </StaffShell>
  );
}
