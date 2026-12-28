"use client";

import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import css from "./guest/guest.module.css";
import { Brand } from "./ui/Brand";

/** Shown when cafeteria demo data is missing or the store cannot load it. */
export function CafeteriaSetupMessage({ missing, reloadHref }: { missing: boolean; reloadHref: string }) {
  return (
    <VStack as="main" id="main" className={`${css.guest} ${css.solo}`}>
      <Brand />
      <VStack className={`${css.tile} ${css.soloCard}`}>
        <h1 className={css.sheetTitle}>{missing ? "Cafeteria demo is not set up" : "Cafeteria demo is unavailable"}</h1>
        <Text>
          {missing
            ? "The campus cafeteria is not in the database yet. Run the database migrations and seed, then reload this page."
            : "DineLoop could not load the cafeteria demo. Check that the database is running and that migrations have been applied, then reload this page."}
        </Text>
        <HStack gap={2} wrap="wrap">
          <Button label="Reload" variant="primary" href={reloadHref} />
          <Button label="Restaurant demo" variant="secondary" href="/demo" />
          <Button label="Staff sign in" variant="secondary" href="/login" />
        </HStack>
      </VStack>
    </VStack>
  );
}
