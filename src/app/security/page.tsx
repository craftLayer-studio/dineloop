import { SecurityPage } from "@/components/site/SecurityPage";
import { pageMeta } from "@/components/site/meta";

export const metadata = pageMeta("/security");

export default function Page() {
  return <SecurityPage />;
}
