"use client";

import type { ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import css from "./guest.module.css";

/** Ink bar pinned to the bottom of the phone. Holds one summary and one saffron action, or service buttons. */
export function Dock({ children }: { children: ReactNode }) {
  return (
    <VStack className={css.dock}>
      <VStack className={css.column}>
        <HStack className={css.bar}>{children}</HStack>
      </VStack>
    </VStack>
  );
}

export function DockSummary({ note, figure }: { note: string; figure: string }) {
  return (
    <VStack gap={0} className={css.barText} aria-live="polite">
      <Text type="supporting" className={css.soft}>
        {note}
      </Text>
      <Text className={css.barFigure} color="inherit">
        {figure}
      </Text>
    </VStack>
  );
}

export function DockAction({ label, isLoading, isDisabled, onClick }: { label: string; isLoading?: boolean; isDisabled?: boolean; onClick: () => void }) {
  return <Button label={label} variant="primary" size="lg" isLoading={isLoading} isDisabled={isDisabled} onClick={onClick} />;
}
