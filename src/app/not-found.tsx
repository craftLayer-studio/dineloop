import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Brand } from "@/components/ui/Brand";

export default function NotFound() {
  return (
    <VStack as="main" id="main" padding={4} hAlign="center" paddingBlock={10}>
      <Card padding={6} maxWidth={480}>
        <VStack gap={4}>
          <Brand />
          <Heading level={1}>Page not found</Heading>
          <Text color="secondary">There is nothing at this address. If you scanned a table code, it may have been replaced: ask your waiter for the current one.</Text>
          <HStack gap={2} wrap="wrap">
            <Button label="DineLoop home" variant="primary" href="/" />
            <Button label="Staff sign in" variant="secondary" href="/auth/sign-in" />
          </HStack>
        </VStack>
      </Card>
    </VStack>
  );
}
