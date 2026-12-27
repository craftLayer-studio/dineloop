import { Landing } from "@/components/Landing";
import { DEMO_RESTAURANT } from "@/server/seed";
import { getRestaurant, listTablesWithTokens } from "@/server/store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [restaurant, tables] = await Promise.all([
    getRestaurant(DEMO_RESTAURANT.id),
    listTablesWithTokens(DEMO_RESTAURANT.id),
  ]);
  return (
    <Landing
      restaurant={{ name: restaurant.name, city: restaurant.city }}
      tables={tables.map((t) => ({ label: t.label, seats: t.seats, href: `/t/${t.qrToken}` }))}
    />
  );
}
