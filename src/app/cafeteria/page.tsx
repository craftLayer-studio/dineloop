import type { Metadata } from "next";
import { CafeteriaHome } from "@/components/CafeteriaHome";

export const metadata: Metadata = { title: "Cafeteria demo" };
export const dynamic = "force-dynamic";

export default function CafeteriaPage() {
  return <CafeteriaHome />;
}
