import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CafeteriaGuestApp } from "@/components/CafeteriaGuestApp";
import { outletByToken, StoreError } from "@/server/store";

export const metadata: Metadata = { title: "Counter menu", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CafeteriaOutletPage({ params }: PageProps<"/c/[token]">) {
  const { token } = await params;
  try {
    await outletByToken(token);
  } catch (err) {
    if (err instanceof StoreError && err.status === 404) {
      notFound();
    }
    throw err;
  }
  return <CafeteriaGuestApp token={token} />;
}
