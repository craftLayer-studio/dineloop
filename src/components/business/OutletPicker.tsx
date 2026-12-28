"use client";

import { Badge } from "@astryxdesign/core/Badge";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import { ROLE_LABELS } from "@/domain";
import type { Workspace } from "@/server/store";
import app from "../ui/app.module.css";
import css from "./business.module.css";
import { useOpenOutlet } from "./useOpenOutlet";

/** Every business this account works in, with a tile per outlet. */
export function OutletPicker({ workspaces }: { workspaces: Workspace[] }) {
  const { opening, open } = useOpenOutlet();
  return (
    <VStack gap={8}>
      {workspaces.map((w) => (
        <VStack as="section" key={w.organizationId} gap={3} aria-labelledby={`org-${w.organizationId}`}>
          <HStack gap={2} vAlign="center" wrap="wrap">
            <h2 id={`org-${w.organizationId}`} className={app.panelTitle}>
              {w.organizationName}
            </h2>
            <Badge label={ROLE_LABELS[w.role]} variant="neutral" />
          </HStack>
          <VStack className={css.choices}>
            {w.outlets.map((o) => (
              <button
                key={o.id}
                type="button"
                className={`${css.choice} ${app.white}`}
                disabled={opening !== undefined}
                aria-busy={opening === o.id}
                onClick={() => void open(o.id)}
              >
                <HStack as="span" hAlign="between" vAlign="start" gap={3}>
                  <VStack as="span" gap={0}>
                    <Text as="span" type="large" weight="bold" color="inherit">
                      {o.name}
                    </Text>
                    <Text as="span" color="secondary">
                      {o.city}
                    </Text>
                  </VStack>
                  <span className={css.choiceDisc}>
                    <Icon icon={ArrowUpRightIcon} size="sm" color="inherit" />
                  </span>
                </HStack>
                <Text as="span" color="inherit">
                  {opening === o.id ? "Opening" : o.status === "published" ? "Open to guests" : "Draft, guests cannot order yet"}
                </Text>
              </button>
            ))}
          </VStack>
        </VStack>
      ))}
    </VStack>
  );
}
