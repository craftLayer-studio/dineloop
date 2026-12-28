import { FeaturesPage } from "@/components/site/FeaturesPage";
import { pageMeta } from "@/components/site/meta";

export const metadata = pageMeta("/features");

export default function Page() {
  return <FeaturesPage />;
}
