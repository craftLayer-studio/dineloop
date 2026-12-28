import { RefundsPage } from "@/components/site/RefundsPage";
import { pageMeta } from "@/components/site/meta";

export const metadata = pageMeta("/refunds");

export default function Page() {
  return <RefundsPage />;
}
