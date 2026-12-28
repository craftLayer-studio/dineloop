import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { CafeteriaQrSheet } from "@/components/CafeteriaQrSheet";
import { CafeteriaQrTools } from "@/components/CafeteriaQrTools";
import { CafeteriaSetupMessage } from "@/components/CafeteriaSetupMessage";
import { PrintHidden } from "@/components/ui/PrintHidden";
import { StaffShell } from "@/components/StaffShell";
import { appUrl } from "@/server/app-url";
import { staffPage } from "@/server/pages";
import { cafeteriaSiteView, siteForOrganization, StoreError, withTenant } from "@/server/store";

export const metadata: Metadata = { title: "Counter codes" };
export const dynamic = "force-dynamic";

function tokenFromHref(href: string): string {
  return href.startsWith("/c/") ? href.slice(3) : href;
}

/** Printable sheet: one QR code per cafeteria counter. Print from the browser; navigation and tools are hidden in print. */
export default async function CafeteriaQrSheetPage() {
  const { staff, shell } = await staffPage("campus:manage", "/cafeteria/qr");
  // Only the campus of this person's own business. A business without one has no such page.
  const siteId = await siteForOrganization(staff.organizationId);
  if (!siteId) notFound();
  let site: Awaited<ReturnType<typeof cafeteriaSiteView>>;
  try {
    site = await withTenant({ siteId }, () => cafeteriaSiteView());
  } catch (err) {
    if (err instanceof StoreError && err.status === 404) {
      return <CafeteriaSetupMessage missing reloadHref="/cafeteria/qr" />;
    }
    throw err;
  }
  const base = await appUrl();
  const codes = await Promise.all(
    site.outlets.map(async (outlet) => {
      const token = tokenFromHref(outlet.href);
      const url = `${base}/c/${token}`;
      const svg = await QRCode.toString(url, { type: "svg", errorCorrectionLevel: "M", margin: 1 });
      return {
        id: outlet.id,
        label: outlet.name,
        vendorName: outlet.vendorName,
        url,
        dataUri: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`,
      };
    }),
  );
  return (
    <StaffShell
      {...shell}
      restaurant={site.site.name}
      title="Counter codes"
      description={`Print this page and put each code on its counter. Codes point to ${base}.`}
    >
      <PrintHidden>
        <CafeteriaQrTools />
      </PrintHidden>
      <CafeteriaQrSheet site={site.site.name} codes={codes} />
    </StaffShell>
  );
}
