import { TermsPage } from "@/components/site/TermsPage";
import { pageMeta } from "@/components/site/meta";

export const metadata = pageMeta("/terms");

export default function Page() {
  return <TermsPage />;
}
