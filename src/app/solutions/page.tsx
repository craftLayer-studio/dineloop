import { SolutionsPage } from "@/components/site/SolutionsPage";
import { pageMeta } from "@/components/site/meta";

export const metadata = pageMeta("/solutions");

export default function Page() {
  return <SolutionsPage />;
}
