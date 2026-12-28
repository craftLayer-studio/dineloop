import type { Metadata } from "next";
import { CafeteriaHome } from "@/components/CafeteriaHome";

export const metadata: Metadata = {
  title: "Campus cafeteria demo",
  description:
    "North Campus Canteen demo: multi-counter menu, meal benefit, pickup token and kitchen queue. Made-up campus, simulated payments.",
  alternates: { canonical: "/cafeteria" },
};
export const dynamic = "force-dynamic";

export default function CafeteriaPage() {
  return <CafeteriaHome />;
}
