"use client";

import { useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { postJson } from "@/lib/live";
import css from "./guest/guest.module.css";
import { Brand } from "./ui/Brand";

export function OptOut({ token }: { token: string }) {
  const [state, setState] = useState<{ done?: string; error?: string; busy?: boolean }>({});
  const stop = async () => {
    setState({ busy: true });
    try {
      const res = await postJson<{ restaurantName: string }>(`/api/u/${encodeURIComponent(token)}`);
      setState({ done: res.restaurantName });
    } catch (err) {
      setState({ error: err instanceof Error ? err.message : "Something went wrong" });
    }
  };
  return (
    <VStack as="main" id="main" className={`${css.guest} ${css.solo}`}>
      <Brand />
      <VStack className={`${css.tile} ${css.soloCard}`} aria-live="polite">
        <h1 className={css.sheetTitle}>{state.done ? "Offers are off" : "Stop offers on WhatsApp"}</h1>
        {state.done ? (
          <Text>{state.done} will not send you offers any more. Bill and order messages you asked for are not affected.</Text>
        ) : (
          <>
            <Text>Tap the button to stop offers and news from this restaurant. You can opt in again at your next visit.</Text>
            {state.error ? <Banner status="error" title={state.error} /> : null}
            <Button label="Stop offers" variant="primary" size="lg" width="100%" isLoading={state.busy} onClick={stop} />
          </>
        )}
      </VStack>
    </VStack>
  );
}
