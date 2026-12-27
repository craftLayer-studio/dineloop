import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Brand } from "./ui/Brand";

/** Shown when cafeteria demo data is missing or the store cannot load it. */
export function CafeteriaSetupMessage({ missing, reloadHref }: { missing: boolean; reloadHref: string }) {
  return (
    <VStack as="main" id="main" padding={4} hAlign="center" paddingBlock={10}>
      <Card padding={6} maxWidth={520}>
        <VStack gap={4}>
          <Brand />
          <Heading level={1}>{missing ? "Cafeteria demo is not set up" : "Cafeteria demo is unavailable"}</Heading>
          <Text color="secondary">
            {missing
              ? "The campus cafeteria is not in the database yet. Run the database migrations and seed, then reload this page."
              : "DineLoop could not load the cafeteria demo. Check that the database is running and that migrations have been applied, then reload this page."}
          </Text>
          <HStack gap={2} wrap="wrap">
            <Button label="Reload" variant="primary" href={reloadHref} />
            <Button label="Restaurant demo" variant="secondary" href="/" />
            <Button label="Staff sign in" variant="secondary" href="/login" />
          </HStack>
        </VStack>
      </Card>
    </VStack>
  );
}
