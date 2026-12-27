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
          <Text color="secondary">This table or page does not exist. If you scanned a QR code, ask your server for a fresh one, or try the demo.</Text>
          <HStack gap={2} wrap="wrap">
            <Button label="Try the demo" variant="primary" href="/" />
            <Button label="Staff sign in" variant="secondary" href="/login" />
          </HStack>
        </VStack>
      </Card>
    </VStack>
  );
}
