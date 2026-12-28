import { PrivacyPage } from "@/components/site/PrivacyPage";
import { pageMeta } from "@/components/site/meta";

export const metadata = pageMeta("/privacy");

export default function Page() {
  return <PrivacyPage />;
}
