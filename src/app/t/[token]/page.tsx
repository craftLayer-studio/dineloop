import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuestApp } from "@/components/GuestApp";
import { StoreError, tableForToken } from "@/server/store";

export const metadata: Metadata = { title: "Menu", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function TablePage({ params }: PageProps<"/t/[token]">) {
  const { token } = await params;
  try {
    await tableForToken(token);
  } catch (err) {
    if (err instanceof StoreError && err.status === 404) {
      notFound();
    }
    throw err;
  }
  return <GuestApp token={token} />;
}
