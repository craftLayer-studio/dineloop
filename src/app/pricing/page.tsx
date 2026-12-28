import { PricingPage } from "@/components/site/PricingPage";
import { pageMeta } from "@/components/site/meta";

export const metadata = pageMeta("/pricing");

export default function Page() {
  return <PricingPage />;
}
