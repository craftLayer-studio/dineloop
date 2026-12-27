"use client";

import { Icon } from "@astryxdesign/core/Icon";
import { HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { LoopMark } from "./marks";

/** DineLoop wordmark. */
export function Brand({ size = "lg" }: { size?: "lg" | "xl" | "2xl" }) {
  return (
    <HStack gap={1.5} vAlign="center">
      <Icon icon={LoopMark} size="lg" color="accent" />
      <Text type="large" size={size} weight="bold">
        DineLoop
      </Text>
    </HStack>
  );
}
