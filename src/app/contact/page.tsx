import { ContactPage } from "@/components/site/ContactPage";
import { pageMeta } from "@/components/site/meta";

export const metadata = pageMeta("/contact");

export default function Page() {
  return <ContactPage />;
}
