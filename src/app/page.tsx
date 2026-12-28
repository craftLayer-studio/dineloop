import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Landing } from "@/components/Landing";
import { Brand } from "@/components/ui/Brand";
import { DEMO_RESTAURANT } from "@/server/seed";
import { getRestaurant, listTablesWithTokens, StoreError } from "@/server/store";

export const dynamic = "force-dynamic";

export const metadata = {
  alternates: { canonical: "/" },
};

function DemoSetupMessage({ missing }: { missing: boolean }) {
  return (
    <VStack as="main" id="main" padding={4} hAlign="center" paddingBlock={10}>
      <Card padding={6} maxWidth={520}>
        <VStack gap={4}>
          <Brand />
          <Heading level={1}>{missing ? "Demo restaurant is not set up" : "Demo is unavailable"}</Heading>
          <Text color="secondary">
            {missing
              ? "Juniper Kitchen is not in the database yet. Run the database migrations and seed, then reload this page."
              : "DineLoop could not load the demo restaurant. Check that the database is running and that migrations have been applied, then reload this page."}
          </Text>
          <HStack gap={2} wrap="wrap">
            <Button label="Reload" variant="primary" href="/" />
            <Button label="Cafeteria demo" variant="secondary" href="/cafeteria" />
            <Button label="Staff sign in" variant="secondary" href="/login" />
          </HStack>
        </VStack>
      </Card>
    </VStack>
  );
}

export default async function Home() {
  let restaurant: Awaited<ReturnType<typeof getRestaurant>>;
  let tables: Awaited<ReturnType<typeof listTablesWithTokens>>;
  try {
    [restaurant, tables] = await Promise.all([
      getRestaurant(DEMO_RESTAURANT.id),
      listTablesWithTokens(DEMO_RESTAURANT.id),
    ]);
  } catch (err) {
    const missing = err instanceof StoreError && err.status === 404;
    return <DemoSetupMessage missing={missing} />;
  }
  return (
    <Landing
      restaurant={{ name: restaurant.name, city: restaurant.city }}
      tables={tables.map((t) => ({ label: t.label, seats: t.seats, href: `/t/${t.qrToken}` }))}
    />
  );
}
