"use client";

import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { MinusIcon, PlusIcon } from "@heroicons/react/24/outline";
import css from "./guest.module.css";

export function QtyStepper({
  label,
  value,
  unit,
  canLess = true,
  canMore = true,
  onLess,
  onMore,
}: {
  label: string;
  value: number;
  unit?: string;
  canLess?: boolean;
  canMore?: boolean;
  onLess: () => void;
  onMore: () => void;
}) {
  return (
    <HStack className={css.stepper} role="group" aria-label={label}>
      <IconButton label={`One less: ${label}`} variant="ghost" icon={<Icon icon={MinusIcon} />} isDisabled={!canLess} onClick={onLess} />
      <Text className={css.stepValue} aria-live="polite">
        {value}
        {unit ? ` ${unit}` : ""}
      </Text>
      <IconButton label={`One more: ${label}`} variant="ghost" icon={<Icon icon={PlusIcon} />} isDisabled={!canMore} onClick={onMore} />
    </HStack>
  );
}
