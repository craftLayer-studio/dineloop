import type { ReactNode } from "react";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Brand } from "./ui/Brand";
import styles from "./ui/dl.module.css";

/** Shared frame for Neon Auth account screens. */
export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Center role="main" id="main" axis="both" padding={4} minHeight="100dvh" className={styles.fieldSoft}>
      <VStack gap={4} width="100%" maxWidth={440}>
        <HStack hAlign="center">
          <Link href="/" color="primary">
            <Brand />
          </Link>
        </HStack>
        <Card padding={6} width="100%" elevation="low">
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={1}>{title}</Heading>
              <Text color="secondary">{description}</Text>
            </VStack>
            {children}
          </VStack>
        </Card>
        {footer}
      </VStack>
    </Center>
  );
}
