import type { Metadata } from "next";
import QRCode from "qrcode";
import { QrSheet } from "@/components/QrSheet";
import { PrintButton, QrTools } from "@/components/QrTools";
import { PrintHidden } from "@/components/ui/PrintHidden";
import { StaffShell } from "@/components/StaffShell";
import { appUrl } from "@/server/app-url";
import { staffPage } from "@/server/pages";
import { listTablesWithTokens } from "@/server/store";

export const metadata: Metadata = { title: "Tables and codes" };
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
      title="Tables and codes"
      description={tables.length === 0 ? "Add your first table to get its code." : `Print the codes and put each one on its table. They open ${base}.`}
      actions={tables.length > 0 ? <PrintButton /> : undefined}
    >
      <PrintHidden>
        <QrTools tables={tables.map((t) => ({ id: t.id, label: t.label }))} isDemo={restaurant.isDemo} />
      </PrintHidden>
      <QrSheet restaurant={restaurant.name} codes={codes} />
    </StaffShell>
  );
}
