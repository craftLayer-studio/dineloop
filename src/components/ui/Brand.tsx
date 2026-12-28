"use client";

import { Icon } from "@astryxdesign/core/Icon";
import { HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import styles from "./dl.module.css";
import { LoopMark } from "./marks";

/** DineLoop wordmark. `ink` is for dark panels. */
export function Brand({ size = "lg", tone = "paper" }: { size?: "lg" | "xl" | "2xl"; tone?: "paper" | "ink" }) {
  return (
    <HStack gap={1.5} vAlign="center" className={tone === "ink" ? styles.brandInk : undefined}>
      <Icon icon={LoopMark} size="lg" color={tone === "ink" ? "inherit" : "accent"} />
      <Text type="large" size={size} weight="bold" color="inherit" className={styles.wordmark}>
        DineLoop
      </Text>
    </HStack>
  );
}
