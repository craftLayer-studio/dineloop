"use client";

import { Button } from "@astryxdesign/core/Button";
import { Spinner } from "@astryxdesign/core/Spinner";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useLive } from "@/lib/live";
import type { GuestView } from "@/server/store";
import css from "./guest/guest.module.css";
import { GuestScreen } from "./guest/GuestScreen";
import { ApiBase, useVisit } from "./guest/visit";

function Solo({ title, text, action, onAction }: { title: string; text: string; action: string; onAction: () => void }) {
  return (
    <VStack as="main" id="main" className={`${css.guest} ${css.solo}`}>
      <VStack className={`${css.tile} ${css.soloCard}`}>
        <h1 className={css.sheetTitle}>{title}</h1>
        <Text>{text}</Text>
        <Button label={action} variant="primary" size="lg" width="100%" onClick={onAction} />
      </VStack>
    </VStack>
  );
}

/** What a guest sees after scanning a table's code: join the visit, then menu, orders and bill. */
export function GuestApp({ token }: { token: string }) {
  const visit = useVisit(token);
  const live = useLive<GuestView>(visit.sessionId ? `${visit.api}?session=${encodeURIComponent(visit.sessionId)}` : null);

  if (visit.error) {
    return <Solo title="This table could not be opened" text={visit.error} action="Try again" onAction={visit.restart} />;
  }
  if (live.data) {
    return (
      <ApiBase.Provider value={visit.api}>
        <GuestScreen view={live.data} clockOffset={live.clockOffset} error={live.error} refresh={live.refresh} onNewVisit={visit.restart} />
      </ApiBase.Provider>
    );
  }
  if (live.status === 404) {
    return (
      <Solo
        title="This visit has ended"
        text="The bill was settled or staff closed the table."
        action="Start a new visit"
        onAction={visit.restart}
      />
    );
  }
  return (
    <VStack as="main" id="main" className={`${css.guest} ${css.solo}`}>
      <Spinner size="xl" label="Opening the menu…" />
    </VStack>
  );
}
