"use client";

import { useEffect } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Brand } from "@/components/ui/Brand";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <VStack as="main" id="main" padding={4} hAlign="center" paddingBlock={10}>
      <Card padding={6} maxWidth={480}>
        <VStack gap={4}>
          <Brand />
          <Heading level={1}>Something went wrong</Heading>
          <Text color="secondary">
            This page could not be loaded. Try again. If you were placing an order, check the Orders tab before you send it twice.
          </Text>
          <HStack gap={2} wrap="wrap">
            <Button label="Try again" variant="primary" onClick={reset} />
            <Button label="DineLoop home" variant="secondary" href="/" />
          </HStack>
        </VStack>
      </Card>
    </VStack>
  );
}
